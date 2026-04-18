import { useState, useEffect, useCallback } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useNavigate, useSearchParams } from "react-router-dom";
import { initSafeSupabase } from "@/lib/safe-supabase";
import { isDesktopApp } from "@/lib/desktop-bridge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Mail, ArrowLeft, CheckCircle2, RefreshCw } from "lucide-react";

const KNOWN_EXTENSION_IDS = [
];

const EXTENSION_OAUTH_TRIGGER_KEY = "glassai_oauth_triggered_ext";
const WEB_OAUTH_TRIGGER_KEY = "glassai_oauth_triggered_web";
const OAUTH_RECOVERY_KEY = "glassai_oauth_recovery";
const OAUTH_RECOVERY_WINDOW_MS = 12_000;

function markAuthRecoveryWindow() {
  try {
    sessionStorage.setItem(OAUTH_RECOVERY_KEY, String(Date.now() + OAUTH_RECOVERY_WINDOW_MS));
  } catch {
  }
}

function clearAuthRecoveryWindow() {
  try {
    sessionStorage.removeItem(OAUTH_RECOVERY_KEY);
  } catch {
  }
}

function sendTokensToExtension(
  session: { access_token: string; refresh_token?: string; expires_in?: number; user?: { email?: string; id?: string } },
  targetExtensionId?: string,
) {
  const w = window as any;

  const payload = {
    type: "EXTENSION_AUTH_TOKENS",
    access_token: session.access_token,
    refresh_token: session.refresh_token || "",
    expires_in: session.expires_in || 3600,
    email: session.user?.email || "",
    user_id: session.user?.id || "",
  };

  const extensionIds = Array.from(
    new Set([targetExtensionId, ...KNOWN_EXTENSION_IDS].filter((id): id is string => !!id)),
  );

  if (w.chrome?.runtime?.sendMessage) {
    for (const extId of extensionIds) {
      try {
        w.chrome.runtime.sendMessage(extId, payload, () => {
          if (w.chrome.runtime.lastError) {
            console.warn("[AuthPage] Extension token bridge failed:", w.chrome.runtime.lastError.message);
          }
        });
      } catch {
      }
    }
  }

  try {
    const bc = new BroadcastChannel("glassai_ext_auth");
    bc.postMessage(payload);
    setTimeout(() => bc.close(), 1000);
  } catch {
  }
}

function getAuthErrorMessage(err: unknown) {
  const message = err instanceof Error ? err.message : "Auth error";

  if (/supabaseurl is required/i.test(message)) {
    return "Authentication is still booting on this page. Please refresh and try again.";
  }

  return message;
}

async function waitForAuthClient(timeoutMs = 12000, intervalMs = 250) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const supabase = await initSafeSupabase();
    if (supabase) return supabase;
    await new Promise((resolve) => window.setTimeout(resolve, intervalMs));
  }

  throw new Error("Authentication is still booting on this page. Please refresh and try again.");
}

