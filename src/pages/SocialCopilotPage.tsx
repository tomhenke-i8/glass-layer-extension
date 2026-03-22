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
import { Copy, Sparkles, FileText, Trash2, Loader2, ExternalLink, Plus, BookOpen, Target, Zap, FolderOpen, BarChart3, Brain } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePageTitle } from "@/hooks/usePageTitle";
import SocialScheduleQueue from "@/components/social/SocialScheduleQueue";
import StrategyContextManager, { type StrategyContext } from "@/components/social/StrategyContextManager";
import PersonaQuickSwitch from "@/components/social/PersonaQuickSwitch";
import EngagementAnalytics from "@/components/social/EngagementAnalytics";
import ScribeToSocialBridge from "@/components/social/ScribeToSocialBridge";
import AutoContextDetector from "@/components/social/AutoContextDetector";
import MultiPlatformSelect from "@/components/social/MultiPlatformSelect";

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

  // Draft state
  const [platform, setPlatform] = useState("x");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceText, setSourceText] = useState("");
  const [userAngle, setUserAngle] = useState("");
  const [draftResult, setDraftResult] = useState("");
  const [isDrafting, setIsDrafting] = useState(false);

  // Strategic reply state
  const [strategicPostText, setStrategicPostText] = useState("");
  const [strategicUserIntent, setStrategicUserIntent] = useState("");
  const [strategicPlatforms, setStrategicPlatforms] = useState<string[]>(["x"]);
  const [strategicResults, setStrategicResults] = useState<Record<string, StrategicResult>>({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedContext, setSelectedContext] = useState<StrategyContext | null>(null);
  const [editedReplies, setEditedReplies] = useState<Record<string, string>>({});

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

  const { data: draftHistory = [] } = useQuery({
    queryKey: ["social_drafts", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("social_drafts" as any)
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data as any[];
    },
    enabled: !!user,
  });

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

  const handleGenerateDraft = async () => {
    if (!sourceText.trim() && !sourceUrl.trim()) {
      toast({ title: "Need context", description: "Paste a post URL or text to respond to.", variant: "destructive" });
      return;
    }
    setIsDrafting(true);
    setDraftResult("");
    try {
      const { data, error } = await supabase.functions.invoke("social-draft", {
        body: { platform, source_url: sourceUrl, source_text: sourceText, user_angle: userAngle },
      });
      if (error) throw error;
      setDraftResult(data.draft || "");
      if (user && data.draft) {
        await supabase.from("social_drafts" as any).insert({
          user_id: user.id, platform, source_url: sourceUrl || null,
          source_text: sourceText || null, user_angle: userAngle || null, draft_text: data.draft,
        } as any);
        queryClient.invalidateQueries({ queryKey: ["social_drafts"] });
      }
    } catch (err: any) {
      toast({ title: "Draft failed", description: err.message, variant: "destructive" });
    } finally {
      setIsDrafting(false);
    }
  };

  const handleStrategicReply = async () => {
    if (!strategicPostText.trim()) {
      toast({ title: "Paste a post", description: "Paste the post text you want to analyze and reply to.", variant: "destructive" });
      return;
    }
    setIsAnalyzing(true);
    setStrategicResults({});
    setEditedReplies({});
    try {
      // Generate replies for each selected platform
      const results: Record<string, StrategicResult> = {};
      for (const plat of strategicPlatforms) {
        const { data, error } = await supabase.functions.invoke("strategic-reply", {
          body: {
            post_text: strategicPostText,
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

  const handleCopyReply = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied!", description: "Reply copied to clipboard." });
  };

  const handleScribeCapture = (text: string, url?: string) => {
    setStrategicPostText(text);
    if (url) {
      // Auto-detect platform from URL
      if (url.includes("x.com") || url.includes("twitter.com")) setStrategicPlatforms(["x"]);
      else if (url.includes("linkedin.com")) setStrategicPlatforms(["linkedin"]);
      else if (url.includes("reddit.com")) setStrategicPlatforms(["reddit"]);
      else if (url.includes("youtube.com")) setStrategicPlatforms(["youtube"]);
    }
    toast({ title: "Capture loaded", description: "Post text loaded into Strategic Reply." });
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

  const selectedPlatform = PLATFORMS.find(p => p.id === platform);
  const resultPlatforms = Object.keys(strategicResults);

  return (
    <div className="max-w-5xl mx-auto space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
          <Sparkles className="h-6 w-6 text-primary" />
          Social Copilot
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Draft context-aware responses for any social post. Strategic Reply mode auto-maps posts to your strategy.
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

      <Tabs defaultValue="strategic" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="strategic" className="gap-1.5">
            <Target className="h-3.5 w-3.5" />
            Strategic Reply
          </TabsTrigger>
          <TabsTrigger value="draft">Draft a Response</TabsTrigger>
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
          <TabsTrigger value="schedule">Schedule Queue</TabsTrigger>
          <TabsTrigger value="knowledge">Knowledge ({knowledgeBase.length})</TabsTrigger>
          <TabsTrigger value="history">History ({draftHistory.length})</TabsTrigger>
        </TabsList>

        {/* ===== STRATEGIC REPLY TAB ===== */}
        <TabsContent value="strategic" className="space-y-4">
          {/* Persona Quick Switch */}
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
                Paste the post content below, then optionally describe what you want to communicate in your reply.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Multi-platform selector */}
              <MultiPlatformSelect
                selected={strategicPlatforms}
                onChange={setStrategicPlatforms}
              />

              {/* Context selector */}
              <StrategyContextManager
                compact
                selectedId={selectedContext?.id}
                onSelect={setSelectedContext}
              />

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Post Content</label>
                <Textarea
                  placeholder="Paste the post text or URL here… e.g. a tweet, LinkedIn post, or any social content you want to respond to."
                  value={strategicPostText}
                  onChange={e => setStrategicPostText(e.target.value)}
                  rows={4}
                  className="text-sm resize-none"
                />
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

              {/* Auto-context detection */}
              <AutoContextDetector
                postText={strategicPostText}
                contexts={strategyContexts}
                currentContextId={selectedContext?.id}
                onSuggestContext={setSelectedContext}
              />

              <Button
                onClick={handleStrategicReply}
                disabled={isAnalyzing || !strategicPostText.trim()}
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

          {/* Results — grouped by platform when multi-platform */}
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
                  return (
                  <Card key={i} className="border-border/60 hover:border-primary/30 transition-colors">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">{getToneLabel(reply.tone)}</Badge>
                          {resultPlatforms.length > 1 && (
                            <Badge variant="secondary" className="text-[10px]">{platInfo?.icon} {platInfo?.label}</Badge>
                          )}
                        </div>
                        <Button variant="outline" size="sm" onClick={() => handleCopyReply(currentText)} className="gap-1.5 h-7">
                          <Copy className="h-3 w-3" />
                          Copy
                        </Button>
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

        {/* ===== SCRIBE FEED TAB ===== */}
        <TabsContent value="scribe" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Brain className="h-4 w-4 text-primary" />
                Scribe-to-Social Bridge
              </CardTitle>
              <CardDescription>
                Posts and content captured by the Glass Layer during browsing, surfaced as reply opportunities. Click "Reply" to load any capture into the Strategic Reply composer.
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

        {/* ===== DRAFT TAB ===== */}
        <TabsContent value="draft" className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map(p => (
              <button
                key={p.id}
                onClick={() => setPlatform(p.id)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-sm font-medium transition-all border",
                  platform === p.id
                    ? "bg-primary/15 border-primary/40 text-primary"
                    : "bg-secondary/40 border-border/50 text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                )}
              >
                <span className="mr-1.5">{p.icon}</span>
                {p.label}
              </button>
            ))}
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">What are you responding to?</CardTitle>
              <CardDescription>Paste the post URL and/or the text you want to respond to.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input placeholder="Post URL (optional)" value={sourceUrl} onChange={e => setSourceUrl(e.target.value)} className="text-sm" />
              <Textarea placeholder="Paste the post text here..." value={sourceText} onChange={e => setSourceText(e.target.value)} rows={4} className="text-sm resize-none" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Your angle</CardTitle>
              <CardDescription>What should the response convey? Leave blank for a natural reply.</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea placeholder="e.g. Relate this to how our tool solves this exact problem..." value={userAngle} onChange={e => setUserAngle(e.target.value)} rows={3} className="text-sm resize-none" />
            </CardContent>
          </Card>

          <Button onClick={handleGenerateDraft} disabled={isDrafting || (!sourceText.trim() && !sourceUrl.trim())} className="w-full gap-2" size="lg">
            {isDrafting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {isDrafting ? "Drafting..." : "Generate Draft"}
          </Button>

          {draftResult && (
            <Card className="border-primary/30">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <span>{selectedPlatform?.icon}</span>
                    Draft for {selectedPlatform?.label}
                  </CardTitle>
                  <Button variant="outline" size="sm" onClick={() => { navigator.clipboard.writeText(draftResult); toast({ title: "Copied!" }); }} className="gap-1.5">
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="bg-secondary/40 rounded-lg p-4 text-sm leading-relaxed whitespace-pre-wrap">{draftResult}</div>
              </CardContent>
            </Card>
          )}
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

        {/* ===== HISTORY TAB ===== */}
        <TabsContent value="history" className="space-y-2">
          {draftHistory.map((draft: any) => (
            <Card key={draft.id} className="bg-secondary/30">
              <CardContent className="p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] uppercase">{draft.platform}</Badge>
                  <span className="text-[11px] text-muted-foreground">{new Date(draft.created_at).toLocaleDateString()}</span>
                  {draft.source_url && <a href={draft.source_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline"><ExternalLink className="h-3 w-3" /></a>}
                </div>
                {draft.user_angle && <p className="text-xs text-muted-foreground italic">Angle: {draft.user_angle}</p>}
                <p className="text-sm text-foreground whitespace-pre-wrap line-clamp-4">{draft.draft_text}</p>
                <Button variant="ghost" size="sm" onClick={() => { navigator.clipboard.writeText(draft.draft_text); toast({ title: "Copied!" }); }} className="gap-1.5 h-7 text-xs">
                  <Copy className="h-3 w-3" /> Copy
                </Button>
              </CardContent>
            </Card>
          ))}
          {draftHistory.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No drafts yet.</p>}
        </TabsContent>
      </Tabs>
    </div>
  );
}
