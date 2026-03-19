import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Heart, Calendar, ClipboardList, Megaphone, Sparkles } from "lucide-react";
import { useProjects } from "@/hooks/useProjects";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const PROJECT_TYPES = [
  { value: "tribute", label: "Tribute / Memory Book", icon: Heart, description: "Collect memories from loved ones" },
  { value: "event", label: "Event", icon: Calendar, description: "Plan and coordinate an event" },
  { value: "survey", label: "Survey / Q&A", icon: ClipboardList, description: "Gather responses and feedback" },
  { value: "outreach", label: "Outreach Campaign", icon: Megaphone, description: "Reach and engage contacts" },
  { value: "custom", label: "Custom Project", icon: Sparkles, description: "Start from scratch" },
];

export default function CreateProjectDialog() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("tribute");
  const [creating, setCreating] = useState(false);
  const { createProject } = useProjects();
  const navigate = useNavigate();

  const handleCreate = async () => {
    if (!title.trim()) return;
    setCreating(true);
    try {
      const project = await createProject.mutateAsync({
        title: title.trim(),
        description: description.trim() || null,
        project_type: type,
      });
      toast.success("Project created!");
      setOpen(false);
      setTitle(""); setDescription(""); setType("tribute");
      navigate(`/projects/${project.id}`);
    } catch {
      toast.error("Failed to create project");
    } finally {
      setCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-1.5">
          <Plus className="w-4 h-4" /> New Project
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create a New Project</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Type selector */}
          <div className="grid grid-cols-1 gap-2">
            {PROJECT_TYPES.map(pt => {
              const Icon = pt.icon;
              const selected = type === pt.value;
              return (
                <button
                  key={pt.value}
                  onClick={() => setType(pt.value)}
                  className={`flex items-center gap-3 p-3 rounded-lg border text-left transition-all ${
                    selected
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  <div className={`p-2 rounded-md ${selected ? "bg-primary/10" : "bg-muted"}`}>
                    <Icon className={`w-4 h-4 ${selected ? "text-primary" : "text-muted-foreground"}`} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{pt.label}</p>
                    <p className="text-xs text-muted-foreground">{pt.description}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div>
            <Label>Project Name *</Label>
            <Input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g., Mom's 60th Birthday Tribute"
            />
          </div>

          <div>
            <Label>Description</Label>
            <Textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="What's this project about?"
              rows={2}
            />
          </div>

          <Button onClick={handleCreate} disabled={creating || !title.trim()} className="w-full">
            {creating ? "Creating..." : "Create Project"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
