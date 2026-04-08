import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CheckCircle2, Circle, Clock, Lightbulb } from "lucide-react";
import type { BacklogItem } from "@/lib/glass-mind-bridge";

interface BacklogBoardProps {
  items: BacklogItem[];
  activeTag: string | null;
  onItemClick: (item: BacklogItem) => void;
}

const columns = [
  { key: "todo", label: "To Do", icon: Circle, color: "text-blue-400" },
  { key: "in-progress", label: "In Progress", icon: Clock, color: "text-amber-400" },
  { key: "someday", label: "Someday / Maybe", icon: Lightbulb, color: "text-muted-foreground" },
  { key: "done", label: "Done", icon: CheckCircle2, color: "text-emerald-400" },
];

const priorityColors: Record<string, string> = {
  high: "border-l-red-500",
  medium: "border-l-amber-500",
  low: "border-l-blue-500",
};

export function BacklogBoard({ items, activeTag, onItemClick }: BacklogBoardProps) {
  const filtered = activeTag
    ? items.filter((i) => i.tags.includes(activeTag))
    : items;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {columns.map((col) => {
        const colItems = filtered.filter((i) => i.status === col.key);
        const Icon = col.icon;
        return (
          <div key={col.key} className="space-y-2">
            <div className="flex items-center gap-2 px-1">
              <Icon className={`h-4 w-4 ${col.color}`} />
              <span className="text-sm font-medium text-foreground">{col.label}</span>
              <Badge variant="secondary" className="ml-auto text-xs">
                {colItems.length}
              </Badge>
            </div>
            <ScrollArea className="h-[calc(100vh-320px)]">
              <div className="space-y-2 pr-2">
                {colItems.length === 0 && (
                  <p className="text-xs text-muted-foreground px-2 py-4 text-center">
                    No items
                  </p>
                )}
                {colItems.map((item) => (
                  <Card
                    key={item.filename}
                    className={`cursor-pointer border-l-4 ${priorityColors[item.priority] || "border-l-border"} hover:bg-accent/10 transition-colors`}
                    onClick={() => onItemClick(item)}
                  >
                    <CardContent className="p-3 space-y-2">
                      <p className="text-sm font-medium leading-tight text-foreground">
                        {item.title}
                      </p>
                      {item.date && (
                        <p className="text-xs text-muted-foreground">{item.date}</p>
                      )}
                      <div className="flex flex-wrap gap-1">
                        {item.tags.slice(0, 3).map((tag) => (
                          <Badge key={tag} variant="outline" className="text-[10px] px-1.5 py-0">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          </div>
        );
      })}
    </div>
  );
}
