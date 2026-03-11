import { useQuery } from "@tanstack/react-query";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useSearchParams } from "react-router-dom";
import { fetchSessions } from "@/lib/api";
import RecentSessions from "@/components/RecentSessions";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SessionsSkeleton } from "@/components/PageSkeletons";

export default function SessionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  usePageTitle("Sessions");
  const domainFilter = searchParams.get("domain") || undefined;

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
            "All your guided coaching sessions"
          )}
        </p>
      </div>

      {isLoading ? (
        <SessionsSkeleton />
      ) : (
        <RecentSessions sessions={sessions} />
      )}
    </div>
  );
}
