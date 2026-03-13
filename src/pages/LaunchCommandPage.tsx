import { useState } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, FileText, Shield, BookOpen, Rocket, CheckCircle2, Circle, Clock, Download, Copy, Check, Terminal, Wrench } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { Textarea } from "@/components/ui/textarea";

const artifacts = [
  {
    title: "Product Brief",
    path: "/docs/product-brief.md",
    description: "Comprehensive product overview, architecture, and positioning",
    icon: BookOpen,
    status: "complete" as const,
  },
  {
    title: "Patent Draft",
    path: "/docs/patent-draft.md",
    description: "Utility patent application draft — 3 independent claims, 6 figures described",
    icon: Shield,
    status: "draft" as const,
  },
  {
    title: "AI Cost Audit",
    path: "/docs/ai-cost-audit.md",
    description: "Model cost analysis and optimization recommendations",
    icon: FileText,
    status: "complete" as const,
  },
  {
    title: "Pricing Strategy",
    path: "/docs/pricing-strategy.md",
    description: "Hybrid billing model — base tiers, add-ons, competitive positioning & unit economics",
    icon: FileText,
    status: "complete" as const,
  },
];

const launchChecklist = [
  { task: "Product brief finalized", done: true },
  { task: "Patent draft sent to attorney", done: false },
  { task: "Prior art search completed", done: false },
  { task: "Chrome Extension store listing submitted", done: false },
  { task: "Waitlist email sequence configured", done: false },
  { task: "Stripe billing plans activated", done: false },
  { task: "Custom domain (innov8.healthcare) verified", done: false },
  { task: "Privacy policy & ToS reviewed by counsel", done: false },
  { task: "Onboarding flow user-tested", done: false },
  { task: "Edge functions load-tested", done: false },
  { task: "RLS policies security-audited", done: false },
  { task: "OG meta tags / social previews verified", done: false },
  { task: "Desktop app (Tauri) signed & notarized", done: false },
  { task: "Analytics & error tracking live", done: false },
  { task: "Beta invite codes generated", done: false },
];

const devResources = [
  {
    title: "Launch Readiness Audit Prompt",
    icon: Terminal,
    description: "Comprehensive audit prompt for any Lovable/AI-built app — paste into any project's chat to get a full P0/P1/P2 audit.",
    content: `Please do a detailed launch-readiness audit of this entire application. Analyze every major module/mode and cover: (1) Code quality — stubs, hardcoded mock data, dead-end functions, TODO comments, unused imports; (2) Security — RLS policies, auth gating, exposed keys, client-side role checks; (3) UI/UX — broken flows, empty states, missing loading/error states, accessibility gaps, non-semantic color classes; (4) Architecture — component duplication, God components, missing data fetching, prop drilling, performance bottlenecks (unvirtualized lists, unnecessary re-renders); (5) Process flows — can a user complete every advertised flow end-to-end without hitting a dead end or placeholder? (6) Data integration — which components show real DB data vs hardcoded values? Categorize findings as P0 (blocks launch), P1 (degrades launch), P2 (post-launch). Propose a fix plan.`,
  },
];

const statusIcon = (status: string) => {
  switch (status) {
    case "complete": return <Badge variant="default" className="bg-emerald-600 text-white">Complete</Badge>;
    case "draft": return <Badge variant="secondary">Draft</Badge>;
    default: return <Badge variant="outline">Planned</Badge>;
  }
};

async function fetchMarkdown(path: string): Promise<string> {
  const res = await fetch(path);
  return res.text();
}

async function copyMarkdown(path: string, title: string) {
  const md = await fetchMarkdown(path);
  await navigator.clipboard.writeText(md);
  toast.success(`${title} copied to clipboard`);
}

