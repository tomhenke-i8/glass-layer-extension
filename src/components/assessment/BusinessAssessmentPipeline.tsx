/**
 * BusinessAssessmentPipeline — 4-stage business idea assessment with stage gates.
 * 
 * Runs stages sequentially via the business-assessment edge function.
 * Pauses after Stage 1 for user review, then continues through remaining stages.
 * Stage Gate verdicts (GO/CONDITIONAL/NO-GO) control flow.
 */
import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2, Loader2, AlertTriangle, XCircle, Play,
  ChevronDown, ChevronUp, ArrowRight, RotateCcw, Lightbulb,
  Target, BarChart3, Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import ReactMarkdown from "react-markdown";

// ── Types ──

interface StageResult {
  stageIndex: number;
  stageId: string;
  stageName: string;
  content: string;
  verdict: { decision: "GO" | "NO-GO" | "CONDITIONAL"; reasoning: string; blockers: string[] } | null;
  isComplete: boolean;
  isFinalStage: boolean;
}

interface StageInfo {
  index: number;
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  status: "pending" | "running" | "complete" | "blocked" | "waiting";
}

const STAGE_ICONS = [
  <Lightbulb className="w-4 h-4" />,
  <Target className="w-4 h-4" />,
  <BarChart3 className="w-4 h-4" />,
  <Wrench className="w-4 h-4" />,
];

const STAGE_NAMES = [
  "Idea Reframing",
  "Viability Scan",
  "Business Plan",
  "Build Specification",
];

// ── Component ──

