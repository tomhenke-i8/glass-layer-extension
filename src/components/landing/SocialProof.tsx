import { motion } from "framer-motion";
import { Shield, Clock, Bot, Plug } from "lucide-react";

const stats = [
  { icon: Bot, value: "100+", label: "Agent templates" },
  { icon: Clock, value: "14 days", label: "Free trial" },
  { icon: Shield, value: "Per-action", label: "User consent" },
  { icon: Plug, value: "Zero", label: "Setup required" },
];

const SocialProof = () => (
  <section className="py-16 border-y border-border/30">
    <div className="container mx-auto px-6">
      <motion.div
        className="grid grid-cols-2 md:grid-cols-4 gap-8"
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
      >
        {stats.map((s) => (
          <div key={s.label} className="text-center">
            <s.icon className="w-5 h-5 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">{s.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
          </div>
        ))}
      </motion.div>
    </div>
  </section>
);

export default SocialProof;
