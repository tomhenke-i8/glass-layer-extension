/**
 * Campaign Draft Review
 * 
 * Shows VTB agent-drafted campaigns for broker review, editing, and launch.
 * Includes optional booking link insertion for meeting scheduling.
 */
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { initSafeSupabase } from "@/lib/safe-supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import {
  Sparkles, Send, Edit3, CheckCircle2, ArrowRight, Loader2, Users, Mail, CalendarCheck,
} from "lucide-react";

interface CampaignDraft {
  id: string;
  name: string;
  subject: string;
  body: string;
  targetCount: number;
  channel: string;
  status: "draft" | "reviewed" | "launched";
  includeBookingLink: boolean;
  bookingPageSlug: string;
}

interface BookingPageOption {
  id: string;
  slug: string;
  title: string;
  duration_minutes: number;
}

const BOOKING_PLACEHOLDER = `\n\n📅 Book a time that works for you:\n{{booking_link}}\n`;

// Starter template that the agent would generate
const STARTER_DRAFTS: Omit<CampaignDraft, "targetCount">[] = [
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
    channel: "email",
    status: "draft",
    includeBookingLink: true,
    bookingPageSlug: "",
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
    channel: "email",
    status: "draft",
    includeBookingLink: true,
    bookingPageSlug: "",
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
  const [bookingPages, setBookingPages] = useState<BookingPageOption[]>([]);

  // Fetch the broker's booking pages
  useEffect(() => {
    if (!user) return;
    const fetchPages = async () => {
      const supabase = await initSafeSupabase();
      if (!supabase) return;

      const { data } = await supabase
        .from("booking_pages")
        .select("id, slug, title, duration_minutes")
        .eq("user_id", user.id)
        .eq("is_active", true);
      if (data && data.length > 0) {
        setBookingPages(data);
        // Auto-select the first booking page for drafts that don't have one
        setDrafts(prev => prev.map(d => d.bookingPageSlug ? d : { ...d, bookingPageSlug: data[0].slug }));
      }
    };
    fetchPages();
  }, [user]);

  const updateDraft = (id: string, updates: Partial<CampaignDraft>) => {
    setDrafts(prev => prev.map(d => d.id === id ? { ...d, ...updates } : d));
  };

  const getBookingUrl = (slug: string) => {
    const origin = window.location.origin;
    return `${origin}/book/${slug}`;
  };

  const getFinalBody = (draft: CampaignDraft) => {
    if (draft.includeBookingLink && draft.bookingPageSlug) {
      const url = getBookingUrl(draft.bookingPageSlug);
      // Replace placeholder or append
      if (draft.body.includes("{{booking_link}}")) {
        return draft.body.replace("{{booking_link}}", url);
      }
      return draft.body + `\n\n📅 Book a time that works for you:\n${url}`;
    }
    return draft.body;
  };

  const handleLaunch = async (draft: CampaignDraft) => {
    if (!user) return;
    if (draft.targetCount === 0) {
      toast.error("Upload prospects first — your campaign needs an audience!");
      return;
    }

    setLaunching(draft.id);
    try {
      const supabase = await initSafeSupabase();
      if (!supabase) {
        throw new Error("Campaign services are still loading. Please refresh and try again.");
      }

      const finalBody = getFinalBody(draft);
      const { data, error } = await supabase.from("email_campaigns").insert({
        user_id: user.id,
        name: draft.name,
        campaign_type: "outreach",
        status: "draft",
        steps: [{
          step_type: "email",
          subject: draft.subject,
          body: finalBody,
          delay_days: 0,
        }],
        total_leads: draft.targetCount,
        settings: {
          channel: draft.channel,
          source: "broker_onboarding",
          booking_page_slug: draft.includeBookingLink ? draft.bookingPageSlug : null,
        },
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

                {/* Booking Link Toggle */}
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <div className="flex items-center gap-2">
                    <CalendarCheck className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-xs font-medium">Include Booking Link</p>
                      <p className="text-[10px] text-muted-foreground">
                        Add your scheduling page so prospects can book directly
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={draft.includeBookingLink}
                    onCheckedChange={checked => updateDraft(draft.id, { includeBookingLink: checked })}
                  />
                </div>

                {draft.includeBookingLink && bookingPages.length > 0 && (
                  <div>
                    <Label className="text-xs">Booking Page</Label>
                    <Select
                      value={draft.bookingPageSlug}
                      onValueChange={val => updateDraft(draft.id, { bookingPageSlug: val })}
                    >
                      <SelectTrigger className="text-sm">
                        <SelectValue placeholder="Select a booking page" />
                      </SelectTrigger>
                      <SelectContent>
                        {bookingPages.map(p => (
                          <SelectItem key={p.id} value={p.slug}>
                            {p.title} ({p.duration_minutes} min)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      Link: {getBookingUrl(draft.bookingPageSlug || "your-page")}
                    </p>
                  </div>
                )}

                {draft.includeBookingLink && bookingPages.length === 0 && (
                  <div className="rounded-lg bg-muted/50 border border-border p-3">
                    <p className="text-xs text-muted-foreground">
                      No booking pages found. Create one from the <strong>Scheduling</strong> card in your Command Center first.
                    </p>
                  </div>
                )}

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
                  {draft.includeBookingLink && draft.bookingPageSlug && (
                    <div className="mt-2 flex items-center gap-1 text-[10px] text-primary">
                      <CalendarCheck className="w-3 h-3" />
                      Booking link will be appended
                    </div>
                  )}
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
