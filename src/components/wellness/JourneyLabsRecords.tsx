import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { format } from "date-fns";
import { Upload, FileText, Trash2, ChevronDown, Plus, X, Users, Phone, Mail } from "lucide-react";
import { toast } from "sonner";

export function JourneyLabsRecords({ personId, userId }: { personId: string; userId: string }) {
  const [uploading, setUploading] = useState(false);
  const [showContacts, setShowContacts] = useState(false);
  const [contactName, setContactName] = useState("");
  const [contactRole, setContactRole] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [showAddContact, setShowAddContact] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const { data: uploads = [] } = useQuery({
    queryKey: ["wellness_labs_uploads", personId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wellness_labs_uploads")
        .select("*")
        .eq("person_id", personId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: contacts = [] } = useQuery({
    queryKey: ["wellness_contacts", personId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wellness_contacts")
        .select("*")
        .eq("person_id", personId)
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      toast.error("File must be under 20MB");
      return;
    }

    setUploading(true);
    try {
      const filePath = `${userId}/${personId}/${Date.now()}-${file.name}`;
      const { error: uploadErr } = await supabase.storage.from("wellness-labs").upload(filePath, file);
      if (uploadErr) throw uploadErr;

      const { data: urlData } = supabase.storage.from("wellness-labs").getPublicUrl(filePath);

      const { error: dbErr } = await supabase.from("wellness_labs_uploads").insert({
        person_id: personId,
        user_id: userId,
        file_name: file.name,
        file_url: urlData.publicUrl,
        file_type: file.type,
        lab_date: format(new Date(), "yyyy-MM-dd"),
      });
      if (dbErr) throw dbErr;

      queryClient.invalidateQueries({ queryKey: ["wellness_labs_uploads"] });
      toast.success("File uploaded");
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const deleteUpload = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("wellness_labs_uploads").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_labs_uploads"] });
      toast.success("File removed");
    },
  });

  const addContact = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("wellness_contacts").insert({
        person_id: personId,
        user_id: userId,
        name: contactName.trim(),
        role: contactRole.trim() || null,
        phone: contactPhone.trim() || null,
        email: contactEmail.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_contacts"] });
      setContactName(""); setContactRole(""); setContactPhone(""); setContactEmail("");
      setShowAddContact(false);
      toast.success("Contact added");
    },
  });

  const deleteContact = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("wellness_contacts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_contacts"] });
    },
  });

  return (
    <div className="space-y-4">
      {/* Upload area */}
      <Card>
        <CardContent className="pt-5 pb-4">
          <h3 className="font-semibold text-sm text-foreground mb-3 flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" /> Labs & Records
          </h3>
          <p className="text-xs text-muted-foreground mb-4">
            Upload PDFs, photos of lab results, prescriptions, or doctor's notes. Everything stays private.
          </p>
          <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.heic,.doc,.docx" className="hidden" onChange={handleUpload} />
          <Button variant="outline" className="w-full rounded-xl h-11" disabled={uploading} onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4 mr-2" />
            {uploading ? "Uploading..." : "Upload File"}
          </Button>
        </CardContent>
      </Card>

      {/* File list */}
      {uploads.length > 0 && (
        <div className="space-y-2">
          {uploads.map((file: any) => (
            <Card key={file.id}>
              <CardContent className="py-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-4 w-4 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{file.file_name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {file.lab_date ? format(new Date(file.lab_date + "T00:00:00"), "MMM d, yyyy") : format(new Date(file.created_at), "MMM d, yyyy")}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" className="text-xs" asChild>
                      <a href={file.file_url} target="_blank" rel="noopener noreferrer">View</a>
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => deleteUpload.mutate(file.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Care Team Contacts */}
      <Collapsible open={showContacts} onOpenChange={setShowContacts}>
        <CollapsibleTrigger asChild>
          <Button variant="outline" className="w-full rounded-xl justify-between">
            <span className="flex items-center gap-2"><Users className="h-4 w-4" /> Care Team Contacts</span>
            <ChevronDown className={`h-4 w-4 transition-transform ${showContacts ? "rotate-180" : ""}`} />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-3 pt-3">
          {contacts.map((c: any) => (
            <Card key={c.id}>
              <CardContent className="py-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium text-sm text-foreground">{c.name}</p>
                    {c.role && <p className="text-xs text-muted-foreground">{c.role}</p>}
                    {c.phone && <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5"><Phone className="h-3 w-3" /> {c.phone}</p>}
                    {c.email && <p className="text-xs text-muted-foreground flex items-center gap-1"><Mail className="h-3 w-3" /> {c.email}</p>}
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => deleteContact.mutate(c.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}

          {showAddContact ? (
            <Card>
              <CardContent className="pt-4 pb-3 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-sm">Add Contact</h4>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowAddContact(false)}><X className="h-4 w-4" /></Button>
                </div>
                <Input placeholder="Name" value={contactName} onChange={(e) => setContactName(e.target.value)} className="rounded-xl" />
                <Input placeholder="Role (e.g. Oncologist)" value={contactRole} onChange={(e) => setContactRole(e.target.value)} className="rounded-xl" />
                <Input placeholder="Phone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className="rounded-xl" />
                <Input placeholder="Email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="rounded-xl" />
                <Button className="w-full rounded-xl" disabled={!contactName.trim() || addContact.isPending} onClick={() => addContact.mutate()}>
                  Add Contact
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Button variant="ghost" className="w-full text-sm text-muted-foreground" onClick={() => setShowAddContact(true)}>
              <Plus className="h-4 w-4 mr-1" /> Add Contact
            </Button>
          )}
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
