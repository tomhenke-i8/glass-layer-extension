import { useState, useMemo, useCallback } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useAgentRun } from "@/hooks/useAgentRun";
import { useTemplateActivity } from "@/hooks/useTemplateActivity";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";
import {
  Search, Zap, Star, Flame, Award, Code2, GitFork,
  Download, Sparkles, Lock, DollarSign, Plus, Share2,
} from "lucide-react";
import { getTasksForPersona, searchAllTasks, type UnifiedTask } from "@/lib/task-library";
import { resolveIcon } from "@/lib/task-icons";

// ─── Category Color System ────────────────────────────────────────
const CATEGORY_COLORS: Record<string, { border: string; bg: string; glow: string; text: string }> = {
  Sales:        { border: "border-l-[hsl(174,72%,50%)]",   bg: "bg-[hsl(174,72%,50%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(174,72%,50%,0.2)]",  text: "text-[hsl(174,72%,50%)]" },
  Email:        { border: "border-l-[hsl(38,92%,55%)]",    bg: "bg-[hsl(38,92%,55%,0.08)]",   glow: "hover:shadow-[0_0_24px_hsl(38,92%,55%,0.2)]",   text: "text-[hsl(38,92%,55%)]" },
  Productivity: { border: "border-l-[hsl(262,72%,60%)]",   bg: "bg-[hsl(262,72%,60%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(262,72%,60%,0.2)]",  text: "text-[hsl(262,72%,60%)]" },
  Finance:      { border: "border-l-[hsl(152,60%,48%)]",   bg: "bg-[hsl(152,60%,48%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(152,60%,48%,0.2)]",  text: "text-[hsl(152,60%,48%)]" },
  Research:     { border: "border-l-[hsl(210,80%,60%)]",   bg: "bg-[hsl(210,80%,60%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(210,80%,60%,0.2)]",  text: "text-[hsl(210,80%,60%)]" },
  Social:       { border: "border-l-[hsl(330,70%,60%)]",   bg: "bg-[hsl(330,70%,60%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(330,70%,60%,0.2)]",  text: "text-[hsl(330,70%,60%)]" },
  Life:         { border: "border-l-[hsl(15,85%,60%)]",    bg: "bg-[hsl(15,85%,60%,0.08)]",   glow: "hover:shadow-[0_0_24px_hsl(15,85%,60%,0.2)]",   text: "text-[hsl(15,85%,60%)]" },
  Creative:     { border: "border-l-[hsl(280,80%,65%)]",   bg: "bg-[hsl(280,80%,65%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(280,80%,65%,0.2)]",  text: "text-[hsl(280,80%,65%)]" },
  Maintenance:  { border: "border-l-[hsl(200,50%,50%)]",   bg: "bg-[hsl(200,50%,50%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(200,50%,50%,0.2)]",  text: "text-[hsl(200,50%,50%)]" },
  Developer:    { border: "border-l-[hsl(142,60%,45%)]",   bg: "bg-[hsl(142,60%,45%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(142,60%,45%,0.2)]",  text: "text-[hsl(142,60%,45%)]" },
  Creator:      { border: "border-l-[hsl(340,75%,55%)]",   bg: "bg-[hsl(340,75%,55%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(340,75%,55%,0.2)]",  text: "text-[hsl(340,75%,55%)]" },
};

const getCategoryStyle = (cat: string) =>
  CATEGORY_COLORS[cat] ?? { border: "border-l-primary", bg: "bg-primary/5", glow: "hover:shadow-[0_0_24px_hsl(174,72%,50%,0.15)]", text: "text-primary" };

// ─── Badge rendering ───────────────────────────────────────────────
const BADGE_CONFIG: Record<string, { label: string; icon: React.ReactNode; className: string }> = {
  popular:     { label: "Popular",     icon: <Flame className="h-3 w-3" />,  className: "bg-[hsl(15,85%,55%,0.15)] text-[hsl(15,85%,60%)] border-[hsl(15,85%,55%,0.3)]" },
  "staff-pick": { label: "Staff Pick", icon: <Star className="h-3 w-3" />,   className: "bg-[hsl(38,92%,55%,0.15)] text-[hsl(38,92%,55%)] border-[hsl(38,92%,55%,0.3)]" },
  new:         { label: "New",         icon: <Sparkles className="h-3 w-3" />, className: "bg-[hsl(174,72%,50%,0.15)] text-[hsl(174,72%,50%)] border-[hsl(174,72%,50%,0.3)]" },
  fun:         { label: "Fun",         icon: <Award className="h-3 w-3" />,  className: "bg-[hsl(280,80%,65%,0.15)] text-[hsl(280,80%,65%)] border-[hsl(280,80%,65%,0.3)]" },
};

const RISK_COLORS: Record<string, string> = {
  low: "bg-success/15 text-success border-success/30",
  medium: "bg-warning/15 text-warning border-warning/30",
  high: "bg-destructive/15 text-destructive border-destructive/30",
};

