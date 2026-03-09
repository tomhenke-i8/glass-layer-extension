import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";

const CTA = () => {
  const navigate = useNavigate();

  return (
    <section className="py-32 relative overflow-hidden">
      {/* Warm ambient glow */}
      <div className="absolute inset-0 bg-warm-radial" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-primary/5 blur-[150px]" />
      <div className="absolute top-1/3 left-1/3 w-[400px] h-[400px] rounded-full bg-accent/[0.03] blur-[120px]" />

      <div className="container mx-auto px-6 relative z-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-primary/20 mb-8 bg-primary/5">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span className="text-sm text-primary font-medium">Free to start</span>
          </div>

          <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
            Your time is worth
            <br />
            <span className="text-gradient-warm">more than this.</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-lg mx-auto mb-10 leading-relaxed">
            Every minute you spend lost on a confusing website is a minute stolen from what matters. 
            Let Glass AI guide you to done.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => navigate('/download')}
              className="group px-10 py-4 rounded-xl bg-primary text-primary-foreground font-semibold text-lg hover:scale-[1.03] transition-all inline-flex items-center gap-2 shadow-lg"
              style={{ boxShadow: "0 8px 32px hsl(174 72% 50% / 0.3)" }}
            >
              Install Glass AI
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => navigate('/demo')}
              className="px-10 py-4 rounded-xl border border-border text-foreground font-medium text-lg hover:border-primary/30 hover:bg-card/50 transition-all"
            >
              See the Demo
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default CTA;
