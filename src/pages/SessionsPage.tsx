import { useQuery } from "@tanstack/react-query";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useSearchParams } from "react-router-dom";
import { fetchSessions } from "@/lib/api";
import RecentSessions from "@/components/RecentSessions";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SessionsSkeleton } from "@/components/PageSkeletons";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ToolOutputsPanel from "@/components/ToolOutputsPanel";

export default function SessionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  usePageTitle("Sessions");
  const domainFilter = searchParams.get("domain") || undefined;
  const tab = searchParams.get("tab") || "sessions";

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["sessions", domainFilter],
    queryFn: () => fetchSessions(50, domainFilter),
  });

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Session History</h2>
        <p className="text-muted-foreground">
          {domainFilter ? (
            <span className="inline-flex items-center gap-2">
              Filtered by domain:
              <Badge variant="secondary" className="gap-1">
                {domainFilter}
                <button onClick={() => setSearchParams({})} className="ml-1 hover:text-destructive">
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            </span>
          ) : (
            "Sessions and tool outputs"
          )}
        </p>
      </div>

      <Tabs defaultValue={tab} onValueChange={(v) => {
        const params = new URLSearchParams(searchParams);
        params.set("tab", v);
        setSearchParams(params);
      }}>
        <TabsList>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          <TabsTrigger value="results">Tool Results</TabsTrigger>
        </TabsList>

        <TabsContent value="sessions" className="mt-4">
          {isLoading ? <SessionsSkeleton /> : <RecentSessions sessions={sessions} />}
        </TabsContent>

        <TabsContent value="results" className="mt-4">
          <ToolOutputsPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
