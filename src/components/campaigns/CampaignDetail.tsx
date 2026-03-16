import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { 
  ArrowLeft, Play, Pause, Users, Mail, MessageSquare, 
  Calendar, CheckCircle2, Clock, AlertCircle, Send,
  Eye, Reply, Zap, Shield, Timer, ChevronRight, UserCircle
} from "lucide-react";
import InfluencerJourneyPreview from "./InfluencerJourneyPreview";

const LEAD_STATUS_COLORS: Record<string, string> = {
  preview: "bg-muted text-muted-foreground",
  unlocked: "bg-blue-500/10 text-blue-600",
  active: "bg-primary/10 text-primary",
  responding: "bg-yellow-500/10 text-yellow-600",
  booked: "bg-green-500/10 text-green-600",
  cooled: "bg-slate-500/10 text-slate-500",
  dead: "bg-destructive/10 text-destructive",
};

interface Props {
  campaignId: string;
  onBack: () => void;
}

export default function CampaignDetail({ campaignId, onBack }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("contacts");
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);

  const { data: campaign } = useQuery({
    queryKey: ["campaign", campaignId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("email_campaigns")
        .select("*")
        .eq("id", campaignId)
        .single();
      if (error) throw error;
      return data;
    },
    refetchInterval: 15000, // Poll every 15s to show liveness
  });

  const { data: contacts = [] } = useQuery({
    queryKey: ["campaign-contacts", campaignId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaign_contacts")
        .select("*")
        .eq("campaign_id", campaignId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const toggleCampaignStatus = useMutation({
    mutationFn: async () => {
      if (!campaign) return;
      const newStatus = campaign.status === "active" ? "paused" : "active";
      const { error } = await supabase
        .from("email_campaigns")
        .update({ status: newStatus })
        .eq("id", campaignId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campaign", campaignId] });
      toast.success(`Campaign ${campaign?.status === "active" ? "paused" : "resumed"}`);
    },
  });

  if (!campaign) {
    return <div className="text-center py-12 text-muted-foreground">Loading...</div>;
  }

  const steps = Array.isArray(campaign.steps) ? campaign.steps : [];

  // Show single-contact journey preview
  const selectedContact = selectedContactId
    ? contacts.find((c: any) => c.id === selectedContactId)
    : null;

  if (selectedContact) {
    // Try to find audit slug from contact metadata
    const auditSlug = (selectedContact as any)?.metadata?.audit_slug || null;

    return (
      <InfluencerJourneyPreview
        contact={selectedContact as any}
        campaignName={campaign.name}
        campaignStatus={campaign.status}
        steps={steps as any[]}
        autonomyMode={campaign.autonomy_mode || "guardian"}
        auditSlug={auditSlug}
        onBack={() => setSelectedContactId(null)}
        onLaunch={() => {
          toggleCampaignStatus.mutate();
        }}
        onPause={() => {
          toggleCampaignStatus.mutate();
        }}
      />
    );
  }

  const sent = campaign.emails_sent || 0;
  const opened = campaign.emails_opened || 0;
  const replied = campaign.emails_replied || 0;
  const booked = (campaign as any).leads_booked || 0;

  const contactsByStatus = contacts.reduce((acc: Record<string, number>, c: any) => {
    const status = c.lead_status || "preview";
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
         <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold">{campaign.name}</h1>
            <Badge variant="outline" className={campaign.status === "active" ? "gap-1.5" : ""}>
              {campaign.status === "active" && (
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
                </span>
              )}
              {campaign.status}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {contacts.length} contacts • {(campaign as any).lead_source || "manual"} source
          </p>
        </div>
        <Button 
          variant={campaign.status === "active" ? "outline" : "default"}
          size="sm"
          className="gap-2"
          onClick={() => toggleCampaignStatus.mutate()}
        >
          {campaign.status === "active" ? (
            <><Pause className="h-3.5 w-3.5" /> Pause</>
          ) : (
            <><Play className="h-3.5 w-3.5" /> Resume</>
          )}
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Sent", value: sent, icon: Send },
          { label: "Opened", value: `${sent > 0 ? Math.round((opened / sent) * 100) : 0}%`, icon: Eye },
          { label: "Replied", value: replied, icon: Reply },
          { label: "Booked", value: booked, icon: Calendar },
        ].map(({ label, value, icon: Icon }) => (
          <Card key={label} className="border-border/50">
            <CardContent className="p-3 flex items-center gap-3">
              <Icon className="h-4 w-4 text-primary" />
              <div>
                <p className="text-lg font-bold">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Active campaign indicator */}
      {campaign.status === "active" && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-primary/5 border border-primary/20 animate-fade-in">
          <div className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-primary" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">Campaign is running</p>
            <p className="text-xs text-muted-foreground">
              Agent is monitoring for replies and scheduling next steps • Auto-refreshing every 15s
            </p>
          </div>
          <Clock className="h-4 w-4 text-muted-foreground animate-pulse" />
        </div>
      )}

      {/* Lead Status Pipeline */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Lead Pipeline</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-1">
            {Object.entries(contactsByStatus).map(([status, count]) => (
              <div key={status} className="flex-1 text-center">
                <Badge variant="outline" className={`${LEAD_STATUS_COLORS[status]} mb-1`}>
                  {count}
                </Badge>
                <p className="text-[10px] text-muted-foreground capitalize">{status}</p>
              </div>
            ))}
            {Object.keys(contactsByStatus).length === 0 && (
              <p className="text-sm text-muted-foreground w-full text-center py-2">No contacts yet</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="contacts" className="gap-1.5">
            <Users className="h-3.5 w-3.5" /> Contacts ({contacts.length})
          </TabsTrigger>
          <TabsTrigger value="sequence" className="gap-1.5">
            <Mail className="h-3.5 w-3.5" /> Sequence ({steps.length} steps)
          </TabsTrigger>
          <TabsTrigger value="replies" className="gap-1.5">
            <MessageSquare className="h-3.5 w-3.5" /> Replies ({replied})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="contacts" className="mt-4">
          {contacts.length === 0 ? (
            <Card className="border-border/50 border-dashed">
              <CardContent className="p-8 text-center text-muted-foreground text-sm">
                No contacts in this campaign yet. Use the Agent to find leads.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {contacts.map((contact: any) => (
                <Card 
                  key={contact.id} 
                  className="border-border/50 hover:border-primary/30 transition-colors cursor-pointer"
                  onClick={() => setSelectedContactId(contact.id)}
                >
                  <CardContent className="p-3 flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm truncate">
                          {contact.first_name} {contact.last_name}
                        </p>
                        <Badge variant="outline" className={`text-[10px] ${LEAD_STATUS_COLORS[contact.lead_status || "preview"]}`}>
                          {contact.lead_status || "preview"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {contact.title && `${contact.title} • `}{contact.company_name || ""} • {contact.email}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {contact.current_step || "not started"}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="sequence" className="mt-4">
          {steps.length === 0 ? (
            <Card className="border-border/50 border-dashed">
              <CardContent className="p-8 text-center text-muted-foreground text-sm">
                No sequence steps defined. The Agent will generate these when creating the campaign.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {(steps as any[]).map((step: any, i: number) => (
                <Card key={i} className="border-border/50">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                        {i + 1}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-sm">{step.subject || `Step ${i + 1}`}</p>
                        <p className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap">
                          {step.body || step.content || "No content"}
                        </p>
                        {step.delay_days && (
                          <p className="text-[10px] text-muted-foreground mt-2 flex items-center gap-1">
                            <Clock className="h-3 w-3" /> Send after {step.delay_days} days
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="replies" className="mt-4">
          <Card className="border-border/50 border-dashed">
            <CardContent className="p-8 text-center text-muted-foreground text-sm">
              <MessageSquare className="h-8 w-8 mx-auto mb-3 opacity-50" />
              <p>Reply inbox will populate as responses come in.</p>
              <p className="text-xs mt-1">
                AI will classify: interested • objection • not now • unsubscribe
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
