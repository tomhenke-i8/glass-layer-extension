import { motion } from "framer-motion";
import { Globe, Plug, ShieldCheck, Clock } from "lucide-react";

const stats = [
  { icon: Globe, value: "10,000+", label: "Websites supported" },
  { icon: Clock, value: "<2 min", label: "Average task time" },
  { icon: ShieldCheck, value: "HIPAA", label: "Compliant by default" },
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
