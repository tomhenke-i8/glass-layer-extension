import type { DailyReport } from "@/types/unicoach";
import { Lightbulb, Wrench, Zap } from "lucide-react";
import { Link } from "react-router-dom";

export default function QuickActions({ latestReport }: { latestReport?: DailyReport }) {
  return (
    <div className="space-y-4">
      {/* Latest insights */}
      <div className="rounded-xl border border-border/50 bg-card">
        <div className="border-b border-border/50 px-5 py-4">
          <h3 className="flex items-center gap-2 font-semibold">
            <Lightbulb className="h-4 w-4 text-accent" />
            Latest Insights
          </h3>
        </div>
        <div className="p-5">
          {latestReport ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground line-clamp-4">
                {latestReport.summary?.slice(0, 200)}...
              </p>
              <Link to="/reports" className="text-sm font-medium text-primary hover:underline">
                View full report →
              </Link>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Generate your first daily report to see insights here.
            </p>
          )}
        </div>
      </div>

      {/* Suggested tools */}
      {latestReport && (latestReport.suggested_tools as string[])?.length > 0 && (
        <div className="rounded-xl border border-border/50 bg-card">
          <div className="border-b border-border/50 px-5 py-4">
            <h3 className="flex items-center gap-2 font-semibold">
              <Wrench className="h-4 w-4 text-primary" />
              Suggested Tools
            </h3>
          </div>
          <div className="divide-y divide-border/30">
            {(latestReport.suggested_tools as string[]).slice(0, 3).map((tool, i) => (
              <div key={i} className="px-5 py-3">
                <p className="text-sm">{tool}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Extension link */}
      <Link
        to="/extension"
        className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-5 transition-all hover:border-primary/50 hover:bg-primary/10"
      >
        <Zap className="h-5 w-5 text-primary" />
        <div>
          <p className="text-sm font-semibold">Install Extension</p>
          <p className="text-xs text-muted-foreground">Start coaching on any website</p>
        </div>
      </Link>
    </div>
  );
}
