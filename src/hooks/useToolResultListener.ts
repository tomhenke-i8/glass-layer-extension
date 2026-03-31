import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface ToolResultMessage {
  type: "glass-tool-result";
  taskId?: string;
  toolId: string;
  status: string;
  output: {
    format: "markdown" | "json" | "html" | "pdf_url";
    content: string;
    title: string;
    createdAt?: string;
  };
}

const ALLOWED_ORIGINS = [
  "https://tools.glassai.dev",
  "https://siteelev8.com",
  "https://www.siteelev8.com",
];

function isToolResult(data: unknown): data is ToolResultMessage {
  if (!data || typeof data !== "object") return false;
  const d = data as Record<string, unknown>;
  return d.type === "glass-tool-result" && typeof d.toolId === "string" && typeof d.output === "object";
}

/**
 * Listens for postMessage results from embedded external tools
 * and persists them to the task_outputs table.
 */
export function useToolResultListener() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    const handler = async (event: MessageEvent) => {
      // Validate origin in production
      if (ALLOWED_ORIGINS.length > 0 && !ALLOWED_ORIGINS.includes(event.origin)) {
        // Allow localhost for dev
        if (!event.origin.includes("localhost") && !event.origin.includes("127.0.0.1")) {
          return;
        }
      }

      if (!isToolResult(event.data)) return;

      const { toolId, taskId, output } = event.data;

      const { error } = await supabase.from("task_outputs" as any).insert({
        user_id: user.id,
        tool_id: toolId,
        task_id: taskId || null,
        title: output.title || "Untitled Output",
        format: output.format || "markdown",
        content: output.content || "",
        metadata: { origin: event.origin, receivedAt: new Date().toISOString() },
      });

      if (error) {
        console.error("[ToolResultListener] Save failed:", error);
        toast.error("Failed to save tool output");
      } else {
        toast.success(`✓ ${output.title || toolId} saved`);
      }
    };

    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [user]);
}
