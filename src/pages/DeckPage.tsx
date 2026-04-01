import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Maximize, Minimize, Grid3x3, Download } from "lucide-react";

const CONTACT_EMAIL = "tom@glassai.dev";

/* ── Slide data ── */
interface SlideData {
  label: string;
  headline: string;
  bullets?: string[];
  sub?: string;
  body?: string;
  cta?: { label: string; href: string };
  isHero?: boolean;
}

const SLIDES: SlideData[] = [
  {
    label: "Title",
    headline: "Glass Layer",
    body: "Guided execution on the real web.\nPre-mapped, vetted paths on live pages — human-in-the-loop by design.",
    cta: { label: "tom@glassai.dev", href: `mailto:${CONTACT_EMAIL}` },
    isHero: true,
  },
  {
    label: "Problem",
    headline: "The browser is still where work breaks.",
    bullets: [
      "High-stakes work still happens in the browser: benefits, carriers, portals, internal tools.",
      "Users search, tab-hop, and quit; staff burn time on 'where do I click?' across different sites and rule sets.",
      "Enterprises describe policy in org language; people execute in task language — tickets, handle time, abandonment.",
    ],
  },
  {
    label: "Why Now",
    headline: "Why AI alone fails here.",
    bullets: [
      "Chat-only help is ungrounded or slow: multi-second (often 15–30s) research tax per step.",
      "Answers can be wrong or outdated for live UIs.",
      "Screenshot agents optimize for autonomy, not shared accountability.",
    ],
  },
  {
    label: "Product",
    headline: "A browser-native guidance layer.",
    bullets: [
      "Reads live DOM and guides — spotlight, steps, memory — on whatever site.",
      "For common pain, pre-mapped vetted playbooks: fast, grounded in the real page.",
      "No new tab, no separate tool. Guidance appears where the work happens.",
    ],
  },
  {
    label: "Speed",
    headline: "Instant-on for mapped journeys.",
    bullets: [
      "No 15–30s LLM loop to reinvent known paths.",
      "Vetted paths beat stale or hallucinated instructions on common problems.",
      "Tail flows still use intelligence with DOM grounding.",
    ],
    sub: "Mapped = sub-second. Unmapped = deeper reasoning, same grounding.",
  },
  {
    label: "HITL",
    headline: "Guided completion, not blind automation.",
    bullets: [
      "Dead ends match today's failure class — reached faster with clearer next steps.",
      "Accountability stays visible: user acts, system guides.",
      "No black-box execution. Every action is human-confirmed.",
    ],
  },
  {
    label: "How",
    headline: "Ask, read, highlight, act, next step.",
    bullets: [
      "Ask or open issued link → read DOM → highlight control → user acts → next step.",
      "Mapped = sub-second feel; unmapped = deeper reasoning, same grounding.",
    ],
    sub: "60–90 second product walkthrough available on request.",
  },
  {
    label: "Distribution",
    headline: "Links first, extension second.",
    bullets: [
      "Primary — issued links (broker / agent / CS): B2B2C self-help on the member's carrier and situation.",
      "Secondary — extension for power users and internal staff.",
      "No app install required for end users.",
    ],
  },
  {
    label: "Evidence",
    headline: "Directional signal, formal pilots next.",
    bullets: [
      "Directional reduction in common help-ticket patterns under guided models.",
      "Hypothesis: largest handle-time / deflection lift on complex multi-step journeys.",
      "Next: formal pilots — completion, time-to-task, repeat success, ticket attribution.",
    ],
  },
  {
    label: "Founder",
    headline: "Decade in the pain Glass targets first.",
    bullets: [
      "~10 years at plan scale in health insurance — member and staffing pain in workflows Glass targets first.",
      "Building product and architecture with modern leverage.",
      "Hiring for DOM reliability, security, enterprise trust.",
    ],
  },
  {
    label: "Moat",
    headline: "Compounding depth, not feature lists.",
    bullets: [
      "Compounding playbook library + reliability telemetry.",
      "Enterprise trust surface + depth in high-friction clusters.",
      "Patents as strategic friction — 230+ claims across three provisionals.",
    ],
  },
  {
    label: "Model",
    headline: "Org licenses, enterprise, embed.",
    bullets: [
      "B2B2C / org licenses: links, seats, campaigns.",
      "Enterprise: admin, audit, SSO.",
      "Later: embed / SDK for partner integration.",
    ],
  },
  {
    label: "Roadmap",
    headline: "Coverage, then instrumentation, then depth.",
    bullets: [
      "Expand mapped verified coverage.",
      "Instrument reliability and completion telemetry.",
      "Deeper automation only where proven and policy-allowed.",
    ],
  },
  {
    label: "Risks",
    headline: "Known risks, active mitigation.",
    bullets: [
      "DOM drift — mitigate with self-healing selectors + versioned packs.",
      "Extension policy — multi-channel (issued link + embed).",
      "Incumbents — speed + data depth + neutral trust position.",
    ],
  },
  {
    label: "Ask",
    headline: "$X for 18–24 months.",
    bullets: [
      "Core hires + measured pilot program on named workflows.",
      "Milestone: enterprise-grade pilot pack + repeatable self-help links.",
      "Clear path to first enterprise contract within pilot window.",
    ],
  },
  {
    label: "Close",
    headline: "The web is still where the work happens.",
    body: "Glass Layer gets people through it — fast where we've mapped the pain, honest where we haven't, human always in the loop.",
    cta: { label: "Start the Conversation", href: `mailto:${CONTACT_EMAIL}` },
  },
];

