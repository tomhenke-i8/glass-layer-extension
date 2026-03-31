import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { DollarSign, Minus, Plus, TrendingDown } from "lucide-react";

const saasTools = [
  { name: "CRM (HubSpot/Salesforce)", cost: 45, default: true },
  { name: "Email Outreach (Instantly/Mailshake)", cost: 30, default: true },
  { name: "Scheduling (Calendly Pro)", cost: 12, default: true },
  { name: "Social Posting (Buffer/Hootsuite)", cost: 18, default: false },
  { name: "AI Chat (ChatGPT Plus)", cost: 20, default: true },
  { name: "Project Management (Asana/Monday)", cost: 11, default: false },
  { name: "Lead Gen (Apollo/ZoomInfo)", cost: 49, default: false },
  { name: "Analytics (Mixpanel/Amplitude)", cost: 25, default: false },
];

const GLASS_PRICE = 29;

const SavingsCalculator = () => {
  const [selected, setSelected] = useState<Set<number>>(
    () => new Set(saasTools.map((t, i) => (t.default ? i : -1)).filter((i) => i >= 0))
  );

  const toggle = (idx: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const totalSaaS = useMemo(
    () => saasTools.reduce((sum, t, i) => (selected.has(i) ? sum + t.cost : sum), 0),
    [selected]
  );

  const savings = Math.max(0, totalSaaS - GLASS_PRICE);
  const yearlySavings = savings * 12;

  return (
    <section className="py-28 relative overflow-hidden" id="pricing">
      <div className="absolute inset-0 bg-warm-radial" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-accent/5 blur-[120px]" />

      <div className="container mx-auto px-6 relative z-10">
        <motion.div
          className="text-center mb-14"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <p className="text-sm font-medium text-accent mb-3 tracking-wide uppercase">
            SaaS Savings Calculator
          </p>
          <h2 className="text-3xl md:text-5xl font-bold mb-4">
            Your SaaS subscriptions are a <span className="text-gradient-warm">money pit.</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto leading-relaxed">
            Select the tools you're paying for. Glass AI™ replaces them all — for a fraction of the cost.
          </p>
        </motion.div>

        <div className="max-w-4xl mx-auto grid lg:grid-cols-5 gap-8">
          {/* Tool selector */}
          <div className="lg:col-span-3 space-y-2">
            {saasTools.map((tool, i) => (
              <motion.button
                key={tool.name}
                onClick={() => toggle(i)}
                className={`w-full flex items-center justify-between p-3.5 rounded-xl border transition-all duration-300 text-left ${
                  selected.has(i)
                    ? "border-accent/40 bg-accent/5"
                    : "border-border/40 bg-card/30 opacity-60"
                }`}
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.04 }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors ${
                      selected.has(i) ? "border-accent bg-accent" : "border-muted-foreground/30"
                    }`}
                  >
                    {selected.has(i) && <Minus className="w-3 h-3 text-accent-foreground" />}
                  </div>
                  <span className="text-sm text-foreground font-medium">{tool.name}</span>
                </div>
                <span className={`text-sm font-semibold ${selected.has(i) ? "text-destructive line-through" : "text-muted-foreground"}`}>
                  ${tool.cost}/mo
                </span>
              </motion.button>
            ))}
          </div>

          {/* Results card */}
          <motion.div
            className="lg:col-span-2 sticky top-24"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
          >
            <div className="rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm p-6 space-y-5">
              <div className="text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">You currently pay</p>
                <p className="text-3xl font-bold text-destructive line-through">${totalSaaS}/mo</p>
              </div>

              <div className="border-t border-border/50" />

              <div className="text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Glass AI replaces all of it for</p>
                <p className="text-3xl font-bold text-success">${GLASS_PRICE}/mo</p>
              </div>

              <div className="border-t border-border/50" />

              <div className="text-center space-y-1">
                <div className="flex items-center justify-center gap-2">
                  <TrendingDown className="w-5 h-5 text-accent" />
                  <span className="text-2xl font-bold text-accent">${savings}/mo saved</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  That's <span className="text-foreground font-semibold">${yearlySavings}/year</span> back in your pocket
                </p>
              </div>

              <a
                href="/auth"
                className="block w-full text-center py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:scale-[1.02] transition-transform"
                style={{ boxShadow: "0 6px 24px hsl(var(--primary) / 0.3)" }}
              >
                Start Saving Now
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default SavingsCalculator;
