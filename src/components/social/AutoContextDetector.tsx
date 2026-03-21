/**
 * AutoContextDetector — Analyzes post text and suggests the most relevant
 * strategy context based on keyword matching against saved contexts.
 */
import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Lightbulb } from "lucide-react";
import type { StrategyContext } from "./StrategyContextManager";

interface Props {
  postText: string;
  contexts: StrategyContext[];
  currentContextId?: string | null;
  onSuggestContext: (ctx: StrategyContext) => void;
}

function scoreContext(ctx: StrategyContext, text: string): number {
  const lower = text.toLowerCase();
  let score = 0;

  // Match against tags
  for (const tag of ctx.tags || []) {
    if (lower.includes(tag.toLowerCase())) score += 3;
  }

  // Match against context name
  const nameWords = ctx.name.toLowerCase().split(/\s+/);
  for (const word of nameWords) {
    if (word.length > 2 && lower.includes(word)) score += 2;
  }

  // Match against context text keywords (sample first 500 chars)
  const ctxSample = (ctx.context_text || "").toLowerCase().slice(0, 500);
  const postWords = lower.split(/\s+/).filter(w => w.length > 4);
  for (const word of postWords) {
    if (ctxSample.includes(word)) score += 1;
  }

  return score;
}

export default function AutoContextDetector({ postText, contexts, currentContextId, onSuggestContext }: Props) {
  const suggestion = useMemo(() => {
    if (!postText.trim() || postText.length < 20 || contexts.length === 0) return null;

    const scored = contexts
      .map(ctx => ({ ctx, score: scoreContext(ctx, postText) }))
      .filter(s => s.score > 2)
      .sort((a, b) => b.score - a.score);

    const best = scored[0];
    if (!best || best.ctx.id === currentContextId) return null;

    return best;
  }, [postText, contexts, currentContextId]);

  if (!suggestion) return null;

  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/5 border border-primary/20 animate-in fade-in slide-in-from-top-1 duration-300">
      <Lightbulb className="h-3.5 w-3.5 text-primary shrink-0" />
      <span className="text-xs text-muted-foreground">Suggested context:</span>
      <button
        onClick={() => onSuggestContext(suggestion.ctx)}
        className="inline-flex items-center gap-1"
      >
        <Badge variant="outline" className="text-xs cursor-pointer hover:bg-primary/10 transition-colors border-primary/30 text-primary">
          {suggestion.ctx.name}
        </Badge>
      </button>
      <span className="text-[10px] text-muted-foreground/60">
        ({suggestion.score} keyword matches)
      </span>
    </div>
  );
}
