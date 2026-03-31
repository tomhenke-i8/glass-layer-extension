import { useState, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { Copy, Sparkles, FileText, Trash2, Loader2, ExternalLink, Plus, BookOpen, Target, Zap, FolderOpen, BarChart3, Brain, MessageCircle, Users, ListPlus, Send, TrendingUp, AtSign } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePageTitle } from "@/hooks/usePageTitle";
import SocialScheduleQueue from "@/components/social/SocialScheduleQueue";
import StrategyContextManager, { type StrategyContext } from "@/components/social/StrategyContextManager";
import PersonaQuickSwitch from "@/components/social/PersonaQuickSwitch";
import EngagementAnalytics from "@/components/social/EngagementAnalytics";
import ScribeToSocialBridge from "@/components/social/ScribeToSocialBridge";
import AutoContextDetector from "@/components/social/AutoContextDetector";
import MultiPlatformSelect from "@/components/social/MultiPlatformSelect";
import XListMerger from "@/components/social/XListMerger";
import XDashboard from "@/components/social/XDashboard";
import XMentionsQueue from "@/components/social/XMentionsQueue";

const PLATFORMS = [
  { id: "x", label: "X (Twitter)", icon: "𝕏" },
  { id: "linkedin", label: "LinkedIn", icon: "in" },
  { id: "youtube", label: "YouTube", icon: "▶" },
  { id: "facebook", label: "Facebook", icon: "f" },
  { id: "reddit", label: "Reddit", icon: "r/" },
  { id: "threads", label: "Threads", icon: "@" },
  { id: "bluesky", label: "Bluesky", icon: "🦋" },
  { id: "other", label: "Other", icon: "…" },
];

interface StrategicReply {
  tone: string;
  text: string;
  strategy_note: string;
}

interface StrategicResult {
  relevance_score: number;
  relevance_reason: string;
  replies: StrategicReply[];
}

