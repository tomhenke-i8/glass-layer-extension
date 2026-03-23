import { useState } from "react";
import { VerifyEmailGate } from "@/components/VerifyEmailGate";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, Search, Building2, User, Mail, Phone, Tag, Clock, Trash2, UserPlus, FileSpreadsheet, Layers } from "lucide-react";
import ContextualNudge from "@/components/ContextualNudge";
import ContactEmailsWidget from "@/components/crm/ContactEmailsWidget";
import { format } from "date-fns";
import { usePageTitle } from "@/hooks/usePageTitle";
import { PersonaGate } from "@/components/PersonaGate";
import CompanyCombobox from "@/components/crm/CompanyCombobox";
import NextBestActionWidget from "@/components/crm/NextBestActionWidget";
import SmartTagsWidget from "@/components/crm/SmartTagsWidget";
import CsvImportDialog from "@/components/crm/CsvImportDialog";
import CampaignStagingView from "@/components/crm/CampaignStagingView";
import ShadowPoolView from "@/components/crm/ShadowPoolView";

const SOURCE_LABELS: Record<string, string> = {
  manual: "Manual",
  campaign: "Campaign",
  booking: "Booking",
  import: "CSV Import",
  linkedin: "LinkedIn",
  agent_run: "Agent",
  outreach_agent: "Outreach Agent",
};

const getSourceLabel = (source: string) => {
  if (source?.startsWith("shadow:")) return `Shadow: ${source.replace("shadow:", "")}`;
  return SOURCE_LABELS[source] || source;
};

