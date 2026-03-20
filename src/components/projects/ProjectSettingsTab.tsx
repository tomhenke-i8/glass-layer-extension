import { useState } from "react";
import { getPublicOrigin } from "@/lib/public-url";
import { Project } from "@/hooks/useProjects";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Copy, ExternalLink, Share2, Users } from "lucide-react";

interface Props {
  project: Project;
}

export default function ProjectSettingsTab({ project }: Props) {
  const [peerSharing, setPeerSharing] = useState(project.allow_peer_sharing);
  const [saving, setSaving] = useState(false);

  const shareUrl = project.share_slug
    ? `${window.location.origin}/p/${project.share_slug}`
    : null;

  const handleTogglePeerSharing = async (checked: boolean) => {
    setPeerSharing(checked);
    setSaving(true);
    try {
      const { error } = await supabase
        .from("projects" as any)
        .update({ allow_peer_sharing: checked } as any)
        .eq("id", project.id);
      if (error) throw error;
      toast.success(checked ? "Peer sharing enabled" : "Peer sharing disabled");
    } catch {
      setPeerSharing(!checked);
      toast.error("Failed to update");
    } finally {
      setSaving(false);
    }
  };

  const generateShareSlug = async () => {
    const slug = `${project.project_type}-${project.id.slice(0, 8)}`;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("projects" as any)
        .update({ share_slug: slug } as any)
        .eq("id", project.id);
      if (error) throw error;
      toast.success("Share link generated");
      window.location.reload();
    } catch {
      toast.error("Failed to generate link");
    } finally {
      setSaving(false);
    }
  };

  const copyShareUrl = () => {
    if (shareUrl) {
      navigator.clipboard.writeText(shareUrl);
      toast.success("Link copied!");
    }
  };

  return (
    <div className="space-y-4 mt-4">
      {/* Sharing */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Share2 className="w-4 h-4 text-primary" /> Sharing & Access
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {shareUrl ? (
            <div className="space-y-2">
              <Label>Share Link</Label>
              <div className="flex items-center gap-2">
                <Input value={shareUrl} readOnly className="font-mono text-xs" />
                <Button variant="outline" size="icon" onClick={copyShareUrl}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="outline" onClick={generateShareSlug} disabled={saving}>
              <ExternalLink className="w-4 h-4 mr-2" /> Generate Share Link
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Social features */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" /> Social Features
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Peer Sharing</Label>
              <p className="text-xs text-muted-foreground">Allow participants to see and interact with each other's contributions</p>
            </div>
            <Switch checked={peerSharing} onCheckedChange={handleTogglePeerSharing} disabled={saving} />
          </div>
        </CardContent>
      </Card>

      {/* Project info */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Project Info</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Type</span>
            <Badge variant="outline">{project.project_type}</Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Status</span>
            <Badge variant="outline">{project.status}</Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">ID</span>
            <span className="font-mono text-xs text-muted-foreground">{project.id.slice(0, 12)}...</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
