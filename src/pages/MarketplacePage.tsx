import { useState, useEffect } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useAgentRun } from "@/hooks/useAgentRun";
import { useSubscriptionGating } from "@/hooks/useSubscriptionGating";
import { usePersona } from "@/hooks/usePersona";
import { toast } from "sonner";
import { Link, useNavigate } from "react-router-dom";
import { Search, Download, Star, Shield, Plus, Package, Lock, Loader2, Zap, BookOpen, ArrowRight } from "lucide-react";
import PublishAgentWizard from "@/components/marketplace/PublishAgentWizard";
import { TrendingQueries } from "@/components/marketplace/TrendingQueries";
import { TASK_LIBRARY as CONSUMER_TASK_LIBRARY, type UnifiedTask } from "@/lib/task-library";
import { resolveIcon } from "@/lib/task-icons";

interface MarketplaceAgent {
  id: string;
  creator_id: string;
  title: string;
  description: string;
  short_description: string | null;
  category: string;
  template_json: Record<string, unknown>;
  icon_url: string | null;
  install_count: number;
  rating_sum: number;
  rating_count: number;
  is_verified: boolean;
  price_cents: number;
  version: string;
  tags: string[];
  created_at: string;
}

const CATEGORIES = ["All", "Sales", "Email", "Productivity", "Finance", "Social", "Research", "Maintenance"];

const PERSONA_CATEGORIES: Record<string, string[]> = {
  personal: ["All", "Productivity", "Social", "Finance", "Research"],
  professional: ["All", "Sales", "Email", "Productivity", "Finance", "Research", "Maintenance"],
  openclaw: ["All", "Sales", "Email", "Productivity", "Finance", "Social", "Research", "Maintenance"],
};

