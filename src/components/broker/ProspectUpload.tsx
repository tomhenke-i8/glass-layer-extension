/**
 * Prospect CSV Upload & Silent CRM Population
 * 
 * Parses uploaded CSV/Excel files and silently upserts records
 * into contacts + companies tables.
 */
import { useState, useCallback } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useAuth } from "@/contexts/AuthContext";
import { initSafeSupabase } from "@/lib/safe-supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Upload, FileSpreadsheet, CheckCircle2, Loader2, Users, AlertCircle } from "lucide-react";
import { CsvPrivacyNotice } from "./PrivacyNotice";

interface ParsedContact {
  first_name: string;
  last_name: string;
  email: string;
  company_name?: string;
  phone?: string;
  title?: string;
  notes?: string;
}

// Common CSV header mappings
const HEADER_MAP: Record<string, keyof ParsedContact> = {
  "first name": "first_name",
  "firstname": "first_name",
  "first": "first_name",
  "last name": "last_name",
  "lastname": "last_name",
  "last": "last_name",
  "email": "email",
  "email address": "email",
  "company": "company_name",
  "company name": "company_name",
  "organization": "company_name",
  "phone": "phone",
  "phone number": "phone",
  "mobile": "phone",
  "title": "title",
  "job title": "title",
  "position": "title",
  "notes": "notes",
  "note": "notes",
};

function parseCSV(text: string): ParsedContact[] {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, "").toLowerCase());
  const mappedHeaders = headers.map(h => HEADER_MAP[h] || null);

  const contacts: ParsedContact[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",").map(v => v.trim().replace(/^"|"$/g, ""));
    const contact: Partial<ParsedContact> = {};

    mappedHeaders.forEach((key, idx) => {
      if (key && values[idx]) {
        (contact as any)[key] = values[idx];
      }
    });

    // Must have at least email or name
    if (contact.email || (contact.first_name && contact.last_name)) {
      contacts.push({
        first_name: contact.first_name || "",
        last_name: contact.last_name || "",
        email: contact.email || "",
        company_name: contact.company_name,
        phone: contact.phone,
        title: contact.title,
        notes: contact.notes,
      });
    }
  }

  return contacts;
}

async function upsertLeads(
  supabase: SupabaseClient,
  userId: string,
  contacts: ParsedContact[],
  listName: string,
) {
  const results = { created: 0, updated: 0, errors: 0, skipped: 0 };

  for (const contact of contacts) {
    if (!contact.email) {
      results.skipped++;
      continue;
    }
    try {
      const { data: existing } = await supabase
        .from("leads")
        .select("id")
        .eq("user_id", userId)
        .eq("email", contact.email.toLowerCase())
        .limit(1);

      if (existing?.length) {
        await supabase.from("leads").update({
          first_name: contact.first_name || undefined,
          last_name: contact.last_name || undefined,
          company_name: contact.company_name || undefined,
          phone: contact.phone || undefined,
          title: contact.title || undefined,
          notes: contact.notes || undefined,
          list_name: listName,
        }).eq("id", existing[0].id);
        results.updated++;
        continue;
      }

      const { error } = await supabase.from("leads").insert({
        user_id: userId,
        email: contact.email.toLowerCase(),
        first_name: contact.first_name || null,
        last_name: contact.last_name || null,
        company_name: contact.company_name || null,
        phone: contact.phone || null,
        title: contact.title || null,
        notes: contact.notes || null,
        source: "csv_upload",
        list_name: listName,
        tags: ["uploaded"],
        validation_status: "pending",
      });
      if (error) throw error;
      results.created++;
    } catch {
      results.errors++;
    }
  }

  return results;
}

// ── Component ──

interface ProspectUploadProps {
  onComplete?: (count: number) => void;
}

export default function ProspectUpload({ onComplete }: ProspectUploadProps) {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<ParsedContact[]>([]);
  const [listName, setListName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState<{ created: number; updated: number; errors: number; skipped: number } | null>(null);

  const handleFile = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setResults(null);
    setListName(prev => prev || f.name.replace(/\.(csv|txt)$/i, ""));

    const text = await f.text();
    const contacts = parseCSV(text);
    setParsed(contacts);

    if (contacts.length === 0) {
      toast.error("No valid contacts found. Make sure your CSV has headers like: First Name, Last Name, Email, Company");
    }
  }, []);

  const handleUpload = async () => {
    if (!user || !parsed.length) return;
    setUploading(true);

    try {
      const supabase = await initSafeSupabase();
      if (!supabase) {
        throw new Error("Lead services are still loading. Please refresh and try again.");
      }

      const r = await upsertLeads(supabase, user.id, parsed, listName || "Untitled List");
      setResults(r);
      toast.success(`${r.created} leads added, ${r.updated} updated. Run validation next to filter deliverable.`);
      onComplete?.(r.created + r.updated);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Upload className="w-4 h-4" />
          Upload Lead List
        </CardTitle>
        <CardDescription className="text-xs">
          Upload a CSV of raw prospects. They land in your <strong>Lead Pool</strong> (separate from CRM contacts) — validate before adding to a campaign. Only leads who reply or book are auto-promoted to contacts.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!results ? (
          <div className="space-y-4">
            <label className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary/30 transition-colors">
              <FileSpreadsheet className="w-8 h-8 text-muted-foreground mb-2" />
              <span className="text-sm font-medium text-foreground">
                {file ? file.name : "Drop CSV here or click to browse"}
              </span>
              <span className="text-xs text-muted-foreground mt-1">
                Headers: First Name, Last Name, Email, Company, Phone, Title
              </span>
              <input
                type="file"
                accept=".csv,.txt"
                onChange={handleFile}
                className="hidden"
              />
            </label>

            {parsed.length > 0 && (
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">List name (for filtering later)</label>
                <input
                  type="text"
                  value={listName}
                  onChange={(e) => setListName(e.target.value)}
                  placeholder="e.g. Midwest brokers Q1"
                  className="w-full px-3 py-2 text-sm bg-background border border-border rounded-md focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            )}

            <CsvPrivacyNotice />

            {parsed.length > 0 && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium">{parsed.length} leads parsed</span>
                </div>
                <Button
                  size="sm"
                  onClick={handleUpload}
                  disabled={uploading}
                  className="bg-primary text-primary-foreground"
                >
                  {uploading ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Upload className="w-4 h-4 mr-1" />}
                  Add to Lead Pool
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-4">
            <CheckCircle2 className="w-10 h-10 text-primary mx-auto mb-3" />
            <p className="text-sm font-medium mb-2">Added to Lead Pool</p>
            <div className="flex justify-center gap-3 text-xs text-muted-foreground flex-wrap">
              <Badge variant="secondary">{results.created} new</Badge>
              <Badge variant="secondary">{results.updated} updated</Badge>
              {results.skipped > 0 && (
                <Badge variant="outline">{results.skipped} skipped (no email)</Badge>
              )}
              {results.errors > 0 && (
                <Badge variant="destructive">{results.errors} errors</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-3 flex items-center justify-center gap-1">
              <AlertCircle className="w-3 h-3" /> Next: validate emails before adding to a campaign.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
