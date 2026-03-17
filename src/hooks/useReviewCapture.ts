import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import html2canvas from "html2canvas";

export interface CapturedItem {
  id?: string;
  note: string;
  screenshotUrl?: string;
  screenshotBlob?: Blob;
  pageUrl: string;
  pageTitle: string;
  sortOrder: number;
  createdAt: string;
}

export interface ReviewSession {
  id?: string;
  title: string;
  description?: string;
  targetUrl?: string;
  status: "open" | "closed";
  tags: string[];
  items: CapturedItem[];
}

export function useReviewCapture() {
  const { user } = useAuth();
  const [session, setSession] = useState<ReviewSession | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const startSession = useCallback((title?: string) => {
    setSession({
      title: title || `Review ${new Date().toLocaleDateString()}`,
      status: "open",
      tags: [],
      items: [],
      targetUrl: window.location.href,
    });
  }, []);

  const captureScreenshot = useCallback(async (): Promise<Blob | null> => {
    setIsCapturing(true);
    try {
      // Hide the capture panel temporarily
      const panel = document.getElementById("qa-capture-panel");
      if (panel) panel.style.visibility = "hidden";

      const canvas = await html2canvas(document.body, {
        useCORS: true,
        allowTaint: true,
        scale: 1,
        logging: false,
        windowWidth: document.documentElement.scrollWidth,
        windowHeight: window.innerHeight,
        y: window.scrollY,
        height: window.innerHeight,
      });

      if (panel) panel.style.visibility = "visible";

      return new Promise((resolve) => {
        canvas.toBlob((blob) => resolve(blob), "image/png", 0.85);
      });
    } catch (e) {
      console.warn("[QA Capture] Screenshot failed:", e);
      const panel = document.getElementById("qa-capture-panel");
      if (panel) panel.style.visibility = "visible";
      return null;
    } finally {
      setIsCapturing(false);
    }
  }, []);

  const addItem = useCallback(
    async (note: string, includeScreenshot: boolean) => {
      if (!session) return;

      let screenshotBlob: Blob | null = null;
      if (includeScreenshot) {
        screenshotBlob = await captureScreenshot();
      }

      const newItem: CapturedItem = {
        note,
        screenshotBlob: screenshotBlob || undefined,
        pageUrl: window.location.href,
        pageTitle: document.title,
        sortOrder: session.items.length,
        createdAt: new Date().toISOString(),
      };

      setSession((prev) =>
        prev ? { ...prev, items: [...prev.items, newItem] } : prev
      );
      toast.success("Note captured");
    },
    [session, captureScreenshot]
  );

  const removeItem = useCallback((index: number) => {
    setSession((prev) => {
      if (!prev) return prev;
      const items = [...prev.items];
      items.splice(index, 1);
      return { ...prev, items: items.map((it, i) => ({ ...it, sortOrder: i })) };
    });
  }, []);

  const saveSession = useCallback(async () => {
    if (!user || !session || session.items.length === 0) return null;
    setIsSaving(true);

    try {
      // Create session record
      const { data: sessionData, error: sessionError } = await supabase
        .from("review_sessions")
        .insert({
          user_id: user.id,
          title: session.title,
          description: session.description,
          target_url: session.targetUrl,
          status: session.status,
          tags: session.tags,
        })
        .select("id")
        .single();

      if (sessionError || !sessionData) throw sessionError;

      // Upload screenshots and create items
      for (const item of session.items) {
        let screenshotUrl: string | null = null;

        if (item.screenshotBlob) {
          const filename = `${user.id}/${sessionData.id}/${Date.now()}-${item.sortOrder}.png`;
          const { error: uploadError } = await supabase.storage
            .from("review-screenshots")
            .upload(filename, item.screenshotBlob, {
              contentType: "image/png",
            });

          if (!uploadError) {
            const { data: urlData } = supabase.storage
              .from("review-screenshots")
              .getPublicUrl(filename);
            // Since bucket is private, we'll use signed URLs later
            screenshotUrl = filename; // store the path
          }
        }

        await supabase.from("review_items").insert({
          session_id: sessionData.id,
          user_id: user.id,
          note: item.note,
          screenshot_url: screenshotUrl,
          page_url: item.pageUrl,
          page_title: item.pageTitle,
          sort_order: item.sortOrder,
        });
      }

      toast.success("Review saved!");
      setSession(null);
      return sessionData.id;
    } catch (e: any) {
      toast.error("Failed to save review: " + (e?.message || "Unknown error"));
      return null;
    } finally {
      setIsSaving(false);
    }
  }, [user, session]);

  const discardSession = useCallback(() => {
    setSession(null);
  }, []);

  return {
    session,
    setSession,
    isCapturing,
    isSaving,
    startSession,
    addItem,
    removeItem,
    saveSession,
    discardSession,
    captureScreenshot,
  };
}
