import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

/**
 * Auto-fires a toast when a new daily report is detected (created < 5 min ago).
 * Renders nothing — pure side-effect component.
 */
export default function NotificationToast() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const shownIds = useRef<Set<string>>(new Set());

  useQuery({
    queryKey: ["notification-toast-check", user?.id],
    queryFn: async () => {
      if (!user) return null;

      const { data: reports } = await supabase
        .from("daily_reports")
        .select("id, report_date, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1);

      const latest = reports?.[0];
      if (!latest) return null;

      const age = Date.now() - new Date(latest.created_at).getTime();
      const isNew = age < 5 * 60 * 1000; // created within last 5 minutes

      if (isNew && !shownIds.current.has(latest.id)) {
        shownIds.current.add(latest.id);
        toast.info(`Daily Report for ${latest.report_date} is ready`, {
          duration: 8000,
          action: {
            label: "View Report",
            onClick: () => navigate("/reports"),
          },
        });
      }

      return latest;
    },
    enabled: !!user,
    refetchInterval: 5 * 60_000, // poll every 5 min (was 60s) — reduce when live
    staleTime: 2 * 60_000,
  });

  return null;
}
