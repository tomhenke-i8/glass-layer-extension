import { useState } from "react";
import { VerifyEmailGate } from "@/components/VerifyEmailGate";
import CampaignTemplateLibrary from "@/components/campaigns/CampaignTemplateLibrary";
import BatchReportGenerator from "@/components/campaigns/BatchReportGenerator";
import CampaignAnalytics from "@/components/campaigns/CampaignAnalytics";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { 
  Plus, Mail, Users, Target, Calendar, Pause, Play, 
  CheckCircle2, Clock, AlertCircle, MessageSquare, 
  BarChart3, Send, Eye, Reply, Zap
} from "lucide-react";
import CampaignDetail from "@/components/campaigns/CampaignDetail";
import { PersonaGate } from "@/components/PersonaGate";

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  active: "bg-primary/10 text-primary",
  paused: "bg-warning/10 text-warning",
  completed: "bg-success/10 text-success",
  cooled: "bg-info/10 text-info",
};

const AUTONOMY_LABELS: Record<string, { label: string; icon: React.ReactNode; description: string }> = {
  guardian: { label: "Guardian", icon: <Eye className="h-3.5 w-3.5" />, description: "You approve every reply" },
  copilot: { label: "Co-pilot", icon: <Clock className="h-3.5 w-3.5" />, description: "Auto-sends after 30min delay" },
  autopilot: { label: "Autopilot", icon: <Zap className="h-3.5 w-3.5" />, description: "Fully autonomous" },
};

export default function CampaignsPage() {
  usePageTitle("Campaigns");
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ["campaigns", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("email_campaigns")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  const updateAutonomy = useMutation({
    mutationFn: async ({ id, mode }: { id: string; mode: string }) => {
      const { error } = await supabase
        .from("email_campaigns")
        .update({ autonomy_mode: mode } as any)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campaigns"] });
      toast.success("Autonomy mode updated");
    },
  });

  const filteredCampaigns = statusFilter === "all" 
    ? campaigns 
    : campaigns.filter((c: any) => c.status === statusFilter);

  const stats = {
    total: campaigns.length,
    active: campaigns.filter((c: any) => c.status === "active").length,
    totalSent: campaigns.reduce((sum: number, c: any) => sum + (c.emails_sent || 0), 0),
    totalReplied: campaigns.reduce((sum: number, c: any) => sum + (c.emails_replied || 0), 0),
    totalBooked: campaigns.reduce((sum: number, c: any) => sum + ((c as any).leads_booked || 0), 0),
  };

  if (selectedCampaignId) {
    return (
      <VerifyEmailGate featureLabel="Campaigns & Outreach" softGate={false}>
      <PersonaGate requiredPersona="professional" featureLabel="Campaigns & Outreach">
        <CampaignDetail 
          campaignId={selectedCampaignId} 
          onBack={() => setSelectedCampaignId(null)} 
        />
      </PersonaGate>
      </VerifyEmailGate>
    );
  }

  return (
    <VerifyEmailGate featureLabel="Campaigns & Outreach" softGate={false}>
    <PersonaGate requiredPersona="professional" featureLabel="Campaigns & Outreach">
    <div className="space-y-6">
      {/* Analytics Dashboard */}
      <CampaignAnalytics />

      {/* Influencer Report Generator */}
      <BatchReportGenerator />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Campaigns</h1>
          <p className="text-muted-foreground text-sm">AI-powered outreach • Lead discovery • Auto-nurture</p>
        </div>
        <Button 
          className="gap-2"
          onClick={() => {
            toast.info("Use the Agent to create a campaign: 'Find me 50 marketing directors...'");
          }}
        >
          <Plus className="h-4 w-4" />
          New Campaign
        </Button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: "Campaigns", value: stats.total, icon: Target },
          { label: "Active", value: stats.active, icon: Play },
          { label: "Emails Sent", value: stats.totalSent, icon: Send },
          { label: "Replies", value: stats.totalReplied, icon: Reply },
          { label: "Meetings Booked", value: stats.totalBooked, icon: Calendar },
        ].map(({ label, value, icon: Icon }) => (
          <Card key={label} className="border-border/50">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                <Icon className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filter + Campaign List */}
      <div className="flex items-center gap-3">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Filter status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Campaigns</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="paused">Paused</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground">{filteredCampaigns.length} campaigns</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <Card key={i} className="border-border/50 animate-pulse">
              <CardContent className="p-6 h-24" />
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredCampaigns.length === 0 && (
            <Card className="border-border/50 border-dashed">
              <CardContent className="p-12 text-center">
                <Mail className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                <h3 className="text-lg font-semibold mb-2">No campaigns yet</h3>
                <p className="text-muted-foreground text-sm mb-4">
                  Deploy a template below or go to the Agent and say:<br />
                  <span className="font-mono text-xs text-primary">"Find me 50 marketing directors at SaaS companies in Austin"</span>
                </p>
                <Button variant="outline" onClick={() => window.location.href = "/agent"}>
                  Go to Agent
                </Button>
              </CardContent>
            </Card>
          )}
          {filteredCampaigns.map((campaign: any) => {
            const sent = campaign.emails_sent || 0;
            const opened = campaign.emails_opened || 0;
            const replied = campaign.emails_replied || 0;
            const totalLeads = campaign.total_leads || 0;
            const booked = campaign.leads_booked || 0;
            const openRate = sent > 0 ? Math.round((opened / sent) * 100) : 0;
            const replyRate = sent > 0 ? Math.round((replied / sent) * 100) : 0;
            const autonomy = AUTONOMY_LABELS[campaign.autonomy_mode || "guardian"];

            return (
              <Card 
                key={campaign.id} 
                className="border-border/50 hover:border-primary/30 transition-colors cursor-pointer"
                onClick={() => setSelectedCampaignId(campaign.id)}
              >
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold truncate">{campaign.name}</h3>
                        <Badge variant="outline" className={STATUS_COLORS[campaign.status] || ""}>
                          {campaign.status}
                        </Badge>
                        <Badge variant="outline" className="gap-1 text-xs">
                          {autonomy.icon}
                          {autonomy.label}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-3">
                        {totalLeads} leads • {campaign.lead_source || "manual"} • Created {new Date(campaign.created_at).toLocaleDateString()}
                      </p>

                      {/* Metrics bar */}
                      <div className="flex items-center gap-6 text-xs">
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Send className="h-3 w-3" /> {sent} sent
                        </span>
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Eye className="h-3 w-3" /> {openRate}% opened
                        </span>
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Reply className="h-3 w-3" /> {replyRate}% replied
                        </span>
                        <span className="flex items-center gap-1 text-primary font-medium">
                          <Calendar className="h-3 w-3" /> {booked} booked
                        </span>
                      </div>
                    </div>

                    {/* Autonomy quick-switch */}
                    <div onClick={(e) => e.stopPropagation()}>
                      <Select 
                        value={campaign.autonomy_mode || "guardian"}
                        onValueChange={(mode) => updateAutonomy.mutate({ id: campaign.id, mode })}
                      >
                        <SelectTrigger className="w-[130px] h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(AUTONOMY_LABELS).map(([key, val]) => (
                            <SelectItem key={key} value={key} className="text-xs">
                              <span className="flex items-center gap-1.5">
                                {val.icon} {val.label}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {/* Always show template library */}
          <CampaignTemplateLibrary onTemplateApplied={() => queryClient.invalidateQueries({ queryKey: ["campaigns"] })} />
        </div>
      )}
    </div>
    </PersonaGate>
    </VerifyEmailGate>
  );
}