/* ── Slide variants ── */
const slideVariants = {
  enter: (dir: number) => ({
    x: dir > 0 ? "60%" : "-60%",
    opacity: 0,
    scale: 0.92,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (dir: number) => ({
    x: dir < 0 ? "60%" : "-60%",
    opacity: 0,
    scale: 0.92,
  }),
};

/* ── Single slide renderer ── */
function SlideContent({ slide, index }: { slide: SlideData; index: number }) {
  if (slide.isHero) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-8 md:px-20">
        <div className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-primary/70">
          Investor Deck
        </div>
        <h1 className="text-5xl sm:text-6xl md:text-8xl font-bold tracking-tight text-foreground mb-6 font-display">
          {slide.headline}
        </h1>
        {slide.body && (
          <div className="space-y-2 mb-10">
            {slide.body.split("\n").map((line, i) => (
              <p key={i} className="text-lg md:text-2xl text-muted-foreground leading-relaxed">
                {line}
              </p>
            ))}
          </div>
        )}
        {slide.cta && (
          <a
            href={slide.cta.href}
            className="px-8 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
          >
            {slide.cta.label}
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col justify-center h-full px-8 md:px-20 lg:px-28 max-w-5xl mx-auto">
      <div className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-primary/60">
        {String(index + 1).padStart(2, "0")} — {slide.label}
      </div>
      <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-8 leading-[1.15] font-display">
        {slide.headline}
      </h2>
      {slide.bullets && (
        <ul className="space-y-4 mb-6">
          {slide.bullets.map((t, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.15 + i * 0.1 }}
              className="flex gap-4 items-start text-base md:text-lg text-muted-foreground leading-relaxed"
            >
              <span className="mt-2.5 w-2 h-2 rounded-full bg-primary shrink-0" />
              <span>{t}</span>
            </motion.li>
          ))}
        </ul>
      )}
      {slide.body && (
        <p className="text-lg md:text-xl text-muted-foreground leading-relaxed mb-6">
          {slide.body}
        </p>
      )}
      {slide.sub && (
        <p className="text-sm text-muted-foreground/60 italic">{slide.sub}</p>
      )}
      {slide.cta && (
        <div className="mt-8">
          <a
            href={slide.cta.href}
            className="inline-block px-8 py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
          >
            {slide.cta.label}
          </a>
        </div>
      )}
    </div>
  );
}

/* ── Grid overlay ── */
function SlideGrid({
  slides,
  current,
  onSelect,
}: {
  slides: SlideData[];
  current: number;
  onSelect: (i: number) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] bg-background/95 backdrop-blur-sm overflow-y-auto p-6 md:p-10"
    >
      <div className="max-w-6xl mx-auto">
        <h3 className="text-lg font-semibold text-foreground mb-6 font-display">All Slides</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {slides.map((s, i) => (
            <button
              key={i}
              onClick={() => onSelect(i)}
              className={`group relative aspect-video rounded-lg border-2 transition-all overflow-hidden ${
                i === current
                  ? "border-primary shadow-lg shadow-primary/20"
                  : "border-border/50 hover:border-primary/40"
              }`}
            >
              <div className="absolute inset-0 bg-card flex flex-col items-center justify-center p-3 text-center">
                <span className="text-[10px] font-semibold text-primary/60 uppercase tracking-wider mb-1">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-xs font-semibold text-foreground leading-tight line-clamp-2">
                  {s.headline}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* ── Main page ── */
export default function DeckPage() {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const total = SLIDES.length;

  const go = useCallback(
    (to: number) => {
      if (to < 0 || to >= total) return;
      setDirection(to > current ? 1 : -1);
      setCurrent(to);
      setShowGrid(false);
    },
    [current, total]
  );

  const next = useCallback(() => go(current + 1), [go, current]);
  const prev = useCallback(() => go(current - 1), [go, current]);

  /* Keyboard navigation */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        next();
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        prev();
      }
      if (e.key === "Escape") {
        if (showGrid) setShowGrid(false);
        else if (document.fullscreenElement) document.exitFullscreen();
      }
      if (e.key === "f" || e.key === "F5") {
        e.preventDefault();
        toggleFullscreen();
      }
      if (e.key === "g") {
        setShowGrid((p) => !p);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [next, prev, showGrid]);

  /* Fullscreen */
  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  /* Auto-hide controls */
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = () => {
      setControlsVisible(true);
      clearTimeout(timer);
      timer = setTimeout(() => setControlsVisible(false), 3000);
    };
    show();
    window.addEventListener("mousemove", show);
    window.addEventListener("touchstart", show);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("mousemove", show);
      window.removeEventListener("touchstart", show);
    };
  }, [current]);

  /* Click navigation — left third = prev, right two-thirds = next */
  const handleSlideClick = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (x < rect.width / 3) prev();
    else next();
  };

  /* Download PDF via print */
  const handleDownloadPDF = useCallback(() => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const slidesHTML = SLIDES.map((s, i) => {
      const label = s.isHero ? "Investor Deck" : `${String(i + 1).padStart(2, "0")} — ${s.label}`;
      const bullets = s.bullets
        ? `<ul style="margin:0;padding:0;list-style:none;">${s.bullets
            .map((b) => `<li style="display:flex;gap:12px;align-items:flex-start;margin-bottom:14px;font-size:18px;color:#a0a0a0;line-height:1.6;"><span style="margin-top:8px;width:8px;height:8px;border-radius:50%;background:#7c3aed;flex-shrink:0;"></span><span>${b}</span></li>`)
            .join("")}</ul>`
        : "";
      const body = s.body
        ? s.body.split("\n").map((l) => `<p style="font-size:20px;color:#a0a0a0;line-height:1.6;margin:4px 0;">${l}</p>`).join("")
        : "";
      const sub = s.sub ? `<p style="font-size:14px;color:#666;font-style:italic;margin-top:8px;">${s.sub}</p>` : "";
      const cta = s.cta ? `<div style="margin-top:24px;"><span style="display:inline-block;padding:12px 28px;border-radius:12px;background:#7c3aed;color:#fff;font-size:14px;font-weight:600;">${s.cta.label}</span></div>` : "";

      return `<div style="page-break-after:always;width:100%;height:100vh;display:flex;${s.isHero ? "align-items:center;justify-content:center;text-align:center;" : "align-items:center;"}padding:60px 80px;box-sizing:border-box;background:#0a0a0a;">
        <div style="${s.isHero ? "" : "max-width:900px;"}">
          <div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.25em;color:#7c3aed99;margin-bottom:8px;">${label}</div>
          <h2 style="font-size:${s.isHero ? "64px" : "42px"};font-weight:700;color:#f0f0f0;margin:0 0 28px 0;line-height:1.15;letter-spacing:-0.02em;">${s.headline}</h2>
          ${body}${bullets}${sub}${cta}
        </div>
      </div>`;
    }).join("");

    printWindow.document.write(`<!DOCTYPE html><html><head><title>Glass Layer — Investor Deck</title><style>
      @page { size: landscape; margin: 0; }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #0a0a0a; }
      @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
    </style></head><body>${slidesHTML}</body></html>`);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
    }, 300);
  }, []);

  useEffect(() => {
    document.title = "Glass Layer — Investor Deck";
  }, []);

  return (
    <div className="fixed inset-0 bg-background text-foreground overflow-hidden select-none">
      {/* Subtle gradient bg */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-primary/[0.03]" />

      {/* Slide area */}
      <div className="relative w-full h-full cursor-pointer" onClick={handleSlideClick}>
        <AnimatePresence initial={false} custom={direction} mode="wait">
          <motion.div
            key={current}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="absolute inset-0 flex items-center"
          >
            <SlideContent slide={SLIDES[current]} index={current} />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom controls bar */}
      <motion.div
        initial={false}
        animate={{ opacity: controlsVisible ? 1 : 0, y: controlsVisible ? 0 : 20 }}
        transition={{ duration: 0.25 }}
        className="fixed bottom-0 inset-x-0 z-50 pointer-events-none"
      >
        <div className="max-w-4xl mx-auto px-6 pb-6 flex items-center justify-between pointer-events-auto">
          {/* Prev / Next */}
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => { e.stopPropagation(); prev(); }}
              disabled={current === 0}
              className="p-2 rounded-lg bg-card/60 backdrop-blur border border-border/40 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-all"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); next(); }}
              disabled={current === total - 1}
              className="p-2 rounded-lg bg-card/60 backdrop-blur border border-border/40 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-all"
              aria-label="Next slide"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Progress bar + count */}
          <div className="flex items-center gap-3 flex-1 mx-6">
            <div className="flex-1 h-1 rounded-full bg-border/40 overflow-hidden">
              <motion.div
                className="h-full bg-primary rounded-full"
                initial={false}
                animate={{ width: `${((current + 1) / total) * 100}%` }}
                transition={{ duration: 0.35, ease: "easeOut" }}
              />
            </div>
            <span className="text-xs font-mono text-muted-foreground/60 tabular-nums whitespace-nowrap">
              {current + 1} / {total}
            </span>
          </div>

          {/* Grid + Fullscreen + Download */}
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => { e.stopPropagation(); handleDownloadPDF(); }}
              className="p-2 rounded-lg bg-card/60 backdrop-blur border border-border/40 text-muted-foreground hover:text-foreground transition-all"
              aria-label="Download PDF"
              title="Download PDF"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setShowGrid((p) => !p); }}
              className="p-2 rounded-lg bg-card/60 backdrop-blur border border-border/40 text-muted-foreground hover:text-foreground transition-all"
              aria-label="Slide overview"
              title="All slides (G)"
            >
              <Grid3x3 className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); toggleFullscreen(); }}
              className="p-2 rounded-lg bg-card/60 backdrop-blur border border-border/40 text-muted-foreground hover:text-foreground transition-all"
              aria-label="Toggle fullscreen"
              title="Fullscreen (F)"
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </motion.div>

      {/* Progress dots (right side) */}
      <motion.nav
        initial={false}
        animate={{ opacity: controlsVisible ? 1 : 0 }}
        className="fixed right-4 top-1/2 -translate-y-1/2 z-50 hidden lg:flex flex-col gap-1.5"
        aria-label="Slide navigation"
      >
        {SLIDES.map((s, i) => (
          <button
            key={i}
            onClick={(e) => { e.stopPropagation(); go(i); }}
            aria-label={`Go to: ${s.label}`}
            title={s.label}
            className={`block w-2 h-2 rounded-full transition-all duration-200 ${
              i === current
                ? "bg-primary scale-150"
                : i < current
                ? "bg-primary/40"
                : "bg-muted-foreground/20 hover:bg-primary/40"
            }`}
          />
        ))}
      </motion.nav>

      {/* Slide grid overlay */}
      <AnimatePresence>
        {showGrid && (
          <SlideGrid slides={SLIDES} current={current} onSelect={go} />
        )}
      </AnimatePresence>

      {/* Keyboard hints — shown briefly on first load */}
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ delay: 4, duration: 1 }}
        className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 text-[10px] text-muted-foreground/40 pointer-events-none"
      >
        <span><kbd className="px-1.5 py-0.5 rounded bg-card/60 border border-border/30 font-mono">←→</kbd> Navigate</span>
        <span><kbd className="px-1.5 py-0.5 rounded bg-card/60 border border-border/30 font-mono">F</kbd> Fullscreen</span>
        <span><kbd className="px-1.5 py-0.5 rounded bg-card/60 border border-border/30 font-mono">G</kbd> Grid</span>
      </motion.div>
    </div>
  );
}
