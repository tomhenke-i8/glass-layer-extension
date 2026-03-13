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
  const navigate = useNavigate();

  if (sessions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center space-y-4">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
          <Bot className="w-7 h-7 text-primary" />
        </div>
        <div>
          <h3 className="text-lg font-semibold">No sessions yet</h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto mt-1">
            Sessions are created when you run an agent task or use the browser extension. Try running your first agent!
          </p>
        </div>
        <button
          onClick={() => navigate("/agent")}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity"
        >
          Run Your First Agent
          <ArrowRight className="w-4 h-4" />
        </button>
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
