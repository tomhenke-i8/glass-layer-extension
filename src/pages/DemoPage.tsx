import { useState, useMemo } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import LiveWalkthrough from "@/components/demo/LiveWalkthrough";
import walkthroughVideo from "@/assets/glass-walkthrough-web.mp4";
import {
  ChevronLeft,
  Play,
  ChevronRight,
  Compass,
  Zap,
  Brain,
  Shield,
  Globe,
  Download,
  DollarSign,
  Lightbulb,
  Trophy,
  ArrowRight,
  Monitor,
  Building2,
  FileSearch,
  Mail,
  Calendar,
  TrendingUp,
} from "lucide-react";

interface DemoSlide {
  tag: string;
  tagColor: string;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  bullets?: string[];
  visual?: React.ReactNode;
  fullWidth?: React.ReactNode;
}

const MockBrowser = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-xl border border-border overflow-hidden bg-card shadow-lg w-full max-w-md">
    <div className="flex items-center gap-2 px-4 py-2.5 bg-secondary/50 border-b border-border">
      <div className="flex gap-1.5">
        <div className="w-2.5 h-2.5 rounded-full bg-destructive/60" />
        <div className="w-2.5 h-2.5 rounded-full bg-accent/60" />
        <div className="w-2.5 h-2.5 rounded-full bg-success/60" />
      </div>
      <div className="flex-1 mx-2 h-5 rounded bg-muted/50 flex items-center px-2">
        <span className="text-[10px] text-muted-foreground font-mono truncate">https://example.com/settings</span>
      </div>
    </div>
    <div className="p-4">{children}</div>
  </div>
);

