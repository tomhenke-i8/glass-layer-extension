import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Play, Sparkles, Bot, Shield, Zap, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import demoVideo from "@/assets/glass-walkthrough-web.mp4";

/** Agent-focused product mockup */
function HeroMockup() {
  return (
    <div className="relative rounded-2xl overflow-hidden border border-border/50 shadow-2xl bg-card">
      {/* Chat header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border/50 bg-secondary/50">
        <div className="flex gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-destructive/60" />
          <span className="w-2.5 h-2.5 rounded-full bg-warning/60" />
          <span className="w-2.5 h-2.5 rounded-full bg-success/60" />
        </div>
        <div className="flex-1 mx-6">
          <div className="h-6 rounded-md bg-secondary/80 flex items-center px-3">
            <span className="text-[10px] text-muted-foreground font-mono">Glass AI Agent</span>
          </div>
        </div>
      </div>

      {/* Chat conversation */}
      <div className="relative p-5 space-y-3 min-h-[280px]">
        {/* User message */}
        <motion.div
          className="flex justify-end"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <div className="bg-primary text-primary-foreground text-xs rounded-2xl rounded-br-md px-4 py-2.5 max-w-[75%]">
            Cancel my unused subscriptions and send a summary to my email
          </div>
        </motion.div>

        {/* Agent response */}
        <motion.div
          className="flex justify-start"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2 }}
        >
          <div className="bg-secondary/60 border border-border/50 text-foreground text-xs rounded-2xl rounded-bl-md px-4 py-2.5 max-w-[85%] space-y-2">
            <p>Found 3 subscriptions to cancel. Here's my plan:</p>
            <div className="space-y-1.5">
              {[
                { step: 1, text: "Cancel Hulu — $15.99/mo", status: "done" },
                { step: 2, text: "Cancel Adobe Stock — $29.99/mo", status: "active" },
                { step: 3, text: "Cancel Headspace — $12.99/mo", status: "pending" },
              ].map((s) => (
                <div
                  key={s.step}
                  className={`flex items-center gap-2 px-2 py-1 rounded-md text-[10px] ${
                    s.status === "done"
                      ? "bg-success/10 text-success"
                      : s.status === "active"
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-muted-foreground"
                  }`}
                >
                  <span>{s.status === "done" ? "✓" : s.step}</span>
                  <span>{s.text}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Consent prompt */}
        <motion.div
          className="flex justify-start"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 2 }}
        >
          <div className="bg-accent/10 border border-accent/30 text-foreground text-xs rounded-2xl rounded-bl-md px-4 py-2.5 max-w-[85%]">
            <div className="flex items-center gap-2 mb-1.5">
              <Shield className="w-3.5 h-3.5 text-accent" />
              <span className="font-semibold text-accent text-[10px]">Permission Required</span>
            </div>
            <p className="text-[10px]">Proceed to cancel Adobe Stock subscription?</p>
            <div className="flex gap-2 mt-2">
              <span className="px-2.5 py-1 rounded-md bg-primary text-primary-foreground text-[10px] font-medium">Approve</span>
              <span className="px-2.5 py-1 rounded-md bg-secondary text-muted-foreground text-[10px]">Deny</span>
            </div>
          </div>
        </motion.div>

        {/* Savings badge */}
        <motion.div
          className="absolute bottom-3 left-3 right-3 px-4 py-2.5 rounded-xl bg-card/90 border border-success/20 backdrop-blur-md flex items-center gap-3 shadow-lg"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 2.5 }}
        >
          <div className="w-6 h-6 rounded-lg bg-success/20 flex items-center justify-center shrink-0">
            <Zap className="w-3.5 h-3.5 text-success" />
          </div>
          <p className="text-[11px] text-foreground flex-1">
            <span className="font-medium text-success">Saving you $58.97/mo</span>{" "}
            — email summary will be sent when complete
          </p>
        </motion.div>
      </div>
    </div>
  );
}

const Hero = () => {
  const navigate = useNavigate();
  const [showVideo, setShowVideo] = useState(false);

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden pt-20 pb-8">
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
                <span className="text-sm text-primary font-medium">The world's first Action-Engine™</span>
              </div>
            </motion.div>

            <motion.h1
              className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6 leading-[1.1]"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
            >
              <span className="text-foreground">We don't just chat.</span>
              <br />
              <span className="text-foreground">We </span>
              <span className="text-gradient-warm">do the work.</span>
            </motion.h1>

            <motion.p
              className="text-lg text-muted-foreground mb-8 max-w-lg leading-relaxed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
            >
              Eliminate SaaS bloat. Automate anything. Glass AI™ is the Action-Engine
              that replaces your $200+/mo tool stack with one autonomous agent —
              with your consent on every action. Radical efficiency starts here.
            </motion.p>

            <motion.div
              className="flex flex-col sm:flex-row items-start gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
            >
              <button
                onClick={() => navigate('/chat')}
                className="group px-7 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold text-base hover:scale-[1.03] transition-all flex items-center gap-2 shadow-lg"
                style={{ boxShadow: "0 8px 32px hsl(174 72% 50% / 0.3)" }}
              >
                Get Started
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => setShowVideo(true)}
                className="group px-7 py-3.5 rounded-xl border border-border text-foreground font-medium text-base hover:border-primary/30 hover:bg-card/50 transition-all flex items-center gap-2"
              >
                <div className="relative w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <Play className="w-4 h-4 text-primary ml-0.5" />
                  <span className="absolute inset-0 rounded-full border-2 border-primary/30 animate-ping" />
                </div>
                <span>Watch Demo</span>
              </button>
            </motion.div>

            {/* Video Modal */}
            {showVideo && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
                onClick={() => setShowVideo(false)}
              >
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="relative w-full max-w-3xl mx-4 rounded-2xl overflow-hidden border border-border shadow-2xl"
                  onClick={e => e.stopPropagation()}
                >
                  <button
                    onClick={() => setShowVideo(false)}
                    className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-background/80 flex items-center justify-center text-foreground hover:bg-background transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <video controls autoPlay muted playsInline preload="metadata" className="w-full aspect-video bg-black">
                    <source src={demoVideo} type="video/mp4" />
                    Your browser doesn&apos;t support HTML5 video.
                  </video>
                </motion.div>
              </motion.div>
            )}

            {/* Trust signals */}
            <motion.div
              className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.5 }}
            >
              <span className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-success/20 bg-success/5">
                <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                <span className="text-success font-medium">Kills 6+ subscriptions</span>
              </span>
              <span className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/20 bg-primary/5">
                <span className="w-2 h-2 rounded-full bg-primary" />
                <span className="text-primary font-medium">Save $200+/mo</span>
              </span>
              <span className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-accent/20 bg-accent/5">
                <span className="w-2 h-2 rounded-full bg-accent" />
                <span className="text-accent font-medium">Per-action consent</span>
              </span>
            </motion.div>
          </div>

          {/* Right: Agent mockup */}
          <motion.div
            className="relative"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.9, delay: 0.2 }}
          >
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
              <p className="text-xs text-muted-foreground mb-1">One-click task templates</p>
              <div className="flex flex-wrap gap-2">
                {[
                  "Run cold outreach",
                  "Manage your CRM",
                  "Schedule meetings",
                ].map((task) => (
                  <span
                    key={task}
                    className="px-3 py-1 rounded-full border border-border bg-secondary/50 text-xs text-foreground"
                  >
                    {task}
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
