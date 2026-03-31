import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Upload, ChevronRight, ChevronLeft, Eye, Sparkles, Shield, Check, X, Plus, Loader2 } from "lucide-react";

const CATEGORIES = ["Sales", "Email", "Productivity", "Finance", "Social", "Research", "Maintenance"];

const STEP_LABELS = ["Details", "Agent Steps", "Pricing", "Preview & Submit"];

interface Step {
  action_type: string;
  description: string;
  consent_required: boolean;
}

interface PublishAgentWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPublished: () => void;
}

export default function PublishAgentWizard({ open, onOpenChange, onPublished }: PublishAgentWizardProps) {
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [publishing, setPublishing] = useState(false);

  // Step 1: Details
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Productivity");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);

  // Step 2: Agent steps
  const [agentSteps, setAgentSteps] = useState<Step[]>([
    { action_type: "research", description: "", consent_required: false },
  ]);

  // Step 3: Pricing
  const [priceCents, setPriceCents] = useState(0);
  const [features, setFeatures] = useState("");
  const [targetAudience, setTargetAudience] = useState("");

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !tags.includes(t) && tags.length < 8) {
      setTags([...tags, t]);
      setTagInput("");
    }
  };

  const removeTag = (tag: string) => setTags(tags.filter(t => t !== tag));

  const addStep = () => {
    if (agentSteps.length < 10) {
      setAgentSteps([...agentSteps, { action_type: "analyze", description: "", consent_required: false }]);
    }
  };

  const updateStep = (idx: number, field: keyof Step, value: any) => {
    const updated = [...agentSteps];
    (updated[idx] as any)[field] = value;
    setAgentSteps(updated);
  };

  const removeStep = (idx: number) => {
    if (agentSteps.length > 1) {
      setAgentSteps(agentSteps.filter((_, i) => i !== idx));
    }
  };

  const canProceed = () => {
    if (step === 0) return title.length >= 3 && description.length >= 10;
    if (step === 1) return agentSteps.every(s => s.description.length >= 5);
    if (step === 2) return true; // pricing is optional
    return true;
  };

  const handleSubmit = async () => {
    if (!user) return;
    setPublishing(true);
    try {
      const { error } = await supabase.from("marketplace_agents").insert([{
        creator_id: user.id,
        title,
        description,
        short_description: description.slice(0, 100),
        category,
        template_json: { steps: agentSteps, features: features.split("\n").filter(Boolean), target_audience: targetAudience } as any,
        is_published: false,
        is_verified: false,
        price_cents: priceCents,
        tags,
      }]);
      if (error) throw error;
      toast.success("Agent submitted for review! We'll notify you once it's approved.", { duration: 5000 });
      onOpenChange(false);
      resetForm();
      onPublished();
    } catch (e: any) {
      toast.error(e.message || "Submission failed");
    } finally {
      setPublishing(false);
    }
  };

  const resetForm = () => {
    setStep(0);
    setTitle("");
    setDescription("");
    setCategory("Productivity");
    setTags([]);
    setTagInput("");
    setAgentSteps([{ action_type: "research", description: "", consent_required: false }]);
    setPriceCents(0);
    setFeatures("");
    setTargetAudience("");
  };

  const ACTION_TYPES = [
    { value: "research", label: "Research" },
    { value: "web_scrape", label: "Web Scrape" },
    { value: "analyze", label: "Analyze" },
    { value: "compose", label: "Compose" },
    { value: "email_send", label: "Send Email" },
    { value: "email_scan", label: "Scan Email" },
    { value: "validate_email", label: "Validate Email" },
    { value: "crm_create", label: "Add to CRM" },
    { value: "summarize", label: "Summarize" },
    { value: "provision", label: "Provision" },
    { value: "configure", label: "Configure" },
    { value: "extract", label: "Extract Data" },
    { value: "organize", label: "Organize" },
    { value: "report", label: "Generate Report" },
    { value: "alert", label: "Send Alert" },
    { value: "deliver", label: "Deliver" },
  ];

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) resetForm(); onOpenChange(v); }}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-primary" /> Submit Agent to Marketplace
          </DialogTitle>
          <DialogDescription>
            Create an agent template for the community. Submissions are reviewed before publishing.
          </DialogDescription>
        </DialogHeader>

        {/* Step indicators */}
        <div className="flex items-center gap-2 py-2">
          {STEP_LABELS.map((label, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                i === step ? "bg-primary text-primary-foreground" :
                i < step ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
              }`}>
                {i < step ? <Check className="h-3 w-3" /> : <span>{i + 1}</span>}
                <span className="hidden sm:inline">{label}</span>
              </div>
              {i < STEP_LABELS.length - 1 && <ChevronRight className="h-3 w-3 text-muted-foreground" />}
            </div>
          ))}
        </div>

        {/* Step 1: Details */}
        {step === 0 && (
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium">Agent Name *</label>
              <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Lead Prospector Pro" maxLength={60} />
              <p className="text-xs text-muted-foreground mt-1">{title.length}/60 characters</p>
            </div>
            <div>
              <label className="text-sm font-medium">Description *</label>
              <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe what your agent does, what problem it solves, and who it's for..." rows={4} maxLength={500} />
              <p className="text-xs text-muted-foreground mt-1">{description.length}/500 characters</p>
            </div>
            <div>
              <label className="text-sm font-medium">Category</label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Tags (up to 8)</label>
              <div className="flex gap-2 mt-1">
                <Input
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  placeholder="Add a tag..."
                  onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addTag())}
                  className="flex-1"
                />
                <Button type="button" variant="outline" size="sm" onClick={addTag} disabled={!tagInput.trim()}>Add</Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {tags.map(tag => (
                    <Badge key={tag} variant="secondary" className="text-xs gap-1">
                      {tag}
                      <X className="h-3 w-3 cursor-pointer" onClick={() => removeTag(tag)} />
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 2: Agent Steps */}
        {step === 1 && (
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Define the steps your agent will execute. Mark steps that modify external systems as requiring consent.
            </p>
            {agentSteps.map((s, idx) => (
              <Card key={idx} className="border-dashed">
                <CardContent className="p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">Step {idx + 1}</span>
                    {agentSteps.length > 1 && (
                      <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => removeStep(idx)}>
                        <X className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-muted-foreground">Action Type</label>
                      <Select value={s.action_type} onValueChange={v => updateStep(idx, "action_type", v)}>
                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {ACTION_TYPES.map(a => (
                            <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-end gap-2">
                      <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={s.consent_required}
                          onChange={e => updateStep(idx, "consent_required", e.target.checked)}
                          className="rounded"
                        />
                        <Shield className="h-3 w-3 text-destructive" />
                        Requires consent
                      </label>
                    </div>
                  </div>
                  <Input
                    value={s.description}
                    onChange={e => updateStep(idx, "description", e.target.value)}
                    placeholder="Describe what this step does..."
                    className="text-sm"
                  />
                </CardContent>
              </Card>
            ))}
            <Button variant="outline" size="sm" onClick={addStep} disabled={agentSteps.length >= 10} className="w-full">
              <Plus className="h-3 w-3 mr-1" /> Add Step ({agentSteps.length}/10)
            </Button>
          </div>
        )}

        {/* Step 3: Pricing */}
        {step === 2 && (
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Set your price and describe what makes your agent valuable. Free agents get more installs, but great agents earn great creators money.
            </p>
            <div>
              <label className="text-sm font-medium">Price (USD)</label>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-sm text-muted-foreground">$</span>
                <Input
                  type="number"
                  min={0}
                  step={1}
                  value={priceCents === 0 ? "" : (priceCents / 100).toFixed(2)}
                  onChange={e => setPriceCents(Math.round(parseFloat(e.target.value || "0") * 100))}
                  placeholder="0.00 (free)"
                  className="max-w-[140px]"
                />
                {priceCents === 0 && <Badge variant="secondary" className="text-xs">Free</Badge>}
              </div>
              {priceCents > 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  You earn ${((priceCents * 0.75) / 100).toFixed(2)} per install (75% revenue share)
                </p>
              )}
            </div>
            <div>
              <label className="text-sm font-medium">Key Features & Benefits</label>
              <Textarea
                value={features}
                onChange={e => setFeatures(e.target.value)}
                placeholder={"One feature per line, e.g.:\nAutomates LinkedIn outreach\nPersonalizes every message\nTracks response rates"}
                rows={4}
              />
              <p className="text-xs text-muted-foreground mt-1">These appear on your agent's listing page</p>
            </div>
            <div>
              <label className="text-sm font-medium">Who is this for?</label>
              <Input
                value={targetAudience}
                onChange={e => setTargetAudience(e.target.value)}
                placeholder="e.g. Sales teams, solopreneurs, parents..."
              />
            </div>
          </div>
        )}

        {/* Step 4: Preview */}
        {step === 3 && (
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-2 text-sm font-medium text-primary">
              <Eye className="h-4 w-4" /> Preview — this is how your agent will appear
            </div>
            <Card>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold">{title}</h3>
                    <Badge variant="outline" className="text-xs mt-1">{category}</Badge>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    <Sparkles className="h-3 w-3 mr-1" /> Pending Review
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{description}</p>
                {priceCents > 0 && (
                  <div className="border-t pt-2 mt-2">
                    <p className="text-xs font-medium">Price: ${(priceCents / 100).toFixed(2)}</p>
                    {targetAudience && <p className="text-xs text-muted-foreground">For: {targetAudience}</p>}
                    {features && (
                      <ul className="mt-1 space-y-0.5">
                        {features.split("\n").filter(Boolean).map((f, i) => (
                          <li key={i} className="text-xs text-muted-foreground flex items-center gap-1">
                            <Check className="h-2.5 w-2.5 text-primary" /> {f}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {tags.map(t => <Badge key={t} variant="outline" className="text-xs">{t}</Badge>)}
                  </div>
                )}
                <div className="border-t pt-3">
                  <p className="text-xs font-medium mb-2">{agentSteps.length} Steps:</p>
                  <ol className="space-y-1.5">
                    {agentSteps.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs">
                        <span className="bg-muted rounded-full h-5 w-5 flex items-center justify-center flex-shrink-0 text-muted-foreground">{i + 1}</span>
                        <span className="flex-1">{s.description}</span>
                        {s.consent_required && <Shield className="h-3 w-3 text-destructive flex-shrink-0 mt-0.5" />}
                      </li>
                    ))}
                  </ol>
                </div>
              </CardContent>
            </Card>
            <div className="bg-muted/50 rounded-lg p-3 text-xs text-muted-foreground flex items-start gap-2">
              <Shield className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
              <span>
                Your agent will be reviewed by the Glass AI team before appearing in the marketplace. 
                This typically takes 24-48 hours. You'll receive a notification when it's approved.
              </span>
            </div>
          </div>
        )}

        <DialogFooter className="flex justify-between sm:justify-between">
          <div>
            {step > 0 && (
              <Button variant="outline" onClick={() => setStep(step - 1)}>
                <ChevronLeft className="h-4 w-4 mr-1" /> Back
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => { resetForm(); onOpenChange(false); }}>Cancel</Button>
            {step < 3 ? (
              <Button onClick={() => setStep(step + 1)} disabled={!canProceed()}>
                Next <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={publishing}>
                {publishing ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Upload className="h-4 w-4 mr-1" />}
                {publishing ? "Submitting..." : "Submit for Review"}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
