/**
 * Lead Pool — raw, unverified prospect database
 *
 * Distinct from CRM contacts: these are unvetted bulk uploads.
 * Workflow: upload → validate (Reoon) → add valid leads to a campaign.
 * Leads auto-promote to `contacts` when they reply or book a meeting.
 */
import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import {
  Loader2, ShieldCheck, Trash2, Filter, Mail, Building2,
  CheckCircle2, XCircle, AlertTriangle, HelpCircle, Clock,
} from "lucide-react";

interface Lead {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  company_name: string | null;
  title: string | null;
  list_name: string | null;
  validation_status: string;
  validation_reason: string | null;
  validated_at: string | null;
  promoted_contact_id: string | null;
  times_contacted: number;
  created_at: string;
}

const STATUS_META: Record<string, { label: string; icon: typeof CheckCircle2; className: string }> = {
  valid:    { label: "Valid",    icon: CheckCircle2,   className: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
  invalid:  { label: "Invalid",  icon: XCircle,        className: "bg-destructive/10 text-destructive border-destructive/20" },
  risky:    { label: "Risky",    icon: AlertTriangle,  className: "bg-amber-500/10 text-amber-500 border-amber-500/20" },
  unknown:  { label: "Unknown",  icon: HelpCircle,     className: "bg-muted text-muted-foreground border-border" },
  pending:  { label: "Pending",  icon: Clock,          className: "bg-muted text-muted-foreground border-border" },
};

export default function LeadPool() {
  const { user } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const [listFilter, setListFilter] = useState<string>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    let query = supabase
      .from("leads")
      .select("id,email,first_name,last_name,company_name,title,list_name,validation_status,validation_reason,validated_at,promoted_contact_id,times_contacted,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(500);

    if (filter !== "all") query = query.eq("validation_status", filter);
    if (listFilter !== "all") query = query.eq("list_name", listFilter);

    const { data, error } = await query;
    if (error) toast.error(error.message);
    else setLeads(data || []);
    setLoading(false);
  }, [user, filter, listFilter]);

  useEffect(() => { load(); }, [load]);

  const lists = Array.from(new Set(leads.map(l => l.list_name).filter(Boolean))) as string[];

  const counts = leads.reduce((acc, l) => {
    acc[l.validation_status] = (acc[l.validation_status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selected.size === leads.length) setSelected(new Set());
    else setSelected(new Set(leads.map(l => l.id)));
  };

  const validateSelected = async () => {
    if (!user || selected.size === 0) {
      toast.error("Select leads to validate");
      return;
    }
    setValidating(true);
    const toValidate = leads.filter(l => selected.has(l.id) && l.validation_status === "pending");
    if (toValidate.length === 0) {
      toast.info("Selected leads are already validated");
      setValidating(false);
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke("validate-emails", {
        body: {
          user_id: user.id,
          emails: toValidate.map(l => l.email),
        },
      });
      if (error) throw error;
      const results = data?.results as Array<{ email: string; status: string; reason?: string }> || [];

      // Persist results back to leads
      const now = new Date().toISOString();
      for (const r of results) {
        const lead = toValidate.find(l => l.email.toLowerCase() === r.email.toLowerCase());
        if (!lead) continue;
        await supabase.from("leads").update({
          validation_status: r.status,
          validation_reason: r.reason || null,
          validated_at: now,
        }).eq("id", lead.id);
      }

      toast.success(`Validated ${results.length}: ${data?.summary?.valid || 0} valid, ${data?.summary?.invalid || 0} invalid`);
      setSelected(new Set());
      load();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Validation failed");
    } finally {
      setValidating(false);
    }
  };

  const deleteSelected = async () => {
    if (selected.size === 0) return;
    if (!confirm(`Delete ${selected.size} leads? This cannot be undone.`)) return;
    const { error } = await supabase.from("leads").delete().in("id", Array.from(selected));
    if (error) toast.error(error.message);
    else {
      toast.success(`Deleted ${selected.size} leads`);
      setSelected(new Set());
      load();
    }
  };

  const deleteInvalid = async () => {
    if (!user) return;
    const invalidCount = leads.filter(l => l.validation_status === "invalid").length;
    if (invalidCount === 0) {
      toast.info("No invalid leads to clean up");
      return;
    }
    if (!confirm(`Delete all ${invalidCount} invalid leads?`)) return;
    const { error } = await supabase.from("leads")
      .delete()
      .eq("user_id", user.id)
      .eq("validation_status", "invalid");
    if (error) toast.error(error.message);
    else {
      toast.success(`Cleaned ${invalidCount} invalid leads`);
      load();
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Mail className="w-4 h-4" />
              Lead Pool
              <Badge variant="outline" className="ml-1 text-xs">{leads.length}</Badge>
            </CardTitle>
            <CardDescription className="text-xs mt-1">
              Raw prospects awaiting validation. Only leads who reply or book are promoted to your CRM contacts.
            </CardDescription>
          </div>
        </div>

        {/* Stat strip */}
        <div className="flex flex-wrap gap-2 pt-3">
          {Object.entries(STATUS_META).map(([key, meta]) => {
            const Icon = meta.icon;
            const count = counts[key] || 0;
            return (
              <button
                key={key}
                onClick={() => setFilter(filter === key ? "all" : key)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs border transition-all ${
                  filter === key ? meta.className + " ring-1 ring-current" : "bg-muted/30 text-muted-foreground border-border hover:bg-muted/50"
                }`}
              >
                <Icon className="w-3 h-3" />
                <span className="font-medium">{count}</span>
                <span>{meta.label}</span>
              </button>
            );
          })}
          {filter !== "all" && (
            <button onClick={() => setFilter("all")} className="text-xs text-muted-foreground underline">clear</button>
          )}
        </div>

        {/* List filter */}
        {lists.length > 0 && (
          <div className="flex items-center gap-2 pt-2 flex-wrap">
            <Filter className="w-3 h-3 text-muted-foreground" />
            <button
              onClick={() => setListFilter("all")}
              className={`text-xs px-2 py-0.5 rounded ${listFilter === "all" ? "bg-primary text-primary-foreground" : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}
            >All lists</button>
            {lists.map(name => (
              <button
                key={name}
                onClick={() => setListFilter(name)}
                className={`text-xs px-2 py-0.5 rounded ${listFilter === name ? "bg-primary text-primary-foreground" : "bg-muted/50 text-muted-foreground hover:bg-muted"}`}
              >{name}</button>
            ))}
          </div>
        )}
      </CardHeader>

      <CardContent>
        {/* Action bar */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-border mb-3">
          <div className="flex items-center gap-2">
            <Checkbox
              checked={leads.length > 0 && selected.size === leads.length}
              onCheckedChange={selectAll}
            />
            <span className="text-xs text-muted-foreground">
              {selected.size > 0 ? `${selected.size} selected` : "Select all"}
            </span>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={validateSelected}
              disabled={validating || selected.size === 0}
            >
              {validating ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <ShieldCheck className="w-3 h-3 mr-1" />}
              Validate ({selected.size})
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={deleteSelected}
              disabled={selected.size === 0}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="w-3 h-3 mr-1" /> Delete
            </Button>
            <Button size="sm" variant="ghost" onClick={deleteInvalid}>
              Clean invalid
            </Button>
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="py-8 text-center"><Loader2 className="w-5 h-5 animate-spin mx-auto text-muted-foreground" /></div>
        ) : leads.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            No leads yet. Upload a CSV to get started.
          </div>
        ) : (
          <div className="space-y-1 max-h-[600px] overflow-y-auto">
            {leads.map(lead => {
              const meta = STATUS_META[lead.validation_status] || STATUS_META.unknown;
              const Icon = meta.icon;
              const name = [lead.first_name, lead.last_name].filter(Boolean).join(" ") || "—";
              return (
                <div
                  key={lead.id}
                  className={`flex items-center gap-3 px-2 py-2 rounded-md hover:bg-muted/30 ${selected.has(lead.id) ? "bg-muted/40" : ""}`}
                >
                  <Checkbox
                    checked={selected.has(lead.id)}
                    onCheckedChange={() => toggleSelect(lead.id)}
                  />
                  <div className="flex-1 min-w-0 grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-3 truncate text-sm font-medium">{name}</div>
                    <div className="col-span-4 truncate text-xs text-muted-foreground">{lead.email}</div>
                    <div className="col-span-3 truncate text-xs text-muted-foreground flex items-center gap-1">
                      {lead.company_name && <Building2 className="w-3 h-3 shrink-0" />}
                      <span className="truncate">{lead.company_name || ""}</span>
                    </div>
                    <div className="col-span-2 flex items-center justify-end gap-1.5">
                      {lead.promoted_contact_id && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">CRM</Badge>
                      )}
                      <Badge variant="outline" className={`text-[10px] px-1.5 py-0 h-5 gap-1 ${meta.className}`}>
                        <Icon className="w-2.5 h-2.5" />
                        {meta.label}
                      </Badge>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
