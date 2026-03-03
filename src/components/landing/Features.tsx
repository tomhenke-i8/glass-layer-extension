import { motion } from "framer-motion";
import { Brain, Eye, Zap, ShieldCheck, Cpu, Database } from "lucide-react";

const features = [
  {
    icon: Brain,
    title: "Multi-Agent Watchdog AI",
    description: "One agent guides. Three watchdogs independently verify every step before you see it — reducing hallucinations by ~85%.",
  },
  {
    icon: Eye,
    title: "Hybrid DOM + Vision",
    description: "Fast DOM parsing handles 80%+ of pages. Vision models handle Canvas-based apps and obfuscated UIs as a fallback.",
  },
  {
    icon: Zap,
    title: "Sense → Analyze → Act",
    description: "A continuous processing loop that senses the page, analyzes your intent, and renders guidance — all in under 500ms.",
  },
  {
    icon: Cpu,
    title: "Speculative Pre-Computation",
    description: "Predicts your top 3-5 intents on page load and pre-generates guidance plans. Common tasks feel instant.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy by Design",
    description: "HIPAA auto-masking, configurable privacy tiers, local-first processing. Your data never leaves your device unless you allow it.",
  },
  {
    icon: Database,
    title: "Second Brain Memory",
    description: "Passively captures your digital activity into a queryable repository. Ask 'What was that site I visited last week?' and get answers.",
  },
];

const Features = () => {
  return (
    <section className="py-32 relative">
      <div className="container mx-auto px-6 relative z-10">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="text-primary">Architecture</span> That Earns Trust
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Every feature engineered for accuracy, speed, and privacy — not just productivity.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              className="group p-6 rounded-xl border border-border hover:border-primary/30 bg-card transition-all duration-300"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
            >
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                <feature.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold text-lg text-foreground mb-2">{feature.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
