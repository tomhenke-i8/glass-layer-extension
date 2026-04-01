import { toast } from "sonner";

/** Lazy-load the Supabase client to avoid crashing when env vars are missing at import time */
async function getSupabase() {
  const { supabase } = await import("@/integrations/supabase/client");
  return supabase;
}

/** Known error patterns with coaching suggestions */
const COACHING_MAP: Record<string, { message: string; suggestion?: string }> = {
  file_upload: {
    message: "That file couldn't be read.",
    suggestion: "Try pasting the content instead, or use a .txt or .docx format.",
  },
  edge_function_500: {
    message: "Something went wrong on our end.",
    suggestion: "Try again in a moment. If it keeps happening, we've already been notified.",
  },
  edge_function_400: {
    message: "That request didn't go through.",
    suggestion: "Double-check your input and try again.",
  },
  network_error: {
    message: "We couldn't reach the server.",
    suggestion: "Check your internet connection and try again.",
  },
  unhandled: {
    message: "Something unexpected happened.",
  },
};

interface ErrorReport {
  error_type: string;
  error_message?: string;
  error_stack?: string;
  page_route?: string;
  component?: string;
  http_status?: number;
  request_url?: string;
  metadata?: Record<string, unknown>;
}

/** Debounce duplicate errors within 5 seconds */
const recentErrors = new Map<string, number>();
const DEDUP_WINDOW = 5000;

function isDuplicate(key: string): boolean {
  const last = recentErrors.get(key);
  const now = Date.now();
  if (last && now - last < DEDUP_WINDOW) return true;
  recentErrors.set(key, now);
  // Clean old entries
  if (recentErrors.size > 50) {
    for (const [k, v] of recentErrors) {
      if (now - v > DEDUP_WINDOW) recentErrors.delete(k);
    }
  }
  return false;
}

/** Report an error to the backend (silent for 500s, coaching for user-facing) */
export async function reportError(report: ErrorReport, options?: { silent?: boolean }) {
  const dedupKey = `${report.error_type}:${report.error_message?.slice(0, 80)}`;
  if (isDuplicate(dedupKey)) return;

  const coaching = COACHING_MAP[report.error_type] || COACHING_MAP.unhandled;
  const isSilent = options?.silent ?? (report.error_type === "edge_function_500" || report.error_type === "network_error");

  // Show coaching toast for non-silent errors
  if (!isSilent && coaching) {
    const msg = coaching.suggestion
      ? `${coaching.message} ${coaching.suggestion}`
      : coaching.message;
    toast.error(msg, { duration: 6000 });
  }

  // Always log to backend
  try {
    const sb = await getSupabase();
    const { data: { user } } = await sb.auth.getUser();
    await (sb as any).from("error_reports").insert({
      user_id: user?.id || null,
      error_type: report.error_type,
      error_message: report.error_message?.slice(0, 2000),
      error_stack: report.error_stack?.slice(0, 5000),
      page_route: report.page_route || window.location.pathname,
      component: report.component,
      http_status: report.http_status,
      request_url: report.request_url?.slice(0, 500),
      user_agent: navigator.userAgent,
      metadata: report.metadata || {},
      coaching_shown: !isSilent,
    });
  } catch {
    // Silent fail — telemetry should never break the app
  }
}

/** Install global error handlers */
export function installErrorTelemetry() {
  // Catch unhandled JS errors
  window.addEventListener("error", (event) => {
    reportError({
      error_type: "unhandled",
      error_message: event.message,
      error_stack: event.error?.stack,
      page_route: window.location.pathname,
      metadata: { filename: event.filename, lineno: event.lineno, colno: event.colno },
    }, { silent: true });
  });

  // Catch unhandled promise rejections
  window.addEventListener("unhandledrejection", (event) => {
    const msg = event.reason?.message || String(event.reason);
    reportError({
      error_type: "unhandled",
      error_message: msg,
      error_stack: event.reason?.stack,
      page_route: window.location.pathname,
    }, { silent: true });
  });
}

/** Wrapper for supabase.functions.invoke that auto-reports errors */
export async function invokeWithTelemetry(
  fnName: string,
  options: { body: Record<string, unknown> },
) {
  const sb = await getSupabase();
  const { data, error } = await sb.functions.invoke(fnName, options);

  if (error) {
    const status = (error as any)?.status || 500;
    const errorType = status >= 500 ? "edge_function_500" : "edge_function_400";
    reportError({
      error_type: errorType,
      error_message: error.message,
      http_status: status,
      request_url: fnName,
      page_route: window.location.pathname,
    }, { silent: status >= 500 });
  }

  if (data?.error) {
    reportError({
      error_type: "edge_function_500",
      error_message: data.error,
      request_url: fnName,
      page_route: window.location.pathname,
    }, { silent: true });
  }

  return { data, error };
}
