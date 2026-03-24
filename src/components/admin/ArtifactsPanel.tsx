import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileText, Download, Search, Eye, Lock, Share2, Check, Clock, Database } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { format } from "date-fns";
import DocViewer, { downloadBlob } from "@/components/DocViewer";

interface ArtifactItem {
  id: string;
  name: string;
  displayName: string;
  category: string;
  storagePath: string;
  date: string | null;
  source: "bucket" | "db";
  fileUrl?: string;
  externalLink?: string;
}

const BUCKET_CATEGORY_MAP: Record<string, string> = {
  "executive-strategic-brief": "Investment",
  "follow-up-email": "Investment",
  "investor-intro-email": "Investment",
  "product-overview": "Investment",
  "strategic-brief": "Investment",
  "revenue-engines": "Strategy",
  "product-brief": "Strategy",
  "pricing-strategy": "Strategy",
  "strategic-analysis": "Strategy",
  "risk-mitigation": "Strategy",
  "hype-cycle": "Strategy",
  "strategic-ideas": "Strategy",
  "platform-execution": "Strategy",
  "feature-inventory": "Product",
  "persona-feature": "Product",
  "ecosystem-summary": "Product",
  "ai-context-pack": "Product",
  "context-gaps": "Product",
  "patentable-items": "Legal",
  "trademark": "Legal",
  "provisional-cip": "Legal",
  "deal-room": "Investment",
  "virality-marketing": "Marketing",
  "influencer": "Marketing",
  "launch-posts": "Marketing",
  "linkedin": "Marketing",
  "website-audit": "Marketing",
  "brand-strategy": "Marketing",
  "agent-campaign": "Sales",
  "demo-click": "Sales",
  "vtb-email": "Sales",
  "external-task": "Technical",
  "glass-ai-tools": "Technical",
  "glass-ai-original": "Reference",
};

const DB_CATEGORY_MAP: Record<string, string> = {
  ip: "Legal",
  legal: "Legal",
  strategy: "Strategy",
  investor: "Investment",
  internal: "Internal",
  data_room: "Investment",
  deck: "Sales",
  proposal: "Sales",
  contract: "Legal",
  general: "Other",
  case_study: "Sales",
  pricing: "Strategy",
  brochure: "Marketing",
};

function categorizeBucket(filename: string): string {
  const lower = filename.toLowerCase();
  for (const [key, cat] of Object.entries(BUCKET_CATEGORY_MAP)) {
    if (lower.includes(key)) return cat;
  }
  return "Other";
}

