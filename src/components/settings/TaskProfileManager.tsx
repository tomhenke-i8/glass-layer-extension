import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Target, Plus, Trash2, Power, PowerOff, ChevronDown, ChevronUp, GripVertical, Globe, FileText, Pencil } from "lucide-react";
import { toast } from "sonner";

interface TaskProfile {
  id: string;
  name: string;
  description: string | null;
  trigger_type: string;
  domain_patterns: string[];
  content_patterns: string[];
  is_active: boolean;
  priority: number;
  profile_config: any;
  topic_cluster: string;
  definition_of_done: any[];
  trigger_count: number;
  last_triggered_at: string | null;
  created_at: string;
}

const TOPIC_CLUSTERS = [
  { key: "general", label: "General", icon: "📋" },
  { key: "research", label: "Research", icon: "🔍" },
  { key: "outreach", label: "Outreach", icon: "📨" },
  { key: "operations", label: "Operations", icon: "⚙️" },
  { key: "development", label: "Development", icon: "💻" },
  { key: "client_work", label: "Client Work", icon: "🤝" },
  { key: "competitive", label: "Competitive Intel", icon: "🏁" },
];

const SAMPLE_PROFILES = [
  {
    name: "Dev Session Tracker",
    description: "Track development progress and capture decisions across Lovable projects",
    trigger_type: "domain",
    domain_patterns: ["*.lovable.app", "lovable.dev"],
    topic_cluster: "development",
    profile_config: {
      goal: "Track development progress and capture decisions",
      captures: ["error_messages", "feature_names", "architectural_decisions"],
      actions: ["log_session_context", "detect_blockers", "suggest_knowledge_base_entry"],
      constraints: ["Don't capture auth tokens or secrets"],
      output: { destination: "shared_memory", source: "glassai-scribe", event_type: "dev_session" },
    },
  },
  {
    name: "Contact Capture",
    description: "Always capture first/last names and emails while browsing email and LinkedIn",
    trigger_type: "content",
    domain_patterns: ["mail.google.com", "*.linkedin.com"],
    content_patterns: ["first_name", "last_name", "email", "company"],
    topic_cluster: "outreach",
    profile_config: {
      goal: "Capture contact information for CRM enrichment",
      captures: ["names", "emails", "companies", "titles"],
      actions: ["extract_entities", "log_intent"],
      constraints: ["Business contacts only"],
      output: { destination: "shared_memory", source: "glassai-scribe", event_type: "extracted_entity" },
    },
  },
  {
    name: "Product Enhancement Notes",
    description: "Note product enhancements in articles and emails for the creative repository",
    trigger_type: "content",
    domain_patterns: [],
    content_patterns: ["product_enhancement", "feature_idea", "innovation"],
    topic_cluster: "research",
    profile_config: {
      goal: "Capture product enhancement ideas from any content",
      captures: ["feature_ideas", "product_improvements", "innovation_signals"],
      actions: ["extract_entities", "tag_for_review"],
      constraints: ["Focus on actionable insights"],
      output: { destination: "shared_memory", source: "glassai-scribe", event_type: "product_insight" },
    },
  },
];

