import { motion } from "framer-motion";
import { ArrowRight, Play, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import heroImage from "@/assets/hero-glass-layer.jpg";

const Hero = () => {
  const navigate = useNavigate();

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden pt-16">
      {/* Warm ambient background */}
      <div className="absolute inset-0 bg-warm-radial" />
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />

      <div className="relative z-10 container mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left: Copy */}
          <div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-primary/20 mb-8 bg-primary/5">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                <span className="text-sm text-primary font-medium">Visual AI that works on any website</span>
              </div>
            </motion.div>

            <motion.h1
              className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 leading-[1.1]"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
            >
              <span className="text-foreground">Stop struggling.</span>
              <br />
              <span className="text-foreground">Start </span>
              <span className="text-gradient-warm">finishing.</span>
            </motion.h1>

            <motion.p
              className="text-lg text-muted-foreground mb-8 max-w-lg leading-relaxed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
            >
              Glass AI reads any webpage and shows you exactly where to click, 
              what to type, and when to submit — step by step, with visual cues 
              right on the page.
            </motion.p>

            <motion.div
              className="flex flex-col sm:flex-row items-start gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
            >
              <button
                onClick={() => navigate('/download')}
                className="group px-7 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold text-base hover:scale-[1.03] transition-all flex items-center gap-2 shadow-lg"
                style={{ boxShadow: "0 8px 32px hsl(174 72% 50% / 0.3)" }}
              >
                Get Glass AI — Free
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => navigate('/demo')}
                className="group px-7 py-3.5 rounded-xl border border-border text-foreground font-medium text-base hover:border-primary/30 hover:bg-card/50 transition-all flex items-center gap-2"
              >
                <Play className="w-4 h-4 text-primary" />
                Watch it work
              </button>
            </motion.div>

            {/* Trust signals */}
            <motion.div
              className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.5 }}
            >
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-success" /> HIPAA-compliant
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" /> Works on 10,000+ sites
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" /> No setup required
              </span>
            </motion.div>
          </div>

          {/* Right: Hero image with glow */}
          <motion.div
            className="relative"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.9, delay: 0.2 }}
          >
            {/* Ambient glow behind image */}
            <div className="absolute -inset-4 rounded-3xl bg-primary/10 blur-3xl" />
            <div className="absolute -inset-4 rounded-3xl bg-accent/5 blur-3xl" style={{ transform: "translate(20px, 20px)" }} />
            
            <div className="relative rounded-2xl overflow-hidden border border-border/50 shadow-2xl">
              <img
                src={heroImage}
                alt="Glass AI guiding a user through an insurance portal with visual arrows and highlighted buttons"
                className="w-full h-auto"
                loading="eager"
              />
              {/* Subtle overlay gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-background/40 via-transparent to-transparent" />
            </div>

            {/* Floating task pill */}
            <motion.div
              className="absolute -bottom-4 left-8 right-8 px-5 py-3 rounded-xl bg-card border border-border/50 shadow-xl backdrop-blur-sm"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.8 }}
            >
              <p className="text-xs text-muted-foreground mb-1">Just say what you need</p>
              <div className="flex flex-wrap gap-2">
                {[
                  "Cancel my gym membership",
                  "Check my drug coverage",
                  "File a tax extension",
                ].map((task) => (
                  <span
                    key={task}
                    className="px-3 py-1 rounded-full border border-border bg-secondary/50 text-xs text-foreground"
                  >
                    "{task}"
                  </span>
                ))}
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
