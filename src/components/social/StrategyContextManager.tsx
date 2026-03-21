/**
 * StrategyContextManager — CRUD UI for reusable strategy contexts / personas.
 * Supports file upload (drag-drop, paste, click), text input, save/delete.
 */
import { useState, useRef, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import {
  Plus, Trash2, Save, Upload, FileText, Loader2, ChevronDown, ChevronUp,
  Check, X, Paperclip, FolderOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";

const BUCKET = "context-files";

export interface StrategyContext {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  context_text: string;
  file_paths: string[];
  tags: string[];
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

interface Props {
  /** Currently selected context id */
  selectedId?: string | null;
  /** Called when the user selects a context */
  onSelect?: (ctx: StrategyContext | null) => void;
  /** Compact mode — just selector, no full CRUD */
  compact?: boolean;
}

export default function StrategyContextManager({ selectedId, onSelect, compact }: Props) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  const [isCreating, setIsCreating] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [contextText, setContextText] = useState("");
  const [tags, setTags] = useState("");
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const queryKey = ["strategy_contexts", user?.id];

  const { data: contexts = [], isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("strategy_contexts")
        .select("*")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data as StrategyContext[];
    },
    enabled: !!user,
  });

  const uploadFiles = async (files: File[]): Promise<string[]> => {
    if (!user || files.length === 0) return [];
    const paths: string[] = [];
    for (const f of files) {
      const safeName = f.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${user.id}/${Date.now()}-${safeName}`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, f, { upsert: false });
      if (error) throw error;
      paths.push(path);
    }
    return paths;
  };

  const extractText = async (file: File): Promise<string> => {
    if (file.type.startsWith("text/") || file.name.endsWith(".md") || file.name.endsWith(".txt") || file.name.endsWith(".csv") || file.name.endsWith(".json")) {
      return file.text();
    }
    // For non-text files, note the filename for context
    return `[Uploaded file: ${file.name} (${(file.size / 1024).toFixed(1)} KB)]`;
  };

  const createContext = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated");
      setUploading(true);

      // Extract text from files
      let combinedText = contextText;
      for (const f of pendingFiles) {
        const extracted = await extractText(f);
        combinedText += `\n\n--- ${f.name} ---\n${extracted}`;
      }

      // Upload files to storage
      const filePaths = await uploadFiles(pendingFiles);

      const tagArray = tags.split(",").map(t => t.trim()).filter(Boolean);

      const { error } = await supabase.from("strategy_contexts").insert({
        user_id: user.id,
        name: name.trim(),
        description: description.trim() || null,
        context_text: combinedText,
        file_paths: filePaths,
        tags: tagArray,
        is_default: contexts.length === 0,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey });
      resetForm();
      toast({ title: "Context saved", description: `"${name}" is ready to use.` });
    },
    onError: (err: any) => {
      toast({ title: "Save failed", description: err.message, variant: "destructive" });
    },
    onSettled: () => setUploading(false),
  });

  const deleteContext = useMutation({
    mutationFn: async (ctx: StrategyContext) => {
      // Delete storage files
      if (ctx.file_paths?.length) {
        await supabase.storage.from(BUCKET).remove(ctx.file_paths);
      }
      const { error } = await supabase.from("strategy_contexts").delete().eq("id", ctx.id);
      if (error) throw error;
    },
    onSuccess: (_, ctx) => {
      qc.invalidateQueries({ queryKey });
      if (selectedId === ctx.id) onSelect?.(null);
      toast({ title: "Context deleted" });
    },
  });

  const setDefault = useMutation({
    mutationFn: async (ctxId: string) => {
      if (!user) return;
      // Unset all defaults first
      await supabase.from("strategy_contexts").update({ is_default: false }).eq("user_id", user.id);
      await supabase.from("strategy_contexts").update({ is_default: true }).eq("id", ctxId);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey }),
  });

  const resetForm = () => {
    setIsCreating(false);
    setName("");
    setDescription("");
    setContextText("");
    setTags("");
    setPendingFiles([]);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    setPendingFiles(prev => [...prev, ...files]);
  }, []);

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const files = Array.from(e.clipboardData.files);
    if (files.length) {
      e.preventDefault();
      setPendingFiles(prev => [...prev, ...files]);
    }
  }, []);

  // ── Compact selector mode ──
  if (compact) {
    return (
      <div className="space-y-2">
        <label className="text-xs font-medium text-muted-foreground">Strategy Context</label>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => onSelect?.(null)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium transition-all border",
              !selectedId
                ? "bg-primary/15 border-primary/40 text-primary"
                : "bg-secondary/40 border-border/50 text-muted-foreground hover:text-foreground hover:bg-secondary/60"
            )}
          >
            Default (Built-in)
          </button>
          {contexts.map(ctx => (
            <button
              key={ctx.id}
              onClick={() => onSelect?.(ctx)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium transition-all border",
                selectedId === ctx.id
                  ? "bg-primary/15 border-primary/40 text-primary"
                  : "bg-secondary/40 border-border/50 text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              )}
            >
              {ctx.name}
              {ctx.is_default && <span className="ml-1 text-[10px] opacity-60">★</span>}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ── Full manager ──
  return (
    <div className="space-y-4">
      {/* Existing contexts */}
      {contexts.map(ctx => (
        <Card key={ctx.id} className={cn("border transition-colors", selectedId === ctx.id ? "border-primary/40 bg-primary/5" : "border-border/60")}>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => onSelect?.(ctx)}
                className="flex-1 text-left flex items-center gap-2 min-w-0"
              >
                <FolderOpen className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-sm font-medium text-foreground truncate">{ctx.name}</span>
                {ctx.is_default && <Badge variant="outline" className="text-[10px] shrink-0">Default</Badge>}
                {ctx.tags?.map(t => (
                  <Badge key={t} variant="secondary" className="text-[10px] shrink-0">{t}</Badge>
                ))}
              </button>
              <div className="flex items-center gap-1 shrink-0">
                {selectedId === ctx.id && <Check className="h-3.5 w-3.5 text-primary" />}
                {!ctx.is_default && (
                  <Button variant="ghost" size="sm" onClick={() => setDefault.mutate(ctx.id)} className="h-7 text-[10px] text-muted-foreground">
                    Set default
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => setExpandedId(expandedId === ctx.id ? null : ctx.id)} className="h-7 w-7 p-0">
                  {expandedId === ctx.id ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => deleteContext.mutate(ctx)} className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            {ctx.description && <p className="text-xs text-muted-foreground mt-1 ml-6">{ctx.description}</p>}
            {expandedId === ctx.id && (
              <div className="mt-3 ml-6 space-y-2">
                <div className="bg-secondary/40 rounded-lg p-3 text-xs text-muted-foreground max-h-48 overflow-y-auto whitespace-pre-wrap">
                  {ctx.context_text || "(no text content)"}
                </div>
                {ctx.file_paths?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {ctx.file_paths.map((fp, i) => (
                      <Badge key={i} variant="outline" className="text-[10px] gap-1">
                        <Paperclip className="h-2.5 w-2.5" />
                        {fp.split("/").pop()}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      ))}

      {isLoading && <p className="text-sm text-muted-foreground text-center py-4">Loading...</p>}

      {/* Create new context */}
      {!isCreating ? (
        <Button variant="outline" className="w-full gap-2" onClick={() => setIsCreating(true)}>
          <Plus className="h-4 w-4" /> Create New Context
        </Button>
      ) : (
        <Card className="border-primary/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">New Strategy Context</CardTitle>
            <CardDescription>
              Add text, upload documents, or both. This context will be available to the Strategic Reply engine.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input placeholder="Context name (e.g. 'Glass AI Business', 'Political')" value={name} onChange={e => setName(e.target.value)} />
            <Input placeholder="Description (optional)" value={description} onChange={e => setDescription(e.target.value)} />
            <Input placeholder="Tags (comma-separated, e.g. 'business, AI, strategy')" value={tags} onChange={e => setTags(e.target.value)} />

            <Textarea
              placeholder="Paste or type your context here... strategy docs, product briefs, talking points, anything that shapes the AI's responses."
              value={contextText}
              onChange={e => setContextText(e.target.value)}
              onPaste={handlePaste}
              rows={6}
              className="resize-none text-sm"
            />

            {/* Drop zone */}
            <div
              ref={dropRef}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors",
                dragOver ? "border-primary bg-primary/5" : "border-border/50 hover:border-primary/30"
              )}
            >
              <Upload className="h-5 w-5 mx-auto text-muted-foreground mb-1" />
              <p className="text-xs text-muted-foreground">
                Drop files here, paste, or click to upload
              </p>
              <p className="text-[10px] text-muted-foreground/60 mt-0.5">
                PDF, DOCX, TXT, MD, CSV, JSON, images — any document type
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={e => {
                  if (e.target.files && e.target.files.length > 0) {
                    const newFiles = Array.from(e.target.files);
                    setPendingFiles(prev => [...prev, ...newFiles]);
                    toast({ title: `${newFiles.length} file(s) added`, description: newFiles.map(f => f.name).join(", ") });
                  }
                  e.target.value = "";
                }}
              />
            </div>

            {/* Pending files */}
            {pendingFiles.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {pendingFiles.map((f, i) => (
                  <div key={`${f.name}-${i}`} className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-secondary/60 border border-border/50 text-xs text-muted-foreground">
                    <FileText className="h-3 w-3 shrink-0" />
                    <span className="truncate max-w-[140px]">{f.name}</span>
                    <button onClick={() => setPendingFiles(prev => prev.filter((_, j) => j !== i))} className="hover:text-foreground">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <Button
                onClick={() => createContext.mutate()}
                disabled={!name.trim() || (!contextText.trim() && pendingFiles.length === 0) || uploading}
                className="gap-2 flex-1"
              >
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {uploading ? "Saving..." : "Save Context"}
              </Button>
              <Button variant="outline" onClick={resetForm}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {contexts.length === 0 && !isCreating && !isLoading && (
        <p className="text-sm text-muted-foreground text-center py-4">
          No strategy contexts yet. Create one to power context-aware replies.
        </p>
      )}
    </div>
  );
}
