import { motion } from "framer-motion";
import { DollarSign, Pill, Plane, FileText, XCircle } from "lucide-react";

const useCases = [
  {
    icon: DollarSign,
    title: "Change 401(k) contributions",
    site: "Benefits portals",
    complexity: "High",
  },
  {
    icon: Pill,
    title: "Check medication coverage & copay",
    site: "Health plan portals",
    complexity: "Very High",
  },
  {
    icon: Plane,
    title: "Enroll in TSA PreCheck",
    site: "Government sites",
    complexity: "High",
  },
  {
    icon: FileText,
    title: "File an unemployment claim",
    site: "State portals",
    complexity: "Very High",
  },
  {
    icon: XCircle,
    title: "Cancel hidden subscriptions",
    site: "SaaS & consumer apps",
    complexity: "Medium-High",
  },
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
          The Tasks <span className="text-primary">Nobody Wants to Do</span>
        </h2>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Frustrating, multi-step tasks on confusing websites — solved with step-by-step guided navigation.
        </p>
      </motion.div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 max-w-6xl mx-auto">
        {useCases.map((uc, i) => (
          <motion.div
            key={uc.title}
            className="group p-5 rounded-xl border border-border hover:border-primary/30 bg-card transition-all duration-300 cursor-pointer"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
          >
            <uc.icon className="w-8 h-8 text-primary mb-3 group-hover:scale-110 transition-transform" />
            <h3 className="text-sm font-semibold text-foreground mb-1">{uc.title}</h3>
            <p className="text-xs text-muted-foreground">{uc.site}</p>
            <div className="mt-2">
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                uc.complexity === "Very High"
                  ? "bg-destructive/10 text-destructive"
                  : uc.complexity === "High"
                  ? "bg-accent/10 text-accent"
                  : "bg-primary/10 text-primary"
              }`}>
                {uc.complexity} complexity
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

export default UseCases;
