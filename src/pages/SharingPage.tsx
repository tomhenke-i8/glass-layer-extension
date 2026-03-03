import { Share2, Link2, QrCode, Copy, ExternalLink } from "lucide-react";

const sharedGuides = [
  { id: "1", title: "Reset GitHub Password", views: 42, shares: 12, site: "github.com" },
  { id: "2", title: "Export Google Sheets Data", views: 28, shares: 7, site: "sheets.google.com" },
  { id: "3", title: "Set Up AWS Billing Alerts", views: 15, shares: 3, site: "aws.amazon.com" },
];

export default function SharingPage() {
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
        <h3 className="text-sm font-semibold text-foreground mb-3">Share Your Latest Session</h3>
        <div className="flex gap-3">
          <button className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors">
            <Link2 className="w-4 h-4" />
            Copy Link
          </button>
          <button className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-secondary/60 text-secondary-foreground text-sm font-medium hover:bg-secondary transition-colors">
            <QrCode className="w-4 h-4" />
            QR Code
          </button>
          <button className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-secondary/60 text-secondary-foreground text-sm font-medium hover:bg-secondary transition-colors">
            <ExternalLink className="w-4 h-4" />
            Social Share
          </button>
        </div>
      </div>

      {/* Shared guides */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border/50">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Share2 className="w-4 h-4 text-primary" />
            Your Shared Guides
          </h3>
        </div>
        <div className="divide-y divide-border/30">
          {sharedGuides.map((guide) => (
            <div key={guide.id} className="px-5 py-4 flex items-center gap-4 hover:bg-secondary/30 transition-colors">
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">{guide.title}</p>
                <p className="text-xs text-muted-foreground">{guide.site}</p>
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <p>{guide.views} views</p>
                <p>{guide.shares} shares</p>
              </div>
              <button className="p-2 rounded-lg hover:bg-secondary/60 transition-colors">
                <Copy className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            </div>
          ))}
        </div>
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
            className="flex-1 px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          <button className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors">
            Send Invite
          </button>
        </div>
      </div>
    </div>
  );
}
