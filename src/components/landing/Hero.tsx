import { motion } from "framer-motion";
import { ArrowRight, Play, Sparkles, MousePointerClick, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

/** CSS-based product mockup — no AI text artifacts */
function HeroMockup() {
  return (
    <div className="relative rounded-2xl overflow-hidden border border-border/50 shadow-2xl bg-card">
      {/* Browser chrome */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border/50 bg-secondary/50">
        <div className="flex gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-destructive/60" />
          <span className="w-2.5 h-2.5 rounded-full bg-warning/60" />
          <span className="w-2.5 h-2.5 rounded-full bg-success/60" />
        </div>
        <div className="flex-1 mx-6">
          <div className="h-6 rounded-md bg-secondary/80 flex items-center px-3">
            <span className="text-[10px] text-muted-foreground font-mono">benefits.example.com/enrollment</span>
          </div>
        </div>
      </div>

      {/* Page content with Glass Layer overlay */}
      <div className="relative p-6 space-y-4 min-h-[280px]">
        {/* Simulated page elements */}
        <div className="space-y-1">
          <div className="h-3 w-32 rounded bg-muted/40" />
          <div className="h-6 w-56 rounded bg-foreground/10 font-medium" />
        </div>

        {/* Form area with Glass AI highlight */}
        <div className="space-y-3 mt-4">
          {/* Highlighted field — step 1 */}
          <motion.div
            className="relative"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.5 }}
          >
            <div className="absolute -inset-1 rounded-lg border-2 border-primary/60 shadow-[0_0_12px_hsl(var(--primary)/0.3)]" />
            <div className="relative h-9 rounded-md bg-secondary/60 border border-border flex items-center px-3">
              <span className="text-xs text-muted-foreground">Employee ID</span>
            </div>
            {/* Step badge */}
            <motion.div
              className="absolute -top-3 -right-3 w-6 h-6 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center shadow-md"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 1, type: "spring" }}
            >
              1
            </motion.div>
            {/* Tooltip */}
            <motion.div
              className="absolute -right-2 top-full mt-2 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-[10px] font-medium shadow-lg whitespace-nowrap z-10"
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.2 }}
            >
              <span>Enter your Employee ID here</span>
              <div className="absolute -top-1 right-4 w-2 h-2 bg-primary rotate-45" />
            </motion.div>
          </motion.div>

          {/* Regular field */}
          <div className="h-9 rounded-md bg-secondary/40 border border-border/50" />

          {/* Another highlighted field — step 2 */}
          <motion.div
            className="relative"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.8, duration: 0.5 }}
          >
            <div className="absolute -inset-1 rounded-lg border-2 border-accent/50 shadow-[0_0_12px_hsl(var(--accent)/0.2)]" />
            <div className="flex gap-3">
              <div className="flex-1 h-9 rounded-md bg-secondary/60 border border-border flex items-center px-3">
                <span className="text-xs text-muted-foreground">Select plan type</span>
                <ChevronRight className="w-3 h-3 text-muted-foreground ml-auto" />
              </div>
            </div>
            <motion.div
              className="absolute -top-3 -right-3 w-6 h-6 rounded-full bg-accent text-accent-foreground text-[10px] font-bold flex items-center justify-center shadow-md"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 2, type: "spring" }}
            >
              2
            </motion.div>
          </motion.div>

          {/* Submit button with arrow */}
          <motion.div
            className="flex items-center gap-3 pt-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2.5 }}
          >
            <MousePointerClick className="w-5 h-5 text-primary animate-pulse" />
            <div className="h-9 w-28 rounded-md bg-primary/20 border border-primary/30 flex items-center justify-center">
              <span className="text-xs text-primary font-medium">Submit</span>
            </div>
          </motion.div>
        </div>

        {/* Glass AI floating guidance bar */}
        <motion.div
          className="absolute bottom-3 left-3 right-3 px-4 py-2.5 rounded-xl bg-card/90 border border-primary/20 backdrop-blur-md flex items-center gap-3 shadow-lg"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <div className="w-6 h-6 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
          </div>
          <p className="text-[11px] text-foreground flex-1">
            <span className="font-medium text-primary">Glass AI:</span>{" "}
            Enter your Employee ID to start enrollment
          </p>
          <span className="text-[10px] text-muted-foreground shrink-0">Step 1 of 3</span>
        </motion.div>
      </div>
    </div>
  );
}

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

          {/* Right: CSS-based product mockup */}
          <motion.div
            className="relative"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.9, delay: 0.2 }}
          >
            {/* Ambient glow behind mockup */}
            <div className="absolute -inset-4 rounded-3xl bg-primary/10 blur-3xl" />
            <div className="absolute -inset-4 rounded-3xl bg-accent/5 blur-3xl" style={{ transform: "translate(20px, 20px)" }} />
            
            <div className="relative">
              <HeroMockup />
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
