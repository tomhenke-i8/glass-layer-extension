import { motion } from "framer-motion";
import { ShieldCheck, Lock, Eye, Fingerprint } from "lucide-react";

const pillars = [
  {
    icon: Lock,
    title: "Local-First Processing",
    desc: "Your passwords and credentials never leave your device. Glass AI acts on your machine, not in the cloud.",
  },
  {
    icon: Eye,
    title: "Per-Action Consent",
    desc: "Every sensitive action requires your explicit approval. Nothing happens behind your back — ever.",
  },
  {
    icon: Fingerprint,
    title: "Zero Data Harvesting",
    desc: "We don't train on your data. Your browsing, CRM, and workflows stay private by design.",
  },
  {
    icon: ShieldCheck,
    title: "Full Audit Trail",
    desc: "Every agent action is logged with timestamps and screenshots. Review anything, anytime.",
  },
];

const TrustSecurity = () => (
  <section className="py-28 relative overflow-hidden" id="security">
    <div className="absolute inset-0 bg-gradient-to-b from-background via-card/30 to-background" />

    <div className="container mx-auto px-6 relative z-10">
      <motion.div
        className="text-center mb-16"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <p className="text-sm font-medium text-success mb-3 tracking-wide uppercase flex items-center justify-center gap-2">
          <ShieldCheck className="w-4 h-4" />
          Security &amp; Privacy
        </p>
        <h2 className="text-3xl md:text-5xl font-bold mb-4">
          The <span className="text-gradient-warm">'Glass' Principle</span>
        </h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto leading-relaxed">
          Transparency is non-negotiable for autonomous AI. Your passwords never leave your device.
          Your data stays yours. Every action is visible, auditable, and consent-gated.
        </p>
      </motion.div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 max-w-5xl mx-auto">
        {pillars.map((item, i) => (
          <motion.div
            key={item.title}
            className="p-6 rounded-2xl border border-border/50 bg-card/40 backdrop-blur-sm hover:border-success/20 transition-all duration-500 text-center"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
          >
            <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center mx-auto mb-4">
              <item.icon className="w-6 h-6 text-success" />
            </div>
            <h3 className="text-sm font-semibold text-foreground mb-2">{item.title}</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
          </motion.div>
        ))}
      </div>

      <motion.p
        className="text-center text-sm text-muted-foreground mt-10"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ delay: 0.4 }}
      >
        🔒 Multiple Patents Pending · A product of Innov8Health LLC
      </motion.p>
    </div>
  </section>
);

export default TrustSecurity;
