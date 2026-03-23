import { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";

export interface HighlightTarget {
  id: string;
  label: string;
  description?: string;
  element: HTMLElement;
  rect: DOMRect;
}

interface PageHighlightsProps {
  targets: HighlightTarget[];
  onDismiss: () => void;
  onTargetClick?: (target: HighlightTarget) => void;
}

export default function PageHighlights({ targets, onDismiss, onTargetClick }: PageHighlightsProps) {
  const [rects, setRects] = useState<HighlightTarget[]>(targets);

  // Recalculate rects on scroll/resize
  const recalc = useCallback(() => {
    setRects(
      targets.map((t) => ({
        ...t,
        rect: t.element.getBoundingClientRect(),
      }))
    );
  }, [targets]);

  useEffect(() => {
    recalc();
    window.addEventListener("scroll", recalc, true);
    window.addEventListener("resize", recalc);
    return () => {
      window.removeEventListener("scroll", recalc, true);
      window.removeEventListener("resize", recalc);
    };
  }, [recalc]);

  // Dismiss on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onDismiss]);

  if (rects.length === 0) return null;

  // Build SVG spotlight mask — cut out highlighted areas
  const buildMaskPath = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 8;
    const r = 8;
    // Full screen rect
    let path = `M0,0 H${vw} V${vh} H0 Z `;
    // Cut holes for each target
    for (const { rect } of rects) {
      const x = rect.left - pad;
      const y = rect.top - pad;
      const w = rect.width + pad * 2;
      const h = rect.height + pad * 2;
      // Counter-clockwise rounded rect to cut hole
      path += `M${x + r},${y} `;
      path += `H${x + w - r} Q${x + w},${y} ${x + w},${y + r} `;
      path += `V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} `;
      path += `H${x + r} Q${x},${y + h} ${x},${y + h - r} `;
      path += `V${y + r} Q${x},${y} ${x + r},${y} Z `;
    }
    return path;
  };

  // Position tooltip: prefer below, fall back to above
  const getTooltipPos = (rect: DOMRect, index: number) => {
    const pad = 14;
    const below = rect.bottom + pad;
    const above = rect.top - pad - 80;
    const useBelow = below + 100 < window.innerHeight;
    return {
      top: useBelow ? below : Math.max(8, above),
      left: Math.max(8, Math.min(rect.left + rect.width / 2, window.innerWidth - 200)),
      number: index + 1,
    };
  };

  return createPortal(
    <AnimatePresence>
      <motion.div
        key="page-highlights"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.35 }}
        className="fixed inset-0 z-[10000]"
        style={{ pointerEvents: "none" }}
      >
        {/* Spotlight dimming layer */}
        <svg
          className="fixed inset-0 w-full h-full"
          style={{ pointerEvents: "auto", cursor: "pointer" }}
          onClick={onDismiss}
        >
          <path
            d={buildMaskPath()}
            fill="rgba(0,0,0,0.55)"
            fillRule="evenodd"
          />
        </svg>

        {/* Highlight borders + animated pulse */}
        {rects.map(({ id, rect, element, label, description }, i) => (
          <motion.div
            key={id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.12, duration: 0.3 }}
            className="fixed rounded-lg"
            style={{
              top: rect.top - 8,
              left: rect.left - 8,
              width: rect.width + 16,
              height: rect.height + 16,
              border: "3px solid hsl(var(--primary))",
              boxShadow:
                "0 0 0 4px hsl(var(--primary) / 0.15), 0 0 24px hsl(var(--primary) / 0.3), inset 0 0 12px hsl(var(--primary) / 0.05)",
              pointerEvents: onTargetClick ? "auto" : "none",
              cursor: onTargetClick ? "pointer" : "default",
              animation: "glass-highlight-pulse 2s ease-in-out infinite",
            }}
            onClick={(e) => {
              if (onTargetClick) {
                e.stopPropagation();
                onTargetClick({ id, label, description, element, rect });
              }
            }}
          >
            {/* Numbered badge */}
            <div
              className="absolute -top-3 -left-3 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
              style={{
                background: "hsl(var(--primary))",
                color: "hsl(var(--primary-foreground))",
                boxShadow: "0 2px 8px hsl(var(--primary) / 0.4)",
              }}
            >
              {i + 1}
            </div>
          </motion.div>
        ))}

        {/* Tooltip labels with rich commentary */}
        {rects.map(({ id, label, description, rect }, i) => {
          const pos = getTooltipPos(rect, i);
          return (
            <motion.div
              key={`tooltip-${id}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.12 + 0.2, duration: 0.3 }}
              className="fixed rounded-xl max-w-[320px]"
              style={{
                top: pos.top,
                left: pos.left,
                transform: "translateX(-50%)",
                background: "rgba(15, 18, 25, 0.94)",
                backdropFilter: "blur(20px) saturate(1.4)",
                border: "1px solid hsl(var(--primary) / 0.35)",
                color: "#e5e7eb",
                boxShadow:
                  "0 12px 40px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.05), 0 0 20px hsl(var(--primary) / 0.1)",
                pointerEvents: "none",
                zIndex: 10001,
              }}
            >
              {/* Header with number + label */}
              <div className="flex items-center gap-2 px-4 pt-3 pb-1.5">
                <span
                  className="inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold shrink-0"
                  style={{
                    background: "hsl(var(--primary))",
                    color: "hsl(var(--primary-foreground))",
                    boxShadow: "0 2px 8px hsl(var(--primary) / 0.4)",
                  }}
                >
                  {pos.number}
                </span>
                <span className="text-sm font-semibold text-white">{label}</span>
              </div>
              {/* Rich commentary / instruction */}
              {description && (
                <div
                  className="px-4 pb-3 pt-1 text-xs leading-relaxed"
                  style={{ color: "rgba(209, 213, 219, 0.9)" }}
                >
                  {description}
                </div>
              )}
              {!description && <div className="pb-2" />}
            </motion.div>
          );
        })}
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}

// Helper: find elements on the page by text content or selector
export function findPageElements(
  queries: Array<{ text?: string; selector?: string; label: string; description?: string }>
): HighlightTarget[] {
  const results: HighlightTarget[] = [];

  for (const q of queries) {
    let el: HTMLElement | null = null;

    // Try selector first
    if (q.selector) {
      el = document.querySelector<HTMLElement>(q.selector);
    }

    // Fall back to text search
    if (!el && q.text) {
      const searchText = q.text.toLowerCase();
      // Search buttons, links, headings
      const candidates = document.querySelectorAll<HTMLElement>(
        "a, button, h1, h2, h3, [role='button'], [role='link']"
      );
      for (const candidate of candidates) {
        const txt = candidate.textContent?.trim().toLowerCase() || "";
        if (txt === searchText || txt.includes(searchText)) {
          // Skip if inside the floating chat panel itself
          if (candidate.closest("[data-glass-panel]")) continue;
          el = candidate;
          break;
        }
      }
    }

    if (el) {
      const rect = el.getBoundingClientRect();
      // Only include visible, on-screen elements
      if (rect.width > 0 && rect.height > 0 && rect.top < window.innerHeight && rect.bottom > 0) {
        results.push({
          id: `hl-${results.length}`,
          label: q.label,
          description: q.description,
          element: el,
          rect,
        });
      }
    }
  }

  return results;
}

// CSS animation (injected once)
if (typeof document !== "undefined") {
  const styleId = "glass-highlight-styles";
  if (!document.getElementById(styleId)) {
    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = `
      @keyframes glass-highlight-pulse {
        0%, 100% {
          box-shadow: 0 0 0 4px hsl(var(--primary) / 0.15), 0 0 24px hsl(var(--primary) / 0.3), inset 0 0 12px hsl(var(--primary) / 0.05);
        }
        50% {
          box-shadow: 0 0 0 6px hsl(var(--primary) / 0.25), 0 0 40px hsl(var(--primary) / 0.45), inset 0 0 16px hsl(var(--primary) / 0.08);
        }
      }
    `;
    document.head.appendChild(style);
  }
}
