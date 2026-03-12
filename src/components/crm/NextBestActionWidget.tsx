import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, Loader2 } from "lucide-react";

interface Props {
  contact: {
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    title: string | null;
    tags: string[] | null;
    notes: string | null;
    last_activity_at: string | null;
    source: string | null;
  };
  companyName?: string;
  recentActivities: { title: string; activity_type: string; created_at: string }[];
}

export default function NextBestActionWidget({ contact, companyName, recentActivities }: Props) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    try {
      const context = `
Contact: ${contact.first_name} ${contact.last_name}
Title: ${contact.title || "N/A"}
Company: ${companyName || "N/A"}
Email: ${contact.email || "N/A"}
Source: ${contact.source || "manual"}
Tags: ${contact.tags?.join(", ") || "none"}
Notes: ${contact.notes || "none"}
Last activity: ${contact.last_activity_at || "never"}
Recent activities: ${recentActivities.slice(0, 5).map(a => `${a.activity_type}: ${a.title}`).join("; ") || "none"}
      `.trim();

      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          messages: [
            {
              role: "system",
              content: "You are a sales intelligence AI. Given a CRM contact's details and recent activity, suggest 3 specific, actionable next-best-actions. Be concise (1 line each). Focus on advancing the relationship or deal. Return only a JSON array of 3 strings.",
            },
            { role: "user", content: context },
          ],
        },
      });

      if (error) throw error;
      const text = data?.choices?.[0]?.message?.content || data?.reply || "";
      try {
        const parsed = JSON.parse(text);
        setSuggestions(Array.isArray(parsed) ? parsed.slice(0, 3) : [text]);
      } catch {
        setSuggestions(text.split("\n").filter(Boolean).slice(0, 3));
      }
    } catch (e: any) {
      setSuggestions(["Could not generate suggestions. Try again later."]);
    } finally {
      setLoading(false);
    }
  };

  if (suggestions.length === 0) {
    return (
      <Button size="sm" variant="outline" className="w-full gap-2" onClick={generate} disabled={loading}>
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
        {loading ? "Analyzing..." : "Next Best Action"}
      </Button>
    );
  }

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardContent className="p-3 space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-primary">
          <Sparkles className="h-3.5 w-3.5" /> Suggested Actions
        </div>
        {suggestions.map((s, i) => (
          <p key={i} className="text-xs text-foreground/80 pl-5">
            {i + 1}. {s.replace(/^\d+\.\s*/, "")}
          </p>
        ))}
        <Button size="sm" variant="ghost" className="text-xs h-6 px-2" onClick={generate}>Refresh</Button>
      </CardContent>
    </Card>
  );
}
