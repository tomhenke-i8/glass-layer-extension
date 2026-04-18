import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Brain,
  FolderOpen,
  Settings,
  RefreshCw,
  Inbox,
  Download,
  MessageSquare,
  Sunrise,
} from "lucide-react";
import { isDesktopApp } from "@/lib/desktop-bridge";
import {
  listBacklogItems,
  listWikiFiles,
  listRawFiles,
  openGlassMindFolder,
  ensureGlassMindDirs,
  ingestFromDownloads,
  gatherContext,
  type BacklogItem,
  type WikiFile,
  type RawFile,
} from "@/lib/glass-mind-bridge";
import { BacklogBoard } from "@/components/glass-mind/BacklogBoard";
import { RecentFeed } from "@/components/glass-mind/RecentFeed";
import { TagFilter } from "@/components/glass-mind/TagFilter";
import { ProcessInboxButton } from "@/components/glass-mind/ProcessInboxButton";
import { GlassMindConfigPanel } from "@/components/glass-mind/GlassMindConfig";
import { BrainChat } from "@/components/glass-mind/BrainChat";
import { DailyBrief } from "@/components/glass-mind/DailyBrief";
import { QuickThought } from "@/components/glass-mind/QuickThought";
import { FileWatcherToggle } from "@/components/glass-mind/FileWatcherToggle";

export default function GlassMindDashboard() {
  const [backlog, setBacklog] = useState<BacklogItem[]>([]);
  const [wikiFiles, setWikiFiles] = useState<WikiFile[]>([]);
  const [rawFiles, setRawFiles] = useState<RawFile[]>([]);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<BacklogItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const desktop = isDesktopApp();

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      await ensureGlassMindDirs();
      const [bl, wiki, raw] = await Promise.all([
        listBacklogItems(),
        listWikiFiles(),
        listRawFiles(),
      ]);
      setBacklog(bl);
      setWikiFiles(wiki);
      setRawFiles(raw);
    } catch (e) {
      console.error("Failed to refresh:", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getContextForAI = useCallback(async () => {
    return await gatherContext(30000);
  }, []);

  useEffect(() => {
    if (desktop) refresh();
    else setIsLoading(false);
  }, [desktop, refresh]);

  if (!desktop) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center space-y-4">
            <Brain className="h-12 w-12 text-primary mx-auto" />
            <h2 className="text-xl font-bold text-foreground">Glass Mind</h2>
            <p className="text-muted-foreground text-sm">
              Glass Mind is your local Chief of Staff dashboard. It requires the
              Glass AI desktop app to access your local files.
            </p>
            <p className="text-xs text-muted-foreground">
              Run <code className="bg-muted px-1 rounded">cargo tauri dev</code> to
              launch the desktop app.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Brain className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-xl font-bold text-foreground">Glass Mind</h1>
            <p className="text-xs text-muted-foreground">Your Chief of Staff Dashboard</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <FileWatcherToggle onNewFile={refresh} />
          <Badge variant="secondary" className="gap-1">
            <Inbox className="h-3 w-3" />
            {rawFiles.length} in inbox
          </Badge>
          <Button variant="outline" size="icon" onClick={refresh} title="Refresh">
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
          <Button variant="outline" size="icon" onClick={openGlassMindFolder} title="Open folder">
            <FolderOpen className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Quick Thought + Inbox Actions */}
      <div className="flex flex-wrap items-start gap-3">
        <QuickThought onSaved={refresh} />
        <ProcessInboxButton onComplete={refresh} />
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={async () => {
            const ingested = await ingestFromDownloads();
            if (ingested.length === 0) {
              toast.info("No files found", { description: "Nothing in Downloads/glass-mind/raw/ to ingest." });
            } else {
              toast.success(`Ingested ${ingested.length} file(s)`, {
                description: ingested.join(", "),
              });
              refresh();
            }
          }}
        >
          <Download className="h-4 w-4" />
          Ingest from Downloads
        </Button>
      </div>

      <Tabs defaultValue="brief" className="space-y-4">
        <TabsList>
          <TabsTrigger value="brief" className="gap-1">
            <Sunrise className="h-3.5 w-3.5" />
            Brief
          </TabsTrigger>
          <TabsTrigger value="backlog">Backlog</TabsTrigger>
          <TabsTrigger value="recent">Recent</TabsTrigger>
          <TabsTrigger value="brain" className="gap-1">
            <MessageSquare className="h-3.5 w-3.5" />
            BrainChat
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Settings className="h-3.5 w-3.5 mr-1" />
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="brief">
          <DailyBrief getContext={getContextForAI} />
        </TabsContent>

        <TabsContent value="backlog" className="space-y-4">
          <TagFilter items={backlog} activeTag={activeTag} onTagClick={setActiveTag} />
          <BacklogBoard
            items={backlog}
            activeTag={activeTag}
            onItemClick={setSelectedItem}
          />
          {selectedItem && (
            <Card className="border-primary/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center justify-between">
                  {selectedItem.title}
                  <Button variant="ghost" size="sm" onClick={() => setSelectedItem(null)}>
                    ✕
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex gap-2 text-xs text-muted-foreground">
                  <span>{selectedItem.date}</span>
                  <span>•</span>
                  <span>{selectedItem.priority} priority</span>
                  {selectedItem.source && (
                    <>
                      <span>•</span>
                      <span className="font-mono">{selectedItem.source}</span>
                    </>
                  )}
                </div>
                <div className="flex gap-1">
                  {selectedItem.tags.map((t) => (
                    <Badge key={t} variant="outline" className="text-xs">{t}</Badge>
                  ))}
                </div>
                <p className="text-sm text-foreground whitespace-pre-wrap">{selectedItem.body}</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="recent">
          <RecentFeed files={wikiFiles} onFileClick={(f) => console.log("Open:", f.relative_path)} />
        </TabsContent>

        <TabsContent value="brain">
          <BrainChat getContext={getContextForAI} />
        </TabsContent>

        <TabsContent value="settings">
          <GlassMindConfigPanel onConfigSaved={refresh} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
