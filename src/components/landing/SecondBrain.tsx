import { motion } from "framer-motion";
import { Database, Search, Brain, BarChart3, Lock } from "lucide-react";

const capabilities = [
  {
    icon: Database,
    title: "Passive Capture",
    desc: "Silently captures URLs, interactions, and conversations as you browse — building your personal knowledge base.",
  },
  {
    icon: Search,
    title: "Semantic Search",
    desc: '"What AI video did I watch last week?" — natural language queries across your entire browsing history.',
  },
  {
    icon: Brain,
    title: "Daily AI Synthesis",
    desc: "Multi-agent analysis compares the day's observations and produces strategic insights you'd never spot alone.",
  },
  {
    icon: BarChart3,
    title: "Auto-CRM",
    desc: "Extracts prospect info from LinkedIn and email to populate CRM records — automatically, in the background.",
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
        <p className="text-sm font-medium text-accent mb-3 tracking-wide uppercase">Beyond task guidance</p>
        <h2 className="text-3xl md:text-5xl font-bold mb-4">
          Your <span className="text-gradient-warm">Second Brain</span>
        </h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto leading-relaxed">
          Glass AI passively captures your digital activity and stores it as a 
          searchable, queryable repository — your personal memory layer for the web.
        </p>
      </motion.div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 max-w-5xl mx-auto mb-12">
        {capabilities.map((cap, i) => (
          <motion.div
            key={cap.title}
            className="p-5 rounded-2xl border border-border/50 bg-card/40 backdrop-blur-sm hover:border-primary/20 transition-all duration-500"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
          >
            <cap.icon className="w-8 h-8 text-accent mb-3" />
            <h3 className="text-sm font-semibold text-foreground mb-1">{cap.title}</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">{cap.desc}</p>
          </motion.div>
        ))}
      </div>

      {/* Privacy card */}
      <motion.div
        className="max-w-2xl mx-auto rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm p-6 flex items-start gap-4"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h4 className="text-sm font-semibold text-foreground mb-1">Privacy First — Always</h4>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Local-first with 30-day rolling storage. Cloud sync is encrypted and opt-in.
            HIPAA auto-masking detects and redacts sensitive data before it's ever processed.
            You control exactly what's captured with configurable privacy tiers.
          </p>
        </div>
      </motion.div>
    </div>
  </section>
);

export default SecondBrain;
