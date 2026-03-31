import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface UnifiedContact {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  display_name: string | null;
  company: string | null;
  title: string | null;
  phone: string | null;
  source: "crm" | "shadow";
  source_account?: string;
  interaction_count?: number;
  last_seen_at?: string | null;
}

/**
 * Unified contact search — searches CRM contacts first,
 * then shadow pool. Returns merged results with CRM prioritized.
 */
export function useUnifiedContactSearch(searchQuery: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: crmContacts = [] } = useQuery({
    queryKey: ["contacts_search", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contacts")
        .select("id, email, first_name, last_name, title, phone, companies(name)")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data || []).map((c: any) => ({
        id: c.id,
        email: c.email,
        first_name: c.first_name,
        last_name: c.last_name,
        display_name: null,
        company: c.companies?.name || null,
        title: c.title,
        phone: c.phone,
        source: "crm" as const,
      }));
    },
    enabled: !!user,
  });

  const { data: shadowContacts = [] } = useQuery({
    queryKey: ["shadow_contacts_search", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shadow_contacts" as any)
        .select("*")
        .is("promoted_at", null)
        .order("interaction_count", { ascending: false });
      if (error) throw error;
      return (data as any[] || []).map((c: any) => ({
        id: c.id,
        email: c.email,
        first_name: c.first_name,
        last_name: c.last_name,
        display_name: c.display_name,
        company: c.company,
        title: c.title,
        phone: c.phone,
        source: "shadow" as const,
        source_account: c.source_account,
        interaction_count: c.interaction_count,
        last_seen_at: c.last_seen_at,
      }));
    },
    enabled: !!user,
  });

  // Filter and merge: CRM contacts first, then non-duplicate shadow contacts
  const results = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return { crm: [], shadow: [] };

    const matchesQuery = (c: UnifiedContact) =>
      (c.first_name || "").toLowerCase().includes(q) ||
      (c.last_name || "").toLowerCase().includes(q) ||
      (c.display_name || "").toLowerCase().includes(q) ||
      (c.email || "").toLowerCase().includes(q) ||
      (c.company || "").toLowerCase().includes(q);

    const crmResults = crmContacts.filter(matchesQuery);
    const crmEmails = new Set(crmResults.map((c) => c.email?.toLowerCase()));

    // Shadow results exclude emails already in CRM results
    const shadowResults = shadowContacts
      .filter((c) => matchesQuery(c) && !crmEmails.has(c.email?.toLowerCase()))
      .slice(0, 10); // Limit shadow suggestions

    return { crm: crmResults, shadow: shadowResults };
  }, [searchQuery, crmContacts, shadowContacts]);

  // Promote a shadow contact to CRM
  const promoteMutation = useMutation({
    mutationFn: async (shadowContact: UnifiedContact) => {
      // Insert into CRM contacts
      const { error: insertErr } = await supabase.from("contacts").insert({
        user_id: user!.id,
        first_name: shadowContact.first_name,
        last_name: shadowContact.last_name,
        email: shadowContact.email,
        phone: shadowContact.phone,
        title: shadowContact.title,
        source: `shadow:${shadowContact.source_account || "unknown"}`,
        tags: ["shadow-promoted"],
      });
      if (insertErr) throw insertErr;

      // Mark as promoted
      await supabase
        .from("shadow_contacts" as any)
        .update({ promoted_at: new Date().toISOString() } as any)
        .eq("id", shadowContact.id);

      return shadowContact;
    },
    onSuccess: (contact) => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      queryClient.invalidateQueries({ queryKey: ["contacts_search"] });
      queryClient.invalidateQueries({ queryKey: ["shadow_contacts"] });
      queryClient.invalidateQueries({ queryKey: ["shadow_contacts_search"] });
      toast.success(`${contact.first_name || contact.email} added to contacts`);
    },
    onError: (e) => toast.error(e.message),
  });

  return {
    crmResults: results.crm,
    shadowResults: results.shadow,
    promote: promoteMutation.mutate,
    isPromoting: promoteMutation.isPending,
  };
}
