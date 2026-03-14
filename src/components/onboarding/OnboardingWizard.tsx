import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Eye, EyeOff, Clock, Shield, Zap, FileText, Brain, 
  ChevronRight, ChevronLeft, Check, Sparkles, Globe,
  Lock, HeartPulse, Ban, Lightbulb, TrendingUp, Wrench, Route, Bot,
  Monitor, Chrome, Layout, ExternalLink, Download
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserPreferences } from "@/hooks/useUserPreferences";

interface OnboardingWizardProps {
  onComplete: (prefs: Partial<UserPreferences>) => Promise<void>;
  onSkip: () => void;
  isSaving: boolean;
}

const STEPS = [
  "welcome",
  "surfaces",
  "monitoring",
  "consent",
  "suggestions",
  "privacy",
  "reports",
  "review",
] as const;

type Step = (typeof STEPS)[number];

export default function OnboardingWizard({ onComplete, onSkip, isSaving }: OnboardingWizardProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [prefs, setPrefs] = useState({
    monitoring_mode: "always_on" as "always_on" | "on_demand",
    consent_tier: "companion" as "companion" | "copilot" | "autopilot",
    privacy_mode: "encrypted" as "local" | "encrypted" | "enterprise",
    hipaa_mode: false,
    pii_masking: true,
    excluded_domains: [] as string[],
    report_schedule: "daily" as "daily" | "weekly" | "biweekly" | "none",
    report_time: "18:00",
    report_dimensions: ["sessions", "completions", "patterns", "tools", "automations"],
    suggest_tools: true,
    suggest_shortcuts: true,
    suggest_alternatives: false,
    suggest_agents: false,
    active_surfaces: ["web"] as string[],
  });

  const step = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;
  const isFirst = stepIndex === 0;

  const next = () => setStepIndex((i) => Math.min(i + 1, STEPS.length - 1));
  const back = () => setStepIndex((i) => Math.max(i - 1, 0));

  const finish = async () => {
    // Only send fields that exist as DB columns — strip client-only toggles
    const { suggest_tools, suggest_shortcuts, suggest_alternatives, suggest_agents, active_surfaces, ...dbPrefs } = prefs;
    await onComplete({
      ...dbPrefs,
      onboarding_completed: true,
      onboarding_completed_at: new Date().toISOString(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-2xl mx-4 rounded-2xl border border-border bg-card shadow-2xl overflow-hidden"
      >
        {/* Progress bar */}
        <div className="h-1 bg-muted">
          <motion.div
            className="h-full bg-primary"
            animate={{ width: `${((stepIndex + 1) / STEPS.length) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        {/* Content */}
        <div className="p-8 min-h-[420px] flex flex-col">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="flex-1"
            >
              {step === "welcome" && <WelcomeStep />}
              {step === "surfaces" && <SurfacesStep surfaces={prefs.active_surfaces} onChange={(v) => setPrefs((p) => ({ ...p, active_surfaces: v }))} />}
              {step === "monitoring" && <MonitoringStep value={prefs.monitoring_mode} onChange={(v) => setPrefs((p) => ({ ...p, monitoring_mode: v }))} />}
              {step === "consent" && <ConsentStep value={prefs.consent_tier} onChange={(v) => setPrefs((p) => ({ ...p, consent_tier: v }))} />}
              {step === "suggestions" && <SuggestionsStep prefs={prefs} onChange={(updates) => setPrefs((p) => ({ ...p, ...updates }))} />}
              {step === "privacy" && <PrivacyStep prefs={prefs} onChange={(updates) => setPrefs((p) => ({ ...p, ...updates }))} />}
              {step === "reports" && <ReportsStep prefs={prefs} onChange={(updates) => setPrefs((p) => ({ ...p, ...updates }))} />}
              {step === "review" && <ReviewStep prefs={prefs} />}
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          <div className="flex items-center justify-between pt-6 mt-auto border-t border-border">
            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={back} disabled={isFirst} className="gap-1">
                <ChevronLeft className="w-4 h-4" /> Back
              </Button>
              <Button
                variant="ghost"
                onClick={onSkip}
                className="text-muted-foreground hover:text-foreground"
              >
                Not now, remind me later
              </Button>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex gap-1.5">
                {STEPS.map((_, i) => (
                  <div key={i} className={`w-2 h-2 rounded-full transition-colors ${i === stepIndex ? "bg-primary" : i < stepIndex ? "bg-primary/40" : "bg-muted-foreground/20"}`} />
                ))}
              </div>
              {isLast ? (
                <Button onClick={finish} disabled={isSaving} className="gap-1">
                  {isSaving ? "Saving..." : "Let's Go"} <Sparkles className="w-4 h-4" />
                </Button>
              ) : (
                <Button onClick={next} className="gap-1">
                  Continue <ChevronRight className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// ===== Step Components =====

function WelcomeStep() {
  return (
    <div className="text-center space-y-6 py-4">
      <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-primary/10">
        <Sparkles className="w-10 h-10 text-primary" />
      </div>
      <div>
        <h2 className="text-2xl font-bold text-foreground">Welcome to Glass AI</h2>
        <p className="text-muted-foreground mt-2 max-w-md mx-auto text-sm leading-relaxed">
          Your AI agent that handles real-world tasks with full user control. 
          Let's take a moment to set things up the way you want them.
        </p>
      </div>
      <div className="grid grid-cols-3 gap-4 max-w-sm mx-auto text-center">
        {[
          { icon: Bot, label: "Act" },
          { icon: Shield, label: "Consent" },
          { icon: Zap, label: "Deliver" },
        ].map(({ icon: Icon, label }) => (
          <div key={label} className="p-3 rounded-xl bg-secondary/50">
            <Icon className="w-5 h-5 mx-auto text-primary mb-1" />
            <span className="text-xs text-muted-foreground">{label}</span>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        This takes about 60 seconds. You can change any of these settings later.
      </p>
    </div>
  );
}

function SurfacesStep({ surfaces, onChange }: { surfaces: string[]; onChange: (v: string[]) => void }) {
  const options = [
    {
      id: "web",
      icon: Layout,
      title: "Web App",
      description: "The dashboard you're using right now — manage agents, view reports, create content, and chat with AI.",
      benefits: ["No installation needed", "Works on any device with a browser", "Full dashboard and agent capabilities"],
      always: true,
      tag: "You're here" as string | null,
      cta: null as { label: string; href: string; icon: typeof ExternalLink } | null,
      note: null as string | null,
    },
    {
      id: "browser",
      icon: Chrome,
      title: "Browser Extension",
      description: "Real-time coaching, form assistance, and task detection overlaid on every website you visit.",
      benefits: ["Contextual AI coaching on any website", "Smart form detection and auto-fill", "Task templates triggered by browsing patterns"],
      always: false,
      tag: null as string | null,
      cta: { label: "Add to Chrome", href: "/download", icon: ExternalLink },
      note: null as string | null,
    },
    {
      id: "desktop",
      icon: Monitor,
      title: "Desktop App (PC / Mac)",
      description: "Full system-level AI — screen capture, clipboard intelligence, and transparent overlays across every app on your computer.",
      benefits: ["Screen capture & OCR across any application", "Clipboard monitoring for contextual assistance", "Transparent on-screen guidance overlays", "System tray for always-available AI"],
      always: false,
      tag: null as string | null,
      cta: { label: "Download Installer", href: "/download", icon: Download },
      note: "Requires screen capture & clipboard permissions",
    },
  ];

  const toggle = (id: string) => {
    if (id === "web") return;
    if (surfaces.includes(id)) {
      onChange(surfaces.filter((s) => s !== id));
    } else {
      onChange([...surfaces, id]);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-foreground">How will you use Glass AI?</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Pick the surfaces you want. You can install them now or later — we'll remind you.
        </p>
      </div>
      <div className="space-y-3">
        {options.map((opt) => {
          const active = surfaces.includes(opt.id);
          const CtaIcon = opt.cta?.icon;
          return (
            <div key={opt.id}>
              <button
                onClick={() => toggle(opt.id)}
                className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                  active ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${active ? "bg-primary/10" : "bg-muted"}`}>
                    <opt.icon className={`w-5 h-5 ${active ? "text-primary" : "text-muted-foreground"}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground text-sm">{opt.title}</span>
                      {opt.tag && (
                        <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">{opt.tag}</span>
                      )}
                      {!opt.always && (
                        <div className={`w-10 h-5 rounded-full transition-colors ml-auto shrink-0 ${active ? "bg-primary" : "bg-muted"}`}>
                          <div className={`w-4 h-4 rounded-full bg-background shadow transition-transform ${active ? "translate-x-5" : "translate-x-0.5"}`} />
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{opt.description}</p>
                    {active && (
                      <ul className="mt-2 space-y-1">
                        {opt.benefits.map((b) => (
                          <li key={b} className="text-xs text-muted-foreground flex items-center gap-1.5">
                            <Check className="w-3 h-3 text-primary shrink-0" /> {b}
                          </li>
                        ))}
                      </ul>
                    )}
                    {opt.note && active && (
                      <p className="text-[10px] text-destructive mt-2 flex items-center gap-1">
                        <Shield className="w-3 h-3" /> {opt.note}
                      </p>
                    )}
                  </div>
                </div>
              </button>
              {/* Install CTA — slides in when toggled on */}
              {opt.cta && active && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="mt-1 ml-12 overflow-hidden"
                >
                  <div className="py-2 flex items-center gap-3">
                    <a
                      href={opt.cta.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors"
                    >
                      {CtaIcon && <CtaIcon className="w-3.5 h-3.5" />}
                      {opt.cta.label}
                    </a>
                    <span className="text-[10px] text-muted-foreground">or skip — we'll remind you later</span>
                  </div>
                </motion.div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
      description: "Use Glass AI through the web dashboard — manage agents, view reports, create content, and chat with AI.",
      benefits: ["No installation needed", "Works on any device with a browser", "Full dashboard and agent capabilities"],
      always: true,
    },
    {
      id: "browser",
      icon: Chrome,
      title: "Browser Extension",
      description: "Add the Glass AI Chrome extension to get real-time coaching, form assistance, and task detection while you browse.",
      benefits: ["Contextual AI coaching on any website", "Smart form detection and auto-fill", "Task templates triggered by browsing patterns"],
    },
    {
      id: "desktop",
      icon: Monitor,
      title: "Desktop App (PC / Mac)",
      description: "Install the native desktop companion for full system-level AI — screen capture, clipboard intelligence, and transparent overlays across all your apps.",
      benefits: ["Screen capture & OCR across any application", "Clipboard monitoring for contextual assistance", "Transparent on-screen guidance overlays", "System tray for always-available AI"],
      note: "Requires screen capture & clipboard permissions",
    },
  ];

  const toggle = (id: string) => {
    if (id === "web") return; // Always active
    if (surfaces.includes(id)) {
      onChange(surfaces.filter((s) => s !== id));
    } else {
      onChange([...surfaces, id]);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-foreground">How will you use Glass AI?</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Glass AI works across multiple surfaces. Pick the ones you plan to use — you can always add more later.
        </p>
      </div>
      <div className="space-y-3">
        {options.map((opt) => {
          const active = surfaces.includes(opt.id);
          return (
            <button
              key={opt.id}
              onClick={() => toggle(opt.id)}
              className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                active ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg ${active ? "bg-primary/10" : "bg-muted"}`}>
                  <opt.icon className={`w-5 h-5 ${active ? "text-primary" : "text-muted-foreground"}`} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground text-sm">{opt.title}</span>
                    {opt.always && (
                      <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">Always On</span>
                    )}
                    {!opt.always && (
                      <div className={`w-10 h-5 rounded-full transition-colors ml-auto ${active ? "bg-primary" : "bg-muted"}`}>
                        <div className={`w-4 h-4 rounded-full bg-background shadow transition-transform ${active ? "translate-x-5" : "translate-x-0.5"}`} />
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{opt.description}</p>
                  <ul className="mt-2 space-y-1">
                    {opt.benefits.map((b) => (
                      <li key={b} className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <Check className="w-3 h-3 text-primary shrink-0" /> {b}
                      </li>
                    ))}
                  </ul>
                  {opt.note && active && (
                    <p className="text-[10px] text-destructive mt-2 flex items-center gap-1">
                      <Shield className="w-3 h-3" /> {opt.note}
                    </p>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MonitoringStep({ value, onChange }: { value: string; onChange: (v: "always_on" | "on_demand") => void }) {
  const options = [
    {
      id: "always_on" as const,
      icon: Eye,
      title: "Always Watching",
      description: "Glass AI monitors your browsing context to proactively offer agent assistance, detect task opportunities, and surface relevant templates in real-time. This is the most powerful mode.",
      benefits: ["Detects tasks and offers agent templates", "Proactive assistance when it spots an opportunity", "Richer context for more accurate agent actions", "Daily reports with full context"],
    },
    {
      id: "on_demand" as const,
      icon: EyeOff,
      title: "Only When Asked",
      description: "Glass AI stays dormant until you explicitly open it and ask for help. It won't observe or capture any data in the background.",
      benefits: ["Maximum privacy — zero passive data collection", "You control exactly when AI activates", "Good for trying Glass AI on specific tasks first"],
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-foreground">How should Glass AI work?</h2>
        <p className="text-sm text-muted-foreground mt-1">
          This is the most important choice. "Always watching" means Glass AI becomes your constant companion — learning your patterns, capturing data you'll need later, and offering help before you ask.
        </p>
      </div>
      <div className="space-y-3">
        {options.map((opt) => (
          <button
            key={opt.id}
            onClick={() => onChange(opt.id)}
            className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
              value === opt.id
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/30"
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-lg ${value === opt.id ? "bg-primary/10" : "bg-muted"}`}>
                <opt.icon className={`w-5 h-5 ${value === opt.id ? "text-primary" : "text-muted-foreground"}`} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground text-sm">{opt.title}</span>
                  {opt.id === "always_on" && (
                    <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">Recommended</span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">{opt.description}</p>
                <ul className="mt-2 space-y-1">
                  {opt.benefits.map((b) => (
                    <li key={b} className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Check className="w-3 h-3 text-primary shrink-0" /> {b}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function ConsentStep({ value, onChange }: { value: string; onChange: (v: "companion" | "copilot" | "autopilot") => void }) {
  const options = [
    {
      id: "companion" as const,
      icon: Eye,
      title: "Companion",
      subtitle: "Guide me, I'll do it",
      description: "Glass AI shows you what to do with visual guides and suggestions. You take every action yourself.",
      tag: "Default",
    },
    {
      id: "copilot" as const,
      icon: Zap,
      title: "Co-pilot",
      subtitle: "Handle the easy stuff",
      description: "Glass AI can automatically fill known fields and handle low-risk actions. It'll ask before anything important like submitting forms or making purchases.",
      tag: "Coming Soon",
    },
    {
      id: "autopilot" as const,
      icon: Brain,
      title: "Autopilot",
      subtitle: "Run the whole task",
      description: "Full task execution with an audit trail and human override. Glass AI does the work, you review the results.",
      tag: "Future",
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-foreground">How much should Glass AI do for you?</h2>
        <p className="text-sm text-muted-foreground mt-1">
          We call this the "Autonomy Dial." Start wherever you're comfortable — you can always turn it up later as trust builds.
        </p>
      </div>
      <div className="space-y-3">
        {options.map((opt) => (
          <button
            key={opt.id}
            onClick={() => opt.id === "companion" && onChange(opt.id)}
            disabled={opt.id !== "companion"}
            className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
              value === opt.id
                ? "border-primary bg-primary/5"
                : opt.id !== "companion"
                ? "border-border/50 opacity-60 cursor-not-allowed"
                : "border-border hover:border-primary/30"
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-lg ${value === opt.id ? "bg-primary/10" : "bg-muted"}`}>
                <opt.icon className={`w-5 h-5 ${value === opt.id ? "text-primary" : "text-muted-foreground"}`} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground text-sm">{opt.title}</span>
                  <span className="text-xs text-muted-foreground">— {opt.subtitle}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                    opt.tag === "Default" ? "bg-primary/10 text-primary" :
                    opt.tag === "Coming Soon" ? "bg-accent/10 text-accent-foreground" :
                    "bg-muted text-muted-foreground"
                  }`}>{opt.tag}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{opt.description}</p>
              </div>
            </div>
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground text-center">
        The autonomy dial is our roadmap — as you use Glass AI, it earns the trust to do more.
      </p>
    </div>
  );
}


function SuggestionsStep({ prefs, onChange }: { prefs: any; onChange: (u: any) => void }) {
  const suggestions = [
    {
      id: "suggest_tools",
      key: "suggest_tools" as const,
      icon: Wrench,
      title: "Suggest better tools",
      description: "\"I noticed you're converting files on a sketchy site — want me to find a safer, faster alternative?\"",
      example: "New apps, browser extensions, or services that could save you time or money.",
    },
    {
      id: "suggest_shortcuts",
      key: "suggest_shortcuts" as const,
      icon: Route,
      title: "Point out faster approaches",
      description: "\"You just took 6 clicks to do that — here's a 2-click shortcut.\"",
      example: "Keyboard shortcuts, hidden features, or more efficient workflows in apps you already use.",
    },
    {
      id: "suggest_alternatives",
      key: "suggest_alternatives" as const,
      icon: TrendingUp,
      title: "Flag savings & build personal tools",
      description: "\"That subscription renewed at $29/mo — I found the same thing for $12/mo.\" Or: \"You do this 3-step process every Monday — want me to create a personal shortcut for you?\"",
      example: "Cheaper alternatives, redundant subscriptions, and custom mini-tools built from your repetitive patterns.",
    },
    {
      id: "suggest_agents",
      key: "suggest_agents" as const,
      icon: Bot,
      title: "Deploy agents from what I observe",
      description: "\"I saw you said you'd email Sarah next week — want me to draft it and remind you?\" Or: \"You mentioned wanting a cold outreach tool — I can spin up a free campaign builder for you.\"",
      example: "Catches commitments, follow-ups, and unmet needs from your browsing — then offers to act on them.",
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-foreground">Smart Suggestions</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Would you like Glass AI to proactively suggest improvements when it spots an opportunity? You'll always see the suggestion first — it never acts without your OK.
        </p>
      </div>
      <div className="space-y-3">
        {suggestions.map((s) => {
          const active = prefs[s.key];
          return (
            <button
              key={s.id}
              onClick={() => onChange({ [s.key]: !active })}
              className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                active ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg ${active ? "bg-primary/10" : "bg-muted"}`}>
                  <s.icon className={`w-5 h-5 ${active ? "text-primary" : "text-muted-foreground"}`} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-foreground text-sm">{s.title}</span>
                    <div className={`w-10 h-5 rounded-full transition-colors ${active ? "bg-primary" : "bg-muted"}`}>
                      <div className={`w-4 h-4 rounded-full bg-background shadow transition-transform ${active ? "translate-x-5" : "translate-x-0.5"}`} />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 italic">{s.description}</p>
                  <p className="text-xs text-muted-foreground/70 mt-1">{s.example}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground text-center">
        These are always non-interruptive — they appear as gentle suggestions in the chat.
      </p>
    </div>
  );
}

function PrivacyStep({ prefs, onChange }: { prefs: any; onChange: (u: any) => void }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-foreground">Privacy & Safety</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Your data, your rules. Glass AI never sends raw sensitive data to AI models — PII masking strips it out automatically.
        </p>
      </div>

      <div className="space-y-4">
        {/* PII Masking */}
        <div className="flex items-start gap-3 p-4 rounded-xl border border-border bg-secondary/20">
          <Shield className="w-5 h-5 text-primary mt-0.5" />
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-foreground">PII Auto-Masking</span>
              <button
                onClick={() => onChange({ pii_masking: !prefs.pii_masking })}
                className={`w-10 h-5 rounded-full transition-colors ${prefs.pii_masking ? "bg-primary" : "bg-muted"}`}
              >
                <div className={`w-4 h-4 rounded-full bg-background shadow transition-transform ${prefs.pii_masking ? "translate-x-5" : "translate-x-0.5"}`} />
              </button>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Automatically strips SSNs, credit card numbers, and other sensitive data before sending to AI.
            </p>
          </div>
        </div>

        {/* HIPAA Mode */}
        <div className="flex items-start gap-3 p-4 rounded-xl border border-border bg-secondary/20">
          <HeartPulse className="w-5 h-5 text-primary mt-0.5" />
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-foreground">HIPAA Mode</span>
              <button
                onClick={() => onChange({ hipaa_mode: !prefs.hipaa_mode })}
                className={`w-10 h-5 rounded-full transition-colors ${prefs.hipaa_mode ? "bg-primary" : "bg-muted"}`}
              >
                <div className={`w-4 h-4 rounded-full bg-background shadow transition-transform ${prefs.hipaa_mode ? "translate-x-5" : "translate-x-0.5"}`} />
              </button>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Suppresses all medical data capture. Enable this if you work with patient health information.
            </p>
          </div>
        </div>

        {/* Privacy Mode */}
        <div>
          <span className="text-sm font-medium text-foreground block mb-2">Data Storage</span>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "local", icon: Lock, label: "Local Only", desc: "Browser only" },
              { id: "encrypted", icon: Globe, label: "Cloud Sync", desc: "Encrypted, cross-device" },
              { id: "enterprise", icon: Shield, label: "Enterprise", desc: "HIPAA-grade" },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => onChange({ privacy_mode: opt.id })}
                className={`p-3 rounded-xl border-2 text-center transition-all ${
                  prefs.privacy_mode === opt.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
                }`}
              >
                <opt.icon className={`w-4 h-4 mx-auto mb-1 ${prefs.privacy_mode === opt.id ? "text-primary" : "text-muted-foreground"}`} />
                <span className="text-xs font-medium text-foreground block">{opt.label}</span>
                <span className="text-[10px] text-muted-foreground">{opt.desc}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ReportsStep({ prefs, onChange }: { prefs: any; onChange: (u: any) => void }) {
  const schedules = [
    { id: "daily", label: "Daily", desc: "Every day at your chosen time" },
    { id: "weekly", label: "Weekly", desc: "Sunday evening summary" },
    { id: "biweekly", label: "Every Other Day", desc: "Alternating days" },
    { id: "none", label: "No Reports", desc: "I'll generate them manually" },
  ];

  const dimensions = [
    { id: "sessions", label: "Sessions & Tasks", icon: "📋" },
    { id: "completions", label: "Completion Rates", icon: "✅" },
    { id: "patterns", label: "Behavioral Patterns", icon: "🔄" },
    { id: "tools", label: "Tool Suggestions", icon: "🛠️" },
    { id: "automations", label: "Automation Opportunities", icon: "⚡" },
    { id: "memory", label: "Second Brain Highlights", icon: "🧠" },
    { id: "cross_product", label: "Ecosystem Activity", icon: "🔗" },
    { id: "app_opportunities", label: "App & Workflow Tips", icon: "💡" },
  ];

  const toggleDimension = (id: string) => {
    const current = prefs.report_dimensions as string[];
    if (current.includes(id)) {
      onChange({ report_dimensions: current.filter((d: string) => d !== id) });
    } else {
      onChange({ report_dimensions: [...current, id] });
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-foreground">Reports & Insights</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Glass AI can synthesize your activity into actionable reports. Choose how often and what to include.
        </p>
      </div>

      {/* Schedule */}
      <div>
        <span className="text-sm font-medium text-foreground block mb-2">How often?</span>
        <div className="grid grid-cols-2 gap-2">
          {schedules.map((s) => (
            <button
              key={s.id}
              onClick={() => onChange({ report_schedule: s.id })}
              className={`p-3 rounded-xl border-2 text-left transition-all ${
                prefs.report_schedule === s.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
              }`}
            >
              <span className="text-xs font-medium text-foreground block">{s.label}</span>
              <span className="text-[10px] text-muted-foreground">{s.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Time */}
      {prefs.report_schedule !== "none" && (
        <div>
          <span className="text-sm font-medium text-foreground block mb-2">What time?</span>
          <input
            type="time"
            value={prefs.report_time}
            onChange={(e) => onChange({ report_time: e.target.value })}
            className="px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
      )}

      {/* Dimensions */}
      {prefs.report_schedule !== "none" && (
        <div>
          <span className="text-sm font-medium text-foreground block mb-2">What to include?</span>
          <div className="grid grid-cols-2 gap-2">
            {dimensions.map((d) => {
              const active = (prefs.report_dimensions as string[]).includes(d.id);
              return (
                <button
                  key={d.id}
                  onClick={() => toggleDimension(d.id)}
                  className={`p-2.5 rounded-lg border text-left transition-all flex items-center gap-2 ${
                    active ? "border-primary/40 bg-primary/5" : "border-border/50 hover:border-primary/20"
                  }`}
                >
                  <span className="text-sm">{d.icon}</span>
                  <span className={`text-xs ${active ? "text-foreground font-medium" : "text-muted-foreground"}`}>{d.label}</span>
                  {active && <Check className="w-3 h-3 text-primary ml-auto" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function ReviewStep({ prefs }: { prefs: any }) {
  const labels: Record<string, string> = {
    always_on: "Always Watching",
    on_demand: "Only When Asked",
    companion: "Companion — Guide me, I'll do it",
    copilot: "Co-pilot — Handle the easy stuff",
    autopilot: "Autopilot — Run the whole task",
    local: "Local Only",
    encrypted: "Cloud Sync (Encrypted)",
    enterprise: "Enterprise (HIPAA-grade)",
    daily: "Daily",
    weekly: "Weekly",
    biweekly: "Every Other Day",
    none: "No Reports",
  };

  const suggestionsActive = [
    prefs.suggest_tools && "Tool suggestions",
    prefs.suggest_shortcuts && "Efficiency tips",
    prefs.suggest_alternatives && "Money-saving alerts",
    prefs.suggest_agents && "Agent deployment",
  ].filter(Boolean);

  const surfaceLabels: Record<string, string> = {
    web: "Web App",
    browser: "Browser Extension",
    desktop: "Desktop App",
  };
  const surfacesValue = (prefs.active_surfaces as string[]).map((s: string) => surfaceLabels[s] || s).join(", ");

  const items = [
    { label: "Surfaces", value: surfacesValue },
    { label: "Monitoring", value: labels[prefs.monitoring_mode] },
    { label: "Autonomy Level", value: labels[prefs.consent_tier] },
    { label: "Smart Suggestions", value: suggestionsActive.length > 0 ? suggestionsActive.join(", ") : "None" },
    { label: "Data Storage", value: labels[prefs.privacy_mode] },
    { label: "PII Masking", value: prefs.pii_masking ? "Enabled ✓" : "Disabled" },
    { label: "HIPAA Mode", value: prefs.hipaa_mode ? "Enabled ✓" : "Off" },
    { label: "Reports", value: prefs.report_schedule !== "none" ? `${labels[prefs.report_schedule]} at ${prefs.report_time}` : "None" },
  ];

  return (
    <div className="space-y-5">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-3">
          <Check className="w-8 h-8 text-primary" />
        </div>
        <h2 className="text-xl font-bold text-foreground">You're all set!</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Here's a summary of your configuration. You can change any of these in Settings anytime.
        </p>
      </div>

      <div className="space-y-2 max-w-sm mx-auto">
        {items.map((item) => (
          <div key={item.label} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
            <span className="text-xs text-muted-foreground">{item.label}</span>
            <span className="text-xs font-medium text-foreground">{item.value}</span>
          </div>
        ))}
      </div>

      {prefs.report_schedule !== "none" && prefs.report_dimensions.length > 0 && (
        <div className="text-center">
          <span className="text-[10px] text-muted-foreground">
            Report dimensions: {prefs.report_dimensions.join(", ")}
          </span>
        </div>
      )}
    </div>
  );
}
