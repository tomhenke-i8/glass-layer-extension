import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { ArrowRight, Play, Shield, Zap, Brain, Eye, MousePointer, X } from "lucide-react";
import demoVideo from "@/assets/glass-walkthrough-web.mp4";

const CHROME_STORE_URL = "https://chromewebstore.google.com/detail/glass-layer/YOUR_EXTENSION_ID";

function FadeSection({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10%" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 28 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.55 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export default function PublicHome() {
  const [showVideo, setShowVideo] = useState(false);

  useEffect(() => {
    document.title = "Glass AI — Guided Execution on the Real Web";
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Minimal nav */}
      <header className="fixed top-0 inset-x-0 z-40 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-6 h-14">
          <span className="text-lg font-bold tracking-tight font-display text-foreground">
            Glass AI
          </span>
          <nav className="flex items-center gap-4">
            <a href="#demo" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Demo
            </a>
            <a href="#how" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              How It Works
            </a>
            <a href="#get" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Get Started
            </a>
            <a href="/deck" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              For Investors
            </a>
          </nav>
        </div>
      </header>

      {/* ─── HERO ─── */}
      <section className="min-h-screen flex items-center justify-center px-6 pt-20 pb-16">
        <div className="max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-5 leading-[1.1]">
              Stop searching.
              <br />
              <span className="text-primary">Start finishing.</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
              Glass AI reads the page you're on and guides you through it — step by step,
              control by control. Pre-mapped paths for common tasks. Real-time DOM grounding
              for everything else. You stay in control.
            </p>
          </motion.div>

          <motion.div
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <a
              href="#get"
              className="px-7 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold text-base hover:opacity-90 transition-opacity flex items-center gap-2"
            >
              Get the Extension
              <ArrowRight className="w-4 h-4" />
            </a>
            <button
              onClick={() => setShowVideo(true)}
              className="px-7 py-3.5 rounded-xl border border-border text-foreground font-medium text-base hover:bg-card/50 transition-colors flex items-center gap-2"
            >
              <div className="relative w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                <Play className="w-4 h-4 text-primary ml-0.5" />
              </div>
              Watch Demo
            </button>
          </motion.div>

          {/* Trust pills */}
          <motion.div
            className="flex flex-wrap justify-center gap-3 text-xs"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            <span className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-success/20 bg-success/5 text-success font-medium">
              <span className="w-2 h-2 rounded-full bg-success" />
              Browser-native
            </span>
            <span className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/20 bg-primary/5 text-primary font-medium">
              <span className="w-2 h-2 rounded-full bg-primary" />
              Human-in-the-loop
            </span>
            <span className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-accent/20 bg-accent/5 text-accent font-medium">
              <span className="w-2 h-2 rounded-full bg-accent" />
              Multiple Patents Pending
            </span>
          </motion.div>
        </div>
      </section>

      {/* Video modal */}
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
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowVideo(false)}
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-background/80 flex items-center justify-center text-foreground hover:bg-background transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <video controls autoPlay muted playsInline preload="metadata" className="w-full aspect-video bg-black">
              <source src={demoVideo} type="video/mp4" />
            </video>
          </motion.div>
        </motion.div>
      )}

      {/* ─── WHAT IS GLASS AI ─── */}
      <section className="px-6 py-24 border-t border-border/30" id="how">
        <div className="max-w-4xl mx-auto">
          <FadeSection>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4 text-center">
              What is Glass AI?
            </h2>
            <p className="text-center text-muted-foreground text-lg mb-14 max-w-2xl mx-auto">
              A browser extension that reads the live page and shows you exactly what to do —
              no switching tabs, no copying instructions, no guessing.
            </p>
          </FadeSection>

          <div className="grid md:grid-cols-2 gap-8">
            {[
              {
                icon: Eye,
                title: "Glass Layer",
                desc: "A transparent overlay on any website. It reads the DOM in real time and highlights the exact button, field, or link you need — right where it lives on the page.",
              },
              {
                icon: Zap,
                title: "Pre-Mapped Playbooks",
                desc: "For common high-volume workflows, we've already mapped the path. No 15–30 second AI research loop. Sub-second guidance, vetted and grounded in the real page.",
              },
              {
                icon: Brain,
                title: "Intelligent Fallback",
                desc: "For uncommon tasks, Glass still reads the live DOM and reasons through the steps — same grounding, deeper thinking. You're never left without guidance.",
              },
              {
                icon: Shield,
                title: "You Stay in Control",
                desc: "Glass guides. You act. Every step is visible, every action is yours. No black-box automation, no blind clicks. Human-in-the-loop by design.",
              },
            ].map((card) => (
              <FadeSection key={card.title}>
                <div className="p-6 rounded-xl border border-border bg-card hover:border-primary/20 transition-colors">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <card.icon className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">{card.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{card.desc}</p>
                </div>
              </FadeSection>
            ))}
          </div>
        </div>
      </section>

      {/* ─── DEMO VIDEO (inline) ─── */}
      <section className="px-6 py-24 border-t border-border/30" id="demo">
        <div className="max-w-3xl mx-auto">
          <FadeSection>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-3 text-center">
              See it in action.
            </h2>
            <p className="text-center text-muted-foreground mb-8">
              A 60-second walkthrough of the Glass Layer on a real website.
            </p>
            <div className="rounded-xl overflow-hidden border border-border bg-card aspect-video">
              <video controls muted playsInline preload="metadata" className="w-full h-full bg-black">
                <source src={demoVideo} type="video/mp4" />
              </video>
            </div>
          </FadeSection>
        </div>
      </section>

      {/* ─── HOW IT WORKS ─── */}
      <section className="px-6 py-24 border-t border-border/30">
        <div className="max-w-3xl mx-auto">
          <FadeSection>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-12 text-center">
              How it works.
            </h2>
          </FadeSection>
          <div className="space-y-8">
            {[
              { step: "1", title: "You land on a page", desc: "Any website — a benefits portal, a carrier site, an internal tool, a government form." },
              { step: "2", title: "Glass reads the DOM", desc: "The extension scans the live page structure in real time. No screenshots, no scraping — direct DOM parsing." },
              { step: "3", title: "It highlights what to do", desc: "A spotlight appears on the exact control — button, dropdown, field — with a clear instruction." },
              { step: "4", title: "You act. Glass advances.", desc: "You click, type, or select. Glass confirms and moves to the next step. Repeat until done." },
            ].map((s) => (
              <FadeSection key={s.step}>
                <div className="flex gap-5 items-start">
                  <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                    <span className="text-sm font-bold text-primary">{s.step}</span>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-1">{s.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              </FadeSection>
            ))}
          </div>
        </div>
      </section>

      {/* ─── GET THE EXTENSION ─── */}
      <section className="px-6 py-24 border-t border-border/30" id="get">
        <div className="max-w-2xl mx-auto text-center">
          <FadeSection>
            <MousePointer className="w-10 h-10 text-primary mx-auto mb-4" />
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
              Get Glass Layer.
            </h2>
            <p className="text-muted-foreground text-lg mb-8">
              Install the Chrome extension and start getting guided through your next task in under a minute.
              Works on Chrome, Edge, Brave, and Arc.
            </p>
            <a
              href={CHROME_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-primary text-primary-foreground font-semibold text-base hover:opacity-90 transition-opacity"
            >
              Add to Chrome — Free
              <ArrowRight className="w-4 h-4" />
            </a>
            <p className="mt-4 text-xs text-muted-foreground">
              No account required to start. Works on any Chromium browser.
            </p>
          </FadeSection>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className="border-t border-border py-8 px-6">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} Glass AI™. A product of Innov8Health LLC. All rights reserved. Multiple Patents Pending — 230+ Claims Filed.</span>
          <div className="flex items-center gap-4">
            <a href="/privacy" className="hover:text-foreground transition-colors">Privacy</a>
            <a href="/terms" className="hover:text-foreground transition-colors">Terms</a>
            <a href="/auth" className="hover:text-foreground transition-colors">Login</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
