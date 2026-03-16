import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import {
  Wrench, Globe, FileSearch, Shield, Zap, TrendingUp, Plus, Sparkles
} from "lucide-react";

const REPORT_TEMPLATES = [
  {
    id: "website-audit",
    title: "Website Audit",
    description: "Analyze any website for SEO, performance, accessibility, and revenue optimization opportunities.",
    icon: Globe,
    defaultPrice: 2900,
    scanType: "firecrawl-scrape",
  },
  {
    id: "competitor-analysis",
    title: "Competitor Analysis",
    description: "Compare a business against its top competitors across web presence, content, and market positioning.",
    icon: TrendingUp,
    defaultPrice: 4900,
    scanType: "firecrawl-search",
  },
  {
    id: "security-scan",
    title: "Security Assessment",
    description: "Identify vulnerabilities, SSL issues, and security best practices for any domain.",
    icon: Shield,
    defaultPrice: 3900,
    scanType: "firecrawl-scrape",
  },
  {
    id: "seo-deep-dive",
    title: "SEO Deep Dive",
    description: "Comprehensive SEO audit with keyword gaps, backlink analysis, and content optimization roadmap.",
    icon: FileSearch,
    defaultPrice: 5900,
    scanType: "firecrawl-scrape",
  },
  {
    id: "performance-monitor",
    title: "Performance Monitor",
    description: "Monthly performance tracking with Core Web Vitals, uptime, and speed benchmarks.",
    icon: Zap,
    defaultPrice: 1900,
    scanType: "firecrawl-scrape",
    isRecurring: true,
  },
  {
    id: "custom",
    title: "Custom Report",
    description: "Build a completely custom report from your own data sources and analysis criteria.",
    icon: Wrench,
    defaultPrice: 2900,
    scanType: "custom",
  },
];

interface ProductBuilderProps {
  onCreated?: (listingId: string) => void;
}

export default function ProductBuilder({ onCreated }: ProductBuilderProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [step, setStep] = useState<"select" | "configure">("select");

  // Config state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priceDollars, setPriceDollars] = useState("29");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringInterval, setRecurringInterval] = useState("monthly");
  const [visiblePercent, setVisiblePercent] = useState([40]);
  const [teaserText, setTeaserText] = useState("Unlock the full report");
  const [targetUrl, setTargetUrl] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSelectTemplate = (templateId: string) => {
    const template = REPORT_TEMPLATES.find((t) => t.id === templateId);
    if (template) {
      setSelectedTemplate(templateId);
      setTitle(template.title);
      setDescription(template.description);
      setPriceDollars((template.defaultPrice / 100).toString());
      setIsRecurring(template.isRecurring || false);
      setStep("configure");
    }
  };

  const handleBuild = async () => {
    if (!user || !targetUrl) return;
    setSaving(true);

    try {
      const priceCents = Math.round(parseFloat(priceDollars) * 100);
      if (isNaN(priceCents) || priceCents < 100) {
        toast({ title: "Minimum price is $1.00", variant: "destructive" });
        setSaving(false);
        return;
      }

      // Step 1: Generate the report via the creator-audit function
      toast({ title: "Generating report…", description: "Scanning the target URL. This may take a moment." });

      const { data: reportData, error: reportErr } = await supabase.functions.invoke("creator-audit", {
        body: {
          influencer_name: title,
          channel_url: targetUrl,
          website_url: targetUrl,
          platform: "Website",
          category: selectedTemplate || "custom",
        },
      });

      if (reportErr) throw reportErr;

      // Step 2: Create the product listing linked to the generated report
      const { data: listing, error: listingErr } = await supabase
        .from("product_listings")
        .insert({
          seller_id: user.id,
          title,
          description,
          product_type: isRecurring ? "monitor" : "report",
          price_cents: priceCents,
          is_recurring: isRecurring,
          recurring_interval: isRecurring ? recurringInterval : null,
          source_shared_page_id: reportData?.shared_page_id || null,
          source_report_id: reportData?.report_id || null,
          masking_config: {
            visible_percent: visiblePercent[0],
            blur_sections: [],
            teaser_text: teaserText,
          },
          category: selectedTemplate || "custom",
        } as any)
        .select()
        .single();

      if (listingErr) throw listingErr;

      toast({ title: "Product built!", description: "Your report is ready to sell." });
      onCreated?.(listing.id);
    } catch (err: any) {
      toast({ title: "Build failed", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (step === "select") {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-bold text-foreground mb-1">Choose a Report Template</h2>
          <p className="text-sm text-muted-foreground">
            Pick a starting point, then customize the scan target, pricing, and preview settings.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {REPORT_TEMPLATES.map((template) => {
            const Icon = template.icon;
            return (
              <Card
                key={template.id}
                className="cursor-pointer hover:border-primary/40 transition-all group"
                onClick={() => handleSelectTemplate(template.id)}
              >
                <CardContent className="p-4 flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm text-foreground">{template.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{template.description}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="outline" className="text-[10px]">
                        ${(template.defaultPrice / 100).toFixed(0)} suggested
                      </Badge>
                      {template.isRecurring && (
                        <Badge variant="secondary" className="text-[10px]">Recurring</Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => setStep("select")} className="text-xs">
        ← Back to templates
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Configure Product</CardTitle>
          <CardDescription>Customize your report and set pricing.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label>Product Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
          </div>

          <div className="space-y-2">
            <Label>Target URL to Scan</Label>
            <Input
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://example.com"
            />
            <p className="text-xs text-muted-foreground">The website or page to analyze for this report.</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Price (USD)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input type="number" min="1" value={priceDollars} onChange={(e) => setPriceDollars(e.target.value)} className="pl-7" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Preview %</Label>
              <div className="flex items-center gap-2">
                <Slider value={visiblePercent} onValueChange={setVisiblePercent} min={10} max={80} step={5} />
                <Badge variant="outline" className="text-[10px] shrink-0">{visiblePercent[0]}%</Badge>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <Label className="text-sm">Recurring subscription</Label>
            <Switch checked={isRecurring} onCheckedChange={setIsRecurring} />
          </div>

          <div className="space-y-2">
            <Label>Unlock CTA Text</Label>
            <Input value={teaserText} onChange={(e) => setTeaserText(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <Button
        onClick={handleBuild}
        disabled={saving || !title || !targetUrl}
        className="w-full gap-2"
        size="lg"
      >
        <Sparkles className="w-4 h-4" />
        {saving ? "Building report & listing…" : "Build & Create Product"}
      </Button>
    </div>
  );
}
