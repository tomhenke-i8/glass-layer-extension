import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DollarSign, Eye, Repeat, Package, Sparkles } from "lucide-react";

interface ProductConfigProps {
  sourcePageId?: string;
  sourceReportId?: string;
  sourceTitle?: string;
  onCreated?: (listingId: string) => void;
}

export default function ProductConfig({ sourcePageId, sourceReportId, sourceTitle, onCreated }: ProductConfigProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState(sourceTitle || "");
  const [description, setDescription] = useState("");
  const [productType, setProductType] = useState("report");
  const [priceDollars, setPriceDollars] = useState("29");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringInterval, setRecurringInterval] = useState("monthly");
  const [visiblePercent, setVisiblePercent] = useState([40]);
  const [teaserText, setTeaserText] = useState("Unlock the full report");
  const [category, setCategory] = useState("");

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const priceCents = Math.round(parseFloat(priceDollars) * 100);
      if (isNaN(priceCents) || priceCents < 100) {
        toast({ title: "Minimum price is $1.00", variant: "destructive" });
        setSaving(false);
        return;
      }

      const { data, error } = await supabase
        .from("product_listings")
        .insert({
          seller_id: user.id,
          title,
          description,
          product_type: productType,
          price_cents: priceCents,
          is_recurring: isRecurring,
          recurring_interval: isRecurring ? recurringInterval : null,
          source_shared_page_id: sourcePageId || null,
          source_report_id: sourceReportId || null,
          masking_config: {
            visible_percent: visiblePercent[0],
            blur_sections: [],
            teaser_text: teaserText,
          },
          category: category || null,
        } as any)
        .select()
        .single();

      if (error) throw error;

      toast({ title: "Product listing created!", description: "Your report is now sellable." });
      onCreated?.(data.id);
    } catch (err: any) {
      toast({ title: "Error creating listing", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            Create Sellable Product
          </CardTitle>
          <CardDescription>
            Configure pricing and visibility for your report. Buyers will see a preview and pay to unlock the full content.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Title & Description */}
          <div className="space-y-2">
            <Label>Product Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Website Audit Report" />
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Complete website analysis with SEO, performance, and revenue optimization insights."
              rows={3}
            />
          </div>

          {/* Product Type */}
          <div className="space-y-2">
            <Label>Product Type</Label>
            <Select value={productType} onValueChange={setProductType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="report">One-time Report</SelectItem>
                <SelectItem value="audit">Full Audit</SelectItem>
                <SelectItem value="monitor">Monitoring Service</SelectItem>
                <SelectItem value="custom">Custom Product</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Category (optional)</Label>
            <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. SEO, Social Media, Competitor Analysis" />
          </div>
        </CardContent>
      </Card>

      {/* Pricing */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-primary" />
            Pricing
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Price (USD)</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
              <Input
                type="number"
                min="1"
                step="0.01"
                value={priceDollars}
                onChange={(e) => setPriceDollars(e.target.value)}
                className="pl-7"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              You earn {((parseFloat(priceDollars) || 0) * 0.75).toFixed(2)} per sale (75% after platform fee)
            </p>
          </div>

          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label className="flex items-center gap-2">
                <Repeat className="w-4 h-4" />
                Recurring subscription
              </Label>
              <p className="text-xs text-muted-foreground">
                Charge customers on a recurring basis (e.g., monthly monitoring)
              </p>
            </div>
            <Switch checked={isRecurring} onCheckedChange={setIsRecurring} />
          </div>

          {isRecurring && (
            <div className="space-y-2">
              <Label>Billing Interval</Label>
              <Select value={recurringInterval} onValueChange={setRecurringInterval}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Masking / Preview Config */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-primary" />
            Preview Settings
          </CardTitle>
          <CardDescription>
            Control how much of the report is visible before purchase.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Visible Preview</Label>
              <Badge variant="outline">{visiblePercent[0]}%</Badge>
            </div>
            <Slider
              value={visiblePercent}
              onValueChange={setVisiblePercent}
              min={10}
              max={80}
              step={5}
            />
            <p className="text-xs text-muted-foreground">
              Show enough to be compelling — typically 30-50% works best
            </p>
          </div>

          <div className="space-y-2">
            <Label>Unlock CTA Text</Label>
            <Input
              value={teaserText}
              onChange={(e) => setTeaserText(e.target.value)}
              placeholder="Unlock the full report"
            />
          </div>
        </CardContent>
      </Card>

      <Button onClick={handleSave} disabled={saving || !title} className="w-full gap-2" size="lg">
        <Sparkles className="w-4 h-4" />
        {saving ? "Creating…" : "Create Product Listing"}
      </Button>
    </div>
  );
}
