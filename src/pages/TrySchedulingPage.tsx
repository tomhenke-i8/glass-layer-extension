import { motion } from "framer-motion";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Link } from "react-router-dom";
import {
  Calendar, Clock, Check, X, ArrowRight, ChevronRight,
  Shield, Zap, Bot, BarChart3, Users, Globe,
  Mail, Share2, FileBarChart, Sparkles, DollarSign
} from "lucide-react";
import { Button } from "@/components/ui/button";

/* ─── comparison table ─── */
const comparisonRows = [
  { feature: "Booking pages",            us: "Unlimited",  calendly: "1 (free) / more at $8+/mo",    calcom: true },
  { feature: "Google Calendar sync",     us: true,  calendly: true,                calcom: true },
  { feature: "Conflict detection",       us: true,  calendly: true,                calcom: true },
  { feature: ".ics downloads",           us: true,  calendly: true,                calcom: true },
  { feature: "Additional attendees",     us: true,  calendly: true,                calcom: true },
  { feature: "Embed widget",             us: true,  calendly: "$8/mo tier",        calcom: true },
  { feature: "Auto-create CRM deal",     us: true,  calendly: "$12/mo + Zapier",   calcom: false },
  { feature: "AI meeting prep",          us: true,  calendly: false,               calcom: false },
  { feature: "Built-in CRM",             us: true,  calendly: false,               calcom: false },
  { feature: "Email outreach campaigns", us: true,  calendly: false,               calcom: false },
  { feature: "Agent follow-ups",         us: true,  calendly: false,               calcom: false },
  { feature: "Per-seat pricing",         us: false, calendly: "$8–16/seat/mo",     calcom: "$12/seat/mo" },
];

/* ─── feature cards ─── */
const features = [
  {
    icon: Calendar,
    title: "Unlimited booking pages",
    desc: "Create as many event types as you need — different durations, names, availability rules. No limits, no tiers, no per-seat pricing.",
  },
  {
    icon: Shield,
    title: "Real-time conflict detection",
    desc: "Two-way Google Calendar sync prevents double-bookings. Your calendar is always the source of truth.",
  },
  {
    icon: Users,
    title: "Invite additional attendees",
    desc: "Bookers can include teammates and stakeholders. Everyone gets a calendar invite — Google, Outlook, or Apple.",
  },
  {
    icon: Bot,
    title: "AI meeting prep",
    desc: "Before every meeting, your AI agent generates prep notes, attendee context, and suggested talking points.",
  },
  {
    icon: Zap,
    title: "Auto-create pipeline deals",
    desc: "Every booking automatically creates a CRM deal. No Zapier. No manual entry. Zero-friction pipeline.",
  },
  {
    icon: Globe,
    title: "Universal calendar support",
    desc: "Google Calendar gets full two-way sync. Outlook, Apple, and others get standard .ics file downloads.",
  },
];

/* ─── cross-sell cards ─── */
const crossSell = [
  {
    icon: Mail,
    title: "Email Outreach",
    desc: "Replace Instantly. Self-hosted infra + AI sequences.",
    href: "/try/outreach",
    replaces: "Instantly, Smartlead",
  },
  {
    icon: Share2,
    title: "Social Scheduling",
    desc: "Replace Buffer. AI-drafted, context-aware posts.",
    href: "/try/social",
    replaces: "Buffer, Hootsuite",
  },
  {
    icon: FileBarChart,
    title: "Creator Reports",
    desc: "Replace HypeAuditor. Generate & sell branded reports.",
    href: "/try/reports",
    replaces: "Modash, HypeAuditor",
  },
];

