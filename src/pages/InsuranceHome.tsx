import { useState, useEffect, Suspense } from "react";
import { motion } from "framer-motion";
import { useBranding } from "@/contexts/BrandingContext";
import { useAuth } from "@/contexts/AuthContext";
import { lazyWithRetry } from "@/lib/lazy-with-retry";
import {
  Users, Mail, Palette, Rocket, Heart, RefreshCw,
  ArrowRight, CheckCircle2, ChevronRight, Shield, Sparkles, CalendarCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import ErrorBoundary from "@/components/ErrorBoundary";

const BROKER_ONBOARDING_PENDING_KEY = "broker-onboarding-pending";

function getBrokerOnboardingPending(): boolean {
  if (typeof window === "undefined") return false;

  try {
    return window.sessionStorage.getItem(BROKER_ONBOARDING_PENDING_KEY) === "1";
  } catch {
    return false;
  }
}

function setBrokerOnboardingPending(): void {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(BROKER_ONBOARDING_PENDING_KEY, "1");
  } catch {
    // ignore session storage failures
  }
}

function clearBrokerOnboardingPending(): void {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.removeItem(BROKER_ONBOARDING_PENDING_KEY);
  } catch {
    // ignore session storage failures
  }
}

// Lazy-load broker components so their top-level Supabase imports
// don't crash the page if env vars are missing (published custom domain)
const BrokerOnboarding = lazyWithRetry(() => import("@/components/broker/BrokerOnboarding"), "broker:onboarding");
const ProspectUpload = lazyWithRetry(() => import("@/components/broker/ProspectUpload"), "broker:prospect-upload");
const LeadPool = lazyWithRetry(() => import("@/components/leads/LeadPool"), "broker:lead-pool");
const CampaignDraftReview = lazyWithRetry(() => import("@/components/broker/CampaignDraftReview"), "broker:campaign-draft-review");
const BrokerBookingManager = lazyWithRetry(() => import("@/components/broker/BrokerBookingManager"), "broker:booking-manager");
const BrokerAnalyticsSummary = lazyWithRetry(() => import("@/components/broker/BrokerAnalyticsSummary"), "broker:analytics-summary");

// ── Broker Task Cards ──

interface BrokerTask {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  color: string;
  tag: string;
  action: string;
}

const BROKER_TASKS: BrokerTask[] = [
  {
    id: "prospecting",
    title: "Client Prospecting",
    description: "Find and qualify new prospects. Upload a CSV or let your agent discover leads from your network.",
    icon: Users,
    color: "text-cyan-400",
    tag: "Agent-Powered",
    action: "Start Prospecting",
  },
  {
    id: "benefit-companion",
    title: "Benefit Companion Setup",
    description: "Set up a client's Benefit Companion portal — the freemium tool that keeps you top-of-mind year-round.",
    icon: Heart,
    color: "text-pink-400",
    tag: "Cornerstone Tool",
    action: "Set Up Client",
  },
  {
    id: "scheduling",
    title: "Scheduling & Booking",
    description: "Create a booking page so prospects and clients can schedule meetings on your calendar — like Calendly, built in.",
    icon: CalendarCheck,
    color: "text-violet-400",
    tag: "Built-In",
    action: "Manage Booking Pages",
  },
  {
    id: "onboarding-renewals",
    title: "Client Onboarding & Renewals",
    description: "Automate enrollment workflows, document collection, and renewal reminders for your book of business.",
    icon: RefreshCw,
    color: "text-emerald-400",
    tag: "Workflow",
    action: "Manage Clients",
  },
  {
    id: "outreach",
    title: "Launch a Campaign",
    description: "Your agent drafts personalized outreach campaigns with optional booking links. Review, edit, and launch.",
    icon: Rocket,
    color: "text-amber-400",
    tag: "VTB Agent",
    action: "Build Campaign",
  },
];

// ── View modes ──
type ViewMode = "landing" | "onboarding" | "campaign-builder" | "benefit-setup" | "scheduling" | "dashboard";

