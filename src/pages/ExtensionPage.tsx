import { Download, Chrome, Puzzle, Zap, Eye, BarChart3, Clock, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useNavigate } from "react-router-dom";

const features = [
  { icon: Eye, label: "Smart Detection", desc: "Analyzes any page and identifies actionable elements" },
  { icon: Zap, label: "Step-by-Step Guide", desc: "AI highlights exactly where to click, type, or navigate" },
  { icon: Puzzle, label: "Visual Overlays", desc: "Arrows, highlights & tooltips rendered directly on the page" },
  { icon: Clock, label: "Session Tracking", desc: "Every guided session is logged for review & improvement" },
  { icon: BarChart3, label: "Daily Reports", desc: "AI analyzes your patterns and suggests automations" },
];

function triggerInstallWalkthrough() {
  window.dispatchEvent(
    new CustomEvent("start-walkthrough", { detail: { walkthroughId: "install-extension" } })
  );
}

export default function ExtensionPage() {
  usePageTitle("Extension");
  const navigate = useNavigate();

  return (
    <div className="space-y-8 animate-slide-up">
      {/* Hero banner — prominent CTA */}
      <div className="rounded-xl border border-primary/30 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-6 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/20">
            <Chrome className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">Glass AI Chrome Extension</h2>
            <p className="text-sm text-muted-foreground">Get AI-powered guidance on any website as you browse</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="lg"
            className="gap-2 font-semibold"
            onClick={triggerInstallWalkthrough}
          >
            <Play className="h-4 w-4" />
            Show Me How
          </Button>
          <Button size="lg" className="gap-2 font-semibold" onClick={() => navigate("/download")}>
            <Download className="h-4 w-4" />
            Download Extension
          </Button>
        </div>
      </div>

      {/* Feature grid */}
      <div>
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">What it does</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.label} className="rounded-xl border border-border/50 bg-card p-5 flex gap-4 items-start">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <f.icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">{f.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* How it works — simplified 3-step */}
      <div className="rounded-xl border border-border/50 bg-card p-6">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">How it works</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-border/50 bg-background p-4">
            <p className="text-sm font-semibold text-primary">1. Describe Your Goal</p>
            <p className="mt-1 text-xs text-muted-foreground">
              "Find my claim history", "Change email settings", "Download all invoices"
            </p>
          </div>
          <div className="rounded-lg border border-border/50 bg-background p-4">
            <p className="text-sm font-semibold text-accent">2. Follow the Guide</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Glass AI highlights elements and shows step-by-step instructions on the page.
            </p>
          </div>
          <div className="rounded-lg border border-border/50 bg-background p-4">
            <p className="text-sm font-semibold text-success">3. Get Smarter</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Daily AI reports analyze your patterns and suggest tools & automations.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom CTA — "Show Me" repeated for users who scroll */}
      <div className="flex items-center justify-center gap-3 py-4">
        <Button
          variant="ghost"
          size="sm"
          className="gap-2 text-primary"
          onClick={triggerInstallWalkthrough}
        >
          <Play className="h-3.5 w-3.5" />
          Walk me through installation
        </Button>
        <span className="text-muted-foreground/40 text-xs">·</span>
        <p className="text-xs text-muted-foreground">
          Works with Chrome, Edge, Brave & Arc
        </p>
      </div>
    </div>
  );
}
