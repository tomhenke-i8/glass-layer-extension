import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface CalendarStatus {
  connected: boolean;
  email: string | null;
  label: string | null;
  loading: boolean;
}

export function useGoogleCalendar() {
  const { user, session } = useAuth();
  const [status, setStatus] = useState<CalendarStatus>({
    connected: false,
    email: null,
    label: null,
    loading: true,
  });

  const checkStatus = useCallback(async () => {
    if (!session?.access_token) {
      setStatus((s) => ({ ...s, loading: false }));
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke("google-calendar-sync", {
        body: { action: "status" },
      });
      if (error) throw error;
      setStatus({
        connected: data.connected,
        email: data.email,
        label: data.label,
        loading: false,
      });
    } catch {
      setStatus((s) => ({ ...s, loading: false }));
    }
  }, [session?.access_token]);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  const startConnect = async () => {
    if (!session?.access_token) return;

    try {
      const redirectUri = `${window.location.origin}/settings?calendar_callback=true`;
      const { data, error } = await supabase.functions.invoke("google-calendar-sync", {
        body: { action: "authorize", redirect_uri: redirectUri },
      });
      if (error) throw error;
      if (data.auth_url) {
        window.location.href = data.auth_url;
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to start calendar connection");
    }
  };

  const handleCallback = async (code: string) => {
    if (!session?.access_token) return;

    try {
      const redirectUri = `${window.location.origin}/settings?calendar_callback=true`;
      const { data, error } = await supabase.functions.invoke("google-calendar-sync", {
        body: { action: "callback", code, redirect_uri: redirectUri },
      });
      if (error) throw error;
      toast.success(`Google Calendar connected: ${data.email}`);
      await checkStatus();
      return data;
    } catch (e: any) {
      toast.error(e.message || "Failed to connect calendar");
    }
  };

  const disconnect = async () => {
    if (!session?.access_token) return;

    try {
      const { error } = await supabase.functions.invoke("google-calendar-sync", {
        body: { action: "disconnect" },
      });
      if (error) throw error;
      toast.success("Google Calendar disconnected");
      setStatus({ connected: false, email: null, label: null, loading: false });
    } catch (e: any) {
      toast.error(e.message || "Failed to disconnect");
    }
  };

  const listEvents = async (timeMin: string, timeMax: string) => {
    if (!session?.access_token) return [];

    try {
      const { data, error } = await supabase.functions.invoke("google-calendar-sync", {
        body: { action: "list-events", time_min: timeMin, time_max: timeMax },
      });
      if (error) throw error;
      return data.events || [];
    } catch {
      return [];
    }
  };

  return { status, startConnect, handleCallback, disconnect, listEvents, checkStatus };
}