export default function MarketplacePage() {
  const { user } = useAuth();
  usePageTitle("Agent Tasks");
  const { startRun, activeRun, isLoading: agentLoading } = useAgentRun();
  const { canPublishToMarketplace, isFreeTier, canCreateCustomAgents } = useSubscriptionGating();
  const { persona } = usePersona();
  const [agents, setAgents] = useState<MarketplaceAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [showPublish, setShowPublish] = useState(false);
  const [installedIds, setInstalledIds] = useState<Set<string>>(new Set());
  
  const visibleCategories = PERSONA_CATEGORIES[persona] || CATEGORIES;

  // Publish form state removed — now handled by PublishAgentWizard

  useEffect(() => {
    fetchAgents();
    if (user) fetchInstalled();
  }, [user]);

  const fetchAgents = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("marketplace_agents")
      .select("*")
      .eq("is_published", true)
      .order("install_count", { ascending: false });
    setAgents((data || []) as MarketplaceAgent[]);
    setLoading(false);
  };

  const fetchInstalled = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("marketplace_installs")
      .select("agent_id")
      .eq("user_id", user.id);
    setInstalledIds(new Set((data || []).map((d: any) => d.agent_id)));
  };

  const handleInstall = async (agent: MarketplaceAgent) => {
    if (!user) return;
    // Free tier: only free agents
    if (isFreeTier && agent.price_cents > 0) {
      toast.error("Upgrade to install paid agents");
      return;
    }
    const { error } = await supabase
      .from("marketplace_installs")
      .insert({ user_id: user.id, agent_id: agent.id });
    if (error) {
      if (error.code === "23505") toast.info("Already installed!");
      else toast.error("Install failed");
      return;
    }
    setInstalledIds(prev => new Set(prev).add(agent.id));
    await supabase
      .from("marketplace_agents")
      .update({ install_count: agent.install_count + 1 })
      .eq("id", agent.id)
      .eq("creator_id", agent.creator_id);
    toast.success(`Installed "${agent.title}"`);
  };

  const handleRunInstalled = async (agent: MarketplaceAgent) => {
    if (activeRun) {
      toast.error("Agent already running");
      return;
    }
    await startRun(agent.title, agent.template_json as any);
  };

  const handlePublish = () => {
    setShowPublish(true);
  };

  const filtered = agents.filter(a => {
    const matchesSearch = a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.description.toLowerCase().includes(search.toLowerCase());
    const matchesCat = category === "All" || a.category === category;
    return matchesSearch && matchesCat;
  });

  const avgRating = (a: MarketplaceAgent) =>
    a.rating_count > 0 ? (a.rating_sum / a.rating_count).toFixed(1) : "—";

  return (
    <div className="container mx-auto p-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Zap className="h-6 w-6 text-primary" /> Agent Tasks
          </h1>
          <p className="text-muted-foreground">
            {persona === "personal" 
              ? "Pre-configured tasks that just work. One click, Glass handles the rest."
              : "Discover, install, and run autonomous agent tasks."}
          </p>
        </div>
        {canPublishToMarketplace ? (
          <Button onClick={() => setShowPublish(true)}>
            <Plus className="h-4 w-4 mr-1" /> Publish Agent
          </Button>
        ) : (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Lock className="h-4 w-4" />
            <span>Publishing requires <Link to="/auth" className="text-primary underline">Pro+</Link></span>
          </div>
        )}
      </div>

      {/* Search + filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search agents..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {visibleCategories.map(cat => (
            <Button key={cat} variant={category === cat ? "default" : "outline"} size="sm" onClick={() => setCategory(cat)}>
              {cat}
            </Button>
          ))}
        </div>
      </div>

      <Tabs defaultValue="catalog">
        <TabsList>
          <TabsTrigger value="catalog"><BookOpen className="h-3.5 w-3.5 mr-1" />Browse Ideas</TabsTrigger>
          <TabsTrigger value="discover">Community Agents</TabsTrigger>
          <TabsTrigger value="installed">My Agents</TabsTrigger>
        </TabsList>

        <TabsContent value="catalog" className="space-y-8 mt-4">
          {/* Trending Questions — the Sears catalog insight */}
          <TrendingQueries />
          
          {/* Visual task catalog from consumer library */}
          <CatalogBrowser searchQuery={search} />
        </TabsContent>

        <TabsContent value="discover">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              {agents.length === 0
                ? "No agents published yet. Be the first to publish one!"
                : "No agents match your search."}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
              {filtered.map(agent => (
                <Card key={agent.id} className="flex flex-col">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-base">{agent.title}</CardTitle>
                      <div className="flex items-center gap-1">
                        {agent.is_verified && (
                          <Badge variant="secondary" className="text-xs">
                            <Shield className="h-3 w-3 mr-1" /> Verified
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Badge variant="outline" className="text-xs w-fit">{agent.category}</Badge>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col justify-between gap-3">
                    <p className="text-sm text-muted-foreground line-clamp-3">{agent.description}</p>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Download className="h-3 w-3" />{agent.install_count}</span>
                      <span className="flex items-center gap-1"><Star className="h-3 w-3" />{avgRating(agent)}</span>
                      <span>{agent.price_cents === 0 ? "Free" : `$${(agent.price_cents / 100).toFixed(2)}`}</span>
                    </div>
                    <div className="flex gap-2">
                      {installedIds.has(agent.id) ? (
                        <Button size="sm" className="flex-1" onClick={() => handleRunInstalled(agent)} disabled={agentLoading || !!activeRun}>
                          Run
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" className="flex-1" onClick={() => handleInstall(agent)}>
                          <Download className="h-3 w-3 mr-1" /> Install
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="installed">
          {agents.filter(a => installedIds.has(a.id)).length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              No agents installed yet. Browse the marketplace to get started.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
              {agents.filter(a => installedIds.has(a.id)).map(agent => (
                <Card key={agent.id}>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">{agent.title}</CardTitle>
                    <Badge variant="outline" className="text-xs w-fit">{agent.category}</Badge>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-3">{agent.description}</p>
                    <Button size="sm" onClick={() => handleRunInstalled(agent)} disabled={agentLoading || !!activeRun}>
                      Run Agent
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Publish wizard */}
      <PublishAgentWizard open={showPublish} onOpenChange={setShowPublish} onPublished={fetchAgents} />
    </div>
  );
}

/** Visual "Sears catalog" browser for the consumer task library */
function CatalogBrowser({ searchQuery }: { searchQuery: string }) {
  const navigate = useNavigate();
  const allTasks = searchQuery
    ? CONSUMER_TASK_LIBRARY.filter(t =>
        t.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (t.description || "").toLowerCase().includes(searchQuery.toLowerCase())
      )
    : CONSUMER_TASK_LIBRARY;
  const categories = [...new Set(allTasks.map((t) => t.category))];
  const [expandedCat, setExpandedCat] = useState<string | null>(null);

  const handleTaskClick = (task: UnifiedTask) => {
    navigate(`/chat?q=${encodeURIComponent(task.prompt)}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <BookOpen className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-bold">What Can Glass AI Do?</h2>
      </div>
      <p className="text-sm text-muted-foreground">
        {searchQuery
          ? `${allTasks.length} tasks matching "${searchQuery}"`
          : `Browse ${CONSUMER_TASK_LIBRARY.length}+ tasks like a catalog. Tap any to start — the chat does the same thing, this just shows you what's possible.`}
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
        {categories.map((cat) => {
          const tasks = allTasks.filter((t) => t.category === cat);
          const isExpanded = expandedCat === cat;
          const FirstIcon = tasks[0] ? resolveIcon(tasks[0].icon) : null;
          return (
            <button
              key={cat}
              onClick={() => setExpandedCat(isExpanded ? null : cat)}
              className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all text-center ${
                isExpanded
                  ? "bg-primary/10 border-primary/30 ring-1 ring-primary/20"
                  : "bg-card/50 border-border/50 hover:bg-primary/5 hover:border-primary/20"
              }`}
            >
              {FirstIcon && <FirstIcon className="h-6 w-6 text-primary" />}
              <span className="text-sm font-semibold">{cat}</span>
              <Badge variant="secondary" className="text-[10px]">{tasks.length} tasks</Badge>
            </button>
          );
        })}
      </div>

      {/* Expanded category tasks */}
      {expandedCat && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 animate-in slide-in-from-top-2 fade-in duration-200">
          {CONSUMER_TASK_LIBRARY.filter((t) => t.category === expandedCat).map((task) => {
            const Icon = resolveIcon(task.icon);
            return (
              <button
                key={task.id}
                onClick={() => handleTaskClick(task)}
                className="group flex items-start gap-3 p-3 rounded-xl border border-border/50 bg-card/50 hover:bg-primary/5 hover:border-primary/30 transition-all text-left"
              >
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">{task.label}</p>
                  {task.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{task.description}</p>
                  )}
                  {task.powerUps && task.powerUps.length > 0 && (
                    <div className="flex gap-1 mt-1">
                      {task.powerUps.map((p) => (
                        <Badge key={p} variant="outline" className="text-[9px] px-1 py-0">{p}</Badge>
                      ))}
                    </div>
                  )}
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0 mt-2 transition-colors" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
