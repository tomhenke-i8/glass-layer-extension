import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles, ChevronRight, ChevronLeft, Check, User, Users, Building2,
  Chrome, Bot, ArrowRight, Upload, Palette, Image, FileText
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOnboardingProgress, type OnboardingProgress } from "@/hooks/useOnboardingProgress";
import { useNavigate } from "react-router-dom";

interface ProgressiveOnboardingProps {
  onComplete: () => void;
  onSkip: () => void;
}

type Step = "welcome" | "role" | "extension" | "brand" | "ready";

export default function ProgressiveOnboarding({ onComplete, onSkip }: ProgressiveOnboardingProps) {
  const { progress, updateProgress, isUpdating } = useOnboardingProgress();
  const [role, setRole] = useState<"individual" | "team_member" | "company_admin">("individual");
  const [currentStep, setCurrentStep] = useState<Step>("welcome");
  const navigate = useNavigate();

  const isCompanyRole = role === "company_admin" || role === "team_member";

  const steps: Step[] = isCompanyRole
    ? ["welcome", "role", "brand", "extension", "ready"]
    : ["welcome", "role", "extension", "ready"];

  const stepIndex = steps.indexOf(currentStep);
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  const next = () => {
    if (isLast) return;
    setCurrentStep(steps[stepIndex + 1]);
  };
  const back = () => {
    if (isFirst) return;
    setCurrentStep(steps[stepIndex - 1]);
  };

  const handleRoleSelect = (r: typeof role) => {
    setRole(r);
  };

  const handleFinish = async () => {
    await updateProgress({
      welcome_done: true,
      role_selected: true,
      user_role: role,
    });
    onComplete();
  };

  const handleSkipToAgent = async () => {
    await updateProgress({
      welcome_done: true,
      role_selected: true,
      user_role: role,
    });
    onComplete();
    navigate("/agent");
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
            animate={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        <div className="p-8 min-h-[420px] flex flex-col">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="flex-1"
            >
              {currentStep === "welcome" && <WelcomeStep />}
              {currentStep === "role" && <RoleStep value={role} onChange={handleRoleSelect} />}
              {currentStep === "extension" && <ExtensionStep />}
              {currentStep === "brand" && <BrandImportStep />}
              {currentStep === "ready" && <ReadyStep role={role} onRunAgent={handleSkipToAgent} />}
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
                className="text-muted-foreground hover:text-foreground text-sm"
              >
                Skip for now
              </Button>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex gap-1.5">
                {steps.map((_, i) => (
                  <div
                    key={i}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      i === stepIndex ? "bg-primary" : i < stepIndex ? "bg-primary/40" : "bg-muted-foreground/20"
                    }`}
                  />
                ))}
              </div>
              {isLast ? (
                <Button onClick={handleFinish} disabled={isUpdating} className="gap-1">
                  {isUpdating ? "Saving..." : "Let's Go"} <Sparkles className="w-4 h-4" />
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
          Your AI agent that handles real-world tasks — email, calendars, research, outreach —
          while you stay in control of every action.
        </p>
      </div>
      <div className="grid grid-cols-3 gap-4 max-w-sm mx-auto text-center">
        {[
          { icon: Bot, label: "Act", desc: "AI does the work" },
          { icon: Check, label: "Consent", desc: "You approve" },
          { icon: Sparkles, label: "Deliver", desc: "Results, fast" },
        ].map(({ icon: Icon, label, desc }) => (
          <div key={label} className="p-3 rounded-xl bg-secondary/50">
            <Icon className="w-5 h-5 mx-auto text-primary mb-1" />
            <span className="text-xs font-medium text-foreground">{label}</span>
            <p className="text-[10px] text-muted-foreground">{desc}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        This takes about 30 seconds. Everything can be changed later.
      </p>
    </div>
  );
}

function RoleStep({ value, onChange }: { value: string; onChange: (v: "individual" | "team_member" | "company_admin") => void }) {
  const roles = [
    {
      id: "individual" as const,
      icon: User,
      title: "Just me",
      description: "Personal productivity — manage tasks, emails, and research for yourself.",
    },
    {
      id: "team_member" as const,
      icon: Users,
      title: "Part of a team",
      description: "Collaborate with teammates — shared campaigns, CRM, and coordinated outreach.",
    },
    {
      id: "company_admin" as const,
      icon: Building2,
      title: "Setting up for my organization",
      description: "Shared workspace — brand materials, team management, and custom workflows.",
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-foreground">How will you use Glass AI?</h2>
        <p className="text-sm text-muted-foreground mt-1">
          This helps us tailor your experience. You can always change this later.
        </p>
      </div>
      <div className="space-y-3">
        {roles.map((r) => (
          <button
            key={r.id}
            onClick={() => onChange(r.id)}
            className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
              value === r.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-lg ${value === r.id ? "bg-primary/10" : "bg-muted"}`}>
                <r.icon className={`w-5 h-5 ${value === r.id ? "text-primary" : "text-muted-foreground"}`} />
              </div>
              <div>
                <span className="font-semibold text-foreground text-sm">{r.title}</span>
                <p className="text-xs text-muted-foreground mt-1">{r.description}</p>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function ExtensionStep() {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-foreground">Install the Chrome Extension</h2>
        <p className="text-sm text-muted-foreground mt-1">
          The extension lets Glass AI see your browser context and offer proactive help.
          It's optional — you can always do this later.
        </p>
      </div>
      <div className="flex flex-col items-center gap-4 py-6">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
          <Chrome className="w-8 h-8 text-primary" />
        </div>
        <Button
          size="lg"
          className="gap-2"
          onClick={() => window.open("https://chromewebstore.google.com", "_blank")}
        >
          <Chrome className="w-4 h-4" />
          Add to Chrome
        </Button>
        <p className="text-xs text-muted-foreground text-center max-w-sm">
          The extension captures page context (never passwords or financial data) to help Glass AI
          understand what you're working on and suggest next actions.
        </p>
      </div>
      <div className="bg-secondary/30 rounded-xl p-4 space-y-2">
        <p className="text-xs font-medium text-foreground">What the extension does:</p>
        <ul className="space-y-1">
          {[
            "Reads page context to offer relevant agent tasks",
            "Captures form data you choose to remember",
            "Provides real-time coaching overlays",
          ].map((item) => (
            <li key={item} className="text-xs text-muted-foreground flex items-center gap-2">
              <Check className="w-3 h-3 text-primary shrink-0" /> {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function BrandImportStep() {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-foreground">Import Your Brand</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Glass AI can use your brand materials for emails, proposals, and outreach.
          This makes every AI-generated output look like it came from your company.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[
          { icon: Image, label: "Logo", desc: "PNG, SVG, or JPG", action: "Upload logo" },
          { icon: Palette, label: "Brand Colors", desc: "Hex codes or brand guide", action: "Set colors" },
          { icon: FileText, label: "Email Signature", desc: "HTML or text", action: "Paste signature" },
          { icon: Upload, label: "Brand Guide", desc: "PDF brand guidelines", action: "Upload PDF" },
        ].map((item) => (
          <button
            key={item.label}
            className="p-4 rounded-xl border-2 border-dashed border-border hover:border-primary/30 transition-all text-left group"
          >
            <item.icon className="w-6 h-6 text-muted-foreground group-hover:text-primary transition-colors mb-2" />
            <p className="text-sm font-medium text-foreground">{item.label}</p>
            <p className="text-[10px] text-muted-foreground">{item.desc}</p>
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground text-center">
        You can skip this now and import brand materials anytime from Settings → Brand.
      </p>
    </div>
  );
}

function ReadyStep({ role, onRunAgent }: { role: string; onRunAgent: () => void }) {
  return (
    <div className="text-center space-y-6 py-4">
      <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-primary/10">
        <Check className="w-10 h-10 text-primary" />
      </div>
      <div>
        <h2 className="text-2xl font-bold text-foreground">You're all set!</h2>
        <p className="text-muted-foreground mt-2 max-w-md mx-auto text-sm leading-relaxed">
          Glass AI is ready to work for you. The best way to see the magic is to run your first task.
        </p>
      </div>
      <div className="flex flex-col items-center gap-3">
        <Button onClick={onRunAgent} size="lg" className="gap-2">
          <Bot className="w-5 h-5" />
          Run Your First Agent Task
          <ArrowRight className="w-4 h-4" />
        </Button>
        <p className="text-xs text-muted-foreground max-w-sm">
          Try something like: "Draft a follow-up email to Sarah about the proposal" or
          "Research competitors in my space and summarize findings."
        </p>
      </div>
      {role !== "individual" && (
        <div className="bg-secondary/30 rounded-xl p-4 text-left">
          <p className="text-xs font-medium text-foreground mb-1">Coming up next:</p>
          <ul className="space-y-1">
            {[
              "Connect Gmail & Calendar for full context",
              "Invite team members to your organization",
              "Set up your first campaign",
            ].map((item) => (
              <li key={item} className="text-xs text-muted-foreground flex items-center gap-2">
                <ArrowRight className="w-3 h-3 text-primary shrink-0" /> {item}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
