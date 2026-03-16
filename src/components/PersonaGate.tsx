import { usePersona, Persona } from "@/hooks/usePersona";
import { Button } from "@/components/ui/button";
import { Briefcase, Sparkles, ArrowRight, Rocket } from "lucide-react";
import { motion } from "framer-motion";

interface PersonaGateProps {
  /** Which persona is required to access this content */
  requiredPersona: Persona;
  /** Friendly label for what they're trying to access */
  featureLabel?: string;
  children: React.ReactNode;
}

const PERSONA_META: Record<Persona, { icon: React.ElementType; label: string; upgradeTitle: string; upgradeDesc: string; color: string }> = {
  professional: {
    icon: Briefcase,
    label: "Professional",
    upgradeTitle: "This is a Professional feature",
    upgradeDesc: "Campaigns, CRM, deals, and outreach tools are part of the Professional experience. Switch to Professional mode to unlock these powerful business tools.",
    color: "hsl(var(--primary))",
  },
  personal: {
    icon: Sparkles,
    label: "Personal",
    upgradeTitle: "This is a Personal feature",
    upgradeDesc: "Creations, life events, and personal AI tasks are part of the Personal experience. Switch to Personal mode to access these features.",
    color: "hsl(var(--accent))",
  },
  openclaw: {
    icon: Rocket,
    label: "OpenClaw",
    upgradeTitle: "This is an OpenClaw feature",
    upgradeDesc: "Advanced agent runs, raw pipelines, and full engine access require OpenClaw mode.",
    color: "hsl(var(--destructive))",
  },
};

export function PersonaGate({ requiredPersona, featureLabel, children }: PersonaGateProps) {
  const { persona, setPersona, isLoading } = usePersona();

  if (isLoading) return null;

  // If user is already on the required persona (or openclaw which sees everything), render children
  if (persona === requiredPersona || persona === "openclaw") {
    return <>{children}</>;
  }

  const meta = PERSONA_META[requiredPersona];
  const Icon = meta.icon;

  return (
    <div className="flex items-center justify-center min-h-[60vh] p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full text-center space-y-6"
      >
        <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
          <Icon className="h-8 w-8 text-primary" />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-semibold text-foreground">
            {meta.upgradeTitle}
          </h2>
          {featureLabel && (
            <p className="text-sm font-medium text-primary">
              {featureLabel}
            </p>
          )}
          <p className="text-sm text-muted-foreground leading-relaxed">
            {meta.upgradeDesc}
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <Button
            onClick={() => setPersona(requiredPersona)}
            className="gap-2"
          >
            Switch to {meta.label}
            <ArrowRight className="h-4 w-4" />
          </Button>
          <p className="text-xs text-muted-foreground">
            You can switch back anytime from Settings
          </p>
        </div>
      </motion.div>
    </div>
  );
}
