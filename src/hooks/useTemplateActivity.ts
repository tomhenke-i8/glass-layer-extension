import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type ActivityType = "run" | "fork" | "export";

interface ActivityCounts {
  [templateId: string]: { run: number; fork: number; export: number; total: number };
}

// Thresholds for showing badges
const TRENDING_WINDOW_DAYS = 7;
const COMMUNITY_PICK_PERCENTILE = 0.75; // top 25%
const RAW_NUMBER_THRESHOLD = 50; // only show raw counts above this

export function useTemplateActivity() {
  const { user } = useAuth();
  const [counts, setCounts] = useState<ActivityCounts>({});

  // Fetch aggregate counts on mount
  useEffect(() => {
    fetchCounts();
  }, []);

  const fetchCounts = useCallback(async () => {
    // Use a raw query approach: fetch all activities and aggregate client-side
    // This is fine at small scale; at large scale we'd use a DB view
    const { data } = await supabase
      .from("template_activity")
      .select("template_id, activity_type");

    if (!data) return;

    const agg: ActivityCounts = {};
    for (const row of data) {
      const tid = row.template_id;
      if (!agg[tid]) agg[tid] = { run: 0, fork: 0, export: 0, total: 0 };
      const type = row.activity_type as ActivityType;
      if (type in agg[tid]) agg[tid][type]++;
      agg[tid].total++;
    }
    setCounts(agg);
  }, []);

  const trackActivity = useCallback(async (templateId: string, activityType: ActivityType) => {
    if (!user) return;
    await supabase.from("template_activity").insert({
      user_id: user.id,
      template_id: templateId,
      activity_type: activityType,
    });
    // Optimistic update
    setCounts(prev => {
      const existing = prev[templateId] || { run: 0, fork: 0, export: 0, total: 0 };
      return {
        ...prev,
        [templateId]: {
          ...existing,
          [activityType]: existing[activityType] + 1,
          total: existing.total + 1,
        },
      };
    });
  }, [user]);

  // Compute smart badges based on relative activity
  const getSmartBadge = useCallback((templateId: string): { label: string; type: "trending" | "community" | "count" } | null => {
    const allTotals = Object.values(counts).map(c => c.total);
    if (allTotals.length === 0) return null;

    const thisTotal = counts[templateId]?.total || 0;
    if (thisTotal === 0) return null;

    // Show raw number if above threshold
    if (thisTotal >= RAW_NUMBER_THRESHOLD) {
      return { label: `${thisTotal}+ uses`, type: "count" };
    }

    // Top 10% = trending
    const sorted = [...allTotals].sort((a, b) => b - a);
    const top10Cutoff = sorted[Math.max(0, Math.floor(sorted.length * 0.1) - 1)] || 1;
    if (thisTotal >= top10Cutoff && thisTotal > 1) {
      return { label: "Trending", type: "trending" };
    }

    // Top 25% = community pick
    const top25Cutoff = sorted[Math.max(0, Math.floor(sorted.length * 0.25) - 1)] || 1;
    if (thisTotal >= top25Cutoff && thisTotal > 1) {
      return { label: "Community Pick", type: "community" };
    }

    return null;
  }, [counts]);

  return { trackActivity, getSmartBadge, counts };
}
