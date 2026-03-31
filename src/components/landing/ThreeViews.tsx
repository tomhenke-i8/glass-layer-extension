import { motion } from "framer-motion";
import { Sparkles, Briefcase, Terminal, ArrowRight } from "lucide-react";

const views = [
  {
    icon: Sparkles,
    name: "Personal",
    tagline: "For everyone",
    description: "Simple chat interface. One-click templates for bills, subscriptions, travel, and events. No setup required — just tell it what you need.",
    color: "primary",
    features: ["Chat-first interface", "Task templates", "My Creations gallery"],
  },
  {
    icon: Briefcase,
    name: "Professional",
    tagline: "For business users",
    description: "Same AI engine, focused on business results. Your CRM builds itself as the agent works. Run email campaigns, book meetings, and track deals.",
    color: "accent",
    features: ["Auto-built CRM", "Email campaigns", "Booking & scheduling"],
  },
  {
    icon: Terminal,
    name: "OpenClaw",
    tagline: "For developers & power users",
    description: "Full visibility into every action the agent takes. See the API calls, customize the steps, and control the engine directly. Same safety layer underneath.",
    color: "destructive",
    features: ["Full transparency view", "Developer console", "Customizable workflows"],
  },
];

const ThreeViews = () => (
  <section className="py-28 relative">
    <div className="container mx-auto px-6 relative z-10">
      <motion.div
        className="text-center mb-16"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <p className="text-sm font-medium text-accent mb-3 tracking-wide uppercase">One engine, three interfaces</p>
        <h2 className="text-3xl md:text-5xl font-bold mb-4">
          Same power. <span className="text-gradient-warm">Your style.</span>
        </h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Every view runs the exact same OpenClaw agent engine underneath. 
          Pick the interface that fits how you work — switch anytime.
        </p>
      </motion.div>

      <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
        {views.map((view, i) => (
          <motion.div
            key={view.name}
            className="group relative p-6 rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm hover:border-primary/30 transition-all duration-500 flex flex-col"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.12 }}
          >
            {/* Icon */}
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${
              view.color === "primary" ? "bg-primary/10" :
              view.color === "accent" ? "bg-accent/10" :
              "bg-destructive/10"
            }`}>
              <view.icon className={`w-6 h-6 ${
                view.color === "primary" ? "text-primary" :
                view.color === "accent" ? "text-accent" :
                "text-destructive"
              }`} />
            </div>

            {/* Title */}
            <h3 className="text-xl font-bold text-foreground mb-1">{view.name}</h3>
            <p className={`text-xs font-medium mb-3 ${
              view.color === "primary" ? "text-primary" :
              view.color === "accent" ? "text-accent" :
              "text-destructive"
            }`}>{view.tagline}</p>

            {/* Description */}
            <p className="text-sm text-muted-foreground leading-relaxed mb-4 flex-1">{view.description}</p>

            {/* Feature pills */}
            <div className="flex flex-wrap gap-2">
              {view.features.map((f) => (
                <span
                  key={f}
                  className="px-2.5 py-1 rounded-full border border-border/50 bg-secondary/50 text-[11px] text-muted-foreground"
                >
                  {f}
                </span>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Connector line */}
      <motion.div
        className="text-center mt-10"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
      >
        <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-primary/20 bg-primary/5 text-sm text-primary">
          <ArrowRight className="w-4 h-4" />
          Switch between views anytime — your data and agents carry over
        </div>
      </motion.div>
    </div>
  </section>
);

export default ThreeViews;
