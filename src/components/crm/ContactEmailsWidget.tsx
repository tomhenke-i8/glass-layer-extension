import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Mail, Plus, Star, StarOff, Trash2, X } from "lucide-react";

const LABEL_COLORS: Record<string, string> = {
  primary: "bg-primary/10 text-primary",
  work: "bg-blue-500/10 text-blue-600",
  personal: "bg-green-500/10 text-green-600",
  old: "bg-muted text-muted-foreground",
  mailvault: "bg-amber-500/10 text-amber-600",
};

interface ContactEmailsWidgetProps {
  contactId: string;
  contactEmail?: string | null;
}

export default function ContactEmailsWidget({ contactId, contactEmail }: ContactEmailsWidgetProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newLabel, setNewLabel] = useState("work");

  const { data: emails = [], isLoading } = useQuery({
    queryKey: ["contact_emails", contactId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contact_emails" as any)
        .select("*")
        .eq("contact_id", contactId)
        .order("is_primary", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
    enabled: !!contactId,
  });

  const addEmail = useMutation({
    mutationFn: async () => {
      if (!newEmail.trim()) return;
      const { error } = await supabase.from("contact_emails" as any).insert({
        contact_id: contactId,
        user_id: user!.id,
        email_address: newEmail.trim().toLowerCase(),
        label: newLabel,
        is_primary: emails.length === 0,
        source: "manual",
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contact_emails", contactId] });
      setNewEmail("");
      setShowAdd(false);
      toast.success("Email added");
    },
    onError: (e: any) => toast.error(e.message?.includes("duplicate") ? "This email already exists for this contact" : e.message),
  });

  const setPrimary = useMutation({
    mutationFn: async (emailId: string) => {
      // Unset all primary flags for this contact
      await supabase
        .from("contact_emails" as any)
        .update({ is_primary: false } as any)
        .eq("contact_id", contactId);
      // Set new primary
      const { error } = await supabase
        .from("contact_emails" as any)
        .update({ is_primary: true } as any)
        .eq("id", emailId);
      if (error) throw error;

      // Also update the legacy contacts.email field
      const email = emails.find((e: any) => e.id === emailId);
      if (email) {
        await supabase.from("contacts").update({ email: email.email_address }).eq("id", contactId);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contact_emails", contactId] });
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      toast.success("Primary email updated");
    },
  });

  const deleteEmail = useMutation({
    mutationFn: async (emailId: string) => {
      const { error } = await supabase.from("contact_emails" as any).delete().eq("id", emailId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contact_emails", contactId] });
      toast.success("Email removed");
    },
  });

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium flex items-center gap-1.5">
          <Mail className="h-3.5 w-3.5" /> Email Addresses
        </h4>
        <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
        </Button>
      </div>

      {showAdd && (
        <div className="flex gap-2 items-end">
          <Input
            placeholder="email@example.com"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="h-8 text-xs flex-1"
            type="email"
          />
          <Select value={newLabel} onValueChange={setNewLabel}>
            <SelectTrigger className="h-8 w-24 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="work">Work</SelectItem>
              <SelectItem value="personal">Personal</SelectItem>
              <SelectItem value="old">Old</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" className="h-8 text-xs" onClick={() => addEmail.mutate()} disabled={addEmail.isPending}>
            Add
          </Button>
        </div>
      )}

      {isLoading ? (
        <p className="text-xs text-muted-foreground">Loading...</p>
      ) : emails.length === 0 ? (
        <p className="text-xs text-muted-foreground">No emails recorded</p>
      ) : (
        <div className="space-y-1.5">
          {emails.map((email: any) => (
            <div key={email.id} className="flex items-center gap-2 group text-xs">
              <button
                onClick={() => !email.is_primary && setPrimary.mutate(email.id)}
                className="shrink-0"
                title={email.is_primary ? "Primary email" : "Set as primary"}
              >
                {email.is_primary ? (
                  <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                ) : (
                  <StarOff className="h-3.5 w-3.5 text-muted-foreground/40 hover:text-amber-500 transition-colors" />
                )}
              </button>
              <a href={`mailto:${email.email_address}`} className="text-primary hover:underline truncate flex-1">
                {email.email_address}
              </a>
              <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 ${LABEL_COLORS[email.label] || ""}`}>
                {email.label}
              </Badge>
              {email.source !== "manual" && (
                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                  {email.source}
                </Badge>
              )}
              <button
                onClick={() => deleteEmail.mutate(email.id)}
                className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
              >
                <Trash2 className="h-3 w-3 text-destructive/60 hover:text-destructive" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
