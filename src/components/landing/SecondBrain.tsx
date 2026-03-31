import { motion } from "framer-motion";
import { Package, Star, Shield, Download } from "lucide-react";

const highlights = [
  {
    icon: Package,
    title: "Browse by Category",
    desc: "Sales, email, productivity, finance, social, research — find the right agent for any job.",
  },
  {
    icon: Download,
    title: "One-Click Install",
    desc: "Install any agent and run it immediately. No configuration, no API keys, no coding required.",
  },
  {
    icon: Star,
    title: "Community Ratings",
    desc: "See install counts, ratings, and verified badges so you know which agents deliver results.",
  },
  {
    icon: Shield,
    title: "Publish Your Own",
    desc: "Built a great workflow? Package it as an agent and share it with the Glass AI community.",
  },
];

const SecondBrain = () => (
  <section className="py-28 relative overflow-hidden">
    <div className="absolute inset-0 bg-editorial-gradient" />
    <div className="absolute inset-0 bg-grid opacity-20" />

    <div className="container mx-auto px-6 relative z-10">
      <motion.div
        className="text-center mb-16"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <p className="text-sm font-medium text-accent mb-3 tracking-wide uppercase">Agent Marketplace</p>
        <h2 className="text-3xl md:text-5xl font-bold mb-4">
          Discover & share <span className="text-gradient-warm">powerful agents</span>
        </h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto leading-relaxed">
          Browse a growing library of community-built agents, or publish your own.
          Every agent runs with full consent controls and audit logging.
        </p>
      </motion.div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 max-w-5xl mx-auto mb-12">
        {highlights.map((item, i) => (
          <motion.div
            key={item.title}
            className="p-5 rounded-2xl border border-border/50 bg-card/40 backdrop-blur-sm hover:border-primary/20 transition-all duration-500"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
          >
            <item.icon className="w-8 h-8 text-accent mb-3" />
            <h3 className="text-sm font-semibold text-foreground mb-1">{item.title}</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

export default SecondBrain;