async function downloadPdf(path: string, title: string) {
  const md = await fetchMarkdown(path);
  const printWindow = window.open("", "_blank");
  if (!printWindow) return;
  printWindow.document.write(`
    <html><head><title>${title}</title>
    <style>body{font-family:system-ui,sans-serif;max-width:800px;margin:2rem auto;padding:0 1rem;line-height:1.6;white-space:pre-wrap;}</style>
    </head><body>${md}</body></html>
  `);
  printWindow.document.close();
  setTimeout(() => { printWindow.print(); }, 300);
}

export default function LaunchCommandPage() {
  usePageTitle("Launch Command");
  const doneCount = launchChecklist.filter(i => i.done).length;
  const [copied, setCopied] = useState<string | null>(null);

  const handleCopy = async (path: string, title: string) => {
    await copyMarkdown(path, title);
    setCopied(path);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-slide-up">
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <Rocket className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold text-foreground">Launch Command Center</h1>
        </div>
        <p className="text-muted-foreground">Private launch management dashboard — not linked in navigation.</p>
      </div>

      {/* Artifacts */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">Artifacts & Documentation</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {artifacts.map((a) => (
            <Card key={a.path} className="p-5 space-y-3 flex flex-col">
              <div className="flex items-start justify-between">
                <a.icon className="w-5 h-5 text-primary" />
                {statusIcon(a.status)}
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground">{a.title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{a.description}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="gap-1.5 flex-1" asChild>
                  <a href={a.path} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-3.5 h-3.5" />
                    View
                  </a>
                </Button>
                <Button variant="outline" size="sm" className="gap-1.5" onClick={() => handleCopy(a.path, a.title)}>
                  {copied === a.path ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                </Button>
                <Button variant="outline" size="sm" className="gap-1.5" onClick={() => downloadPdf(a.path, a.title)}>
                  <Download className="w-3.5 h-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Launch Checklist */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-foreground">Launch Checklist</h2>
          <span className="text-sm text-muted-foreground">{doneCount}/{launchChecklist.length} complete</span>
        </div>
        <Card className="p-5">
          <div className="space-y-3">
            {launchChecklist.map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                {item.done
                  ? <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  : <Circle className="w-5 h-5 text-muted-foreground/40 shrink-0" />
                }
                <span className={`text-sm ${item.done ? "text-muted-foreground line-through" : "text-foreground"}`}>
                  {item.task}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* Quick Stats */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">Platform Stats</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "DB Tables", value: "32" },
            { label: "Edge Functions", value: "30+" },
            { label: "Task Templates", value: "80+" },
            { label: "Agent Skills", value: "42+" },
          ].map((s) => (
            <Card key={s.label} className="p-4 text-center">
              <div className="text-2xl font-bold text-primary">{s.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
            </Card>
          ))}
        </div>
      </section>

      {/* Dev Resources */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Wrench className="w-5 h-5 text-primary" />
          <h2 className="text-xl font-semibold text-foreground">Dev Resources</h2>
        </div>
        <div className="space-y-4">
          {devResources.map((r) => (
            <Card key={r.title} className="p-5 space-y-3">
              <div className="flex items-center gap-3">
                <r.icon className="w-5 h-5 text-primary shrink-0" />
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">{r.title}</h3>
                  <p className="text-sm text-muted-foreground">{r.description}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 shrink-0"
                  onClick={() => {
                    navigator.clipboard.writeText(r.content);
                    setCopied(r.title);
                    toast.success("Prompt copied to clipboard");
                    setTimeout(() => setCopied(null), 2000);
                  }}
                >
                  {copied === r.title ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy
                </Button>
              </div>
              <Textarea
                readOnly
                value={r.content}
                className="text-xs font-mono bg-muted/50 resize-none"
                rows={4}
              />
            </Card>
          ))}
        </div>
      </section>

      <p className="text-xs text-muted-foreground/50 text-center pb-8">
        <Clock className="w-3 h-3 inline mr-1" />
        This page is only accessible via direct URL. It is not linked in the sidebar or any navigation.
      </p>
    </div>
  );
}
