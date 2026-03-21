/**
 * MultiPlatformSelect — Allow selecting multiple platforms for cross-posting.
 */
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const PLATFORMS = [
  { id: "x", label: "X (Twitter)", icon: "𝕏" },
  { id: "linkedin", label: "LinkedIn", icon: "in" },
  { id: "youtube", label: "YouTube", icon: "▶" },
  { id: "facebook", label: "Facebook", icon: "f" },
  { id: "reddit", label: "Reddit", icon: "r/" },
  { id: "threads", label: "Threads", icon: "@" },
  { id: "bluesky", label: "Bluesky", icon: "🦋" },
];

interface Props {
  selected: string[];
  onChange: (platforms: string[]) => void;
  singleMode?: boolean;
}

export default function MultiPlatformSelect({ selected, onChange, singleMode }: Props) {
  const toggle = (id: string) => {
    if (singleMode) {
      onChange([id]);
      return;
    }
    if (selected.includes(id)) {
      // Don't allow deselecting all
      if (selected.length > 1) {
        onChange(selected.filter(p => p !== id));
      }
    } else {
      onChange([...selected, id]);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {singleMode ? "Platform" : "Platforms"}
        </span>
        {!singleMode && selected.length > 1 && (
          <Badge variant="secondary" className="text-[10px]">
            {selected.length} selected — will generate for each
          </Badge>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {PLATFORMS.map(p => (
          <button
            key={p.id}
            onClick={() => toggle(p.id)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium transition-all border",
              selected.includes(p.id)
                ? "bg-primary/15 border-primary/40 text-primary"
                : "bg-secondary/40 border-border/50 text-muted-foreground hover:text-foreground hover:bg-secondary/60"
            )}
          >
            <span className="mr-1">{p.icon}</span>
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}
