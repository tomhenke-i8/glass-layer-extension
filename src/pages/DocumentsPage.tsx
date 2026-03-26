import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Plus, FileText, Link2, Trash2, ExternalLink, Search,
  Lock, Users, Globe, Shield, Eye, Share2, Clock, Check, Filter,
  Briefcase, Scale, Lightbulb, FolderOpen, BarChart3, FileCheck,
  Download, Loader2
} from "lucide-react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { format } from "date-fns";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const CATEGORIES = [
  { value: "general", label: "General", icon: FolderOpen },
  { value: "proposal", label: "Proposal", icon: FileText },
  { value: "case_study", label: "Case Study", icon: BarChart3 },
  { value: "pricing", label: "Pricing", icon: FileCheck },
  { value: "deck", label: "Deck", icon: Briefcase },
  { value: "contract", label: "Contract", icon: Scale },
  { value: "brochure", label: "Brochure", icon: FileText },
  { value: "legal", label: "Legal", icon: Scale },
  { value: "ip", label: "IP / Patent", icon: Shield },
  { value: "strategy", label: "Strategy", icon: Lightbulb },
  { value: "internal", label: "Internal", icon: Lock },
  { value: "data_room", label: "Data Room", icon: FolderOpen },
  { value: "investor", label: "Investor Materials", icon: Briefcase },
];

const VISIBILITY_OPTIONS = [
  { value: "private", label: "Private", icon: Lock, desc: "Only you" },
  { value: "team", label: "Team", icon: Users, desc: "Org members" },
  { value: "shared", label: "Shared", icon: Globe, desc: "External link" },
];

