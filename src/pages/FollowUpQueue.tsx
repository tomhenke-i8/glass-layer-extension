import { useState } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, ExternalLink, Clock, Trash2, Brain } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface FollowUp {
  id: string;
  value: string;
  label: string;
  source_url: string;
  source_title: string;
  domain: string;
  field_name: string;
  captured_at: string;
  expires_at: string;
}

type FilterStatus = "all" | "pending" | "resolved";

const FollowUpQueue = () => {
  const [filter, setFilter] = useState<FilterStatus>("all");
  usePageTitle("Follow-ups");
  const queryClient = useQueryClient();

  const { data: followups = [], isLoading } = useQuery({
    queryKey: ["followups"],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("bridge-memory", {
        body: { action: "get_followups", limit: 100 },
      });
      if (error) throw error;
      return (data?.followups || []) as FollowUp[];
    },
  });

  const resolveMutation = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.functions.invoke("bridge-memory", {
        body: { action: "resolve_followup", id },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["followups"] });
      toast.success("Follow-up resolved");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("behavioral_memory")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["followups"] });
      toast.success("Follow-up removed");
    },
  });

  const filtered = followups.filter((f) => {
    if (filter === "pending") return f.field_name !== "resolved";
    if (filter === "resolved") return f.field_name === "resolved";
    return true;
  });

  const pendingCount = followups.filter((f) => f.field_name !== "resolved").length;
  const resolvedCount = followups.filter((f) => f.field_name === "resolved").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Brain className="w-6 h-6 text-primary" />
            Follow-up Queue
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Items saved from right-click → "Save to Second Brain"
          </p>
        </div>
        <div className="flex gap-2">
          {(["all", "pending", "resolved"] as FilterStatus[]).map((s) => (
            <Button
              key={s}
              size="sm"
              variant={filter === s ? "default" : "outline"}
              onClick={() => setFilter(s)}
            >
              {s === "all" && `All (${followups.length})`}
              {s === "pending" && `Pending (${pendingCount})`}
              {s === "resolved" && `Done (${resolvedCount})`}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Brain className="w-12 h-12 mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">No follow-ups yet</p>
          <p className="text-sm mt-1">
            Select text on any page → Right-click → "Save to Second Brain for Follow-up"
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isResolved = item.field_name === "resolved";
            return (
              <div
                key={item.id}
                className={`rounded-xl border p-4 transition-all ${
                  isResolved
                    ? "border-border/50 bg-muted/30 opacity-70"
                    : "border-border bg-card hover:border-primary/30"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm leading-relaxed ${isResolved ? "line-through text-muted-foreground" : "text-foreground"}`}>
                      {item.value}
                    </p>
                    <div className="flex items-center gap-3 mt-2 flex-wrap">
                      {item.source_title && (
                        <a
                          href={item.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-primary hover:underline truncate max-w-[300px]"
                        >
                          <ExternalLink className="w-3 h-3 flex-shrink-0" />
                          {item.source_title}
                        </a>
                      )}
                      {item.domain && (
                        <Badge variant="secondary" className="text-xs">
                          {item.domain}
                        </Badge>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        {format(new Date(item.captured_at), "MMM d, h:mm a")}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {!isResolved && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-primary"
                        onClick={() => resolveMutation.mutate(item.id)}
                        title="Mark as done"
                      >
                        <CheckCircle className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                      onClick={() => deleteMutation.mutate(item.id)}
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default FollowUpQueue;
