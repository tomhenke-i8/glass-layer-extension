import { motion } from "framer-motion";
import { Check, X, Shield, Laptop, Terminal } from "lucide-react";

const rows = [
  { feature: "Setup required", glass: "One download", raw: "Python, Node, Docker, .env files" },
  { feature: "Runs where", glass: "Your Mac — nothing exposed", raw: "VPS or local server with open ports" },
  { feature: "Action safety", glass: "Per-action consent gates", raw: "Runs unsupervised by default" },
  { feature: "Audit trail", glass: "Full log with screenshots", raw: "DIY logging (if you remember)" },
  { feature: "Kill switch", glass: "One-click pause all agents", raw: "Kill the process and hope" },
  { feature: "Banking / PII detection", glass: "Auto-pause on sensitive sites", raw: "No built-in protection" },
  { feature: "Task templates", glass: "120+ ready to go", raw: "Write your own from scratch" },
  { feature: "Updates", glass: "Auto-update, no downtime", raw: "git pull, rebuild, redeploy" },
];

const Comparison = () => {
  return (
    <section className="py-28 relative bg-editorial-gradient">
      <div className="container mx-auto px-6 relative z-10">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <p className="text-sm font-medium text-primary mb-3 tracking-wide uppercase">
            The honest comparison
          </p>
          <h2 className="text-3xl md:text-5xl font-bold mb-4">
            Glass AI vs.{" "}
            <span className="text-gradient-warm">raw OpenClaw</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Same engine underneath. Radically different experience.
          </p>
        </motion.div>

        <motion.div
          className="max-w-4xl mx-auto rounded-2xl border border-border/50 overflow-hidden bg-card/60 backdrop-blur-sm"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          {/* Header */}
          <div className="grid grid-cols-3 border-b border-border/50">
            <div className="p-4 md:p-5" />
            <div className="p-4 md:p-5 text-center border-x border-border/50 bg-primary/5">
              <div className="flex items-center justify-center gap-2 mb-1">
                <Laptop className="w-4 h-4 text-primary" />
                <span className="font-semibold text-foreground text-sm md:text-base">Glass AI</span>
              </div>
              <span className="text-[10px] md:text-xs text-muted-foreground">Runs on your Mac</span>
            </div>
            <div className="p-4 md:p-5 text-center">
              <div className="flex items-center justify-center gap-2 mb-1">
                <Terminal className="w-4 h-4 text-muted-foreground" />
                <span className="font-semibold text-foreground text-sm md:text-base">Raw OpenClaw</span>
              </div>
              <span className="text-[10px] md:text-xs text-muted-foreground">Self-hosted CLI</span>
            </div>
          </div>

          {/* Rows */}
          {rows.map((row, i) => (
            <motion.div
              key={row.feature}
              className={`grid grid-cols-3 ${i < rows.length - 1 ? "border-b border-border/30" : ""}`}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.04 }}
            >
              <div className="p-3 md:p-4 flex items-center">
                <span className="text-xs md:text-sm text-foreground font-medium">{row.feature}</span>
              </div>
              <div className="p-3 md:p-4 flex items-center gap-2 border-x border-border/30 bg-primary/[0.02]">
                <Check className="w-4 h-4 text-primary shrink-0" />
                <span className="text-xs md:text-sm text-muted-foreground">{row.glass}</span>
              </div>
              <div className="p-3 md:p-4 flex items-center gap-2">
                <X className="w-4 h-4 text-destructive/60 shrink-0" />
                <span className="text-xs md:text-sm text-muted-foreground">{row.raw}</span>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Bottom CTA */}
        <motion.div
          className="text-center mt-10"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
        >
          <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-primary/20 bg-primary/5 text-sm text-primary">
            <Shield className="w-4 h-4" />
            Same OpenClaw power. No VPS. No exposed ports. No risk.
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default Comparison;
