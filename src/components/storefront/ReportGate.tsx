import { useState } from "react";
import { Lock, Eye, Sparkles, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface ReportGateProps {
  listing: {
    id: string;
    title: string;
    description?: string;
    price_cents: number;
    currency: string;
    is_recurring: boolean;
    recurring_interval?: string;
    masking_config: {
      visible_percent: number;
      teaser_text: string;
    };
    purchase_count: number;
  };
  onUnlocked?: () => void;
}

export default function ReportGate({ listing, onUnlocked }: ReportGateProps) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const formatPrice = (cents: number, currency: string) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(cents / 100);
  };

  const handlePurchase = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-product-checkout", {
        body: { listing_id: listing.id },
      });

      if (error) throw error;
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (err: any) {
      toast({
        title: "Checkout failed",
        description: err.message || "Please try again",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed inset-0 z-40 pointer-events-none"
      style={{
        background: `linear-gradient(to bottom, transparent ${listing.masking_config.visible_percent}%, hsl(var(--background) / 0.6) ${listing.masking_config.visible_percent + 5}%, hsl(var(--background) / 0.95) ${listing.masking_config.visible_percent + 20}%)`,
      }}
    >
      <div
        className="absolute bottom-0 left-0 right-0 pointer-events-auto"
        style={{ top: `${listing.masking_config.visible_percent + 5}%` }}
      >
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="max-w-md mx-auto p-8 text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
              <Lock className="w-8 h-8 text-primary" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-foreground">
                {listing.masking_config.teaser_text || "Unlock Full Report"}
              </h2>
              <p className="text-muted-foreground text-sm">
                {listing.description || "Get the complete analysis with actionable insights."}
              </p>
            </div>

            <div className="flex items-center justify-center gap-3">
              <span className="text-3xl font-bold text-foreground">
                {formatPrice(listing.price_cents, listing.currency)}
              </span>
              {listing.is_recurring && (
                <Badge variant="secondary" className="text-xs">
                  /{listing.recurring_interval || "month"}
                </Badge>
              )}
            </div>

            {listing.purchase_count > 0 && (
              <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                <Eye className="w-3 h-3" />
                {listing.purchase_count} people purchased this
              </p>
            )}

            <Button
              size="lg"
              onClick={handlePurchase}
              disabled={loading}
              className="w-full gap-2 shadow-lg shadow-primary/20"
            >
              <CreditCard className="w-4 h-4" />
              {loading ? "Processing…" : `Unlock for ${formatPrice(listing.price_cents, listing.currency)}`}
            </Button>

            <p className="text-[11px] text-muted-foreground">
              Powered by <span className="text-primary font-semibold">Glass AI</span> • Secure checkout via Stripe
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
