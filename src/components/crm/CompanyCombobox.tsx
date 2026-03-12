import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Building2, Check, ChevronsUpDown, Plus, Search } from "lucide-react";

interface CompanyComboboxProps {
  value: string;
  onChange: (id: string) => void;
}

export default function CompanyCombobox({ value, onChange }: CompanyComboboxProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDomain, setNewDomain] = useState("");

  const { data: companies = [] } = useQuery({
    queryKey: ["companies", user?.id],
    queryFn: async () => {
      const { data } = await supabase.from("companies").select("id, name, domain").order("name");
      return data || [];
    },
    enabled: !!user,
  });

  const createCompany = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from("companies")
        .insert({ user_id: user!.id, name: newName, domain: newDomain || null })
        .select("id")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["companies"] });
      onChange(data.id);
      setCreating(false);
      setNewName("");
      setNewDomain("");
      setOpen(false);
      toast.success("Company created & linked");
    },
    onError: (e) => toast.error(e.message),
  });

  const filtered = companies.filter(
    (c) => !search || c.name.toLowerCase().includes(search.toLowerCase())
  );
  const selected = companies.find((c) => c.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-full justify-between font-normal">
          <span className="flex items-center gap-2 truncate">
            <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
            {selected ? selected.name : "Select company..."}
          </span>
          <ChevronsUpDown className="h-4 w-4 text-muted-foreground shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" align="start">
        {creating ? (
          <div className="p-3 space-y-3">
            <p className="text-sm font-medium">Create Company</p>
            <div>
              <Label className="text-xs">Name</Label>
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Acme Corp" autoFocus />
            </div>
            <div>
              <Label className="text-xs">Domain</Label>
              <Input value={newDomain} onChange={(e) => setNewDomain(e.target.value)} placeholder="acme.com" />
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="flex-1" onClick={() => setCreating(false)}>Cancel</Button>
              <Button size="sm" className="flex-1" disabled={!newName || createCompany.isPending} onClick={() => createCompany.mutate()}>
                {createCompany.isPending ? "Creating..." : "Create"}
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <div className="p-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search companies..."
                  className="pl-8 h-8 text-sm"
                  autoFocus
                />
              </div>
            </div>
            <div className="max-h-48 overflow-y-auto">
              <button
                className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-secondary transition-colors text-muted-foreground"
                onClick={() => { onChange(""); setOpen(false); }}
              >
                None
              </button>
              {filtered.map((co) => (
                <button
                  key={co.id}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-secondary transition-colors ${
                    co.id === value ? "bg-primary/10 text-primary" : ""
                  }`}
                  onClick={() => { onChange(co.id); setOpen(false); }}
                >
                  <Check className={`h-3.5 w-3.5 shrink-0 ${co.id === value ? "opacity-100" : "opacity-0"}`} />
                  <span className="truncate">{co.name}</span>
                  {co.domain && <span className="text-xs text-muted-foreground ml-auto">{co.domain}</span>}
                </button>
              ))}
              {filtered.length === 0 && search && (
                <p className="px-3 py-2 text-xs text-muted-foreground">No matches</p>
              )}
            </div>
            <div className="border-t p-2">
              <Button size="sm" variant="ghost" className="w-full justify-start gap-2 text-sm" onClick={() => { setNewName(search); setCreating(true); }}>
                <Plus className="h-3.5 w-3.5" /> Create new company{search ? `: "${search}"` : ""}
              </Button>
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
