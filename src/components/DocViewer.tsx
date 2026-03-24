import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, Maximize2, Minimize2, X } from "lucide-react";

interface DocViewerProps {
  url: string;
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function DocViewer({ url, title, open, onOpenChange }: DocViewerProps) {
  const isPdf = url.toLowerCase().endsWith(".pdf");
  const viewUrl = isPdf ? `${url}#toolbar=1&navpanes=0` : url;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[95vw] h-[85vh] flex flex-col p-0 gap-0">
        <DialogHeader className="flex flex-row items-center justify-between px-4 py-3 border-b border-border shrink-0">
          <DialogTitle className="text-sm font-medium truncate pr-4">{title}</DialogTitle>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="ghost" size="sm" asChild>
              <a href={url} download className="flex items-center gap-1.5">
                <Download className="h-3.5 w-3.5" />
                <span className="text-xs">Download</span>
              </a>
            </Button>
          </div>
        </DialogHeader>
        <div className="flex-1 min-h-0">
          {isPdf ? (
            <iframe
              src={viewUrl}
              className="w-full h-full border-0"
              title={title}
            />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
              <div className="text-center space-y-3">
                <p>This file type can't be previewed inline.</p>
                <Button variant="outline" size="sm" asChild>
                  <a href={url} download>
                    <Download className="h-3.5 w-3.5 mr-2" />
                    Download to view
                  </a>
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
