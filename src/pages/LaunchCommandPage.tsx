import { useState } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ExternalLink, FileText, BookOpen, Rocket, CheckCircle2, Circle, Clock, Download, Copy, Check, Terminal, Wrench, Megaphone, TrendingUp, Lightbulb, ShieldCheck, Lock, BarChart3, ListChecks, Eye, Briefcase } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { Textarea } from "@/components/ui/textarea";
import ViralLaunchPlanner from "@/components/launch/ViralLaunchPlanner";
import DynamicLaunchChecklist from "@/components/launch/DynamicLaunchChecklist";
import { marked } from "marked";
import { supabase } from "@/integrations/supabase/client";
import DocViewer from "@/components/DocViewer";

interface ArtifactItem {
  title: string;
  description: string;
  icon: React.ElementType;
  status: "complete" | "in-progress" | "pending";
  storagePath: string;
}

const artifacts: ArtifactItem[] = [
  {
    title: "Patent Application (UNIFIED)",
    storagePath: "patent/Patent_Application_UNIFIED.pdf",
    description: "52 claims, 27 sections — provisional patent application (auth-protected)",
    icon: ShieldCheck,
    status: "complete",
  },
  {
    title: "Glass AI Executive Strategic Brief v4",
    storagePath: "artifacts/Glass-AI-Executive-Strategic-Brief-v4.pdf",
    description: "Executive strategic brief — latest version",
    icon: Briefcase,
    status: "complete",
  },
  {
    title: "Glass Layer Product Overview v4",
    storagePath: "artifacts/Glass-Layer-Product-Overview-v4.pdf",
    description: "Glass Layer product overview for investors and partners",
    icon: BookOpen,
    status: "complete",
  },
  {
    title: "Glass AI Follow-Up Email v4",
    storagePath: "artifacts/Glass-AI-Follow-Up-Email-v4.pdf",
    description: "Investor follow-up email template — latest version",
    icon: FileText,
    status: "complete",
  },
  {
    title: "Glass AI Investor Intro Email v4",
    storagePath: "artifacts/Glass-AI-Investor-Intro-Email-v4.pdf",
    description: "Investor intro email template — latest version",
    icon: FileText,
    status: "complete",
  },
  {
    title: "Virality Marketing Plan",
    storagePath: "artifacts/virality-marketing-plan.md",
    description: "Dual viral vectors, influencer scripts, day-by-day execution plan",
    icon: TrendingUp,
    status: "complete",
  },
  {
    title: "Product Brief",
    storagePath: "artifacts/product-brief.md",
    description: "Comprehensive product overview, architecture, and positioning",
    icon: BookOpen,
    status: "complete",
  },
  {
    title: "Pricing Strategy",
    storagePath: "artifacts/pricing-strategy.md",
    description: "Hybrid billing model — base tiers, add-ons, competitive positioning",
    icon: FileText,
    status: "complete",
  },
  {
    title: "Website Audit Report",
    storagePath: "artifacts/website-audit-glass-ai.md",
    description: "Self-audit of Glass AI web presence",
    icon: FileText,
    status: "complete",
  },
  {
    title: "Hype Cycle Assessment",
    storagePath: "artifacts/hype-cycle-assessment.md",
    description: "Honest beta readiness assessment — what works, what's simulated, what's next",
    icon: Lightbulb,
    status: "complete",
  },
  {
    title: "Risk Mitigation Strategy",
    storagePath: "artifacts/risk-mitigation-strategy.md",
    description: "High-risk challenge playbook — execution reliability, acquisition, retention",
    icon: ShieldCheck,
    status: "complete",
  },
  {
    title: "Sample Influencer Report — Matt Wolfe",
    storagePath: "artifacts/sample-influencer-report-matt-wolfe.md",
    description: "Revenue-leak audit template — $27K–$48K/mo opportunity identified",
    icon: BarChart3,
    status: "complete",
  },
  {
    title: "Influencer Outreach Templates",
    storagePath: "artifacts/influencer-outreach-template.md",
    description: "OpenClaw-first narrative — tech & non-tech variants, follow-up sequence",
    icon: Megaphone,
    status: "complete",
  },
  {
    title: "Deal Room & Investor Overview",
    storagePath: "artifacts/deal-room-investor-overview.md",
    description: "Consolidated vision, SWOT, market sizing, financial projections, and technical moats",
    icon: TrendingUp,
    status: "complete",
  },
  {
    title: "Strategic Analysis (March 2026)",
    storagePath: "artifacts/strategic-analysis-march-2026.md",
    description: "5-year proforma, market analysis, low/mid/high growth scenarios",
    icon: BarChart3,
    status: "complete",
  },
  {
    title: "Glass Layer 21 Revenue Engines",
    storagePath: "artifacts/Glass-Layer-21-Revenue-Engines.docx",
    description: "Revenue engine breakdown across the ecosystem",
    icon: TrendingUp,
    status: "complete",
  },
];
const launchChecklist = [
  { task: "Product brief finalized", done: true },
  { task: "Provisional patent filed (Patent Pending)", done: false, priority: "critical" },
  { task: "Patent draft sent to attorney", done: false },
  { task: "Prior art search completed", done: true },
  { task: "Chrome Extension store listing submitted", done: true, note: "In review — check Chrome Developer Dashboard" },
  { task: "Landing page live at glassai.dev", done: true },
  { task: "Pricing strategy & tiers documented", done: true },
  { task: "AI cost audit completed", done: true },
  { task: "Virality marketing plan documented", done: true },
  { task: "Financial pro forma completed", done: true },
  { task: "Marketplace seeded with 3+ templates", done: true },
  { task: "Workflow presets configured", done: true },
  { task: "Creator Audit agent task (scalable per-creator reports)", done: true, note: "creator-audit edge fn → Firecrawl + Gemini Flash → micro-site" },
  { task: "Influencer audit reports generated (50)", done: false, priority: "high" },
  { task: "Email infrastructure tested end-to-end", done: false, priority: "high" },
  { task: "Stripe billing plans activated", done: true, note: "Starter $29, Pro $59, Turnkey $99 — live in Stripe" },
  { task: "Privacy policy & ToS pages live", done: true },
  { task: "Onboarding flow user-tested", done: false },
  { task: "Patent Pending notice on website", done: true },
  { task: "Product specs page published", done: true, note: "/specs — architecture, capabilities, differentiators" },
  { task: "Support chat-to-ticket system live", done: true, note: "Auto-ticketing via /support — bugs, features, support" },
  { task: "OG meta tags / social previews verified", done: false },
  { task: "Desktop app (Tauri) signed & notarized", done: false },
  { task: "Demo video on landing page", done: false },
  { task: "Influencer outreach templates finalized", done: true, note: "Tech & non-tech variants with OpenClaw-first narrative" },
  { task: "50 influencer targets scored & reports ready", done: false },
  { task: "Co-Creation → real AI generation wired", done: true, note: "generate-micro-site edge fn + Glass AI" },
  { task: "Shareable micro-site viral loop (/s/:slug)", done: true, note: "Public route, view counting, share buttons" },
  { task: "Capability cascade mid-flow reveals", done: true, note: "8 contextual reveals triggered by user actions" },
  { task: "Query tracker for marketplace taskisizing", done: true, note: "popular_queries table + chat integration" },
];

