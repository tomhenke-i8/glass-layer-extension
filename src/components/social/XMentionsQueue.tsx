import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  MessageCircle, Sparkles, Loader2, RefreshCw, Send, ExternalLink,
  UserPlus, ChevronDown, ChevronUp, Copy,
} from "lucide-react";

interface Mention {
  id: string;
  text: string;
  created_at: string;
  author_id: string;
  public_metrics?: {
    like_count: number;
    reply_count: number;
    retweet_count: number;
    impression_count: number;
  };
}

interface MentionAuthor {
  id: string;
  name: string;
  username: string;
  profile_image_url?: string;
  public_metrics?: {
    followers_count: number;
  };
}

export default function XMentionsQueue() {
  const { user } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);
  const [draftingId, setDraftingId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [postingId, setPostingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: mentionsData, isLoading } = useQuery({
    queryKey: ["x_mentions", user?.id, refreshKey],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("x-analytics", {
        body: { action: "get_mentions", max_results: 25 },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      return data;
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
  });

  const mentions: Mention[] = mentionsData?.data || [];
  const authors: MentionAuthor[] = mentionsData?.includes?.users || [];

  const getAuthor = (authorId: string) => authors.find(a => a.id === authorId);

  const handleGenerateReply = async (mention: Mention) => {
    setGeneratingId(mention.id);
    try {
      const author = getAuthor(mention.author_id);
      const { data, error } = await supabase.functions.invoke("strategic-reply", {
        body: {
          post_text: mention.text,
          platform: "x",
          user_intent: "Reply helpfully and authentically to this mention",
          custom_context: author ? `Replying to @${author.username} (${author.public_metrics?.followers_count || 0} followers)` : undefined,
        },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);

      // Use the recommended reply
      const bestReply = data.replies?.[0]?.text || "Thanks for the mention!";
      setDrafts(prev => ({ ...prev, [mention.id]: bestReply }));
      setDraftingId(mention.id);
      setExpandedId(mention.id);
    } catch (err: any) {
      toast({ title: "Failed to generate reply", description: err.message, variant: "destructive" });
    } finally {
      setGeneratingId(null);
    }
  };

  const handlePostReply = async (mention: Mention) => {
    const text = drafts[mention.id];
    if (!text?.trim()) return;

    setPostingId(mention.id);
    try {
      const { data, error } = await supabase.functions.invoke("x-analytics", {
        body: { action: "reply_to_tweet", tweet_id: mention.id, text },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);

      toast({ title: "Reply posted! 🎉", description: `View at ${data.tweet_url}` });

      // Save to CRM
      const author = getAuthor(mention.author_id);
      if (user && author) {
        await supabase.from("social_interactions" as any).insert({
          user_id: user.id,
          platform: "x",
          post_author_handle: `@${author.username}`,
          post_author_name: author.name,
          original_post_text: mention.text,
          response_text: text,
          response_type: "mention_reply",
          post_url: `https://x.com/${author.username}/status/${mention.id}`,
        } as any);
      }

      setDrafts(prev => { const n = { ...prev }; delete n[mention.id]; return n; });
      setDraftingId(null);
      setExpandedId(null);
    } catch (err: any) {
      toast({ title: "Failed to post", description: err.message, variant: "destructive" });
    } finally {
      setPostingId(null);
    }
  };

  const handleAddToContacts = async (author: MentionAuthor) => {
    if (!user) return;
    try {
      const { error } = await supabase.from("contacts").insert({
        user_id: user.id,
        first_name: author.name.split(" ")[0],
        last_name: author.name.split(" ").slice(1).join(" ") || null,
        source: "x_mention",
        tags: ["x", "mention"],
        notes: `X: @${author.username} • ${author.public_metrics?.followers_count || 0} followers`,
        context: "Imported from X mentions",
      });
      if (error) {
        if (error.code === "23505") {
          toast({ title: "Already in contacts" });
          return;
        }
        throw error;
      }
      toast({ title: "Contact added! 🎉", description: `@${author.username} added to your CRM.` });
    } catch (err: any) {
      toast({ title: "Failed", description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-primary" />
            Recent Mentions ({mentions.length})
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">AI drafts replies — you approve with one click</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setRefreshKey(k => k + 1)} disabled={isLoading} className="gap-1.5">
          <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="py-8 text-center">
          <Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" />
          <p className="text-xs text-muted-foreground mt-2">Loading mentions...</p>
        </div>
      ) : mentions.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center">
            <MessageCircle className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
            <p className="text-sm text-muted-foreground">No recent mentions found.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {mentions.map(mention => {
            const author = getAuthor(mention.author_id);
            const isExpanded = expandedId === mention.id;
            return (
              <Card key={mention.id} className={cn("border-border/50 transition-all", isExpanded && "border-primary/30 ring-1 ring-primary/10")}>
                <CardContent className="p-3 space-y-2">
                  {/* Author row */}
                  <div className="flex items-center gap-2">
                    {author?.profile_image_url && (
                      <img src={author.profile_image_url} alt="" className="w-7 h-7 rounded-full" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground">{author?.name || "Unknown"}</span>
                        <span className="text-xs text-muted-foreground">@{author?.username}</span>
                        {author?.public_metrics?.followers_count && author.public_metrics.followers_count > 1000 && (
                          <Badge variant="secondary" className="text-[10px]">
                            {(author.public_metrics.followers_count / 1000).toFixed(1)}K followers
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {author && (
                        <Button variant="ghost" size="sm" onClick={() => handleAddToContacts(author)} className="h-7 gap-1 text-xs text-muted-foreground">
                          <UserPlus className="h-3 w-3" /> CRM
                        </Button>
                      )}
                      <a
                        href={`https://x.com/${author?.username}/status/${mention.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted-foreground hover:text-primary"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>

                  {/* Tweet text */}
                  <p className="text-sm text-foreground">{mention.text}</p>

                  {/* Metrics + actions row */}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="text-muted-foreground/60">
                      {new Date(mention.created_at).toLocaleString()}
                    </span>
                    <div className="flex-1" />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleGenerateReply(mention)}
                      disabled={generatingId === mention.id}
                      className="h-7 gap-1.5 text-xs"
                    >
                      {generatingId === mention.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Sparkles className="h-3 w-3" />
                      )}
                      AI Reply
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setExpandedId(isExpanded ? null : mention.id)}
                      className="h-7 w-7 p-0"
                    >
                      {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </Button>
                  </div>

                  {/* Reply draft */}
                  {isExpanded && (
                    <div className="space-y-2 pt-2 border-t border-border/50">
                      <Textarea
                        value={drafts[mention.id] || ""}
                        onChange={e => setDrafts(prev => ({ ...prev, [mention.id]: e.target.value }))}
                        placeholder="Write your reply..."
                        rows={3}
                        className="text-sm resize-none"
                      />
                      <div className="flex items-center gap-2 justify-end">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            navigator.clipboard.writeText(drafts[mention.id] || "");
                            toast({ title: "Copied!" });
                          }}
                          disabled={!drafts[mention.id]?.trim()}
                          className="h-7 gap-1 text-xs"
                        >
                          <Copy className="h-3 w-3" /> Copy
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handlePostReply(mention)}
                          disabled={postingId === mention.id || !drafts[mention.id]?.trim()}
                          className="h-7 gap-1.5 text-xs"
                        >
                          {postingId === mention.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                          Post Reply
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
