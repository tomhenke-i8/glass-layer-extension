import { useState } from "react";
import { motion } from "framer-motion";
import { Heart, Briefcase, Terminal, ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Persona } from "@/hooks/usePersona";

interface PersonaSelectorProps {
  onSelect: (persona: Persona) => Promise<void>;
  isSaving: boolean;
}

const PERSONAS = [
  {
    id: "personal" as Persona,
    icon: Heart,
    title: "Personal",
    subtitle: "Glass helps me live better",
    description:
      "Stay in touch with friends & family, manage your life, save time on everyday tasks. Warm, simple, discovery-first.",
    color: "from-primary/20 to-primary/10",
    borderColor: "border-primary/50",
    iconColor: "text-primary",
    tag: null,
  },
  {
    id: "professional" as Persona,
    icon: Briefcase,
    title: "Professional",
    subtitle: "Glass helps me work better",
    description:
      "Outreach, pipeline, scheduling, follow-ups. Your personal mission control for getting deals done and clients served.",
    color: "from-primary/20 to-teal-600/20",
    borderColor: "border-primary/50",
    iconColor: "text-primary",
    tag: null,
  },
  {
    id: "openclaw" as Persona,
    icon: Terminal,
    title: "OpenClaw Mode",
    subtitle: "Show me the engine",
    description:
      "Full agent controls, raw config, technical dashboard. See everything Glass does under the hood — the same power, no abstraction.",
    color: "from-destructive/20 to-destructive/10",
    borderColor: "border-destructive/50",
    iconColor: "text-destructive",
    tag: "Power User",
  },
];

export default function PersonaSelector({ onSelect, isSaving }: PersonaSelectorProps) {
  const [selected, setSelected] = useState<Persona | null>(null);

  const handleContinue = async () => {
    if (!selected) return;
    await onSelect(selected);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-3xl mx-4"
      >
        {/* Header */}
        <div className="text-center mb-8 space-y-3">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10"
          >
            <Sparkles className="w-8 h-8 text-primary" />
          </motion.div>
          <h1 className="text-3xl font-bold text-foreground">
            What brings you to Glass?
          </h1>
          <p className="text-muted-foreground max-w-md mx-auto">
            Pick your starting point. Same engine underneath — you can switch anytime in Settings.
          </p>
        </div>

        {/* Persona Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          {PERSONAS.map((p, i) => {
            const isSelected = selected === p.id;
            return (
              <motion.button
                key={p.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.1 }}
                onClick={() => setSelected(p.id)}
                className={`relative text-left p-6 rounded-2xl border-2 transition-all duration-300 group ${
                  isSelected
                    ? `${p.borderColor} bg-gradient-to-br ${p.color} shadow-lg scale-[1.02]`
                    : "border-border hover:border-muted-foreground/30 bg-card"
                }`}
              >
                {p.tag && (
                  <span className="absolute top-3 right-3 text-[10px] bg-muted px-2 py-0.5 rounded-full text-muted-foreground font-medium">
                    {p.tag}
                  </span>
                )}
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-colors ${
                    isSelected ? "bg-background/20" : "bg-muted"
                  }`}
                >
                  <p.icon
                    className={`w-6 h-6 transition-colors ${
                      isSelected ? p.iconColor : "text-muted-foreground"
                    }`}
                  />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-1">
                  {p.title}
                </h3>
                <p
                  className={`text-sm font-medium mb-3 ${
                    isSelected ? p.iconColor : "text-muted-foreground"
                  }`}
                >
                  {p.subtitle}
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {p.description}
                </p>

                {/* Selection indicator */}
                <div
                  className={`absolute bottom-4 right-4 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                    isSelected
                      ? `${p.borderColor} bg-background`
                      : "border-border"
                  }`}
                >
                  {isSelected && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className={`w-3 h-3 rounded-full ${
                        p.id === "personal"
                          ? "bg-primary"
                          : p.id === "professional"
                          ? "bg-accent"
                          : "bg-destructive"
                      }`}
                    />
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Continue button */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="flex flex-col items-center mt-8 gap-3"
        >
          <Button
            onClick={handleContinue}
            disabled={!selected || isSaving}
            size="lg"
            className="gap-2 min-w-[200px]"
          >
            {isSaving ? "Setting up..." : "Continue"}
            <ArrowRight className="w-4 h-4" />
          </Button>
          <p className="text-xs text-muted-foreground">
            You get one persona free. Add a second context anytime for the full dual-life experience.
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}
