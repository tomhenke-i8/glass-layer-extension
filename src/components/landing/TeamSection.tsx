import { motion } from "framer-motion";
import { Shield, Award, Building2 } from "lucide-react";

const TeamSection = () => (
  <section className="py-20 border-t border-border/30">
    <div className="container mx-auto px-6">
      <motion.div
        className="max-w-3xl mx-auto text-center mb-12"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <p className="text-sm font-medium text-accent mb-3 tracking-wide uppercase">Who's behind Glass AI</p>
        <h2 className="text-3xl md:text-4xl font-bold mb-4">
          Built by people who <span className="text-gradient-warm">ship products.</span>
        </h2>
        <p className="text-muted-foreground text-lg leading-relaxed">
          Glass AI is created by Innov8Health LLC — a team obsessed with making autonomous AI safe, 
          useful, and accessible for professionals and everyday users alike.
        </p>
      </motion.div>

      <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
        {[
          {
            icon: Building2,
            title: "Innov8Health LLC",
            description: "Registered US company. Real business, real accountability. Multiple patents pending on our Action-Engine architecture.",
          },
          {
            icon: Shield,
            title: "Privacy-First Design",
            description: "Per-action consent, client-side PII redaction, and configurable data residency. Your data stays yours — always.",
          },
          {
            icon: Award,
            title: "Open-Source Foundation",
            description: "Built on OpenClaw — our open-source agent engine. Transparent architecture you can inspect, not a black box.",
          },
        ].map((item, i) => (
          <motion.div
            key={item.title}
            className="p-6 rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
          >
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
              <item.icon className="w-5 h-5 text-primary" />
            </div>
            <h3 className="text-base font-semibold text-foreground mb-2">{item.title}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
          </motion.div>
        ))}
      </div>

      <motion.div
        className="mt-10 text-center"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
      >
        <a
          href="mailto:hello@glassai.dev"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-border/50 text-sm text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors"
        >
          Questions? Reach us at hello@glassai.dev
        </a>
      </motion.div>
    </div>
  </section>
);

export default TeamSection;