function SectionFallback({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <div className="rounded-xl border border-border bg-card p-6 text-center my-8 mx-auto max-w-lg">
      <h3 className="text-base font-semibold text-foreground">{title} hit a loading issue</h3>
      <p className="mt-2 text-sm text-muted-foreground">Go back or reload to try again.</p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        {onBack && (
          <Button variant="outline" size="sm" onClick={onBack}>← Back to Command Center</Button>
        )}
        <Button size="sm" onClick={() => window.location.reload()} className="bg-primary text-primary-foreground">Reload page</Button>
      </div>
    </div>
  );
}

export default function InsuranceHome() {
  const { brand } = useBranding();
  const { user, loading: authLoading } = useAuth();
  const [view, setView] = useState<ViewMode>(() => getBrokerOnboardingPending() ? "onboarding" : "landing");
  const [prospectCount, setProspectCount] = useState(0);
  const brandName = brand?.client_name || "Innov8 Healthcare";
  const tagline = brand?.tagline || "The Broker Operating System";
  const primaryColor = brand?.color_primary || "#00e5ff";

  const openOnboarding = () => {
    setBrokerOnboardingPending();
    setView("onboarding");
  };

  const returnToLanding = () => {
    clearBrokerOnboardingPending();
    setView("landing");
  };

  useEffect(() => {
    document.title = `${brandName} — ${tagline}`;
  }, [brandName, tagline]);

  useEffect(() => {
    if (user) return;
    if (view === "landing" && getBrokerOnboardingPending()) {
      setView("onboarding");
    }
  }, [user, view]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="animate-pulse text-sm text-muted-foreground">Loading…</div>
      </div>
    );
  }

  // ── Onboarding completion handler ──
  const handleOnboardingComplete = (path: "benefit-companion" | "campaign") => {
    clearBrokerOnboardingPending();

    if (path === "campaign") {
      setView("campaign-builder");
    } else {
      setView("benefit-setup");
    }
  };

  // ── Task card click handler ──
  const handleTaskClick = (taskId: string) => {
    if (!user) {
      openOnboarding();
      return;
    }
    switch (taskId) {
      case "prospecting":
      case "outreach":
        setView("campaign-builder");
        break;
      case "benefit-companion":
        setView("benefit-setup");
        break;
      case "scheduling":
        setView("scheduling");
        break;
      default:
        setView("dashboard");
    }
  };

  // ── Render views ──

  if (view === "onboarding") {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <NavBar brandName={brandName} primaryColor={primaryColor} logoUrl={brand?.logo_url} onLogoClick={returnToLanding} />
        <div className="pt-20">
          <Suspense fallback={<div className="p-8 text-center text-muted-foreground text-sm animate-pulse">Loading…</div>}>
            <ErrorBoundary fallback={<SectionFallback title="Onboarding" onBack={returnToLanding} />}>
              <BrokerOnboarding onComplete={handleOnboardingComplete} />
            </ErrorBoundary>
          </Suspense>
        </div>
      </div>
    );
  }

  if (view === "scheduling") {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <NavBar brandName={brandName} primaryColor={primaryColor} logoUrl={brand?.logo_url} onLogoClick={returnToLanding} />
        <div className="pt-20 pb-16 px-6">
          <div className="max-w-2xl mx-auto">
            <Button variant="ghost" size="sm" onClick={() => setView("landing")} className="mb-4 text-xs text-muted-foreground">
              ← Back to Command Center
            </Button>
            <CalendarCheck className="w-12 h-12 text-violet-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2 text-center">Scheduling & Booking Pages</h2>
            <p className="text-muted-foreground text-sm mb-8 text-center">
              Create booking pages so prospects can schedule directly from your campaign emails.
            </p>
            <Suspense fallback={<div className="p-8 text-center text-muted-foreground text-sm animate-pulse">Loading…</div>}>
              <ErrorBoundary fallback={<SectionFallback title="Booking pages" onBack={() => setView("landing")} />}>
                <BrokerBookingManager />
              </ErrorBoundary>
            </Suspense>
          </div>
        </div>
      </div>
    );
  }

  if (view === "campaign-builder") {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <NavBar brandName={brandName} primaryColor={primaryColor} logoUrl={brand?.logo_url} onLogoClick={returnToLanding} />
        <div className="pt-20 pb-16 px-6">
          <div className="max-w-3xl mx-auto">
            <Button variant="ghost" size="sm" onClick={() => setView("landing")} className="mb-4 text-xs text-muted-foreground">
              ← Back to Command Center
            </Button>
            <h2 className="text-2xl font-bold mb-2">Launch Your First Campaign</h2>
            <p className="text-muted-foreground text-sm mb-8">
              Upload your prospects, then review the campaigns your agent has drafted.
            </p>

            <Suspense fallback={<div className="p-8 text-center text-muted-foreground text-sm animate-pulse">Loading…</div>}>
                <div className="space-y-6">
                  <ErrorBoundary fallback={<SectionFallback title="Prospect upload" onBack={() => setView("landing")} />}>
                    <ProspectUpload onComplete={count => setProspectCount(count)} />
                  </ErrorBoundary>
                  <ErrorBoundary fallback={<SectionFallback title="Lead pool" onBack={() => setView("landing")} />}>
                    <LeadPool />
                  </ErrorBoundary>
                  <ErrorBoundary fallback={<SectionFallback title="Campaign review" onBack={() => setView("landing")} />}>
                    <CampaignDraftReview prospectCount={prospectCount} />
                  </ErrorBoundary>
                </div>
            </Suspense>
          </div>
        </div>
      </div>
    );
  }

  if (view === "benefit-setup") {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <NavBar brandName={brandName} primaryColor={primaryColor} logoUrl={brand?.logo_url} onLogoClick={returnToLanding} />
        <div className="pt-20 pb-16 px-6">
          <div className="max-w-2xl mx-auto text-center">
            <Button variant="ghost" size="sm" onClick={() => setView("landing")} className="mb-4 text-xs text-muted-foreground">
              ← Back to Command Center
            </Button>
            <Heart className="w-12 h-12 text-pink-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Set Up Benefit Companion</h2>
            <p className="text-muted-foreground text-sm mb-8">
              Create a free benefits portal for your client. They get plan info, you stay top-of-mind.
            </p>
            <Card className="text-left">
              <CardHeader>
                <CardTitle className="text-base">Client Details</CardTitle>
                <CardDescription className="text-xs">We'll create a branded portal for this client.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-foreground">Company Name</label>
                  <input className="mt-1 w-full px-3 py-2 rounded-md border border-border bg-background text-sm" placeholder="Acme Corp" />
                </div>
                <div>
                  <label className="text-xs font-medium text-foreground">Primary Contact Email</label>
                  <input className="mt-1 w-full px-3 py-2 rounded-md border border-border bg-background text-sm" placeholder="hr@acmecorp.com" />
                </div>
                <div>
                  <label className="text-xs font-medium text-foreground">Number of Employees</label>
                  <input className="mt-1 w-full px-3 py-2 rounded-md border border-border bg-background text-sm" placeholder="50" type="number" />
                </div>
                <Button className="w-full bg-primary text-primary-foreground">
                  Create Benefit Companion Portal <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // ── Default: Landing / Command Center ──
  return (
    <div className="min-h-screen bg-background text-foreground">
      <NavBar
        brandName={brandName}
        primaryColor={primaryColor}
        logoUrl={brand?.logo_url}
          onSignIn={openOnboarding}
      />

      {/* Hero */}
      <section className="pt-28 pb-16 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <Badge variant="outline" className="mb-4 border-primary/30 text-primary">
              <Sparkles className="w-3 h-3 mr-1" />
              AI-Powered Broker Platform
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4 leading-[1.1]">
              Your Brokerage.{" "}
              <span style={{ color: primaryColor }}>Supercharged.</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
              Prospect, onboard, and retain clients with an AI agent that drafts campaigns,
              populates your CRM, and manages your Benefit Companion — all on autopilot.
            </p>
            <Button
              size="lg"
              onClick={openOnboarding}
              className="bg-primary text-primary-foreground hover:opacity-90 text-base px-8"
            >
              Get Started Free
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Task Grid */}
      <section className="px-6 pb-20">
        <div className="max-w-4xl mx-auto">
          {user && (
            <div className="mb-6">
              <Suspense fallback={<div className="p-4 text-center text-muted-foreground text-sm animate-pulse">Loading…</div>}>
                <ErrorBoundary fallback={null}>
                  <BrokerAnalyticsSummary />
                </ErrorBoundary>
              </Suspense>
            </div>
          )}

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <h2 className="text-2xl font-bold tracking-tight mb-2">Your Command Center</h2>
            <p className="text-muted-foreground mb-6">
              Everything you need to grow your book of business — powered by your dedicated AI agent.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-4">
            {BROKER_TASKS.map((task, i) => (
              <motion.div
                key={task.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 + i * 0.08 }}
              >
                <Card
                  className="group hover:border-primary/30 transition-all cursor-pointer h-full"
                  onClick={() => handleTaskClick(task.id)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className={`w-10 h-10 rounded-lg bg-card border border-border flex items-center justify-center ${task.color}`}>
                        <task.icon className="w-5 h-5" />
                      </div>
                      <Badge variant="secondary" className="text-[10px] font-medium">{task.tag}</Badge>
                    </div>
                    <CardTitle className="text-base mt-3">{task.title}</CardTitle>
                    <CardDescription className="text-sm leading-relaxed">{task.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-primary hover:text-primary hover:bg-primary/10 p-0 h-auto font-medium group-hover:translate-x-1 transition-transform"
                    >
                      {task.action}
                      <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Value Props */}
      <section className="px-6 py-16 border-t border-border/30">
        <div className="max-w-4xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8 text-center">
            {[
              { stat: "< 5 min", label: "To launch your first campaign", detail: "Your agent drafts it. You review and send." },
              { stat: "$0", label: "Benefit Companion for clients", detail: "Free for your clients. Keeps you top-of-mind." },
              { stat: "24/7", label: "CRM auto-population", detail: "Every interaction feeds your pipeline automatically." },
            ].map((v) => (
              <div key={v.label}>
                <p className="text-3xl font-bold mb-1" style={{ color: primaryColor }}>{v.stat}</p>
                <p className="text-sm font-medium text-foreground mb-1">{v.label}</p>
                <p className="text-xs text-muted-foreground">{v.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-6">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} {brandName}. Powered by Innov8Health LLC.</span>
          <div className="flex items-center gap-4">
            <a href="/privacy" className="hover:text-foreground transition-colors">Privacy</a>
            <a href="/terms" className="hover:text-foreground transition-colors">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ── Shared Nav ──

function NavBar({
  brandName,
  primaryColor,
  logoUrl,
  onLogoClick,
  onSignIn,
}: {
  brandName: string;
  primaryColor: string;
  logoUrl?: string | null;
  onLogoClick?: () => void;
  onSignIn?: () => void;
}) {
  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-background/80 backdrop-blur-md border-b border-border/50">
      <div className="max-w-6xl mx-auto flex items-center justify-between px-6 h-14">
        <button onClick={onLogoClick} className="flex items-center gap-3">
          {logoUrl && <img src={logoUrl} alt={brandName} className="h-8 w-auto" />}
          <span className="text-lg font-bold tracking-tight" style={{ color: primaryColor }}>{brandName}</span>
        </button>
        {onSignIn && (
          <Button variant="outline" size="sm" onClick={onSignIn} className="border-primary/30 text-primary hover:bg-primary/10">
            Sign In
          </Button>
        )}
      </div>
    </header>
  );
}
