import { motion } from "framer-motion";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Link } from "react-router-dom";
import {
  ArrowRight, Check, X, AlertTriangle, Sparkles, ArrowLeftRight,
  Mail, Bot, Shield, BarChart3, RefreshCw, ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

/* ─── Terminology mapping ─── */
const terminologyMap = [
  { theirs: "Leads",              ours: "Contacts",           note: "Same concept — your CRM contacts" },
  { theirs: "Campaigns",          ours: "Campaigns",          note: "Identical. We also add agent-driven follow-ups" },
  { theirs: "Email Accounts",     ours: "Email Identities",   note: "Self-hosted inboxes you fully control" },
  { theirs: "Warmup",             ours: "Warmup Mesh",        note: "Peer-to-peer warming across your identity pool" },
  { theirs: "Sequences",          ours: "Steps",              note: "Multi-touch campaign steps with AI drafting" },
  { theirs: "Unibox",             ours: "Follow-up Queue",    note: "Unified inbox with AI reply classification" },
  { theirs: "Analytics",          ours: "Campaign Analytics",  note: "Same metrics plus agent action tracking" },
  { theirs: "API / Webhooks",     ours: "Agent Workflows",    note: "No-code automation that replaces custom integrations" },
];

/* ─── What's better ─── */
const betterItems = [
  {
    icon: Shield,
    title: "Self-hosted email infrastructure",
    desc: "You own your SMTP/IMAP servers. No per-inbox fees, no third-party data sharing, full deliverability control.",
  },
  {
    icon: Bot,
    title: "AI agent follow-ups",
    desc: "Your agent reads replies, classifies intent (interested, objection, out-of-office), and drafts contextual responses — not canned templates.",
  },
  {
    icon: RefreshCw,
    title: "Built-in CRM + scheduling",
    desc: "Contacts, deals pipeline, and meeting booking are native. No need to bolt on Calendly or HubSpot.",
  },
  {
    icon: BarChart3,
    title: "No per-inbox pricing",
    desc: "Flat subscription. Add as many sending identities as you need without watching costs climb.",
  },
];

/* ─── What's different ─── */
const differentItems = [
  { area: "Inbox rotation", note: "We rotate across your self-hosted identities automatically — no premium tier required." },
  { area: "Lead sourcing", note: "We don't have a built-in lead database (yet). Import CSVs or use our agent to scrape prospects." },
  { area: "Deliverability score", note: "We show warming scores per identity rather than a single account-level score." },
  { area: "UI complexity", note: "Our interface is simpler by design. Power features are accessed through the agent, not buried in menus." },
];

/* ─── What we don't have (yet) ─── */
const missingItems = [
  { feature: "Built-in lead database", status: "Planned", note: "Use CSV import or agent-powered prospecting for now" },
  { feature: "A/B testing on subject lines", status: "Planned", note: "Agent can draft variants — manual selection for now" },
  { feature: "Zapier / Make integration", status: "Coming soon", note: "Agent workflows cover most automation use cases" },
  { feature: "Agency sub-accounts", status: "Coming soon", note: "Multi-profile support is in development" },
];

export default function MigrateFromInstantlyPage() {
  usePageTitle("Switching from Instantly | Glass AI");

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
            Switching from <span className="text-primary">Instantly</span>
          </motion.h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Everything you know, mapped to where it lives here. Plus what's better, what's different, and what we're still building.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg">
              <Link to="/try/outreach">See the comparison <ArrowRight className="ml-2 h-4 w-4" /></Link>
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
        <p className="text-muted-foreground mb-8">Here's what you're used to and where to find it.</p>
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/50">
                <th className="px-4 py-3 text-left font-semibold">In Instantly</th>
                <th className="px-4 py-3 text-left font-semibold">In Glass AI</th>
                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Notes</th>
              </tr>
            </thead>
            <tbody>
              {terminologyMap.map((row) => (
                <tr key={row.theirs} className="border-t border-border/50 hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-medium">{row.theirs}</td>
                  <td className="px-4 py-3 text-primary font-medium">{row.ours}</td>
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
          <p className="text-muted-foreground mb-8">Things you'll gain by switching.</p>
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
        <p className="text-muted-foreground mb-8">Same outcome, different approach.</p>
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
          <p className="text-muted-foreground mb-8">Transparency builds trust. Here's what's still in progress.</p>
          <div className="space-y-3">
            {missingItems.map((item) => (
              <div key={item.feature} className="flex items-start justify-between gap-4 rounded-lg border border-border/50 p-4">
                <div>
                  <span className="font-semibold">{item.feature}</span>
                  <span className="text-muted-foreground"> — {item.note}</span>
                </div>
                <Badge variant="outline" className="shrink-0 text-xs">
                  {item.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-4xl px-6 py-16 text-center">
        <h2 className="text-2xl font-bold mb-3">Ready to switch?</h2>
        <p className="text-muted-foreground mb-6">
          Import your leads, connect your domains, and let the agent handle the rest.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/auth">Get started free <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/try/outreach">See full comparison</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
