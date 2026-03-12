import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { ArrowRight, UserPlus, Mail, Building2 } from "lucide-react";

export default function CampaignStagingView() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // Get campaign contacts that haven't been promoted to CRM yet
  const { data: staged = [], isLoading } = useQuery({
    queryKey: ["campaign_contacts_staging", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaign_contacts")
        .select("*, email_campaigns(name)")
        .in("lead_status", ["replied", "meeting_booked", "interested"])
        .order("updated_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Check which emails already exist in contacts
  const { data: existingEmails = [] } = useQuery({
    queryKey: ["existing_contact_emails", user?.id],
    queryFn: async () => {
      const { data } = await supabase.from("contacts").select("email").not("email", "is", null);
      return (data || []).map((c) => c.email?.toLowerCase());
    },
    enabled: !!user,
  });

  const toggleAll = () => {
    if (selected.size === promotable.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(promotable.map((c: any) => c.id)));
    }
  };

  const toggle = (id: string) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const promote = useMutation({
    mutationFn: async () => {
      const toPromote = staged.filter((c: any) => selected.has(c.id));
      const contacts = toPromote.map((c: any) => ({
        user_id: user!.id,
        first_name: c.first_name,
        last_name: c.last_name,
        email: c.email,
        title: c.title,
        source: "campaign",
        tags: ["campaign-promoted"],
        notes: `Promoted from campaign: ${(c as any).email_campaigns?.name || "Unknown"}. Status: ${c.lead_status}`,
      }));

      const { error } = await supabase.from("contacts").insert(contacts);
      if (error) throw error;

      // Log activities
      return toPromote.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      queryClient.invalidateQueries({ queryKey: ["campaign_contacts_staging"] });
      queryClient.invalidateQueries({ queryKey: ["existing_contact_emails"] });
      setSelected(new Set());
      toast.success(`Promoted ${count} contacts to CRM`);
    },
    onError: (e) => toast.error(e.message),
  });

  const promotable = staged.filter(
    (c: any) => !existingEmails.includes(c.email?.toLowerCase())
  );
  const alreadyExists = staged.filter(
    (c: any) => existingEmails.includes(c.email?.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {promotable.length} campaign leads ready to promote · {alreadyExists.length} already in CRM
          </p>
        </div>
        <div className="flex gap-2">
          {promotable.length > 0 && (
            <Button size="sm" variant="outline" onClick={toggleAll}>
              {selected.size === promotable.length ? "Deselect All" : "Select All"}
            </Button>
          )}
          <Button
            size="sm"
            disabled={selected.size === 0 || promote.isPending}
            onClick={() => promote.mutate()}
            className="gap-2"
          >
            <UserPlus className="h-4 w-4" />
            {promote.isPending ? "Promoting..." : `Promote ${selected.size} to CRM`}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground text-center py-8">Loading staged contacts...</p>
      ) : promotable.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <UserPlus className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground">No campaign leads ready to promote.</p>
            <p className="text-xs text-muted-foreground mt-1">
              Leads with status "replied", "interested", or "meeting booked" appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {promotable.map((c: any) => (
            <Card
              key={c.id}
              className={`cursor-pointer transition-all ${selected.has(c.id) ? "border-primary ring-1 ring-primary/20" : "hover:border-primary/30"}`}
              onClick={() => toggle(c.id)}
            >
              <CardContent className="flex items-center gap-4 py-3 px-4">
                <Checkbox checked={selected.has(c.id)} />
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm shrink-0">
                  {(c.first_name?.[0] || "?").toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">
                    {c.first_name} {c.last_name}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Mail className="h-3 w-3" /> {c.email}
                    {c.company_name && (
                      <>
                        <Building2 className="h-3 w-3 ml-2" /> {c.company_name}
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs capitalize">{c.lead_status.replace("_", " ")}</Badge>
                  <Badge variant="outline" className="text-xs">{(c as any).email_campaigns?.name || "Campaign"}</Badge>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {alreadyExists.length > 0 && (
        <div className="pt-4">
          <p className="text-xs text-muted-foreground mb-2">Already in CRM ({alreadyExists.length}):</p>
          <div className="flex flex-wrap gap-2">
            {alreadyExists.slice(0, 10).map((c: any) => (
              <Badge key={c.id} variant="outline" className="text-xs opacity-50">
                {c.first_name} {c.last_name}
              </Badge>
            ))}
            {alreadyExists.length > 10 && (
              <Badge variant="outline" className="text-xs opacity-50">+{alreadyExists.length - 10} more</Badge>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
