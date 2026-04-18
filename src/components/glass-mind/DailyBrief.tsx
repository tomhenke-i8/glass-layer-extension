import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sunrise, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import ReactMarkdown from "react-markdown";

interface DailyBriefProps {
  getContext: () => Promise<string>;
}

export function DailyBrief({ getContext }: DailyBriefProps) {
  const [brief, setBrief] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const generate = async () => {
    setIsLoading(true);
    try {
      const context = await getContext();
      const today = new Date().toISOString().split("T")[0];

      const { data, error } = await supabase.functions.invoke("daily-brief", {
        body: { context, date: today },
      });

      if (error) throw error;
      setBrief(data.brief);
    } catch (e) {
      console.error("Daily brief error:", e);
      toast.error("Failed to generate daily brief");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2 flex-row items-center justify-between">
        <CardTitle className="text-base flex items-center gap-2">
          <Sunrise className="h-4 w-4 text-primary" />
          Daily Brief
        </CardTitle>
        <Button
          variant={brief ? "ghost" : "default"}
          size="sm"
          onClick={generate}
          disabled={isLoading}
          className="gap-2"
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : brief ? (
            <RefreshCw className="h-3.5 w-3.5" />
          ) : (
            <Sunrise className="h-3.5 w-3.5" />
          )}
          {isLoading ? "Generating…" : brief ? "Refresh" : "Generate Brief"}
        </Button>
      </CardHeader>
      <CardContent>
        {brief ? (
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <ReactMarkdown>{brief}</ReactMarkdown>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-8">
            Click "Generate Brief" to get your morning briefing based on your notes and backlog.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
