import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import { ThumbsUp, Meh, ThumbsDown, Target, CircleCheck, CircleX, Send, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface ReportFeedbackWidgetProps {
  pageId: string;
  slug: string;
}

const RATINGS = [
  { value: "useful", label: "Very useful", icon: ThumbsUp, color: "text-emerald-500" },
  { value: "somewhat", label: "Somewhat", icon: Meh, color: "text-amber-500" },
  { value: "not_useful", label: "Not really", icon: ThumbsDown, color: "text-red-400" },
] as const;

const ACCURACY = [
  { value: "spot_on", label: "Spot on", icon: Target, color: "text-emerald-500" },
  { value: "mostly", label: "Mostly accurate", icon: CircleCheck, color: "text-amber-500" },
  { value: "missed_mark", label: "Missed the mark", icon: CircleX, color: "text-red-400" },
] as const;

export default function ReportFeedbackWidget({ pageId, slug }: ReportFeedbackWidgetProps) {
  const [rating, setRating] = useState<string | null>(null);
  const [accuracy, setAccuracy] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!rating) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.from("report_feedback" as any).insert({
        shared_page_id: pageId,
        slug,
        rating,
        accuracy_rating: accuracy,
        comment: comment.trim() || null,
      } as any);
      if (error) throw error;
      setSubmitted(true);
      toast.success("Thank you for your feedback!");
    } catch (err) {
      console.error("Feedback error:", err);
      toast.error("Couldn't submit feedback. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card border border-border/50 rounded-2xl p-6 text-center max-w-lg mx-auto"
      >
        <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-foreground mb-1">Thanks for your feedback!</h3>
        <p className="text-sm text-muted-foreground">
          Your input helps us create better, more accurate reports.
        </p>
      </motion.div>
    );
  }

  return (
    <div className="bg-card border border-border/50 rounded-2xl p-6 max-w-lg mx-auto space-y-5">
      <div className="text-center">
        <h3 className="text-lg font-semibold text-foreground mb-1">How did we do?</h3>
        <p className="text-sm text-muted-foreground">
          Your feedback helps us improve future reports
        </p>
      </div>

      {/* Usefulness rating */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Did you find this useful?
        </p>
        <div className="flex gap-2">
          {RATINGS.map((r) => {
            const Icon = r.icon;
            const selected = rating === r.value;
            return (
              <button
                key={r.value}
                onClick={() => setRating(r.value)}
                className={`flex-1 flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border transition-all text-xs font-medium ${
                  selected
                    ? "border-primary bg-primary/10 text-primary shadow-sm"
                    : "border-border/50 text-muted-foreground hover:border-border hover:bg-secondary/50"
                }`}
              >
                <Icon className={`w-5 h-5 ${selected ? "text-primary" : r.color}`} />
                {r.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Accuracy rating - only show after usefulness is selected */}
      <AnimatePresence>
        {rating && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2 overflow-hidden"
          >
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              How accurate did it seem?
            </p>
            <div className="flex gap-2">
              {ACCURACY.map((a) => {
                const Icon = a.icon;
                const selected = accuracy === a.value;
                return (
                  <button
                    key={a.value}
                    onClick={() => setAccuracy(a.value)}
                    className={`flex-1 flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border transition-all text-xs font-medium ${
                      selected
                        ? "border-primary bg-primary/10 text-primary shadow-sm"
                        : "border-border/50 text-muted-foreground hover:border-border hover:bg-secondary/50"
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${selected ? "text-primary" : a.color}`} />
                    {a.label}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Open comment */}
      <AnimatePresence>
        {rating && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What could be better? What missed the mark? (optional)"
              rows={3}
              className="w-full rounded-xl border border-border/50 bg-secondary/30 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/60 resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Submit */}
      <AnimatePresence>
        {rating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {submitting ? "Submitting…" : "Submit Feedback"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
