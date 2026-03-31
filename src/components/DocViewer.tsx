import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, ExternalLink } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { ScrollArea } from "@/components/ui/scroll-area";

interface DocViewerProps {
  url: string;
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

async function downloadBlob(url: string, filename: string) {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(blobUrl);
  } catch {
    window.open(url, "_blank");
  }
}

export default function DocViewer({ url, title, open, onOpenChange }: DocViewerProps) {
  const ext = title.split(".").pop()?.toLowerCase() || url.split("?")[0].split(".").pop()?.toLowerCase() || "";
  const isPdf = ext === "pdf";
  const isMd = ext === "md";
  const isDocx = ext === "docx";
  const viewUrl = isPdf ? `${url}#toolbar=1&navpanes=0` : url;

  const [mdContent, setMdContent] = useState<string | null>(null);
  const [mdLoading, setMdLoading] = useState(false);

  useEffect(() => {
    if (open && isMd && !mdContent) {
      setMdLoading(true);
      fetch(url)
        .then(r => r.text())
        .then(text => setMdContent(text))
        .catch(() => setMdContent("*Failed to load document.*"))
        .finally(() => setMdLoading(false));
    }
    if (!open) setMdContent(null);
  }, [open, url, isMd]);

  const filename = title.includes(".") ? title : `${title}.${ext}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[95vw] h-[85vh] flex flex-col p-0 gap-0">
        <DialogHeader className="flex flex-row items-center justify-between px-4 py-3 border-b border-border shrink-0">
          <DialogTitle className="text-sm font-medium truncate pr-4">{title}</DialogTitle>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="ghost" size="sm" onClick={() => window.open(url, "_blank")}>
              <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
              <span className="text-xs">Open</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => downloadBlob(url, filename)}>
              <Download className="h-3.5 w-3.5 mr-1.5" />
              <span className="text-xs">Download</span>
            </Button>
          </div>
        </DialogHeader>
        <div className="flex-1 min-h-0">
          {isPdf ? (
            <iframe src={viewUrl} className="w-full h-full border-0" title={title} />
          ) : isMd ? (
            <ScrollArea className="h-full">
              <div className="prose prose-sm dark:prose-invert max-w-none p-6">
                {mdLoading ? (
                  <p className="text-muted-foreground animate-pulse">Loading…</p>
                ) : (
                  <ReactMarkdown>{mdContent || ""}</ReactMarkdown>
                )}
              </div>
            </ScrollArea>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
              <div className="text-center space-y-3">
                <p>This file type ({ext.toUpperCase()}) can't be previewed inline.</p>
                <Button variant="outline" size="sm" onClick={() => downloadBlob(url, filename)}>
                  <Download className="h-3.5 w-3.5 mr-2" />
                  Download to view
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export { downloadBlob };
