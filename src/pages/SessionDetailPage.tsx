import { useParams, Link } from "react-router-dom";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, ExternalLink, CheckCircle, XCircle, Clock, MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { SessionLog, GuidanceStep } from "@/types/glassai";

const statusConfig: Record<string, { icon: React.ReactNode; label: string; color: string }> = {
  completed: { icon: <CheckCircle className="h-5 w-5" />, label: "Completed", color: "text-success" },
  partial: { icon: <Clock className="h-5 w-5" />, label: "Partial", color: "text-warning" },
  failed: { icon: <XCircle className="h-5 w-5" />, label: "Failed", color: "text-destructive" },
  cancelled: { icon: <XCircle className="h-5 w-5" />, label: "Cancelled", color: "text-muted-foreground" },
  in_progress: { icon: <Clock className="h-5 w-5" />, label: "In Progress", color: "text-primary" },
  chat: { icon: <MessageCircle className="h-5 w-5" />, label: "Chat", color: "text-primary" },
};

function formatDuration(seconds?: number): string {
  if (!seconds) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export default function SessionDetailPage() {
  const { id } = useParams<{ id: string }>();
  usePageTitle("Session Detail");

  const { data: session, isLoading } = useQuery({
    queryKey: ["session", id],
    queryFn: async (): Promise<SessionLog | null> => {
      if (!id) return null;
      const { data, error } = await supabase
        .from("coaching_sessions")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as unknown as SessionLog;
    },
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-2xl animate-slide-up">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-60 w-full" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Session not found.</p>
        <Link to="/sessions" className="text-primary text-sm mt-2 inline-block hover:underline">← Back to sessions</Link>
      </div>
    );
  }

  const status = statusConfig[session.result] || statusConfig.in_progress;
  const steps = (session.steps_json || []) as GuidanceStep[];

  return (
    <div className="space-y-6 max-w-2xl animate-slide-up">
      {/* Back link */}
      <Link to="/sessions" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to sessions
      </Link>

      {/* Header */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold text-foreground truncate">{session.goal}</h1>
            {session.title && <p className="text-sm text-muted-foreground mt-1">{session.title}</p>}
          </div>
          <div className={`flex items-center gap-1.5 shrink-0 ${status.color}`}>
            {status.icon}
            <span className="text-sm font-medium">{status.label}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          {session.created_at && (
            <span>{new Date(session.created_at).toLocaleString()}</span>
          )}
          <span>•</span>
          <span>{session.completed_steps}/{session.total_steps} steps</span>
          <span>•</span>
          <span>{formatDuration(session.duration_seconds)}</span>
        </div>

        {session.url && (
          <a href={session.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
            <ExternalLink className="w-3.5 h-3.5" />
            {session.url}
          </a>
        )}

        {session.tags && session.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {session.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-[10px]">{tag}</Badge>
            ))}
          </div>
        )}
      </div>

      {/* Steps */}
      {steps.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-sm font-semibold text-foreground mb-4">Steps ({steps.length})</h2>
          <ol className="space-y-3">
            {steps.map((step, i) => {
              const done = i < session.completed_steps;
              return (
                <li key={i} className="flex items-start gap-3">
                  <div className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs font-medium ${
                    done ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                  }`}>
                    {done ? "✓" : i + 1}
                  </div>
                  <div className="min-w-0">
                    <p className={`text-sm ${done ? "text-foreground" : "text-muted-foreground"}`}>
                      {step.description}
                    </p>
                    {step.targetText && (
                      <p className="text-[11px] text-muted-foreground/70 mt-0.5">
                        Target: <code className="bg-secondary/50 px-1 rounded">{step.targetText}</code>
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
