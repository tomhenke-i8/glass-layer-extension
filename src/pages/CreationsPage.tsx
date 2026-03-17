import { useState } from "react";
import { motion } from "framer-motion";
import {
  FolderHeart, Plus, Share2, ExternalLink, Eye, MoreHorizontal,
  Image, FileText, Film, Globe, Calendar, Search,
  Sparkles, Clock, Pencil, Trash2, Copy
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { usePageTitle } from "@/hooks/usePageTitle";
import { PersonaGate } from "@/components/PersonaGate";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";

// Type icons by creation category
const TYPE_ICONS: Record<string, React.ElementType> = {
  "micro-site": Globe,
  "event": Calendar,
  "photo-album": Image,
  "document": FileText,
  "video": Film,
  "page": Globe,
  "story": FileText,
  "music": Film,
  "image": Image,
  "campaign": FileText,
};

type CreationStatus = "all" | "published" | "draft";

export default function CreationsPage() {
  usePageTitle("My Creations");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<CreationStatus>("all");
  const [previewCreation, setPreviewCreation] = useState<any | null>(null);

  const { data: creations = [], isLoading } = useQuery({
    queryKey: ["user-creations", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_creations")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  const filtered = creations.filter(c => {
    if (statusFilter !== "all" && c.status !== statusFilter) return false;
    if (search && !c.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("user_creations").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete");
    } else {
      toast.success("Creation deleted");
      queryClient.invalidateQueries({ queryKey: ["user-creations"] });
    }
  };

  const getShareUrl = (creation: any): string => {
    if (creation.share_url) return `${window.location.origin}${creation.share_url}`;
    if (creation.shared_page_id) return `${window.location.origin}/s/${creation.shared_page_id}`;
    return "";
  };

  const handleCopyLink = (creation: any) => {
    const url = getShareUrl(creation);
    if (!url) { toast.error("No shareable link available"); return; }
    navigator.clipboard.writeText(url);
    toast.success("Link copied to clipboard");
  };

  const getCreationContent = (creation: any): string => {
    const content = creation.content as any;
    if (!content) return "No content available.";
    
    // If it has artifact with sections
    if (content.artifact?.sections) {
      return content.artifact.sections
        .map((s: any, i: number) => `### ${i + 1}. ${s.heading}\n${s.content}`)
        .join("\n\n");
    }
    
    // If it has items (plan type)
    if (content.items) {
      return content.items.map((item: any) => `- ${item.done ? "✅" : "⬜"} ${item.text}`).join("\n");
    }

    // Fallback: stringify
    if (typeof content === "string") return content;
    return JSON.stringify(content, null, 2);
  };

  return (
    <PersonaGate requiredPersona="personal" featureLabel="My Creations">
    <div className="space-y-8 animate-slide-up max-w-4xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4"
      >
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <FolderHeart className="h-5 w-5 text-primary" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              My Creations
            </h1>
          </div>
          <p className="text-muted-foreground text-sm mt-1">
            Everything you've built with Glass — pages, documents, videos, and events.
          </p>
        </div>
        <Button
          onClick={() => navigate("/task-workspace?task=" + encodeURIComponent("I want to create something new"))}
          className="gap-2"
        >
          <Plus className="h-4 w-4" />
          Create Something New
        </Button>
      </motion.div>

      {/* Search + Filter */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex gap-3"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search your creations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-10 rounded-xl"
          />
        </div>
        <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as CreationStatus)}>
          <TabsList className="h-10">
            <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
            <TabsTrigger value="published" className="text-xs">Published</TabsTrigger>
            <TabsTrigger value="draft" className="text-xs">Drafts</TabsTrigger>
          </TabsList>
        </Tabs>
      </motion.div>

      {/* Loading state */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <Card key={i}>
              <Skeleton className="h-32 rounded-b-none" />
              <CardContent className="p-4 space-y-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-5 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filtered.map((creation, i) => {
            const TypeIcon = TYPE_ICONS[creation.creation_type] || Globe;
            return (
              <motion.div
                key={creation.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.06 }}
              >
                <Card
                  className="group hover:border-primary/30 transition-all overflow-hidden cursor-pointer"
                  onClick={() => navigate(`/task-workspace?creation=${creation.id}`)}
                >
                  {/* Thumbnail / Placeholder */}
                  <div className="h-32 bg-gradient-to-br from-primary/10 to-accent/5 flex items-center justify-center border-b border-border">
                    {creation.thumbnail_url ? (
                      <img src={creation.thumbnail_url} alt={creation.title} className="w-full h-full object-cover" />
                    ) : (
                      <TypeIcon className="h-10 w-10 text-primary/40" />
                    )}
                  </div>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-foreground text-sm truncate">
                          {creation.title}
                        </h3>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Clock className="h-3 w-3" />
                          {formatDate(creation.created_at)}
                        </p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                          <DropdownMenuItem
                            className="gap-2 text-xs"
                            onClick={() => navigate(`/task-workspace?creation=${creation.id}`)}
                          >
                            <Pencil className="h-3.5 w-3.5" /> Edit / Continue
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="gap-2 text-xs"
                            onClick={() => setPreviewCreation(creation)}
                          >
                            <Eye className="h-3.5 w-3.5" /> Quick Preview
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="gap-2 text-xs"
                            onClick={() => handleCopyLink(creation)}
                          >
                            <Copy className="h-3.5 w-3.5" /> Copy Link
                          </DropdownMenuItem>
                          {(creation.share_url || creation.shared_page_id) && (
                            <DropdownMenuItem
                              className="gap-2 text-xs"
                              onClick={() => window.open(getShareUrl(creation), "_blank")}
                            >
                              <ExternalLink className="h-3.5 w-3.5" /> Open Live Page
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="gap-2 text-xs text-destructive focus:text-destructive"
                            onClick={() => handleDelete(creation.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <div className="flex items-center justify-between">
                      <Badge
                        variant={creation.status === "published" ? "default" : "secondary"}
                        className="text-[10px] px-2"
                      >
                        {creation.status === "published" ? "Published" : "Draft"}
                      </Badge>
                      {creation.status === "published" && (
                        <span className="text-[10px] text-muted-foreground">
                          {creation.view_count} views
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="text-center py-16"
        >
          <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Sparkles className="h-8 w-8 text-primary/50" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {search ? "No matches found" : "Your portfolio starts here"}
          </h3>
          <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
            {search
              ? "Try a different search term."
              : "Every invite, document, video, and page you create with Glass lives here. Start by creating something from Home."}
          </p>
          {!search && (
            <Button onClick={() => navigate("/task-workspace?task=" + encodeURIComponent("I want to create something new"))} className="gap-2">
              <Plus className="h-4 w-4" />
              Create Your First Thing
            </Button>
          )}
        </motion.div>
      )}

      {/* Sell Your Creations — active marketplace */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/5 to-transparent p-5"
      >
        <div className="flex items-start gap-4">
          <div className="rounded-xl bg-primary/10 p-2.5 shrink-0">
            <Sparkles className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground text-sm mb-1">
              Sell Your Creations
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Turn your best work into products. Package tasks, templates, or pages — set your price, Glass handles delivery. You keep 75%.
            </p>
          </div>
          <Button variant="outline" size="sm" className="text-xs shrink-0" onClick={() => navigate("/marketplace")}>
            Explore Marketplace
          </Button>
        </div>
      </motion.div>

      {/* Preview Dialog */}
      <Dialog open={!!previewCreation} onOpenChange={(open) => !open && setPreviewCreation(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          {previewCreation && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  {(() => {
                    const TypeIcon = TYPE_ICONS[previewCreation.creation_type] || Globe;
                    return <TypeIcon className="h-5 w-5 text-primary" />;
                  })()}
                  <DialogTitle className="text-lg">{previewCreation.title}</DialogTitle>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <Badge
                    variant={previewCreation.status === "published" ? "default" : "secondary"}
                    className="text-[10px]"
                  >
                    {previewCreation.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(previewCreation.created_at)}
                  </span>
                  <Badge variant="outline" className="text-[10px]">
                    {previewCreation.creation_type}
                  </Badge>
                </div>
              </DialogHeader>
              <ScrollArea className="max-h-[55vh] mt-4">
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <ReactMarkdown>{getCreationContent(previewCreation)}</ReactMarkdown>
                </div>
              </ScrollArea>
              <div className="flex gap-2 justify-end mt-4 pt-3 border-t border-border">
                <Button variant="outline" size="sm" onClick={() => handleCopyLink(previewCreation)} className="gap-1.5 text-xs">
                  <Copy className="h-3.5 w-3.5" /> Copy Link
                </Button>
                {(previewCreation.share_url || previewCreation.shared_page_id) && (
                  <Button size="sm" onClick={() => window.open(getShareUrl(previewCreation), "_blank")} className="gap-1.5 text-xs">
                    <ExternalLink className="h-3.5 w-3.5" /> Open Live Page
                  </Button>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
    </PersonaGate>
  );
}