export default function TaskTemplatesPage() {
  const [search, setSearch] = useState("");
  usePageTitle("Templates");
  const [category, setCategory] = useState("All");
  const [devMode, setDevMode] = useState(false);
  const { startRun, activeRun, isLoading } = useAgentRun();
  const { trackActivity, getSmartBadge } = useTemplateActivity();
  const navigate = useNavigate();

  // Pull from unified library — professional persona view
  const allTasks = useMemo(() => getTasksForPersona("professional"), []);
  const categories = useMemo(() => ["All", ...Array.from(new Set(allTasks.map(t => t.category)))], [allTasks]);

  const filtered = useMemo(() => {
    let tasks = search.trim() ? searchAllTasks(search) : allTasks;
    if (category !== "All") tasks = tasks.filter(t => t.category === category);
    return tasks;
  }, [search, category, allTasks]);

  const handleStart = useCallback(async (task: UnifiedTask) => {
    if (task.premium) {
      navigate("/plans");
      return;
    }
    if (activeRun) {
      toast.error("An agent is already running. Cancel it first.");
      return;
    }
    await trackActivity(task.id, "run");
    if (task.agentSteps) {
      await startRun(task.label, { steps: task.agentSteps.steps });
    } else {
      await startRun(task.label, { steps: [{ action_type: "chat", description: task.prompt, consent_required: false, params: {} }] });
    }
  }, [activeRun, startRun, trackActivity, navigate]);

  const suggestedTasks = useMemo(
    () => allTasks.filter(t => t.badge === "staff-pick" || t.badge === "popular"),
    [allTasks]
  );

  return (
    <div className="container mx-auto p-4 space-y-8 overflow-y-auto max-h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Task Templates</h1>
          <p className="text-muted-foreground">
            {allTasks.length} one-click agents ready to work for you. Every action requires your approval.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 pt-1">
          <Label htmlFor="dev-mode" className="text-xs text-muted-foreground flex items-center gap-1.5 cursor-pointer">
            <Code2 className="h-3.5 w-3.5" />
            Dev Mode
          </Label>
          <Switch id="dev-mode" checked={devMode} onCheckedChange={setDevMode} />
        </div>
      </div>

      {/* Dev Mode Banner */}
      {devMode && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="rounded-lg border border-[hsl(142,60%,45%,0.3)] bg-[hsl(142,60%,45%,0.06)] p-3 flex items-center gap-3"
        >
          <Code2 className="h-5 w-5 text-[hsl(142,60%,45%)] shrink-0" />
          <div className="text-xs">
            <span className="font-semibold text-[hsl(142,60%,45%)]">Developer Mode Active</span>
            <span className="text-muted-foreground"> — Export template JSON or fork to your own project.</span>
          </div>
        </motion.div>
      )}

      {/* Suggested For You */}
      {category === "All" && !search && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Star className="h-4 w-4 text-warning" /> Suggested for You
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {suggestedTasks.slice(0, 3).map((task, i) => (
              <TemplateCard
                key={task.id}
                task={task}
                index={i}
                onStart={handleStart}
                disabled={isLoading || !!activeRun}
                devMode={devMode}
                onTrack={trackActivity}
                smartBadge={getSmartBadge(task.id)}
                featured
              />
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search all tasks..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {categories.map(cat => {
            const style = getCategoryStyle(cat);
            const isActive = category === cat;
            return (
              <Button key={cat} variant={isActive ? "default" : "outline"} size="sm" onClick={() => setCategory(cat)} className={isActive ? "" : `hover:${style.text}`}>
                {cat === "All" ? "All" : (
                  <span className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${style.border.replace('border-l-', 'bg-')}`} />
                    {cat}
                  </span>
                )}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Template grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((task, index) => (
          <TemplateCard
            key={task.id}
            task={task}
            index={index}
            onStart={handleStart}
            disabled={isLoading || !!activeRun}
            devMode={devMode}
            onTrack={trackActivity}
            smartBadge={getSmartBadge(task.id)}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          No templates match your search. Try a different term.
        </div>
      )}

      {/* Sell Your Own Task CTA */}
      <div className="rounded-2xl border border-amber-500/20 bg-gradient-to-r from-amber-500/5 to-orange-500/5 p-6 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/10 border border-amber-500/20 px-3 py-1 mb-3">
          <DollarSign className="w-4 h-4 text-amber-500" />
          <span className="text-sm font-semibold text-amber-600">Earn Money with Your Ideas</span>
        </div>
        <p className="text-sm text-foreground/80 mb-4 max-w-md mx-auto">
          Built a great workflow? Package it as a task and sell it on the Glass marketplace. Other users pay to use your agent — you earn money.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" className="gap-2 border-amber-500/30 text-amber-600 hover:bg-amber-500/5">
            <DollarSign className="w-3.5 h-3.5" />
            Sell a Task
          </Button>
          <Button variant="ghost" size="sm" className="gap-2 text-xs text-muted-foreground">
            <Share2 className="w-3.5 h-3.5" />
            Share for Free
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Template Card ─────────────────────────────────────────────────
function TemplateCard({
  task,
  index,
  onStart,
  disabled,
  featured,
  devMode,
  onTrack,
  smartBadge,
}: {
  task: UnifiedTask;
  index: number;
  onStart: (t: UnifiedTask) => void;
  disabled: boolean;
  featured?: boolean;
  devMode?: boolean;
  onTrack?: (templateId: string, type: "run" | "fork" | "export") => void;
  smartBadge?: { label: string; type: "trending" | "community" | "count" } | null;
}) {
  const style = getCategoryStyle(task.category);
  const badgeInfo = task.badge ? BADGE_CONFIG[task.badge] : null;
  const IconComp = resolveIcon(task.icon);
  const riskLevel = task.agentSteps?.riskLevel || "low";
  const estimatedSteps = task.agentSteps?.estimatedSteps || 1;

  const handleExportJSON = () => {
    const json = JSON.stringify(task.agentSteps || { prompt: task.prompt }, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${task.id}-template.json`;
    a.click();
    URL.revokeObjectURL(url);
    onTrack?.(task.id, "export");
    toast.success("Template JSON downloaded");
  };

  const handleForkToGitHub = () => {
    const description = encodeURIComponent(`Glass AI Template: ${task.label} — ${task.description}`);
    window.open(`https://gist.github.com/?description=${description}&filename=${task.id}.json`, "_blank");
    onTrack?.(task.id, "fork");
    toast.info("Opening GitHub Gist — paste your template to share it");
  };

  const SMART_BADGE_STYLES = {
    trending: "bg-[hsl(15,85%,55%,0.15)] text-[hsl(15,85%,60%)] border-[hsl(15,85%,55%,0.3)]",
    community: "bg-[hsl(38,92%,55%,0.15)] text-[hsl(38,92%,55%)] border-[hsl(38,92%,55%,0.3)]",
    count: "bg-primary/10 text-primary border-primary/30",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04 }}
    >
      <Card
        className={`
          flex flex-col border-l-4 ${style.border}
          transition-all duration-300 cursor-default
          hover:scale-[1.02] ${style.glow}
          ${featured ? `${style.bg} ring-1 ring-border` : ""}
          ${task.premium ? "ring-1 ring-amber-500/20" : ""}
        `}
      >
        <CardContent className="p-5 flex flex-col gap-3 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`h-10 w-10 rounded-lg ${style.bg} flex items-center justify-center shrink-0 ${style.text}`}>
                <IconComp className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-sm leading-tight truncate">{task.label}</h3>
                <span className={`text-xs ${style.text} font-medium`}>{task.category}</span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              {task.premium && (
                <Badge className="text-[10px] gap-1 bg-amber-500/15 text-amber-600 border-amber-500/30">
                  <Lock className="h-2.5 w-2.5" /> Premium
                </Badge>
              )}
              {badgeInfo && (
                <Badge variant="outline" className={`text-[10px] gap-1 ${badgeInfo.className}`}>
                  {badgeInfo.icon} {badgeInfo.label}
                </Badge>
              )}
              {task.agentSteps && (
                <Badge variant="outline" className={`text-[10px] ${RISK_COLORS[riskLevel]}`}>
                  {riskLevel} risk
                </Badge>
              )}
              {smartBadge && (
                <Badge variant="outline" className={`text-[10px] gap-1 ${SMART_BADGE_STYLES[smartBadge.type]}`}>
                  {smartBadge.type === "trending" ? <Flame className="h-3 w-3" /> : smartBadge.type === "community" ? <Star className="h-3 w-3" /> : <Zap className="h-3 w-3" />}
                  {smartBadge.label}
                </Badge>
              )}
            </div>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed flex-1">{task.description}</p>

          {devMode && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="flex gap-2 pt-1">
              <Button size="sm" variant="outline" className="h-7 text-[10px] px-2 gap-1 flex-1 border-[hsl(142,60%,45%,0.3)] text-[hsl(142,60%,45%)] hover:bg-[hsl(142,60%,45%,0.08)]" onClick={handleExportJSON}>
                <Download className="h-3 w-3" /> Export JSON
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-[10px] px-2 gap-1 flex-1 border-[hsl(142,60%,45%,0.3)] text-[hsl(142,60%,45%)] hover:bg-[hsl(142,60%,45%,0.08)]" onClick={handleForkToGitHub}>
                <GitFork className="h-3 w-3" /> Fork to GitHub
              </Button>
            </motion.div>
          )}

          <div className="flex items-center justify-between pt-1 border-t border-border/50">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Zap className="h-3 w-3" />
              {estimatedSteps} steps
            </span>
            <Button
              size="sm"
              variant={task.premium ? "outline" : "default"}
              className={`h-7 text-xs px-3 ${task.premium ? "border-amber-500/30 text-amber-600" : ""}`}
              onClick={() => onStart(task)}
              disabled={disabled && !task.premium}
            >
              {task.premium ? (
                <><Lock className="h-3 w-3 mr-1" /> Unlock</>
              ) : (
                "Run Agent"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
