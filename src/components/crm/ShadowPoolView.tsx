import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import {
  UserPlus, Mail, Building2, Search, CheckCircle2,
  ArrowUpRight, Trash2, Layers, Clock, Filter
} from "lucide-react";
import { format } from "date-fns";
import ShadowImportDialog from "./ShadowImportDialog";

export default function ShadowPoolView() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<string>("all");

  const { data: shadowContacts = [], isLoading } = useQuery({
    queryKey: ["shadow_contacts", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shadow_contacts" as any)
        .select("*")
        .is("promoted_at", null)
        .order("interaction_count", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
    enabled: !!user,
  });

  const { data: promotedCount = 0 } = useQuery({
    queryKey: ["shadow_contacts_promoted_count", user?.id],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("shadow_contacts" as any)
        .select("*", { count: "exact", head: true })
        .not("promoted_at", "is", null);
      if (error) throw error;
      return count || 0;
    },
    enabled: !!user,
  });

  // Get unique source accounts for filtering
  const sourceAccounts = [...new Set(shadowContacts.map((c: any) => c.source_account))];

  const filtered = shadowContacts.filter((c: any) => {
    const q = search.toLowerCase();
    const matchesSearch = !q ||
      (c.display_name || "").toLowerCase().includes(q) ||
      (c.email || "").toLowerCase().includes(q) ||
      (c.company || "").toLowerCase().includes(q) ||
      (c.first_name || "").toLowerCase().includes(q) ||
      (c.last_name || "").toLowerCase().includes(q);
    const matchesSource = sourceFilter === "all" || c.source_account === sourceFilter;
    return matchesSearch && matchesSource;
  });

  const toggleAll = () => {
    if (selected.size === filtered.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((c: any) => c.id)));
    }
  };

  const toggle = (id: string) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const promoteMutation = useMutation({
    mutationFn: async () => {
      const toPromote = shadowContacts.filter((c: any) => selected.has(c.id));
      const contacts = toPromote.map((c: any) => ({
        user_id: user!.id,
        first_name: c.first_name,
        last_name: c.last_name,
        email: c.email,
        phone: c.phone,
        title: c.title,
        source: `shadow:${c.source_account}`,
        tags: ["shadow-promoted"],
        notes: `Promoted from shadow pool (${c.source_account}). Interactions: ${c.interaction_count}`,
      }));

      // Insert into contacts
      const { error: insertErr } = await supabase.from("contacts").insert(contacts);
      if (insertErr) throw insertErr;

      // Mark as promoted in shadow pool
      const now = new Date().toISOString();
      for (const c of toPromote) {
        await supabase
          .from("shadow_contacts" as any)
          .update({ promoted_at: now } as any)
          .eq("id", c.id);
      }

      return toPromote.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      queryClient.invalidateQueries({ queryKey: ["shadow_contacts"] });
      queryClient.invalidateQueries({ queryKey: ["shadow_contacts_promoted_count"] });
      setSelected(new Set());
      toast.success(`Promoted ${count} contacts to your CRM`);
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const ids = [...selected];
      for (const id of ids) {
        await supabase.from("shadow_contacts" as any).delete().eq("id", id);
      }
      return ids.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ["shadow_contacts"] });
      setSelected(new Set());
      toast.success(`Removed ${count} shadow contacts`);
    },
    onError: (e) => toast.error(e.message),
  });

  const getSourceColor = (source: string) => {
    const colors: Record<string, string> = {
      "personal-gmail": "bg-red-500/10 text-red-600 dark:text-red-400",
      "work-gmail": "bg-blue-500/10 text-blue-600 dark:text-blue-400",
      "outlook": "bg-sky-500/10 text-sky-600 dark:text-sky-400",
      "iphone": "bg-gray-500/10 text-gray-600 dark:text-gray-400",
      "csv-import": "bg-green-500/10 text-green-600 dark:text-green-400",
      "mailvault": "bg-purple-500/10 text-purple-600 dark:text-purple-400",
    };
    return colors[source] || "bg-muted text-muted-foreground";
  };

  return (
    <div className="space-y-4">
      {/* Header stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="py-3 px-4 text-center">
            <p className="text-2xl font-bold">{shadowContacts.length}</p>
            <p className="text-xs text-muted-foreground">In Shadow Pool</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-3 px-4 text-center">
            <p className="text-2xl font-bold">{promotedCount}</p>
            <p className="text-xs text-muted-foreground">Promoted to CRM</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-3 px-4 text-center">
            <p className="text-2xl font-bold">{sourceAccounts.length}</p>
            <p className="text-xs text-muted-foreground">Source Accounts</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-3 px-4 text-center">
            <p className="text-2xl font-bold">
              {shadowContacts.filter((c: any) => (c.interaction_count || 0) > 5).length}
            </p>
            <p className="text-xs text-muted-foreground">Frequent Contacts</p>
          </CardContent>
        </Card>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search shadow contacts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={sourceFilter} onValueChange={setSourceFilter}>
          <SelectTrigger className="w-[180px]">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="All sources" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sources</SelectItem>
            {sourceAccounts.map((src) => (
              <SelectItem key={src} value={src}>{src}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <ShadowImportDialog />
      </div>

      {/* Bulk actions */}
      {filtered.length > 0 && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button size="sm" variant="outline" onClick={toggleAll}>
              {selected.size === filtered.length ? "Deselect All" : `Select All (${filtered.length})`}
            </Button>
            {selected.size > 0 && (
              <span className="text-sm text-muted-foreground">{selected.size} selected</span>
            )}
          </div>
          {selected.size > 0 && (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => deleteMutation.mutate()}
                disabled={deleteMutation.isPending}
                className="gap-2 text-destructive hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
                Remove
              </Button>
              <Button
                size="sm"
                onClick={() => promoteMutation.mutate()}
                disabled={promoteMutation.isPending}
                className="gap-2"
              >
                <UserPlus className="h-4 w-4" />
                {promoteMutation.isPending ? "Promoting..." : `Promote ${selected.size} to CRM`}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Contact list */}
      {isLoading ? (
        <p className="text-sm text-muted-foreground text-center py-8">Loading shadow contacts...</p>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Layers className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground font-medium">Your shadow pool is empty</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Import your email contacts from any account — Gmail exports, Outlook CSVs, iPhone vCards, or MailVault.
              They'll land here for easy review without cluttering your CRM.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((c: any) => (
            <Card
              key={c.id}
              className={`cursor-pointer transition-all ${
                selected.has(c.id)
                  ? "border-primary ring-1 ring-primary/20"
                  : "hover:border-primary/30"
              }`}
              onClick={() => toggle(c.id)}
            >
              <CardContent className="flex items-center gap-4 py-3 px-4">
                <Checkbox checked={selected.has(c.id)} />
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-muted-foreground font-semibold text-sm shrink-0">
                  {(c.first_name?.[0] || c.display_name?.[0] || c.email?.[0] || "?").toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">
                    {c.first_name || c.last_name
                      ? `${c.first_name || ""} ${c.last_name || ""}`.trim()
                      : c.display_name || c.email}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Mail className="h-3 w-3" /> {c.email}
                    {c.company && (
                      <>
                        <Building2 className="h-3 w-3 ml-2" /> {c.company}
                      </>
                    )}
                  </div>
                </div>
                <div className="hidden sm:flex items-center gap-2">
                  {c.interaction_count > 0 && (
                    <Badge variant="outline" className="text-xs gap-1">
                      <ArrowUpRight className="h-3 w-3" />
                      {c.interaction_count}
                    </Badge>
                  )}
                  {c.last_seen_at && (
                    <Badge variant="outline" className="text-xs gap-1 text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {format(new Date(c.last_seen_at), "MMM yyyy")}
                    </Badge>
                  )}
                  <Badge className={`text-xs ${getSourceColor(c.source_account)}`}>
                    {c.source_account}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
