import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  FolderKanban, Search, Plus, ChevronRight, Globe, FileText,
  Megaphone, Bot, BarChart3, Clock, ExternalLink, Eye, ArrowLeft,
  CheckCircle2, XCircle, Loader2, Share2, Mail, Users, Activity, Heart
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import CreateProjectDialog from "@/components/projects/CreateProjectDialog";

type ProjectType = "all" | "campaigns" | "reports" | "agent-runs" | "creations" | "micro-sites" | "lifecycle";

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
  lifecycle: { icon: Heart, color: "text-rose-400", label: "Project" },
};

const statusIcon = (s: string) => {
  if (["completed", "published", "active"].includes(s)) return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />;
  if (["running", "in_progress", "warming"].includes(s)) return <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin" />;
  if (["failed", "error"].includes(s)) return <XCircle className="w-3.5 h-3.5 text-destructive" />;
  return <Clock className="w-3.5 h-3.5 text-muted-foreground" />;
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
        .select("id, name, status, created_at, updated_at, total_leads, campaign_type, emails_sent, emails_opened, emails_replied, leads_booked, leads_cooled, autonomy_mode")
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
        .select("id, influencer_name, status, created_at, updated_at, platform, tier, report_markdown, shared_page_slug, batch_id, category, subscribers")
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
        .select("id, goal, status, created_at, updated_at, total_steps, current_step, execution_mode, error_message")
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

  const { data: lifecycleProjects = [] } = useQuery({
    queryKey: ["projects-lifecycle", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("projects" as any)
        .select("id, title, description, project_type, status, participant_count, response_count, created_at, updated_at, share_slug")
        .order("updated_at", { ascending: false });
      return (data || []) as any[];
    },
    enabled: !!user,
  });

  // Fetch tribute slugs to show as virtual lifecycle projects
  const { data: tributeSlugs = [] } = useQuery({
    queryKey: ["tribute-slugs", user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("tribute_participants" as any)
        .select("tribute_slug")
        .order("created_at", { ascending: false });
      if (!data) return [];
      // Get unique slugs with counts
      const slugMap = new Map<string, number>();
      (data as any[]).forEach((r: any) => {
        slugMap.set(r.tribute_slug, (slugMap.get(r.tribute_slug) || 0) + 1);
      });
      return Array.from(slugMap.entries()).map(([slug, count]) => ({ slug, count }));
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

    lifecycleProjects.forEach((lp: any) => items.push({
      id: lp.id, name: lp.title, type: "lifecycle" as ProjectType,
      status: lp.status, created_at: lp.created_at, updated_at: lp.updated_at,
      artifactCount: lp.participant_count || 0,
      details: lp,
    }));

    // Add tribute slugs as virtual lifecycle projects (if not already in lifecycle projects)
    const existingTitles = new Set(items.map(i => i.name.toLowerCase()));
    tributeSlugs.forEach(({ slug, count }) => {
      const displayName = slug === "team-nancy" ? "Team Nancy Tribute" : `Tribute: ${slug}`;
      if (!existingTitles.has(displayName.toLowerCase())) {
        items.push({
          id: `tribute-${slug}`, name: displayName, type: "lifecycle" as ProjectType,
          status: "active", created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
          artifactCount: count,
          details: { tribute_slug: slug, project_type: "tribute" },
        });
      }
    });

    items.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
    return items;
  }, [campaigns, creatorReports, agentRuns, creations, sharedPages, lifecycleProjects, tributeSlugs]);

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
    if (["completed", "published", "active"].includes(s)) return "default" as const;
    if (["running", "in_progress", "warming"].includes(s)) return "secondary" as const;
    return "outline" as const;
  };

  // ═══ PROJECT DETAIL VIEW (Command Center) ═══
  if (selectedProject) {
    const meta = TYPE_META[selectedProject.type] || TYPE_META.creations;
    const Icon = meta.icon;
    const d = selectedProject.details || {};

    return (
      <div className="space-y-6 animate-slide-up max-w-5xl mx-auto">
        {/* Back + Header */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => setSelectedProject(null)} className="gap-1.5">
            <ArrowLeft className="w-4 h-4" /> Projects
          </Button>
          <Separator orientation="vertical" className="h-5" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Icon className={`w-5 h-5 ${meta.color}`} />
              <h1 className="text-xl font-bold text-foreground truncate">{selectedProject.name}</h1>
              <Badge variant={statusColor(selectedProject.status)} className="text-[10px] shrink-0 gap-1">
                {statusIcon(selectedProject.status)} {selectedProject.status}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">{meta.label} • Created {formatDate(selectedProject.created_at)}</p>
          </div>
          <div className="flex gap-2 shrink-0">
            {selectedProject.previewUrl && (
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => window.open(selectedProject.previewUrl, "_blank")}>
                <ExternalLink className="w-3.5 h-3.5" /> Open Live
              </Button>
            )}
            {selectedProject.markdown && (
              <Button size="sm" className="gap-1.5" onClick={() => {
                navigator.clipboard.writeText(selectedProject.markdown || "");
                toast.success("Copied to clipboard");
              }}>
                <Share2 className="w-3.5 h-3.5" /> Copy
              </Button>
            )}
          </div>
        </motion.div>

        {/* Stats Cards — campaign-specific metrics */}
        {selectedProject.type === "campaigns" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Emails Sent", value: d.emails_sent ?? 0, icon: Mail },
              { label: "Opened", value: d.emails_opened ?? 0, icon: Eye },
              { label: "Replied", value: d.emails_replied ?? 0, icon: Activity },
              { label: "Meetings Booked", value: d.leads_booked ?? 0, icon: Users },
            ].map((stat) => (
              <Card key={stat.label}>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                    <stat.icon className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                    <p className="text-[10px] text-muted-foreground">{stat.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </motion.div>
        )}

        {/* Stats Cards — agent run metrics */}
        {selectedProject.type === "agent-runs" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: "Steps Completed", value: `${d.current_step ?? 0} / ${d.total_steps ?? 0}`, icon: CheckCircle2 },
              { label: "Execution Mode", value: d.execution_mode || "standard", icon: Bot },
              { label: "Last Updated", value: formatDate(selectedProject.updated_at), icon: Clock },
            ].map((stat) => (
              <Card key={stat.label}>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                    <stat.icon className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-foreground">{stat.value}</p>
                    <p className="text-[10px] text-muted-foreground">{stat.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </motion.div>
        )}

        {/* Stats Cards — report metrics */}
        {selectedProject.type === "reports" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Platform", value: d.platform || "—", icon: Globe },
              { label: "Tier", value: d.tier || "—", icon: BarChart3 },
              { label: "Category", value: d.category || "—", icon: FileText },
              { label: "Subscribers", value: d.subscribers || "—", icon: Users },
            ].map((stat) => (
              <Card key={stat.label}>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                    <stat.icon className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">{stat.value}</p>
                    <p className="text-[10px] text-muted-foreground">{stat.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </motion.div>
        )}

        {/* Task Configuration / Details */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card>
            <CardContent className="p-5 space-y-4">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" /> Project Details
              </h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-muted-foreground">Created:</span> <span className="text-foreground ml-2">{formatDate(selectedProject.created_at)}</span></div>
                <div><span className="text-muted-foreground">Updated:</span> <span className="text-foreground ml-2">{formatDate(selectedProject.updated_at)}</span></div>
                <div><span className="text-muted-foreground">Type:</span> <span className="text-foreground ml-2">{meta.label}</span></div>
                <div><span className="text-muted-foreground">Status:</span> <span className="text-foreground ml-2 capitalize">{selectedProject.status}</span></div>
                {selectedProject.type === "campaigns" && (
                  <>
                    <div><span className="text-muted-foreground">Total Leads:</span> <span className="text-foreground ml-2">{d.total_leads ?? 0}</span></div>
                    <div><span className="text-muted-foreground">Autonomy:</span> <span className="text-foreground ml-2 capitalize">{d.autonomy_mode || "copilot"}</span></div>
                  </>
                )}
                {d.error_message && (
                  <div className="col-span-2"><span className="text-destructive">Error:</span> <span className="text-foreground ml-2">{d.error_message}</span></div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Deliverable / Content */}
        {selectedProject.markdown && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Card className="border-primary/20">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <FileText className="w-4 h-4 text-primary" /> Deliverable
                  </h3>
                  <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => {
                    navigator.clipboard.writeText(selectedProject.markdown || "");
                    toast.success("Report copied");
                  }}>
                    <Share2 className="w-3 h-3" /> Copy
                  </Button>
                </div>
                <ScrollArea className="max-h-[500px]">
                  <div className="prose prose-sm dark:prose-invert max-w-none rounded-xl border border-border bg-background/50 p-5">
                    <ReactMarkdown>{selectedProject.markdown}</ReactMarkdown>
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Raw details for non-report types without markdown */}
        {!selectedProject.markdown && selectedProject.details && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Card>
              <CardContent className="p-5">
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" /> Raw Data
                </h3>
                <pre className="text-xs text-muted-foreground bg-muted/30 rounded-xl p-4 font-mono whitespace-pre-wrap max-h-60 overflow-auto">
                  {JSON.stringify(selectedProject.details, null, 2)}
                </pre>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Actions */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="flex gap-3">
          {selectedProject.type === "creations" && (
            <Button variant="outline" className="gap-2" onClick={() => navigate(`/task-workspace?creation=${selectedProject.id}`)}>
              <Bot className="w-4 h-4" /> Edit / Continue
            </Button>
          )}
          {selectedProject.previewUrl && (
            <Button variant="outline" className="gap-2" onClick={() => window.open(selectedProject.previewUrl, "_blank")}>
              <Eye className="w-4 h-4" /> View Published
            </Button>
          )}
        </motion.div>
      </div>
    );
  }

  // ═══ PROJECT LIST VIEW ═══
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
            Your command center — campaigns, reports, agent runs, creations, and micro-sites.
          </p>
        </div>
        <CreateProjectDialog />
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
            <TabsTrigger value="lifecycle" className="text-xs">My Projects ({counts.lifecycle || 0})</TabsTrigger>
            <TabsTrigger value="reports" className="text-xs">Reports ({counts.reports || 0})</TabsTrigger>
            <TabsTrigger value="campaigns" className="text-xs">Campaigns ({counts.campaigns || 0})</TabsTrigger>
            <TabsTrigger value="creations" className="text-xs">Creations ({counts.creations || 0})</TabsTrigger>
            <TabsTrigger value="micro-sites" className="text-xs">Sites ({counts["micro-sites"] || 0})</TabsTrigger>
          </TabsList>
        </Tabs>
      </motion.div>

      {/* Stats row */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="grid grid-cols-2 sm:grid-cols-6 gap-3">
        {(["lifecycle", "campaigns", "reports", "agent-runs", "creations", "micro-sites"] as const).map(type => {
          const m = TYPE_META[type];
          const TypeIcon = m.icon;
          return (
            <Card key={type} className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => setTypeFilter(type)}>
              <CardContent className="p-3 flex items-center gap-3">
                <TypeIcon className={`h-5 w-5 ${m.color}`} />
                <div>
                  <p className="text-lg font-bold text-foreground">{counts[type] || 0}</p>
                  <p className="text-[10px] text-muted-foreground">{m.label}s</p>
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
            const m = TYPE_META[project.type] || TYPE_META.creations;
            const PIcon = m.icon;
            return (
              <motion.div key={`${project.type}-${project.id}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.03 }}>
                <Card
                  className="group hover:border-primary/30 transition-all cursor-pointer"
                  onClick={() => {
                    if (project.type === "lifecycle" && project.details?.tribute_slug) {
                      navigate(`/projects/tribute/${project.details.tribute_slug}`);
                    } else if (project.type === "lifecycle") {
                      navigate(`/projects/${project.id}`);
                    } else {
                      setSelectedProject(project);
                    }
                  }}
                >
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="h-10 w-10 rounded-xl bg-card flex items-center justify-center border border-border/50 shrink-0">
                      <PIcon className={`h-5 w-5 ${m.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <h3 className="font-semibold text-sm text-foreground truncate">{project.name}</h3>
                        <Badge variant={statusColor(project.status)} className="text-[10px] shrink-0 gap-1">
                          {statusIcon(project.status)} {project.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground flex items-center gap-3">
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{formatDate(project.updated_at)}</span>
                        <span>{m.label}</span>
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
    </div>
  );
}
