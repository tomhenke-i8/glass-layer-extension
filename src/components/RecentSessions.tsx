import type { SessionLog } from "@/types/glassai";
import { ExternalLink, CheckCircle, XCircle, Clock, MessageCircle, Bot, ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

const statusIcons = {
  completed: <CheckCircle className="h-4 w-4 text-success" />,
  partial: <Clock className="h-4 w-4 text-warning" />,
  failed: <XCircle className="h-4 w-4 text-destructive" />,
  cancelled: <XCircle className="h-4 w-4 text-muted-foreground" />,
  in_progress: <Clock className="h-4 w-4 text-primary" />,
  chat: <MessageCircle className="h-4 w-4 text-primary" />,
};

export default function RecentSessions({ sessions }: { sessions: SessionLog[] }) {
  if (sessions.length === 0) {
    return (
      <div className="rounded-xl border border-border/50 bg-card p-8 text-center">
        <p className="text-muted-foreground">No sessions yet. Install the extension to get started!</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border/50 bg-card">
      <div className="border-b border-border/50 px-5 py-4">
        <h3 className="font-semibold">Recent Sessions</h3>
      </div>
      <div className="divide-y divide-border/30">
        {sessions.map((s) => (
          <Link key={s.id} to={s.id ? `/sessions/${s.id}` : "#"} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-secondary/30">
            {statusIcons[s.result] || statusIcons.in_progress}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{s.goal}</p>
              <p className="truncate text-xs text-muted-foreground">
                {s.title || s.url}
              </p>
            </div>
            <div className="text-right text-xs text-muted-foreground">
              <p>{s.completed_steps}/{s.total_steps} steps</p>
              <p>{s.created_at ? new Date(s.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</p>
            </div>
            {s.url && (
              <span onClick={(e) => { e.preventDefault(); window.open(s.url, "_blank"); }} className="text-muted-foreground hover:text-primary cursor-pointer">
                <ExternalLink className="h-3.5 w-3.5" />
              </span>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
