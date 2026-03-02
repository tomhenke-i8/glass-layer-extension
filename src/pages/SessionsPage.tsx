import { useQuery } from "@tanstack/react-query";
import { fetchSessions } from "@/lib/api";
import RecentSessions from "@/components/RecentSessions";

export default function SessionsPage() {
  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["sessions"],
    queryFn: () => fetchSessions(50),
  });

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Session History</h2>
        <p className="text-muted-foreground">All your guided coaching sessions</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      ) : (
        <RecentSessions sessions={sessions} />
      )}
    </div>
  );
}
