import { useState, useRef } from "react";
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
import { Copy, Send, Sparkles, Upload, FileText, Trash2, Loader2, ExternalLink, Plus, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import { usePageTitle } from "@/hooks/usePageTitle";
import SocialScheduleQueue from "@/components/social/SocialScheduleQueue";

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

  // Knowledge base state
  const [kbTitle, setKbTitle] = useState("");
  const [kbContent, setKbContent] = useState("");
  const [kbType, setKbType] = useState("document");

  // Fetch knowledge base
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

  // Fetch draft history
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

  // Add knowledge base entry
  const addKbEntry = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("social_knowledge_base" as any)
        .insert({
          user_id: user.id,
          entry_type: kbType,
          title: kbTitle,
          content: kbContent,
        } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["social_knowledge_base"] });
      setKbTitle("");
      setKbContent("");
      toast({ title: "Context added", description: "Your knowledge base has been updated." });
    },
  });

  // Delete knowledge base entry
  const deleteKbEntry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("social_knowledge_base" as any)
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["social_knowledge_base"] });
    },
  });

  // Generate draft
  const handleGenerateDraft = async () => {
    if (!sourceText.trim() && !sourceUrl.trim()) {
      toast({ title: "Need context", description: "Paste a post URL or text to respond to.", variant: "destructive" });
      return;
    }
    setIsDrafting(true);
    setDraftResult("");
    try {
      const { data, error } = await supabase.functions.invoke("social-draft", {
        body: {
          platform,
          source_url: sourceUrl,
          source_text: sourceText,
          user_angle: userAngle,
        },
      });
      if (error) throw error;
      setDraftResult(data.draft || "");

      // Save draft to history
      if (user && data.draft) {
        await supabase.from("social_drafts" as any).insert({
          user_id: user.id,
          platform,
          source_url: sourceUrl || null,
          source_text: sourceText || null,
          user_angle: userAngle || null,
          draft_text: data.draft,
        } as any);
        queryClient.invalidateQueries({ queryKey: ["social_drafts"] });
      }
    } catch (err: any) {
      toast({ title: "Draft failed", description: err.message, variant: "destructive" });
    } finally {
      setIsDrafting(false);
    }
  };

  // Copy to clipboard
  const handleCopy = () => {
    navigator.clipboard.writeText(draftResult);
    toast({ title: "Copied!", description: "Draft copied to clipboard. Paste it in your post." });
  };

  const selectedPlatform = PLATFORMS.find(p => p.id === platform);

  return (
    <div className="max-w-5xl mx-auto space-y-6 p-4 md:p-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
          <Sparkles className="h-6 w-6 text-primary" />
          Social Copilot
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Draft context-aware responses for any social post. Grounded in whatever context matters to you.
        </p>
      </div>

      {/* Knowledge base nudge */}
      {knowledgeBase.length === 0 && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-4 flex items-start gap-3">
            <BookOpen className="h-5 w-5 text-primary mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">Add context for better drafts</p>
              <p className="text-xs text-muted-foreground">
                Upload anything that gives your responses depth — book notes, product descriptions, your bio, a manifesto, tone guidelines, whatever represents you.
                You can skip this and add context later — we'll prompt you when it helps.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="draft" className="space-y-4">
        <TabsList>
          <TabsTrigger value="draft">Draft a Response</TabsTrigger>
          <TabsTrigger value="schedule">Schedule Queue</TabsTrigger>
          <TabsTrigger value="knowledge">Knowledge Base ({knowledgeBase.length})</TabsTrigger>
          <TabsTrigger value="history">History ({draftHistory.length})</TabsTrigger>
        </TabsList>

        {/* ===== SCHEDULE TAB ===== */}
        <TabsContent value="schedule">
          <SocialScheduleQueue />
        </TabsContent>

        {/* ===== DRAFT TAB ===== */}
        <TabsContent value="draft" className="space-y-4">
          {/* Platform selector */}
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

          {/* Source input */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">What are you responding to?</CardTitle>
              <CardDescription>Paste the post URL and/or the text you want to respond to.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                placeholder="Post URL (optional) — e.g. https://x.com/alexhormozi/status/..."
                value={sourceUrl}
                onChange={e => setSourceUrl(e.target.value)}
                className="text-sm"
              />
              <Textarea
                placeholder="Paste the post text here..."
                value={sourceText}
                onChange={e => setSourceText(e.target.value)}
                rows={4}
                className="text-sm resize-none"
              />
            </CardContent>
          </Card>

          {/* Angle/instructions */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Your angle</CardTitle>
              <CardDescription>What should the response convey? Leave blank for a natural reply.</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="e.g. Relate this to how our tool solves this exact problem..."
                value={userAngle}
                onChange={e => setUserAngle(e.target.value)}
                rows={3}
                className="text-sm resize-none"
              />
            </CardContent>
          </Card>

          {/* Generate */}
          <Button
            onClick={handleGenerateDraft}
            disabled={isDrafting || (!sourceText.trim() && !sourceUrl.trim())}
            className="w-full gap-2"
            size="lg"
          >
            {isDrafting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {isDrafting ? "Drafting..." : "Generate Draft"}
          </Button>

          {/* Result */}
          {draftResult && (
            <Card className="border-primary/30">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <span>{selectedPlatform?.icon}</span>
                    Draft for {selectedPlatform?.label}
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1.5">
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="bg-secondary/40 rounded-lg p-4 text-sm leading-relaxed whitespace-pre-wrap">
                  {draftResult}
                </div>
                <p className="text-[11px] text-muted-foreground mt-3">
                  Copy this text, then paste it into {selectedPlatform?.label}'s reply field. Edit as needed before posting.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ===== KNOWLEDGE BASE TAB ===== */}
        <TabsContent value="knowledge" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Add Context</CardTitle>
              <CardDescription>
                Add anything that helps craft better responses — your bio, book notes, product info, opinions, tone preferences, or reference material.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {["document", "product", "tone", "bio", "notes", "reference"].map(t => (
                  <button
                    key={t}
                    onClick={() => setKbType(t)}
                    className={cn(
                      "px-3 py-1 rounded-md text-xs font-medium capitalize transition-all border",
                      kbType === t
                        ? "bg-primary/15 border-primary/40 text-primary"
                        : "bg-secondary/40 border-border/50 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <Input
                placeholder="Title — e.g. 'My Book Review of Atomic Habits' or 'Company Overview'"
                value={kbTitle}
                onChange={e => setKbTitle(e.target.value)}
              />
              <Textarea
                placeholder="Paste or type the content here..."
                value={kbContent}
                onChange={e => setKbContent(e.target.value)}
                rows={6}
                className="resize-none"
              />
              <Button
                onClick={() => addKbEntry.mutate()}
                disabled={!kbTitle.trim() || !kbContent.trim() || addKbEntry.isPending}
                className="gap-2"
              >
                <Plus className="h-4 w-4" />
                Add to Knowledge Base
              </Button>
            </CardContent>
          </Card>

          {/* Existing entries */}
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
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteKbEntry.mutate(entry.id)}
                    className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </CardContent>
              </Card>
            ))}
            {knowledgeBase.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                No context added yet. Add your first entry above to ground your drafts.
              </p>
            )}
          </div>
        </TabsContent>

        {/* ===== HISTORY TAB ===== */}
        <TabsContent value="history" className="space-y-2">
          {draftHistory.map((draft: any) => (
            <Card key={draft.id} className="bg-secondary/30">
              <CardContent className="p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] uppercase">{draft.platform}</Badge>
                  <span className="text-[11px] text-muted-foreground">
                    {new Date(draft.created_at).toLocaleDateString()}
                  </span>
                  {draft.source_url && (
                    <a href={draft.source_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                {draft.user_angle && (
                  <p className="text-xs text-muted-foreground italic">Angle: {draft.user_angle}</p>
                )}
                <p className="text-sm text-foreground whitespace-pre-wrap line-clamp-4">{draft.draft_text}</p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(draft.draft_text);
                    toast({ title: "Copied!" });
                  }}
                  className="gap-1.5 h-7 text-xs"
                >
                  <Copy className="h-3 w-3" />
                  Copy
                </Button>
              </CardContent>
            </Card>
          ))}
          {draftHistory.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">
              No drafts yet. Generate your first one from the Draft tab.
            </p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
