import { motion } from "framer-motion";
import { Mail, Calendar, Briefcase, Car, DollarSign } from "lucide-react";

const useCases = [
  {
    icon: Mail,
    title: "Draft & send emails",
    site: "Gmail, Outlook",
    story: "Compose, reply, and follow up — all from a chat command",
  },
  {
    icon: Calendar,
    title: "Schedule meetings",
    site: "Google Calendar",
    story: "Find open slots and send invites automatically",
  },
  {
    icon: Briefcase,
    title: "LinkedIn outreach",
    site: "LinkedIn",
    story: "Connection requests, messages, and follow-ups at scale",
  },
  {
    icon: Car,
    title: "Book an Uber",
    site: "Uber, Lyft",
    story: "Request a ride with a single command",
  },
  {
    icon: DollarSign,
    title: "Pay bills & cancel subscriptions",
    site: "Any billing portal",
    story: "Find the cancel button they hid from you",
  },
];

const UseCases = () => (
  <section className="py-28 relative bg-warm-radial">
    <div className="container mx-auto px-6 relative z-10">
      <motion.div
        className="text-center mb-16"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <p className="text-sm font-medium text-primary mb-3 tracking-wide uppercase">The Action-Engine at work</p>
        <h2 className="text-3xl md:text-5xl font-bold mb-4">
          We're not automating tasks. <span className="text-gradient-warm">We're eliminating entire software categories.</span>
        </h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Real actions on real websites — with your consent every step of the way. No demos. No simulations.
        </p>
      </motion.div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 max-w-6xl mx-auto">
        {useCases.map((uc, i) => (
          <motion.div
            key={uc.title}
            className="group p-5 rounded-2xl border border-border/50 bg-card/60 backdrop-blur-sm hover:border-primary/30 transition-all duration-500 cursor-pointer"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
            whileHover={{ y: -4 }}
          >
            <uc.icon className="w-8 h-8 text-primary mb-3 group-hover:scale-110 transition-transform" />
            <h3 className="text-sm font-semibold text-foreground mb-1">{uc.title}</h3>
            <p className="text-xs text-muted-foreground mb-2">{uc.site}</p>
            <p className="text-xs text-muted-foreground/70 italic">{uc.story}</p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

export default UseCases;
