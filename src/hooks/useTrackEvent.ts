import { useCallback, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function useTrackPageView() {
  const location = useLocation();
  const { user } = useAuth();
  const lastPath = useRef("");

  useEffect(() => {
    if (location.pathname === lastPath.current) return;
    lastPath.current = location.pathname;

    const payload: Record<string, unknown> = {
      event_type: "page_view",
      page_path: location.pathname,
      referrer: document.referrer || null,
      user_agent: navigator.userAgent,
      event_data: {},
      created_at: new Date().toISOString(),
    };

    if (user) {
      payload.user_id = user.id;
    } else {
      // For anon tracking, use a session fingerprint
      let anonId = sessionStorage.getItem("glass_anon_id");
      if (!anonId) {
        anonId = crypto.randomUUID();
        sessionStorage.setItem("glass_anon_id", anonId);
      }
      payload.user_id = anonId;
    }

    supabase.from("user_metrics").insert(payload as any).then(() => {});
  }, [location.pathname, user]);
}

export function useTrackEvent() {
  const { user } = useAuth();

  return useCallback(
    (eventType: string, eventData: Record<string, unknown> = {}) => {
      const userId = user?.id || sessionStorage.getItem("glass_anon_id") || crypto.randomUUID();
      supabase
        .from("user_metrics")
        .insert({
          user_id: userId,
          event_type: eventType,
          page_path: window.location.pathname,
          event_data: eventData,
        } as any)
        .then(() => {});
    },
    [user]
  );
}
