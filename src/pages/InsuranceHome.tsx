import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useBranding } from "@/contexts/BrandingContext";
import {
  Users, Mail, Palette, Rocket, Heart, RefreshCw,
  ArrowRight, CheckCircle2, ChevronRight, Shield, Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

// ── Onboarding Steps ──

const ONBOARDING_STEPS = [
  { key: "setup", label: "Create Account", icon: Shield, description: "Sign up to get started" },
  { key: "email", label: "Connect Email", icon: Mail, description: "Link your inbox for outreach" },
  { key: "agent", label: "Meet Your Agent", icon: Sparkles, description: "Your AI-powered prospecting assistant" },
  { key: "brand", label: "Add Branding", icon: Palette, description: "Logo, colors & tagline" },
  { key: "try", label: "Try It", icon: Rocket, description: "Run your first task" },
] as const;

// ── Broker Task Cards ──

interface BrokerTask {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  color: string;
  tag: string;
  action: string;
  route?: string;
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
    route: "/task-workspace?task=prospecting",
  },
  {
    id: "benefit-companion",
    title: "Benefit Companion Setup",
    description: "Set up a client's Benefit Companion portal — the freemium tool that keeps you top-of-mind year-round.",
    icon: Heart,
    color: "text-pink-400",
    tag: "Cornerstone Tool",
    action: "Set Up Client",
    route: "/task-workspace?task=benefit-companion",
  },
  {
    id: "onboarding-renewals",
    title: "Client Onboarding & Renewals",
    description: "Automate enrollment workflows, document collection, and renewal reminders for your book of business.",
    icon: RefreshCw,
    color: "text-emerald-400",
    tag: "Workflow",
    action: "Manage Clients",
    route: "/task-workspace?task=onboarding",
  },
  {
    id: "outreach",
    title: "Launch a Campaign",
    description: "Your agent drafts personalized outreach campaigns. Review, edit, and launch — all from one place.",
    icon: Rocket,
    color: "text-amber-400",
    tag: "VTB Agent",
    action: "Build Campaign",
    route: "/task-workspace?task=outreach-campaign",
  },
];

// ── Main Component ──

export default function InsuranceHome() {
  const { brand } = useBranding();
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());
  const brandName = brand?.client_name || "Innov8 Healthcare";
  const tagline = brand?.tagline || "The Broker Operating System";
  const primaryColor = brand?.color_primary || "#00e5ff";

  useEffect(() => {
    document.title = `${brandName} — ${tagline}`;
  }, [brandName, tagline]);

  // Simulated step completion (will wire to real auth/onboarding state later)
  const currentStepIndex = completedSteps.size;
  const onboardingComplete = currentStepIndex >= ONBOARDING_STEPS.length;

  function handleStartOnboarding() {
    // Navigate to auth with brand context preserved
    window.location.href = `/auth?brand=${brand?.client_slug || "innov8"}&onboarding=true`;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ─── Nav ─── */}
      <header className="fixed top-0 inset-x-0 z-40 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-6 h-14">
          <div className="flex items-center gap-3">
            {brand?.logo_url && (
              <img src={brand.logo_url} alt={brandName} className="h-8 w-auto" />
            )}
            <span className="text-lg font-bold tracking-tight" style={{ color: primaryColor }}>
              {brandName}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleStartOnboarding}
            className="border-primary/30 text-primary hover:bg-primary/10"
          >
            Sign In
          </Button>
        </div>
      </header>

      {/* ─── Hero ─── */}
      <section className="pt-28 pb-16 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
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
              onClick={handleStartOnboarding}
              className="bg-primary text-primary-foreground hover:opacity-90 text-base px-8"
            >
              Get Started Free
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* ─── Onboarding Progress ─── */}
      <section className="px-6 pb-12">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
              Setup Progress
            </h2>
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              {ONBOARDING_STEPS.map((step, i) => {
                const done = completedSteps.has(step.key);
                const active = i === currentStepIndex;
                return (
                  <div
                    key={step.key}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border transition-all shrink-0 ${
                      done
                        ? "border-primary/30 bg-primary/5"
                        : active
                          ? "border-primary/50 bg-primary/10 ring-1 ring-primary/20"
                          : "border-border/50 bg-card/50 opacity-50"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    ) : (
                      <step.icon className={`w-4 h-4 shrink-0 ${active ? "text-primary" : "text-muted-foreground"}`} />
                    )}
                    <div className="text-left">
                      <p className={`text-xs font-medium ${done || active ? "text-foreground" : "text-muted-foreground"}`}>
                        {step.label}
                      </p>
                    </div>
                    {i < ONBOARDING_STEPS.length - 1 && (
                      <ChevronRight className="w-3 h-3 text-muted-foreground/30 ml-1" />
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─── Broker Task Grid ─── */}
      <section className="px-6 pb-20">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <h2 className="text-2xl font-bold tracking-tight mb-2">
              Your Command Center
            </h2>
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
                transition={{ delay: 0.35 + i * 0.08 }}
              >
                <Card className="group hover:border-primary/30 transition-all cursor-pointer h-full"
                  onClick={handleStartOnboarding}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className={`w-10 h-10 rounded-lg bg-card border border-border flex items-center justify-center ${task.color}`}>
                        <task.icon className="w-5 h-5" />
                      </div>
                      <Badge variant="secondary" className="text-[10px] font-medium">
                        {task.tag}
                      </Badge>
                    </div>
                    <CardTitle className="text-base mt-3">{task.title}</CardTitle>
                    <CardDescription className="text-sm leading-relaxed">
                      {task.description}
                    </CardDescription>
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

      {/* ─── Value Props ─── */}
      <section className="px-6 py-16 border-t border-border/30">
        <div className="max-w-4xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8 text-center">
            {[
              {
                stat: "< 5 min",
                label: "To launch your first campaign",
                detail: "Your agent drafts it. You review and send.",
              },
              {
                stat: "$0",
                label: "Benefit Companion for clients",
                detail: "Free for your clients. Keeps you top-of-mind.",
              },
              {
                stat: "24/7",
                label: "CRM auto-population",
                detail: "Every interaction feeds your pipeline automatically.",
              },
            ].map((v) => (
              <div key={v.label}>
                <p className="text-3xl font-bold mb-1" style={{ color: primaryColor }}>
                  {v.stat}
                </p>
                <p className="text-sm font-medium text-foreground mb-1">{v.label}</p>
                <p className="text-xs text-muted-foreground">{v.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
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
