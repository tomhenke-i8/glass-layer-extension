/**
 * EngagementAnalytics — Track which generated replies drove engagement.
 * Allows logging posted replies with engagement metrics.
 */
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  BarChart3, ThumbsUp, MessageCircle, Repeat2, Eye, Plus,
  TrendingUp, Loader2, Trash2, ArrowUpRight,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

const PLATFORMS = [
  { id: "x", label: "X", icon: "𝕏" },
  { id: "linkedin", label: "LinkedIn", icon: "in" },
  { id: "youtube", label: "YouTube", icon: "▶" },
  { id: "reddit", label: "Reddit", icon: "r/" },
];

export default function EngagementAnalytics() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);

  const { data: analytics = [], isLoading } = useQuery({
    queryKey: ["social_reply_analytics", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("social_reply_analytics" as any)
        .select("*")
        .eq("user_id", user.id)
        .order("posted_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as any[];
    },
    enabled: !!user,
  });

  const deleteEntry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("social_reply_analytics" as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["social_reply_analytics"] });
      toast({ title: "Entry removed" });
    },
  });

  // Summary stats
  const totalLikes = analytics.reduce((s: number, a: any) => s + (a.likes || 0), 0);
  const totalComments = analytics.reduce((s: number, a: any) => s + (a.comments || 0), 0);
  const totalReposts = analytics.reduce((s: number, a: any) => s + (a.reposts || 0), 0);
  const totalImpressions = analytics.reduce((s: number, a: any) => s + (a.impressions || 0), 0);
  const topTone = analytics.length > 0
    ? Object.entries(
        analytics.reduce((acc: Record<string, number>, a: any) => {
          const t = a.tone || "unknown";
          acc[t] = (acc[t] || 0) + (a.likes || 0) + (a.comments || 0) + (a.reposts || 0);
          return acc;
        }, {} as Record<string, number>)
      ).sort((a, b) => (b[1] as number) - (a[1] as number))[0]?.[0] || "—"
    : "—";

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <StatCard icon={<ThumbsUp className="h-4 w-4" />} label="Likes" value={totalLikes} />
        <StatCard icon={<MessageCircle className="h-4 w-4" />} label="Comments" value={totalComments} />
        <StatCard icon={<Repeat2 className="h-4 w-4" />} label="Reposts" value={totalReposts} />
        <StatCard icon={<Eye className="h-4 w-4" />} label="Impressions" value={totalImpressions} />
        <StatCard icon={<TrendingUp className="h-4 w-4" />} label="Best Tone" value={topTone} isText />
      </div>

      {/* Add tracking entry */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {analytics.length} tracked {analytics.length === 1 ? "reply" : "replies"}
        </p>
        <AddTrackingDialog open={showAdd} onOpenChange={setShowAdd} />
      </div>

      {/* Entries */}
      {isLoading ? (
        <div className="py-8 text-center"><Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" /></div>
      ) : analytics.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <BarChart3 className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
            <h3 className="font-semibold text-foreground">No engagement data yet</h3>
            <p className="text-sm text-muted-foreground mt-1">
              After posting a generated reply, track its engagement here to learn which tones and contexts perform best.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {analytics.map((a: any) => {
            const plat = PLATFORMS.find(p => p.id === a.platform);
            const totalEngagement = (a.likes || 0) + (a.comments || 0) + (a.reposts || 0);
            return (
              <Card key={a.id} className="border-border/50 hover:border-primary/20 transition-colors">
                <CardContent className="p-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center text-xs font-bold shrink-0">
                      {plat?.icon || "?"}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {a.tone && <Badge variant="outline" className="text-[10px]">{a.tone}</Badge>}
                        {a.context_name && <Badge variant="secondary" className="text-[10px]">{a.context_name}</Badge>}
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(a.posted_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm text-foreground line-clamp-2">{a.reply_text}</p>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><ThumbsUp className="h-3 w-3" /> {a.likes || 0}</span>
                        <span className="flex items-center gap-1"><MessageCircle className="h-3 w-3" /> {a.comments || 0}</span>
                        <span className="flex items-center gap-1"><Repeat2 className="h-3 w-3" /> {a.reposts || 0}</span>
                        <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {a.impressions || 0}</span>
                        {a.post_url && (
                          <a href={a.post_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-0.5">
                            <ArrowUpRight className="h-3 w-3" /> View
                          </a>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost" size="sm"
                      onClick={() => deleteEntry.mutate(a.id)}
                      className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, isText }: { icon: React.ReactNode; label: string; value: number | string; isText?: boolean }) {
  return (
    <Card>
      <CardContent className="p-3 text-center space-y-1">
        <div className="flex items-center justify-center text-muted-foreground">{icon}</div>
        <p className={cn("font-bold text-foreground", isText ? "text-sm capitalize" : "text-xl")}>{value}</p>
        <p className="text-[10px] text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}

function AddTrackingDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    platform: "x", reply_text: "", post_url: "", tone: "", context_name: "",
    likes: 0, comments: 0, reposts: 0, impressions: 0, notes: "",
  });

  const addEntry = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("social_reply_analytics" as any).insert({
        user_id: user.id,
        ...form,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["social_reply_analytics"] });
      onOpenChange(false);
      setForm({ platform: "x", reply_text: "", post_url: "", tone: "", context_name: "", likes: 0, comments: 0, reposts: 0, impressions: 0, notes: "" });
      toast({ title: "Engagement tracked" });
    },
    onError: (e: any) => toast({ title: "Failed", description: e.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5 text-xs"><Plus className="h-3.5 w-3.5" /> Track Reply</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Track Reply Engagement</DialogTitle></DialogHeader>
        <form className="space-y-3" onSubmit={e => { e.preventDefault(); addEntry.mutate(); }}>
          <div>
            <Label>Platform</Label>
            <div className="flex gap-2 mt-1">
              {PLATFORMS.map(p => (
                <button key={p.id} type="button" onClick={() => setForm({ ...form, platform: p.id })}
                  className={cn("px-3 py-1.5 rounded-lg text-xs font-medium border",
                    form.platform === p.id ? "bg-primary/15 border-primary/40 text-primary" : "bg-secondary/40 border-border/50 text-muted-foreground hover:text-foreground"
                  )}>{p.icon} {p.label}</button>
              ))}
            </div>
          </div>
          <div><Label>Reply Text</Label><Textarea value={form.reply_text} onChange={e => setForm({ ...form, reply_text: e.target.value })} rows={3} required /></div>
          <div><Label>Post URL (optional)</Label><Input value={form.post_url} onChange={e => setForm({ ...form, post_url: e.target.value })} placeholder="https://x.com/..." /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Tone</Label><Input value={form.tone} onChange={e => setForm({ ...form, tone: e.target.value })} placeholder="e.g. founder-with-receipts" /></div>
            <div><Label>Context Used</Label><Input value={form.context_name} onChange={e => setForm({ ...form, context_name: e.target.value })} placeholder="e.g. Glass AI Business" /></div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <div><Label>Likes</Label><Input type="number" value={form.likes} onChange={e => setForm({ ...form, likes: +e.target.value })} min={0} /></div>
            <div><Label>Comments</Label><Input type="number" value={form.comments} onChange={e => setForm({ ...form, comments: +e.target.value })} min={0} /></div>
            <div><Label>Reposts</Label><Input type="number" value={form.reposts} onChange={e => setForm({ ...form, reposts: +e.target.value })} min={0} /></div>
            <div><Label>Impressions</Label><Input type="number" value={form.impressions} onChange={e => setForm({ ...form, impressions: +e.target.value })} min={0} /></div>
          </div>
          <div><Label>Notes</Label><Input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="What worked, what didn't..." /></div>
          <Button type="submit" className="w-full" disabled={addEntry.isPending || !form.reply_text.trim()}>
            {addEntry.isPending ? "Saving..." : "Track This Reply"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
