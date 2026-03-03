import { motion } from "framer-motion";
import { ArrowRight, Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";

const CTA = () => {
  const navigate = useNavigate();

  return (
    <section className="py-32 relative">
      <div className="absolute inset-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-primary/5 blur-[150px]" />
      </div>
      <div className="container mx-auto px-6 relative z-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <Zap className="w-8 h-8 text-accent mx-auto mb-6" />
          <h2 className="text-4xl md:text-6xl font-bold mb-6">
            Stop searching.
            <br />
            <span className="text-primary">Start doing.</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-lg mx-auto mb-10">
            The intelligence layer for getting things done on the web.
            From intent to completion in one guided session.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => navigate('/download')}
              className="group px-10 py-4 rounded-lg bg-primary text-primary-foreground font-semibold text-lg hover:scale-105 transition-transform inline-flex items-center gap-2"
            >
              Install Glass Companion
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => navigate('/demo')}
              className="px-10 py-4 rounded-lg border border-border text-foreground font-medium text-lg hover:bg-card transition-colors"
            >
              Watch the Demo
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default CTA;
