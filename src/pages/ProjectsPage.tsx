import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  FolderKanban, Search, Plus, ChevronRight, Globe, FileText,
  Megaphone, Bot, BarChart3, Clock, ExternalLink, Eye
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";

type ProjectType = "all" | "campaigns" | "reports" | "agent-runs" | "creations" | "micro-sites";

interface ProjectItem {
  id: string;
  name: string;
  type: ProjectType;
  status: string;
  created_at: string;
  updated_at: string;
  artifactCount: number;
  previewUrl?: string;
  details?: any;
  markdown?: string;
}

const TYPE_META: Record<string, { icon: React.ElementType; color: string; label: string }> = {
  campaigns: { icon: Megaphone, color: "text-blue-400", label: "Campaign" },
  reports: { icon: FileText, color: "text-emerald-400", label: "Report" },
  "agent-runs": { icon: Bot, color: "text-purple-400", label: "Agent Run" },
  creations: { icon: Globe, color: "text-amber-400", label: "Creation" },
  "micro-sites": { icon: Globe, color: "text-pink-400", label: "Micro-Site" },
};

export default function ProjectsPage() {
  usePageTitle("Projects");
  const { user } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<ProjectType>("all");
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  // Fetch all project sources in parallel
  const { data: campaigns = [] } = useQuery({
    queryKey: ["projects-campaigns", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("email_campaigns")
        .select("id, name, status, created_at, updated_at, total_leads, campaign_type")
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  const { data: creatorReports = [] } = useQuery({
    queryKey: ["projects-creator-reports", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("creator_reports")
        .select("id, influencer_name, status, created_at, updated_at, platform, tier, report_markdown, shared_page_slug, batch_id")
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  const { data: agentRuns = [] } = useQuery({
    queryKey: ["projects-agent-runs", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("agent_runs")
        .select("id, goal, status, created_at, updated_at, total_steps, current_step")
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false })
        .limit(50);
      return data || [];
    },
    enabled: !!user,
  });

  const { data: creations = [] } = useQuery({
    queryKey: ["projects-creations", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("user_creations" as any)
        .select("id, title, status, created_at, updated_at, creation_type, share_url, shared_page_id, view_count")
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false });
      return (data || []) as any[];
    },
    enabled: !!user,
  });

  const { data: sharedPages = [] } = useQuery({
    queryKey: ["projects-shared-pages", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("shared_pages" as any)
        .select("id, slug, title, is_public, created_at, updated_at, view_count")
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false });
      return (data || []) as any[];
    },
    enabled: !!user,
  });

  // Normalize into ProjectItem[]
  const allProjects: ProjectItem[] = useMemo(() => {
    const items: ProjectItem[] = [];

    campaigns.forEach(c => items.push({
      id: c.id, name: c.name, type: "campaigns", status: c.status,
      created_at: c.created_at, updated_at: c.updated_at,
      artifactCount: c.total_leads || 0, details: c,
    }));

    creatorReports.forEach(r => items.push({
      id: r.id, name: `${r.influencer_name} Report`, type: "reports",
      status: r.status, created_at: r.created_at, updated_at: r.updated_at,
      artifactCount: r.report_markdown ? 1 : 0,
      previewUrl: r.shared_page_slug ? `/s/${r.shared_page_slug}` : undefined,
      details: r, markdown: r.report_markdown || undefined,
    }));

    agentRuns.forEach(a => items.push({
      id: a.id, name: a.goal, type: "agent-runs",
      status: a.status, created_at: a.created_at, updated_at: a.updated_at,
      artifactCount: a.total_steps || 0, details: a,
    }));

    creations.forEach((c: any) => items.push({
      id: c.id, name: c.title, type: "creations", status: c.status,
      created_at: c.created_at, updated_at: c.updated_at,
      artifactCount: c.view_count || 0,
      previewUrl: c.share_url || (c.shared_page_id ? `/s/${c.shared_page_id}` : undefined),
      details: c,
    }));

    sharedPages.forEach(p => items.push({
      id: p.id, name: p.title || p.slug, type: "micro-sites",
      status: p.is_public ? "published" : "draft",
      created_at: p.created_at, updated_at: p.updated_at,
      artifactCount: p.view_count || 0,
      previewUrl: `/s/${p.slug}`, details: p,
    }));

    items.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
    return items;
  }, [campaigns, creatorReports, agentRuns, creations, sharedPages]);

  const filtered = allProjects.filter(p => {
    if (typeFilter !== "all" && p.type !== typeFilter) return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: allProjects.length };
    allProjects.forEach(p => { c[p.type] = (c[p.type] || 0) + 1; });
    return c;
  }, [allProjects]);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  const statusColor = (s: string) => {
    if (["completed", "published", "active"].includes(s)) return "default";
    if (["running", "in_progress", "warming"].includes(s)) return "secondary";
    return "outline";
  };

  return (
    <div className="space-y-6 animate-slide-up max-w-5xl mx-auto">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <FolderKanban className="h-5 w-5 text-primary" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Projects</h1>
          </div>
          <p className="text-muted-foreground text-sm mt-1">
            Every campaign, report, agent run, creation, and micro-site — all in one place.
          </p>
        </div>
        <Button onClick={() => navigate("/task-workspace")} className="gap-2">
          <Plus className="h-4 w-4" /> New Project
        </Button>
      </motion.div>

      {/* Filters */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search projects..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-10 rounded-xl" />
        </div>
        <Tabs value={typeFilter} onValueChange={v => setTypeFilter(v as ProjectType)}>
          <TabsList className="h-10 flex-wrap">
            <TabsTrigger value="all" className="text-xs">All ({counts.all || 0})</TabsTrigger>
            <TabsTrigger value="reports" className="text-xs">Reports ({counts.reports || 0})</TabsTrigger>
            <TabsTrigger value="campaigns" className="text-xs">Campaigns ({counts.campaigns || 0})</TabsTrigger>
            <TabsTrigger value="creations" className="text-xs">Creations ({counts.creations || 0})</TabsTrigger>
            <TabsTrigger value="micro-sites" className="text-xs">Sites ({counts["micro-sites"] || 0})</TabsTrigger>
          </TabsList>
        </Tabs>
      </motion.div>

      {/* Stats row */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {(["campaigns", "reports", "agent-runs", "creations", "micro-sites"] as const).map(type => {
          const meta = TYPE_META[type];
          const Icon = meta.icon;
          return (
            <Card key={type} className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => setTypeFilter(type)}>
              <CardContent className="p-3 flex items-center gap-3">
                <Icon className={`h-5 w-5 ${meta.color}`} />
                <div>
                  <p className="text-lg font-bold text-foreground">{counts[type] || 0}</p>
                  <p className="text-[10px] text-muted-foreground">{meta.label}s</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </motion.div>

      {/* Project List */}
      {filtered.length > 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="space-y-2">
          {filtered.map((project, i) => {
            const meta = TYPE_META[project.type] || TYPE_META.creations;
            const Icon = meta.icon;
            return (
              <motion.div key={`${project.type}-${project.id}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.03 }}>
                <Card
                  className="group hover:border-primary/30 transition-all cursor-pointer"
                  onClick={() => setSelectedProject(project)}
                >
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className={`h-10 w-10 rounded-xl bg-card flex items-center justify-center border border-border/50 shrink-0`}>
                      <Icon className={`h-5 w-5 ${meta.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <h3 className="font-semibold text-sm text-foreground truncate">{project.name}</h3>
                        <Badge variant={statusColor(project.status)} className="text-[10px] shrink-0">{project.status}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground flex items-center gap-3">
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{formatDate(project.updated_at)}</span>
                        <span>{meta.label}</span>
                        {project.artifactCount > 0 && <span>{project.artifactCount} {project.type === "reports" ? "doc" : project.type === "campaigns" ? "leads" : "items"}</span>}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {project.previewUrl && (
                        <Button
                          variant="ghost" size="sm" className="h-8 w-8 p-0"
                          onClick={e => { e.stopPropagation(); window.open(project.previewUrl, "_blank"); }}
                        >
                          <ExternalLink className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      )}
                      <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-center py-16">
          <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <FolderKanban className="h-8 w-8 text-primary/50" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {search ? "No projects match your search" : "No projects yet"}
          </h3>
          <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
            {search ? "Try a different search term or filter." : "Start a task, run a campaign, or create something — it'll appear here."}
          </p>
          {!search && (
            <Button onClick={() => navigate("/task-workspace")} className="gap-2">
              <Plus className="h-4 w-4" /> Start Your First Project
            </Button>
          )}
        </motion.div>
      )}

      {/* Project Detail Dialog */}
      <Dialog open={!!selectedProject} onOpenChange={open => !open && setSelectedProject(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          {selectedProject && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-3">
                  {(() => { const M = TYPE_META[selectedProject.type] || TYPE_META.creations; return <M.icon className={`h-5 w-5 ${M.color}`} />; })()}
                  <DialogTitle className="text-lg">{selectedProject.name}</DialogTitle>
                  <Badge variant={statusColor(selectedProject.status)} className="text-[10px]">{selectedProject.status}</Badge>
                </div>
              </DialogHeader>
              <ScrollArea className="flex-1 pr-4">
                <div className="space-y-4 py-2">
                  {/* Metadata */}
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-muted-foreground">Created:</span> <span className="text-foreground">{formatDate(selectedProject.created_at)}</span></div>
                    <div><span className="text-muted-foreground">Updated:</span> <span className="text-foreground">{formatDate(selectedProject.updated_at)}</span></div>
                    <div><span className="text-muted-foreground">Type:</span> <span className="text-foreground">{TYPE_META[selectedProject.type]?.label}</span></div>
                    {selectedProject.previewUrl && (
                      <div>
                        <a href={selectedProject.previewUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                          <ExternalLink className="h-3 w-3" /> View Live
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Report markdown content */}
                  {selectedProject.markdown && (
                    <div className="prose prose-invert prose-sm max-w-none border border-border/50 rounded-xl p-4 bg-card">
                      <ReactMarkdown>{selectedProject.markdown}</ReactMarkdown>
                    </div>
                  )}

                  {/* Raw details fallback */}
                  {!selectedProject.markdown && selectedProject.details && (
                    <div className="text-xs text-muted-foreground bg-muted/30 rounded-xl p-4 font-mono whitespace-pre-wrap max-h-60 overflow-auto">
                      {JSON.stringify(selectedProject.details, null, 2)}
                    </div>
                  )}
                </div>
              </ScrollArea>
              <div className="flex gap-2 pt-3 border-t border-border">
                {selectedProject.previewUrl && (
                  <Button variant="outline" size="sm" className="gap-2" onClick={() => window.open(selectedProject.previewUrl, "_blank")}>
                    <Eye className="h-3.5 w-3.5" /> Open
                  </Button>
                )}
                {selectedProject.type === "reports" && (
                  <Button size="sm" className="gap-2" onClick={() => { navigator.clipboard.writeText(selectedProject.markdown || ""); }}>
                    Copy Report
                  </Button>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
