import { Badge } from "@/components/ui/badge";
import type { BacklogItem } from "@/lib/glass-mind-bridge";

interface TagFilterProps {
  items: BacklogItem[];
  activeTag: string | null;
  onTagClick: (tag: string | null) => void;
}

export function TagFilter({ items, activeTag, onTagClick }: TagFilterProps) {
  const tagCounts: Record<string, number> = {};
  items.forEach((item) => {
    item.tags.forEach((tag) => {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });
  });

  const sortedTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);

  if (sortedTags.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge
        variant={activeTag === null ? "default" : "outline"}
        className="cursor-pointer text-xs"
        onClick={() => onTagClick(null)}
      >
        All ({items.length})
      </Badge>
      {sortedTags.map(([tag, count]) => (
        <Badge
          key={tag}
          variant={activeTag === tag ? "default" : "outline"}
          className="cursor-pointer text-xs"
          onClick={() => onTagClick(activeTag === tag ? null : tag)}
        >
          {tag} ({count})
        </Badge>
      ))}
    </div>
  );
}
