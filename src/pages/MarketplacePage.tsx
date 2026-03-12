import { useState, useEffect } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useAgentRun } from "@/hooks/useAgentRun";
import { useSubscriptionGating } from "@/hooks/useSubscriptionGating";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import {
  Search, Download, Star, Shield, Plus, Upload, Package,
  Lock, Loader2, Sparkles,
} from "lucide-react";
import PublishAgentWizard from "@/components/marketplace/PublishAgentWizard";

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

export default function MarketplacePage() {
  const { user } = useAuth();
  usePageTitle("Marketplace");
  const { startRun, activeRun, isLoading: agentLoading } = useAgentRun();
  const { canPublishToMarketplace, isFreeTier, canCreateCustomAgents } = useSubscriptionGating();
  const [agents, setAgents] = useState<MarketplaceAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [showPublish, setShowPublish] = useState(false);
  const [installedIds, setInstalledIds] = useState<Set<string>>(new Set());

  // Publish form state
  const [pubTitle, setPubTitle] = useState("");
  const [pubDesc, setPubDesc] = useState("");
  const [pubCategory, setPubCategory] = useState("Productivity");
  const [pubSteps, setPubSteps] = useState("");
  const [publishing, setPublishing] = useState(false);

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

  const handlePublish = async () => {
    if (!user || !pubTitle || !pubDesc) return;
    if (!canPublishToMarketplace) {
      toast.error("Publishing requires a Pro plan or higher");
      return;
    }
    setPublishing(true);
    try {
      let steps: any[] = [];
      try { steps = JSON.parse(pubSteps); } catch { steps = []; }

      const { error } = await supabase
        .from("marketplace_agents")
        .insert({
          creator_id: user.id,
          title: pubTitle,
          description: pubDesc,
          short_description: pubDesc.slice(0, 100),
          category: pubCategory,
          template_json: { steps },
          is_published: true,
          price_cents: 0,
        });
      if (error) throw error;
      toast.success("Agent published to marketplace!");
      setShowPublish(false);
      setPubTitle(""); setPubDesc(""); setPubSteps("");
      fetchAgents();
    } catch (e: any) {
      toast.error(e.message || "Publish failed");
    } finally {
      setPublishing(false);
    }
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
            <Package className="h-6 w-6" /> Agent Marketplace
          </h1>
          <p className="text-muted-foreground">Discover, install, and share autonomous agents.</p>
        </div>
        {canPublishToMarketplace ? (
          <Button onClick={() => setShowPublish(true)}>
            <Plus className="h-4 w-4 mr-1" /> Publish Agent
          </Button>
        ) : (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Lock className="h-4 w-4" />
            <span>Publishing requires <Link to="/billing" className="text-primary underline">Pro+</Link></span>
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
          {CATEGORIES.map(cat => (
            <Button key={cat} variant={category === cat ? "default" : "outline"} size="sm" onClick={() => setCategory(cat)}>
              {cat}
            </Button>
          ))}
        </div>
      </div>

      <Tabs defaultValue="discover">
        <TabsList>
          <TabsTrigger value="discover">Discover</TabsTrigger>
          <TabsTrigger value="installed">My Agents</TabsTrigger>
        </TabsList>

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

      {/* Publish dialog */}
      <Dialog open={showPublish} onOpenChange={setShowPublish}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" /> Publish an Agent
            </DialogTitle>
            <DialogDescription>Share your custom agent with the Glass AI community.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium">Title</label>
              <Input value={pubTitle} onChange={e => setPubTitle(e.target.value)} placeholder="My LinkedIn Outreach Bot" />
            </div>
            <div>
              <label className="text-sm font-medium">Description</label>
              <Textarea value={pubDesc} onChange={e => setPubDesc(e.target.value)} placeholder="What does this agent do?" rows={3} />
            </div>
            <div>
              <label className="text-sm font-medium">Category</label>
              <Select value={pubCategory} onValueChange={setPubCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.filter(c => c !== "All").map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Steps (JSON array)</label>
              <Textarea
                value={pubSteps}
                onChange={e => setPubSteps(e.target.value)}
                placeholder='[{"action_type":"web_navigate","description":"Open site","consent_required":true,"params":{}}]'
                rows={4}
                className="font-mono text-xs"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPublish(false)}>Cancel</Button>
            <Button onClick={handlePublish} disabled={publishing || !pubTitle || !pubDesc}>
              {publishing ? "Publishing..." : "Publish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