const TrySchedulingPage = () => {
  usePageTitle("Scheduling — Your Free Calendly Replacement");

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ─── Minimal nav ─── */}
      <nav className="border-b border-border/50 backdrop-blur-md bg-background/80 sticky top-0 z-50">
        <div className="container mx-auto px-6 h-14 flex items-center justify-between">
          <Link to="/" className="text-lg font-bold tracking-tight">
            Glass<span className="text-primary">AI</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              ← Back to home
            </Link>
            <Button size="sm" asChild>
              <Link to="/auth">Get started free</Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* ─── Hero ─── */}
      <section className="relative overflow-hidden py-24 lg:py-32">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(270_60%_58%_/_0.12),transparent_60%)]" />
        <div className="container mx-auto px-6 relative z-10">
          <motion.div
            className="max-w-3xl mx-auto text-center"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4" />
              Stop paying for meeting links
            </div>
            <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-6">
              Everything Calendly does.{" "}
              <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Plus a CRM. For free.
              </span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              Booking pages + Google Calendar sync + AI meeting prep + auto-CRM deals.
              One platform. No per-seat pricing. No feature gates.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" className="text-base px-8" asChild>
                <Link to="/auth">
                  Create your booking page <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="text-base px-8" asChild>
                <Link to="/demo">Watch 60-second demo</Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─── Savings callout ─── */}
      <section className="py-8 border-t border-border/30">
        <div className="container mx-auto px-6">
          <motion.div
            className="max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-12 text-center"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div>
              <p className="text-3xl font-bold text-primary">$0</p>
              <p className="text-sm text-muted-foreground">Glass AI scheduling</p>
            </div>
            <div className="hidden sm:block text-2xl text-muted-foreground/30">vs</div>
            <div>
              <p className="text-3xl font-bold text-destructive line-through opacity-70">$96–192</p>
              <p className="text-sm text-muted-foreground">Calendly per year (single seat)</p>
            </div>
            <div className="hidden sm:block text-2xl text-muted-foreground/30">vs</div>
            <div>
              <p className="text-3xl font-bold text-destructive line-through opacity-70">$144</p>
              <p className="text-sm text-muted-foreground">Cal.com per year (single seat)</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─── What you're replacing ─── */}
      <section className="py-20 border-t border-border/30">
        <div className="container mx-auto px-6">
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-3">
              What you're <span className="text-primary">replacing</span>
            </h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              Feature-by-feature against the scheduling tools you're paying for today.
            </p>
          </motion.div>

          <div className="max-w-4xl mx-auto overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">Feature</th>
                  <th className="py-3 px-4 text-center">
                    <span className="text-primary font-semibold">Glass AI</span>
                    <span className="block text-xs text-muted-foreground">Free</span>
                  </th>
                  <th className="py-3 px-4 text-center text-muted-foreground">
                    Calendly
                    <span className="block text-xs">$8–16/mo</span>
                  </th>
                  <th className="py-3 px-4 text-center text-muted-foreground">
                    Cal.com
                    <span className="block text-xs">$12/mo</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((row, i) => (
                  <motion.tr
                    key={row.feature}
                    className="border-b border-border/30 hover:bg-muted/30 transition-colors"
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <td className="py-3 px-4 font-medium text-foreground">{row.feature}</td>
                    <td className="py-3 px-4 text-center">
                      {row.us === true ? (
                        <Check className="w-5 h-5 text-green-500 mx-auto" />
                      ) : row.us === false ? (
                        <span className="text-xs text-green-500 font-medium">No extra cost</span>
                      ) : (
                        <span className="text-xs text-green-500 font-semibold">{String(row.us)}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {row.calendly === true ? (
                        <Check className="w-5 h-5 text-muted-foreground mx-auto" />
                      ) : row.calendly === false ? (
                        <X className="w-5 h-5 text-destructive/60 mx-auto" />
                      ) : (
                        <span className="text-xs text-muted-foreground">{row.calendly}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {row.calcom === true ? (
                        <Check className="w-5 h-5 text-muted-foreground mx-auto" />
                      ) : row.calcom === false ? (
                        <X className="w-5 h-5 text-destructive/60 mx-auto" />
                      ) : (
                        <span className="text-xs text-muted-foreground">{row.calcom}</span>
                      )}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ─── What you're getting ─── */}
      <section className="py-20 bg-card/40">
        <div className="container mx-auto px-6">
          <motion.div
            className="text-center mb-14"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-3">
              What you're <span className="text-accent">getting</span>
            </h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              Not just a booking link. An AI-powered scheduling engine with a full CRM.
            </p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                className="p-6 rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm hover:border-primary/30 transition-all duration-300"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
              >
                <f.icon className="w-9 h-9 text-primary mb-4" />
                <h3 className="text-base font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── What you won't get (honesty section) ─── */}
      <section className="py-20 border-t border-border/30">
        <div className="container mx-auto px-6 max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-6 text-center">
              What you <span className="text-destructive">won't</span> get <span className="text-muted-foreground text-lg">(yet)</span>
            </h2>
            <p className="text-muted-foreground text-center mb-8 text-lg">
              We believe in transparency. Here's where Calendly is still ahead — and why most solopreneurs don't need it.
            </p>
            <div className="space-y-4">
              {[
                {
                  gone: "Round-robin & collective team scheduling",
                  why: "Requires each team member to connect their calendar. We support single-user right now. Multi-user is on the roadmap.",
                },
                {
                  gone: "Outlook / Microsoft 365 two-way sync",
                  why: "We sync with Google Calendar today. Outlook users can still book and get .ics invites — just no live two-way sync yet.",
                },
                {
                  gone: "SMS reminders",
                  why: "Email reminders work now. SMS reminders via Twilio are planned for next sprint.",
                },
                {
                  gone: "Routing forms & qualification workflows",
                  why: "Calendly's routing forms are powerful for enterprise. We'll build this when demand warrants it.",
                },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  className="p-5 rounded-xl border border-border/50 bg-muted/20"
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                >
                  <div className="flex items-start gap-3">
                    <X className="w-5 h-5 text-destructive mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold text-foreground">{item.gone}</p>
                      <p className="text-sm text-muted-foreground mt-1">{item.why}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section className="py-20 bg-[radial-gradient(ellipse_at_bottom,hsl(270_60%_58%_/_0.1),transparent_60%)]">
        <div className="container mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Ready to stop paying for meeting links?
            </h2>
            <p className="text-muted-foreground text-lg max-w-lg mx-auto mb-8">
              Create your first booking page in under 60 seconds. No credit card required.
            </p>
            <Button size="lg" className="text-base px-10" asChild>
              <Link to="/auth">
                Get started free <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </motion.div>
        </div>
      </section>

      {/* ─── Cross-sell: Other replacements ─── */}
      <section className="py-20 border-t border-border/30">
        <div className="container mx-auto px-6">
          <motion.div
            className="text-center mb-10"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="text-sm text-primary font-medium uppercase tracking-wide mb-2">People who switched also replaced…</p>
            <h2 className="text-2xl md:text-3xl font-bold">
              One platform. Fewer bills.
            </h2>
          </motion.div>

          <div className="grid sm:grid-cols-3 gap-5 max-w-4xl mx-auto">
            {crossSell.map((item, i) => (
              <motion.div
                key={item.title}
                className="group p-6 rounded-2xl border border-border/50 bg-card/40 hover:border-primary/30 transition-all duration-300 cursor-pointer"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ y: -3 }}
              >
                <Link to={item.href} className="block">
                  <item.icon className="w-8 h-8 text-primary mb-3" />
                  <h3 className="font-semibold text-foreground mb-1">{item.title}</h3>
                  <p className="text-sm text-muted-foreground mb-3">{item.desc}</p>
                  <p className="text-xs text-muted-foreground/60 italic">Replaces {item.replaces}</p>
                </Link>
              </motion.div>
            ))}
          </div>

          <div className="text-center mt-10">
            <Button variant="ghost" size="sm" className="text-primary" asChild>
              <Link to="/">
                See the full platform <ChevronRight className="w-4 h-4 ml-1" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="border-t border-border py-8">
        <div className="container mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <span>© 2026 Glass AI™. A product of Innov8Health LLC.</span>
          <div className="flex items-center gap-4">
            <Link to="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
            <Link to="/terms" className="hover:text-foreground transition-colors">Terms</Link>
            <Link to="/support" className="hover:text-foreground transition-colors">Support</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default TrySchedulingPage;