export default function BusinessAssessmentPipeline() {
  const [idea, setIdea] = useState("");
  const [results, setResults] = useState<StageResult[]>([]);
  const [currentStage, setCurrentStage] = useState(-1); // -1 = not started
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [expandedStages, setExpandedStages] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const toggleExpand = (index: number) => {
    setExpandedStages(prev => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const getStageStatus = (index: number): StageInfo["status"] => {
    if (results.find(r => r.stageIndex === index)?.isComplete) return "complete";
    if (currentStage === index && isRunning) return "running";
    if (isPaused && currentStage === index) return "waiting";
    const prevResult = results.find(r => r.stageIndex === index - 1);
    if (prevResult?.verdict?.decision === "NO-GO") return "blocked";
    return "pending";
  };

  const runStage = useCallback(async (stageIndex: number, allResults: StageResult[]) => {
    setCurrentStage(stageIndex);
    setIsRunning(true);
    setError(null);

    try {
      const priorResults = allResults.map(r => ({
        stageIndex: r.stageIndex,
        stageName: r.stageName,
        content: r.content,
      }));

      const { data, error: fnError } = await supabase.functions.invoke("business-assessment", {
        body: {
          action: "run-stage",
          idea,
          stageIndex,
          priorResults,
        },
      });

      if (fnError) throw fnError;
      if (data?.error) throw new Error(data.error);

      const result: StageResult = data;
      const updated = [...allResults, result];
      setResults(updated);

      // Auto-expand the completed stage
      setExpandedStages(prev => new Set([...prev, stageIndex]));

      // After Stage 0 (Reframing), PAUSE for user review
      if (stageIndex === 0) {
        setIsPaused(true);
        setIsRunning(false);
        toast.info("Stage 1 complete — review the reframing before continuing");
        return;
      }

      // Check verdict for NO-GO
      if (result.verdict?.decision === "NO-GO") {
        setIsRunning(false);
        toast.error(`Stage ${stageIndex + 1} returned NO-GO: ${result.verdict.reasoning}`);
        return;
      }

      // If not final stage, continue
      if (!result.isFinalStage) {
        await runStage(stageIndex + 1, updated);
      } else {
        setIsRunning(false);
        toast.success("Assessment complete! All 4 stages finished.");
      }
    } catch (err: any) {
      setIsRunning(false);
      setError(err.message || "Failed to run assessment stage");
      toast.error(err.message || "Assessment failed");
    }
  }, [idea]);

  const handleStart = () => {
    if (!idea.trim()) {
      toast.error("Please paste your idea, vision, or product summary first.");
      return;
    }
    setResults([]);
    setExpandedStages(new Set());
    setIsPaused(false);
    setError(null);
    runStage(0, []);
  };

  const handleContinue = () => {
    setIsPaused(false);
    const nextStage = (results[results.length - 1]?.stageIndex ?? -1) + 1;
    if (nextStage < 4) {
      runStage(nextStage, results);
    }
  };

  const handleRestart = () => {
    setResults([]);
    setCurrentStage(-1);
    setIsRunning(false);
    setIsPaused(false);
    setExpandedStages(new Set());
    setError(null);
  };

  const verdictColor = (decision: string) => {
    switch (decision) {
      case "GO": return "bg-green-500/10 text-green-400 border-green-500/30";
      case "NO-GO": return "bg-red-500/10 text-red-400 border-red-500/30";
      case "CONDITIONAL": return "bg-amber-500/10 text-amber-400 border-amber-500/30";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const isStarted = currentStage >= 0;
  const isComplete = results.some(r => r.isFinalStage && r.isComplete);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 pt-6 pb-4">
        <h1 className="text-2xl font-bold text-foreground">Business Idea Assessment</h1>
        <p className="text-sm text-muted-foreground mt-1">
          4-stage analysis → business plan → build specification
        </p>
      </div>

      <ScrollArea className="flex-1 px-6">
        {/* Input area */}
        {!isStarted && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4 mb-6"
          >
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                Paste your idea, vision statement, product summary, or meeting notes
              </label>
              <Textarea
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="e.g. 'An AI-powered platform that helps small businesses automate their customer outreach using personalized email sequences and social media scheduling...'"
                className="min-h-[160px] text-sm"
              />
              <p className="text-xs text-muted-foreground mt-2">
                Stage 1 will parse and reframe your input, then pause for your review before running the full assessment.
              </p>
            </div>
            <Button onClick={handleStart} size="lg" className="w-full gap-2">
              <Play className="w-4 h-4" />
              Start Assessment
            </Button>
          </motion.div>
        )}

        {/* Stage Progress */}
        {isStarted && (
          <div className="space-y-3 mb-6">
            {/* Stage indicators */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              {STAGE_NAMES.map((name, i) => {
                const status = getStageStatus(i);
                return (
                  <button
                    key={i}
                    onClick={() => status === "complete" && toggleExpand(i)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-all whitespace-nowrap ${
                      status === "complete"
                        ? "border-green-500/30 bg-green-500/10 text-green-400 cursor-pointer hover:bg-green-500/20"
                        : status === "running"
                        ? "border-primary/30 bg-primary/10 text-primary animate-pulse"
                        : status === "waiting"
                        ? "border-amber-500/30 bg-amber-500/10 text-amber-400"
                        : status === "blocked"
                        ? "border-red-500/30 bg-red-500/10 text-red-400"
                        : "border-border/50 bg-background/50 text-muted-foreground"
                    }`}
                  >
                    {status === "complete" ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : status === "running" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : status === "blocked" ? (
                      <XCircle className="w-3.5 h-3.5" />
                    ) : status === "waiting" ? (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    ) : (
                      STAGE_ICONS[i]
                    )}
                    <span>{i + 1}. {name}</span>
                  </button>
                );
              })}
            </div>

            {/* Running indicator */}
            {isRunning && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-3 p-4 rounded-xl border border-primary/20 bg-primary/5"
              >
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Running Stage {currentStage + 1}: {STAGE_NAMES[currentStage]}
                  </p>
                  <p className="text-xs text-muted-foreground">This may take 30-60 seconds…</p>
                </div>
              </motion.div>
            )}

            {/* Pause banner after Stage 1 */}
            {isPaused && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-400 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-foreground">Review the reframing above</p>
                    <p className="text-xs text-muted-foreground">
                      Make sure the business opportunity is correctly captured before proceeding with the full 3-stage assessment.
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleContinue} size="sm" className="gap-2">
                    <ArrowRight className="w-3.5 h-3.5" />
                    Continue Assessment
                  </Button>
                  <Button onClick={handleRestart} variant="outline" size="sm" className="gap-2">
                    <RotateCcw className="w-3.5 h-3.5" />
                    Start Over
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Error */}
            {error && (
              <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/5 flex items-start gap-3">
                <XCircle className="w-5 h-5 text-red-400 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-400">{error}</p>
                  <Button onClick={handleRestart} variant="outline" size="sm" className="mt-2 gap-2">
                    <RotateCcw className="w-3.5 h-3.5" />
                    Try Again
                  </Button>
                </div>
              </div>
            )}

            {/* Stage Results */}
            <AnimatePresence>
              {results.map((result) => (
                <motion.div
                  key={result.stageIndex}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="border border-border/50 rounded-xl overflow-hidden"
                >
                  {/* Stage header */}
                  <button
                    onClick={() => toggleExpand(result.stageIndex)}
                    className="w-full flex items-center justify-between px-4 py-3 bg-background/50 hover:bg-background/80 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-full bg-green-500/10 flex items-center justify-center">
                        <CheckCircle2 className="w-4 h-4 text-green-400" />
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-medium text-foreground">
                          Stage {result.stageIndex + 1}: {result.stageName}
                        </p>
                      </div>
                      {result.verdict && (
                        <Badge variant="outline" className={`ml-2 text-xs ${verdictColor(result.verdict.decision)}`}>
                          {result.verdict.decision}
                        </Badge>
                      )}
                    </div>
                    {expandedStages.has(result.stageIndex) ? (
                      <ChevronUp className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    )}
                  </button>

                  {/* Stage content */}
                  <AnimatePresence>
                    {expandedStages.has(result.stageIndex) && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <Separator />
                        <div className="p-4 prose prose-sm dark:prose-invert max-w-none">
                          <ReactMarkdown>{result.content}</ReactMarkdown>
                        </div>
                        {result.verdict && (
                          <>
                            <Separator />
                            <div className={`p-3 flex items-center gap-3 ${verdictColor(result.verdict.decision)} border-t`}>
                              {result.verdict.decision === "GO" && <CheckCircle2 className="w-4 h-4" />}
                              {result.verdict.decision === "NO-GO" && <XCircle className="w-4 h-4" />}
                              {result.verdict.decision === "CONDITIONAL" && <AlertTriangle className="w-4 h-4" />}
                              <div>
                                <span className="text-xs font-bold">{result.verdict.decision}</span>
                                {result.verdict.reasoning && (
                                  <span className="text-xs ml-2 opacity-80">— {result.verdict.reasoning}</span>
                                )}
                              </div>
                            </div>
                          </>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Completion */}
            {isComplete && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-6 rounded-xl border border-green-500/30 bg-green-500/5 text-center space-y-4"
              >
                <CheckCircle2 className="w-10 h-10 text-green-400 mx-auto" />
                <div>
                  <p className="text-lg font-bold text-foreground">Assessment Complete</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    All 4 stages have been analyzed. Review each stage above for the full results.
                  </p>
                </div>
                <Button onClick={handleRestart} variant="outline" className="gap-2">
                  <RotateCcw className="w-4 h-4" />
                  Assess Another Idea
                </Button>
              </motion.div>
            )}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
