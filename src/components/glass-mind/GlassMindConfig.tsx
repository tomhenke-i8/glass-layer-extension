import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { FolderOpen, Save, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  getGlassMindConfig,
  setGlassMindConfig,
  ensureGlassMindDirs,
  openGlassMindFolder,
  type GlassMindConfig as ConfigType,
} from "@/lib/glass-mind-bridge";

interface GlassMindConfigProps {
  onConfigSaved: () => void;
}

export function GlassMindConfigPanel({ onConfigSaved }: GlassMindConfigProps) {
  const [config, setConfig] = useState<ConfigType>({ root_path: "", auto_process: false });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getGlassMindConfig().then((c) => {
      if (c) setConfig(c);
    });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const success = await setGlassMindConfig(config);
      if (success) {
        await ensureGlassMindDirs();
        toast.success("Configuration saved", { description: `Root: ${config.root_path}` });
        onConfigSaved();
      } else {
        toast.error("Failed to save configuration");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Glass Mind Settings</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="root-path">Glass Mind Root Path</Label>
          <div className="flex gap-2">
            <Input
              id="root-path"
              value={config.root_path}
              onChange={(e) => setConfig({ ...config, root_path: e.target.value })}
              placeholder="C:\Users\you\glass-mind"
              className="font-mono text-sm"
            />
            <Button variant="outline" size="icon" onClick={openGlassMindFolder} title="Open folder">
              <FolderOpen className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            The folder containing raw/, wiki/, and outputs/ directories.
          </p>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="auto-process">Auto-process on drop</Label>
            <p className="text-xs text-muted-foreground">
              Automatically process new files in raw/ (Phase 2)
            </p>
          </div>
          <Switch
            id="auto-process"
            checked={config.auto_process}
            onCheckedChange={(checked) => setConfig({ ...config, auto_process: checked })}
            disabled
          />
        </div>

        <Button onClick={handleSave} disabled={saving} className="gap-2">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Settings
        </Button>
      </CardContent>
    </Card>
  );
}
