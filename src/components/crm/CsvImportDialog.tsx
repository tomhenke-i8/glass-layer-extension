import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Upload, FileSpreadsheet, Check, AlertCircle } from "lucide-react";

function parseCSV(text: string): Record<string, string>[] {
  const lines = text.split("\n").filter((l) => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/['"]/g, ""));
  return lines.slice(1).map((line) => {
    const values = line.match(/(".*?"|[^,]+)/g)?.map((v) => v.replace(/^"|"$/g, "").trim()) || [];
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = values[i] || ""; });
    return row;
  });
}

const FIELD_MAP: Record<string, string> = {
  "first name": "first_name", "firstname": "first_name", "first": "first_name",
  "last name": "last_name", "lastname": "last_name", "last": "last_name", "surname": "last_name",
  "email": "email", "email address": "email", "e-mail": "email",
  "phone": "phone", "phone number": "phone", "mobile": "phone", "tel": "phone",
  "title": "title", "job title": "title", "position": "title", "role": "title",
  "company": "company_name", "company name": "company_name", "organization": "company_name", "org": "company_name",
  "notes": "notes", "note": "notes", "comments": "notes",
  "tags": "tags", "tag": "tags", "labels": "tags",
  "linkedin": "linkedin_url", "linkedin url": "linkedin_url",
  "source": "source",
};

function mapField(header: string): string | null {
  return FIELD_MAP[header.toLowerCase()] || null;
}

export default function CsvImportDialog() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapped, setMapped] = useState<Record<string, string | null>>({});
  const [step, setStep] = useState<"upload" | "preview" | "done">("upload");

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const parsed = parseCSV(text);
      setRows(parsed);
      if (parsed.length > 0) {
        const headers = Object.keys(parsed[0]);
        const m: Record<string, string | null> = {};
        headers.forEach((h) => { m[h] = mapField(h); });
        setMapped(m);
        setStep("preview");
      }
    };
    reader.readAsText(file);
  };

  const importMutation = useMutation({
    mutationFn: async () => {
      const contacts = rows.map((row) => {
        const c: any = { user_id: user!.id, source: "import" };
        Object.entries(mapped).forEach(([csvCol, dbCol]) => {
          if (!dbCol || !row[csvCol]) return;
          if (dbCol === "company_name") {
            c._company_name = row[csvCol]; // handled separately
          } else if (dbCol === "tags") {
            c.tags = row[csvCol].split(/[,;]/).map((t) => t.trim()).filter(Boolean);
          } else {
            c[dbCol] = row[csvCol];
          }
        });
        return c;
      });

      // Extract unique companies and create them
      const companyNames = [...new Set(contacts.map((c) => c._company_name).filter(Boolean))];
      const companyMap: Record<string, string> = {};
      
      for (const name of companyNames) {
        const { data: existing } = await supabase
          .from("companies")
          .select("id")
          .eq("user_id", user!.id)
          .ilike("name", name)
          .limit(1);
        
        if (existing && existing.length > 0) {
          companyMap[name] = existing[0].id;
        } else {
          const { data: created } = await supabase
            .from("companies")
            .insert({ user_id: user!.id, name })
            .select("id")
            .single();
          if (created) companyMap[name] = created.id;
        }
      }

      // Insert contacts with company links
      const toInsert = contacts.map((c) => {
        const { _company_name, ...rest } = c;
        if (_company_name && companyMap[_company_name]) {
          rest.company_id = companyMap[_company_name];
        }
        return rest;
      });

      const batchSize = 50;
      for (let i = 0; i < toInsert.length; i += batchSize) {
        const batch = toInsert.slice(i, i + batchSize);
        const { error } = await supabase.from("contacts").insert(batch);
        if (error) throw error;
      }

      return toInsert.length;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      queryClient.invalidateQueries({ queryKey: ["companies"] });
      toast.success(`Imported ${count} contacts`);
      setStep("done");
    },
    onError: (e) => toast.error(e.message),
  });

  const reset = () => {
    setRows([]);
    setMapped({});
    setStep("upload");
    if (fileRef.current) fileRef.current.value = "";
  };

  const mappedCount = Object.values(mapped).filter(Boolean).length;
  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Upload className="h-4 w-4" /> Import CSV
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" /> Import Contacts from CSV
          </DialogTitle>
        </DialogHeader>

        {step === "upload" && (
          <div className="space-y-4">
            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
              <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground mb-3">Drop a CSV file or click to browse</p>
              <input ref={fileRef} type="file" accept=".csv" onChange={handleFile} className="hidden" />
              <Button variant="outline" onClick={() => fileRef.current?.click()}>Choose File</Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Supported columns: First Name, Last Name, Email, Phone, Title, Company, Tags, Notes, Source
            </p>
          </div>
        )}

        {step === "preview" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Badge variant="secondary">{rows.length} rows found</Badge>
              <Badge variant="outline">{mappedCount}/{headers.length} columns mapped</Badge>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto">
              {headers.map((h) => (
                <div key={h} className="flex items-center justify-between text-sm">
                  <span className="font-mono text-xs truncate max-w-[120px]">{h}</span>
                  <span className="text-muted-foreground mx-2">→</span>
                  <select
                    className="rounded-md border border-input bg-background px-2 py-1 text-xs"
                    value={mapped[h] || ""}
                    onChange={(e) => setMapped({ ...mapped, [h]: e.target.value || null })}
                  >
                    <option value="">Skip</option>
                    <option value="first_name">First Name</option>
                    <option value="last_name">Last Name</option>
                    <option value="email">Email</option>
                    <option value="phone">Phone</option>
                    <option value="title">Title</option>
                    <option value="company_name">Company</option>
                    <option value="tags">Tags</option>
                    <option value="notes">Notes</option>
                    <option value="source">Source</option>
                  </select>
                </div>
              ))}
            </div>

            {/* Preview first 3 rows */}
            <div className="border rounded-lg p-3 bg-muted/30 text-xs space-y-1">
              <p className="font-medium text-muted-foreground">Preview (first 3 rows):</p>
              {rows.slice(0, 3).map((row, i) => (
                <p key={i} className="truncate text-foreground/70">
                  {Object.entries(mapped)
                    .filter(([, v]) => v)
                    .map(([k, v]) => `${v}: ${row[k] || "–"}`)
                    .join(" | ")}
                </p>
              ))}
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={reset} className="flex-1">Back</Button>
              <Button onClick={() => importMutation.mutate()} disabled={importMutation.isPending || mappedCount === 0} className="flex-1">
                {importMutation.isPending ? "Importing..." : `Import ${rows.length} Contacts`}
              </Button>
            </div>
          </div>
        )}

        {step === "done" && (
          <div className="text-center py-6 space-y-3">
            <Check className="h-12 w-12 mx-auto text-primary" />
            <p className="font-medium">Import Complete!</p>
            <p className="text-sm text-muted-foreground">{rows.length} contacts added to your CRM</p>
            <Button onClick={() => { setOpen(false); reset(); }}>Done</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
