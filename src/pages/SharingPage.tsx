import { useState } from "react";
import { getPublicOrigin } from "@/lib/public-url";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Share2, Link2, QrCode, Copy, ExternalLink } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import QrCodeModal from "@/components/QrCodeModal";

export default function SharingPage() {
  const { user } = useAuth();
  usePageTitle("Sharing");
  const [inviteEmail, setInviteEmail] = useState("");
  const [qrTarget, setQrTarget] = useState<{ url: string; title?: string } | null>(null);

  const { data: sessions = [] } = useQuery({
    queryKey: ["sharing-sessions", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("coaching_sessions")
        .select("id, title, goal, url, created_at, result, completed_steps, total_steps")
        .eq("user_id", user.id)
        .eq("result", "completed")
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  const latestSession = sessions[0];

  const copySessionLink = (sessionId: string) => {
    const link = `${window.location.origin}/sessions/${sessionId}`;
    navigator.clipboard.writeText(link).then(
      () => toast.success("Link copied to clipboard!"),
      () => toast.error("Failed to copy link")
    );
  };

  const copyLatestLink = () => {
    if (!latestSession) {
      toast.error("No completed sessions to share yet");
      return;
    }
    copySessionLink(latestSession.id);
  };

  const openQr = (sessionId?: string, title?: string) => {
    const baseUrl = sessionId
      ? `${window.location.origin}/sessions/${sessionId}`
      : window.location.origin;
    if (!sessionId && !latestSession) {
      toast.error("No completed sessions to share yet");
      return;
    }
    setQrTarget({
      url: sessionId ? baseUrl : `${window.location.origin}/sessions/${latestSession.id}`,
      title: title || latestSession?.title || latestSession?.goal,
    });
  };

  const shareToSocial = () => {
    if (!latestSession) {
      toast.error("No completed sessions to share yet");
      return;
    }
    const url = `${window.location.origin}/sessions/${latestSession.id}`;
    const text = `Check out my Glass AI guided session: ${latestSession.title || latestSession.goal}`;
    if (navigator.share) {
      navigator.share({ title: "Glass AI Session", text, url }).catch(() => {});
    } else {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, "_blank");
    }
  };

  const sendInvite = () => {
    if (!inviteEmail.trim() || !inviteEmail.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }
    const link = `${window.location.origin}/auth?ref=${user?.id?.slice(0, 8)}`;
    navigator.clipboard.writeText(link).then(
      () => {
        toast.success(`Invite link copied! Share it with ${inviteEmail}`);
        setInviteEmail("");
      },
      () => toast.error("Failed to copy invite link")
    );
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          Session <span className="text-primary">Sharing</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Share guided sessions with your team or the community
        </p>
      </div>

      {/* Share actions */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h3 className="text-sm font-semibold text-foreground mb-1">Share Your Latest Session</h3>
        {latestSession && (
          <p className="text-xs text-muted-foreground mb-3 truncate">
            "{latestSession.title || latestSession.goal}"
          </p>
        )}
        <div className="flex gap-3">
          <button
            onClick={copyLatestLink}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
          >
            <Link2 className="w-4 h-4" />
            Copy Link
          </button>
          <button
            onClick={() => openQr()}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-secondary/60 text-secondary-foreground text-sm font-medium hover:bg-secondary transition-colors"
          >
            <QrCode className="w-4 h-4" />
            QR Code
          </button>
          <button
            onClick={shareToSocial}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-secondary/60 text-secondary-foreground text-sm font-medium hover:bg-secondary transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            Social Share
          </button>
        </div>
      </div>

      {/* Completed sessions list */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border/50">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Share2 className="w-4 h-4 text-primary" />
            Your Completed Sessions
          </h3>
        </div>
        {sessions.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-muted-foreground">
            Complete some coaching sessions to share them here.
          </div>
        ) : (
          <div className="divide-y divide-border/30">
            {sessions.map((session) => {
              let hostname = "";
              try { hostname = new URL(session.url).hostname; } catch { hostname = "unknown"; }
              return (
                <div key={session.id} className="px-5 py-4 flex items-center gap-4 hover:bg-secondary/30 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{session.title || session.goal}</p>
                    <p className="text-xs text-muted-foreground">{hostname}</p>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    <p>{session.completed_steps}/{session.total_steps} steps</p>
                  </div>
                  <button
                    onClick={() => openQr(session.id, session.title || session.goal)}
                    className="p-2 rounded-lg hover:bg-secondary/60 transition-colors"
                    title="Show QR code"
                  >
                    <QrCode className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                  <button
                    onClick={() => copySessionLink(session.id)}
                    className="p-2 rounded-lg hover:bg-secondary/60 transition-colors"
                    title="Copy session link"
                  >
                    <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Invite */}
      <div className="rounded-xl border border-primary/30 bg-card p-5">
        <h3 className="text-sm font-semibold text-foreground mb-2">Invite a Friend</h3>
        <p className="text-xs text-muted-foreground mb-3">
          Get 5 bonus sessions when a friend signs up!
        </p>
        <div className="flex gap-2">
          <input
            type="email"
            placeholder="friend@email.com"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendInvite()}
            className="flex-1 px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          <button
            onClick={sendInvite}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
          >
            Send Invite
          </button>
        </div>
      </div>

      {/* QR Modal */}
      {qrTarget && (
        <QrCodeModal
          url={qrTarget.url}
          title={qrTarget.title}
          onClose={() => setQrTarget(null)}
        />
      )}
    </div>
  );
}
