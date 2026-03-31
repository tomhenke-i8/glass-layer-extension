/**
 * PersonaQuickSwitch — Clickable persona cards that instantly load associated strategy contexts.
 * Shows the user's saved strategy contexts grouped by persona concept.
 */
import { usePersona } from "@/hooks/usePersona";
import { cn } from "@/lib/utils";
import { User, Briefcase, Terminal } from "lucide-react";
import type { StrategyContext } from "./StrategyContextManager";

const PERSONA_ICONS = {
  personal: User,
  professional: Briefcase,
  openclaw: Terminal,
} as const;

interface Props {
  contexts: StrategyContext[];
  selectedContextId?: string | null;
  onSelectContext: (ctx: StrategyContext | null) => void;
}

export default function PersonaQuickSwitch({ contexts, selectedContextId, onSelectContext }: Props) {
  const { persona, config } = usePersona();
  const Icon = PERSONA_ICONS[persona] || User;

  if (contexts.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="text-xs font-medium text-muted-foreground">Quick Switch</span>
        <span className="text-[10px] text-muted-foreground/60">({config.label} mode)</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => onSelectContext(null)}
          className={cn(
            "px-3 py-2 rounded-lg text-xs font-medium transition-all border flex items-center gap-1.5",
            !selectedContextId
              ? "bg-primary/15 border-primary/40 text-primary ring-1 ring-primary/20"
              : "bg-secondary/40 border-border/50 text-muted-foreground hover:text-foreground hover:bg-secondary/60"
          )}
        >
          <span className="text-sm">🎯</span>
          Default Strategy
        </button>
        {contexts.map(ctx => (
          <button
            key={ctx.id}
            onClick={() => onSelectContext(ctx)}
            className={cn(
              "px-3 py-2 rounded-lg text-xs font-medium transition-all border flex items-center gap-1.5 max-w-[200px]",
              selectedContextId === ctx.id
                ? "bg-primary/15 border-primary/40 text-primary ring-1 ring-primary/20"
                : "bg-secondary/40 border-border/50 text-muted-foreground hover:text-foreground hover:bg-secondary/60"
            )}
          >
            <span className="text-sm">{ctx.is_default ? "★" : "📁"}</span>
            <span className="truncate">{ctx.name}</span>
            {ctx.tags?.length > 0 && (
              <span className="text-[9px] opacity-50 shrink-0">{ctx.tags[0]}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
