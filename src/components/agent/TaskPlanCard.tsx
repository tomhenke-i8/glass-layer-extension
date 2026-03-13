/**
 * TaskPlanCard — Renders inline in chat as a structured plan proposal.
 * Shows skills, steps, estimated time, and approve/edit/cancel actions.
 * This is what makes the chat feel like a "command center" not a chatbot.
 */
import { useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2, Play, Edit3, X, ChevronDown, ChevronUp,
  Zap, Clock, Shield, Cpu, Globe, Mail, Search, BarChart3,
  MessageSquare, FileText, Loader2
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface TaskPlanStep {
  action: string;
  skill: string;
  description: string;
  riskLevel?: "low" | "medium" | "high";
  expectedOutcome?: string;
}

export interface TaskPlan {
  title: string;
  summary: string;
  steps: TaskPlanStep[];
  skills: string[];
  estimatedTime: string;
  requiresConsent: boolean;
}

const SKILL_ICONS: Record<string, React.ElementType> = {
  web_scrape: Globe,
  research: Search,
  analysis: BarChart3,
  email_send: Mail,
  lead_scoring: Zap,
  voice_call: MessageSquare,
  social_post: Globe,
  self_evaluation: Cpu,
  document: FileText,
};

const RISK_STYLES: Record<string, string> = {
  low: "bg-primary/10 text-primary",
  medium: "bg-accent/20 text-accent-foreground",
  high: "bg-destructive/10 text-destructive",
};

interface TaskPlanCardProps {
  plan: TaskPlan;
  onApprove: () => void;
  onEdit: () => void;
  onCancel: () => void;
  isExecuting?: boolean;
}

export default function TaskPlanCard({
  plan,
  onApprove,
  onEdit,
  onCancel,
  isExecuting = false,
}: TaskPlanCardProps) {
  const [expandedStep, setExpandedStep] = useState<number | null>(null);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full rounded-xl border border-primary/20 bg-card overflow-hidden"
    >
      {/* Phase strip */}
      <div className="h-1 bg-gradient-to-r from-primary via-primary/60 to-accent" />

      <div className="p-4 space-y-3">
        {/* Title & summary */}
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Cpu className="w-4 h-4 text-primary" />
            <h4 className="text-sm font-semibold text-foreground">{plan.title}</h4>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">{plan.summary}</p>
        </div>

        {/* Skills badges */}
        <div className="flex flex-wrap gap-1.5">
          {plan.skills.map((skill) => {
            const Icon = SKILL_ICONS[skill] || Zap;
            return (
              <Badge key={skill} variant="outline" className="text-[10px] gap-1 py-0.5 px-2">
                <Icon className="w-2.5 h-2.5" />
                {skill.replace(/_/g, " ")}
              </Badge>
            );
          })}
        </div>

        {/* Steps */}
        <div className="space-y-1">
          {plan.steps.map((step, i) => (
            <div
              key={i}
              className="group rounded-lg border border-border/40 bg-secondary/20 hover:border-border/60 transition-colors"
            >
              <button
                onClick={() => setExpandedStep(expandedStep === i ? null : i)}
                className="w-full flex items-center gap-2.5 p-2.5 text-left"
              >
                <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <span className="text-xs text-foreground flex-1 min-w-0">{step.action}</span>
                {step.riskLevel && (
                  <span className={cn("text-[9px] font-medium px-1.5 py-0.5 rounded-full shrink-0", RISK_STYLES[step.riskLevel])}>
                    {step.riskLevel}
                  </span>
                )}
                {step.expectedOutcome && (
                  expandedStep === i
                    ? <ChevronUp className="w-3 h-3 text-muted-foreground shrink-0" />
                    : <ChevronDown className="w-3 h-3 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100" />
                )}
              </button>
              {expandedStep === i && (step.description || step.expectedOutcome) && (
                <div className="px-2.5 pb-2.5 pl-10 space-y-1">
                  {step.description && (
                    <p className="text-[11px] text-muted-foreground">{step.description}</p>
                  )}
                  {step.expectedOutcome && (
                    <p className="text-[11px] text-muted-foreground">
                      <span className="font-medium">Expected: </span>{step.expectedOutcome}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Meta row */}
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground pt-1 border-t border-border/30">
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" /> {plan.estimatedTime}
          </span>
          <span className="flex items-center gap-1">
            <Shield className="w-3 h-3" /> {plan.requiresConsent ? "Per-action consent" : "Auto-execute"}
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1">
          <Button
            size="sm"
            onClick={onApprove}
            disabled={isExecuting}
            className="flex-1 h-8 text-xs gap-1.5"
          >
            {isExecuting ? (
              <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Building...</>
            ) : (
              <><Play className="w-3.5 h-3.5" /> Looks good, build it</>
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onEdit}
            disabled={isExecuting}
            className="h-8 text-xs gap-1"
          >
            <Edit3 className="w-3 h-3" /> Adjust
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={onCancel}
            disabled={isExecuting}
            className="h-8 text-xs px-2"
          >
            <X className="w-3 h-3" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
