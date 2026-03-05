import { motion } from "framer-motion";
import { ShieldCheck, Globe, Navigation, Zap, Lock, Brain } from "lucide-react";

const features = [
  {
    icon: ShieldCheck,
    title: "Guidance You Can Trust",
    description: "Every suggestion is independently verified by 3 AI checks before you see it — so you never click the wrong thing.",
    accent: "primary",
  },
  {
    icon: Globe,
    title: "Works on Any Website",
    description: "From government portals to banking apps to HR systems — no setup, no integrations, no pre-recording required.",
    accent: "primary",
  },
  {
    icon: Navigation,
    title: "Real-Time, Step-by-Step",
    description: "See exactly where to click, what to type, and when to submit — highlighted right on the page as you go.",
    accent: "accent",
  },
  {
    icon: Zap,
    title: "Instant Answers",
    description: "Common tasks load guidance before you even ask. Feels like the website already knows what you need.",
    accent: "accent",
  },
  {
    icon: Lock,
    title: "Your Data Stays Yours",
    description: "Local-first processing with HIPAA-grade auto-masking. Nothing leaves your device unless you explicitly allow it.",
    accent: "primary",
  },
  {
    icon: Brain,
    title: "Never Forget Anything",
    description: "Ask 'What was that confirmation number?' and get answers instantly from your browsing history.",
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
          <p className="text-sm font-medium text-primary mb-3 tracking-wide uppercase">Why Glass AI</p>
          <h2 className="text-3xl md:text-5xl font-bold mb-4">
            The web wasn't built for you.
            <br />
            <span className="text-gradient-warm">We fixed that.</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Stop struggling with confusing websites. Get guided to the finish line — every time.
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
              {/* Subtle corner glow on hover */}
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
