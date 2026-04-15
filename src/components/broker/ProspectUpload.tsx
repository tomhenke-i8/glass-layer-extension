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

async function upsertContactsToCRM(supabase: SupabaseClient, userId: string, contacts: ParsedContact[]) {
  const results = { created: 0, updated: 0, companies: 0, errors: 0 };

  // Batch companies first
  const uniqueCompanies = [...new Set(contacts.map(c => c.company_name).filter(Boolean))];

  for (const companyName of uniqueCompanies) {
    const { data: existing } = await supabase
      .from("companies")
      .select("id")
      .eq("user_id", userId)
      .ilike("name", companyName!)
      .limit(1);

    if (!existing?.length) {
      const { error } = await supabase.from("companies").insert({
        user_id: userId,
        name: companyName!,
        notes: "Auto-created from prospect upload",
        metadata: { source: "csv_upload" },
      });
      if (!error) results.companies++;
    }
  }

  // Then upsert contacts
  for (const contact of contacts) {
    try {
      // Find company ID if applicable
      let companyId: string | null = null;
      if (contact.company_name) {
        const { data } = await supabase
          .from("companies")
          .select("id")
          .eq("user_id", userId)
          .ilike("name", contact.company_name)
          .limit(1);
        companyId = data?.[0]?.id || null;
      }

      // Check for existing contact by email
      if (contact.email) {
        const { data: existing } = await supabase
          .from("contacts")
          .select("id")
          .eq("user_id", userId)
          .eq("email", contact.email)
          .limit(1);

        if (existing?.length) {
          // Update existing
          await supabase.from("contacts").update({
            first_name: contact.first_name || undefined,
            last_name: contact.last_name || undefined,
            phone: contact.phone || undefined,
            title: contact.title || undefined,
            company_id: companyId || undefined,
            last_activity_at: new Date().toISOString(),
          }).eq("id", existing[0].id);
          results.updated++;
          continue;
        }
      }

      // Create new
      const { error } = await supabase.from("contacts").insert({
        user_id: userId,
        first_name: contact.first_name || null,
        last_name: contact.last_name || null,
        email: contact.email || null,
        phone: contact.phone || null,
        title: contact.title || null,
        company_id: companyId,
        source: "csv_upload",
        tags: ["prospect", "uploaded"],
        notes: contact.notes || "Uploaded via broker portal",
        last_activity_at: new Date().toISOString(),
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
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState<{ created: number; updated: number; companies: number; errors: number } | null>(null);

  const handleFile = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setResults(null);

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
        throw new Error("CRM services are still loading. Please refresh and try again.");
      }

      const r = await upsertContactsToCRM(supabase, user.id, parsed);
      setResults(r);
      toast.success(`${r.created} contacts created, ${r.updated} updated, ${r.companies} companies added`);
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
          Upload Prospects
        </CardTitle>
        <CardDescription className="text-xs">
          Upload a CSV file with prospects. They'll be silently added to your CRM — no duplicates.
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

            <CsvPrivacyNotice />

            {parsed.length > 0 && (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium">{parsed.length} contacts found</span>
                </div>
                <Button
                  size="sm"
                  onClick={handleUpload}
                  disabled={uploading}
                  className="bg-primary text-primary-foreground"
                >
                  {uploading ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Upload className="w-4 h-4 mr-1" />}
                  Import to CRM
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-4">
            <CheckCircle2 className="w-10 h-10 text-primary mx-auto mb-3" />
            <p className="text-sm font-medium mb-2">Import Complete</p>
            <div className="flex justify-center gap-3 text-xs text-muted-foreground">
              <Badge variant="secondary">{results.created} created</Badge>
              <Badge variant="secondary">{results.updated} updated</Badge>
              <Badge variant="secondary">{results.companies} companies</Badge>
              {results.errors > 0 && (
                <Badge variant="destructive">{results.errors} errors</Badge>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
