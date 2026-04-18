import { createContext, useContext, useEffect, useState, useCallback, useRef, type ReactNode } from "react";
import type { User, Session, SupabaseClient } from "@supabase/supabase-js";
import { getTierByProductId, type TierId } from "@/lib/stripe-tiers";
import { initSafeSupabase } from "@/lib/safe-supabase";

interface SubscriptionState {
  subscribed: boolean;
  tier: TierId | "free";
  productId: string | null;
  subscriptionEnd: string | null;
  isTrial: boolean;
  trialEnd: string | null;
  loading: boolean;
}

interface AuthCtx {
  user: User | null;
  session: Session | null;
  loading: boolean;
  hydrated: boolean;
  subscription: SubscriptionState;
  refreshSubscription: () => Promise<void>;
  signOut: () => Promise<void>;
}

const defaultSub: SubscriptionState = {
  subscribed: false,
  tier: "free",
  productId: null,
  subscriptionEnd: null,
  isTrial: false,
  trialEnd: null,
  loading: true,
};

const AuthContext = createContext<AuthCtx>({
  user: null,
  session: null,
  loading: true,
  hydrated: false,
  subscription: defaultSub,
  refreshSubscription: async () => {},
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [subscription, setSubscription] = useState<SubscriptionState>(defaultSub);
  const AUTH_INIT_TIMEOUT_MS = 10_000;
  const sbRef = useRef<SupabaseClient | null>(null);

  const mintSsoCookie = useCallback(async () => {
    try {
      await sbRef.current?.functions.invoke("sso-mint");
    } catch (e) {
      console.warn("SSO cookie mint failed:", e);
    }
  }, []);

  const refreshSubscription = useCallback(async () => {
    try {
      if (!sbRef.current) return;
      const { data, error } = await sbRef.current.functions.invoke("check-subscription");
      if (error) throw error;
      setSubscription({
        subscribed: data.subscribed ?? false,
        tier: data.product_id ? getTierByProductId(data.product_id) : "free",
        productId: data.product_id ?? null,
        subscriptionEnd: data.subscription_end ?? null,
        isTrial: data.is_trial ?? false,
        trialEnd: data.trial_end ?? null,
        loading: false,
      });
    } catch (e) {
      console.error("Failed to check subscription:", e);
      setSubscription(prev => ({ ...prev, loading: false }));
    }
  }, []);

  const clearBrokenLocalSession = useCallback(async () => {
    try {
      await sbRef.current?.auth.signOut({ scope: "local" });
    } catch {
      // no-op: best effort local cleanup only
    }
  }, []);

  const resolveStableSession = useCallback(async (
    sb: SupabaseClient,
    seedSession: Session | null | undefined,
  ) => {
    if (seedSession?.user) return seedSession;

    for (let attempt = 0; attempt < 8; attempt += 1) {
      const { data: { session } } = await sb.auth.getSession();
      if (session?.user) return session;
      await new Promise((resolve) => window.setTimeout(resolve, 150));
    }

    return null;
  }, []);

  const applyAuthState = useCallback((nextSession: Session | null) => {
    const isExpiredSession =
      typeof nextSession?.expires_at === "number" &&
      nextSession.expires_at * 1000 <= Date.now();

    const safeSession = isExpiredSession ? null : nextSession;

    if (isExpiredSession) {
      void clearBrokenLocalSession();
    }

    setSession(safeSession);
    setUser(safeSession?.user ?? null);
    setLoading(false);
    setHydrated(true);

    if (safeSession?.user) {
      setTimeout(() => {
        refreshSubscription();
        mintSsoCookie();
      }, 0);
    } else {
      setSubscription({ ...defaultSub, loading: false });
    }
  }, [clearBrokenLocalSession, mintSsoCookie, refreshSubscription]);

  useEffect(() => {
    let active = true;
    let bootstrapped = false;
    let pendingInitialSession: Session | null | undefined;
    let observedAuthenticatedSession: Session | null = null;

    let authUnsub: (() => void) | null = null;

    const initFallback = window.setTimeout(() => {
      if (!active) return;
      console.warn("Auth initialization timeout — allowing UI recovery");
      // Only unblock UI — do NOT destroy a potentially valid OAuth session
      // that is still hydrating (e.g. after Google redirect back).
      setLoading(false);
      setHydrated(true);
      setSubscription(prev => ({ ...prev, loading: false }));
    }, AUTH_INIT_TIMEOUT_MS);

    // Async bootstrap: load Supabase client dynamically so a missing env var
    // doesn't crash the entire React tree at module-load time.
    initSafeSupabase().then(async (sb) => {
      if (!active) return;

      if (!sb) {
        console.warn("Supabase client unavailable — rendering without auth");
        applyAuthState(null);
        window.clearTimeout(initFallback);
        return;
      }

      sbRef.current = sb;

      const { data: { subscription: sub } } = sb.auth.onAuthStateChange(
        (event, session) => {
          if (!active) return;
          if (session?.user) {
            observedAuthenticatedSession = session;
          }
          if (!bootstrapped && event === "INITIAL_SESSION") {
            pendingInitialSession = session;
            return;
          }
          applyAuthState(session);
        }
      );
      authUnsub = () => sub.unsubscribe();

      try {
        const { data: { session }, error } = await sb.auth.getSession();
        if (!active) return;
        const bootstrapSeedSession = pendingInitialSession ?? observedAuthenticatedSession ?? null;

        if (error) {
          console.warn("Auth session recovery failed:", error);
          if (observedAuthenticatedSession?.user) {
            applyAuthState(observedAuthenticatedSession);
          } else {
            const recoveredSession = await resolveStableSession(sb, bootstrapSeedSession);
            if (recoveredSession?.user) {
              applyAuthState(recoveredSession);
            } else {
              await clearBrokenLocalSession();
              applyAuthState(null);
            }
          }
        } else {
          const recoveredSession = session ?? await resolveStableSession(sb, bootstrapSeedSession);
          applyAuthState(recoveredSession ?? bootstrapSeedSession);
        }
      } catch (err) {
        if (!active) return;
        console.warn("Auth init crashed:", err);
        if (observedAuthenticatedSession?.user) {
          applyAuthState(observedAuthenticatedSession);
        } else {
          const recoveredSession = await resolveStableSession(sb, pendingInitialSession ?? null);
          if (recoveredSession?.user) {
            applyAuthState(recoveredSession);
          } else {
            await clearBrokenLocalSession();
            applyAuthState(null);
          }
        }
      }

      bootstrapped = true;
      window.clearTimeout(initFallback);
    });

    return () => {
      active = false;
      window.clearTimeout(initFallback);
      authUnsub?.();
    };
  }, [AUTH_INIT_TIMEOUT_MS, applyAuthState, clearBrokenLocalSession, resolveStableSession]);

  // Auto-refresh subscription every 10 minutes when logged in (was 60s — reduced for I/O efficiency)
  // Scale back to 60s or use realtime when traffic grows
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(refreshSubscription, 10 * 60_000);
    return () => clearInterval(interval);
  }, [user, refreshSubscription]);

  const signOut = async () => {
    await sbRef.current?.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, hydrated, subscription, refreshSubscription, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