const devResources = [
  {
    title: "Launch Readiness Audit",
    icon: Terminal,
    description: "Comprehensive P0/P1/P2 audit — paste into any AI-built app's chat.",
    content: `Please do a detailed launch-readiness audit of this entire application. Analyze every major module/mode and cover: (1) Code quality — stubs, hardcoded mock data, dead-end functions, TODO comments, unused imports; (2) Security — RLS policies, auth gating, exposed keys, client-side role checks; (3) UI/UX — broken flows, empty states, missing loading/error states, accessibility gaps, non-semantic color classes; (4) Architecture — component duplication, God components, missing data fetching, prop drilling, performance bottlenecks (unvirtualized lists, unnecessary re-renders); (5) Process flows — can a user complete every advertised flow end-to-end without hitting a dead end or placeholder? (6) Data integration — which components show real DB data vs hardcoded values? Categorize findings as P0 (blocks launch), P1 (degrades launch), P2 (post-launch). Propose a fix plan.`,
  },
  {
    title: "End-to-End Flow Testing",
    icon: Terminal,
    description: "Verify every user journey completes without dead ends.",
    content: `Test every critical user flow end-to-end in this application. For each flow: (1) Sign up as a new user — does email verification work? Does onboarding complete? (2) Core action loop — can the user perform the app's primary value action and see results persisted? (3) Settings & profile — can users update their info, change preferences, and see changes reflected? (4) Billing/upgrade — does the subscription flow work? Can users upgrade, downgrade, cancel? (5) Error recovery — what happens if the user loses network mid-action, refreshes during a save, or submits invalid data? (6) Logout & re-login — is session state preserved correctly? For each flow, report: ✅ works, ⚠️ partial (explain gap), ❌ broken (explain failure). Include screenshots or step descriptions.`,
  },
  {
    title: "Security & Auth Hardening",
    icon: ShieldCheck,
    description: "Check RLS, auth edge cases, input sanitization, and data isolation.",
    content: `Perform a security audit of this application: (1) RLS policies — review every table's Row Level Security. Are there tables with RLS disabled? Can user A access user B's data? Test by querying with different user contexts. (2) Auth edge cases — test expired tokens, password reset flow, double-submit on forms, session fixation. Does the app handle auth errors gracefully? (3) Input sanitization — check for XSS vectors in user-generated content, oversized payloads, SQL injection in search/filter inputs. (4) API exposure — are any edge functions callable without auth? Are there endpoints that return more data than the client needs? (5) Client-side secrets — scan for hardcoded API keys, service role keys, or admin credentials in client code or localStorage. (6) Role-based access — are admin/moderator features properly gated server-side, not just hidden in the UI? Report each finding with severity (Critical/High/Medium/Low) and a specific fix.`,
  },
  {
    title: "Cross-Browser & Responsive QA",
    icon: Terminal,
    description: "Test across browsers, devices, and viewport sizes.",
    content: `Perform a cross-browser and responsive QA audit: (1) Check all pages render correctly at these breakpoints: 320px (small phone), 375px (iPhone), 768px (tablet), 1024px (laptop), 1440px (desktop), 1920px (large monitor). (2) Verify touch targets are ≥44px on mobile. (3) Check for horizontal scroll issues, text overflow, truncated content, and overlapping elements at each breakpoint. (4) Test navigation — does the mobile menu work? Do dropdowns/modals position correctly on small screens? (5) Check images — are they responsive? Do they have proper aspect ratios? Are there missing alt texts? (6) Test dark mode — do all components render correctly in both light and dark themes? Are there any hardcoded colors bypassing the design system? List each issue with the affected breakpoint/browser and severity.`,
  },
  {
    title: "Performance & Load Audit",
    icon: Terminal,
    description: "Identify bottlenecks, unoptimized queries, and rendering issues.",
    content: `Audit this application for performance issues: (1) Bundle size — are there large dependencies that could be lazy-loaded or replaced? Check for unused imports and dead code. (2) Rendering — identify components that re-render unnecessarily. Are lists virtualized for large datasets? Are expensive computations memoized? (3) Data fetching — are there waterfall queries that could be parallelized? Are responses cached where appropriate? Is there pagination for large collections? (4) Images & assets — are images optimized? Are they lazy-loaded below the fold? Are there missing width/height attributes causing layout shift? (5) Database queries — are there N+1 query patterns? Missing indexes on frequently queried columns? Queries without limits? (6) Edge functions — what are the cold start times? Are there functions doing work that could be done client-side? Report each finding with estimated impact (High/Medium/Low) and a specific optimization.`,
  },
  {
    title: "Accessibility (a11y) Audit",
    icon: Terminal,
    description: "WCAG compliance, screen reader support, keyboard navigation.",
    content: `Perform an accessibility audit against WCAG 2.1 AA standards: (1) Keyboard navigation — can every interactive element be reached and activated via keyboard alone? Is there a visible focus indicator? Is the tab order logical? (2) Screen reader — do all images have meaningful alt text? Are form inputs properly labeled? Are ARIA roles and landmarks used correctly? (3) Color contrast — do all text/background combinations meet 4.5:1 ratio (normal text) and 3:1 (large text)? Test in both light and dark modes. (4) Forms — do validation errors announce to screen readers? Are required fields indicated both visually and programmatically? (5) Dynamic content — do modals trap focus correctly? Are toast notifications announced? Do loading states communicate to assistive tech? (6) Semantic HTML — are headings in proper hierarchy? Are lists, tables, and navigation using correct elements? Report each issue with WCAG criterion reference and fix recommendation.`,
  },
  {
    title: "Monitoring & Launch-Day Ops",
    icon: Wrench,
    description: "Error tracking, analytics, rollback plan, and support readiness.",
    content: `Prepare a launch-day operations checklist: (1) Error tracking — is there error monitoring (e.g., Sentry or equivalent) configured? Are unhandled promise rejections and React error boundaries catching failures? Test by triggering an intentional error. (2) Analytics — are key events being tracked? Verify: sign-up, onboarding completion, core action, upgrade, churn. Are events actually firing to the analytics backend? (3) Uptime monitoring — is there a health check endpoint? Is external monitoring configured to alert on downtime? (4) Database — are backups configured? Can you actually restore from a backup? What's the RPO/RTO? (5) Rollback plan — document exactly how to revert to the previous version if the launch fails. Include: code rollback steps, database migration rollback, feature flag kill switches. (6) Support readiness — is there a support channel (email, chat, Discord)? Are common error messages user-friendly? Is there a status page? Create a runbook for the top 5 most likely launch-day incidents.`,
  },
  {
    title: "Legal & Compliance Check",
    icon: ShieldCheck,
    description: "Privacy policy, ToS, GDPR, data deletion, and cookie consent.",
    content: `Audit the application for legal and compliance readiness: (1) Privacy policy — is it linked from the footer/settings? Does it accurately describe data collection, storage, third-party sharing, and user rights? (2) Terms of Service — are they accessible before sign-up? Do they cover liability, acceptable use, and termination? (3) Cookie/tracking consent — if using analytics or third-party scripts, is there a consent banner for EU users? Does the app respect "Do Not Track"? (4) Data deletion — can users request account deletion? Does deletion cascade to all user data including backups and third-party integrations? (5) Data portability — can users export their data in a standard format (JSON/CSV)? (6) Industry compliance — if handling health data (HIPAA), financial data (PCI), or children's data (COPPA), are the required safeguards in place? List each gap with regulatory reference and recommended action.`,
  },
];

