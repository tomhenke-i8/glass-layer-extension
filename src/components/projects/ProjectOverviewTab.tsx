import { Project, ProjectParticipant, ProjectMessage } from "@/hooks/useProjects";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Users, CheckCircle2, Clock, TrendingUp, Calendar } from "lucide-react";

interface Props {
  project: Project;
  participants: ProjectParticipant[];
  messages: ProjectMessage[];
}

export default function ProjectOverviewTab({ project, participants, messages }: Props) {
  const active = participants.filter(p => p.status !== "removed");
  const responded = active.filter(p => p.status === "completed" || p.responded_at);
  const invited = active.filter(p => p.status === "invited");
  const responseRate = active.length > 0 ? Math.round((responded.length / active.length) * 100) : 0;

  return (
    <div className="space-y-4 mt-4">
      {/* Response progress */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            Response Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between mb-2">
            <span className="text-2xl font-bold text-foreground">{responseRate}%</span>
            <span className="text-sm text-muted-foreground">{responded.length} / {active.length} responded</span>
          </div>
          <Progress value={responseRate} className="h-2" />
        </CardContent>
      </Card>

      {/* Participant breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <StatusCard icon={CheckCircle2} label="Completed" count={responded.length} color="text-emerald-400" />
        <StatusCard icon={Clock} label="Waiting" count={invited.length} color="text-amber-400" />
        <StatusCard icon={Users} label="Active" count={active.filter(p => p.status === "active").length} color="text-blue-400" />
      </div>

      {/* Timeline / Key dates */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            Timeline
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <TimelineRow label="Created" date={project.created_at} />
          {project.launched_at && <TimelineRow label="Launched" date={project.launched_at} />}
          {project.due_date && <TimelineRow label="Due" date={project.due_date} highlight />}
          {project.completed_at && <TimelineRow label="Completed" date={project.completed_at} />}
        </CardContent>
      </Card>

      {/* Recent activity */}
      {messages.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {messages.slice(0, 5).map(msg => (
              <div key={msg.id} className="flex items-start gap-2 text-sm">
                <Badge variant="outline" className="text-xs shrink-0">{msg.message_type}</Badge>
                <p className="text-muted-foreground line-clamp-1 flex-1">{msg.body}</p>
                <span className="text-xs text-muted-foreground shrink-0">
                  {format(new Date(msg.created_at), "MMM d")}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatusCard({ icon: Icon, label, count, color }: { icon: React.ElementType; label: string; count: number; color: string }) {
  return (
    <Card>
      <CardContent className="pt-4 flex items-center gap-3">
        <Icon className={`w-5 h-5 ${color}`} />
        <div>
          <p className="text-lg font-bold text-foreground">{count}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function TimelineRow({ label, date, highlight }: { label: string; date: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className={highlight ? "text-primary font-medium" : "text-muted-foreground"}>{label}</span>
      <span className={highlight ? "text-primary" : "text-foreground"}>
        {format(new Date(date), "MMM d, yyyy")}
      </span>
    </div>
  );
}
