import { motion } from "framer-motion";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Link } from "react-router-dom";
import {
  Building2, Globe, Mail, Bot, BarChart3, Users,
  ArrowRight, Check, X, ChevronRight, Sparkles,
  FileSearch, Palette, Megaphone, TrendingUp, Shield, Paintbrush, Monitor
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

/* ─── GHL comparison table ─── */
const comparisonRows = [
  { feature: "Website audit & lead-in",   us: true, ghl: "Third-party needed", cost: "$49–$99/mo extra" },
  { feature: "Template website builder",   us: true, ghl: true, cost: "Included in $97–$497" },
  { feature: "CRM & pipeline",            us: true, ghl: true, cost: "Included" },
  { feature: "Email outreach campaigns",   us: true, ghl: true, cost: "Included" },
  { feature: "Booking & scheduling",       us: true, ghl: true, cost: "Included" },
  { feature: "AI agent automation",        us: true, ghl: false, cost: "N/A" },
  { feature: "Per-client white-label",     us: true, ghl: true, cost: "$497/mo tier" },
  { feature: "Managed website changes",    us: true, ghl: false, cost: "DIY only" },
  { feature: "Social media scheduling",    us: true, ghl: true, cost: "Included" },
  { feature: "Reputation management",      us: "Planned", ghl: true, cost: "Included" },
  { feature: "Learning curve",             us: "Minutes", ghl: "Weeks–months", cost: "$500+ courses" },
  { feature: "Starting price",             us: "$79/mo", ghl: "$97/mo", cost: "" },
];

/* ─── agency workflow steps ─── */
const workflowSteps = [
  {
    step: 1,
    icon: FileSearch,
    title: "Find & audit prospects",
    desc: "Use SiteElev8 to scan websites and generate instant audit reports. Each report is a branded PDF you can share as a lead magnet.",
    highlight: "Replaces expensive SEO audit tools",
  },
  {
    step: 2,
    icon: Megaphone,
    title: "Outreach at scale",
    desc: "Import leads or let the agent find them. Launch multi-step email campaigns with warmup, rotation, and AI-drafted sequences — no per-inbox fees.",
    highlight: "Replaces Instantly + lead gen tools",
  },
  {
    step: 3,
    icon: Users,
    title: "Book & close",
    desc: "Leads land on your custom booking page. Meetings auto-create CRM deals. The agent drafts follow-ups based on meeting context.",
    highlight: "Replaces Calendly + HubSpot",
  },
  {
    step: 4,
    icon: Palette,
    title: "Build the website",
    desc: "Pick a template, customize it with client inputs, and publish. Need more? Submit a request and we'll build custom features — often for free.",
    highlight: "Replaces GHL's page builder",
  },
  {
    step: 5,
    icon: TrendingUp,
    title: "Grow & retain",
    desc: "Schedule social posts, run email campaigns, track analytics. Your agent monitors performance and suggests optimizations.",
    highlight: "Replaces Buffer + analytics tools",
  },
];

/* ─── what you DON'T get (transparency) ─── */
const tradeoffs = [
  "No phone system or SMS (use Twilio integration instead)",
  "No course/membership builder (yet)",
  "Fewer native integrations than GHL's 3+ year ecosystem",
];

/* ─── savings calculator breakdown ─── */
const savingsItems = [
  { tool: "GoHighLevel", cost: "$97–$497/mo" },
  { tool: "SEO audit tool (Semrush, etc.)", cost: "$49–$129/mo" },
  { tool: "Extra email tool (Instantly)", cost: "$30–$176/mo" },
  { tool: "Training & courses", cost: "$500+ one-time" },
  { tool: "Total typical stack", cost: "$176–$800+/mo", highlight: true },
];

const fadeUp = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } };

export default function TryAgencyPage() {
  usePageTitle("Agency Flow — Replace Your Entire Stack");

  return (
    <div className="min-h-screen bg-background">
      {/* ─── Hero ─── */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
        <div className="relative max-w-6xl mx-auto px-6 py-20 text-center">
          <motion.div initial="hidden" animate="visible" variants={fadeUp} transition={{ duration: 0.6 }}>
            <Badge variant="outline" className="mb-4 gap-1.5">
              <Building2 className="h-3.5 w-3.5" />
              End-to-End Agency Platform
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-foreground tracking-tight mb-4">
              Run your entire agency<br />
              <span className="text-primary">without GoHighLevel</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-4">
              Find prospects, audit their sites, send outreach, book meetings, build websites,
              and manage clients — all from one platform that actually makes sense.
            </p>
            <p className="text-xl font-semibold text-foreground mb-8">
              Unlimited clients. One price. <span className="text-primary">$79/mo</span> — try it free for 14 days.
            </p>
            <div className="flex items-center justify-center gap-4 flex-wrap">
              <Button size="lg" className="gap-2" asChild>
                <Link to="/auth">
                  Start your 14-day free trial <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" size="lg" className="gap-2" asChild>
                <Link to="/demo?flow=agency">
                  See the demo <Sparkles className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─── The Agency Workflow ─── */}
      <section className="max-w-5xl mx-auto px-6 py-16">
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
          <h2 className="text-2xl font-bold text-foreground text-center mb-2">
            Your agency workflow, simplified
          </h2>
          <p className="text-muted-foreground text-center mb-10 max-w-xl mx-auto">
            Five steps from prospect to recurring client — each one replacing a separate SaaS subscription.
          </p>
        </motion.div>

        <div className="space-y-6">
          {workflowSteps.map((step, i) => (
            <motion.div
              key={step.step}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              transition={{ delay: i * 0.1 }}
            >
              <Card className="overflow-hidden">
                <CardContent className="flex items-start gap-5 py-5">
                  <div className="flex-shrink-0 h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <step.icon className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1">
                      <span className="text-xs font-bold text-primary uppercase tracking-wider">Step {step.step}</span>
                      <h3 className="font-semibold text-foreground">{step.title}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">{step.desc}</p>
                    <Badge variant="secondary" className="text-xs">{step.highlight}</Badge>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ─── White-Label Value Prop ─── */}
      <section className="bg-muted/30 border-y border-border">
        <div className="max-w-5xl mx-auto px-6 py-16">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <div className="text-center mb-10">
              <Badge variant="outline" className="mb-3 gap-1.5">
                <Paintbrush className="h-3.5 w-3.5" />
                One-Click White-Label
              </Badge>
              <h2 className="text-2xl font-bold text-foreground mb-2">
                Your clients' brand. Your agency's reputation.
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto text-sm">
                Enter a client's website and we auto-detect their logo, colors, fonts, and tagline.
                Every deliverable — reports, booking pages, proposals — instantly matches their brand.
              </p>
            </div>
          </motion.div>

          <div className="grid gap-5 sm:grid-cols-3">
            {[
              {
                icon: Globe,
                title: "Free hosted subdomain",
                desc: "Every client gets clientname.glassai.dev — or agencyname-clientname.glassai.dev. No DNS config needed. Or bring your own domain.",
              },
              {
                icon: Palette,
                title: "Auto-detect branding",
                desc: "We scrape their website and pull logo, color palette, fonts, and taglines automatically. Override anything manually.",
              },
              {
                icon: Monitor,
                title: "Their brand, everywhere",
                desc: "Audit reports, booking pages, email signatures, proposals — all white-labeled to their look and feel. One click.",
              },
            ].map((item, i) => (
              <motion.div
                key={item.title}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={fadeUp}
                transition={{ delay: i * 0.1 }}
              >
                <Card className="h-full">
                  <CardContent className="pt-5 pb-4 text-center space-y-2">
                    <item.icon className="h-8 w-8 text-primary mx-auto" />
                    <h3 className="font-semibold text-foreground text-sm">{item.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          <div className="text-center mt-6">
            <p className="text-xs text-muted-foreground mb-3">
              GHL charges $497/mo for white-label. We include it for every agency user — free.
            </p>
            <Button variant="outline" size="sm" className="gap-1" asChild>
              <Link to="/settings?tab=branding" onClick={() => window.scrollTo(0, 0)}>
                Set up your first client <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ─── Comparison Table ─── */}
      <section className="bg-muted/30 border-y border-border">
        <div className="max-w-4xl mx-auto px-6 py-16">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
            <h2 className="text-2xl font-bold text-foreground text-center mb-2">
              Feature-for-feature vs GoHighLevel
            </h2>
            <p className="text-sm text-muted-foreground text-center mb-8">
              Honest comparison. We show where we win and where we're still catching up.
            </p>
          </motion.div>

          <div className="rounded-xl border border-border overflow-hidden bg-card">
            <div className="grid grid-cols-4 text-xs font-semibold text-muted-foreground border-b border-border">
              <div className="px-4 py-3">Feature</div>
              <div className="px-4 py-3 text-center text-primary">Glass AI</div>
              <div className="px-4 py-3 text-center">GoHighLevel</div>
              <div className="px-4 py-3 text-center">GHL extra cost</div>
            </div>
            {comparisonRows.map((row, i) => (
              <div key={i} className="grid grid-cols-4 text-sm border-b border-border/50 last:border-0">
                <div className="px-4 py-3 text-foreground">{row.feature}</div>
                <div className="px-4 py-3 flex justify-center">
                  {row.us === true ? <Check className="h-4 w-4 text-green-500" /> :
                   row.us === false ? <X className="h-4 w-4 text-destructive/60" /> :
                   typeof row.us === "string" ? <span className="text-xs text-muted-foreground">{row.us}</span> : null}
                </div>
                <div className="px-4 py-3 flex justify-center">
                  {row.ghl === true ? <Check className="h-4 w-4 text-green-500" /> :
                   row.ghl === false ? <X className="h-4 w-4 text-destructive/60" /> :
                   typeof row.ghl === "string" ? <span className="text-xs text-muted-foreground">{row.ghl}</span> : null}
                </div>
                <div className="px-4 py-3 text-center text-xs text-muted-foreground">{row.cost}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Savings breakdown ─── */}
      <section className="max-w-4xl mx-auto px-6 py-16">
        <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
          <h2 className="text-2xl font-bold text-foreground text-center mb-8">
            What you're really paying today
          </h2>
        </motion.div>
        <div className="max-w-md mx-auto space-y-3">
          {savingsItems.map((item, i) => (
            <div key={i} className={`flex justify-between items-center px-4 py-3 rounded-lg ${item.highlight ? "bg-destructive/10 border border-destructive/20" : "bg-muted/50"}`}>
              <span className={`text-sm ${item.highlight ? "font-bold text-foreground" : "text-muted-foreground"}`}>{item.tool}</span>
              <span className={`text-sm font-semibold ${item.highlight ? "text-destructive" : "text-foreground"}`}>{item.cost}</span>
            </div>
          ))}
          <div className="flex justify-between items-center px-4 py-3 rounded-lg bg-primary/10 border border-primary/20">
            <span className="text-sm font-bold text-foreground">Glass AI — unlimited clients, everything included</span>
            <span className="text-sm font-bold text-primary">$79/mo</span>
          </div>
          <p className="text-xs text-center text-muted-foreground pt-1">
            14-day free trial. No credit card required to start.
          </p>
        </div>
      </section>

      {/* ─── Honest tradeoffs ─── */}
      <section className="bg-muted/30 border-y border-border">
        <div className="max-w-3xl mx-auto px-6 py-12">
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <Shield className="h-5 w-5 text-muted-foreground" />
            What you won't get (yet)
          </h2>
          <p className="text-sm text-muted-foreground mb-4">
            We believe in transparency. Here's what GHL has that we don't — and why we think you'll be fine without most of it.
          </p>
          <ul className="space-y-2">
            {tradeoffs.map((t, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                <X className="h-4 w-4 text-destructive/50 mt-0.5 flex-shrink-0" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ─── Cross-sell other wedges ─── */}
      <section className="max-w-5xl mx-auto px-6 py-16">
        <h2 className="text-xl font-bold text-foreground text-center mb-2">
          Start with one, replace them all
        </h2>
        <p className="text-sm text-muted-foreground text-center mb-8 max-w-lg mx-auto">
          Each tool works standalone. Use what you need, discover the rest when you're ready.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Mail, label: "Email Outreach", route: "/try/outreach", desc: "Replace Instantly", live: true },
            { icon: BarChart3, label: "Creator Reports", route: "/try/reports", desc: "Replace HypeAuditor", live: false },
            { icon: Globe, label: "Social Scheduling", route: "/try/social", desc: "Replace Buffer", live: false },
            { icon: Users, label: "Scheduling", route: "/try/scheduling", desc: "Replace Calendly", live: true },
          ].map((card) => (
            <Card key={card.label} className="hover:border-primary/30 transition-colors">
              <CardContent className="pt-5 pb-4 text-center space-y-2">
                <card.icon className="h-8 w-8 text-primary mx-auto" />
                <h3 className="font-semibold text-foreground text-sm">{card.label}</h3>
                <p className="text-xs text-muted-foreground">{card.desc}</p>
                {card.live ? (
                  <Button variant="outline" size="sm" asChild className="gap-1">
                    <Link to={card.route} onClick={() => window.scrollTo(0, 0)}>
                      View <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                ) : (
                  <Badge variant="outline" className="text-xs">Coming soon</Badge>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* ─── Final CTA ─── */}
      <section className="border-t border-border bg-gradient-to-b from-background to-muted/30">
        <div className="max-w-3xl mx-auto px-6 py-16 text-center">
          <h2 className="text-2xl font-bold text-foreground mb-3">
            Ready to simplify your agency?
          </h2>
          <p className="text-muted-foreground mb-2 max-w-lg mx-auto">
            No 6-week onboarding. No $500 course. Unlimited clients, one price.
          </p>
          <p className="text-lg font-semibold text-primary mb-6">$79/mo — 14 days free</p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Button size="lg" className="gap-2" asChild>
              <Link to="/auth">
                Start your free trial <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="outline" size="lg" className="gap-2" asChild>
              <Link to="/migrate/ghl">
                GHL migration guide <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="ghost" size="lg" className="gap-2" asChild>
              <Link to="/">
                Back to Glass AI <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
