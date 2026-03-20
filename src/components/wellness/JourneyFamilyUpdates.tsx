import { useState } from "react";
import { getPublicOrigin } from "@/lib/public-url";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Plus, X, Share2, Copy, MessageCircle, Globe, Lock } from "lucide-react";
import { toast } from "sonner";

export function JourneyFamilyUpdates({ personId, userId }: { personId: string; userId: string }) {
  const [showCompose, setShowCompose] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [visibility, setVisibility] = useState<"family" | "public">("family");
  const [expandedComments, setExpandedComments] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [commentName, setCommentName] = useState("");
  const queryClient = useQueryClient();

  const { data: updates = [] } = useQuery({
    queryKey: ["wellness_family_updates", personId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wellness_family_updates")
        .select("*")
        .eq("person_id", personId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: allComments = [] } = useQuery({
    queryKey: ["wellness_family_comments", personId],
    queryFn: async () => {
      const updateIds = updates.map((u: any) => u.id);
      if (updateIds.length === 0) return [];
      const { data, error } = await supabase
        .from("wellness_family_comments")
        .select("*")
        .in("update_id", updateIds)
        .order("created_at");
      if (error) throw error;
      return data;
    },
    enabled: updates.length > 0,
  });

  const postUpdate = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("wellness_family_updates").insert({
        person_id: personId,
        user_id: userId,
        title: title.trim() || null,
        body: body.trim(),
        visibility,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_family_updates"] });
      setTitle(""); setBody(""); setShowCompose(false);
      toast.success("Update posted 💙");
    },
  });

  const addComment = useMutation({
    mutationFn: async (updateId: string) => {
      const { error } = await supabase.from("wellness_family_comments").insert({
        update_id: updateId,
        author_name: commentName.trim() || "Someone",
        body: commentText.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_family_comments"] });
      setCommentText(""); setCommentName("");
      toast.success("Comment added");
    },
  });

  const copyShareLink = (shareToken: string) => {
    const url = `${window.location.origin}/journey-companion/share/${shareToken}`;
    navigator.clipboard.writeText(url);
    toast.success("Share link copied!");
  };

  return (
    <div className="space-y-4">
      {showCompose ? (
        <Card>
          <CardContent className="pt-5 pb-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">Post an Update</h3>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowCompose(false)}><X className="h-4 w-4" /></Button>
            </div>
            <div className="space-y-2">
              <Label className="text-sm">Title (optional)</Label>
              <Input placeholder="e.g. Week 3 Update" value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label className="text-sm">What's new?</Label>
              <Textarea placeholder="Share how you're doing..." value={body} onChange={(e) => setBody(e.target.value)} rows={4} className="resize-none rounded-xl" />
            </div>
            <div className="flex gap-2">
              <Button
                variant={visibility === "family" ? "default" : "outline"}
                size="sm" className="rounded-xl gap-1.5"
                onClick={() => setVisibility("family")}
              >
                <Lock className="h-3.5 w-3.5" /> Family Only
              </Button>
              <Button
                variant={visibility === "public" ? "default" : "outline"}
                size="sm" className="rounded-xl gap-1.5"
                onClick={() => setVisibility("public")}
              >
                <Globe className="h-3.5 w-3.5" /> Public
              </Button>
            </div>
            <Button className="w-full rounded-xl h-11 font-semibold" disabled={!body.trim() || postUpdate.isPending} onClick={() => postUpdate.mutate()}>
              Post Update
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Button variant="outline" className="w-full rounded-xl h-11 font-semibold" onClick={() => setShowCompose(true)}>
          <Plus className="h-4 w-4 mr-1" /> Post an Update
        </Button>
      )}

      {updates.map((update: any) => {
        const comments = allComments.filter((c: any) => c.update_id === update.id);
        const isExpanded = expandedComments === update.id;

        return (
          <Card key={update.id}>
            <CardContent className="pt-5 pb-4 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  {update.title && <h3 className="font-semibold text-foreground">{update.title}</h3>}
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(update.created_at), "MMM d, yyyy 'at' h:mm a")}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge variant="outline" className="text-[10px]">
                    {update.visibility === "public" ? <><Globe className="h-3 w-3 mr-1" /> Public</> : <><Lock className="h-3 w-3 mr-1" /> Family</>}
                  </Badge>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => copyShareLink(update.share_token)}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <p className="text-sm text-foreground/90 whitespace-pre-wrap">{update.body}</p>

              <Button
                variant="ghost" size="sm"
                className="text-xs text-muted-foreground gap-1.5"
                onClick={() => setExpandedComments(isExpanded ? null : update.id)}
              >
                <MessageCircle className="h-3.5 w-3.5" />
                {comments.length} comment{comments.length !== 1 ? "s" : ""}
              </Button>

              {isExpanded && (
                <div className="space-y-3 border-t pt-3">
                  {comments.map((c: any) => (
                    <div key={c.id} className="rounded-lg bg-muted/50 px-3 py-2">
                      <p className="text-xs font-medium text-foreground">{c.author_name}</p>
                      <p className="text-sm text-foreground/80 mt-0.5">{c.body}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">{format(new Date(c.created_at), "MMM d, h:mm a")}</p>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <Input placeholder="Your name" value={commentName} onChange={(e) => setCommentName(e.target.value)} className="rounded-xl flex-shrink-0 w-28" />
                    <Input placeholder="Add a comment..." value={commentText} onChange={(e) => setCommentText(e.target.value)} className="rounded-xl" />
                    <Button size="sm" className="rounded-xl" disabled={!commentText.trim() || addComment.isPending} onClick={() => addComment.mutate(update.id)}>
                      Send
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}

      {updates.length === 0 && !showCompose && (
        <Card className="py-12 text-center">
          <Share2 className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="font-medium text-muted-foreground">No updates yet</p>
          <p className="text-sm text-muted-foreground mt-1">Post an update for family & friends</p>
        </Card>
      )}

      <p className="text-[10px] text-center text-muted-foreground/50">
        Powered by Journey Companion — Glass AI™
      </p>
    </div>
  );
}
