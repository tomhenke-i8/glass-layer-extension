import { motion } from "framer-motion";
import { Brain, Eye, Zap, BarChart3, Shield, Users } from "lucide-react";

const features = [
  {
    icon: Brain,
    title: "AI Guidance Engine",
    description: "Natural language goals translated into step-by-step visual coaching using advanced LLMs.",
  },
  {
    icon: Eye,
    title: "Hybrid DOM + Vision",
    description: "Intelligent page analysis combining DOM parsing and vision models for pixel-perfect accuracy.",
  },
  {
    icon: Zap,
    title: "Real-Time Adaptation",
    description: "Dynamically reassesses and adjusts guidance when pages change or users deviate from the plan.",
  },
  {
    icon: BarChart3,
    title: "Daily Insights Report",
    description: "Personalized productivity analysis with automation suggestions and tool recommendations.",
  },
  {
    icon: Shield,
    title: "Privacy-First",
    description: "Client-side PII redaction, local processing, and explicit consent for every data interaction.",
  },
  {
    icon: Users,
    title: "Share & Discover",
    description: "Create shareable guides from your sessions and discover community-curated workflows.",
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
            <span className="text-primary">Intelligent</span> by Design
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Every feature engineered for maximum utility from day one.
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
