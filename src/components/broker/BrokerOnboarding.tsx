/**
 * Broker Onboarding Flow
 * 
 * Multi-step wizard for insurance brokers:
 * 1. Account Setup (auth)
 * 2. Connect Email (Google/Outlook OAuth)
 * 3. Meet Your Agent (assign dedicated VTB agent)
 * 4. Add Branding (logo, colors, tagline)
 * 5. Try It (fork: Benefit Companion vs Campaign)
 */
import { useEffect, useState } from "react";
import { createLovableAuth } from "@lovable.dev/cloud-auth-js";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useBranding } from "@/contexts/BrandingContext";
import { initSafeSupabase } from "@/lib/safe-supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Shield, Mail, Sparkles, Palette, Rocket, ArrowRight, ArrowLeft,
  CheckCircle2, Upload, Heart, Users, Loader2, Globe,
} from "lucide-react";
import { EmailOAuthPrivacyNotice } from "./PrivacyNotice";

// ── Types ──

export interface BrokerOnboardingState {
  step: number;
  emailConnected: boolean;
  agentAssigned: boolean;
  brandConfigured: boolean;
  trialPath: "benefit-companion" | "campaign" | null;
}

const STEPS = [
  { key: "account", label: "Create Account", icon: Shield },
  { key: "email", label: "Connect Email", icon: Mail },
  { key: "agent", label: "Meet Your Agent", icon: Sparkles },
  { key: "brand", label: "Add Branding", icon: Palette },
  { key: "try", label: "Try It", icon: Rocket },
] as const;

const brokerCloudAuth = createLovableAuth();

function getBrokerAuthErrorMessage(err: unknown) {
  const message = err instanceof Error ? err.message : "Authentication failed";

  if (/email.*not confirmed/i.test(message)) {
    return "Please verify your email from your inbox, then sign in.";
  }

  if (/invalid login credentials/i.test(message)) {
    return "Email or password is incorrect.";
  }

  return message;
}

// ── Step Components ──

