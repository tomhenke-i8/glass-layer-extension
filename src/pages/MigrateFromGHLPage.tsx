import { motion } from "framer-motion";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Link } from "react-router-dom";
import {
  ArrowRight, Check, X, AlertTriangle, Sparkles, ArrowLeftRight,
  Building2, Bot, Globe, BarChart3, Users, ChevronRight, Mail
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

/* ─── Terminology mapping ─── */
const terminologyMap = [
  { theirs: "Sub-accounts",       ours: "People (Contacts)",   note: "Each client is a contact with their own pipeline" },
  { theirs: "Funnels",            ours: "Micro-sites",         note: "AI-generated landing pages per client" },
  { theirs: "Workflows",          ours: "Agent Workflows",     note: "AI-driven automation — no drag-and-drop needed" },
  { theirs: "Opportunities",      ours: "Deals",               note: "Same Kanban pipeline, drag-and-drop stages" },
  { theirs: "Conversations",      ours: "Follow-up Queue",     note: "Unified inbox with AI reply classification" },
  { theirs: "Calendars",          ours: "Scheduling",          note: "Booking pages with availability + Google Calendar sync" },
  { theirs: "Email Marketing",    ours: "Campaigns",           note: "Multi-step outreach with agent follow-ups" },
  { theirs: "Reputation Mgmt",    ours: "—",                   note: "Not yet available (planned)" },
  { theirs: "Memberships",        ours: "—",                   note: "Not yet available" },
  { theirs: "SaaS Mode",          ours: "Product Studio",      note: "Sell reports & services with Stripe Connect payouts" },
];

/* ─── What's better ─── */
const betterItems = [
  {
    icon: Bot,
    title: "AI agent does the work",
    desc: "Instead of building complex workflows by hand, describe what you want and the agent executes it. No certification courses needed.",
  },
  {
    icon: Globe,
    title: "Website audits as lead magnets",
    desc: "Auto-generate branded audit reports for prospects. Each one is a conversation starter that GHL can't replicate without third-party tools.",
  },
  {
    icon: Building2,
    title: "Minutes to learn, not months",
    desc: "GHL's power comes with steep learning curves and $500+ courses. Glass AI is designed so your clients can use it day one.",
  },
  {
    icon: BarChart3,
    title: "84% less cost",
    desc: "$79/mo for unlimited clients vs GHL's $97–$497/mo. No per-sub-account charges eating into your margins. 14-day free trial.",
  },
];

/* ─── What's different ─── */
const differentItems = [
  { area: "Workflow builder", note: "We use AI agent workflows instead of visual drag-and-drop. Describe what you want; the agent builds the automation." },
  { area: "Phone system", note: "We don't have built-in telephony. Use your existing phone provider and log calls in the CRM." },
  { area: "Client portal", note: "Clients access their data through shared pages and booking links rather than sub-account logins." },
  { area: "White-labeling", note: "Coming soon. For now, your branding shows on reports and booking pages." },
];

/* ─── What we don't have (yet) ─── */
const missingItems = [
  { feature: "White-label / custom domains", status: "Coming soon", note: "Reports and booking pages use your branding today" },
  { feature: "Built-in phone / SMS", status: "Planned", note: "Integrate with Twilio or your existing provider" },
  { feature: "Reputation management", status: "Planned", note: "Review request automation is on the roadmap" },
  { feature: "Membership / course hosting", status: "Not planned", note: "Use Teachable or Skool — we'll link to them" },
  { feature: "Visual workflow builder", status: "By design", note: "Agent workflows replace this — describe, don't drag" },
];

export default function MigrateFromGHLPage() {
  usePageTitle("Switching from GoHighLevel | Glass AI");

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border/40">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
        <div className="relative mx-auto max-w-4xl px-6 py-16 text-center">
          <Badge variant="outline" className="mb-4">Migration Guide</Badge>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl font-bold tracking-tight sm:text-5xl"
          >
            Switching from <span className="text-primary">GoHighLevel</span>
          </motion.h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            No more $497/mo. No more certification courses. Here's exactly how Glass AI maps to what you already know.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg">
              <Link to="/try/agency">See the comparison <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/auth">Start free</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Terminology mapping */}
      <section className="mx-auto max-w-4xl px-6 py-16">
        <h2 className="text-2xl font-bold flex items-center gap-2 mb-2">
          <ArrowLeftRight className="h-5 w-5 text-primary" />
          Terminology Map
        </h2>
        <p className="text-muted-foreground mb-8">What you call it in GHL → where it lives here.</p>
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50">
                <th className="px-4 py-3 text-left font-semibold">In GoHighLevel</th>
                <th className="px-4 py-3 text-left font-semibold">In Glass AI</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Notes</th>
              </tr>
            </thead>
            <tbody>
              {terminologyMap.map((row) => (
                <tr key={row.theirs} className="border-t border-border/50 hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-medium">{row.theirs}</td>
                  <td className="px-4 py-3 text-primary font-medium">{row.ours === "—" ? <span className="text-muted-foreground italic">Not yet</span> : row.ours}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* What's better */}
      <section className="bg-muted/30 border-y border-border/40">
        <div className="mx-auto max-w-4xl px-6 py-16">
          <h2 className="text-2xl font-bold flex items-center gap-2 mb-2">
            <Sparkles className="h-5 w-5 text-primary" />
            What's Better
          </h2>
          <p className="text-muted-foreground mb-8">Why agencies are switching.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {betterItems.map((item) => (
              <Card key={item.title} className="border-border/50">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-primary/10 p-2">
                      <item.icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{item.title}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* What's different */}
      <section className="mx-auto max-w-4xl px-6 py-16">
        <h2 className="text-2xl font-bold flex items-center gap-2 mb-2">
          <AlertTriangle className="h-5 w-5 text-yellow-500" />
          What's Different
        </h2>
        <p className="text-muted-foreground mb-8">Same goal, different path.</p>
        <div className="space-y-3">
          {differentItems.map((item) => (
            <div key={item.area} className="flex items-start gap-3 rounded-lg border border-border/50 p-4">
              <ChevronRight className="mt-0.5 h-4 w-4 text-muted-foreground shrink-0" />
              <div>
                <span className="font-semibold">{item.area}</span>
                <span className="text-muted-foreground"> — {item.note}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* What we don't have yet */}
      <section className="bg-muted/30 border-y border-border/40">
        <div className="mx-auto max-w-4xl px-6 py-16">
          <h2 className="text-2xl font-bold flex items-center gap-2 mb-2">
            <X className="h-5 w-5 text-destructive" />
            What We Don't Have Yet
          </h2>
          <p className="text-muted-foreground mb-8">We'd rather be honest than oversell.</p>
          <div className="space-y-3">
            {missingItems.map((item) => (
              <div key={item.feature} className="flex items-start justify-between gap-4 rounded-lg border border-border/50 p-4">
                <div>
                  <span className="font-semibold">{item.feature}</span>
                  <span className="text-muted-foreground"> — {item.note}</span>
                </div>
                <Badge variant={item.status === "By design" ? "secondary" : "outline"} className="shrink-0 text-xs">
                  {item.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-4xl px-6 py-16 text-center">
        <h2 className="text-2xl font-bold mb-3">Ready to simplify?</h2>
        <p className="text-muted-foreground mb-6">
          Stop paying for complexity. Start getting things done.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/auth">Get started free <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/try/agency">See full comparison</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
