import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Sparkles, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReportGate from "@/components/storefront/ReportGate";
import ReportFeedbackWidget from "@/components/storefront/ReportFeedbackWidget";

export default function SharedPageView() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [bannerDismissed, setBannerDismissed] = useState(false);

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

      // Increment view count via RPC (bypasses RLS for anonymous viewers)
      supabase.rpc("increment_page_view", { p_slug: slug! }).then(() => {});

      return data;
    },
    enabled: !!slug,
  });

  // Check if this page has a product listing (gated content)
  const { data: listing } = useQuery({
    queryKey: ["product-listing-for-page", page?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("product_listings")
        .select("*")
        .eq("source_shared_page_id", page!.id)
        .eq("is_active", true)
        .single();
      return data;
    },
    enabled: !!page?.id,
  });

  // Set OG meta tags dynamically for client-side rendering
  useEffect(() => {
    if (!page) return;
    const setMeta = (property: string, content: string) => {
      let el = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute("property", property);
        document.head.appendChild(el);
      }
      el.content = content;
    };

    document.title = `${page.title} — Glass AI`;
    setMeta("og:title", page.title);
    setMeta("og:description", "Created with Glass AI — build yours in 60 seconds");
    setMeta("og:url", `https://innov8.healthcare/s/${slug}`);
    setMeta("og:type", "website");

    return () => {
      document.title = "Glass AI";
    };
  }, [page, slug]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground animate-pulse">Loading page…</p>
        </div>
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

  const handleCtaClick = () => {
    try {
      supabase.from("widget_analytics").insert({
        event_type: "viral_cta_click",
        page_url: `/s/${slug}`,
        metadata: { source_page_id: page.id, source_title: page.title },
      } as any).then(() => {});
    } catch {}
    navigate("/auth?ref=shared-page");
  };

  const handleRemix = () => {
    try {
      supabase.from("widget_analytics").insert({
        event_type: "remix_click",
        page_url: `/s/${slug}`,
        metadata: { source_page_id: page.id, source_title: page.title },
      } as any).then(() => {});
    } catch {}
    navigate(`/auth?ref=remix&source=${page.id}`);
  };

  return (
    <div className="min-h-screen relative bg-background">
      <iframe
        srcDoc={html}
        title={page.title}
        className="w-full border-0"
        style={{ minHeight: bannerDismissed ? "100vh" : "calc(100vh - 56px)" }}
        sandbox="allow-scripts allow-same-origin"
      />

      {/* Feedback widget */}
      <div className="py-10 px-4 bg-gradient-to-b from-background to-secondary/20">
        <ReportFeedbackWidget pageId={page.id} slug={slug!} />
      </div>

      {/* Product gating overlay */}
      {listing && (
        <ReportGate listing={listing as any} />
      )}

      {/* Viral CTA banner */}
      <AnimatePresence>
        {!bannerDismissed && (
          <motion.div
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 300, delay: 0.5 }}
            className="fixed bottom-0 left-0 right-0 z-50"
          >
            <div className="bg-card/95 backdrop-blur-xl border-t border-border/50 shadow-[0_-4px_20px_hsl(var(--primary)/0.1)]">
              <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-foreground font-medium truncate">
                      Made with <span className="text-primary font-bold">Glass AI</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      Create pages, videos & more — free in 60 seconds
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleRemix}
                    className="gap-1.5"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    Remix
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleCtaClick}
                    className="gap-1.5 shadow-lg shadow-primary/20"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Create Yours Free
                  </Button>
                  <button
                    onClick={() => setBannerDismissed(true)}
                    className="text-muted-foreground hover:text-foreground text-xs px-1.5 py-1 rounded transition-colors"
                    aria-label="Dismiss"
                  >
                    ✕
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
