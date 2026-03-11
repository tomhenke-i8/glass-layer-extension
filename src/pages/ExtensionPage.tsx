import { Download, Chrome, Code, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/hooks/usePageTitle";

export default function ExtensionPage() {
  usePageTitle("Extension");
  return (
    <div className="space-y-8 animate-slide-up">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Chrome Extension</h2>
        <p className="text-muted-foreground">Install Glass AI to get AI-powered guidance on any website</p>
      </div>

      {/* Installation steps */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border/50 bg-card p-6">
          <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Chrome className="h-5 w-5 text-primary" />
          </div>
          <h3 className="text-lg font-semibold">Installation</h3>
          <ol className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">1</span>
              <span>Download the extension files from <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs">public/extension/</code></span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">2</span>
              <span>Open Chrome → <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs">chrome://extensions</code></span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">3</span>
              <span>Enable "Developer mode" (top right toggle)</span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">4</span>
              <span>Click "Load unpacked" and select the extension folder</span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">5</span>
              <span>Click the Glass AI icon or press <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-xs">Ctrl+Shift+U</kbd></span>
            </li>
          </ol>
        </div>

        <div className="rounded-xl border border-border/50 bg-card p-6">
          <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
            <Code className="h-5 w-5 text-accent" />
          </div>
          <h3 className="text-lg font-semibold">Configuration</h3>
          <div className="mt-4 space-y-4">
            <div>
              <p className="text-sm font-medium">API Endpoint</p>
              <p className="mt-1 text-xs text-muted-foreground">
                The extension connects to your Glass AI backend automatically. The API URL is preconfigured.
              </p>
              <code className="mt-2 block rounded-lg bg-secondary/50 p-3 font-mono text-xs text-primary">
                Preconfigured automatically via extension download
              </code>
            </div>
            <div>
              <p className="text-sm font-medium">Features</p>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                <li>✓ DOM analysis & element detection</li>
                <li>✓ AI-powered step-by-step guidance</li>
                <li>✓ Visual overlays with highlights & arrows</li>
                <li>✓ Session logging & tracking</li>
                <li>✓ Daily productivity reports</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Usage guide */}
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-6">
        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
          <Terminal className="h-5 w-5 text-primary" />
        </div>
        <h3 className="text-lg font-semibold">How It Works</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-border/50 bg-card p-4">
            <p className="text-sm font-semibold text-primary">1. Describe Your Goal</p>
            <p className="mt-1 text-xs text-muted-foreground">
              "Find my claim history", "Change email settings", "Download all invoices"
            </p>
          </div>
          <div className="rounded-lg border border-border/50 bg-card p-4">
            <p className="text-sm font-semibold text-accent">2. Follow the Guide</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Glass AI highlights elements and shows step-by-step instructions directly on the page.
            </p>
          </div>
          <div className="rounded-lg border border-border/50 bg-card p-4">
            <p className="text-sm font-semibold text-success">3. Get Smarter</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Daily AI reports analyze your patterns and suggest tools & automations.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
