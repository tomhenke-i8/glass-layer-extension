import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { Moon, Sun, Printer } from "lucide-react";

/* ── Config ── */
const VIDEO_URL = "https://www.youtube.com/embed/PLACEHOLDER_VIDEO_ID";
const CONTACT_EMAIL = "tom@glassai.dev";

const SECTIONS = [
  "hero","problem","why-now","product","speed","hitl",
  "how","distribution","evidence","founder","moat",
  "model","roadmap","risks","ask","close",
] as const;

const NAV_LABELS: Record<string, string> = {
  hero: "Hero",
  problem: "Problem",
  "why-now": "Why Now",
  product: "Product",
  speed: "Speed Thesis",
  hitl: "HITL",
  how: "How It Works",
  distribution: "Distribution",
  evidence: "Evidence",
  founder: "Founder",
  moat: "Moat",
  model: "Business Model",
  roadmap: "Roadmap",
  risks: "Risks",
  ask: "Ask",
  close: "Close",
};

/* ── Animated section wrapper ── */
function Section({
  id,
  children,
  className = "",
}: {
  id: string;
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10%" });

  return (
    <section
      ref={ref}
      id={id}
      className={`min-h-screen flex items-center justify-center px-6 md:px-16 py-20 print:min-h-0 print:py-10 print:break-inside-avoid ${className}`}
      aria-label={NAV_LABELS[id] || id}
    >
      <motion.div
        initial={{ opacity: 0, y: 32 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="max-w-3xl w-full"
      >
        {children}
      </motion.div>
    </section>
  );
}

function Headline({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-6 leading-tight font-display">
      {children}
    </h2>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3 text-base md:text-lg text-muted-foreground leading-relaxed">
      {items.map((t, i) => (
        <li key={i} className="flex gap-3 items-start">
          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

function Sub({ children }: { children: React.ReactNode }) {
  return <p className="mt-4 text-sm text-muted-foreground/70 italic">{children}</p>;
}

/* ── Progress dots (desktop) ── */
function ProgressDots({ active }: { active: string }) {
  return (
    <nav
      className="fixed right-4 top-1/2 -translate-y-1/2 z-50 hidden lg:flex flex-col gap-2 print:hidden"
      aria-label="Section navigation"
    >
      {SECTIONS.map((s) => (
        <a
          key={s}
          href={`#${s}`}
          aria-label={NAV_LABELS[s]}
          title={NAV_LABELS[s]}
          className={`block w-2.5 h-2.5 rounded-full border transition-all duration-200 ${
            active === s
              ? "bg-primary border-primary scale-125"
              : "border-muted-foreground/40 hover:border-primary/60"
          }`}
        />
      ))}
    </nav>
  );
}

/* ── Sticky nav ── */
function StickyNav({ active, dark, onToggle }: { active: string; dark: boolean; onToggle: () => void }) {
  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-background/80 backdrop-blur-md border-b border-border/50 print:hidden">
      <div className="max-w-6xl mx-auto flex items-center justify-between px-4 h-12">
        <a href="#hero" className="text-sm font-bold tracking-wide text-foreground font-display">
          Glass Layer
        </a>
        <nav className="hidden md:flex items-center gap-1 overflow-x-auto" aria-label="Deck navigation">
          {SECTIONS.filter((s) => s !== "hero").map((s) => (
            <a
              key={s}
              href={`#${s}`}
              className={`px-2 py-1 text-[11px] rounded transition-colors whitespace-nowrap ${
                active === s
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {NAV_LABELS[s]}
            </a>
          ))}
        </nav>
        <button
          onClick={onToggle}
          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Toggle theme"
        >
          {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}

/* ── Page ── */
export default function DeckPage() {
  const [dark, setDark] = useState(true);
  const [active, setActive] = useState("hero");

  /* Theme toggle */
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.classList.toggle("light", !dark);
  }, [dark]);

  /* Intersection observer for active section */
  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    SECTIONS.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([e]) => { if (e.isIntersecting) setActive(id); },
        { threshold: 0.4 }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  useEffect(() => {
    document.title = "Glass Layer — Investor Deck";
  }, []);

  return (
    <div className="bg-background text-foreground min-h-screen scroll-smooth">
      <StickyNav active={active} dark={dark} onToggle={() => setDark(!dark)} />
      <ProgressDots active={active} />

      {/* HERO */}
      <section
        id="hero"
        className="min-h-screen flex items-center justify-center px-6 md:px-16 pt-16 print:min-h-0 print:py-10"
        aria-label="Hero"
      >
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="max-w-3xl w-full text-center"
        >
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-foreground mb-4 font-display">
            Glass Layer
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground mb-3 leading-relaxed">
            Guided execution on the real web.
          </p>
          <p className="text-base text-muted-foreground/80 mb-10 max-w-xl mx-auto">
            Pre-mapped, vetted paths on live pages — human-in-the-loop by design.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="#how"
              className="px-6 py-3 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
            >
              Watch Demo
            </a>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="px-6 py-3 rounded-lg border border-border text-foreground font-medium text-sm hover:bg-secondary transition-colors"
            >
              Contact
            </a>
          </div>
        </motion.div>
      </section>

      {/* PROBLEM */}
      <Section id="problem">
        <Headline>The browser is still where work breaks.</Headline>
        <Bullets
          items={[
            "High-stakes work still happens in the browser: benefits, carriers, portals, internal tools.",
            "Users search, tab-hop, and quit; staff burn time on 'where do I click?' across different sites and rule sets.",
            "Enterprises describe policy in org language; people execute in task language — tickets, handle time, abandonment.",
          ]}
        />
      </Section>

      {/* WHY NOW */}
      <Section id="why-now">
        <Headline>Why AI alone fails here.</Headline>
        <Bullets
          items={[
            "Chat-only help is ungrounded or slow: multi-second (often 15–30s) research tax per step.",
            "Answers can be wrong or outdated for live UIs.",
            "Screenshot agents optimize for autonomy, not shared accountability.",
          ]}
        />
      </Section>

      {/* PRODUCT */}
      <Section id="product">
        <Headline>A browser-native guidance layer.</Headline>
        <Bullets
          items={[
            "Reads live DOM and guides — spotlight, steps, memory — on whatever site.",
            "For common pain, pre-mapped vetted playbooks: fast, grounded in the real page.",
            "No new tab, no separate tool. Guidance appears where the work happens.",
          ]}
        />
      </Section>

      {/* SPEED THESIS */}
      <Section id="speed">
        <Headline>Instant-on for mapped journeys.</Headline>
        <Bullets
          items={[
            "No 15–30s LLM loop to reinvent known paths.",
            "Vetted paths beat stale or hallucinated instructions on common problems.",
            "Tail flows still use intelligence with DOM grounding.",
          ]}
        />
        <Sub>Mapped = sub-second. Unmapped = deeper reasoning, same grounding.</Sub>
      </Section>

      {/* HITL */}
      <Section id="hitl">
        <Headline>Guided completion, not blind automation.</Headline>
        <Bullets
          items={[
            "Dead ends match today's failure class — reached faster with clearer next steps.",
            "Accountability stays visible: user acts, system guides.",
            "No black-box execution. Every action is human-confirmed.",
          ]}
        />
      </Section>

      {/* HOW IT WORKS + VIDEO */}
      <Section id="how">
        <Headline>Ask, read, highlight, act, next step.</Headline>
        <Bullets
          items={[
            "Ask or open issued link → read DOM → highlight control → user acts → next step.",
            "Mapped = sub-second feel; unmapped = deeper reasoning, same grounding.",
          ]}
        />
        <div className="mt-10 rounded-xl overflow-hidden border border-border bg-card aspect-video">
          <iframe
            src={VIDEO_URL}
            title="Glass Layer product walkthrough"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full"
          />
        </div>
        <Sub>60–90 second product walkthrough.</Sub>
      </Section>

      {/* DISTRIBUTION */}
      <Section id="distribution">
        <Headline>Links first, extension second.</Headline>
        <Bullets
          items={[
            "Primary — issued links (broker / agent / CS): B2B2C self-help on the member's carrier and situation.",
            "Secondary — extension for power users and internal staff.",
            "No app install required for end users.",
          ]}
        />
      </Section>

      {/* EVIDENCE */}
      <Section id="evidence">
        <Headline>Directional signal, formal pilots next.</Headline>
        <Bullets
          items={[
            "Directional reduction in common help-ticket patterns under guided models.",
            "Hypothesis: largest handle-time / deflection lift on complex multi-step journeys.",
            "Next: formal pilots — completion, time-to-task, repeat success, ticket attribution.",
          ]}
        />
      </Section>

      {/* FOUNDER */}
      <Section id="founder">
        <Headline>Decade in the pain Glass targets first.</Headline>
        <Bullets
          items={[
            "~10 years at plan scale in health insurance — member and staffing pain in workflows Glass targets first.",
            "Building product and architecture with modern leverage.",
            "Hiring for DOM reliability, security, enterprise trust.",
          ]}
        />
      </Section>

      {/* MOAT */}
      <Section id="moat">
        <Headline>Compounding depth, not feature lists.</Headline>
        <Bullets
          items={[
            "Compounding playbook library + reliability telemetry.",
            "Enterprise trust surface + depth in high-friction clusters.",
            "Patents as strategic friction — 230+ claims across three provisionals.",
          ]}
        />
      </Section>

      {/* BUSINESS MODEL */}
      <Section id="model">
        <Headline>Org licenses, enterprise, embed.</Headline>
        <Bullets
          items={[
            "B2B2C / org licenses: links, seats, campaigns.",
            "Enterprise: admin, audit, SSO.",
            "Later: embed / SDK for partner integration.",
          ]}
        />
      </Section>

      {/* ROADMAP */}
      <Section id="roadmap">
        <Headline>Coverage, then instrumentation, then depth.</Headline>
        <Bullets
          items={[
            "Expand mapped verified coverage.",
            "Instrument reliability and completion telemetry.",
            "Deeper automation only where proven and policy-allowed.",
          ]}
        />
      </Section>

      {/* RISKS */}
      <Section id="risks">
        <Headline>Known risks, active mitigation.</Headline>
        <Bullets
          items={[
            "DOM drift — mitigate with self-healing selectors + versioned packs.",
            "Extension policy — multi-channel (issued link + embed).",
            "Incumbents — speed + data depth + neutral trust position.",
          ]}
        />
      </Section>

      {/* ASK */}
      <Section id="ask">
        <Headline>$X for 18–24 months.</Headline>
        <Bullets
          items={[
            "Core hires + measured pilot program on named workflows.",
            "Milestone: enterprise-grade pilot pack + repeatable self-help links.",
            "Clear path to first enterprise contract within pilot window.",
          ]}
        />
      </Section>

      {/* CLOSE */}
      <Section id="close">
        <Headline>The web is still where the work happens.</Headline>
        <p className="text-lg text-muted-foreground leading-relaxed">
          Glass Layer gets people through it — fast where we've mapped the pain,
          honest where we haven't, human always in the loop.
        </p>
        <div className="mt-10 flex justify-center">
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="px-8 py-3.5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
          >
            Start the Conversation
          </a>
        </div>
      </Section>

      {/* FOOTER */}
      <footer className="border-t border-border py-8 px-6 print:py-4">
        <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} Glass AI. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <a href="/privacy" className="hover:text-foreground transition-colors">Privacy</a>
            <a href="/terms" className="hover:text-foreground transition-colors">Terms</a>
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 hover:text-foreground transition-colors"
              title="Print / Save as PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              Save PDF
            </button>
          </div>
        </div>
      </footer>

      {/* Print styles */}
      <style>{`
        @media print {
          body { background: white !important; color: black !important; }
          .print\\:hidden { display: none !important; }
          .print\\:min-h-0 { min-height: 0 !important; }
          .print\\:py-10 { padding-top: 2.5rem !important; padding-bottom: 2.5rem !important; }
          .print\\:py-4 { padding-top: 1rem !important; padding-bottom: 1rem !important; }
          .print\\:break-inside-avoid { break-inside: avoid; }
          section { page-break-after: always; }
          section:last-of-type { page-break-after: avoid; }
        }
      `}</style>
    </div>
  );
}
