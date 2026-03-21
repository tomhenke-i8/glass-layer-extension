import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Upload, FileSpreadsheet, Check, Layers, Info } from "lucide-react";

// Parse CSV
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

// Parse vCard (.vcf) format
function parseVCard(text: string): Record<string, string>[] {
  const cards = text.split("BEGIN:VCARD").filter((c) => c.trim());
  return cards.map((card) => {
    const row: Record<string, string> = {};
    const lines = card.split("\n").map((l) => l.trim());

    for (const line of lines) {
      if (line.startsWith("FN:")) row.display_name = line.slice(3);
      if (line.startsWith("N:")) {
        const parts = line.slice(2).split(";");
        row.last_name = parts[0] || "";
        row.first_name = parts[1] || "";
      }
      if (line.startsWith("EMAIL")) {
        const email = line.split(":").pop() || "";
        if (email && !row.email) row.email = email;
      }
      if (line.startsWith("TEL")) {
        const phone = line.split(":").pop() || "";
        if (phone && !row.phone) row.phone = phone;
      }
      if (line.startsWith("ORG:")) row.company = line.slice(4).replace(/;/g, " ").trim();
      if (line.startsWith("TITLE:")) row.title = line.slice(6);
    }
    return row;
  }).filter((r) => r.email);
}

const FIELD_MAP: Record<string, string> = {
  "first name": "first_name", "firstname": "first_name", "first": "first_name",
  "last name": "last_name", "lastname": "last_name", "last": "last_name",
  "email": "email", "email address": "email", "e-mail": "email",
  "phone": "phone", "phone number": "phone", "mobile": "phone",
  "company": "company", "company name": "company", "organization": "company", "org": "company",
  "title": "title", "job title": "title", "position": "title",
  "display name": "display_name", "name": "display_name", "full name": "display_name",
};

const SOURCE_PRESETS = [
  { value: "personal-gmail", label: "Personal Gmail" },
  { value: "work-gmail", label: "Work Gmail" },
  { value: "outlook", label: "Outlook / Hotmail" },
  { value: "iphone", label: "iPhone Contacts" },
  { value: "yahoo", label: "Yahoo Mail" },
  { value: "csv-import", label: "Other CSV" },
  { value: "mailvault", label: "MailVault Archive" },
];

