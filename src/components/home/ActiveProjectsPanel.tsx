import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Mail, Bot, Globe, FileText, ArrowRight, Clock, Zap,
  Play, Pause, CheckCircle2, AlertCircle, Workflow
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface LiveProject {
  id: string;
  type: "campaign" | "workflow" | "agent_run" | "report" | "shared_page";
  title: string;
  status: string;
  updatedAt: string;
  meta?: string;
  route: string;
}

const STATUS_CONFIG: Record<string, { icon: typeof Play; className: string; label: string }> = {
  active: { icon: Play, className: "text-success", label: "Active" },
  running: { icon: Play, className: "text-success", label: "Running" },
  sending: { icon: Play, className: "text-success", label: "Sending" },
  paused: { icon: Pause, className: "text-warning", label: "Paused" },
  draft: { icon: Clock, className: "text-muted-foreground", label: "Draft" },
  planning: { icon: Clock, className: "text-muted-foreground", label: "Planning" },
  completed: { icon: CheckCircle2, className: "text-success", label: "Done" },
  failed: { icon: AlertCircle, className: "text-destructive", label: "Failed" },
  published: { icon: Globe, className: "text-primary", label: "Published" },
  pending: { icon: Clock, className: "text-muted-foreground", label: "Pending" },
};

const TYPE_CONFIG: Record<string, { icon: typeof Mail; label: string }> = {
  campaign: { icon: Mail, label: "Campaign" },
  workflow: { icon: Workflow, label: "Workflow" },
  agent_run: { icon: Bot, label: "Agent Run" },
  report: { icon: FileText, label: "Report" },
  shared_page: { icon: Globe, label: "Micro-site" },
};

function getStatusInfo(status: string) {
  return STATUS_CONFIG[status] || STATUS_CONFIG.draft;
}

export default function ActiveProjectsPanel() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["active-projects", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const results: LiveProject[] = [];

      // Fetch in parallel
      const [campaignsRes, workflowsRes, runsRes, reportsRes, pagesRes] = await Promise.all([
        supabase
          .from("email_campaigns")
          .select("id, name, status, updated_at, total_leads, emails_sent")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false })
          .limit(10),
        supabase
          .from("agent_workflows")
          .select("id, name, is_active, run_count, updated_at")
          .eq("user_id", user.id)
          .eq("is_active", true)
          .order("updated_at", { ascending: false })
          .limit(5),
        supabase
          .from("agent_runs")
          .select("id, goal, status, updated_at, total_steps, current_step")
          .eq("user_id", user.id)
          .in("status", ["planning", "running", "paused", "waiting_consent"])
          .order("updated_at", { ascending: false })
          .limit(5),
        supabase
          .from("creator_reports")
          .select("id, influencer_name, status, updated_at")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false })
          .limit(5),
        supabase
          .from("shared_pages")
          .select("id, title, slug, is_public, view_count, updated_at")
          .eq("owner_id", user.id)
          .eq("is_public", true)
          .order("updated_at", { ascending: false })
          .limit(5),
      ]);

      // Map campaigns
      (campaignsRes.data || []).forEach(c => {
        results.push({
          id: c.id,
          type: "campaign",
          title: c.name,
          status: c.status,
          updatedAt: c.updated_at,
          meta: `${c.emails_sent || 0}/${c.total_leads} sent`,
          route: `/campaigns`,
        });
      });

      // Map workflows
      (workflowsRes.data || []).forEach(w => {
        results.push({
          id: w.id,
          type: "workflow",
          title: w.name,
          status: w.is_active ? "active" : "paused",
          updatedAt: w.updated_at,
          meta: `${w.run_count} runs`,
          route: `/agent`,
        });
      });

      // Map active agent runs
      (runsRes.data || []).forEach(r => {
        results.push({
          id: r.id,
          type: "agent_run",
          title: r.goal.length > 60 ? r.goal.substring(0, 57) + "..." : r.goal,
          status: r.status,
          updatedAt: r.updated_at,
          meta: `Step ${r.current_step}/${r.total_steps}`,
          route: `/agent`,
        });
      });

      // Map reports
      (reportsRes.data || []).forEach(r => {
        results.push({
          id: r.id,
          type: "report",
          title: r.influencer_name,
          status: r.status === "completed" ? "completed" : r.status === "error" ? "failed" : "pending",
          updatedAt: r.updated_at,
          route: `/reports`,
        });
      });

      // Map shared pages
      (pagesRes.data || []).forEach(p => {
        results.push({
          id: p.id,
          type: "shared_page",
          title: p.title || p.slug,
          status: "published",
          updatedAt: p.updated_at,
          meta: `${(p as any).view_count || 0} views`,
          route: `/sharing`,
        });
      });

      // Sort by most recently updated
      results.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

      return results;
    },
    enabled: !!user,
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-16 rounded-xl bg-muted/30 animate-pulse" />
        ))}
      </div>
    );
  }

  if (projects.length === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">Your Live Projects</h2>
        </div>
        <span className="text-xs text-muted-foreground">{projects.length} active</span>
      </div>

      <div className="space-y-2">
        {projects.slice(0, 8).map((project) => {
          const typeInfo = TYPE_CONFIG[project.type] || TYPE_CONFIG.campaign;
          const statusInfo = getStatusInfo(project.status);
          const StatusIcon = statusInfo.icon;
          const TypeIcon = typeInfo.icon;

          return (
            <button
              key={`${project.type}-${project.id}`}
              onClick={() => navigate(project.route)}
              className="w-full flex items-center gap-3 p-3 rounded-xl border border-border bg-card/60 hover:bg-secondary/40 hover:border-primary/20 transition-all group text-left"
            >
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                <TypeIcon className="w-4 h-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground truncate">{project.title}</span>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 shrink-0">
                    {typeInfo.label}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <StatusIcon className={`w-3 h-3 ${statusInfo.className}`} />
                  <span className={`text-xs ${statusInfo.className}`}>{statusInfo.label}</span>
                  {project.meta && (
                    <>
                      <span className="text-xs text-muted-foreground/40">·</span>
                      <span className="text-xs text-muted-foreground">{project.meta}</span>
                    </>
                  )}
                  <span className="text-xs text-muted-foreground/40">·</span>
                  <span className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(project.updatedAt), { addSuffix: true })}
                  </span>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-muted-foreground/40 group-hover:text-primary transition-colors shrink-0" />
            </button>
          );
        })}
      </div>

      {projects.length > 8 && (
        <div className="mt-3 text-center">
          <Button variant="ghost" size="sm" className="text-xs text-muted-foreground hover:text-foreground gap-1" onClick={() => navigate("/agent")}>
            View all {projects.length} projects <ArrowRight className="w-3 h-3" />
          </Button>
        </div>
      )}
    </motion.section>
  );
}