export default function DocumentsPage() {
  usePageTitle("Documents");
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterVisibility, setFilterVisibility] = useState<string>("all");
  const [exporting, setExporting] = useState(false);

  

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ["sales_documents", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sales_documents")
        .select("*")
        .eq("admin_only", false)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const addDoc = useMutation({
    mutationFn: async (vals: any) => {
      let file_url = null;
      if (vals.file) {
        const path = `${user!.id}/${Date.now()}-${vals.file.name}`;
        const { error: upErr } = await supabase.storage.from("sales-documents").upload(path, vals.file);
        if (upErr) throw upErr;
        const { data: urlData } = supabase.storage.from("sales-documents").getPublicUrl(path);
        file_url = urlData.publicUrl;
      }
      const { error } = await supabase.from("sales_documents").insert({
        user_id: user!.id,
        name: vals.name,
        description: vals.description || null,
        file_url,
        external_link: vals.external_link || null,
        file_type: vals.file?.type || null,
        file_size: vals.file?.size || null,
        category: vals.category || "general",
        visibility: vals.visibility || "private",
        tags: vals.tags ? vals.tags.split(",").map((t: string) => t.trim()).filter(Boolean) : [],
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales_documents"] });
      setShowAdd(false);
      toast.success("Document added");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteDoc = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("sales_documents").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales_documents"] });
      toast.success("Document deleted");
    },
  });

  const filtered = docs.filter((doc: any) => {
    const matchSearch = !search || doc.name.toLowerCase().includes(search.toLowerCase()) ||
      doc.tags?.some((t: string) => t.toLowerCase().includes(search.toLowerCase()));
    const matchCategory = filterCategory === "all" || doc.category === filterCategory;
    const matchVisibility = filterVisibility === "all" || doc.visibility === filterVisibility;
    return matchSearch && matchCategory && matchVisibility;
  });


  const exportAllAsZip = async () => {
    if (filtered.length === 0) { toast.error("No documents to export"); return; }
    setExporting(true);
    const zip = new JSZip();
    let added = 0;

    for (const doc of filtered) {
      try {
        let url: string | null = null;
        if (doc.file_url) {
          url = await resolveFileUrl(doc.file_url);
        }
        if (url) {
          const resp = await fetch(url);
          if (!resp.ok) continue;
          const blob = await resp.blob();
          const ext = doc.file_type === "application/pdf" ? ".pdf"
            : doc.file_type?.includes("word") ? ".docx"
            : doc.file_type?.includes("markdown") ? ".md"
            : doc.file_type?.includes("html") ? ".html"
            : "";
          const safeName = doc.name.replace(/[^a-zA-Z0-9_\-. ]/g, "_");
          zip.file(`${safeName}${ext}`, blob);
          added++;
        } else if (doc.external_link) {
          const safeName = doc.name.replace(/[^a-zA-Z0-9_\-. ]/g, "_");
          zip.file(`${safeName}.url`, `[InternetShortcut]\nURL=${doc.external_link}\n`);
          added++;
        }
      } catch {
        console.warn(`Skipped: ${doc.name}`);
      }
    }

    if (added === 0) {
      toast.error("No downloadable files found");
      setExporting(false);
      return;
    }

    const content = await zip.generateAsync({ type: "blob" });
    saveAs(content, `glass-ai-documents-${new Date().toISOString().split("T")[0]}.zip`);
    toast.success(`Exported ${added} document${added !== 1 ? "s" : ""}`);
    setExporting(false);
  };

  const categoryCount = (cat: string) => docs.filter((d: any) => d.category === cat).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Documents</h1>
          <p className="text-muted-foreground">Upload, organize, and share documents across your workspace</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={exportAllAsZip} disabled={exporting || filtered.length === 0}>
            {exporting ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Download className="h-4 w-4 mr-1" />}
            {exporting ? "Exporting..." : `Export All (${filtered.length})`}
          </Button>
          <DocFormDialog open={showAdd} onOpenChange={setShowAdd} onSubmit={(v: any) => addDoc.mutate(v)} isPending={addDoc.isPending} />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search documents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-[160px]">
            <Filter className="h-3.5 w-3.5 mr-1.5" />
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label} {categoryCount(c.value) > 0 && `(${categoryCount(c.value)})`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterVisibility} onValueChange={setFilterVisibility}>
          <SelectTrigger className="w-[140px]">
            <Eye className="h-3.5 w-3.5 mr-1.5" />
            <SelectValue placeholder="Visibility" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            {VISIBILITY_OPTIONS.map((v) => (
              <SelectItem key={v.value} value={v.value}>{v.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">{filtered.length} document{filtered.length !== 1 ? "s" : ""}</span>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground">
              {docs.length === 0
                ? "No documents yet. Upload files or add links to get started."
                : "No documents match your filters."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((doc: any) => (
            <DocumentCard key={doc.id} doc={doc} onDelete={(id) => deleteDoc.mutate(id)} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Resolve a file_url that may use the storage:bucket/path convention */
async function resolveFileUrl(fileUrl: string): Promise<string | null> {
  if (!fileUrl) return null;
  if (fileUrl.startsWith("storage:")) {
    const rest = fileUrl.slice("storage:".length); // "sensitive-docs/artifacts/foo.pdf"
    const slashIdx = rest.indexOf("/");
    if (slashIdx < 0) return null;
    const bucket = rest.slice(0, slashIdx);
    const path = rest.slice(slashIdx + 1);
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 300);
    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  }
  return fileUrl;
}

function DocumentCard({ doc, onDelete }: { doc: any; onDelete: (id: string) => void }) {
  const visIcon = doc.visibility === "team" ? Users : doc.visibility === "shared" ? Globe : Lock;
  const VisIcon = visIcon;
  const catInfo = CATEGORIES.find((c) => c.value === doc.category);
  const CatIcon = catInfo?.icon || FileText;
  const [downloading, setDownloading] = useState(false);

  const handleView = async () => {
    if (!doc.file_url) return;
    setDownloading(true);
    try {
      const url = await resolveFileUrl(doc.file_url);
      if (url) {
        // For downloadable files, fetch as blob to bypass CORS
        const resp = await fetch(url);
        const blob = await resp.blob();
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = doc.name + (doc.file_type === "application/pdf" ? ".pdf" : doc.file_type?.includes("word") ? ".docx" : "");
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(blobUrl);
        toast.success("Download started");
      } else {
        toast.error("Could not generate download link");
      }
    } catch {
      toast.error("Download failed");
    } finally {
      setDownloading(false);
    }
  };

  const handleOpenInline = async () => {
    if (!doc.file_url) return;
    const url = await resolveFileUrl(doc.file_url);
    if (url) window.open(url, "_blank");
    else toast.error("Could not generate link");
  };

  const isStorageFile = doc.file_url?.startsWith("storage:");

  return (
    <Card className="hover:border-primary/30 transition-all group">
      <CardContent className="pt-5 pb-4 space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <CatIcon className="h-5 w-5 text-primary shrink-0" />
            <p className="font-medium truncate">{doc.name}</p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <ShareButton doc={doc} />
            <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => onDelete(doc.id)}>
              <Trash2 className="h-3.5 w-3.5 text-destructive" />
            </Button>
          </div>
        </div>

        {doc.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">{doc.description}</p>
        )}

        <div className="flex gap-2 flex-wrap">
          <Badge variant="secondary" className="text-xs capitalize gap-1">
            <VisIcon className="h-3 w-3" />
            {doc.visibility}
          </Badge>
          <Badge variant="outline" className="text-xs capitalize">{catInfo?.label || doc.category}</Badge>
          {doc.tags?.map((t: string) => <Badge key={t} variant="outline" className="text-xs">{t}</Badge>)}
        </div>

        <div className="flex items-center gap-2">
          {doc.file_url && isStorageFile ? (
            <>
              <Button variant="outline" size="sm" className="text-xs" onClick={handleOpenInline} disabled={downloading}>
                <ExternalLink className="h-3 w-3 mr-1" /> View
              </Button>
              <Button variant="outline" size="sm" className="text-xs" onClick={handleView} disabled={downloading}>
                <FileText className="h-3 w-3 mr-1" /> {downloading ? "Downloading..." : "Download"}
              </Button>
            </>
          ) : doc.file_url ? (
            <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm" className="text-xs"><ExternalLink className="h-3 w-3 mr-1" /> View</Button>
            </a>
          ) : null}
          {doc.external_link && (
            <a href={doc.external_link} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm" className="text-xs"><Link2 className="h-3 w-3 mr-1" /> Link</Button>
            </a>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          {format(new Date(doc.created_at), "MMM d, yyyy")}
          {doc.file_size ? ` · ${(doc.file_size / 1024).toFixed(0)} KB` : ""}
          {doc.usage_count > 0 && ` · Used ${doc.usage_count}x`}
        </p>
      </CardContent>
    </Card>
  );
}

function ShareButton({ doc }: { doc: any }) {
  const [copied, setCopied] = useState(false);

  const generateLink = async (hours: number) => {
    if (!doc.file_url) {
      toast.error("No file to share");
      return;
    }

    let signedUrl: string | null = null;

    if (doc.file_url.startsWith("storage:")) {
      const rest = doc.file_url.slice("storage:".length);
      const slashIdx = rest.indexOf("/");
      if (slashIdx < 0) { toast.error("Invalid storage path"); return; }
      const bucket = rest.slice(0, slashIdx);
      const path = rest.slice(slashIdx + 1);
      const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, hours * 3600);
      if (error || !data?.signedUrl) { toast.error("Failed to generate link"); return; }
      signedUrl = data.signedUrl;
    } else {
      const urlParts = doc.file_url.split("/sales-documents/");
      if (urlParts.length < 2) { toast.error("Cannot generate share link"); return; }
      const path = decodeURIComponent(urlParts[1]);
      const { data, error } = await supabase.storage.from("sales-documents").createSignedUrl(path, hours * 3600);
      if (error || !data?.signedUrl) { toast.error("Failed to generate link"); return; }
      signedUrl = data.signedUrl;
    }

    await navigator.clipboard.writeText(signedUrl!);
    setCopied(true);
    toast.success(`Link copied — expires in ${hours}h`);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="h-7 w-7">
          {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Share2 className="h-3.5 w-3.5" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-44 p-2" align="end">
        <p className="text-xs font-medium text-muted-foreground mb-2 px-1">Share link expires in:</p>
        {[{ label: "1 hour", hours: 1 }, { label: "24 hours", hours: 24 }, { label: "7 days", hours: 168 }].map((opt) => (
          <Button key={opt.hours} variant="ghost" size="sm" className="w-full justify-start text-xs gap-2" onClick={() => generateLink(opt.hours)}>
            <Clock className="h-3 w-3" /> {opt.label}
          </Button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function DocFormDialog({ open, onOpenChange, onSubmit, isPending }: any) {
  const [form, setForm] = useState({
    name: "", description: "", external_link: "", category: "general",
    visibility: "private", tags: "", file: null as File | null,
  });

  const reset = () => setForm({
    name: "", description: "", external_link: "", category: "general",
    visibility: "private", tags: "", file: null,
  });

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        <Button><Plus className="h-4 w-4 mr-1" /> Add Document</Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Document</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(form);
          }}
        >
          <div>
            <Label>Document Name</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="e.g. Product Overview Deck" className="mt-1" />
          </div>
          <div>
            <Label>Description (optional)</Label>
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Brief description..." className="mt-1 h-20" />
          </div>
          <div>
            <Label>Upload File</Label>
            <Input type="file" onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null })} className="mt-1" />
          </div>
          <div>
            <Label>Or External Link</Label>
            <Input value={form.external_link} onChange={(e) => setForm({ ...form, external_link: e.target.value })} placeholder="https://docs.google.com/..." className="mt-1" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Visibility</Label>
              <Select value={form.visibility} onValueChange={(v) => setForm({ ...form, visibility: v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {VISIBILITY_OPTIONS.map((v) => (
                    <SelectItem key={v.value} value={v.value}>
                      {v.label} — {v.desc}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Tags (comma separated)</Label>
            <Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="enterprise, healthcare" className="mt-1" />
          </div>
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Uploading..." : "Add Document"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
