import { useSearchParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, ExternalLink } from "lucide-react";

export default function DocViewerPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const url = params.get("url") || "";
  const title = params.get("title") || "Document";
  const isPdf = url.toLowerCase().endsWith(".pdf");

  if (!url) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background text-muted-foreground">
        No document URL provided.
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-card shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-sm font-medium text-foreground truncate">{title}</h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="ghost" size="sm" asChild>
            <a href={url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
              Open
            </a>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={url} download>
              <Download className="h-3.5 w-3.5 mr-1.5" />
              Download
            </a>
          </Button>
        </div>
      </header>
      <div className="flex-1 min-h-0">
        {isPdf ? (
          <iframe
            src={`${url}#toolbar=1&navpanes=0`}
            className="w-full h-full border-0"
            title={title}
          />
        ) : (
          <div className="flex items-center justify-center h-full text-muted-foreground">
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
    </div>
  );
}
