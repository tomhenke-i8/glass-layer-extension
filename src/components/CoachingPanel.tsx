import { useState } from "react";
import { Send, Sparkles, Loader2, CheckCircle2, ArrowRight, Wifi, WifiOff } from "lucide-react";
import { startGuidance, endSession, isChromeExtension } from "@/lib/extension-bridge";
import { toast } from "sonner";
import VoiceAgent from "@/components/coaching/VoiceAgent";

interface Step {
  id?: number;
  instruction: string;
  status: "pending" | "active" | "done";
  selector?: string;
  targetText?: string;
}

export default function CoachingPanel() {
  const [query, setQuery] = useState("");
  const [isActive, setIsActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [sessionQuery, setSessionQuery] = useState("");

  const isExtension = isChromeExtension();

  const handleGuide = async () => {
    if (!query.trim()) return;

    setIsLoading(true);
    try {
      const result = await startGuidance(query);
      if (result.success && result.session) {
        setSteps(result.session.steps);
        setSessionQuery(query);
        setIsActive(true);
        setQuery("");
        toast.success("Guidance session started!");
      } else {
        toast.error(result.error || "Failed to generate guidance");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to start guidance");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEnd = async () => {
    await endSession();
    setIsActive(false);
    setSteps([]);
    setSessionQuery("");
    toast.info("Session ended");
  };

  const progress = steps.length
    ? (steps.filter((s) => s.status === "done").length / steps.length) * 100
    : 0;

  return (
    <div className="space-y-6">
      {/* Extension status */}
      <div className="flex items-center gap-2 text-xs">
        {isExtension ? (
          <>
            <Wifi className="w-3.5 h-3.5 text-primary" />
            <span className="text-primary font-medium">Extension mode — overlays active on page</span>
          </>
        ) : (
          <>
            <WifiOff className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-muted-foreground font-medium">Web preview mode — using mock data</span>
          </>
        )}
      </div>

      {/* Query input */}
      <div className="rounded-xl border border-border bg-card p-5">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3 block">
          What do you need help with?
        </label>
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Sparkles className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleGuide()}
              placeholder='e.g. "How do I change my password here?"'
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/50 transition-all"
              disabled={isLoading}
            />
          </div>
          <button
            onClick={handleGuide}
            disabled={isLoading || !query.trim()}
            className="px-4 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            Guide Me
          </button>
        </div>
      </div>

      {/* Active session */}
      {isActive && steps.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Active Coaching Session</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Guiding: "{sessionQuery}"</p>
            </div>
            <div className="flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
              <span className="text-xs text-primary font-medium">Live</span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mb-5">
            <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
              <span>Progress</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Steps */}
          <div className="space-y-2">
            {steps.map((step, i) => (
              <div
                key={i}
                className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                  step.status === "active"
                    ? "bg-primary/10 border border-primary/30"
                    : step.status === "done"
                    ? "bg-primary/5"
                    : "bg-secondary/30"
                }`}
              >
                <div className="flex-shrink-0">
                  {step.status === "done" ? (
                    <CheckCircle2 className="w-4 h-4 text-primary" />
                  ) : step.status === "active" ? (
                    <div className="w-4 h-4 rounded-full border-2 border-primary animate-pulse" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30" />
                  )}
                </div>
                <span
                  className={`text-sm ${
                    step.status === "active"
                      ? "text-foreground font-medium"
                      : step.status === "done"
                      ? "text-muted-foreground line-through"
                      : "text-muted-foreground"
                  }`}
                >
                  {step.instruction}
                </span>
                {step.status === "active" && (
                  <ArrowRight className="w-3.5 h-3.5 text-primary ml-auto" />
                )}
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex gap-2 mt-4">
            <button disabled className="px-3 py-1.5 rounded-lg bg-secondary/60 text-xs font-medium text-muted-foreground/50 cursor-not-allowed transition-colors" title="Coming soon">
              Retry Step
            </button>
            <button disabled className="px-3 py-1.5 rounded-lg bg-secondary/60 text-xs font-medium text-muted-foreground/50 cursor-not-allowed transition-colors" title="Coming soon">
              Alternative Path
            </button>
            <button
              onClick={handleEnd}
              className="px-3 py-1.5 rounded-lg bg-destructive/10 text-xs font-medium text-destructive hover:bg-destructive/20 transition-colors ml-auto"
            >
              End Session
            </button>
          </div>
        </div>
      )}

      {/* Voice Companion */}
      <VoiceAgent
        agentId="placeholder-agent-id"
        onTranscript={(text, role) => {
          console.log(`[Voice ${role}]:`, text);
        }}
      />

      {/* Simulated Glass Layer preview */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h3 className="text-sm font-semibold text-foreground mb-3">Glass Layer Preview</h3>
        <div className="relative bg-secondary/30 rounded-lg h-64 overflow-hidden border border-border/30">
          <div className="p-4 space-y-3">
            <div className="h-3 w-32 bg-muted-foreground/10 rounded" />
            <div className="h-3 w-48 bg-muted-foreground/10 rounded" />
            <div className="flex gap-3 mt-4">
              <div className="h-8 w-20 bg-muted-foreground/10 rounded" />
              <div className="h-8 w-20 bg-muted-foreground/10 rounded relative">
                <div className="absolute inset-0 border-2 border-primary rounded animate-pulse" />
                <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-[10px] font-semibold px-2.5 py-1 rounded-md whitespace-nowrap shadow-lg">
                  Click here next
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-primary" />
                </div>
              </div>
              <div className="h-8 w-20 bg-muted-foreground/10 rounded" />
            </div>
            <div className="h-3 w-64 bg-muted-foreground/10 rounded mt-4" />
            <div className="h-3 w-40 bg-muted-foreground/10 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}
