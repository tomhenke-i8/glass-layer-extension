import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { FileText, Trash2, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { format } from "date-fns";
import { useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

interface TaskOutput {
  id: string;
  tool_id: string;
  task_id: string | null;
  title: string;
  format: string;
  content: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export default function ToolOutputsPanel() {
  const { user } = useAuth();
  const [viewingOutput, setViewingOutput] = useState<TaskOutput | null>(null);

  const { data: outputs = [], isLoading, refetch } = useQuery({
    queryKey: ["task-outputs", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await (supabase as any)
        .from("task_outputs")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data || []) as TaskOutput[];
    },
    enabled: !!user,
  });

  const handleDelete = async (id: string) => {
    const { error } = await (supabase as any)
      .from("task_outputs")
      .delete()
      .eq("id", id);
    if (error) {
      toast.error("Failed to delete");
    } else {
      toast.success("Output deleted");
      refetch();
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (outputs.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <FileText className="h-10 w-10 mx-auto mb-3 opacity-40" />
        <p className="font-medium">No tool outputs yet</p>
        <p className="text-sm mt-1">Results from external tools will appear here automatically.</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-3">
        {outputs.map((output) => (
          <Card key={output.id} className="group">
            <CardHeader className="py-3 px-4 flex flex-row items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="h-4 w-4 text-primary shrink-0" />
                <CardTitle className="text-sm font-medium truncate">{output.title}</CardTitle>
                <Badge variant="outline" className="text-xs shrink-0">{output.tool_id}</Badge>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span className="text-xs text-muted-foreground">
                  {format(new Date(output.created_at), "MMM d, h:mm a")}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setViewingOutput(output)}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 opacity-0 group-hover:opacity-100 text-destructive"
                  onClick={() => handleDelete(output.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="px-4 pb-3 pt-0">
              <p className="text-xs text-muted-foreground line-clamp-2">
                {output.content.slice(0, 200)}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!viewingOutput} onOpenChange={() => setViewingOutput(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>{viewingOutput?.title}</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            {viewingOutput?.format === "markdown" ? (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown>{viewingOutput.content}</ReactMarkdown>
              </div>
            ) : viewingOutput?.format === "html" ? (
              <div dangerouslySetInnerHTML={{ __html: viewingOutput.content }} />
            ) : viewingOutput?.format === "pdf_url" ? (
              <a href={viewingOutput.content} target="_blank" rel="noopener noreferrer"
                className="text-primary underline">
                Download PDF
              </a>
            ) : (
              <pre className="text-xs whitespace-pre-wrap bg-muted p-3 rounded">
                {viewingOutput?.content}
              </pre>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  );
}
