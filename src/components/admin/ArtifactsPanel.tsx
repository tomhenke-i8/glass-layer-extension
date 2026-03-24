import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FileText, Download, ExternalLink, FolderOpen, Search, Eye } from "lucide-react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { format } from "date-fns";
import DocViewer from "@/components/DocViewer";

interface SalesDocument {
  id: string;
  name: string;
  category: string | null;
  file_type: string | null;
  file_url: string | null;
  external_link: string | null;
  file_size: number | null;
  tags: string[] | null;
  usage_count: number | null;
  created_at: string;
  updated_at: string;
}

// Static docs shipped with the repo
const REPO_DOCS = [
  { name: "Product Brief", path: "/docs/product-brief.md", category: "Strategy" },
  { name: "Pricing Strategy", path: "/docs/pricing-strategy.md", category: "Strategy" },
  { name: "Feature Inventory", path: "/docs/feature-inventory.md", category: "Product" },
  { name: "Strategic Analysis (March 2026)", path: "/docs/strategic-analysis-march-2026.md", category: "Strategy" },
  { name: "Virality Marketing Plan", path: "/docs/virality-marketing-plan.md", category: "Marketing" },
  { name: "Risk Mitigation Strategy", path: "/docs/risk-mitigation-strategy.md", category: "Strategy" },
  { name: "Hype Cycle Assessment", path: "/docs/hype-cycle-assessment.md", category: "Strategy" },
  { name: "Patentable Items", path: "/docs/patentable-items-list.md", category: "Legal" },
  { name: "Trademark Application", path: "/docs/trademark-application.md", category: "Legal" },
  { name: "Trademark Assessment", path: "/docs/trademark-assessment.md", category: "Legal" },
  { name: "Deal Room Investor Overview", path: "/docs/deal-room-investor-overview.md", category: "Investment" },
  { name: "Website Audit", path: "/docs/website-audit-glass-ai.md", category: "Marketing" },
  { name: "Influencer Target List", path: "/docs/influencer-target-list.md", category: "Marketing" },
  { name: "Influencer Outreach Template", path: "/docs/influencer-outreach-template.md", category: "Marketing" },
  { name: "Sample Influencer Report", path: "/docs/sample-influencer-report-matt-wolfe.md", category: "Marketing" },
  { name: "VTB Email Warmup Brief", path: "/docs/vtb-email-warmup-brief.md", category: "Sales" },
  { name: "Executive Strategic Brief (v3)", path: "/docs/Glass-AI-Executive-Strategic-Brief-v3.pdf", category: "Investment" },
  { name: "Follow-Up Email (v3)", path: "/docs/Glass-AI-Follow-Up-Email-v3.pdf", category: "Investment" },
  { name: "Investor Intro Email (v3)", path: "/docs/Glass-AI-Investor-Intro-Email-v3.pdf", category: "Investment" },
  { name: "Glass Layer Product Overview (v3)", path: "/docs/Glass-Layer-Product-Overview-v3.pdf", category: "Investment" },
  { name: "Executive Strategic Brief (v4)", path: "/docs/Glass-AI-Executive-Strategic-Brief-v4.pdf", category: "Investment" },
  { name: "Follow-Up Email (v4)", path: "/docs/Glass-AI-Follow-Up-Email-v4.pdf", category: "Investment" },
  { name: "Investor Intro Email (v4)", path: "/docs/Glass-AI-Investor-Intro-Email-v4.pdf", category: "Investment" },
  { name: "Glass Layer Product Overview (v4)", path: "/docs/Glass-Layer-Product-Overview-v4.pdf", category: "Investment" },
];

export default function ArtifactsPanel() {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<SalesDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viewerDoc, setViewerDoc] = useState<{ url: string; title: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    loadDocuments();
  }, [user]);

  const loadDocuments = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("sales_documents")
      .select("*")
      .order("updated_at", { ascending: false });
    setDocuments((data || []) as SalesDocument[]);
    setLoading(false);
  };

  const allItems = [
    ...documents.map(d => ({
      id: d.id,
      name: d.name,
      category: d.category || "Uncategorized",
      type: "uploaded" as const,
      tags: d.tags || [],
      url: d.file_url || d.external_link,
      date: d.updated_at,
      usageCount: d.usage_count || 0,
    })),
    ...REPO_DOCS.map(d => ({
      id: d.path,
      name: d.name,
      category: d.category,
      type: "repo" as const,
      tags: [],
      url: d.path,
      date: null as string | null,
      usageCount: 0,
    })),
  ];

  const filtered = search
    ? allItems.filter(i => i.name.toLowerCase().includes(search.toLowerCase()) || i.category.toLowerCase().includes(search.toLowerCase()))
    : allItems;

  const categories = [...new Set(filtered.map(i => i.category))].sort();

  return (
    <div className="space-y-4 mt-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-primary" />
            Project Artifacts
          </CardTitle>
          <CardDescription>
            All documents, strategies, and assets — both uploaded and AI-generated.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search artifacts..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {loading ? (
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
                  {items.map(item => (
                    <div key={item.id} className="flex items-center gap-3 p-2 rounded-lg border border-border/50 hover:border-primary/30 transition-colors">
                      <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge variant="outline" className="text-[10px]">{item.type === "repo" ? "Built-in" : "Uploaded"}</Badge>
                          {item.date && <span className="text-[10px] text-muted-foreground">{format(new Date(item.date), "MMM d, yyyy")}</span>}
                          {item.tags?.map(t => <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>)}
                        </div>
                      </div>
                      {item.url && (
                        <div className="flex items-center gap-1 shrink-0">
                          {item.url.toLowerCase().endsWith(".pdf") && (
                            <Button variant="ghost" size="sm" onClick={() => setViewerDoc({ url: item.url!, title: item.name })}>
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" asChild>
                            <a href={item.url} target="_blank" rel="noopener noreferrer">
                              {item.type === "repo" ? <ExternalLink className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                            </a>
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })
      )}
      {viewerDoc && (
        <DocViewer
          url={viewerDoc.url}
          title={viewerDoc.title}
          open={!!viewerDoc}
          onOpenChange={(open) => { if (!open) setViewerDoc(null); }}
        />
      )}
    </div>
  );
}
