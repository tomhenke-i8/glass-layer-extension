/**
 * ScribeToSocialBridge — Surfaces recent browsing captures from behavioral_memory
 * that look like social reply opportunities (social URLs, AI/tech content, etc.)
 */
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Brain, ArrowRight, ExternalLink, Loader2 } from "lucide-react";

const SOCIAL_DOMAINS = ["x.com", "twitter.com", "linkedin.com", "reddit.com", "youtube.com", "threads.net", "bsky.app"];
const TOPIC_KEYWORDS = ["ai", "agent", "automation", "browser", "extension", "copilot", "assistant", "llm", "gpt", "workflow", "saas", "startup"];

interface Props {
  onUseCapture: (text: string, url?: string) => void;
}

export default function ScribeToSocialBridge({ onUseCapture }: Props) {
  const { user } = useAuth();

  const { data: captures = [], isLoading } = useQuery({
    queryKey: ["scribe_social_captures", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("behavioral_memory")
        .select("id, value, source_url, source_title, domain, captured_at, type")
        .eq("user_id", user.id)
        .order("captured_at", { ascending: false })
        .limit(100);
      if (error) throw error;

      // Filter for social-relevant captures
      return (data || []).filter((m: any) => {
        const isSocialDomain = SOCIAL_DOMAINS.some(d => m.domain?.includes(d) || m.source_url?.includes(d));
        const hasTopicKeyword = TOPIC_KEYWORDS.some(k =>
          m.value?.toLowerCase().includes(k) || m.source_title?.toLowerCase().includes(k)
        );
        return isSocialDomain || hasTopicKeyword;
      }).slice(0, 10);
    },
    enabled: !!user,
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="py-4 text-center">
        <Loader2 className="h-4 w-4 animate-spin mx-auto text-muted-foreground" />
      </div>
    );
  }

  if (captures.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-8 text-center">
          <Brain className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
          <p className="text-sm text-muted-foreground">No social-relevant browsing captures yet.</p>
          <p className="text-xs text-muted-foreground/60 mt-1">
            As you browse with the Glass Layer active, relevant posts and content will appear here as reply opportunities.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 mb-1">
        <Brain className="h-3.5 w-3.5 text-primary" />
        <span className="text-xs font-medium text-muted-foreground">
          Scribe Captures — {captures.length} reply opportunities
        </span>
      </div>
      {captures.map((c: any) => {
        const isSocial = SOCIAL_DOMAINS.some(d => c.source_url?.includes(d));
        return (
          <div
            key={c.id}
            className="flex items-start gap-3 p-3 rounded-lg border border-border/50 hover:border-primary/20 transition-colors group"
          >
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                {isSocial && <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">Social Post</Badge>}
                {c.domain && <span className="text-[10px] text-muted-foreground">{c.domain}</span>}
                <span className="text-[10px] text-muted-foreground/60">
                  {new Date(c.captured_at).toLocaleDateString()}
                </span>
              </div>
              {c.source_title && (
                <p className="text-xs font-medium text-foreground truncate">{c.source_title}</p>
              )}
              <p className="text-xs text-muted-foreground line-clamp-2">{c.value}</p>
            </div>
            <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
              {c.source_url && (
                <a href={c.source_url} target="_blank" rel="noopener noreferrer">
                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </a>
              )}
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs gap-1"
                onClick={() => onUseCapture(c.value || c.source_title || "", c.source_url)}
              >
                Reply <ArrowRight className="h-3 w-3" />
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
