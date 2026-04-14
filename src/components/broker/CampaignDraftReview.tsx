/**
 * Campaign Draft Review
 * 
 * Shows VTB agent-drafted campaigns for broker review, editing, and launch.
 */
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Sparkles, Send, Edit3, CheckCircle2, ArrowRight, Loader2, Users, Mail,
} from "lucide-react";

interface CampaignDraft {
  id: string;
  name: string;
  subject: string;
  body: string;
  targetCount: number;
  channel: string;
  status: "draft" | "reviewed" | "launched";
}

// Starter template that the agent would generate
const STARTER_DRAFTS: CampaignDraft[] = [
  {
    id: "starter-1",
    name: "Open Enrollment Outreach",
    subject: "Is your team ready for open enrollment?",
    body: `Hi {{first_name}},

Open enrollment season is approaching fast. Many businesses like {{company_name}} discover gaps in their benefits package when it's too late to make changes.

I help companies navigate the complexity of employee benefits — from plan comparison to compliance.

Would you have 15 minutes this week for a quick benefits check-up? No strings attached.

Best,
{{sender_name}}`,
    targetCount: 0,
    channel: "email",
    status: "draft",
  },
  {
    id: "starter-2",
    name: "Renewal Check-In",
    subject: "Quick question about your benefits renewal",
    body: `Hi {{first_name}},

I noticed {{company_name}}'s benefits renewal is coming up. Before you auto-renew, it's worth checking if there are better options this year — rates have shifted significantly.

I put together a free Benefits Companion portal for my clients that makes plan comparison painless. Happy to set one up for your team at no cost.

Worth a quick chat?

{{sender_name}}`,
    targetCount: 0,
    channel: "email",
    status: "draft",
  },
];

interface CampaignDraftReviewProps {
  prospectCount?: number;
  onLaunch?: (campaignId: string) => void;
}

export default function CampaignDraftReview({ prospectCount = 0, onLaunch }: CampaignDraftReviewProps) {
  const { user } = useAuth();
  const [drafts, setDrafts] = useState<CampaignDraft[]>(
    STARTER_DRAFTS.map(d => ({ ...d, targetCount: prospectCount }))
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [launching, setLaunching] = useState<string | null>(null);

  const updateDraft = (id: string, updates: Partial<CampaignDraft>) => {
    setDrafts(prev => prev.map(d => d.id === id ? { ...d, ...updates } : d));
  };

  const handleLaunch = async (draft: CampaignDraft) => {
    if (!user) return;
    if (draft.targetCount === 0) {
      toast.error("Upload prospects first — your campaign needs an audience!");
      return;
    }

    setLaunching(draft.id);
    try {
      // Create the campaign in the database
      const { data, error } = await supabase.from("email_campaigns").insert({
        user_id: user.id,
        name: draft.name,
        campaign_type: "outreach",
        status: "draft", // Stays draft until VTB picks it up
        steps: [{
          step_type: "email",
          subject: draft.subject,
          body: draft.body,
          delay_days: 0,
        }],
        total_leads: draft.targetCount,
        settings: { channel: draft.channel, source: "broker_onboarding" },
      }).select("id").single();

      if (error) throw error;

      updateDraft(draft.id, { status: "launched" });
      toast.success("Campaign created! Your agent will begin sending after your final review.");
      onLaunch?.(data.id);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to create campaign");
    } finally {
      setLaunching(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            Agent-Drafted Campaigns
          </h3>
          <p className="text-xs text-muted-foreground">
            Your agent prepared these templates. Edit anything, then launch when ready.
          </p>
        </div>
        {prospectCount > 0 && (
          <Badge variant="outline" className="gap-1">
            <Users className="w-3 h-3" />
            {prospectCount} prospects
          </Badge>
        )}
      </div>

      {drafts.map(draft => (
        <Card key={draft.id} className={`transition-all ${draft.status === "launched" ? "border-primary/30 bg-primary/5" : ""}`}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-muted-foreground" />
                <CardTitle className="text-sm">{draft.name}</CardTitle>
              </div>
              <Badge variant={draft.status === "launched" ? "default" : "secondary"} className="text-[10px]">
                {draft.status === "launched" ? "Queued" : draft.status === "reviewed" ? "Reviewed" : "Draft"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {editingId === draft.id ? (
              <div className="space-y-3">
                <div>
                  <Label className="text-xs">Subject Line</Label>
                  <Input
                    value={draft.subject}
                    onChange={e => updateDraft(draft.id, { subject: e.target.value })}
                    className="text-sm"
                  />
                </div>
                <div>
                  <Label className="text-xs">Email Body</Label>
                  <Textarea
                    value={draft.body}
                    onChange={e => updateDraft(draft.id, { body: e.target.value })}
                    rows={10}
                    className="text-sm font-mono"
                  />
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>Done Editing</Button>
                  <Button
                    size="sm"
                    onClick={() => { updateDraft(draft.id, { status: "reviewed" }); setEditingId(null); }}
                    className="bg-primary text-primary-foreground"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Approve
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="bg-muted/30 rounded-lg p-3 mb-3">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Subject: {draft.subject}</p>
                  <p className="text-xs text-muted-foreground whitespace-pre-line line-clamp-4">{draft.body}</p>
                </div>
                {draft.status !== "launched" && (
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setEditingId(draft.id)} className="gap-1 text-xs">
                      <Edit3 className="w-3 h-3" /> Edit
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleLaunch(draft)}
                      disabled={launching === draft.id}
                      className="gap-1 text-xs bg-primary text-primary-foreground ml-auto"
                    >
                      {launching === draft.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                      Launch Campaign
                    </Button>
                  </div>
                )}
                {draft.status === "launched" && (
                  <p className="text-xs text-primary flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Campaign queued — your agent will begin sending after final review
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
