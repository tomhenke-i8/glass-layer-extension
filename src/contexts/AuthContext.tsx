import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";
import { getTierByProductId, type TierId } from "@/lib/stripe-tiers";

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
  subscription: defaultSub,
  refreshSubscription: async () => {},
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [subscription, setSubscription] = useState<SubscriptionState>(defaultSub);
  const AUTH_INIT_TIMEOUT_MS = 10_000;

  const mintSsoCookie = useCallback(async () => {
    try {
      await supabase.functions.invoke("sso-mint");
    } catch (e) {
      console.warn("SSO cookie mint failed:", e);
    }
  }, []);

  const refreshSubscription = useCallback(async () => {
    try {
      const { data, error } = await supabase.functions.invoke("check-subscription");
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
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      // no-op: best effort local cleanup only
    }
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
    const initFallback = window.setTimeout(() => {
      if (!active) return;
      console.warn("Auth initialization timeout — allowing UI recovery");
      void clearBrokenLocalSession();
      applyAuthState(null);
      bootstrapped = true;
    }, AUTH_INIT_TIMEOUT_MS);

    const { data: { subscription: authSub } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!active) return;

        // Let getSession() finish restoring from storage before we trust the
        // initial auth snapshot. This prevents branded routes from rendering
        // user-bound queries before the access token is actually ready.
        if (!bootstrapped && event === "INITIAL_SESSION") return;

        applyAuthState(session);
      }
    );

    supabase.auth.getSession()
      .then(async ({ data: { session }, error }) => {
        if (!active) return;

        if (error) {
          console.warn("Auth session recovery failed:", error);
          await clearBrokenLocalSession();
          applyAuthState(null);
          bootstrapped = true;
          return;
        }

        applyAuthState(session);
        bootstrapped = true;
      })
      .catch(async (err) => {
        if (!active) return;
        console.warn("Auth init crashed:", err);
        await clearBrokenLocalSession();
        applyAuthState(null);
        bootstrapped = true;
      })
      .finally(() => {
        window.clearTimeout(initFallback);
      });

    return () => {
      active = false;
      window.clearTimeout(initFallback);
      authSub.unsubscribe();
    };
  }, [AUTH_INIT_TIMEOUT_MS, applyAuthState, clearBrokenLocalSession]);

  // Auto-refresh subscription every 10 minutes when logged in (was 60s — reduced for I/O efficiency)
  // Scale back to 60s or use realtime when traffic grows
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(refreshSubscription, 10 * 60_000);
    return () => clearInterval(interval);
  }, [user, refreshSubscription]);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, subscription, refreshSubscription, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