const slides: DemoSlide[] = [
  {
    tag: "What is Glass AI?",
    tagColor: "bg-primary/20 text-primary",
    title: "Your AI Agent, Simplified",
    subtitle: "Glass AI gives you the full power of OpenClaw — without the GitHub repos, API keys, or terminal commands. Just tell it what you need done.",
    icon: Compass,
    bullets: [
      "Chat-first interface — describe your task in plain language",
      "One-click task templates for common real-world actions",
      "Per-action consent — you approve everything before it runs",
      "Full audit log and live activity feed",
    ],
    visual: (
      <MockBrowser>
        <div className="space-y-3">
          <div className="h-4 w-3/4 bg-muted rounded" />
          <div className="h-4 w-1/2 bg-muted rounded" />
          <div className="relative mt-4 p-3 rounded-lg border-2 border-primary bg-primary/5">
            <div className="flex items-center gap-2 mb-2">
              <Compass className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold text-primary">Glass AI Agent</span>
            </div>
            <p className="text-xs text-muted-foreground">I'll cancel your Hulu subscription. Approve to proceed.</p>
            <div className="mt-2 flex gap-2">
              <div className="px-2 py-1 rounded bg-primary/20 text-[10px] text-primary font-medium">Step 1 of 3</div>
              <div className="px-2 py-1 rounded bg-success/20 text-[10px] text-success font-medium">Awaiting approval</div>
            </div>
          </div>
        </div>
      </MockBrowser>
    ),
  },
  {
    tag: "How It Works",
    tagColor: "bg-accent/20 text-accent",
    title: "Just Tell It What You Need",
    subtitle: "Describe your goal in plain English, or pick a one-click task template. Glass AI plans the steps and asks for your approval.",
    icon: Brain,
    bullets: [
      '"Cancel my Netflix subscription"',
      '"Send a LinkedIn connection request to Sarah"',
      '"Pay my electric bill"',
      '"Book an Uber to the airport"',
    ],
    visual: (
      <MockBrowser>
        <div className="space-y-3">
          <div className="p-3 rounded-lg border border-border bg-secondary/30">
            <p className="text-xs text-muted-foreground mb-2">What would you like to do?</p>
            <div className="flex items-center gap-2 p-2 rounded bg-muted border border-border">
              <span className="text-sm text-foreground">Cancel my subscription</span>
              <span className="animate-pulse text-primary">|</span>
            </div>
          </div>
          <div className="space-y-2 mt-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Zap className="w-3 h-3 text-accent" />
              <span>Quick actions:</span>
            </div>
            {["Change password", "Update billing", "Download data"].map((a) => (
              <div key={a} className="px-3 py-1.5 rounded-md bg-secondary/50 border border-border text-xs text-foreground hover:border-primary/30 cursor-pointer transition-colors">
                {a}
              </div>
            ))}
          </div>
        </div>
      </MockBrowser>
    ),
  },
  {
    tag: "Per-Action Consent",
    tagColor: "bg-success/20 text-success",
    title: "You Approve Every Action",
    subtitle: "Glass AI shows you each step before it acts. Approve, deny, or modify — you're always in control with a full audit trail.",
    icon: Zap,
    bullets: [
      "Every action requires your explicit approval",
      "Full audit log with timestamps and results",
      "Live activity feed shows what your agent is doing",
      "Pause, resume, or cancel at any time",
    ],
    visual: (
      <MockBrowser>
        <div className="space-y-2">
          {[
            { step: 1, text: 'Click "Account" in the top menu', status: "done" },
            { step: 2, text: 'Select "Subscription" from the sidebar', status: "active" },
            { step: 3, text: 'Click "Cancel Plan"', status: "upcoming" },
            { step: 4, text: "Confirm cancellation", status: "upcoming" },
          ].map((s) => (
            <div
              key={s.step}
              className={`flex items-center gap-3 p-2.5 rounded-lg text-xs transition-all ${
                s.status === "done"
                  ? "bg-success/10 border border-success/20"
                  : s.status === "active"
                  ? "bg-primary/10 border-2 border-primary"
                  : "bg-muted/30 border border-border opacity-50"
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  s.status === "done"
                    ? "bg-success text-success-foreground"
                    : s.status === "active"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {s.status === "done" ? "✓" : s.step}
              </div>
              <span className={s.status === "done" ? "line-through text-muted-foreground" : "text-foreground"}>
                {s.text}
              </span>
            </div>
          ))}
        </div>
      </MockBrowser>
    ),
  },
  {
    tag: "Live Example",
    tagColor: "bg-primary/20 text-primary",
    title: "The Agent in Action",
    subtitle: "Pick a real-world scenario and watch Glass AI execute a task — from plain-language request to completed action, with full consent controls.",
    icon: Monitor,
    fullWidth: <LiveWalkthrough />,
  },
  {
    tag: "Beyond Productivity",
    tagColor: "bg-accent/20 text-accent",
    title: "Save Money, Time & Stress",
    subtitle: "Glass AI isn't just about productivity. It spots opportunities to save money, solve problems smarter, and make better decisions.",
    icon: DollarSign,
    bullets: [
      "Find hidden cancellation pages and save on subscriptions",
      "Compare prices and spot discount codes automatically",
      "Navigate bureaucratic websites (taxes, insurance, government)",
      "Daily reports with money-saving and time-saving tips",
    ],
    visual: (
      <div className="rounded-xl border border-border overflow-hidden bg-card shadow-lg w-full max-w-md">
        <div className="p-4 border-b border-border bg-secondary/30">
          <p className="text-xs font-semibold text-foreground">Daily Insights</p>
        </div>
        <div className="p-4 space-y-3">
          {[
            { icon: DollarSign, color: "text-success", bg: "bg-success/10", label: "You could save ~$47/mo by cancelling 3 unused subscriptions" },
            { icon: Lightbulb, color: "text-accent", bg: "bg-accent/10", label: "Try the 'advanced search' on Amazon for better price filtering" },
            { icon: Zap, color: "text-primary", bg: "bg-primary/10", label: "Automate your weekly report with a Gmail filter + Google Sheets" },
          ].map((tip, i) => (
            <div key={i} className={`flex items-start gap-3 p-3 rounded-lg ${tip.bg}`}>
              <tip.icon className={`w-4 h-4 mt-0.5 ${tip.color} shrink-0`} />
              <p className="text-xs text-foreground">{tip.label}</p>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    tag: "Privacy First",
    tagColor: "bg-primary/20 text-primary",
    title: "You Control Your Data",
    subtitle: "Choose how much data Glass AI can see. Three privacy tiers let you balance helpfulness with privacy.",
    icon: Shield,
    bullets: [
      "Strict — only page structure, no text content",
      "Balanced — text content but no personal data sent",
      "Relaxed — full context for maximum accuracy",
      "All processing via secure edge functions, nothing stored unless you say so",
    ],
    visual: (
      <div className="rounded-xl border border-border overflow-hidden bg-card shadow-lg w-full max-w-md">
        <div className="p-4 space-y-3">
          <p className="text-xs font-semibold text-foreground mb-1">Privacy Level</p>
          {[
            { level: "Strict", desc: "Structure only", active: false },
            { level: "Balanced", desc: "Text + structure", active: true },
            { level: "Relaxed", desc: "Full context", active: false },
          ].map((p) => (
            <div
              key={p.level}
              className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                p.active ? "border-primary bg-primary/10" : "border-border bg-secondary/30"
              }`}
            >
              <div>
                <p className={`text-sm font-medium ${p.active ? "text-primary" : "text-foreground"}`}>{p.level}</p>
                <p className="text-xs text-muted-foreground">{p.desc}</p>
              </div>
              <div className={`w-4 h-4 rounded-full border-2 ${p.active ? "border-primary bg-primary" : "border-muted-foreground"}`}>
                {p.active && <div className="w-full h-full flex items-center justify-center text-primary-foreground text-[8px]">✓</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    tag: "Gamification",
    tagColor: "bg-accent/20 text-accent",
    title: "Level Up Your Skills",
    subtitle: "Earn badges, track streaks, and unlock achievements as you master new websites and workflows.",
    icon: Trophy,
    bullets: [
      "Earn badges for completing coaching sessions",
      "Build streaks for daily usage",
      "Track sites mastered and tasks completed",
      "Share achievements with friends or on social media",
    ],
    visual: (
      <div className="rounded-xl border border-border overflow-hidden bg-card shadow-lg w-full max-w-md">
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-foreground">Your Badges</p>
            <span className="text-xs text-accent font-medium">Level 5</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {["🚀", "⭐", "🔥", "💎", "🏆", "🎯", "⚡", "🛡️"].map((emoji, i) => (
              <div
                key={i}
                className={`aspect-square rounded-lg flex items-center justify-center text-xl ${
                  i < 5 ? "bg-accent/10 border border-accent/30" : "bg-muted/30 border border-border opacity-40"
                }`}
              >
                {emoji}
              </div>
            ))}
          </div>
          <div className="pt-2">
            <div className="flex justify-between text-xs mb-1">
              <span className="text-muted-foreground">Next badge</span>
              <span className="text-accent font-medium">3/5 sessions</span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div className="h-full w-3/5 rounded-full bg-accent" />
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    tag: "Get Started",
    tagColor: "bg-primary/20 text-primary",
    title: "Ready to Try Glass AI?",
    subtitle: "Install the extension or explore the dashboard. 14-day free trial — full features, no credit card required.",
    icon: Download,
    bullets: [
      "One download — works immediately",
      "14-day free trial with full agent power",
      "No credit card required to start",
      "Per-action consent keeps you in control",
    ],
    visual: (
      <div className="rounded-xl border border-border overflow-hidden bg-card shadow-lg w-full max-w-md">
        <div className="p-6 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto glow-primary">
            <Globe className="w-8 h-8 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Glass AI Extension</p>
            <p className="text-xs text-muted-foreground mt-1">Ready to install</p>
          </div>
          <div className="flex flex-col gap-2">
            <Link to="/download">
              <Button size="sm" className="w-full gap-2">
                <Download className="w-4 h-4" />
                Download Extension
              </Button>
            </Link>
            <Link to="/dashboard">
              <Button variant="outline" size="sm" className="w-full gap-2">
                Explore Dashboard
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    ),
  },
];

/* ── Agency-specific slides ── */
const agencySlides: DemoSlide[] = [
  {
    tag: "Agency Platform",
    tagColor: "bg-primary/20 text-primary",
    title: "Your Turnkey Agency Engine",
    subtitle: "Enter a client's website, get a full marketing + security audit, generate a branded report, and launch outreach — all from one platform. No GoHighLevel. No duct tape.",
    icon: Building2,
    bullets: [
      "Instant website audits with revenue-impact estimates",
      "Branded PDF reports with your agency logo & colors",
      "One-click email outreach using audit findings as proof points",
      "Built-in CRM, scheduling, and client white-labeling",
    ],
    visual: (
      <div className="rounded-xl border border-border overflow-hidden bg-card shadow-lg w-full max-w-md">
        <div className="p-4 space-y-3">
          <div className="flex items-center gap-2 mb-2">
            <Building2 className="w-5 h-5 text-primary" />
            <span className="text-sm font-semibold text-foreground">Agency Command Center</span>
          </div>
          {[
            { icon: FileSearch, label: "SiteElev8 Audit", status: "Marketing + Security", color: "text-primary" },
            { icon: Mail, label: "Outreach Engine", status: "AI-drafted sequences", color: "text-accent" },
            { icon: Calendar, label: "Booking Pages", status: "Unlimited, white-labeled", color: "text-success" },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg bg-secondary/30 border border-border">
              <item.icon className={`w-4 h-4 ${item.color} shrink-0`} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-foreground">{item.label}</p>
                <p className="text-[10px] text-muted-foreground">{item.status}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    tag: "Live Agency Workflow",
    tagColor: "bg-accent/20 text-accent",
    title: "Watch It Work",
    subtitle: "See the full agency loop: enter a URL → get a comprehensive audit → generate a branded report → queue outreach. This is what replaces GoHighLevel + Instantly + Calendly.",
    icon: Monitor,
    fullWidth: <LiveWalkthrough flow="agency" />,
  },
  {
    tag: "The Full Ecosystem",
    tagColor: "bg-primary/20 text-primary",
    title: "One Platform, Four Tools Replaced",
    subtitle: "Stop paying for GoHighLevel ($97–$497/mo), Instantly ($30–$77/mo), Calendly ($12–$16/mo), and SEO audit tools ($49–$99/mo). Glass AI does it all.",
    icon: TrendingUp,
    bullets: [
      "SiteElev8 → Website audit + lead magnet reports (replaces SEMrush/Ahrefs audit tools)",
      "Outreach Engine → Multi-step email with warmup (replaces Instantly)",
      "Booking & CRM → Unlimited pages + pipeline (replaces Calendly + HubSpot)",
      "White-Label → Your brand, your domain, your client portal (replaces GHL white-label tier)",
    ],
    visual: (
      <div className="rounded-xl border border-border overflow-hidden bg-card shadow-lg w-full max-w-md">
        <div className="p-4 space-y-2">
          <p className="text-xs font-semibold text-foreground mb-2">Monthly Cost Comparison</p>
          {[
            { tool: "GoHighLevel", price: "$297", yours: "Included" },
            { tool: "Instantly", price: "$77", yours: "Included" },
            { tool: "Calendly", price: "$16", yours: "Included" },
            { tool: "SEO Audit Tool", price: "$99", yours: "Included" },
          ].map((row) => (
            <div key={row.tool} className="flex items-center justify-between p-2 rounded-lg bg-secondary/30 border border-border text-xs">
              <span className="text-foreground font-medium">{row.tool}</span>
              <span className="text-destructive line-through">{row.price}</span>
              <span className="text-success font-semibold">{row.yours}</span>
            </div>
          ))}
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-primary/10 border border-primary/30 text-xs mt-1">
            <span className="text-foreground font-bold">Glass AI Agency</span>
            <span className="text-primary font-bold">$79/mo</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    tag: "Get Started",
    tagColor: "bg-accent/20 text-accent",
    title: "Launch Your Agency Today",
    subtitle: "Start auditing prospects in minutes. Free trial — full features, no credit card required. Your first branded report is one URL away.",
    icon: Download,
    bullets: [
      "14-day free trial with full agency features",
      "Import your existing client list or start fresh",
      "White-label reports ready in under 60 seconds",
      "One-click outreach with AI-drafted pitch sequences",
    ],
    visual: (
      <div className="rounded-xl border border-border overflow-hidden bg-card shadow-lg w-full max-w-md">
        <div className="p-6 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto glow-primary">
            <Building2 className="w-8 h-8 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Glass AI for Agencies</p>
            <p className="text-xs text-muted-foreground mt-1">Audit → Report → Outreach → Close</p>
          </div>
          <div className="flex flex-col gap-2">
            <Link to="/auth">
              <Button size="sm" className="w-full gap-2">
                Start Free Trial
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link to="/try/agency">
              <Button variant="outline" size="sm" className="w-full gap-2">
                Learn More
                <ChevronRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    ),
  },
];

export default function DemoPage() {
  const [searchParams] = useSearchParams();
  const flow = searchParams.get("flow");
  const activeSlides = flow === "agency" ? agencySlides : slides;
  const [current, setCurrent] = useState(0);
  usePageTitle(flow === "agency" ? "Agency Demo" : "Demo");
  const slide = activeSlides[current];
  const Icon = slide.icon;

  return (
    <div className="min-h-screen bg-background bg-radial-glow">
      {/* Header */}
      <header className="border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-14 items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
              <span className="text-base font-bold text-primary">G</span>
            </div>
            <span className="font-bold text-foreground">Glass AI</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-accent/20 text-accent font-medium">Demo</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground hidden sm:inline">
              {current + 1} / {activeSlides.length}
            </span>
            <Link to="/">
              <Button variant="ghost" size="sm">Exit</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Progress bar */}
      <div className="h-1 bg-muted">
        <motion.div
          className="h-full bg-primary"
          animate={{ width: `${((current + 1) / activeSlides.length) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Walkthrough Video Hero */}
      <div className="container py-8 md:py-12">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-3"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-primary/20 text-primary">
              <Play className="w-3.5 h-3.5" />
              See it in action
            </span>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">
              Watch the Glass Layer Guide You
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              See how Glass AI walks you through a real USPTO trademark registration — step by step, with Smart Fill and contextual guidance.
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="rounded-2xl overflow-hidden border border-border shadow-2xl"
          >
            <video controls playsInline preload="metadata" className="w-full aspect-video bg-black" poster="">
              <source src={walkthroughVideo} type="video/mp4" />
              Your browser doesn&apos;t support HTML5 video.
            </video>
          </motion.div>
        </div>
      </div>

      {/* Content */}
      <div className="container py-8 md:py-16">
        <AnimatePresence mode="wait">
          <motion.div
            key={current}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className={slide.fullWidth ? "max-w-6xl mx-auto" : "grid lg:grid-cols-2 gap-10 lg:gap-16 items-center max-w-6xl mx-auto"}
          >
            {slide.fullWidth ? (
              <div className="space-y-6">
                <div className="text-center space-y-3">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${slide.tagColor}`}>
                    <Icon className="w-3.5 h-3.5" />
                    {slide.tag}
                  </span>
                  <h2 className="text-3xl md:text-4xl font-bold text-foreground">{slide.title}</h2>
                  <p className="text-base text-muted-foreground max-w-2xl mx-auto">{slide.subtitle}</p>
                </div>
                {slide.fullWidth}
              </div>
            ) : (
              <>
                {/* Left — text */}
                <div className="space-y-6">
                  <div>
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${slide.tagColor}`}>
                      <Icon className="w-3.5 h-3.5" />
                      {slide.tag}
                    </span>
                  </div>
                  <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground leading-tight">
                    {slide.title}
                  </h2>
                  <p className="text-base md:text-lg text-muted-foreground leading-relaxed">
                    {slide.subtitle}
                  </p>
                  {slide.bullets && (
                    <ul className="space-y-3">
                      {slide.bullets.map((b, i) => (
                        <motion.li
                          key={b}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.15 + i * 0.08 }}
                          className="flex items-start gap-3 text-sm text-foreground"
                        >
                          <div className="mt-1 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                          {b}
                        </motion.li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Right — visual */}
                <div className="flex justify-center">
                  {slide.visual}
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="fixed bottom-0 inset-x-0 border-t border-border/50 bg-background/90 backdrop-blur-xl">
        <div className="container flex items-center justify-between py-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCurrent((c) => Math.max(0, c - 1))}
            disabled={current === 0}
            className="gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </Button>

          {/* Dot indicators */}
          <div className="flex gap-2">
            {activeSlides.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`w-2 h-2 rounded-full transition-all ${
                  i === current ? "bg-primary w-6" : i < current ? "bg-primary/40" : "bg-muted-foreground/30"
                }`}
              />
            ))}
          </div>

          {current < activeSlides.length - 1 ? (
            <Button
              size="sm"
              onClick={() => setCurrent((c) => c + 1)}
              className="gap-1"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </Button>
          ) : (
            <Link to={flow === "agency" ? "/try/agency" : "/download"}>
              <Button size="sm" className="gap-1">
                Get Started
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
