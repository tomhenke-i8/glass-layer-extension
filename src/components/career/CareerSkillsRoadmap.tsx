import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Loader2, Map, Zap, Calendar, BookOpen, PenTool, Users, Search, CheckCircle2 } from "lucide-react";
import type { ResumeAnalysis } from "@/types/career";
import CareerArtifactActions from "./CareerArtifactActions";

interface CareerSkillsRoadmapProps {
  analysis: ResumeAnalysis;
}

interface RoadmapData {
  overview: string;
  phases: {
    phase: string;
    theme: string;
    goals: string[];
    tasks: { title: string; description: string; type: string; resource?: string; timeEstimate: string; }[];
  }[];
  quickWins: string[];
  weeklyHabits: string[];
}

const typeIcons: Record<string, React.ReactNode> = {
  course: <BookOpen className="w-3.5 h-3.5" />,
  project: <PenTool className="w-3.5 h-3.5" />,
  content: <PenTool className="w-3.5 h-3.5" />,
  networking: <Users className="w-3.5 h-3.5" />,
  research: <Search className="w-3.5 h-3.5" />,
};

const typeColors: Record<string, string> = {
  course: "text-primary border-primary/20 bg-primary/5",
  project: "text-green-500 border-green-500/20 bg-green-500/5",
  content: "text-yellow-500 border-yellow-500/20 bg-yellow-500/5",
  networking: "text-foreground border-border bg-muted/30",
  research: "text-muted-foreground border-border bg-muted/20",
};

const CareerSkillsRoadmap = ({ analysis }: CareerSkillsRoadmapProps) => {
  const [roadmap, setRoadmap] = useState<RoadmapData | null>(null);
  const [loading, setLoading] = useState(false);
  const [completedTasks, setCompletedTasks] = useState<Set<string>>(new Set());

  const generate = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("career-generate-roadmap", {
        body: { analysisContext: analysis },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      setRoadmap(data.roadmap);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const toggleTask = (key: string) => {
    setCompletedTasks((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  if (!roadmap) {
    return (
      <div className="space-y-6">
        <div className="rounded-lg border border-border bg-card p-4 flex items-start gap-3">
          <Map className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
          <div className="space-y-2">
            <p className="text-sm text-foreground font-medium">30/60/90 Day Skills Roadmap</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Generate a structured learning and action plan based on your gap analysis. Includes specific courses, projects, and networking strategies.
            </p>
          </div>
        </div>
        <Button onClick={generate} disabled={loading} className="w-full">
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Building your roadmap...</> : "Generate My Roadmap →"}
        </Button>
      </div>
    );
  }

  const totalTasks = roadmap.phases.reduce((sum, p) => sum + p.tasks.length, 0);
  const completed = completedTasks.size;

  return (
    <div id="roadmap-content" className="space-y-6 pb-24">
      <div className="flex justify-end mb-2">
        <CareerArtifactActions contentId="roadmap-content" title="Skills Roadmap" />
      </div>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg border border-border bg-card p-5">
        <span className="text-xs font-medium uppercase tracking-wider text-primary">Your Roadmap</span>
        <p className="text-sm text-foreground leading-relaxed mt-2">{roadmap.overview}</p>
        <div className="flex items-center gap-4 mt-4">
          <div className="flex-1 bg-muted/30 rounded-full h-2 overflow-hidden">
            <div className="bg-primary h-full rounded-full transition-all duration-500" style={{ width: `${totalTasks > 0 ? (completed / totalTasks) * 100 : 0}%` }} />
          </div>
          <span className="font-mono text-xs text-muted-foreground">{completed}/{totalTasks}</span>
        </div>
      </motion.div>

      {roadmap.quickWins?.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div className="flex items-center gap-2 mb-3">
            <Zap className="w-4 h-4 text-yellow-500" />
            <h2 className="text-lg font-semibold tracking-tight text-foreground">This Week</h2>
          </div>
          <div className="grid gap-2">
            {roadmap.quickWins.map((win, i) => (
              <div key={i} className="rounded-lg border border-border bg-card/50 p-3 flex items-start gap-3">
                <Zap className="w-3.5 h-3.5 text-yellow-500 flex-shrink-0 mt-0.5" />
                <span className="text-sm text-foreground">{win}</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {roadmap.phases.map((phase, pi) => (
        <motion.div key={pi} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + pi * 0.1 }}>
          <div className="flex items-center gap-3 mb-3">
            <Calendar className="w-4 h-4 text-primary" />
            <h2 className="text-lg font-semibold tracking-tight text-foreground">{phase.phase}: {phase.theme}</h2>
          </div>
          <div className="flex flex-wrap gap-2 mb-2">
            {phase.goals.map((g, i) => (
              <span key={i} className="text-xs font-medium uppercase tracking-wider px-2 py-1 rounded-sm border border-primary/20 bg-primary/5 text-primary">{g}</span>
            ))}
          </div>
          <div className="grid gap-2">
            {phase.tasks.map((task, ti) => {
              const key = `${pi}-${ti}`;
              const done = completedTasks.has(key);
              return (
                <div key={ti} className={`rounded-lg border border-border bg-card/50 p-3 flex items-start gap-3 transition-opacity ${done ? "opacity-50" : ""}`}>
                  <button onClick={() => toggleTask(key)} className="mt-0.5 flex-shrink-0">
                    <CheckCircle2 className={`w-4 h-4 transition-colors ${done ? "text-green-500" : "text-muted-foreground/30 hover:text-muted-foreground"}`} />
                  </button>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className={`text-sm font-medium ${done ? "line-through text-muted-foreground" : "text-foreground"}`}>{task.title}</h4>
                      <span className={`text-xs font-medium uppercase tracking-wider px-1.5 py-0.5 rounded-sm border flex items-center gap-1 ${typeColors[task.type] || typeColors.research}`}>
                        {typeIcons[task.type] || typeIcons.research} {task.type}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">{task.timeEstimate}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{task.description}</p>
                    {task.resource && (
                      <a href={task.resource.startsWith("http") ? task.resource : `https://www.google.com/search?q=${encodeURIComponent(task.resource)}`} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">
                        {task.resource}
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      ))}

      {roadmap.weeklyHabits?.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <h2 className="text-lg font-semibold tracking-tight text-foreground mb-3">Weekly Habits</h2>
          <div className="grid gap-2">
            {roadmap.weeklyHabits.map((habit, i) => (
              <div key={i} className="rounded-lg border border-border bg-card/50 p-3 flex items-start gap-3">
                <Calendar className="w-3.5 h-3.5 text-primary flex-shrink-0 mt-0.5" />
                <span className="text-sm text-foreground">{habit}</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      <Button variant="outline" onClick={() => { setRoadmap(null); setCompletedTasks(new Set()); }} className="w-full">
        Regenerate Roadmap
      </Button>
    </div>
  );
};

export default CareerSkillsRoadmap;