export default function SocialCopilotPage() {
  usePageTitle("Social Copilot");
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Strategic reply state
  const [strategicPostText, setStrategicPostText] = useState("");
  const [strategicPostUrl, setStrategicPostUrl] = useState("");
  const [strategicUserIntent, setStrategicUserIntent] = useState("");
  const [strategicPlatforms, setStrategicPlatforms] = useState<string[]>(["x"]);
  const [strategicResults, setStrategicResults] = useState<Record<string, StrategicResult>>({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedContext, setSelectedContext] = useState<StrategyContext | null>(null);
  const [editedReplies, setEditedReplies] = useState<Record<string, string>>({});
  const [postingToX, setPostingToX] = useState<string | null>(null);

  // Knowledge base state
  const [kbTitle, setKbTitle] = useState("");
  const [kbContent, setKbContent] = useState("");
  const [kbType, setKbType] = useState("document");

  // Load strategy contexts for persona quick-switch & auto-context
  const { data: strategyContexts = [] } = useQuery({
    queryKey: ["strategy_contexts", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("strategy_contexts")
        .select("*")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data as StrategyContext[];
    },
    enabled: !!user,
  });

  const { data: knowledgeBase = [] } = useQuery({
    queryKey: ["social_knowledge_base", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("social_knowledge_base" as any)
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
    enabled: !!user,
  });

  // Load social interactions
  const { data: interactions = [] } = useQuery({
    queryKey: ["social_interactions", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("social_interactions" as any)
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as any[];
    },
    enabled: !!user,
  });

  // Compute interaction stats
  const interactionStats = useMemo(() => {
    const byPlatform: Record<string, number> = {};
    const byAuthor: Record<string, number> = {};
    for (const i of interactions) {
      byPlatform[i.platform] = (byPlatform[i.platform] || 0) + 1;
      if (i.post_author_handle) {
        byAuthor[i.post_author_handle] = (byAuthor[i.post_author_handle] || 0) + 1;
      }
    }
    const topAuthors = Object.entries(byAuthor)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10);
    return { byPlatform, topAuthors, total: interactions.length };
  }, [interactions]);

  const addKbEntry = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("social_knowledge_base" as any)
        .insert({ user_id: user.id, entry_type: kbType, title: kbTitle, content: kbContent } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["social_knowledge_base"] });
      setKbTitle("");
      setKbContent("");
      toast({ title: "Context added", description: "Your knowledge base has been updated." });
    },
  });

  const deleteKbEntry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("social_knowledge_base" as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["social_knowledge_base"] });
    },
  });

  const handleStrategicReply = async () => {
    if (!strategicPostText.trim() && !strategicPostUrl.trim()) {
      toast({ title: "Need content", description: "Paste a post URL or the post text to analyze.", variant: "destructive" });
      return;
    }
    setIsAnalyzing(true);
    setStrategicResults({});
    setEditedReplies({});
    try {
      const results: Record<string, StrategicResult> = {};
      for (const plat of strategicPlatforms) {
        const { data, error } = await supabase.functions.invoke("strategic-reply", {
          body: {
            post_text: strategicPostText || `(Post from URL: ${strategicPostUrl})`,
            post_url: strategicPostUrl || undefined,
            platform: plat,
            custom_context: selectedContext?.context_text || undefined,
            context_name: selectedContext?.name || undefined,
            user_intent: strategicUserIntent.trim() || undefined,
          },
        });
        if (error) throw error;
        if (data?.error) throw new Error(data.error);
        results[plat] = data as StrategicResult;
      }
      setStrategicResults(results);
    } catch (err: any) {
      toast({ title: "Analysis failed", description: err.message, variant: "destructive" });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Extract author handle from URL
  const extractAuthorFromUrl = (url: string): { handle?: string; name?: string } => {
    try {
      const u = new URL(url);
      if (u.hostname.includes("x.com") || u.hostname.includes("twitter.com")) {
        const parts = u.pathname.split("/").filter(Boolean);
        if (parts[0]) return { handle: `@${parts[0]}` };
      }
      if (u.hostname.includes("linkedin.com")) {
        const match = u.pathname.match(/\/in\/([^/]+)/);
        if (match) return { handle: match[1] };
      }
      if (u.hostname.includes("reddit.com")) {
        const match = u.pathname.match(/\/u(?:ser)?\/([^/]+)/);
        if (match) return { handle: `u/${match[1]}` };
      }
    } catch {}
    return {};
  };

  const handleCopyReply = async (text: string, platform: string, tone?: string, relevanceScore?: number) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied!", description: "Reply copied to clipboard." });

    // Save interaction
    if (user && strategicPostText.trim()) {
      const author = extractAuthorFromUrl(strategicPostUrl);
      try {
        await supabase.from("social_interactions" as any).insert({
          user_id: user.id,
          platform,
          post_url: strategicPostUrl || null,
          post_author_handle: author.handle || null,
          post_author_name: author.name || null,
          original_post_text: strategicPostText,
          response_text: text,
          response_tone: tone || null,
          response_type: "strategic_reply",
          relevance_score: relevanceScore || null,
          strategy_context_name: selectedContext?.name || null,
          user_intent: strategicUserIntent || null,
        } as any);
        queryClient.invalidateQueries({ queryKey: ["social_interactions"] });
      } catch (err) {
        console.error("Failed to save interaction:", err);
      }
    }
  };

  const handlePostToX = async (text: string, editKey: string, tone?: string, relevanceScore?: number) => {
    setPostingToX(editKey);
    try {
      const { data, error } = await supabase.functions.invoke("x-post", {
        body: { text, reply_to_id: undefined },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      toast({ title: "Posted to X! 🎉", description: `View at ${data.tweet_url}` });
      // Also save interaction
      if (user) {
        const author = extractAuthorFromUrl(strategicPostUrl);
        await supabase.from("social_interactions" as any).insert({
          user_id: user.id,
          platform: "x",
          post_url: strategicPostUrl || null,
          post_author_handle: author.handle || null,
          original_post_text: strategicPostText,
          response_text: text,
          response_tone: tone || null,
          response_type: "x_post",
          relevance_score: relevanceScore || null,
          strategy_context_name: selectedContext?.name || null,
          user_intent: strategicUserIntent || null,
        } as any);
        queryClient.invalidateQueries({ queryKey: ["social_interactions"] });
      }
    } catch (err: any) {
      toast({ title: "Failed to post", description: err.message, variant: "destructive" });
    } finally {
      setPostingToX(null);
    }
  };

  const handleScribeCapture = (text: string, url?: string) => {
    setStrategicPostText(text);
    if (url) {
      setStrategicPostUrl(url);
      if (url.includes("x.com") || url.includes("twitter.com")) setStrategicPlatforms(["x"]);
      else if (url.includes("linkedin.com")) setStrategicPlatforms(["linkedin"]);
      else if (url.includes("reddit.com")) setStrategicPlatforms(["reddit"]);
      else if (url.includes("youtube.com")) setStrategicPlatforms(["youtube"]);
    }
    toast({ title: "Capture loaded", description: "Post text loaded into composer." });
  };

  const getRelevanceColor = (score: number) => {
    if (score >= 8) return "text-green-500 bg-green-500/10 border-green-500/30";
    if (score >= 5) return "text-yellow-500 bg-yellow-500/10 border-yellow-500/30";
    return "text-muted-foreground bg-secondary/40 border-border/50";
  };

  const getToneLabel = (tone: string) => {
    const labels: Record<string, string> = {
      "insightful-contributor": "🎓 Insightful Contributor",
      "founder-with-receipts": "🚀 Founder with Receipts",
      "casual-engagement": "💬 Casual Engagement",
    };
    return labels[tone] || tone;
  };

  const resultPlatforms = Object.keys(strategicResults);

  return (
    <div className="max-w-5xl mx-auto space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
          <Sparkles className="h-6 w-6 text-primary" />
          Social Copilot
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Draft context-aware responses for any social post. Auto-maps posts to your strategy and tracks your engagement network.
        </p>
      </div>

      {knowledgeBase.length === 0 && strategyContexts.length === 0 && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-4 flex items-start gap-3">
            <BookOpen className="h-5 w-5 text-primary mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">Add context for better drafts</p>
              <p className="text-xs text-muted-foreground">
                Upload anything that gives your responses depth — book notes, product descriptions, your bio, a manifesto, tone guidelines.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="compose" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="compose" className="gap-1.5">
            <Target className="h-3.5 w-3.5" />
            Compose
          </TabsTrigger>
          <TabsTrigger value="x-dashboard" className="gap-1.5">
            <TrendingUp className="h-3.5 w-3.5" />
            X Dashboard
          </TabsTrigger>
          <TabsTrigger value="mentions" className="gap-1.5">
            <AtSign className="h-3.5 w-3.5" />
            Mentions
          </TabsTrigger>
          <TabsTrigger value="interactions" className="gap-1.5">
            <MessageCircle className="h-3.5 w-3.5" />
            Interactions ({interactionStats.total})
          </TabsTrigger>
          <TabsTrigger value="contexts" className="gap-1.5">
            <FolderOpen className="h-3.5 w-3.5" />
            Contexts
          </TabsTrigger>
          <TabsTrigger value="scribe" className="gap-1.5">
            <Brain className="h-3.5 w-3.5" />
            Scribe Feed
          </TabsTrigger>
          <TabsTrigger value="analytics" className="gap-1.5">
            <BarChart3 className="h-3.5 w-3.5" />
            Analytics
          </TabsTrigger>
          <TabsTrigger value="list-merger" className="gap-1.5">
            <ListPlus className="h-3.5 w-3.5" />
            List Merger
          </TabsTrigger>
          <TabsTrigger value="schedule">Schedule Queue</TabsTrigger>
          <TabsTrigger value="knowledge">Knowledge ({knowledgeBase.length})</TabsTrigger>
        </TabsList>

        {/* ===== COMPOSE TAB (merged Strategic Reply) ===== */}
        <TabsContent value="compose" className="space-y-4">
          <PersonaQuickSwitch
            contexts={strategyContexts}
            selectedContextId={selectedContext?.id}
            onSelectContext={setSelectedContext}
          />

          <Card className="border-primary/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Zap className="h-4 w-4 text-primary" />
                Paste a Post — Get Strategic Replies
              </CardTitle>
              <CardDescription>
                Paste the post URL and content below, then optionally describe what you want to communicate.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <MultiPlatformSelect
                selected={strategicPlatforms}
                onChange={setStrategicPlatforms}
              />

              <StrategyContextManager
                compact
                selectedId={selectedContext?.id}
                onSelect={setSelectedContext}
              />

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Post URL or Content</label>
                <Textarea
                  placeholder="Paste a post URL (e.g. https://x.com/…/status/123) or the post text directly. You can include both — a URL on the first line followed by the content."
                  value={(() => {
                    const parts: string[] = [];
                    if (strategicPostUrl) parts.push(strategicPostUrl);
                    if (strategicPostText) parts.push(strategicPostText);
                    return parts.join("\n");
                  })()}
                  onChange={e => {
                    const val = e.target.value;
                    const lines = val.split("\n");
                    const urlPattern = /^https?:\/\/\S+$/;
                    if (lines[0] && urlPattern.test(lines[0].trim())) {
                      setStrategicPostUrl(lines[0].trim());
                      setStrategicPostText(lines.slice(1).join("\n"));
                      // Auto-detect platform from URL
                      const url = lines[0].trim();
                      if (url.includes("x.com") || url.includes("twitter.com")) setStrategicPlatforms(["x"]);
                      else if (url.includes("linkedin.com")) setStrategicPlatforms(["linkedin"]);
                      else if (url.includes("reddit.com")) setStrategicPlatforms(["reddit"]);
                      else if (url.includes("youtube.com")) setStrategicPlatforms(["youtube"]);
                    } else {
                      setStrategicPostUrl("");
                      setStrategicPostText(val);
                    }
                  }}
                  rows={4}
                  className="text-sm resize-none"
                />
                {strategicPostUrl && (
                  <div className="flex items-center gap-1.5 text-[10px] text-primary/70">
                    <ExternalLink className="h-3 w-3" />
                    <span>URL detected: {strategicPostUrl}</span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Your Intent <span className="text-muted-foreground/60 normal-case">(optional)</span></label>
                <Textarea
                  placeholder="What do you want to communicate? e.g. 'Relate this to our agent marketplace' or 'Position us as solving this problem already'"
                  value={strategicUserIntent}
                  onChange={e => setStrategicUserIntent(e.target.value)}
                  rows={2}
                  className="text-sm resize-none"
                />
              </div>

              <AutoContextDetector
                postText={strategicPostText}
                contexts={strategyContexts}
                currentContextId={selectedContext?.id}
                onSuggestContext={setSelectedContext}
              />

              <Button
                onClick={handleStrategicReply}
                disabled={isAnalyzing || (!strategicPostText.trim() && !strategicPostUrl.trim())}
                className="w-full gap-2"
                size="lg"
              >
                {isAnalyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Target className="h-4 w-4" />}
                {isAnalyzing
                  ? `Analyzing${strategicPlatforms.length > 1 ? ` for ${strategicPlatforms.length} platforms` : ""}...`
                  : `Analyze & Generate${strategicPlatforms.length > 1 ? ` (${strategicPlatforms.length} platforms)` : ""}`
                }
              </Button>
            </CardContent>
          </Card>

          {/* Results */}
          {resultPlatforms.length > 0 && resultPlatforms.map(platId => {
            const result = strategicResults[platId];
            const platInfo = PLATFORMS.find(p => p.id === platId);
            return (
              <div key={platId} className="space-y-4">
                {resultPlatforms.length > 1 && (
                  <div className="flex items-center gap-2 pt-2">
                    <span className="text-lg font-bold">{platInfo?.icon}</span>
                    <span className="text-sm font-semibold text-foreground">{platInfo?.label}</span>
                  </div>
                )}

                <Card className={cn("border", getRelevanceColor(result.relevance_score))}>
                  <CardContent className="p-4 flex items-start gap-4">
                    <div className={cn(
                      "text-2xl font-bold w-12 h-12 rounded-xl flex items-center justify-center border shrink-0",
                      getRelevanceColor(result.relevance_score)
                    )}>
                      {result.relevance_score}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">Relevance Score</p>
                      <p className="text-sm text-muted-foreground mt-0.5">{result.relevance_reason}</p>
                    </div>
                  </CardContent>
                </Card>

                {result.replies?.map((reply, i) => {
                  const editKey = `${platId}-${i}`;
                  const currentText = editedReplies[editKey] ?? reply.text;
                  const isRecommended = i === 0;
                  return (
                    <Card key={i} className={cn(
                      "border-border/60 hover:border-primary/30 transition-colors",
                      isRecommended && "border-primary/40 ring-1 ring-primary/20"
                    )}>
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {isRecommended && (
                              <Badge className="text-[10px] bg-primary/15 text-primary border-primary/30">⭐ Recommended</Badge>
                            )}
                            <Badge variant="outline" className="text-xs">{getToneLabel(reply.tone)}</Badge>
                            {resultPlatforms.length > 1 && (
                              <Badge variant="secondary" className="text-[10px]">{platInfo?.icon} {platInfo?.label}</Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            {platId === "x" && (
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => handlePostToX(currentText, editKey, reply.tone, result.relevance_score)}
                                disabled={postingToX === editKey}
                                className="gap-1.5 h-7"
                              >
                                {postingToX === editKey ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                                Post to X
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleCopyReply(currentText, platId, reply.tone, result.relevance_score)}
                              className="gap-1.5 h-7"
                            >
                              <Copy className="h-3 w-3" />
                              Copy
                            </Button>
                          </div>
                        </div>
                        <Textarea
                          value={currentText}
                          onChange={e => setEditedReplies(prev => ({ ...prev, [editKey]: e.target.value }))}
                          className="bg-secondary/40 rounded-lg text-sm leading-relaxed resize-none min-h-[80px]"
                          rows={4}
                        />
                        {reply.strategy_note && (
                          <p className="text-[11px] text-muted-foreground italic">💡 {reply.strategy_note}</p>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            );
          })}
        </TabsContent>

        {/* ===== X DASHBOARD TAB ===== */}
        <TabsContent value="x-dashboard" className="space-y-4">
          <XDashboard />
        </TabsContent>

        {/* ===== MENTIONS TAB ===== */}
        <TabsContent value="mentions" className="space-y-4">
          <XMentionsQueue />
        </TabsContent>

        {/* ===== INTERACTIONS TAB ===== */}
        <TabsContent value="interactions" className="space-y-4">
          {/* Stats summary */}
          {interactionStats.total > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Card className="bg-secondary/30">
                <CardContent className="p-3 text-center">
                  <p className="text-2xl font-bold text-foreground">{interactionStats.total}</p>
                  <p className="text-xs text-muted-foreground">Total Interactions</p>
                </CardContent>
              </Card>
              <Card className="bg-secondary/30">
                <CardContent className="p-3 text-center">
                  <p className="text-2xl font-bold text-foreground">{Object.keys(interactionStats.byPlatform).length}</p>
                  <p className="text-xs text-muted-foreground">Platforms</p>
                </CardContent>
              </Card>
              <Card className="bg-secondary/30">
                <CardContent className="p-3 text-center">
                  <p className="text-2xl font-bold text-foreground">{interactionStats.topAuthors.length}</p>
                  <p className="text-xs text-muted-foreground">Unique Authors</p>
                </CardContent>
              </Card>
              <Card className="bg-secondary/30">
                <CardContent className="p-3 text-center">
                  <p className="text-2xl font-bold text-foreground">
                    {interactionStats.topAuthors[0]?.[1] || 0}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {interactionStats.topAuthors[0]?.[0] ? `Most: ${interactionStats.topAuthors[0][0]}` : "Top contact"}
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Top engaged authors */}
          {interactionStats.topAuthors.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  Most Engaged
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {interactionStats.topAuthors.map(([handle, count]) => (
                    <Badge key={handle} variant="outline" className="text-xs gap-1.5 py-1">
                      <span className="font-medium">{handle}</span>
                      <span className="text-muted-foreground">×{count}</span>
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Platform breakdown */}
          {Object.keys(interactionStats.byPlatform).length > 0 && (
            <div className="flex flex-wrap gap-2">
              {Object.entries(interactionStats.byPlatform)
                .sort(([, a], [, b]) => b - a)
                .map(([plat, count]) => {
                  const platInfo = PLATFORMS.find(p => p.id === plat);
                  return (
                    <Badge key={plat} variant="secondary" className="text-xs gap-1.5 py-1">
                      <span>{platInfo?.icon || plat}</span>
                      <span>{platInfo?.label || plat}</span>
                      <span className="text-muted-foreground">({count})</span>
                    </Badge>
                  );
                })}
            </div>
          )}

          {/* Interaction list */}
          <div className="space-y-2">
            {interactions.map((interaction: any) => {
              const platInfo = PLATFORMS.find(p => p.id === interaction.platform);
              return (
                <Card key={interaction.id} className="bg-secondary/30">
                  <CardContent className="p-3 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="text-[10px] uppercase">{platInfo?.icon} {interaction.platform}</Badge>
                      {interaction.post_author_handle && (
                        <Badge variant="secondary" className="text-[10px]">{interaction.post_author_handle}</Badge>
                      )}
                      {interaction.response_tone && (
                        <Badge variant="outline" className="text-[10px]">{getToneLabel(interaction.response_tone)}</Badge>
                      )}
                      {interaction.relevance_score && (
                        <span className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded border", getRelevanceColor(interaction.relevance_score))}>
                          {interaction.relevance_score}/10
                        </span>
                      )}
                      <span className="text-[11px] text-muted-foreground ml-auto">
                        {new Date(interaction.created_at).toLocaleDateString()}
                      </span>
                      {interaction.post_url && (
                        <a href={interaction.post_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground line-clamp-2 italic">
                      Original: {interaction.original_post_text}
                    </div>
                    <p className="text-sm text-foreground whitespace-pre-wrap line-clamp-4">
                      {interaction.response_text}
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard.writeText(interaction.response_text);
                        toast({ title: "Copied!" });
                      }}
                      className="gap-1.5 h-7 text-xs"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
            {interactions.length === 0 && (
              <div className="text-center py-12 space-y-2">
                <MessageCircle className="h-8 w-8 text-muted-foreground/40 mx-auto" />
                <p className="text-sm text-muted-foreground">No interactions yet.</p>
                <p className="text-xs text-muted-foreground/60">Copy a reply from the Compose tab to start tracking your social engagement network.</p>
              </div>
            )}
          </div>
        </TabsContent>

        {/* ===== SCRIBE FEED TAB ===== */}
        <TabsContent value="scribe" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Brain className="h-4 w-4 text-primary" />
                Scribe-to-Social Bridge
              </CardTitle>
              <CardDescription>
                Posts and content captured by the Glass Layer during browsing, surfaced as reply opportunities. Click "Reply" to load any capture into the composer.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScribeToSocialBridge onUseCapture={handleScribeCapture} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ===== ANALYTICS TAB ===== */}
        <TabsContent value="analytics" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" />
                Engagement Analytics
              </CardTitle>
              <CardDescription>
                Track which replies drove engagement. Log your posted replies with their metrics to discover which tones and contexts perform best.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <EngagementAnalytics />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ===== CONTEXTS TAB ===== */}
        <TabsContent value="contexts" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-primary" />
                Strategy Contexts
              </CardTitle>
              <CardDescription>
                Create reusable contexts for different projects, personas, or topics. Each context shapes how the AI generates replies — upload strategy docs, paste talking points, or combine both.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <StrategyContextManager
                selectedId={selectedContext?.id}
                onSelect={setSelectedContext}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="schedule">
          <SocialScheduleQueue />
        </TabsContent>

        {/* ===== KNOWLEDGE BASE TAB ===== */}
        <TabsContent value="knowledge" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Add Context</CardTitle>
              <CardDescription>Add anything that helps craft better responses.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {["document", "product", "tone", "bio", "notes", "reference"].map(t => (
                  <button key={t} onClick={() => setKbType(t)} className={cn(
                    "px-3 py-1 rounded-md text-xs font-medium capitalize transition-all border",
                    kbType === t ? "bg-primary/15 border-primary/40 text-primary" : "bg-secondary/40 border-border/50 text-muted-foreground hover:text-foreground"
                  )}>{t}</button>
                ))}
              </div>
              <Input placeholder="Title" value={kbTitle} onChange={e => setKbTitle(e.target.value)} />
              <Textarea placeholder="Paste or type the content here..." value={kbContent} onChange={e => setKbContent(e.target.value)} rows={6} className="resize-none" />
              <Button onClick={() => addKbEntry.mutate()} disabled={!kbTitle.trim() || !kbContent.trim() || addKbEntry.isPending} className="gap-2">
                <Plus className="h-4 w-4" /> Add to Knowledge Base
              </Button>
            </CardContent>
          </Card>
          <div className="space-y-2">
            {knowledgeBase.map((entry: any) => (
              <Card key={entry.id} className="bg-secondary/30">
                <CardContent className="p-3 flex items-start gap-3">
                  <FileText className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground truncate">{entry.title}</span>
                      <Badge variant="outline" className="text-[10px] capitalize">{entry.entry_type}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{entry.content}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => deleteKbEntry.mutate(entry.id)} className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive shrink-0">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </CardContent>
              </Card>
            ))}
            {knowledgeBase.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No context added yet.</p>}
          </div>
        </TabsContent>

        {/* ===== LIST MERGER TAB ===== */}
        <TabsContent value="list-merger" className="space-y-4">
          <XListMerger />
        </TabsContent>
      </Tabs>
    </div>
  );
}
