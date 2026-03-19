import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useProjectDetail } from "@/hooks/useProjects";
import { useAuth } from "@/contexts/AuthContext";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft, Users, MessageSquare, Settings, LayoutDashboard,
  Play, Pause, CheckCircle2, Clock, Send, UserPlus, Bell, Share2
} from "lucide-react";
import ProjectOverviewTab from "@/components/projects/ProjectOverviewTab";
import ProjectParticipantsTab from "@/components/projects/ProjectParticipantsTab";
import ProjectMessagesTab from "@/components/projects/ProjectMessagesTab";
import ProjectSettingsTab from "@/components/projects/ProjectSettingsTab";

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  draft: { label: "Draft", color: "bg-muted text-muted-foreground", icon: Clock },
  active: { label: "Live", color: "bg-emerald-500/20 text-emerald-400", icon: Play },
  paused: { label: "Paused", color: "bg-amber-500/20 text-amber-400", icon: Pause },
  completed: { label: "Completed", color: "bg-blue-500/20 text-blue-400", icon: CheckCircle2 },
};

const TYPE_LABELS: Record<string, string> = {
  tribute: "Tribute",
  event: "Event",
  survey: "Survey",
  outreach: "Outreach",
  custom: "Project",
};

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  usePageTitle("Project Detail");

  const {
    project, participants, messages, isLoading,
    addParticipant, sendMessage, removeParticipant,
  } = useProjectDetail(id);

  const [activeTab, setActiveTab] = useState("overview");

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <p className="text-muted-foreground">Project not found</p>
        <Button variant="outline" onClick={() => navigate("/projects")}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Projects
        </Button>
      </div>
    );
  }

  const statusCfg = STATUS_CONFIG[project.status] || STATUS_CONFIG.draft;
  const StatusIcon = statusCfg.icon;
  const activeParticipants = participants.filter(p => p.status !== "removed");
  const respondedCount = participants.filter(p => p.status === "completed" || p.responded_at).length;

  return (
    <div className="space-y-6 p-4 md:p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/projects")}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-foreground truncate">{project.title}</h1>
            <Badge className={statusCfg.color}>
              <StatusIcon className="w-3 h-3 mr-1" />
              {statusCfg.label}
            </Badge>
            <Badge variant="outline">{TYPE_LABELS[project.project_type] || project.project_type}</Badge>
          </div>
          {project.description && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{project.description}</p>
          )}
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <QuickStat icon={Users} label="Participants" value={activeParticipants.length} />
        <QuickStat icon={CheckCircle2} label="Responded" value={respondedCount} />
        <QuickStat icon={MessageSquare} label="Messages" value={messages.length} />
        <QuickStat icon={Bell} label="Pending" value={activeParticipants.filter(p => p.status === "invited").length} />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full justify-start">
          <TabsTrigger value="overview" className="gap-1.5">
            <LayoutDashboard className="w-4 h-4" /> Overview
          </TabsTrigger>
          <TabsTrigger value="participants" className="gap-1.5">
            <Users className="w-4 h-4" /> People
            <Badge variant="secondary" className="ml-1 text-xs">{activeParticipants.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="messages" className="gap-1.5">
            <MessageSquare className="w-4 h-4" /> Messages
          </TabsTrigger>
          <TabsTrigger value="settings" className="gap-1.5">
            <Settings className="w-4 h-4" /> Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <ProjectOverviewTab project={project} participants={participants} messages={messages} />
        </TabsContent>
        <TabsContent value="participants">
          <ProjectParticipantsTab
            project={project}
            participants={participants}
            onAddParticipant={addParticipant.mutateAsync}
            onRemoveParticipant={removeParticipant.mutateAsync}
          />
        </TabsContent>
        <TabsContent value="messages">
          <ProjectMessagesTab
            project={project}
            participants={participants}
            messages={messages}
            onSendMessage={sendMessage.mutateAsync}
          />
        </TabsContent>
        <TabsContent value="settings">
          <ProjectSettingsTab project={project} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function QuickStat({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3 flex items-center gap-3">
      <div className="p-2 rounded-md bg-primary/10">
        <Icon className="w-4 h-4 text-primary" />
      </div>
      <div>
        <p className="text-xl font-bold text-foreground">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