function ProfileEditor({ profile, onSave, onCancel }: {
  profile: Partial<TaskProfile> | null;
  onSave: (data: any) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(profile?.name || "");
  const [description, setDescription] = useState(profile?.description || "");
  const [triggerType, setTriggerType] = useState(profile?.trigger_type || "domain");
  const [domainPatterns, setDomainPatterns] = useState((profile?.domain_patterns || []).join(", "));
  const [contentPatterns, setContentPatterns] = useState((profile?.content_patterns || []).join(", "));
  const [topicCluster, setTopicCluster] = useState(profile?.topic_cluster || "general");
  const [priority, setPriority] = useState(profile?.priority || 5);
  const [goal, setGoal] = useState(profile?.profile_config?.goal || "");
  const [captures, setCaptures] = useState((profile?.profile_config?.captures || []).join(", "));
  const [constraints, setConstraints] = useState((profile?.profile_config?.constraints || []).join(", "));

  const handleSubmit = () => {
    if (!name.trim()) { toast.error("Name is required"); return; }
    onSave({
      name: name.trim(),
      description: description.trim() || null,
      trigger_type: triggerType,
      domain_patterns: domainPatterns.split(",").map(s => s.trim()).filter(Boolean),
      content_patterns: contentPatterns.split(",").map(s => s.trim()).filter(Boolean),
      topic_cluster: topicCluster,
      priority,
      profile_config: {
        goal: goal.trim(),
        captures: captures.split(",").map(s => s.trim()).filter(Boolean),
        constraints: constraints.split(",").map(s => s.trim()).filter(Boolean),
        output: profile?.profile_config?.output || { destination: "shared_memory", source: "glassai-scribe", event_type: "observation" },
      },
    });
  };

  return (
    <div className="rounded-xl border border-primary/30 bg-primary/5 p-5 space-y-4 animate-in fade-in duration-200">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1 block">Name</label>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Profile name"
            className="w-full px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
        </div>
        <div>
          <label className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1 block">Topic</label>
          <select value={topicCluster} onChange={e => setTopicCluster(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40">
            {TOPIC_CLUSTERS.map(t => <option key={t.key} value={t.key}>{t.icon} {t.label}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1 block">Description</label>
        <input value={description} onChange={e => setDescription(e.target.value)} placeholder="What this profile does"
          className="w-full px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1 block">Trigger Type</label>
          <div className="flex gap-2">
            {["domain", "content", "always"].map(t => (
              <button key={t} onClick={() => setTriggerType(t)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${triggerType === t ? "bg-primary/20 text-primary border border-primary/30" : "bg-secondary/40 text-muted-foreground"}`}>
                {t}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1 block">Priority (1=highest)</label>
          <input type="number" min={1} max={10} value={priority} onChange={e => setPriority(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
        </div>
      </div>

      {triggerType !== "always" && (
        <div>
          <label className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1 block flex items-center gap-1">
            <Globe className="w-3 h-3" /> Domain Patterns (comma-separated)
          </label>
          <input value={domainPatterns} onChange={e => setDomainPatterns(e.target.value)} placeholder="*.example.com, mail.google.com"
            className="w-full px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
        </div>
      )}

      {(triggerType === "content" || triggerType === "always") && (
        <div>
          <label className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1 block flex items-center gap-1">
            <FileText className="w-3 h-3" /> Content Patterns (comma-separated)
          </label>
          <input value={contentPatterns} onChange={e => setContentPatterns(e.target.value)} placeholder="first_name, email, product_enhancement"
            className="w-full px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
        </div>
      )}

      <div>
        <label className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1 block">Goal (Frozen Prompt)</label>
        <textarea value={goal} onChange={e => setGoal(e.target.value)} placeholder="Describe what Glass AI should do when this profile activates"
          rows={2} className="w-full px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none" />
      </div>

      <div>
        <label className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1 block">Captures (comma-separated)</label>
        <input value={captures} onChange={e => setCaptures(e.target.value)} placeholder="names, emails, error_messages"
          className="w-full px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
      </div>

      <div>
        <label className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1 block">Constraints (comma-separated)</label>
        <input value={constraints} onChange={e => setConstraints(e.target.value)} placeholder="Business contacts only, No PII"
          className="w-full px-3 py-2 rounded-lg bg-secondary/60 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
      </div>

      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="px-4 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground transition-colors">Cancel</button>
        <button onClick={handleSubmit} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
          {profile?.id ? "Update" : "Create"} Profile
        </button>
      </div>
    </div>
  );
}

export default function TaskProfileManager() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<TaskProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null); // profile id or "new"
  const [expandedCluster, setExpandedCluster] = useState<string | null>(null);

  useEffect(() => { if (user) loadProfiles(); }, [user]);

  const loadProfiles = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("browser_task_profiles" as any)
      .select("*")
      .eq("user_id", user!.id)
      .order("priority", { ascending: true });
    if (!error && data) setProfiles(data as any);
    setLoading(false);
  };

  const saveProfile = async (profileData: any) => {
    if (!user) return;
    if (editing && editing !== "new") {
      const { error } = await supabase.from("browser_task_profiles" as any)
        .update(profileData).eq("id", editing);
      if (error) { toast.error("Failed to update: " + error.message); return; }
      toast.success("Profile updated");
    } else {
      const { error } = await supabase.from("browser_task_profiles" as any)
        .insert({ ...profileData, user_id: user.id });
      if (error) { toast.error("Failed to create: " + error.message); return; }
      toast.success("Profile created");
    }
    setEditing(null);
    loadProfiles();
  };

  const deleteProfile = async (id: string) => {
    const { error } = await supabase.from("browser_task_profiles" as any).delete().eq("id", id);
    if (error) { toast.error("Failed to delete"); return; }
    toast.success("Profile deleted");
    loadProfiles();
  };

  const toggleActive = async (id: string, current: boolean) => {
    await supabase.from("browser_task_profiles" as any).update({ is_active: !current }).eq("id", id);
    loadProfiles();
  };

  const addSample = async (sample: typeof SAMPLE_PROFILES[0]) => {
    if (!user) return;
    const { error } = await supabase.from("browser_task_profiles" as any).insert({
      ...sample, user_id: user.id, is_active: true, priority: 5,
      content_patterns: sample.content_patterns || [],
      definition_of_done: [],
    });
    if (error) { toast.error("Failed to add: " + error.message); return; }
    toast.success(`Added "${sample.name}"`);
    loadProfiles();
  };

  // Group by cluster
  const grouped = profiles.reduce<Record<string, TaskProfile[]>>((acc, p) => {
    const cluster = p.topic_cluster || "general";
    if (!acc[cluster]) acc[cluster] = [];
    acc[cluster].push(p);
    return acc;
  }, {});

  const clusterInfo = (key: string) => TOPIC_CLUSTERS.find(t => t.key === key) || { key, label: key, icon: "📋" };

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Task Profiles</h3>
          <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
            {profiles.filter(p => p.is_active).length} active
          </span>
        </div>
        <button onClick={() => setEditing("new")}
          className="text-[11px] text-primary hover:text-primary/80 flex items-center gap-1 transition-colors">
          <Plus className="w-3 h-3" /> New Profile
        </button>
      </div>

      <p className="text-[11px] text-muted-foreground mb-4">
        Context-aware instruction sets that activate based on domain, content type, or always-on rules. Each profile is a "frozen prompt" — stable instructions Glass AI follows when the trigger matches.
      </p>

      {editing === "new" && (
        <ProfileEditor profile={null} onSave={saveProfile} onCancel={() => setEditing(null)} />
      )}

      {loading ? (
        <p className="text-xs text-muted-foreground py-4 text-center">Loading…</p>
      ) : profiles.length === 0 && editing !== "new" ? (
        <div className="text-center py-6">
          <p className="text-xs text-muted-foreground mb-3">No task profiles yet. Start with a template:</p>
          <div className="space-y-2">
            {SAMPLE_PROFILES.map((s, i) => (
              <button key={i} onClick={() => addSample(s)}
                className="w-full text-left p-3 rounded-lg border border-border bg-secondary/20 hover:border-primary/30 hover:bg-primary/5 transition-all">
                <p className="text-sm font-medium text-foreground">{s.name}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{s.description}</p>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {Object.entries(grouped).map(([cluster, items]) => {
            const info = clusterInfo(cluster);
            const isExpanded = expandedCluster === cluster || Object.keys(grouped).length <= 2;
            return (
              <div key={cluster}>
                <button onClick={() => setExpandedCluster(isExpanded ? null : cluster)}
                  className="flex items-center gap-2 w-full text-left py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors">
                  <span>{info.icon}</span>
                  <span>{info.label}</span>
                  <span className="text-[10px] text-muted-foreground/60">({items.length})</span>
                  {Object.keys(grouped).length > 2 && (isExpanded ? <ChevronUp className="w-3 h-3 ml-auto" /> : <ChevronDown className="w-3 h-3 ml-auto" />)}
                </button>
                {isExpanded && (
                  <div className="space-y-2 ml-1 mt-1">
                    {items.map(p => (
                      <div key={p.id}>
                        {editing === p.id ? (
                          <ProfileEditor profile={p} onSave={saveProfile} onCancel={() => setEditing(null)} />
                        ) : (
                          <div className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${p.is_active ? "border-primary/20 bg-primary/5" : "border-border bg-secondary/20 opacity-60"}`}>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-foreground">{p.name}</span>
                                <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium ${p.trigger_type === "domain" ? "bg-blue-500/10 text-blue-400" : p.trigger_type === "content" ? "bg-amber-500/10 text-amber-400" : "bg-green-500/10 text-green-400"}`}>
                                  {p.trigger_type}
                                </span>
                                {p.trigger_count > 0 && (
                                  <span className="text-[9px] text-muted-foreground">{p.trigger_count} triggers</span>
                                )}
                              </div>
                              {p.description && <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{p.description}</p>}
                              {p.domain_patterns.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {p.domain_patterns.slice(0, 3).map((d, i) => (
                                    <span key={i} className="text-[9px] bg-secondary px-1.5 py-0.5 rounded text-muted-foreground">{d}</span>
                                  ))}
                                  {p.domain_patterns.length > 3 && <span className="text-[9px] text-muted-foreground">+{p.domain_patterns.length - 3}</span>}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button onClick={() => setEditing(p.id)} className="p-1.5 rounded-lg hover:bg-secondary/50 text-muted-foreground hover:text-foreground transition-colors">
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => toggleActive(p.id, p.is_active)} className="p-1.5 rounded-lg hover:bg-secondary/50 transition-colors"
                                title={p.is_active ? "Deactivate" : "Activate"}>
                                {p.is_active ? <Power className="w-3.5 h-3.5 text-primary" /> : <PowerOff className="w-3.5 h-3.5 text-muted-foreground" />}
                              </button>
                              <button onClick={() => deleteProfile(p.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Quick-add templates when profiles exist */}
          {profiles.length > 0 && profiles.length < 10 && editing !== "new" && (
            <div className="pt-2 border-t border-border/50">
              <p className="text-[10px] text-muted-foreground mb-2">Quick-add templates:</p>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_PROFILES.filter(s => !profiles.some(p => p.name === s.name)).map((s, i) => (
                  <button key={i} onClick={() => addSample(s)}
                    className="text-[10px] px-2.5 py-1 rounded-lg border border-border bg-secondary/20 hover:border-primary/30 text-muted-foreground hover:text-primary transition-colors">
                    + {s.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
