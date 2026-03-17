import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { usePageTitle } from "@/hooks/usePageTitle";
import {
  ClipboardCheck, Calendar, ExternalLink, Trash2, FileDown, ChevronRight, Loader2, Image as ImageIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ReviewSessionRow {
  id: string;
  title: string;
  description: string | null;
  target_url: string | null;
  status: string;
  tags: string[];
  created_at: string;
  item_count?: number;
}

interface ReviewItemRow {
  id: string;
  note: string;
  screenshot_url: string | null;
  page_url: string | null;
  page_title: string | null;
  sort_order: number;
  created_at: string;
}

export default function ReviewSessionsPage() {
  usePageTitle("Feedback");
  const { user } = useAuth();
  const [sessions, setSessions] = useState<ReviewSessionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [items, setItems] = useState<ReviewItemRow[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!user) return;
    loadSessions();
  }, [user]);

  async function loadSessions() {
    setLoading(true);
    const { data, error } = await supabase
      .from("review_sessions")
      .select("*")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false });

    if (!error && data) {
      // Get item counts
      const sessionsWithCounts = await Promise.all(
        data.map(async (s: any) => {
          const { count } = await supabase
            .from("review_items")
            .select("*", { count: "exact", head: true })
            .eq("session_id", s.id);
          return { ...s, item_count: count || 0 };
        })
      );
      setSessions(sessionsWithCounts);
    }
    setLoading(false);
  }

  async function loadItems(sessionId: string) {
    setItemsLoading(true);
    setSelectedId(sessionId);
    const { data, error } = await supabase
      .from("review_items")
      .select("*")
      .eq("session_id", sessionId)
      .order("sort_order", { ascending: true });

    if (!error && data) {
      setItems(data as ReviewItemRow[]);

      // Generate signed URLs for screenshots
      const urls: Record<string, string> = {};
      for (const item of data as ReviewItemRow[]) {
        if (item.screenshot_url) {
          const { data: signedData } = await supabase.storage
            .from("review-screenshots")
            .createSignedUrl(item.screenshot_url, 3600);
          if (signedData?.signedUrl) {
            urls[item.id] = signedData.signedUrl;
          }
        }
      }
      setSignedUrls(urls);
    }
    setItemsLoading(false);
  }

  async function deleteSession(id: string) {
    const { error } = await supabase.from("review_sessions").delete().eq("id", id);
    if (!error) {
      toast.success("Review deleted");
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (selectedId === id) {
        setSelectedId(null);
        setItems([]);
      }
    }
  }

  const selectedSession = sessions.find((s) => s.id === selectedId);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <ClipboardCheck className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-xl font-bold text-foreground">My Feedback</h1>
          <p className="text-xs text-muted-foreground">
            Browse your captured feedback sessions with screenshots and notes
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-4">
        {/* Sessions list */}
        <Card className="bg-card/50 border-border/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Sessions ({sessions.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : sessions.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No reviews yet. Click the <strong>QA Review</strong> button at the bottom-right to start capturing.
              </p>
            ) : (
              <ScrollArea className="max-h-[500px]">
                <div className="space-y-1">
                  {sessions.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => loadItems(s.id)}
                      className={cn(
                        "w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all",
                        selectedId === s.id
                          ? "bg-primary/10 text-primary"
                          : "hover:bg-secondary/60 text-foreground"
                      )}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{s.title}</p>
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(s.created_at).toLocaleDateString()}
                          <span className="ml-1">· {s.item_count} items</span>
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/40" />
                    </button>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        {/* Detail view */}
        <Card className="bg-card/50 border-border/40">
          <CardContent className="p-4">
            {!selectedId ? (
              <p className="text-sm text-muted-foreground text-center py-12">
                Select a review session to see its contents
              </p>
            ) : itemsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold">{selectedSession?.title}</h2>
                    {selectedSession?.target_url && (
                      <a
                        href={selectedSession.target_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-primary hover:underline flex items-center gap-1"
                      >
                        <ExternalLink className="h-3 w-3" />
                        {selectedSession.target_url}
                      </a>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteSession(selectedId)}
                      className="h-8 text-xs text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                    </Button>
                  </div>
                </div>

                <div className="space-y-3">
                  {items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-secondary/20 border border-border/20 p-3 space-y-2"
                    >
                      <div className="flex items-start gap-2">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary text-xs font-bold">
                          {idx + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-foreground leading-relaxed">
                            {item.note || (
                              <span className="italic text-muted-foreground">Screenshot only</span>
                            )}
                          </p>
                          {item.page_title && (
                            <p className="text-[10px] text-muted-foreground/50 mt-0.5 truncate">
                              {item.page_title}
                            </p>
                          )}
                        </div>
                      </div>
                      {signedUrls[item.id] && (
                        <img
                          src={signedUrls[item.id]}
                          alt={`Screenshot ${idx + 1}`}
                          className="w-full rounded-lg border border-border/20 max-h-[300px] object-contain bg-black/20"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
