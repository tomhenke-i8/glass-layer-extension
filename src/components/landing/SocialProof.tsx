import { motion } from "framer-motion";
import { Shield, Clock, Bot, Plug, Star, Quote } from "lucide-react";

const stats = [
  { icon: Bot, value: "100+", label: "Agent templates" },
  { icon: Clock, value: "14 days", label: "Free trial" },
  { icon: Shield, value: "Per-action", label: "User consent" },
  { icon: Plug, value: "Zero", label: "Setup required" },
];

const testimonials = [
  {
    quote: "I canceled 4 subscriptions I forgot about in under 2 minutes. Glass AI literally paid for itself on day one.",
    name: "Sarah K.",
    role: "Freelance Designer",
    rating: 5,
  },
  {
    quote: "Finally, an AI agent my parents could use. No terminal, no API keys — just tell it what you need.",
    name: "Marcus R.",
    role: "Product Manager",
    rating: 5,
  },
  {
    quote: "The per-action consent model is brilliant. I actually trust it to handle my email outreach.",
    name: "Priya D.",
    role: "Startup Founder",
    rating: 5,
  },
];

const SocialProof = () => (
  <section className="py-20 border-y border-border/30">
    <div className="container mx-auto px-6">
      {/* Stats row */}
      <motion.div
        className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-16"
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
      >
        {stats.map((s) => (
          <div key={s.label} className="text-center">
            <s.icon className="w-5 h-5 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">{s.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
          </div>
        ))}
      </motion.div>

      {/* Testimonials */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <p className="text-center text-sm font-medium text-muted-foreground uppercase tracking-wider mb-8">
          Early access feedback
        </p>
        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((t) => (
            <div
              key={t.name}
              className="relative p-6 rounded-2xl border border-border/50 bg-card/50 backdrop-blur-sm"
            >
              <Quote className="w-4 h-4 text-primary/30 absolute top-4 right-4" />
              <div className="flex gap-0.5 mb-3">
                {Array.from({ length: t.rating }).map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-primary text-primary" />
                ))}
              </div>
              <p className="text-sm text-foreground leading-relaxed mb-4">{t.quote}</p>
              <div>
                <p className="text-sm font-semibold text-foreground">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  </section>
);

export default SocialProof;
