import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, Circle, Plus, Trash2, ChevronDown, ChevronUp, Loader2, Sparkles } from "lucide-react";
import { useLaunchTasks, LaunchTask } from "@/hooks/useLaunchTasks";
import { cn } from "@/lib/utils";

const CATEGORY_COLORS: Record<string, string> = {
  critical: "bg-destructive/10 text-destructive",
  website: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  email: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  marketing: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  product: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  legal: "bg-red-500/10 text-red-600 dark:text-red-400",
  billing: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
  docs: "bg-muted text-muted-foreground",
  general: "bg-muted text-muted-foreground",
};

const PRIORITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };

export default function DynamicLaunchChecklist() {
  const { tasks, loading, addTask, toggleTask, deleteTask, seedDefaultTasks, doneCount, totalCount, progress } = useLaunchTasks();
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("general");
  const [newPriority, setNewPriority] = useState("medium");
  const [showCompleted, setShowCompleted] = useState(false);
  const [filter, setFilter] = useState<string>("all");

  const handleAdd = async () => {
    if (!newTitle.trim()) return;
    await addTask(newTitle.trim(), newCategory, newPriority);
    setNewTitle("");
  };

  if (loading) {
    return (
      <Card className="p-8 flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-primary mr-2" />
        <span className="text-muted-foreground">Loading checklist...</span>
      </Card>
    );
  }

  if (tasks.length === 0) {
    return (
      <Card className="p-8 text-center space-y-4">
        <Sparkles className="w-8 h-8 text-primary mx-auto" />
        <div>
          <h3 className="font-semibold text-foreground">No tasks yet</h3>
          <p className="text-sm text-muted-foreground mt-1">Load the pre-launch checklist to get started.</p>
        </div>
        <Button onClick={seedDefaultTasks} className="gap-2">
          <Sparkles className="w-4 h-4" />
          Load Pre-Launch Checklist
        </Button>
      </Card>
    );
  }

  const categories = [...new Set(tasks.map(t => t.category))];
  const pendingTasks = tasks
    .filter(t => !t.is_done)
    .filter(t => filter === "all" || t.category === filter)
    .sort((a, b) => (PRIORITY_ORDER[a.priority as keyof typeof PRIORITY_ORDER] ?? 2) - (PRIORITY_ORDER[b.priority as keyof typeof PRIORITY_ORDER] ?? 2));
  const completedTasks = tasks
    .filter(t => t.is_done)
    .filter(t => filter === "all" || t.category === filter)
    .sort((a, b) => new Date(b.done_at || b.updated_at).getTime() - new Date(a.done_at || a.updated_at).getTime());

  return (
    <div className="space-y-4">
      {/* Progress bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground font-medium">Launch Progress</span>
          <span className="font-semibold text-foreground">{doneCount}/{totalCount} ({progress}%)</span>
        </div>
        <Progress value={progress} className="h-3" />
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2 flex-wrap">
        <Badge
          variant={filter === "all" ? "default" : "outline"}
          className="cursor-pointer"
          onClick={() => setFilter("all")}
        >
          All ({tasks.length})
        </Badge>
        {categories.map(cat => (
          <Badge
            key={cat}
            variant={filter === cat ? "default" : "outline"}
            className={cn("cursor-pointer", filter !== cat && CATEGORY_COLORS[cat])}
            onClick={() => setFilter(filter === cat ? "all" : cat)}
          >
            {cat} ({tasks.filter(t => t.category === cat).length})
          </Badge>
        ))}
      </div>

      {/* Add task */}
      <Card className="p-3">
        <div className="flex gap-2">
          <Input
            placeholder="Add a task..."
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleAdd()}
            className="flex-1"
          />
          <Select value={newCategory} onValueChange={setNewCategory}>
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["general", "website", "email", "marketing", "product", "legal", "billing", "docs"].map(c => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={newPriority} onValueChange={setNewPriority}>
            <SelectTrigger className="w-[100px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["critical", "high", "medium", "low"].map(p => (
                <SelectItem key={p} value={p}>{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={handleAdd} size="icon" variant="outline">
            <Plus className="w-4 h-4" />
          </Button>
        </div>
      </Card>

      {/* Pending tasks */}
      <Card className="p-4">
        <div className="space-y-1">
          {pendingTasks.map(task => (
            <TaskRow key={task.id} task={task} onToggle={toggleTask} onDelete={deleteTask} />
          ))}
          {pendingTasks.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              {filter === "all" ? "🎉 All tasks complete!" : "No pending tasks in this category."}
            </p>
          )}
        </div>
      </Card>

      {/* Completed tasks (collapsible) */}
      {completedTasks.length > 0 && (
        <div>
          <button
            onClick={() => setShowCompleted(!showCompleted)}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-2"
          >
            {showCompleted ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            {completedTasks.length} completed
          </button>
          {showCompleted && (
            <Card className="p-4">
              <div className="space-y-1">
                {completedTasks.map(task => (
                  <TaskRow key={task.id} task={task} onToggle={toggleTask} onDelete={deleteTask} />
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

function TaskRow({ task, onToggle, onDelete }: { task: LaunchTask; onToggle: (id: string, done: boolean) => void; onDelete: (id: string) => void }) {
  return (
    <div className="flex items-center gap-3 py-1.5 group">
      <button onClick={() => onToggle(task.id, task.is_done)} className="shrink-0">
        {task.is_done
          ? <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          : <Circle className={cn("w-5 h-5", task.priority === "critical" ? "text-destructive" : "text-muted-foreground/40")} />
        }
      </button>
      <div className="flex-1 min-w-0">
        <span className={cn(
          "text-sm transition-all duration-300",
          task.is_done ? "text-muted-foreground line-through" : "text-foreground"
        )}>
          {task.title}
        </span>
        {task.notes && (
          <span className="text-xs text-muted-foreground ml-2">— {task.notes}</span>
        )}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <Badge variant="outline" className={cn("text-[10px] px-1.5 py-0", CATEGORY_COLORS[task.category])}>
          {task.category}
        </Badge>
        {task.priority === "critical" && !task.is_done && (
          <Badge variant="destructive" className="text-[10px] px-1.5 py-0">critical</Badge>
        )}
        {task.priority === "high" && !task.is_done && (
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-amber-500 text-amber-500">high</Badge>
        )}
        <button onClick={() => onDelete(task.id)} className="opacity-0 group-hover:opacity-100 transition-opacity">
          <Trash2 className="w-3.5 h-3.5 text-muted-foreground hover:text-destructive" />
        </button>
      </div>
    </div>
  );
}
