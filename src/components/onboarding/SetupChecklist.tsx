import { motion } from "framer-motion";
import {
  Chrome, Bot, Mail, Palette, Check, ArrowRight, X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOnboardingProgress } from "@/hooks/useOnboardingProgress";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

export default function SetupChecklist() {
  const { progress, completedCount, totalSteps, isCompanyUser, isFullyComplete, updateProgress } = useOnboardingProgress();
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState(() =>
    localStorage.getItem("glass-setup-dismissed") === "true"
  );

  if (dismissed || isFullyComplete || !progress.welcome_done) return null;

  const items = [
    {
      key: "extension_installed",
      done: progress.extension_installed,
      icon: Chrome,
      title: "Install Chrome Extension",
      desc: "Get proactive AI assistance while browsing",
      action: () => navigate("/download"),
      actionLabel: "Install",
    },
    {
      key: "first_task_run",
      done: progress.first_task_run,
      icon: Bot,
      title: "Run your first agent task",
      desc: "See Glass AI in action with a real task",
      action: () => navigate("/agent"),
      actionLabel: "Try it",
    },
    {
      key: "connectors_linked",
      done: progress.connectors_linked,
      icon: Mail,
      title: "Connect Gmail & Calendar",
      desc: "Unlock email drafting and meeting prep",
      action: () => navigate("/settings"),
      actionLabel: "Connect",
    },
    ...(isCompanyUser
      ? [
          {
            key: "brand_imported",
            done: progress.brand_imported,
            icon: Palette,
            title: "Import brand materials",
            desc: "Make AI outputs match your company style",
            action: () => navigate("/settings"),
            actionLabel: "Import",
          },
        ]
      : []),
  ].filter((item) => !item.done);

  if (items.length === 0) return null;

  const handleDismiss = () => {
    localStorage.setItem("glass-setup-dismissed", "true");
    setDismissed(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-border bg-card p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold text-foreground">Finish setting up</h3>
          <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
            {completedCount}/{totalSteps} done
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDismiss}
          className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
        >
          <X className="w-3.5 h-3.5" />
        </Button>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-muted rounded-full mb-4">
        <div
          className="h-full bg-primary rounded-full transition-all duration-500"
          style={{ width: `${(completedCount / totalSteps) * 100}%` }}
        />
      </div>

      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={item.key}
            className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
          >
            <div className="p-1.5 rounded-lg bg-muted">
              <item.icon className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground">{item.title}</p>
              <p className="text-xs text-muted-foreground truncate">{item.desc}</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={item.action}
              className="shrink-0 gap-1 text-xs h-7"
            >
              {item.actionLabel} <ArrowRight className="w-3 h-3" />
            </Button>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
