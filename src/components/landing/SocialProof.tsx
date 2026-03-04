import { motion } from "framer-motion";
import { Globe, Plug, ShieldCheck, Clock } from "lucide-react";

const differentiators = [
  { icon: Globe, label: "Works on 10,000+ websites" },
  { icon: Plug, label: "Zero setup required" },
  { icon: ShieldCheck, label: "HIPAA-compliant by default" },
  { icon: Clock, label: "Average task: under 2 minutes" },
];

const SocialProof = () => (
  <section className="py-12 border-y border-border bg-card/30">
    <div className="container mx-auto px-6">
      <motion.div
        className="flex flex-wrap justify-center gap-8 md:gap-16"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
      >
        {differentiators.map((d) => (
          <div key={d.label} className="flex items-center gap-2 text-muted-foreground">
            <d.icon className="w-5 h-5 text-primary" />
            <span className="text-sm font-medium">{d.label}</span>
          </div>
        ))}
      </motion.div>
    </div>
  </section>
);

export default SocialProof;
