import { motion } from "framer-motion";
import { DollarSign, Pill, Plane, FileText, XCircle } from "lucide-react";

const useCases = [
  {
    icon: DollarSign,
    title: "Change 401(k) contributions",
    site: "Benefits portals",
    story: "What used to take 20 minutes of hunting through menus",
  },
  {
    icon: Pill,
    title: "Check medication coverage",
    site: "Health plan portals",
    story: "No more deciphering formulary PDFs",
  },
  {
    icon: Plane,
    title: "Enroll in TSA PreCheck",
    site: "Government sites",
    story: "Navigate DHS.gov like a pro",
  },
  {
    icon: FileText,
    title: "File unemployment claims",
    site: "State portals",
    story: "Step-by-step through the maze",
  },
  {
    icon: XCircle,
    title: "Cancel hidden subscriptions",
    site: "SaaS & consumer apps",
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
        <p className="text-sm font-medium text-primary mb-3 tracking-wide uppercase">Real tasks, real help</p>
        <h2 className="text-3xl md:text-5xl font-bold mb-4">
          The tasks <span className="text-gradient-warm">nobody wants to do.</span>
        </h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Frustrating, multi-step tasks on confusing websites — solved with guided navigation.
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
