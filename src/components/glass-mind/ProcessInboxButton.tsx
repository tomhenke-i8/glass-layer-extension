import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Inbox, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { listRawFiles, readGlassMindFile, writeGlassMindFile, deleteRawFile } from "@/lib/glass-mind-bridge";
import { PlanPreview, type PlannedChange } from "./PlanPreview";
import { supabase } from "@/integrations/supabase/client";

interface ProcessInboxButtonProps {
  onComplete: () => void;
}

interface ProcessedResult {
  filename: string;
  processed_content: string;
  backlog_items: {
    title: string;
    tags: string[];
    status: string;
    priority: string;
    body: string;
  }[];
}

export function ProcessInboxButton({ onComplete }: ProcessInboxButtonProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [plannedChanges, setPlannedChanges] = useState<PlannedChange[]>([]);
  const [processedResults, setProcessedResults] = useState<ProcessedResult[]>([]);
  const [isApplying, setIsApplying] = useState(false);

  const handleScan = async () => {
    setIsScanning(true);
    try {
      const rawFiles = await listRawFiles();
      if (rawFiles.length === 0) {
        toast.info("Inbox is empty", { description: "No files in raw/ to process." });
        setIsScanning(false);
        return;
      }

      toast.info(`Found ${rawFiles.length} file(s) in inbox`, { description: "Processing with AI…" });

      const results: ProcessedResult[] = [];
      const changes: PlannedChange[] = [];

      for (const file of rawFiles) {
        const content = await readGlassMindFile(`raw/${file.name}`);
        if (!content) continue;

        try {
          const { data, error } = await supabase.functions.invoke("process-glass-inbox", {
            body: { filename: file.name, content },
          });

          if (error) {
            console.error(`Failed to process ${file.name}:`, error);
            toast.error(`Failed to process ${file.name}`);
            continue;
          }

          const wikiName = file.name.replace(/\.[^.]+$/, "") + ".md";
          results.push({
            filename: file.name,
            processed_content: data.processed_content,
            backlog_items: data.backlog_items || [],
          });

          changes.push({
            type: "write_wiki",
            path: `wiki/${wikiName}`,
            title: `Processed: ${file.name}`,
            preview: data.processed_content.slice(0, 200),
          });

          for (const item of data.backlog_items || []) {
            const slug = item.title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, "")
              .slice(0, 50);
            const today = new Date().toISOString().split("T")[0];
            changes.push({
              type: "create_backlog",
              path: `wiki/backlog/${today}-${slug}.md`,
              title: item.title,
              preview: item.body.slice(0, 150),
              tags: item.tags,
            });
          }

          changes.push({
            type: "delete_raw",
            path: `raw/${file.name}`,
            title: `Archive: ${file.name}`,
            preview: "Move processed file out of inbox",
          });
        } catch (e) {
          console.error(`Error processing ${file.name}:`, e);
          toast.error(`Error processing ${file.name}`);
        }
      }

      setProcessedResults(results);
      setPlannedChanges(changes);
    } catch (e) {
      console.error("Process inbox error:", e);
      toast.error("Failed to scan inbox");
    } finally {
      setIsScanning(false);
    }
  };

  const handleApprove = async () => {
    setIsApplying(true);
    try {
      for (const result of processedResults) {
        const wikiName = result.filename.replace(/\.[^.]+$/, "") + ".md";
        await writeGlassMindFile(`wiki/${wikiName}`, result.processed_content);

        for (const item of result.backlog_items) {
          const slug = item.title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "")
            .slice(0, 50);
          const today = new Date().toISOString().split("T")[0];
          const frontmatter = `---
title: "${item.title.replace(/"/g, '\\"')}"
date: ${today}
tags: [${item.tags.join(", ")}]
status: ${item.status}
source: raw/${result.filename}
priority: ${item.priority}
---

${item.body}`;
          await writeGlassMindFile(`wiki/backlog/${today}-${slug}.md`, frontmatter);
        }

        await deleteRawFile(result.filename);
      }

      toast.success("Inbox processed!", {
        description: `${processedResults.length} file(s) processed, changes applied.`,
      });
      setPlannedChanges([]);
      setProcessedResults([]);
      onComplete();
    } catch (e) {
      console.error("Apply error:", e);
      toast.error("Failed to apply changes");
    } finally {
      setIsApplying(false);
    }
  };

  const handleCancel = () => {
    setPlannedChanges([]);
    setProcessedResults([]);
  };

  return (
    <div className="space-y-4">
      {plannedChanges.length === 0 && (
        <Button onClick={handleScan} disabled={isScanning} className="gap-2">
          {isScanning ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Inbox className="h-4 w-4" />
          )}
          {isScanning ? "Processing…" : "Process Inbox"}
        </Button>
      )}
      <PlanPreview
        changes={plannedChanges}
        onApprove={handleApprove}
        onCancel={handleCancel}
        isApplying={isApplying}
      />
    </div>
  );
}
