import { motion } from "framer-motion";
import { ShieldCheck, Globe, Navigation, Zap, Lock, Brain } from "lucide-react";

const features = [
  {
    icon: ShieldCheck,
    title: "Guidance You Can Trust",
    description: "Every suggestion is independently verified by 3 AI checks before you see it — so you never click the wrong thing.",
  },
  {
    icon: Globe,
    title: "Works on Any Website",
    description: "From government portals to banking apps to HR systems — no setup, no integrations, no pre-recording required.",
  },
  {
    icon: Navigation,
    title: "Real-Time, Step-by-Step",
    description: "See exactly where to click, what to type, and when to submit — highlighted right on the page as you go.",
  },
  {
    icon: Zap,
    title: "Instant Answers",
    description: "Common tasks load guidance before you even ask. Feels like the website already knows what you need.",
  },
  {
    icon: Lock,
    title: "Your Data Stays Yours",
    description: "Local-first processing with HIPAA-grade auto-masking. Nothing leaves your device unless you explicitly allow it.",
  },
  {
    icon: Brain,
    title: "Never Forget Anything",
    description: "Ask 'What was that confirmation number?' or 'Where did I see that policy?' and get answers instantly from your browsing history.",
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
            Why People <span className="text-primary">Switch to Glass AI</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Stop struggling with confusing websites. Get guided to the finish line — every time.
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