function humanize(filename: string): string {
  return filename.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

export default function ArtifactsPanel() {
  const { user } = useAuth();
  const [bucketFiles, setBucketFiles] = useState<ArtifactItem[]>([]);
  const [bucketLoading, setBucketLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viewerDoc, setViewerDoc] = useState<{ url: string; title: string } | null>(null);
  const [activeTab, setActiveTab] = useState("all");

  // DB-backed admin documents
  const { data: dbDocs = [] } = useQuery({
    queryKey: ["admin_documents", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sales_documents")
        .select("*")
        .eq("admin_only", true)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data || []).map((d: any): ArtifactItem => ({
        id: d.id,
        name: d.name,
        displayName: d.name,
        category: DB_CATEGORY_MAP[d.category || "general"] || "Other",
        storagePath: "",
        date: d.created_at,
        source: "db",
        fileUrl: d.file_url,
        externalLink: d.external_link,
      }));
    },
    enabled: !!user,
  });

  // Bucket-backed legacy artifacts
  useEffect(() => {
    if (!user) return;
    loadBucketFiles();
  }, [user]);

  const loadBucketFiles = async () => {
    setBucketLoading(true);
    const { data, error } = await supabase.storage
      .from("sensitive-docs")
      .list("artifacts", { limit: 200, sortBy: { column: "name", order: "asc" } });

    if (error) {
      setBucketLoading(false);
      return;
    }

    const items: ArtifactItem[] = (data || []).map((f) => ({
      id: f.name,
      name: f.name,
      displayName: humanize(f.name),
      category: categorizeBucket(f.name),
      storagePath: `artifacts/${f.name}`,
      date: f.created_at || null,
      source: "bucket" as const,
    }));

    setBucketFiles(items);
    setBucketLoading(false);
  };

  const allItems = [...dbDocs, ...bucketFiles];

  const getSignedUrl = useCallback(async (path: string): Promise<string | null> => {
    const { data, error } = await supabase.storage
      .from("sensitive-docs")
      .createSignedUrl(path, 300);
    if (error) { toast.error("Access denied"); return null; }
    return data.signedUrl;
  }, []);

  const handleView = async (item: ArtifactItem) => {
    if (item.source === "db" && item.fileUrl) {
      setViewerDoc({ url: item.fileUrl, title: item.displayName });
    } else if (item.source === "db" && item.externalLink) {
      window.open(item.externalLink, "_blank");
    } else {
      const url = await getSignedUrl(item.storagePath);
      if (url) setViewerDoc({ url, title: item.displayName });
    }
  };

  const handleDownload = async (item: ArtifactItem) => {
    if (item.source === "db" && item.fileUrl) {
      const a = document.createElement("a");
      a.href = item.fileUrl;
      a.download = item.name;
      a.click();
    } else if (item.source === "bucket") {
      const url = await getSignedUrl(item.storagePath);
      if (url) {
        const a = document.createElement("a");
        a.href = url;
        a.download = item.name;
        a.click();
      }
    }
  };

  const filtered = allItems.filter(i => {
    const matchSearch = !search || i.displayName.toLowerCase().includes(search.toLowerCase()) || i.category.toLowerCase().includes(search.toLowerCase());
    const matchTab = activeTab === "all" || (activeTab === "bucket" && i.source === "bucket") || (activeTab === "db" && i.source === "db");
    return matchSearch && matchTab;
  });

  const categories = [...new Set(filtered.map(i => i.category))].sort();
  const isLoading = bucketLoading;

  return (
    <div className="space-y-4 mt-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Lock className="h-4 w-4 text-primary" />
            Secure Artifacts
          </CardTitle>
          <CardDescription>
            Admin-only documents from both legacy vault and unified document system.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search artifacts..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="all" className="text-xs">All ({allItems.length})</TabsTrigger>
              <TabsTrigger value="bucket" className="text-xs gap-1"><Lock className="h-3 w-3" /> Vault ({bucketFiles.length})</TabsTrigger>
              <TabsTrigger value="db" className="text-xs gap-1"><Database className="h-3 w-3" /> Documents ({dbDocs.length})</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardContent>
      </Card>

      {isLoading ? (
        <Card className="animate-pulse"><CardContent className="py-8"><div className="h-4 bg-secondary/60 rounded w-1/3" /></CardContent></Card>
      ) : filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No artifacts found.</CardContent></Card>
      ) : (
        categories.map(cat => {
          const items = filtered.filter(i => i.category === cat);
          return (
            <Card key={cat}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center justify-between">
                  {cat}
                  <Badge variant="secondary" className="text-[10px]">{items.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {items.map(item => {
                    const ext = item.name.split(".").pop()?.toLowerCase() || "";
                    const isPdf = ext === "pdf";
                    const isViewable = isPdf || !!item.fileUrl || !!item.externalLink;
                    return (
                      <div key={item.id} className="flex items-center gap-3 p-2 rounded-lg border border-border/50 hover:border-primary/30 transition-colors">
                        <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{item.displayName}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            {ext && <Badge variant="outline" className="text-[10px]">{ext.toUpperCase()}</Badge>}
                            <Badge variant="secondary" className="text-[10px]">{item.source === "bucket" ? "Vault" : "Doc"}</Badge>
                            {item.date && <span className="text-[10px] text-muted-foreground">{format(new Date(item.date), "MMM d, yyyy")}</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {item.source === "bucket" && <ShareButtonInline storagePath={item.storagePath} />}
                          {isViewable && (
                            <Button variant="ghost" size="sm" onClick={() => handleView(item)}>
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" onClick={() => handleDownload(item)}>
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          );
        })
      )}
      {viewerDoc && (
        <DocViewer url={viewerDoc.url} title={viewerDoc.title} open={!!viewerDoc} onOpenChange={(open) => { if (!open) setViewerDoc(null); }} />
      )}
    </div>
  );
}

const EXPIRY_OPTIONS = [
  { label: "1 hour", seconds: 3600 },
  { label: "24 hours", seconds: 86400 },
  { label: "7 days", seconds: 604800 },
];

function ShareButtonInline({ storagePath }: { storagePath: string }) {
  const [copied, setCopied] = useState(false);

  const generateShareLink = async (expirySeconds: number) => {
    const { data, error } = await supabase.storage
      .from("sensitive-docs")
      .createSignedUrl(storagePath, expirySeconds);
    if (error || !data?.signedUrl) { toast.error("Failed to generate share link"); return; }
    await navigator.clipboard.writeText(data.signedUrl);
    setCopied(true);
    toast.success(`Link copied — expires in ${EXPIRY_OPTIONS.find(o => o.seconds === expirySeconds)?.label}`);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm">
          {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Share2 className="h-3.5 w-3.5" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-48 p-2" align="end">
        <p className="text-xs font-medium text-muted-foreground mb-2 px-1">Share with expiry</p>
        {EXPIRY_OPTIONS.map(opt => (
          <Button key={opt.seconds} variant="ghost" size="sm" className="w-full justify-start text-xs gap-2" onClick={() => generateShareLink(opt.seconds)}>
            <Clock className="h-3 w-3" /> {opt.label}
          </Button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
