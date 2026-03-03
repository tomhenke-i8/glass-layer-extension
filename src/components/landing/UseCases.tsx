import { motion } from "framer-motion";
import { Linkedin, CreditCard, Mail, Settings } from "lucide-react";

const useCases = [
  { icon: Linkedin, title: "Change profile picture on LinkedIn", site: "linkedin.com" },
  { icon: CreditCard, title: "Find cancellation page on Netflix", site: "netflix.com" },
  { icon: Mail, title: "Set up email filters in Gmail", site: "gmail.com" },
  { icon: Settings, title: "Download bank statement", site: "chase.com" },
];

const UseCases = () => (
  <section className="py-32 relative">
    <div className="container mx-auto px-6 relative z-10">
      <motion.div
        className="text-center mb-16"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <h2 className="text-4xl md:text-5xl font-bold mb-4">
          Works <span className="text-primary">Everywhere</span>
        </h2>
        <p className="text-muted-foreground text-lg max-w-xl mx-auto">
          Pre-configured quick actions ready to go on day one.
        </p>
      </motion.div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
        {useCases.map((uc, i) => (
          <motion.div
            key={uc.title}
            className="group p-5 rounded-xl border border-border hover:border-primary/30 bg-card transition-all duration-300 cursor-pointer"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
          >
            <uc.icon className="w-8 h-8 text-primary mb-3 group-hover:scale-110 transition-transform" />
            <h3 className="text-sm font-semibold text-foreground mb-1">{uc.title}</h3>
            <p className="text-xs text-muted-foreground">{uc.site}</p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

export default UseCases;
