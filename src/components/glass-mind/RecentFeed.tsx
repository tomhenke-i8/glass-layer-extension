import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FileText } from "lucide-react";
import type { WikiFile } from "@/lib/glass-mind-bridge";

interface RecentFeedProps {
  files: WikiFile[];
  onFileClick: (file: WikiFile) => void;
}

export function RecentFeed({ files, onFileClick }: RecentFeedProps) {
  const recent = files.slice(0, 20);

  if (recent.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground text-sm">
        No processed files yet. Drop files into <code className="text-xs bg-muted px-1 rounded">raw/</code> and hit Process Inbox.
      </div>
    );
  }

  return (
    <ScrollArea className="h-[300px]">
      <div className="space-y-1">
        {recent.map((file) => (
          <Card
            key={file.relative_path}
            className="cursor-pointer hover:bg-accent/10 transition-colors"
            onClick={() => onFileClick(file)}
          >
            <CardContent className="p-3 flex items-center gap-3">
              <FileText className="h-4 w-4 text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate text-foreground">
                  {file.title || file.name}
                </p>
                <p className="text-xs text-muted-foreground">{file.relative_path}</p>
              </div>
              {file.modified > 0 && (
                <span className="text-xs text-muted-foreground shrink-0">
                  {new Date(file.modified * 1000).toLocaleDateString()}
                </span>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </ScrollArea>
  );
}