export default function ShadowImportDialog() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapped, setMapped] = useState<Record<string, string | null>>({});
  const [step, setStep] = useState<"upload" | "source" | "preview" | "done">("upload");
  const [sourceAccount, setSourceAccount] = useState("csv-import");
  const [customSource, setCustomSource] = useState("");
  const [fileType, setFileType] = useState<"csv" | "vcf">("csv");

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isVcf = file.name.toLowerCase().endsWith(".vcf");
    setFileType(isVcf ? "vcf" : "csv");

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      let parsed: Record<string, string>[];

      if (isVcf) {
        parsed = parseVCard(text);
        // For vCard, auto-map fields
        const m: Record<string, string | null> = {};
        if (parsed.length > 0) {
          Object.keys(parsed[0]).forEach((h) => { m[h] = h; });
        }
        setMapped(m);
      } else {
        parsed = parseCSV(text);
        if (parsed.length > 0) {
          const headers = Object.keys(parsed[0]);
          const m: Record<string, string | null> = {};
          headers.forEach((h) => { m[h] = FIELD_MAP[h.toLowerCase()] || null; });
          setMapped(m);
        }
      }

      setRows(parsed);
      if (parsed.length > 0) setStep("source");
    };
    reader.readAsText(file);
  };

  const importMutation = useMutation({
    mutationFn: async () => {
      const source = sourceAccount === "custom" ? customSource : sourceAccount;
      const contacts = rows.map((row) => {
        const c: any = {
          user_id: user!.id,
          source_account: source,
          source_type: "import",
        };

        if (fileType === "vcf") {
          c.email = row.email;
          c.first_name = row.first_name || null;
          c.last_name = row.last_name || null;
          c.display_name = row.display_name || null;
          c.phone = row.phone || null;
          c.company = row.company || null;
          c.title = row.title || null;
        } else {
          Object.entries(mapped).forEach(([csvCol, dbCol]) => {
            if (!dbCol || !row[csvCol]) return;
            c[dbCol] = row[csvCol];
          });
        }

        if (!c.email) return null;
        c.email = c.email.toLowerCase().trim();
        return c;
      }).filter(Boolean);

      // Batch upsert (dedup by email + source_account via unique index)
      const batchSize = 50;
      let inserted = 0;
      let skipped = 0;

      for (let i = 0; i < contacts.length; i += batchSize) {
        const batch = contacts.slice(i, i + batchSize);
        const { error, data } = await supabase
          .from("shadow_contacts" as any)
          .upsert(batch as any, {
            onConflict: "user_id,email,source_account",
            ignoreDuplicates: true,
          })
          .select();

        if (error) throw error;
        inserted += (data as any[])?.length || 0;
      }

      skipped = contacts.length - inserted;
      return { inserted, skipped, total: contacts.length };
    },
    onSuccess: ({ inserted, skipped, total }) => {
      queryClient.invalidateQueries({ queryKey: ["shadow_contacts"] });
      toast.success(
        `Added ${inserted} contacts to shadow pool` +
        (skipped > 0 ? ` (${skipped} duplicates skipped)` : "")
      );
      setStep("done");
    },
    onError: (e) => toast.error(e.message),
  });

  const reset = () => {
    setRows([]);
    setMapped({});
    setStep("upload");
    setSourceAccount("csv-import");
    setCustomSource("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const mappedCount = Object.values(mapped).filter(Boolean).length;
  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset(); }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Upload className="h-4 w-4" /> Import to Shadow Pool
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5" /> Import Contacts to Shadow Pool
          </DialogTitle>
        </DialogHeader>

        {step === "upload" && (
          <div className="space-y-4">
            <div className="rounded-lg border border-dashed border-border p-3 bg-muted/30">
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <p className="text-xs text-muted-foreground">
                  Shadow pool contacts stay separate from your CRM. You can review and promote the ones you actually use.
                  Supports CSV exports from Gmail, Outlook, and vCard (.vcf) files from iPhone.
                </p>
              </div>
            </div>
            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
              <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground mb-3">Drop a CSV or vCard (.vcf) file</p>
              <input ref={fileRef} type="file" accept=".csv,.vcf" onChange={handleFile} className="hidden" />
              <Button variant="outline" onClick={() => fileRef.current?.click()}>Choose File</Button>
            </div>
            <div className="text-xs text-muted-foreground space-y-1">
              <p className="font-medium">How to export contacts:</p>
              <p>• <strong>Gmail:</strong> contacts.google.com → Export → CSV</p>
              <p>• <strong>Outlook:</strong> File → Open & Export → Import/Export → CSV</p>
              <p>• <strong>iPhone:</strong> iCloud.com → Contacts → Export vCard</p>
            </div>
          </div>
        )}

        {step === "source" && (
          <div className="space-y-4">
            <div>
              <Label className="text-sm font-medium">Which account is this from?</Label>
              <p className="text-xs text-muted-foreground mb-3">
                Tag your import so you can filter by source later
              </p>
              <Select value={sourceAccount} onValueChange={setSourceAccount}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SOURCE_PRESETS.map((s) => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                  <SelectItem value="custom">Custom name...</SelectItem>
                </SelectContent>
              </Select>
              {sourceAccount === "custom" && (
                <Input
                  className="mt-2"
                  placeholder="e.g., old-work-email"
                  value={customSource}
                  onChange={(e) => setCustomSource(e.target.value)}
                />
              )}
            </div>
            <Badge variant="secondary">{rows.length} contacts found</Badge>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep("upload")} className="flex-1">Back</Button>
              <Button onClick={() => setStep("preview")} className="flex-1">
                Next: Map Fields
              </Button>
            </div>
          </div>
        )}

        {step === "preview" && (
          <div className="space-y-4">
            {fileType === "vcf" ? (
              <div className="text-sm text-muted-foreground">
                <Badge variant="secondary">{rows.length} contacts from vCard</Badge>
                <p className="mt-2 text-xs">Fields auto-mapped from vCard format.</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <Badge variant="secondary">{rows.length} rows</Badge>
                  <Badge variant="outline">{mappedCount}/{headers.length} mapped</Badge>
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
                        <option value="display_name">Display Name</option>
                        <option value="email">Email</option>
                        <option value="phone">Phone</option>
                        <option value="title">Title</option>
                        <option value="company">Company</option>
                      </select>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Preview */}
            <div className="border rounded-lg p-3 bg-muted/30 text-xs space-y-1">
              <p className="font-medium text-muted-foreground">Preview (first 3):</p>
              {rows.slice(0, 3).map((row, i) => (
                <p key={i} className="truncate text-foreground/70">
                  {row.email || row.display_name || Object.values(row).filter(Boolean).join(" | ")}
                </p>
              ))}
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep("source")} className="flex-1">Back</Button>
              <Button
                onClick={() => importMutation.mutate()}
                disabled={importMutation.isPending}
                className="flex-1"
              >
                {importMutation.isPending ? "Importing..." : `Import ${rows.length} to Shadow Pool`}
              </Button>
            </div>
          </div>
        )}

        {step === "done" && (
          <div className="text-center py-6 space-y-3">
            <Check className="h-12 w-12 mx-auto text-primary" />
            <p className="font-medium">Import Complete!</p>
            <p className="text-sm text-muted-foreground">
              {rows.length} contacts added to your shadow pool.
              Review and promote the ones you need.
            </p>
            <Button onClick={() => { setOpen(false); reset(); }}>Done</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
