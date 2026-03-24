/**
 * TourStopCard — Renders special tour UI elements: choice cards, pause checkpoints,
 * extension upsell, and style capture flow.
 */
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { TourStop } from "@/lib/tour-definitions";
import {
  Sparkles,
  Chrome,
  ArrowRight,
  Pause,
  Play,
  Palette,
  ExternalLink,
  CheckCircle2,
  Download,
} from "lucide-react";

interface TourStopCardProps {
  stop: TourStop;
  hasExtension: boolean;
  isPaused: boolean;
  onChoice?: (choiceLabel: string) => void;
  onContinue?: () => void;
  onEndTour?: () => void;
  onExtensionChoice?: (hasIt: boolean) => void;
  onStyleCaptureUrl?: (url: string) => void;
}

export function TourStopCard({
  stop,
  hasExtension,
  isPaused,
  onChoice,
  onContinue,
  onEndTour,
  onExtensionChoice,
  onStyleCaptureUrl,
}: TourStopCardProps) {
  const [urlInput, setUrlInput] = useState("");

  // Choice cards
  if (stop.type === "choice" && stop.choices) {
    return (
      <div className="mt-3 space-y-2">
        {stop.choices.map((choice, idx) => (
          <button
            key={idx}
            onClick={() => onChoice?.(choice.label)}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl border border-border/50 bg-card/60 hover:bg-primary/10 hover:border-primary/30 text-left transition-all group"
          >
            <span className="text-xl flex-shrink-0">{choice.icon}</span>
            <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors flex-1">
              {choice.label}
            </span>
            <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0" />
          </button>
        ))}
      </div>
    );
  }

  // Pause checkpoint
  if (isPaused && stop.pauseAfter) {
    return (
      <div className="mt-3 rounded-xl border border-primary/30 bg-gradient-to-br from-primary/5 to-accent/5 overflow-hidden">
        <div className="px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-primary mb-2">
            <Pause className="w-4 h-4" />
            <span>Quick Recap</span>
          </div>
          <div className="text-sm text-foreground/90 whitespace-pre-line mb-3">
            {stop.pauseSummary}
          </div>
          <div className="flex gap-2">
            <button
              onClick={onContinue}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors"
            >
              <Play className="w-3 h-3" />
              Keep Going
            </button>
            <button
              onClick={onEndTour}
              className="px-4 py-2 rounded-lg bg-secondary/60 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              I'm Good For Now
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Extension upsell
  if (stop.type === "extension_upsell") {
    return (
      <div className="mt-3 rounded-xl border border-primary/30 bg-gradient-to-br from-primary/10 via-accent/5 to-primary/10 overflow-hidden">
        <div className="px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-primary mb-3">
            <Sparkles className="w-4 h-4" />
            <span>The Magic Trick</span>
          </div>
          {hasExtension ? (
            <button
              onClick={() => onExtensionChoice?.(true)}
              className="flex items-center gap-2 w-full px-4 py-3 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
            >
              <Palette className="w-4 h-4" />
              Let's Do It — Style Capture
              <ArrowRight className="w-4 h-4 ml-auto" />
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground mb-2">
                This needs the browser extension. It takes about 60 seconds to set up — and I'll walk you through it step by step.
              </p>
              <a
                href="/extension"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 w-full px-4 py-3 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
              >
                <Chrome className="w-4 h-4" />
                Get the Extension (I'll guide you)
                <Download className="w-4 h-4 ml-auto" />
              </a>
              <button
                onClick={() => onExtensionChoice?.(false)}
                className="flex items-center gap-2 w-full px-3 py-2 rounded-lg bg-secondary/60 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              >
                Show me a visual mock instead
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Style capture input
  if (stop.type === "style_capture") {
    return (
      <div className="mt-3 rounded-xl border border-primary/30 bg-gradient-to-br from-primary/5 to-accent/5 overflow-hidden">
        <div className="px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-primary mb-2">
            <Palette className="w-4 h-4" />
            <span>Style Capture</span>
          </div>
          <div className="flex gap-2">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://stripe.com"
              className="flex-1 px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <button
              onClick={() => urlInput.trim() && onStyleCaptureUrl?.(urlInput.trim())}
              disabled={!urlInput.trim()}
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              Go
            </button>
          </div>
          <p className="text-[10px] text-muted-foreground mt-2">
            Paste any URL — I'll open it and you click on things you like
          </p>
        </div>
      </div>
    );
  }

  // Style capture mock (no extension)
  if (stop.type === "style_capture_mock") {
    return (
      <div className="mt-3 space-y-3">
        {/* Choice: get extension or see mock */}
        <div className="space-y-2">
          <a
            href="/extension"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 w-full px-4 py-3 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
          >
            <Chrome className="w-4 h-4" />
            Get the Extension & Try It Live
            <Download className="w-4 h-4 ml-auto" />
          </a>
          <p className="text-[10px] text-muted-foreground text-center">
            It's a developer preview — takes ~60 seconds. I'll walk you through installing it.
          </p>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-border/50" />
          <span className="text-[10px] text-muted-foreground font-medium">or here's a preview</span>
          <div className="flex-1 h-px bg-border/50" />
        </div>

        {/* Mock captured styles */}
        <div className="rounded-xl border border-primary/20 bg-card/80 overflow-hidden">
          <div className="px-3 py-2 bg-primary/10 border-b border-primary/20">
            <p className="text-[10px] font-semibold text-primary flex items-center gap-1.5">
              <Palette className="w-3 h-3" />
              What Style Capture looks like
            </p>
          </div>
          <div className="p-3 space-y-2">
            <div className="flex items-center gap-3 p-2 rounded-lg bg-secondary/30">
              <div className="w-8 h-8 rounded-lg" style={{ background: "linear-gradient(135deg, #635BFF, #0A2540)" }} />
              <div>
                <p className="text-xs font-medium text-foreground">Hero Gradient</p>
                <p className="text-[10px] text-muted-foreground">#635BFF → #0A2540</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-2 rounded-lg bg-secondary/30">
              <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center text-xs font-bold" style={{ fontFamily: "'Inter', sans-serif" }}>Aa</div>
              <div>
                <p className="text-xs font-medium text-foreground">Typography</p>
                <p className="text-[10px] text-muted-foreground">Inter / Geometric Sans</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-2 rounded-lg bg-secondary/30">
              <div className="w-8 h-8 rounded-lg border border-border bg-card flex items-center justify-center">
                <div className="w-4 h-3 rounded-sm bg-muted" />
              </div>
              <div>
                <p className="text-xs font-medium text-foreground">Card Layout</p>
                <p className="text-[10px] text-muted-foreground">Elevated cards, generous spacing</p>
              </div>
            </div>
          </div>
        </div>
        <button
          onClick={onContinue}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary/10 border border-primary/20 text-xs font-medium text-primary hover:bg-primary/20 transition-colors"
        >
          <CheckCircle2 className="w-3 h-3" />
          Cool, keep going
        </button>
      </div>
    );
  }

  return null;
}
