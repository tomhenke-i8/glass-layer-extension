import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Calendar, Clock, Plus, Send, Edit3, Trash2, Eye,
  CalendarDays, Loader2, CheckCircle2, XCircle
} from "lucide-react";
import { format, isPast, isToday, isTomorrow, addDays, startOfDay } from "date-fns";

const PLATFORMS = [
  { id: "x", label: "X", icon: "𝕏" },
  { id: "linkedin", label: "LinkedIn", icon: "in" },
  { id: "youtube", label: "YouTube", icon: "▶" },
  { id: "facebook", label: "Facebook", icon: "f" },
  { id: "reddit", label: "Reddit", icon: "r/" },
  { id: "threads", label: "Threads", icon: "@" },
  { id: "bluesky", label: "Bluesky", icon: "🦋" },
];

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  scheduled: "bg-blue-500/10 text-blue-500",
  published: "bg-green-500/10 text-green-500",
  failed: "bg-destructive/10 text-destructive",
};

export default function SocialScheduleQueue() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [view, setView] = useState<"queue" | "calendar">("queue");

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["social-posts", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("social_posts")
        .select("*")
        .eq("user_id", user.id)
        .order("scheduled_for", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  const createPost = useMutation({
    mutationFn: async (vals: any) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("social_posts").insert({
        user_id: user.id,
        platform: vals.platform,
        content: vals.content,
        scheduled_for: vals.scheduled_for || null,
        status: vals.scheduled_for ? "scheduled" : "draft",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["social-posts"] });
      setShowCreate(false);
      toast.success("Post created");
    },
    onError: (e) => toast.error(e.message),
  });

  const deletePost = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("social_posts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["social-posts"] });
      toast.success("Post deleted");
    },
  });

  const scheduledPosts = posts.filter(p => p.status === "scheduled" && p.scheduled_for);
  const drafts = posts.filter(p => p.status === "draft");
  const published = posts.filter(p => p.status === "published");

  // Calendar view: group posts by day for next 7 days
  const next7Days = Array.from({ length: 7 }, (_, i) => addDays(startOfDay(new Date()), i));
  const calendarData = next7Days.map(day => ({
    date: day,
    label: isToday(day) ? "Today" : isTomorrow(day) ? "Tomorrow" : format(day, "EEE, MMM d"),
    posts: scheduledPosts.filter(p => {
      const pDate = startOfDay(new Date(p.scheduled_for!));
      return pDate.getTime() === day.getTime();
    }),
  }));

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant={view === "queue" ? "default" : "outline"}
            size="sm"
            onClick={() => setView("queue")}
            className="gap-1.5 text-xs"
          >
            <Clock className="h-3.5 w-3.5" /> Queue
          </Button>
          <Button
            variant={view === "calendar" ? "default" : "outline"}
            size="sm"
            onClick={() => setView("calendar")}
            className="gap-1.5 text-xs"
          >
            <CalendarDays className="h-3.5 w-3.5" /> Calendar
          </Button>
        </div>
        <SchedulePostDialog
          open={showCreate}
          onOpenChange={setShowCreate}
          onSubmit={(v: any) => createPost.mutate(v)}
          isPending={createPost.isPending}
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-foreground">{scheduledPosts.length}</p>
            <p className="text-xs text-muted-foreground">Scheduled</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-foreground">{drafts.length}</p>
            <p className="text-xs text-muted-foreground">Drafts</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 text-center">
            <p className="text-2xl font-bold text-primary">{published.length}</p>
            <p className="text-xs text-muted-foreground">Published</p>
          </CardContent>
        </Card>
      </div>

      {isLoading ? (
        <div className="py-12 text-center"><Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" /></div>
      ) : view === "calendar" ? (
        /* Calendar View */
        <div className="space-y-2">
          {calendarData.map(({ date, label, posts: dayPosts }) => (
            <Card key={date.toISOString()} className={dayPosts.length > 0 ? "border-primary/20" : ""}>
              <CardContent className="p-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-foreground">{label}</p>
                  <span className="text-xs text-muted-foreground">{dayPosts.length} post{dayPosts.length !== 1 ? "s" : ""}</span>
                </div>
                {dayPosts.length === 0 ? (
                  <p className="text-xs text-muted-foreground/60 italic">No posts scheduled</p>
                ) : (
                  <div className="space-y-1.5">
                    {dayPosts.map(post => (
                      <PostCard key={post.id} post={post} onDelete={(id) => deletePost.mutate(id)} />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        /* Queue View */
        <div className="space-y-2">
          {posts.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <Send className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
                <h3 className="font-semibold text-foreground">No scheduled posts</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Schedule your first post or save drafts from Social Copilot.
                </p>
              </CardContent>
            </Card>
          ) : (
            posts.map(post => (
              <PostCard key={post.id} post={post} onDelete={(id) => deletePost.mutate(id)} />
            ))
          )}
        </div>
      )}
    </div>
  );
}

function PostCard({ post, onDelete }: { post: any; onDelete: (id: string) => void }) {
  const platform = PLATFORMS.find(p => p.id === post.platform);
  const isOverdue = post.scheduled_for && isPast(new Date(post.scheduled_for)) && post.status === "scheduled";

  return (
    <div className={cn(
      "flex items-start gap-3 p-3 rounded-lg border transition-colors",
      isOverdue ? "border-destructive/30 bg-destructive/5" : "border-border/50 hover:border-primary/20"
    )}>
      <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center text-xs font-bold shrink-0">
        {platform?.icon || "?"}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <Badge variant="outline" className={STATUS_STYLES[post.status] || ""}>
            {post.status}
          </Badge>
          <span className="text-xs text-muted-foreground capitalize">{platform?.label}</span>
          {post.scheduled_for && (
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {format(new Date(post.scheduled_for), "MMM d, h:mm a")}
            </span>
          )}
        </div>
        <p className="text-sm text-foreground line-clamp-2">{post.content}</p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onDelete(post.id)}
        className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive shrink-0"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

function SchedulePostDialog({ open, onOpenChange, onSubmit, isPending }: any) {
  const [form, setForm] = useState({ platform: "x", content: "", scheduled_for: "" });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5 text-xs">
          <Plus className="h-3.5 w-3.5" /> Schedule Post
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Schedule a Post</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(form);
            setForm({ platform: "x", content: "", scheduled_for: "" });
          }}
        >
          <div>
            <Label>Platform</Label>
            <div className="flex flex-wrap gap-2 mt-1">
              {PLATFORMS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setForm({ ...form, platform: p.id })}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium transition-all border",
                    form.platform === p.id
                      ? "bg-primary/15 border-primary/40 text-primary"
                      : "bg-secondary/40 border-border/50 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {p.icon} {p.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label>Content</Label>
            <Textarea
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              rows={4}
              required
              placeholder="Write your post content..."
              className="resize-none"
            />
          </div>
          <div>
            <Label>Schedule For (optional)</Label>
            <Input
              type="datetime-local"
              value={form.scheduled_for}
              onChange={(e) => setForm({ ...form, scheduled_for: e.target.value })}
            />
            <p className="text-xs text-muted-foreground mt-1">Leave blank to save as draft</p>
          </div>
          <Button type="submit" className="w-full" disabled={isPending || !form.content.trim()}>
            {isPending ? "Creating..." : form.scheduled_for ? "Schedule Post" : "Save as Draft"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