export default function AuthPage() {
  const { user, session, loading: authLoading, hydrated: authHydrated } = useAuth();
  usePageTitle("Sign In");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgot, setIsForgot] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState(searchParams.get("invite") || "");
  const [loading, setLoading] = useState(false);
  const [showVerification, setShowVerification] = useState(false);
  const [signupEmail, setSignupEmail] = useState("");
  const isDesktop = isDesktopApp();
  const isExtensionLogin = searchParams.get("extension_login") === "true";
  const isAutoReauth = searchParams.get("auto_reauth") === "true";
  const shouldAutoStartGoogle = searchParams.get("oauth") === "google";
  const extensionIdFromUrl = searchParams.get("ext_id") || "";
  const rawNextPath = searchParams.get("next") || "";
  const safeNextPath = rawNextPath.startsWith("/") && !rawNextPath.startsWith("//") ? rawNextPath : "";
  const postAuthPath = safeNextPath || (inviteCode.trim() ? "/b/innov8" : "/dashboard");
  const emailRedirectUrl = `${window.location.origin}${postAuthPath}`;
  const oauthRedirectUrl = (() => {
    const params = new URLSearchParams();
    if (inviteCode.trim()) params.set("invite", inviteCode.trim());
    if (safeNextPath) params.set("next", safeNextPath);
    const query = params.toString();
    return `${window.location.origin}/auth${query ? `?${query}` : ""}`;
  })();
  const extensionAuthRedirectUri = (() => {
    const params = new URLSearchParams({ extension_login: "true" });
    if (isAutoReauth) params.set("auto_reauth", "true");
    if (extensionIdFromUrl) params.set("ext_id", extensionIdFromUrl);
    return `${window.location.origin}/auth?${params.toString()}`;
  })();
  const isOAuthCallback = typeof window !== "undefined"
    && (window.location.hash.includes("access_token") || window.location.hash.includes("refresh_token"));

  useEffect(() => {
    if (inviteCode.trim() && !isForgot) {
      setIsSignUp(true);
    }
  }, [inviteCode, isForgot]);

  const getAuthClient = useCallback(async () => {
    return waitForAuthClient();
  }, []);

  const finalizeWebAuthRedirect = useCallback(async (seedSession?: { user?: { id?: string } | null } | null) => {
    if (seedSession?.user) {
      navigate(postAuthPath, { replace: true });
      return;
    }

    const supabase = await getAuthClient();

    for (let attempt = 0; attempt < 40; attempt += 1) {
      const { data: { session: restoredSession } } = await supabase.auth.getSession();
      if (restoredSession?.user) {
        navigate(postAuthPath, { replace: true });
        return;
      }

      await new Promise((resolve) => window.setTimeout(resolve, 125));
    }

    throw new Error("Google sign-in completed, but the session did not finish restoring. Please try again.");
  }, [getAuthClient, navigate, postAuthPath]);

  const startGoogleSignIn = useCallback(async () => {
    const { createLovableAuth } = await import("@lovable.dev/cloud-auth-js");
    const auth = createLovableAuth();

    const result = await auth.signInWithOAuth("google", {
      redirect_uri: isExtensionLogin ? extensionAuthRedirectUri : oauthRedirectUrl,
    });

    if (result?.error) {
      throw result.error;
    }

    if ("tokens" in result && result.tokens) {
      markAuthRecoveryWindow();
      const supabase = await getAuthClient();
      const { error } = await supabase.auth.setSession(result.tokens);
      if (error) throw error;
    }

    return result;
  }, [extensionAuthRedirectUri, getAuthClient, isExtensionLogin, oauthRedirectUrl]);

  const handleResendConfirmation = useCallback(async () => {
    try {
      const supabase = await getAuthClient();
      const { error } = await supabase.auth.resend({ type: "signup", email: signupEmail });
      if (error) throw error;
      toast.success("Confirmation email resent!");
    } catch (err: unknown) {
      toast.error(getAuthErrorMessage(err));
    }
  }, [getAuthClient, signupEmail]);

  useEffect(() => {
    if (user || !isOAuthCallback) return;

    let cancelled = false;

    // Clear any auto-OAuth-trigger flags so we never re-loop into Google
    // while we're consuming a fresh callback from the URL hash.
    try {
      sessionStorage.removeItem(EXTENSION_OAUTH_TRIGGER_KEY);
      sessionStorage.removeItem(WEB_OAUTH_TRIGGER_KEY);
    } catch {
      // sessionStorage may be unavailable in restricted contexts
    }

    const finishOAuthCallback = async () => {
      setLoading(true);
      let redirectCompleted = false;

      try {
        const hash = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : window.location.hash;
        const params = new URLSearchParams(hash);
        const accessToken = params.get("access_token");
        const refreshToken = params.get("refresh_token");

        if (!accessToken || !refreshToken) {
          throw new Error("Google sign-in response was incomplete. Please try again.");
        }

        // Strip the hash IMMEDIATELY so a re-render can't re-enter this effect
        // and so the browser stops treating the page as "still loading OAuth".
        window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`);

        markAuthRecoveryWindow();
        const supabase = await getAuthClient();
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (error) throw error;

        if (!isExtensionLogin) {
          await finalizeWebAuthRedirect(data.session);
          redirectCompleted = true;
          return;
        }
      } catch (err: unknown) {
        clearAuthRecoveryWindow();
        if (!cancelled) {
          toast.error(getAuthErrorMessage(err));
        }
      } finally {
        if (!cancelled && !redirectCompleted) {
          setLoading(false);
        }
      }
    };

    void finishOAuthCallback();

    return () => {
      cancelled = true;
    };
  }, [finalizeWebAuthRedirect, getAuthClient, isExtensionLogin, isOAuthCallback, user]);

  useEffect(() => {
    if (!isExtensionLogin || user || loading || isOAuthCallback) return;
    const alreadyTriggered = sessionStorage.getItem(EXTENSION_OAUTH_TRIGGER_KEY);
    if (alreadyTriggered) return;
    sessionStorage.setItem(EXTENSION_OAUTH_TRIGGER_KEY, "1");
    const t = setTimeout(() => {
      void (async () => {
        try {
          await startGoogleSignIn();
        } catch (err: unknown) {
          toast.error(getAuthErrorMessage(err));
          sessionStorage.removeItem(EXTENSION_OAUTH_TRIGGER_KEY);
        }
      })();
    }, 400);
    return () => clearTimeout(t);
  }, [isExtensionLogin, user, loading, startGoogleSignIn, isOAuthCallback]);

  useEffect(() => {
    if (isExtensionLogin || user || loading || isForgot || isDesktop || !shouldAutoStartGoogle || isOAuthCallback) return;
    const alreadyTriggered = sessionStorage.getItem(WEB_OAUTH_TRIGGER_KEY);
    if (alreadyTriggered) return;
    sessionStorage.setItem(WEB_OAUTH_TRIGGER_KEY, "1");

    const t = setTimeout(() => {
      void (async () => {
        try {
          await startGoogleSignIn();
        } catch (err: unknown) {
          toast.error(getAuthErrorMessage(err));
          sessionStorage.removeItem(WEB_OAUTH_TRIGGER_KEY);
        }
      })();
    }, 200);

    return () => clearTimeout(t);
  }, [isDesktop, isExtensionLogin, isForgot, isOAuthCallback, loading, shouldAutoStartGoogle, startGoogleSignIn, user]);

  useEffect(() => {
    if (user) {
      clearAuthRecoveryWindow();
      sessionStorage.removeItem(EXTENSION_OAUTH_TRIGGER_KEY);
      sessionStorage.removeItem(WEB_OAUTH_TRIGGER_KEY);
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authHydrated && !isOAuthCallback) {
      setLoading(false);
    }
  }, [authHydrated, isOAuthCallback]);

  useEffect(() => {
    if (user && session && isExtensionLogin) {
      sendTokensToExtension({
        access_token: session.access_token,
        refresh_token: undefined,
        expires_in: session.expires_in,
        user: { email: user.email, id: user.id },
      }, extensionIdFromUrl);

      if (isAutoReauth) {
        toast.success("Session refreshed! Closing this tab...");
        setTimeout(() => {
          try { window.close(); } catch { navigate("/dashboard", { replace: true }); }
        }, 1500);
        return;
      }

      toast.success("Signed in! You can return to the extension now.");
      const timer = setTimeout(() => navigate("/dashboard", { replace: true }), 3000);
      return () => clearTimeout(timer);
    } else if (user && session && !isExtensionLogin) {
      navigate(postAuthPath, { replace: true });
    }
  }, [user, session, isExtensionLogin, isAutoReauth, navigate, extensionIdFromUrl, postAuthPath]);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const supabase = await getAuthClient();

      if (isForgot) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        toast.success("Check your email for a reset link");
        setIsForgot(false);
      } else if (isSignUp) {
        if (inviteCode.trim()) {
          const { data: validateResult, error: valErr } = await supabase.functions.invoke("validate-invite", {
            body: { action: "validate", invite_code: inviteCode.trim().toLowerCase() },
          });
          if (valErr || !validateResult?.valid) {
            toast.error(validateResult?.reason || "Invalid invite code");
            setLoading(false);
            return;
          }
        }
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: emailRedirectUrl },
        });
        if (error) throw error;
        if (inviteCode.trim()) {
          await supabase.functions.invoke("validate-invite", {
            body: { action: "redeem", invite_code: inviteCode.trim().toLowerCase() },
          });
        }
        setSignupEmail(email);
        setShowVerification(true);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (!isExtensionLogin) navigate(postAuthPath);
      }
    } catch (err: unknown) {
      toast.error(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    let redirected = false;
    try {
      sessionStorage.removeItem(EXTENSION_OAUTH_TRIGGER_KEY);
      sessionStorage.removeItem(WEB_OAUTH_TRIGGER_KEY);
      const result = await startGoogleSignIn();
      if (result && (result as { redirected?: boolean }).redirected) {
        redirected = true;
        return;
      }
    } catch (err: unknown) {
      toast.error(getAuthErrorMessage(err));
      sessionStorage.removeItem(WEB_OAUTH_TRIGGER_KEY);
    } finally {
      if (!redirected) {
        setLoading(false);
      }
    }
  };

  if (showVerification) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background bg-grid bg-radial-glow p-4">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 glow-primary">
              <Mail className="h-7 w-7 text-primary" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-foreground">Check Your Inbox</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              We sent a confirmation link to
            </p>
            <p className="text-sm font-semibold text-foreground mt-1">{signupEmail}</p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div className="text-sm text-muted-foreground">
                <p className="font-medium text-foreground">Click the link in your email</p>
                <p className="mt-0.5">This confirms your account and returns you to the broker command center automatically.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <RefreshCw className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
              <div className="text-sm text-muted-foreground">
                <p>Don&apos;t see it? Check your <span className="font-medium text-foreground">spam folder</span> or wait a minute.</p>
              </div>
            </div>

            <Button
              variant="outline"
              className="w-full gap-2 text-xs"
              onClick={handleResendConfirmation}
            >
              <Mail className="h-3.5 w-3.5" />
              Resend Confirmation Email
            </Button>
          </div>

          <button
            onClick={() => { setShowVerification(false); setIsSignUp(false); }}
            className="flex items-center gap-1.5 mx-auto text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to sign in
          </button>
        </div>
      </div>
    );
  }

  if (authLoading && isOAuthCallback) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background bg-grid bg-radial-glow p-4">
        <div className="text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 glow-primary">
            <span className="text-2xl font-bold text-primary">G</span>
          </div>
          <div className="w-8 h-8 mx-auto border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Signing you in…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background bg-grid bg-radial-glow p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 glow-primary">
            <span className="text-2xl font-bold text-primary">G</span>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight">
            <span className="text-gradient-primary">Glass AI</span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isForgot ? "Reset your password" : isSignUp ? "Create your account" : "Sign in to your account"}
          </p>
          {isDesktop && !isForgot && !isSignUp && (
            <p className="mt-3 text-xs text-muted-foreground/80 bg-secondary/50 rounded-lg px-4 py-2 border border-border/50">
              💡 Signed up with Google? Set a password first at{" "}
              <a href="https://glassai.dev" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                glassai.dev
              </a>{" "}
              → Settings → Set Password for Desktop
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-8 shadow-lg">
          {!isForgot && !isDesktop && (
            <Button
              variant="outline"
              className="mb-6 w-full gap-2 border-border"
              onClick={handleGoogle}
              disabled={loading}
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              Continue with Google
            </Button>
          )}

          {!isForgot && !isDesktop && (
            <div className="relative mb-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-card px-2 text-muted-foreground">or continue with email</span>
              </div>
            </div>
          )}

          <form onSubmit={handleEmailAuth} className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="mt-1"
              />
            </div>

            {isSignUp && !isForgot && inviteCode && (
              <div>
                <Label htmlFor="invite">Invite Code</Label>
                <Input
                  id="invite"
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="Have an invite code?"
                  className="mt-1 font-mono"
                />
              </div>
            )}

            {!isForgot && (
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  className="mt-1"
                />
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading
                ? "Loading..."
                : isForgot
                ? "Send Reset Link"
                : isSignUp
                ? "Create Account"
                : "Sign In"}
            </Button>
          </form>

          <div className="mt-4 flex flex-col gap-2 text-center text-sm">
            {!isForgot && (
              <button
                type="button"
                onClick={() => setIsForgot(true)}
                className="text-muted-foreground hover:text-primary transition-colors"
              >
                Forgot password?
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setIsForgot(false);
                setIsSignUp(!isSignUp);
              }}
              className="text-muted-foreground hover:text-primary transition-colors"
            >
              {isSignUp ? "Already have an account? Sign in" : "Don't have an account? Sign up"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
