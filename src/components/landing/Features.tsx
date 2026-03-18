import { motion } from "framer-motion";
import { MessageSquare, LayoutTemplate, Shield, Zap, FileText, Package } from "lucide-react";

const features = [
  {
    icon: MessageSquare,
    title: "Chat-First Interface",
    description: "Tell Glass AI what you need in plain language. It plans the steps, then executes — with your approval at every stage.",
    accent: "primary",
  },
  {
    icon: LayoutTemplate,
    title: "One-Click Task Templates",
    description: "Pre-built agents for common tasks: cancel subscriptions, pay bills, send emails, schedule meetings — no setup needed.",
    accent: "primary",
  },
  {
    icon: Shield,
    title: "Per-Action Consent",
    description: "You approve every single action before it happens. Nothing runs without your explicit OK. Safe Web Mode keeps you protected.",
    accent: "accent",
  },
  {
    icon: Zap,
    title: "Real-World Actions",
    description: "Email, calendar, LinkedIn, Uber, bill pay, government portals — Glass AI works across the real web, not just demos.",
    accent: "accent",
  },
  {
    icon: FileText,
    title: "Full Audit Log",
    description: "Every action is logged with timestamps, screenshots, and results. Review what your agent did at any time in the activity feed.",
    accent: "primary",
  },
  {
    icon: Package,
    title: "Agent Marketplace",
    description: "Discover agents built by others, or publish your own. Browse by category, install with one click, and start running immediately.",
    accent: "primary",
  },
];

const Features = () => {
  return (
    <section className="py-28 relative bg-editorial-gradient">
      <div className="container mx-auto px-6 relative z-10">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <p className="text-sm font-medium text-primary mb-3 tracking-wide uppercase">The Action-Engine</p>
          <h2 className="text-3xl md:text-5xl font-bold mb-4">
            Your AI should pay for itself.
            <br />
            <span className="text-gradient-warm">Ours does.</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Stop paying for software. Start leveraging an AI that acts — with full transparency, consent, and zero setup.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              className="group relative p-6 rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm hover:border-primary/30 transition-all duration-500"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
            >
              <div className="absolute top-0 right-0 w-24 h-24 rounded-tr-2xl bg-primary/0 group-hover:bg-primary/5 blur-2xl transition-all duration-500" />
              
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 transition-colors ${
                feature.accent === "accent" 
                  ? "bg-accent/10 group-hover:bg-accent/20" 
                  : "bg-primary/10 group-hover:bg-primary/20"
              }`}>
                <feature.icon className={`w-5 h-5 ${feature.accent === "accent" ? "text-accent" : "text-primary"}`} />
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