const statusIcon = (status: string) => {
  switch (status) {
    case "complete": return <Badge variant="default" className="bg-success text-white">Complete</Badge>;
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

async function downloadProtectedFile(storagePath: string, title: string) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    toast.error("You must be logged in to download this document");
    return;
  }
  toast.info(`Downloading ${title}...`);
  const { data, error } = await supabase.storage
    .from("sensitive-docs")
    .download(storagePath);
  if (error || !data) {
    toast.error(`Download failed: ${error?.message || "Unknown error"}`);
    return;
  }
  const url = URL.createObjectURL(data);
  const a = document.createElement("a");
  a.href = url;
  a.download = storagePath.split("/").pop() || "document.pdf";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast.success(`${title} downloaded`);
}

async function downloadPdf(path: string, title: string) {
  toast.info(`Generating PDF for ${title}...`);
  const md = await fetchMarkdown(path);
  const htmlContent = await marked.parse(md);
  const fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title>
<style>
@page{margin:.75in;size:letter}
body{font-family:Georgia,'Times New Roman',serif;max-width:7in;margin:0 auto;padding:.5in 0;line-height:1.65;color:#1a1a1a;font-size:11pt}
h1{font-size:22pt;font-weight:700;margin-top:0;border-bottom:2px solid #7c3aed;padding-bottom:8px}
h2{font-size:16pt;font-weight:600;margin-top:28px;color:#4c1d95}
h3{font-size:13pt;font-weight:600;margin-top:20px}
p{margin:8px 0}
table{border-collapse:collapse;width:100%;margin:12px 0;font-size:10pt}
th,td{border:1px solid #d1d5db;padding:6px 10px;text-align:left}
th{background:#f3f0ff;font-weight:600;color:#4c1d95}
tr:nth-child(even){background:#faf9ff}
code{background:#f3f4f6;padding:1px 4px;border-radius:3px;font-size:10pt}
pre{background:#f3f4f6;padding:12px;border-radius:6px;overflow-x:auto;font-size:9pt}
blockquote{border-left:3px solid #7c3aed;margin:12px 0;padding:8px 16px;color:#4c1d95;background:#f5f3ff}
ul,ol{padding-left:24px}
li{margin:4px 0}
hr{border:none;border-top:1px solid #e5e7eb;margin:24px 0}
a{color:#7c3aed;text-decoration:none}
strong{font-weight:700}
img{max-width:100%}
.footer{margin-top:40px;padding-top:12px;border-top:1px solid #e5e7eb;font-size:9pt;color:#6b7280;text-align:center}
</style>
<script>window.onload=function(){window.print()}<\/script>
</head><body>${htmlContent}<div class="footer">Generated by Glass AI — glassai.dev</div></body></html>`;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "");
  const blob = new Blob([fullHtml], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast.success(`${title} downloaded as HTML — open to print as PDF`);
}

export default function LaunchCommandPage() {
  usePageTitle("Launch Command");
  const doneCount = launchChecklist.filter(i => i.done).length;
  const [copied, setCopied] = useState<string | null>(null);
  const [viewerDoc, setViewerDoc] = useState<{ url: string; title: string } | null>(null);

  const handleView = async (a: ArtifactItem) => {
    const { data, error } = await supabase.storage
      .from("sensitive-docs")
      .createSignedUrl(a.storagePath, 300);
    if (error || !data?.signedUrl) {
      toast.error("Failed to access document — are you signed in?");
      return;
    }
    const ext = a.storagePath.split(".").pop()?.toLowerCase() || "";
    setViewerDoc({ url: data.signedUrl, title: `${a.title}.${ext}` });
  };

  const handleDownload = async (a: ArtifactItem) => {
    await downloadProtectedFile(a.storagePath, a.title);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up">
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <Rocket className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold text-foreground">Launch Command Center</h1>
        </div>
        <p className="text-muted-foreground">Private launch management dashboard — not linked in navigation.</p>
      </div>

      <Tabs defaultValue="checklist" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="checklist" className="gap-1.5">
            <ListChecks className="w-4 h-4" /> Checklist
          </TabsTrigger>
          <TabsTrigger value="planner" className="gap-1.5">
            <Megaphone className="w-4 h-4" /> Viral Launch
          </TabsTrigger>
          <TabsTrigger value="artifacts" className="gap-1.5">
            <BookOpen className="w-4 h-4" /> Artifacts
          </TabsTrigger>
          <TabsTrigger value="dev" className="gap-1.5">
            <Terminal className="w-4 h-4" /> Dev Resources
          </TabsTrigger>
        </TabsList>

        {/* Dynamic Checklist Tab */}
        <TabsContent value="checklist">
          <DynamicLaunchChecklist />
        </TabsContent>

        {/* Viral Launch Planner Tab */}
        <TabsContent value="planner">
          <ViralLaunchPlanner />
        </TabsContent>

        {/* Artifacts & Checklist Tab */}
        <TabsContent value="artifacts" className="space-y-8">
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">Artifacts & Documentation</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {artifacts.map((a) => (
                <Card key={a.title} className="p-5 space-y-3 flex flex-col">
                  <div className="flex items-start justify-between">
                    <a.icon className="w-5 h-5 text-primary" />
                    <div className="flex items-center gap-1.5">
                      {a.protected && <Lock className="w-3.5 h-3.5 text-primary" />}
                      {statusIcon(a.status)}
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground">{a.title}</h3>
                    <p className="text-sm text-muted-foreground mt-1">{a.description}</p>
                  </div>
                  <div className="flex gap-2">
                    {a.protected ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1.5 flex-1"
                        onClick={() => downloadProtectedFile(a.storagePath!, a.title)}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Download PDF
                      </Button>
                    ) : (
                      <>
                        <Button variant="outline" size="sm" className="gap-1.5 flex-1" asChild>
                          <a href={a.path} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="w-3.5 h-3.5" />
                            View
                          </a>
                        </Button>
                        <Button variant="outline" size="sm" className="gap-1.5" onClick={() => handleCopy(a.path, a.title)}>
                          {copied === a.path ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                        </Button>
                        <Button variant="outline" size="sm" className="gap-1.5" onClick={() => downloadPdf(a.path, a.title)}>
                          <Download className="w-3.5 h-3.5" />
                        </Button>
                      </>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </section>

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
                      ? <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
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
        </TabsContent>

        {/* Dev Resources Tab */}
        <TabsContent value="dev" className="space-y-4">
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
                    {copied === r.title ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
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
        </TabsContent>
      </Tabs>

      <p className="text-xs text-muted-foreground/50 text-center pb-8">
        <Clock className="w-3 h-3 inline mr-1" />
        This page is only accessible via direct URL. It is not linked in the sidebar or any navigation.
      </p>
    </div>
  );
}
