import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Check, X, FileText, FolderPlus } from "lucide-react";

export interface PlannedChange {
  type: "write_wiki" | "create_backlog" | "delete_raw";
  path: string;
  title: string;
  preview: string;
  tags?: string[];
}

interface PlanPreviewProps {
  changes: PlannedChange[];
  onApprove: () => void;
  onCancel: () => void;
  isApplying: boolean;
}

export function PlanPreview({ changes, onApprove, onCancel, isApplying }: PlanPreviewProps) {
  if (changes.length === 0) return null;

  const icons: Record<string, typeof FileText> = {
    write_wiki: FileText,
    create_backlog: FolderPlus,
    delete_raw: X,
  };

  const labels: Record<string, string> = {
    write_wiki: "Write to wiki",
    create_backlog: "Create backlog item",
    delete_raw: "Remove from inbox",
  };

  return (
    <Card className="border-primary/30 bg-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <FileText className="h-4 w-4 text-primary" />
          Plan Preview — {changes.length} change{changes.length !== 1 ? "s" : ""}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <ScrollArea className="max-h-[300px]">
          <div className="space-y-2">
            {changes.map((change, i) => {
              const Icon = icons[change.type] || FileText;
              return (
                <div key={i} className="flex items-start gap-2 p-2 rounded bg-muted/50">
                  <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">{labels[change.type]}</span>
                      <span className="text-xs text-muted-foreground">→</span>
                      <span className="text-xs font-mono text-foreground truncate">{change.path}</span>
                    </div>
                    <p className="text-sm font-medium text-foreground mt-0.5">{change.title}</p>
                    {change.tags && change.tags.length > 0 && (
                      <div className="flex gap-1 mt-1">
                        {change.tags.map((t) => (
                          <Badge key={t} variant="outline" className="text-[10px] px-1 py-0">{t}</Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
        <div className="flex gap-2 justify-end">
          <Button variant="outline" size="sm" onClick={onCancel} disabled={isApplying}>
            <X className="h-3.5 w-3.5 mr-1" /> Cancel
          </Button>
          <Button size="sm" onClick={onApprove} disabled={isApplying}>
            <Check className="h-3.5 w-3.5 mr-1" />
            {isApplying ? "Applying…" : "Apply Changes"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
