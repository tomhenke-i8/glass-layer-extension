import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Palette, Plus, Trash2, Globe, Upload, RefreshCw, Building2, ExternalLink,
} from "lucide-react";

interface ClientBranding {
  id: string;
  client_name: string;
  client_slug: string;
  logo_url: string | null;
  color_primary: string | null;
  color_secondary: string | null;
  color_accent: string | null;
  color_background: string | null;
  color_scheme: string | null;
  font_primary: string | null;
  font_heading: string | null;
  tagline: string | null;
  subdomain: string | null;
  subdomain_format: string | null;
  agency_name: string | null;
  custom_domain: string | null;
  source: string | null;
  scraped_from_url: string | null;
  last_scraped_at: string | null;
  is_active: boolean;
  created_at: string;
}

export default function ClientBrandingManager() {
  const { user } = useAuth();
  const [clients, setClients] = useState<ClientBranding[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [agencyName, setAgencyName] = useState("");
  const [subFormat, setSubFormat] = useState<"client_only" | "agency_client">("client_only");
  const [scrapeUrl, setScrapeUrl] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) fetchClients();
  }, [user]);

  async function fetchClients() {
    setLoading(true);
    const { data } = await supabase
      .from("client_branding" as any)
      .select("*")
      .order("created_at", { ascending: false });
    setClients((data as any) || []);
    setLoading(false);
  }

  function slugify(name: string) {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  async function handleAdd() {
    if (!newName.trim()) return;
    setSaving(true);

    const slug = newSlug.trim() || slugify(newName);
    const subdomain =
      subFormat === "agency_client" && agencyName.trim()
        ? `${slugify(agencyName)}-${slug}`
        : slug;

    // If scrapeUrl provided, scrape branding first
    let branding = null;
    if (scrapeUrl.trim()) {
      try {
        const { data, error } = await supabase.functions.invoke("firecrawl-scrape" as any, {
          body: {
            url: scrapeUrl,
            options: { formats: ["branding"] },
          },
        });
        if (!error && data?.data?.branding) {
          branding = data.data.branding;
        } else if (!error && data?.branding) {
          branding = data.branding;
        }
      } catch (e) {
        console.warn("Branding scrape failed, continuing with manual:", e);
      }
    }

    // Save via edge function
    const { error } = await supabase.functions.invoke("save-client-branding", {
      body: {
        client_name: newName,
        client_slug: slug,
        scraped_url: scrapeUrl || null,
        branding,
        subdomain,
        subdomain_format: subFormat,
        agency_name: agencyName || null,
      },
    });

    if (error) {
      toast.error("Failed to add client");
    } else {
      toast.success(`Client "${newName}" added!${branding ? " Branding auto-detected." : ""}`);
      setNewName("");
      setNewSlug("");
      setScrapeUrl("");
      setAgencyName("");
      setShowAdd(false);
      fetchClients();
    }
    setSaving(false);
  }

  async function handleRescrape(client: ClientBranding) {
    if (!client.scraped_from_url) {
      toast.error("No source URL to re-scrape");
      return;
    }

    try {
      const { data } = await supabase.functions.invoke("firecrawl-scrape" as any, {
        body: {
          url: client.scraped_from_url,
          options: { formats: ["branding"] },
        },
      });

      const branding = data?.data?.branding || data?.branding;
      if (!branding) {
        toast.error("Could not extract branding from that URL");
        return;
      }

      await supabase.functions.invoke("save-client-branding", {
        body: {
          client_name: client.client_name,
          client_slug: client.client_slug,
          scraped_url: client.scraped_from_url,
          branding,
        },
      });

      toast.success("Branding refreshed!");
      fetchClients();
    } catch {
      toast.error("Re-scrape failed");
    }
  }

  async function handleDelete(id: string) {
    await supabase.from("client_branding" as any).delete().eq("id", id);
    toast.success("Client removed");
    fetchClients();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Client Branding</h3>
        </div>
        <Button size="sm" variant="outline" onClick={() => setShowAdd(!showAdd)} className="gap-1">
          <Plus className="h-3.5 w-3.5" /> Add Client
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Add a client and we'll auto-detect their brand identity from their website — logo, colors, fonts, and tagline. 
        You can override anything manually. Each client gets a free hosted subdomain.
      </p>

      {showAdd && (
        <Card className="border-primary/30">
          <CardContent className="pt-4 space-y-3">
            <Input
              placeholder="Client name (e.g. Joe's Pizza)"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                setNewSlug(slugify(e.target.value));
              }}
            />
            <Input
              placeholder="Client website URL (optional — auto-detect branding)"
              value={scrapeUrl}
              onChange={(e) => setScrapeUrl(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setSubFormat("client_only")}
                className={`p-3 rounded-lg border text-left text-xs transition-all ${
                  subFormat === "client_only"
                    ? "border-primary bg-primary/5"
                    : "border-border bg-secondary/20"
                }`}
              >
                <p className="font-medium text-foreground">{newSlug || "clientname"}.glassai.dev</p>
                <p className="text-muted-foreground mt-0.5">Client name only</p>
              </button>
              <button
                onClick={() => setSubFormat("agency_client")}
                className={`p-3 rounded-lg border text-left text-xs transition-all ${
                  subFormat === "agency_client"
                    ? "border-primary bg-primary/5"
                    : "border-border bg-secondary/20"
                }`}
              >
                <p className="font-medium text-foreground">
                  {agencyName ? slugify(agencyName) : "agency"}-{newSlug || "client"}.glassai.dev
                </p>
                <p className="text-muted-foreground mt-0.5">Agency + client</p>
              </button>
            </div>
            {subFormat === "agency_client" && (
              <Input
                placeholder="Your agency name"
                value={agencyName}
                onChange={(e) => setAgencyName(e.target.value)}
              />
            )}
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" size="sm" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleAdd} disabled={saving || !newName.trim()}>
                {saving ? "Setting up…" : scrapeUrl ? "Scan & Add" : "Add Client"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <p className="text-xs text-muted-foreground">Loading clients…</p>
      ) : clients.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-sm">
          <Palette className="h-8 w-8 mx-auto mb-2 opacity-40" />
          <p>No clients yet. Add one to get started with white-label.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {clients.map((c) => (
            <Card key={c.id} className="overflow-hidden">
              <CardContent className="py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {c.logo_url ? (
                      <img
                        src={c.logo_url}
                        alt={c.client_name}
                        className="h-10 w-10 rounded-lg object-contain bg-muted border border-border"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                        {c.client_name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-foreground truncate">
                        {c.client_name}
                      </h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Globe className="h-3 w-3" />
                          {c.custom_domain || `${c.subdomain || c.client_slug}.glassai.dev`}
                        </span>
                        {c.custom_domain && (
                          <span className="text-[10px] text-muted-foreground/60">
                            + {c.subdomain || c.client_slug}.glassai.dev
                          </span>
                        )}
                        <Badge variant="outline" className="text-[10px]">
                          {c.source === "firecrawl" ? "Auto-detected" : "Manual"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {c.color_primary && (
                      <div className="flex gap-0.5 mr-2">
                        {[c.color_primary, c.color_secondary, c.color_accent]
                          .filter(Boolean)
                          .map((color, i) => (
                            <div
                              key={i}
                              className="h-5 w-5 rounded-full border border-border"
                              style={{ backgroundColor: color! }}
                              title={color!}
                            />
                          ))}
                      </div>
                    )}
                    {c.scraped_from_url && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => handleRescrape(c)}
                        title="Refresh branding from website"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive/60 hover:text-destructive"
                      onClick={() => handleDelete(c.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Typography & Tagline */}
                {(c.font_primary || c.tagline) && (
                  <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
                    {c.font_primary && <span>Font: {c.font_primary}</span>}
                    {c.tagline && <span>"{c.tagline}"</span>}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
