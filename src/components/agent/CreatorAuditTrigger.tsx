/**
 * CreatorAuditTrigger — Quick-launch UI for running a Creator Intelligence Audit
 * from a YouTube channel URL. Generates a full report as a shareable micro-site.
 */
import { useState } from "react";
import { getPublicOrigin } from "@/lib/public-url";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart3, Loader2, ExternalLink, Copy, Check, Sparkles, Youtube, ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface AuditResult {
  slug: string;
  title: string;
  share_url: string;
  report_length: number;
}

const CreatorAuditTrigger = () => {
  const { user } = useAuth();
  const [channelUrl, setChannelUrl] = useState("");
  const [creatorName, setCreatorName] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<AuditResult | null>(null);
  const [copied, setCopied] = useState(false);

  const handleRun = async () => {
    if (!user) {
      toast.error("Please sign in to run an audit");
      return;
    }
    if (!channelUrl.trim()) {
      toast.error("Enter a YouTube channel URL");
      return;
    }

    setIsRunning(true);
    setResult(null);

    try {
      const { data, error } = await supabase.functions.invoke("creator-audit", {
        body: {
          channel_url: channelUrl.trim(),
          creator_name: creatorName.trim() || undefined,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setResult(data);
      toast.success("Audit report generated!", {
        description: `${data.title} is ready to share`,
      });
    } catch (err: any) {
      console.error("Audit error:", err);
      toast.error("Audit failed", {
        description: err.message || "Please try again",
      });
    } finally {
      setIsRunning(false);
    }
  };

  const copyLink = () => {
    if (!result) return;
    const url = `${window.location.origin}/s/${result.slug}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Link copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="border-primary/20 bg-card/80 backdrop-blur">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10">
            <BarChart3 className="w-5 h-5 text-primary" />
          </div>
          <div>
            <CardTitle className="text-lg">Creator Intelligence Audit</CardTitle>
            <CardDescription>
              Generate a revenue-leak report for any YouTube creator
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="relative">
            <Youtube className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="https://youtube.com/@creatorname"
              value={channelUrl}
              onChange={(e) => setChannelUrl(e.target.value)}
              className="pl-10"
              disabled={isRunning}
            />
          </div>
          <Input
            placeholder="Creator name (optional — auto-detected)"
            value={creatorName}
            onChange={(e) => setCreatorName(e.target.value)}
            disabled={isRunning}
          />
        </div>

        <Button
          onClick={handleRun}
          disabled={isRunning || !channelUrl.trim()}
          className="w-full"
          size="lg"
        >
          {isRunning ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Generating audit (30–60s)...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Run Creator Audit
            </>
          )}
        </Button>

        {isRunning && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="space-y-2"
          >
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-3 h-3 animate-spin" />
              Scraping channel data...
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground opacity-60">
              <ArrowRight className="w-3 h-3" />
              Analyzing revenue gaps, content opportunities, thumbnails...
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground opacity-40">
              <ArrowRight className="w-3 h-3" />
              Building shareable micro-site...
            </div>
          </motion.div>
        )}

        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-foreground">{result.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {Math.round(result.report_length / 1000)}K chars of analysis
                  </p>
                </div>
                <Badge variant="secondary" className="bg-primary/10 text-primary">
                  Ready
                </Badge>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="default"
                  size="sm"
                  className="flex-1"
                  onClick={() => window.open(`/s/${result.slug}`, "_blank")}
                >
                  <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                  View Report
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={copyLink}
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 mr-1.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 mr-1.5" />
                  )}
                  {copied ? "Copied!" : "Copy Link"}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
};

export default CreatorAuditTrigger;
