import { useState } from "react";
import { getPublicOrigin } from "@/lib/public-url";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscriptionGating } from "@/hooks/useSubscriptionGating";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { DollarSign, Sparkles, Lock, Loader2, Copy, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface SellReportButtonProps {
  reportId: string;
  reportTitle: string;
  sharedPageId?: string;
  className?: string;
}

export default function SellReportButton({ reportId, reportTitle, sharedPageId, className }: SellReportButtonProps) {
  const { user } = useAuth();
  const { canAccessProductStudio, isTrial } = useSubscriptionGating();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [priceDollars, setPriceDollars] = useState("49");
  const [visiblePercent, setVisiblePercent] = useState([40]);
  const [saving, setSaving] = useState(false);
  const [createdLink, setCreatedLink] = useState<string | null>(null);

  const canSell = canAccessProductStudio || isTrial;

  const handleCreateListing = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const priceCents = Math.round(parseFloat(priceDollars) * 100);
      if (isNaN(priceCents) || priceCents < 500) {
        toast.error("Minimum price is $5.00");
        setSaving(false);
        return;
      }

      const { data, error } = await supabase
        .from("product_listings")
        .insert({
          seller_id: user.id,
          title: reportTitle,
          description: `Professional report: ${reportTitle}`,
          product_type: "report",
          price_cents: priceCents,
          source_report_id: reportId,
          source_shared_page_id: sharedPageId || null,
          masking_config: {
            visible_percent: visiblePercent[0],
            blur_sections: [],
            teaser_text: "Unlock the full report to see all insights and recommendations",
          },
          category: "report",
        } as any)
        .select()
        .single();

      if (error) throw error;

      const link = `${window.location.origin}/s/${sharedPageId || data.id}`;
      setCreatedLink(link);
      toast.success("Product listing created!");
    } catch (err: any) {
      toast.error(err.message || "Failed to create listing");
    } finally {
      setSaving(false);
    }
  };

  const handleClick = () => {
    if (!user) {
      toast.error("Sign in to sell reports");
      return;
    }
    if (!canSell) {
      navigate("/billing");
      toast.info("Upgrade to Turnkey to sell reports and collect payments");
      return;
    }
    setOpen(true);
  };

  return (
    <>
      <Button onClick={handleClick} variant="outline" className={`gap-2 ${className || ""}`}>
        {canSell ? (
          <DollarSign className="h-4 w-4" />
        ) : (
          <Lock className="h-4 w-4" />
        )}
        Sell This Report
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Sell This Report
            </DialogTitle>
            <DialogDescription>
              Set your price and preview settings. You keep 75% of every sale.
            </DialogDescription>
          </DialogHeader>

          {createdLink ? (
            <div className="space-y-4 py-4">
              <div className="text-center space-y-3">
                <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="h-7 w-7 text-primary" />
                </div>
                <h3 className="font-bold text-foreground">Ready to Sell!</h3>
                <p className="text-sm text-muted-foreground">
                  Share this link with prospects. They'll see a preview and can purchase the full report.
                </p>
              </div>
              <div className="flex gap-2">
                <Input value={createdLink} readOnly className="text-xs" />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(createdLink);
                    toast.success("Link copied!");
                  }}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <Button onClick={() => { setOpen(false); setCreatedLink(null); }} className="w-full">
                Done
              </Button>
            </div>
          ) : (
            <div className="space-y-5 py-2">
              <div className="space-y-2">
                <Label>Price (USD)</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                  <Input
                    type="number"
                    min="5"
                    value={priceDollars}
                    onChange={(e) => setPriceDollars(e.target.value)}
                    className="pl-7"
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>You earn: ${(parseFloat(priceDollars || "0") * 0.75).toFixed(2)}</span>
                  <span>Platform fee: ${(parseFloat(priceDollars || "0") * 0.25).toFixed(2)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Preview visibility</Label>
                <div className="flex items-center gap-3">
                  <Slider value={visiblePercent} onValueChange={setVisiblePercent} min={10} max={80} step={5} />
                  <Badge variant="outline" className="text-xs shrink-0">{visiblePercent[0]}%</Badge>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Prospects see {visiblePercent[0]}% of the report before the paywall.
                </p>
              </div>

              <Button
                onClick={handleCreateListing}
                disabled={saving}
                className="w-full gap-2"
                size="lg"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <DollarSign className="h-4 w-4" />}
                {saving ? "Creating listing..." : "Create & Get Sell Link"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