function StepAccount({ onComplete }: { onComplete: () => void }) {
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(true);
  const [showVerification, setShowVerification] = useState(false);
  const [signupEmail, setSignupEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const brokerRedirectUrl = typeof window !== "undefined"
    ? `${window.location.origin}${window.location.pathname}`
    : "/b/innov8";
  const isOAuthCallback = typeof window !== "undefined"
    && (window.location.hash.includes("access_token") || window.location.hash.includes("refresh_token"));

  useEffect(() => {
    if (typeof window === "undefined" || user || !isOAuthCallback) return;

    let cancelled = false;

    const finishOAuthCallback = async () => {
      setLoading(true);
      try {
        const supabase = await initSafeSupabase();
        if (!supabase) {
          throw new Error("Account services are still loading. Please refresh and try again.");
        }

        const hash = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : window.location.hash;
        const params = new URLSearchParams(hash);
        const accessToken = params.get("access_token");
        const refreshToken = params.get("refresh_token");

        if (!accessToken || !refreshToken) {
          throw new Error("Google sign-in response was incomplete. Please try again.");
        }

        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (error) throw error;

        window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`);
        if (!cancelled) {
          toast.success("Signed in successfully.");
          onComplete();
        }
      } catch (err: unknown) {
        if (!cancelled) {
          toast.error(getBrokerAuthErrorMessage(err));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void finishOAuthCallback();

    return () => {
      cancelled = true;
    };
  }, [isOAuthCallback, onComplete, user]);

  if (user) {
    return (
      <div className="text-center py-8">
        <CheckCircle2 className="w-12 h-12 text-primary mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">Welcome back!</h3>
        <p className="text-muted-foreground mb-6">Signed in as {user.email}</p>
        <Button onClick={onComplete} className="bg-primary text-primary-foreground">
          Continue <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const supabase = await initSafeSupabase();
      if (!supabase) {
        throw new Error("Account services are still loading. Please refresh and try again.");
      }

      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: brokerRedirectUrl },
        });
        if (error) throw error;
        setSignupEmail(email);
        setShowVerification(true);
        toast.success("Check your email to verify your account!");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Welcome back!");
        onComplete();
      }
    } catch (err: unknown) {
      toast.error(getBrokerAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      // Try to clean up any stale local session first (non-blocking)
      try {
        const supabase = await initSafeSupabase();
        if (supabase) await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      } catch { /* ignore */ }

        const result = await brokerCloudAuth.signInWithOAuth("google", {
        redirect_uri: brokerRedirectUrl,
      });

      if (result.error) {
        toast.error(result.error.message);
        return;
      }

      // Most flows redirect to Google — browser navigates away
      if (result.redirected) return;

      // If tokens returned directly (rare), set session
      const sb = await initSafeSupabase();
      if (sb) {
        await sb.auth.setSession(result.tokens);
      }
      onComplete();
    } catch (err) {
      toast.error(getBrokerAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (showVerification) {
    return (
      <div className="max-w-sm mx-auto text-center">
        <Mail className="w-12 h-12 text-primary mx-auto mb-4" />
        <h3 className="text-xl font-semibold mb-2">Check Your Inbox</h3>
        <p className="text-sm text-muted-foreground">
          We sent a verification link to
        </p>
        <p className="text-sm font-medium text-foreground mt-1 break-all">{signupEmail}</p>

        <Card className="mt-4 text-left border-border">
          <CardContent className="pt-6 space-y-2 text-sm text-muted-foreground">
            <p>Open the email and confirm your account.</p>
            <p>Then come back here and sign in to continue onboarding.</p>
          </CardContent>
        </Card>

        <Button
          variant="outline"
          className="w-full mt-4"
          onClick={() => {
            setShowVerification(false);
            setIsSignUp(false);
          }}
        >
          Continue to Sign In
        </Button>
      </div>
    );
  }

  if (loading && isOAuthCallback) {
    return (
      <div className="max-w-sm mx-auto text-center py-8">
        <Loader2 className="w-10 h-10 text-primary mx-auto mb-4 animate-spin" />
        <h3 className="text-lg font-semibold mb-2">Finishing Google sign-in</h3>
        <p className="text-sm text-muted-foreground">We&apos;re attaching your session and moving you to the next step.</p>
      </div>
    );
  }

  return (
    <div className="max-w-sm mx-auto">
      <div className="text-center mb-6">
        <h3 className="text-xl font-semibold mb-1">Let&apos;s get you into your workspace</h3>
        <p className="text-sm text-muted-foreground">Start free now, then connect the rest only when it makes sense.</p>
      </div>

      <Button variant="outline" className="w-full mb-4 gap-2" onClick={handleGoogle} disabled={loading}>
        <Globe className="w-4 h-4" />
        Continue with Google
      </Button>

      <div className="relative mb-4">
        <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border" /></div>
        <div className="relative flex justify-center text-xs"><span className="bg-background px-2 text-muted-foreground">or</span></div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <Label htmlFor="email" className="text-xs">Email</Label>
          <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="broker@agency.com" required />
        </div>
        <div>
          <Label htmlFor="password" className="text-xs">Password</Label>
          <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} />
        </div>
        <Button type="submit" className="w-full bg-primary text-primary-foreground" disabled={loading}>
          {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {isSignUp ? "Create Account" : "Sign In"}
        </Button>
      </form>
      <button
        onClick={() => setIsSignUp(!isSignUp)}
        className="mt-3 text-xs text-muted-foreground hover:text-foreground transition-colors w-full text-center"
      >
        {isSignUp ? "Already have an account? Sign in" : "Need an account? Sign up"}
      </button>
    </div>
  );
}

function StepConnectEmail({ onComplete, onSkip }: { onComplete: () => void; onSkip: () => void }) {
  const [connecting, setConnecting] = useState(false);

  const connectGoogle = async () => {
    setConnecting(true);
    // Redirect to settings page with gmail callback flow
    window.location.href = "/settings?connect_email=google&onboarding=broker";
  };

  const connectOutlook = async () => {
    setConnecting(true);
    window.location.href = "/settings?connect_email=outlook&onboarding=broker";
  };

  return (
    <div className="max-w-md mx-auto text-center">
      <Mail className="w-12 h-12 text-primary mx-auto mb-4" />
      <h3 className="text-xl font-semibold mb-2">Next, connect your work email</h3>
      <p className="text-sm text-muted-foreground mb-6">
        Link your inbox so your agent can draft and send outreach campaigns on your behalf. You always review before anything sends.
      </p>

      <div className="space-y-3 mb-6">
        <Button variant="outline" className="w-full gap-2" onClick={connectGoogle} disabled={connecting}>
          <Globe className="w-4 h-4" />
          Connect Google Workspace
        </Button>
        <Button variant="outline" className="w-full gap-2" onClick={connectOutlook} disabled={connecting}>
          <Mail className="w-4 h-4" />
          Connect Microsoft Outlook
        </Button>
      </div>

      <EmailOAuthPrivacyNotice />

      <button onClick={onSkip} className="text-xs text-muted-foreground hover:text-foreground transition-colors mt-4">
        Skip for now — I'll connect later
      </button>
    </div>
  );
}

function StepMeetAgent({ onComplete }: { onComplete: () => void }) {
  return (
    <div className="max-w-md mx-auto text-center">
      <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
        <Sparkles className="w-8 h-8 text-primary" />
      </div>
      <h3 className="text-xl font-semibold mb-2">Turn on your broker assistant</h3>
      <p className="text-sm text-muted-foreground mb-6">
        Your dedicated agent handles prospecting, outreach drafts, CRM updates, and follow-ups.
        Everything runs through you — nothing sends without your approval.
      </p>

      <Card className="text-left mb-6 border-primary/20">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-base">Glass Broker Agent</CardTitle>
              <CardDescription className="text-xs">Prospecting • Outreach • CRM • Follow-up</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="flex flex-wrap gap-1.5">
            {["Draft campaigns", "Find prospects", "Auto-CRM", "Follow-up reminders", "Benefit Companion"].map(s => (
              <Badge key={s} variant="secondary" className="text-[10px]">{s}</Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <Button onClick={onComplete} className="bg-primary text-primary-foreground">
        Turn It On <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </div>
  );
}

function StepBranding({ onComplete, onSkip }: { onComplete: () => void; onSkip: () => void }) {
  const { user } = useAuth();
  const [agencyName, setAgencyName] = useState("");
  const [tagline, setTagline] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!user || !agencyName.trim()) {
      toast.error("Please enter your agency name");
      return;
    }
    setSaving(true);
    try {
      const supabase = await initSafeSupabase();
      if (!supabase) {
        throw new Error("Branding services are still loading. Please refresh and try again.");
      }

      const slug = agencyName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const { error } = await supabase.from("client_branding").insert({
        user_id: user.id,
        client_name: agencyName.trim(),
        client_slug: slug,
        tagline: tagline.trim() || null,
        agency_name: agencyName.trim(),
        source: "broker_onboarding",
      });
      if (error && error.code !== "23505") throw error; // ignore duplicate
      toast.success("Branding saved!");
      onComplete();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save branding");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <div className="text-center mb-6">
        <Palette className="w-12 h-12 text-primary mx-auto mb-4" />
        <h3 className="text-xl font-semibold mb-2">Add your agency name</h3>
        <p className="text-sm text-muted-foreground">
          Your clients will see your agency name and branding. You can add logo and colors later.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <Label htmlFor="agency" className="text-xs">Agency Name</Label>
          <Input id="agency" value={agencyName} onChange={e => setAgencyName(e.target.value)} placeholder="Acme Benefits Group" />
        </div>
        <div>
          <Label htmlFor="tagline" className="text-xs">Tagline (optional)</Label>
          <Input id="tagline" value={tagline} onChange={e => setTagline(e.target.value)} placeholder="Your partner in employee benefits" />
        </div>
      </div>

      <div className="flex gap-3 mt-6">
        <Button variant="outline" onClick={onSkip} className="flex-1">Skip for now</Button>
        <Button onClick={handleSave} disabled={saving} className="flex-1 bg-primary text-primary-foreground">
          {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          Save & Continue
        </Button>
      </div>
    </div>
  );
}

function StepTryIt({ onSelectPath }: { onSelectPath: (path: "benefit-companion" | "campaign") => void }) {
  return (
    <div className="max-w-lg mx-auto">
      <div className="text-center mb-6">
        <Rocket className="w-12 h-12 text-primary mx-auto mb-4" />
        <h3 className="text-xl font-semibold mb-2">Pick your first win</h3>
        <p className="text-sm text-muted-foreground">Choose the most natural next move — you can come back for the other anytime.</p>
      </div>

      <div className="grid gap-4">
        <Card
          className="cursor-pointer hover:border-pink-400/30 transition-all group"
          onClick={() => onSelectPath("benefit-companion")}
        >
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-pink-500/10 flex items-center justify-center text-pink-400">
                <Heart className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <CardTitle className="text-base">Set Up Benefit Companion</CardTitle>
                <CardDescription className="text-xs">Create a client portal — takes 2 minutes</CardDescription>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-pink-400 transition-colors" />
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-muted-foreground">
              Give your clients a free benefits portal. They get plan info, you stay top-of-mind year-round.
            </p>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:border-amber-400/30 transition-all group"
          onClick={() => onSelectPath("campaign")}
        >
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
                <Users className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <CardTitle className="text-base">Launch a Prospecting Campaign</CardTitle>
                <CardDescription className="text-xs">Upload prospects & let your agent draft outreach</CardDescription>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-amber-400 transition-colors" />
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-xs text-muted-foreground">
              Upload a CSV of prospects. Your agent drafts personalized campaigns. You review and launch.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ── Main Onboarding Component ──

interface BrokerOnboardingProps {
  onComplete: (path: "benefit-companion" | "campaign") => void;
  initialStep?: number;
}

export default function BrokerOnboarding({ onComplete, initialStep = 0 }: BrokerOnboardingProps) {
  const { user } = useAuth();
  const [step, setStep] = useState(initialStep);
  const { brand } = useBranding();
  const primaryColor = brand?.color_primary || "#00e5ff";
  const minStep = user ? 1 : 0;
  const activeStep = Math.min(Math.max(step, minStep), STEPS.length - 1);
  const activeStepMeta = STEPS[activeStep];

  const activeStepDescriptions = [
    "Create your account or sign in so we know where to save your setup.",
    "Connect your inbox only when you&apos;re ready to draft and send outreach.",
    "Enable your broker assistant so it can handle the busywork with your approval.",
    "Add your agency name now, or skip and brand it later.",
    "Choose the first workflow you want to launch.",
  ] as const;

  useEffect(() => {
    if (step !== activeStep) {
      setStep(activeStep);
    }
  }, [activeStep, step]);

  const next = () => setStep((s) => Math.min(Math.max(s, minStep) + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(Math.min(s, STEPS.length - 1) - 1, minStep));

  return (
    <div className="min-h-[60vh] py-8">
      <div className="max-w-2xl mx-auto mb-8 px-4">
        <div className="rounded-2xl border border-border bg-card/60 p-4 md:p-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-primary/80">Next recommended step</p>
          <div className="mt-2 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-foreground">{activeStepMeta?.label ?? "Continue"}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {activeStepDescriptions[activeStep]}
              </p>
            </div>
            {activeStep > minStep && activeStep < STEPS.length - 1 && (
              <Button variant="outline" size="sm" onClick={back} className="gap-1 self-start">
                <ArrowLeft className="w-3.5 h-3.5" />
                Previous
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Step content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeStep}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.25 }}
          className="px-4"
        >
          {activeStep === 0 && <StepAccount onComplete={next} />}
          {activeStep === 1 && <StepConnectEmail onComplete={next} onSkip={next} />}
          {activeStep === 2 && <StepMeetAgent onComplete={next} />}
          {activeStep === 3 && <StepBranding onComplete={next} onSkip={next} />}
          {activeStep === 4 && <StepTryIt onSelectPath={onComplete} />}
        </motion.div>
      </AnimatePresence>

      {activeStep > minStep && activeStep < STEPS.length - 1 && (
        <div className="max-w-lg mx-auto mt-6 px-4">
          <button
            onClick={back}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-3 h-3" /> Go back
          </button>
        </div>
      )}
    </div>
  );
}
