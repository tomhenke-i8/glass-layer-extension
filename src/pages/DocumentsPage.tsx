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
import { toast } from "sonner";
import { Plus, FileText, Link2, Upload, Trash2, ExternalLink, Copy } from "lucide-react";
import { format } from "date-fns";
import { usePageTitle } from "@/hooks/usePageTitle";

const CATEGORIES = ["general", "proposal", "case_study", "pricing", "deck", "contract", "brochure"];

export default function DocumentsPage() {
  usePageTitle("Sales Documents");
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ["sales_documents", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sales_documents")
        .select("*")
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
        file_url,
        external_link: vals.external_link || null,
        file_type: vals.file?.type || null,
        file_size: vals.file?.size || null,
        category: vals.category || "general",
        tags: vals.tags ? vals.tags.split(",").map((t: string) => t.trim()) : [],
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Sales Documents</h1>
          <p className="text-muted-foreground">Upload proposals, decks, and case studies — agent includes them in follow-ups</p>
        </div>
        <DocFormDialog open={showAdd} onOpenChange={setShowAdd} onSubmit={(v: any) => addDoc.mutate(v)} isPending={addDoc.isPending} />
      </div>

      {isLoading ? (
        <p className="text-muted-foreground text-center py-8">Loading...</p>
      ) : docs.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground">No documents yet. Upload files or add links that the agent can include in emails.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {docs.map((doc: any) => (
            <Card key={doc.id} className="hover:border-primary/30 transition-all">
              <CardContent className="pt-6 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" />
                    <p className="font-medium truncate">{doc.name}</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteDoc.mutate(doc.id)}>
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Badge variant="secondary" className="text-xs capitalize">{doc.category}</Badge>
                  {doc.tags?.map((t: string) => <Badge key={t} variant="outline" className="text-xs">{t}</Badge>)}
                </div>
                <div className="flex items-center gap-2">
                  {doc.file_url && (
                    <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" size="sm"><ExternalLink className="h-3.5 w-3.5 mr-1" /> View File</Button>
                    </a>
                  )}
                  {doc.external_link && (
                    <a href={doc.external_link} target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" size="sm"><Link2 className="h-3.5 w-3.5 mr-1" /> Open Link</Button>
                    </a>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Added {format(new Date(doc.created_at), "MMM d, yyyy")}
                  {doc.usage_count > 0 && ` · Used ${doc.usage_count}x`}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function DocFormDialog({ open, onOpenChange, onSubmit, isPending }: any) {
  const [form, setForm] = useState({ name: "", external_link: "", category: "general", tags: "", file: null as File | null });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button><Plus className="h-4 w-4 mr-1" /> Add Document</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Sales Document</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(form);
          }}
        >
          <div><Label>Document Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="e.g. Product Overview Deck" /></div>
          <div>
            <Label>Upload File</Label>
            <Input type="file" onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null })} />
          </div>
          <div><Label>Or External Link</Label><Input value={form.external_link} onChange={(e) => setForm({ ...form, external_link: e.target.value })} placeholder="https://docs.google.com/..." /></div>
          <div>
            <Label>Category</Label>
            <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace("_", " ")}</option>)}
            </select>
          </div>
          <div><Label>Tags (comma separated)</Label><Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="enterprise, healthcare" /></div>
          <Button type="submit" className="w-full" disabled={isPending}>{isPending ? "Uploading..." : "Add Document"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
