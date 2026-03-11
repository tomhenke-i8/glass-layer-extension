import { motion } from "framer-motion";
import { MessageSquare, Bot, CheckCircle2 } from "lucide-react";

const steps = [
  {
    icon: MessageSquare,
    number: "1",
    title: "Tell it what you need",
    description: "Type your goal in plain language — or pick a one-click task template. No code, no config, no setup.",
    color: "primary",
  },
  {
    icon: Bot,
    number: "2",
    title: "Approve each action",
    description: "Glass AI plans the steps and asks for your OK before every action. You stay in full control the entire time.",
    color: "accent",
  },
  {
    icon: CheckCircle2,
    number: "3",
    title: "Done",
    description: "Task complete. Full audit log, activity feed, and email summary available. Real results, zero guesswork.",
    color: "success",
  },
];

const HowItWorks = () => (
  <section className="py-28 relative">
    <div className="container mx-auto px-6 relative z-10">
      <motion.div
        className="text-center mb-16"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <p className="text-sm font-medium text-accent mb-3 tracking-wide uppercase">How it works</p>
        <h2 className="text-3xl md:text-5xl font-bold mb-4">
          Three steps. <span className="text-gradient-primary">Any task.</span>
        </h2>
        <p className="text-muted-foreground text-lg max-w-xl mx-auto">
          No terminal. No API keys. No documentation. Just tell it what you want done.
        </p>
      </motion.div>

      <div className="max-w-4xl mx-auto">
        <div className="grid md:grid-cols-3 gap-8 relative">
          <div className="hidden md:block absolute top-16 left-[20%] right-[20%] h-px bg-gradient-to-r from-primary/30 via-accent/30 to-success/30" />

          {steps.map((step, i) => (
            <motion.div
              key={step.title}
              className="relative text-center"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
            >
              <div className={`relative inline-flex items-center justify-center w-20 h-20 rounded-2xl mb-6 ${
                step.color === "primary" ? "bg-primary/10" : step.color === "accent" ? "bg-accent/10" : "bg-success/10"
              }`}>
                <step.icon className={`w-8 h-8 ${
                  step.color === "primary" ? "text-primary" : step.color === "accent" ? "text-accent" : "text-success"
                }`} />
                <span className={`absolute -top-2 -right-2 w-7 h-7 rounded-full text-sm font-bold flex items-center justify-center ${
                  step.color === "primary" ? "bg-primary text-primary-foreground" : step.color === "accent" ? "bg-accent text-accent-foreground" : "bg-success text-success-foreground"
                }`}>
                  {step.number}
                </span>
              </div>

              <h3 className="text-lg font-semibold text-foreground mb-2">{step.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-xs mx-auto">{step.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  </section>
);

export default HowItWorks;
