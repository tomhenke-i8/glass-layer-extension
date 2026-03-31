import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";

const CTA = () => {
  const navigate = useNavigate();

  return (
    <section className="py-32 relative overflow-hidden">
      <div className="absolute inset-0 bg-warm-radial" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-primary/5 blur-[150px]" />

      <div className="container mx-auto px-6 relative z-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-primary/20 mb-8 bg-primary/5">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span className="text-sm text-primary font-medium">🚀 Early Access — 25% off first 3 months</span>
          </div>

          <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
            Stop paying for software.
            <br />
            <span className="text-gradient-warm">Start leveraging AI that acts.</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-lg mx-auto mb-8 leading-relaxed">
            This isn't another AI tool. This is the operating system for your autonomous enterprise.
            Eliminate SaaS bloat — Glass AI™ does the work.
          </p>
          <p className="text-sm text-muted-foreground mb-10">
            Join <span className="text-foreground font-semibold">200+ early adopters</span> already saving hours every week.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => navigate('/download')}
              className="group px-10 py-4 rounded-xl bg-primary text-primary-foreground font-semibold text-lg hover:scale-[1.03] transition-all inline-flex items-center gap-2 shadow-lg"
              style={{ boxShadow: "0 8px 32px hsl(174 72% 50% / 0.3)" }}
            >
              Get Glass AI Free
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
