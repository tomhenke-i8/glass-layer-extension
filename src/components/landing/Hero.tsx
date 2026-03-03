import { motion } from "framer-motion";
import { ArrowRight, Sparkles, Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Hero = () => {
  const navigate = useNavigate();

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Glow orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-primary/10 blur-[120px] animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-primary/5 blur-[100px] animate-pulse" style={{ animationDelay: "1.5s" }} />

      <div className="relative z-10 container mx-auto px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border mb-8 bg-card">
            <Zap className="w-4 h-4 text-accent" />
            <span className="text-sm text-muted-foreground">The Universal Task Engine for the Web</span>
          </div>
        </motion.div>

        <motion.h1
          className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-6"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.15 }}
        >
          <span className="text-foreground">From Intent</span>
          <br />
          <span className="text-primary">to Done.</span>
        </motion.h1>

        <motion.p
          className="max-w-2xl mx-auto text-lg md:text-xl text-muted-foreground mb-10"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
        >
          Tell Glass Companion what you need to accomplish on the web. It finds where to start,
          then guides you step-by-step with visual cues — on <em>any</em> website, without interruption.
        </motion.p>

        <motion.div
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.45 }}
        >
          <button
            onClick={() => navigate('/demo')}
            className="group px-8 py-4 rounded-lg bg-primary text-primary-foreground font-semibold text-lg hover:scale-105 transition-transform flex items-center gap-2"
          >
            See It In Action
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
          <button
            onClick={() => navigate('/download')}
            className="px-8 py-4 rounded-lg border border-border text-foreground font-medium text-lg hover:bg-card transition-colors"
          >
            Get the Extension
          </button>
        </motion.div>

        {/* Task examples */}
        <motion.div
          className="mt-16 max-w-3xl mx-auto"
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.6 }}
        >
          <p className="text-xs text-muted-foreground mb-4 uppercase tracking-widest">Just say what you need</p>
          <div className="flex flex-wrap justify-center gap-3">
            {[
              "Cancel my gym membership",
              "File a tax extension for my S-corp",
              "Change my 401(k) contribution",
              "Check if Ozempic is covered by my insurance",
              "Sign up for TSA PreCheck",
            ].map((task) => (
              <motion.div
                key={task}
                className="px-4 py-2 rounded-full border border-border bg-card/50 text-sm text-muted-foreground hover:border-primary/30 hover:text-foreground transition-all cursor-pointer"
                whileHover={{ scale: 1.05 }}
              >
                "{task}"
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default Hero;