export default function ContactsPage() {
  usePageTitle("Contacts");
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [tab, setTab] = useState("contacts");
  const [selectedContact, setSelectedContact] = useState<string | null>(null);

  const { data: contacts = [], isLoading: loadingContacts } = useQuery({
    queryKey: ["contacts", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contacts")
        .select("*, companies(name)")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: companies = [], isLoading: loadingCompanies } = useQuery({
    queryKey: ["companies", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("companies").select("*").order("name");
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: activities = [] } = useQuery({
    queryKey: ["contact_activities", selectedContact],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contact_activities")
        .select("*")
        .eq("contact_id", selectedContact!)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
    enabled: !!selectedContact,
  });

  const addContact = useMutation({
    mutationFn: async (vals: any) => {
      const { error } = await supabase.from("contacts").insert({
        user_id: user!.id,
        first_name: vals.first_name,
        last_name: vals.last_name,
        email: vals.email,
        phone: vals.phone,
        title: vals.title,
        company_id: vals.company_id || null,
        tags: vals.tags ? vals.tags.split(",").map((t: string) => t.trim()) : [],
        notes: vals.notes,
        source: "manual",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      setShowAdd(false);
      toast.success("Contact added");
    },
    onError: (e) => toast.error(e.message),
  });

  const addCompany = useMutation({
    mutationFn: async (vals: any) => {
      const { error } = await supabase.from("companies").insert({
        user_id: user!.id,
        name: vals.name,
        domain: vals.domain,
        industry: vals.industry,
        size: vals.size,
        website: vals.website,
        notes: vals.notes,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companies"] });
      toast.success("Company added");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteContact = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("contacts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      setSelectedContact(null);
      toast.success("Contact deleted");
    },
  });

  const filtered = contacts.filter((c: any) => {
    const q = search.toLowerCase();
    return (
      !q ||
      (c.first_name || "").toLowerCase().includes(q) ||
      (c.last_name || "").toLowerCase().includes(q) ||
      (c.email || "").toLowerCase().includes(q) ||
      (c.companies?.name || "").toLowerCase().includes(q)
    );
  });

  const selected = contacts.find((c: any) => c.id === selectedContact);

  return (
    <VerifyEmailGate featureLabel="Contacts & CRM" softGate={false}>
    <PersonaGate requiredPersona="professional" featureLabel="Contacts & CRM">
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Contacts & Companies</h1>
          <p className="text-muted-foreground">Your global CRM — every lead, client, and partner in one place</p>
        </div>
      </div>

      <ContextualNudge surface="contacts" trigger="empty_state" condition={contacts.length === 0 && !loadingContacts} />
      <ContextualNudge surface="contacts" trigger="milestone" condition={contacts.length >= 10} />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="contacts">
            <User className="h-4 w-4 mr-1" /> Contacts ({contacts.length})
          </TabsTrigger>
          <TabsTrigger value="companies">
            <Building2 className="h-4 w-4 mr-1" /> Companies ({companies.length})
          </TabsTrigger>
          <TabsTrigger value="shadow">
            <Layers className="h-4 w-4 mr-1" /> Shadow Pool
          </TabsTrigger>
          <TabsTrigger value="staging">
            <UserPlus className="h-4 w-4 mr-1" /> Campaign Staging
          </TabsTrigger>
        </TabsList>

        {/* CONTACTS TAB */}
        <TabsContent value="contacts" className="space-y-4">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search contacts..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <CsvImportDialog />
            <ContactFormDialog
              open={showAdd}
              onOpenChange={setShowAdd}
              onSubmit={(vals: any) => addContact.mutate(vals)}
              isPending={addContact.isPending}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-2">
              {loadingContacts ? (
                <p className="text-muted-foreground text-sm py-8 text-center">Loading contacts...</p>
              ) : filtered.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <User className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                    <p className="text-muted-foreground">No contacts yet. Add your first contact, import a CSV, or promote campaign leads.</p>
                  </CardContent>
                </Card>
              ) : (
                filtered.map((c: any) => (
                  <Card
                    key={c.id}
                    className={`cursor-pointer transition-all hover:border-primary/30 ${selectedContact === c.id ? "border-primary ring-1 ring-primary/20" : ""}`}
                    onClick={() => setSelectedContact(c.id)}
                  >
                    <CardContent className="flex items-center gap-4 py-3 px-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm shrink-0">
                        {(c.first_name?.[0] || "").toUpperCase()}{(c.last_name?.[0] || "").toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{c.first_name} {c.last_name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {c.title && `${c.title} · `}{c.companies?.name || "No company"}
                        </p>
                      </div>
                      <div className="hidden sm:flex items-center gap-2">
                        {c.tags?.slice(0, 2).map((t: string) => (
                          <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>
                        ))}
                        <Badge variant="outline" className="text-xs">{getSourceLabel(c.source)}</Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>

            {/* Contact detail panel with AI widgets */}
            <div>
              {selected ? (
                <Card className="sticky top-20">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{selected.first_name} {selected.last_name}</CardTitle>
                      <Button variant="ghost" size="icon" onClick={() => deleteContact.mutate(selected.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground">{selected.title}</p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {selected.email && (
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <a href={`mailto:${selected.email}`} className="text-primary hover:underline">{selected.email}</a>
                      </div>
                    )}
                    {selected.phone && (
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        {selected.phone}
                      </div>
                    )}
                    {selected.companies?.name && (
                      <div className="flex items-center gap-2 text-sm">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        {selected.companies.name}
                      </div>
                    )}
                    {selected.tags?.length > 0 && (
                      <div className="flex items-center gap-2 flex-wrap">
                        <Tag className="h-4 w-4 text-muted-foreground" />
                        {selected.tags.map((t: string) => (
                          <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>
                        ))}
                      </div>
                    )}
                    {selected.notes && (
                      <p className="text-sm text-muted-foreground border-t pt-3">{selected.notes}</p>
                    )}

                    {/* AI Widgets */}
                    <div className="border-t pt-3 space-y-3">
                      <NextBestActionWidget
                        contact={selected}
                        companyName={selected.companies?.name}
                        recentActivities={activities}
                      />
                      <SmartTagsWidget
                        contactId={selected.id}
                        contact={selected}
                        companyName={selected.companies?.name}
                        recentActivities={activities}
                      />
                    </div>

                    {/* Activity timeline */}
                    <div className="border-t pt-3">
                      <h4 className="text-sm font-medium mb-2 flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> Activity Timeline
                      </h4>
                      {activities.length === 0 ? (
                        <p className="text-xs text-muted-foreground">No activity recorded yet</p>
                      ) : (
                        <div className="space-y-2 max-h-48 overflow-y-auto">
                          {activities.map((a: any) => (
                            <div key={a.id} className="flex gap-2 text-xs">
                              <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                              <div>
                                <p className="font-medium">{a.title}</p>
                                {a.description && <p className="text-muted-foreground">{a.description}</p>}
                                <p className="text-muted-foreground/70">{format(new Date(a.created_at), "MMM d, h:mm a")}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="py-12 text-center">
                    <p className="text-sm text-muted-foreground">Select a contact to view details</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        {/* COMPANIES TAB */}
        <TabsContent value="companies" className="space-y-4">
          <CompanyForm onSubmit={(vals: any) => addCompany.mutate(vals)} isPending={addCompany.isPending} />
          {loadingCompanies ? (
            <p className="text-muted-foreground text-sm py-8 text-center">Loading...</p>
          ) : companies.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Building2 className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                <p className="text-muted-foreground">No companies yet.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {companies.map((co: any) => (
                <Card key={co.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold">
                        {co.name[0]}
                      </div>
                      <div>
                        <p className="font-medium">{co.name}</p>
                        {co.domain && <p className="text-xs text-muted-foreground">{co.domain}</p>}
                      </div>
                    </div>
                    <div className="flex gap-2 flex-wrap text-xs text-muted-foreground">
                      {co.industry && <Badge variant="secondary">{co.industry}</Badge>}
                      {co.size && <Badge variant="outline">{co.size}</Badge>}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* SHADOW POOL TAB */}
        <TabsContent value="shadow" className="space-y-4">
          <ShadowPoolView />
        </TabsContent>

        {/* CAMPAIGN STAGING TAB */}
        <TabsContent value="staging" className="space-y-4">
          <CampaignStagingView />
        </TabsContent>
      </Tabs>
    </div>
    </PersonaGate>
    </VerifyEmailGate>
  );
}

// Contact form dialog with CompanyCombobox
function ContactFormDialog({ open, onOpenChange, onSubmit, isPending }: any) {
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "", phone: "", title: "", company_id: "", tags: "", notes: "" });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button><Plus className="h-4 w-4 mr-1" /> Add Contact</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Contact</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(form);
            setForm({ first_name: "", last_name: "", email: "", phone: "", title: "", company_id: "", tags: "", notes: "" });
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div><Label>First Name</Label><Input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} required /></div>
            <div><Label>Last Name</Label><Input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} /></div>
          </div>
          <div><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. VP of Sales" /></div>
          <div>
            <Label>Company</Label>
            <CompanyCombobox value={form.company_id} onChange={(id) => setForm({ ...form, company_id: id })} />
          </div>
          <div><Label>Tags (comma separated)</Label><Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="prospect, healthcare" /></div>
          <div><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} /></div>
          <Button type="submit" className="w-full" disabled={isPending}>{isPending ? "Saving..." : "Add Contact"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Company inline form
function CompanyForm({ onSubmit, isPending }: any) {
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: "", domain: "", industry: "", size: "", website: "", notes: "" });
  if (!show) return <Button onClick={() => setShow(true)}><Plus className="h-4 w-4 mr-1" /> Add Company</Button>;
  return (
    <Card>
      <CardContent className="pt-6">
        <form
          className="grid grid-cols-1 md:grid-cols-3 gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(form);
            setForm({ name: "", domain: "", industry: "", size: "", website: "", notes: "" });
            setShow(false);
          }}
        >
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Company name" required />
          <Input value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="Domain (e.g. acme.com)" />
          <Input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="Industry" />
          <Input value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} placeholder="Size (e.g. 50-200)" />
          <Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="Website URL" />
          <div className="flex gap-2">
            <Button type="submit" disabled={isPending} className="flex-1">{isPending ? "Saving..." : "Save"}</Button>
            <Button type="button" variant="outline" onClick={() => setShow(false)}>Cancel</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
