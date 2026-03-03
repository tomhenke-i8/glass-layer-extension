import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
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
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm text-muted-foreground">AI-Powered Browser Coaching</span>
          </div>
        </motion.div>

        <motion.h1
          className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-6"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.15 }}
        >
          <span className="text-foreground">Your GPS for</span>
          <br />
          <span className="text-primary">the Web</span>
        </motion.h1>

        <motion.p
          className="max-w-2xl mx-auto text-lg md:text-xl text-muted-foreground mb-10"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
        >
          UniCoach guides you through any task on any webpage with real-time AI coaching,
          visual step-by-step cues, and daily productivity insights.
        </motion.p>

        <motion.div
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.45 }}
        >
          <button
            onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
            className="group px-8 py-4 rounded-lg bg-primary text-primary-foreground font-semibold text-lg hover:scale-105 transition-transform flex items-center gap-2"
          >
            Get Started Free
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
          <button
            onClick={() => navigate('/download')}
            className="px-8 py-4 rounded-lg border border-border text-foreground font-medium text-lg hover:bg-card transition-colors"
          >
            Download Extension
          </button>
        </motion.div>

        {/* Extension mockup */}
        <motion.div
          className="mt-20 max-w-4xl mx-auto"
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.6 }}
        >
          <ExtensionMockup />
        </motion.div>
      </div>
    </section>
  );
};

const ExtensionMockup = () => (
  <div className="relative rounded-2xl border border-border overflow-hidden bg-card p-1">
    <div className="rounded-xl bg-card overflow-hidden">
      {/* Browser chrome */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-destructive/60" />
          <div className="w-3 h-3 rounded-full bg-primary/40" />
          <div className="w-3 h-3 rounded-full bg-primary/20" />
        </div>
        <div className="flex-1 mx-4">
          <div className="bg-secondary rounded-md px-4 py-1.5 text-sm text-muted-foreground max-w-md mx-auto">
            linkedin.com/in/profile
          </div>
        </div>
      </div>

      {/* Content area with coaching overlay */}
      <div className="relative p-8 min-h-[300px]">
        {/* Fake page content */}
        <div className="space-y-4 opacity-40">
          <div className="w-48 h-4 rounded bg-muted" />
          <div className="w-72 h-3 rounded bg-muted" />
          <div className="flex gap-4 mt-6">
            <div className="w-20 h-20 rounded-full bg-muted" />
            <div className="space-y-2 flex-1">
              <div className="w-40 h-4 rounded bg-muted" />
              <div className="w-60 h-3 rounded bg-muted" />
              <div className="w-32 h-8 rounded-md bg-muted mt-3" />
            </div>
          </div>
        </div>

        {/* UniCoach overlay mockup */}
        <motion.div
          className="absolute top-6 right-6 w-72 rounded-xl border border-border bg-card p-4 shadow-2xl"
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        >
          <div className="flex items-center gap-2 mb-3">
            <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
              <Sparkles className="w-3 h-3 text-primary-foreground" />
            </div>
            <span className="font-semibold text-sm text-foreground">UniCoach</span>
          </div>
          <p className="text-sm text-muted-foreground mb-3">
            Step 1 of 3: Click the <span className="text-primary font-medium">profile photo</span> to update it
          </p>
          <div className="flex gap-2">
            <div className="px-3 py-1 rounded-md bg-primary/10 text-primary text-xs font-medium">Next</div>
            <div className="px-3 py-1 rounded-md bg-secondary text-muted-foreground text-xs">Skip</div>
          </div>
        </motion.div>

        {/* Pulsing highlight on target */}
        <motion.div
          className="absolute left-12 top-[7.5rem] w-24 h-24 rounded-full border-2 border-primary"
          animate={{ scale: [1, 1.1, 1], opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 2, repeat: Infinity }}
        />
      </div>
    </div>
  </div>
);

export default Hero;
