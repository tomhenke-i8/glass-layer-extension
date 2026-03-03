import { motion } from "framer-motion";
import { Database, Search, Brain, BarChart3, Lock } from "lucide-react";

const capabilities = [
  {
    icon: Database,
    title: "Passive Capture",
    desc: "Silently captures URLs, interactions, AI conversations, and media consumption as you browse.",
  },
  {
    icon: Search,
    title: "Semantic Search",
    desc: '"What AI video did I watch last week?" — vector embeddings enable natural language queries.',
  },
  {
    icon: Brain,
    title: "Daily AI Synthesis",
    desc: "Multi-agent council compares the day's observations and produces strategic insights.",
  },
  {
    icon: BarChart3,
    title: "Auto-CRM",
    desc: "Extracts prospect info from LinkedIn and email browsing to populate CRM records automatically.",
  },
];

const SecondBrain = () => (
  <section className="py-32 relative overflow-hidden">
    {/* Subtle grid background */}
    <div className="absolute inset-0 bg-grid opacity-30" />
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full bg-primary/5 blur-[200px]" />

    <div className="container mx-auto px-6 relative z-10">
      <motion.div
        className="text-center mb-16"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border mb-6 bg-card">
          <Database className="w-4 h-4 text-primary" />
          <span className="text-sm text-muted-foreground">Perpetual Observer</span>
        </div>
        <h2 className="text-4xl md:text-5xl font-bold mb-4">
          Your <span className="text-primary">Second Brain</span>
        </h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Glass Companion passively captures 70-90% of your digital activity and stores it as a queryable,
          searchable repository — your personal memory layer for the web.
        </p>
      </motion.div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto mb-12">
        {capabilities.map((cap, i) => (
          <motion.div
            key={cap.title}
            className="p-5 rounded-xl border border-border bg-card/50"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
          >
            <cap.icon className="w-8 h-8 text-primary mb-3" />
            <h3 className="text-sm font-semibold text-foreground mb-1">{cap.title}</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">{cap.desc}</p>
          </motion.div>
        ))}
      </div>

      {/* Privacy note */}
      <motion.div
        className="max-w-2xl mx-auto rounded-xl border border-border bg-card p-6 flex items-start gap-4"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <Lock className="w-6 h-6 text-primary shrink-0 mt-0.5" />
        <div>
          <h4 className="text-sm font-semibold text-foreground mb-1">Privacy First — Always</h4>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Local-first with 30-day rolling IndexedDB buffer. Cloud sync is encrypted and opt-in.
            HIPAA auto-masking detects and redacts sensitive data before it's ever processed.
            You control exactly what's captured with configurable privacy tiers.
          </p>
          <p className="text-[10px] text-muted-foreground/60 mt-2">
            Estimated cost: ~$0.05-0.20/day for personal use (~$1.50-6.00/month)
          </p>
        </div>
      </motion.div>
    </div>
  </section>
);

export default SecondBrain;
