import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SharedPageView() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const { data: page, isLoading, error } = useQuery({
    queryKey: ["shared-page", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shared_pages")
        .select("*")
        .eq("slug", slug!)
        .eq("is_public", true)
        .single();
      if (error) throw error;

      // Increment view count
      supabase
        .from("shared_pages")
        .update({ view_count: (data.view_count || 0) + 1 })
        .eq("id", data.id)
        .then(() => {});

      return data;
    },
    enabled: !!slug,
  });

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !page) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-background gap-4">
        <h1 className="text-2xl font-bold text-foreground">Page Not Found</h1>
        <p className="text-muted-foreground">This shared page doesn't exist or has been removed.</p>
        <a href="/" className="text-primary hover:underline">← Back to Glass AI</a>
      </div>
    );
  }

  const content = page.content as any;
  const html = content?.html;

  if (!html) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-background gap-4">
        <h1 className="text-2xl font-bold text-foreground">Content Not Available</h1>
        <p className="text-muted-foreground">This page hasn't been generated yet.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative">
      <iframe
        srcDoc={html}
        title={page.title}
        className="w-full h-screen border-0"
        sandbox="allow-scripts allow-same-origin"
      />

      {/* Viral CTA banner */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-md border-t border-border/50 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-primary" />
            </div>
            <p className="text-sm text-muted-foreground truncate">
              Made with <span className="font-semibold text-foreground">Glass AI</span> — create yours in 60 seconds
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => navigate("/auth")}
            className="shrink-0 gap-1.5"
          >
            Create Yours Free
          </Button>
        </div>
      </div>
    </div>
  );
}
