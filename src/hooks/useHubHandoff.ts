import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface HandoffStatus {
  qualifies: boolean;
  signalCount: number;
  threshold: number;
  breakdown: {
    contacts: number;
    companies: number;
    deals: number;
    domain_memories: number;
  };
  loading: boolean;
  dismissed: boolean;
}

const DISMISS_KEY = "glass-hub-handoff-dismissed";

export function useHubHandoff() {
  const { user } = useAuth();
  const [status, setStatus] = useState<HandoffStatus>({
    qualifies: false,
    signalCount: 0,
    threshold: 5,
    breakdown: { contacts: 0, companies: 0, deals: 0, domain_memories: 0 },
    loading: true,
    dismissed: false,
  });

  const check = useCallback(async () => {
    if (!user) {
      setStatus((prev) => ({ ...prev, loading: false }));
      return;
    }

    // Don't re-check if dismissed in this session
    const dismissedAt = localStorage.getItem(DISMISS_KEY);
    if (dismissedAt) {
      const daysSince = (Date.now() - Number(dismissedAt)) / 86400000;
      if (daysSince < 7) {
        setStatus((prev) => ({ ...prev, loading: false, dismissed: true }));
        return;
      }
    }

    try {
      const { data, error } = await supabase.functions.invoke("hub-handoff-check");
      if (error) throw error;

      setStatus({
        qualifies: data.qualifies ?? false,
        signalCount: data.signal_count ?? 0,
        threshold: data.threshold ?? 5,
        breakdown: data.breakdown ?? { contacts: 0, companies: 0, deals: 0, domain_memories: 0 },
        loading: false,
        dismissed: false,
      });
    } catch (e) {
      console.error("Hub handoff check failed:", e);
      setStatus((prev) => ({ ...prev, loading: false }));
    }
  }, [user]);

  useEffect(() => {
    check();
  }, [check]);

  const dismiss = useCallback(() => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setStatus((prev) => ({ ...prev, dismissed: true }));
  }, []);

  return { ...status, dismiss, refresh: check };
}
