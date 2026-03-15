import { useState, useEffect } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowLeft, Calendar, FileText, ChevronRight, Download, Clock, Tag } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { format } from "date-fns";

interface SessionArchive {
  id: string;
  session_date: string;
  session_title: string;
  summary: string | null;
  topics: string[];
  decisions_made: Array<{ decision: string; context?: string }>;
  files_changed: string[];
  requests_log: Array<{ request: string; status: string; notes?: string }>;
  raw_transcript: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export default function SessionArchivePage() {
  usePageTitle("Session Archives");
  const { user } = useAuth();
  const [archives, setArchives] = useState<SessionArchive[]>([]);
  const [selected, setSelected] = useState<SessionArchive | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    loadArchives();
  }, [user]);

  const loadArchives = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("session-archive", {
        body: { action: "list", limit: 100 },
      });
      if (error) throw error;
      setArchives(data.archives || []);
    } catch (err) {
      toast.error("Failed to load session archives");
    } finally {
      setLoading(false);
    }
  };

  const downloadTranscript = (archive: SessionArchive) => {
    const content = archive.raw_transcript || generateMarkdown(archive);
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `session-${archive.session_date}-${archive.session_title.replace(/\s+/g, "-").toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const generateMarkdown = (archive: SessionArchive): string => {
    let md = `# ${archive.session_title}\n\n`;
    md += `**Date:** ${archive.session_date}\n\n`;
    if (archive.summary) md += `## Summary\n${archive.summary}\n\n`;
    if (archive.topics.length > 0) md += `## Topics\n${archive.topics.map(t => `- ${t}`).join("\n")}\n\n`;
    if (archive.decisions_made.length > 0) {
      md += `## Decisions\n`;
      archive.decisions_made.forEach((d: any) => {
        md += `- **${d.decision}**${d.context ? ` — ${d.context}` : ""}\n`;
      });
      md += "\n";
    }
    if (archive.files_changed.length > 0) md += `## Files Changed\n${archive.files_changed.map(f => `- \`${f}\``).join("\n")}\n\n`;
    if (archive.requests_log.length > 0) {
      md += `## Requests\n`;
      archive.requests_log.forEach((r: any) => {
        const icon = r.status === "done" ? "✅" : r.status === "partial" ? "⚠️" : "❌";
        md += `- ${icon} ${r.request}${r.notes ? ` — ${r.notes}` : ""}\n`;
      });
    }
    return md;
  };

  if (selected) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => setSelected(null)}>
            <ArrowLeft className="w-4 h-4 mr-1" /> Back
          </Button>
          <h1 className="text-xl font-bold text-foreground">{selected.session_title}</h1>
          <Button variant="outline" size="sm" onClick={() => downloadTranscript(selected)} className="ml-auto">
            <Download className="w-4 h-4 mr-1" /> Download
          </Button>
        </div>

        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Calendar className="w-4 h-4" />
          <span>{format(new Date(selected.session_date), "MMMM d, yyyy")}</span>
          {selected.topics.length > 0 && (
            <div className="flex gap-1.5 ml-3">
              {selected.topics.map((t) => (
                <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>
              ))}
            </div>
          )}
        </div>

        {selected.summary && (
          <Card>
            <CardHeader><CardTitle className="text-base">Summary</CardTitle></CardHeader>
            <CardContent><p className="text-sm text-muted-foreground leading-relaxed">{selected.summary}</p></CardContent>
          </Card>
        )}

        {selected.decisions_made.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-base">Decisions Made</CardTitle></CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {selected.decisions_made.map((d: any, i: number) => (
                  <li key={i} className="flex gap-2 text-sm">
                    <span className="text-primary font-bold">•</span>
                    <div>
                      <span className="font-medium text-foreground">{d.decision}</span>
                      {d.context && <span className="text-muted-foreground ml-1">— {d.context}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {selected.requests_log.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-base">Requests & Status</CardTitle></CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {selected.requests_log.map((r: any, i: number) => (
                  <li key={i} className="flex gap-2 text-sm items-start">
                    <span>{r.status === "done" ? "✅" : r.status === "partial" ? "⚠️" : "❌"}</span>
                    <div>
                      <span className="text-foreground">{r.request}</span>
                      {r.notes && <span className="text-muted-foreground ml-1 text-xs">({r.notes})</span>}
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {selected.files_changed.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-base">Files Changed</CardTitle></CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {selected.files_changed.map((f) => (
                  <Badge key={f} variant="outline" className="font-mono text-xs">{f}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {selected.raw_transcript && (
          <Card>
            <CardHeader><CardTitle className="text-base">Raw Transcript</CardTitle></CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-mono leading-relaxed">
                  {selected.raw_transcript}
                </pre>
              </ScrollArea>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Session Archives</h1>
          <p className="text-sm text-muted-foreground mt-1">Historical record of all Lovable development sessions</p>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link to="/dashboard"><ArrowLeft className="w-4 h-4 mr-1" /> Dashboard</Link>
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="py-4">
                <div className="h-4 bg-secondary/60 rounded w-1/3 mb-2" />
                <div className="h-3 bg-secondary/40 rounded w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : archives.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium text-foreground">No session archives yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              At the end of each Lovable session, ask the AI to archive the session. It will be saved here for future reference.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {archives.map((archive) => (
            <Card
              key={archive.id}
              className="cursor-pointer hover:border-primary/30 transition-colors"
              onClick={() => setSelected(archive)}
            >
              <CardContent className="py-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground text-sm truncate">{archive.session_title}</span>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {format(new Date(archive.session_date), "MMM d, yyyy")}
                    </span>
                  </div>
                  {archive.summary && (
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{archive.summary}</p>
                  )}
                  <div className="flex items-center gap-3 mt-1.5">
                    {archive.topics.length > 0 && (
                      <div className="flex items-center gap-1">
                        <Tag className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">{archive.topics.length} topics</span>
                      </div>
                    )}
                    {archive.files_changed.length > 0 && (
                      <div className="flex items-center gap-1">
                        <FileText className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">{archive.files_changed.length} files</span>
                      </div>
                    )}
                    {archive.requests_log.length > 0 && (
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">{archive.requests_log.length} requests</span>
                      </div>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
