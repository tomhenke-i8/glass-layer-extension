import { motion } from "framer-motion";
import { MessageSquare, MousePointerClick, CheckCircle2 } from "lucide-react";

const steps = [
  {
    icon: MessageSquare,
    number: "1",
    title: "Tell it what you need",
    description: "Type your goal in plain language — like asking a friend who knows every website.",
  },
  {
    icon: MousePointerClick,
    number: "2",
    title: "Follow the arrows",
    description: "Glass AI highlights exactly where to click, what to fill in, and what to submit — right on the page.",
  },
  {
    icon: CheckCircle2,
    number: "3",
    title: "Done",
    description: "Task complete. No guesswork, no searching through help articles, no calling support.",
  },
];

const HowItWorks = () => (
  <section className="py-32 relative">
    <div className="container mx-auto px-6 relative z-10">
      <motion.div
        className="text-center mb-16"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <h2 className="text-4xl md:text-5xl font-bold mb-4">
          Three Steps. <span className="text-primary">Any Task.</span>
        </h2>
        <p className="text-muted-foreground text-lg max-w-xl mx-auto">
          No tutorials to watch. No documentation to read. Just results.
        </p>
      </motion.div>

      <div className="max-w-4xl mx-auto grid md:grid-cols-3 gap-8">
        {steps.map((step, i) => (
          <motion.div
            key={step.title}
            className="relative text-center"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.15 }}
          >
            {/* Connector line */}
            {i < steps.length - 1 && (
              <div className="hidden md:block absolute top-10 left-[60%] w-[80%] h-px bg-border" />
            )}

            <div className="relative inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-primary/10 mb-6">
              <step.icon className="w-8 h-8 text-primary" />
              <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center">
                {step.number}
              </span>
            </div>

            <h3 className="text-lg font-semibold text-foreground mb-2">{step.title}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-xs mx-auto">{step.description}</p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

export default HowItWorks;
