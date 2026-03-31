/**
 * AgentPhaseIndicator — Subtle status strip showing current agent phase.
 * Changes color/label as the flow progresses through plan → build → execute → done.
 */
import { motion } from "framer-motion";
import { Sparkles, Hammer, Play, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type AgentPhase = "idle" | "planning" | "building" | "executing" | "complete" | "error";

const PHASE_CONFIG: Record<AgentPhase, { label: string; icon: React.ElementType; color: string; gradient: string }> = {
  idle: { label: "", icon: Sparkles, color: "", gradient: "" },
  planning: {
    label: "Understanding your request…",
    icon: Sparkles,
    color: "text-primary",
    gradient: "from-primary/20 via-primary/10 to-transparent",
  },
  building: {
    label: "Building your skill…",
    icon: Hammer,
    color: "text-accent-foreground",
    gradient: "from-accent/20 via-accent/10 to-transparent",
  },
  executing: {
    label: "Agent executing…",
    icon: Play,
    color: "text-primary",
    gradient: "from-primary/20 via-primary/10 to-transparent",
  },
  complete: {
    label: "Task complete",
    icon: CheckCircle2,
    color: "text-primary",
    gradient: "from-primary/10 via-transparent to-transparent",
  },
  error: {
    label: "Something went wrong",
    icon: Sparkles,
    color: "text-destructive",
    gradient: "from-destructive/10 via-transparent to-transparent",
  },
};

export default function AgentPhaseIndicator({ phase }: { phase: AgentPhase }) {
  if (phase === "idle") return null;

  const config = PHASE_CONFIG[phase];
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      className={cn("px-4 py-2 bg-gradient-to-r border-b border-border/30", config.gradient)}
    >
      <div className={cn("flex items-center gap-2 text-xs font-medium", config.color)}>
        <Icon className={cn("w-3.5 h-3.5", phase === "planning" || phase === "building" ? "animate-pulse" : "")} />
        <span>{config.label}</span>
        {(phase === "planning" || phase === "building" || phase === "executing") && (
          <div className="ml-auto flex gap-0.5">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className={cn("w-1 h-1 rounded-full", config.color.replace("text-", "bg-"))}
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
              />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
