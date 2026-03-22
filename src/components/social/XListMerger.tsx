import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/hooks/use-toast";
import { Loader2, ListPlus, Users, CheckCircle2, AlertTriangle, RefreshCw } from "lucide-react";

interface XList {
  id: string;
  name: string;
  member_count?: number;
}

interface MergeResult {
  target_list_id: string;
  created_list?: { id: string; name: string };
  total_unique_members: number;
  added: number;
  failed: number;
  errors: string[];
}

export default function XListMerger() {
  const [accessToken, setAccessToken] = useState("");
  const [accessTokenSecret, setAccessTokenSecret] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState("");

  const [lists, setLists] = useState<XList[]>([]);
  const [selectedListIds, setSelectedListIds] = useState<string[]>([]);
  const [newListName, setNewListName] = useState("");
  const [isLoadingLists, setIsLoadingLists] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [mergeResult, setMergeResult] = useState<MergeResult | null>(null);

  const invokeFunction = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke("x-list-merger", {
      body: { ...body, access_token: accessToken, access_token_secret: accessTokenSecret },
    });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    return data;
  };

  const handleConnect = async () => {
    if (!accessToken.trim() || !accessTokenSecret.trim()) {
      toast({ title: "Missing credentials", description: "Enter your Access Token and Secret.", variant: "destructive" });
      return;
    }
    setIsLoadingLists(true);
    try {
      const data = await invokeFunction({ action: "get_owned_lists" });
      setLists(data.lists || []);
      setUsername(data.username);
      setIsAuthenticated(true);
      toast({ title: "Connected!", description: `Signed in as @${data.username}. Found ${data.lists?.length || 0} lists.` });
    } catch (err: any) {
      toast({ title: "Connection failed", description: err.message, variant: "destructive" });
    } finally {
      setIsLoadingLists(false);
    }
  };

  const toggleList = (listId: string) => {
    setSelectedListIds(prev =>
      prev.includes(listId) ? prev.filter(id => id !== listId) : [...prev, listId]
    );
  };

  const handleMerge = async () => {
    if (selectedListIds.length < 2) {
      toast({ title: "Select at least 2 lists", description: "Pick multiple source lists to merge.", variant: "destructive" });
      return;
    }
    if (!newListName.trim()) {
      toast({ title: "Name your list", description: "Enter a name for the merged list.", variant: "destructive" });
      return;
    }
    setIsMerging(true);
    setMergeResult(null);
    try {
      const data = await invokeFunction({
        action: "merge_lists",
        source_list_ids: selectedListIds,
        destination_list_name: newListName.trim(),
      });
      setMergeResult(data);
      toast({
        title: "Merge complete!",
        description: `Added ${data.added} members to "${newListName}".`,
      });
    } catch (err: any) {
      toast({ title: "Merge failed", description: err.message, variant: "destructive" });
    } finally {
      setIsMerging(false);
    }
  };

  const handleRefreshLists = async () => {
    setIsLoadingLists(true);
    try {
      const data = await invokeFunction({ action: "get_owned_lists" });
      setLists(data.lists || []);
    } catch (err: any) {
      toast({ title: "Refresh failed", description: err.message, variant: "destructive" });
    } finally {
      setIsLoadingLists(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ListPlus className="h-4 w-4 text-primary" />
            X List Merger
          </CardTitle>
          <CardDescription>
            Merge members from multiple X lists into a new combined list. To get started, enter your X Access Token and Secret.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-secondary/30 rounded-lg p-3 text-xs text-muted-foreground space-y-1">
            <p className="font-medium text-foreground">How to get your tokens:</p>
            <ol className="list-decimal list-inside space-y-0.5">
              <li>Go to your X Developer Portal → your app → Keys & Tokens</li>
              <li>Under "Authentication Tokens", generate an Access Token & Secret</li>
              <li>Make sure your app has <strong>Read and Write</strong> permissions</li>
            </ol>
          </div>
          <div className="space-y-2">
            <Input
              placeholder="Access Token"
              value={accessToken}
              onChange={e => setAccessToken(e.target.value)}
              type="password"
              className="text-sm font-mono"
            />
            <Input
              placeholder="Access Token Secret"
              value={accessTokenSecret}
              onChange={e => setAccessTokenSecret(e.target.value)}
              type="password"
              className="text-sm font-mono"
            />
          </div>
          <Button onClick={handleConnect} disabled={isLoadingLists} className="w-full gap-2">
            {isLoadingLists ? <Loader2 className="h-4 w-4 animate-spin" /> : <Users className="h-4 w-4" />}
            Connect & Load Lists
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <ListPlus className="h-4 w-4 text-primary" />
              X List Merger
            </CardTitle>
            <CardDescription className="mt-1">
              Connected as <span className="font-medium text-foreground">@{username}</span> · Select lists to merge
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={handleRefreshLists} disabled={isLoadingLists}>
            <RefreshCw className={`h-3.5 w-3.5 ${isLoadingLists ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Source list selection */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Select Source Lists ({selectedListIds.length} selected)
          </label>
          {lists.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No lists found on your account.</p>
          ) : (
            <div className="max-h-60 overflow-y-auto space-y-1 rounded-lg border border-border p-2">
              {lists.map(list => (
                <label
                  key={list.id}
                  className="flex items-center gap-3 p-2 rounded-md hover:bg-secondary/40 cursor-pointer transition-colors"
                >
                  <Checkbox
                    checked={selectedListIds.includes(list.id)}
                    onCheckedChange={() => toggleList(list.id)}
                  />
                  <span className="text-sm text-foreground flex-1">{list.name}</span>
                  {list.member_count != null && (
                    <Badge variant="secondary" className="text-[10px]">{list.member_count} members</Badge>
                  )}
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Destination */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">New List Name</label>
          <Input
            placeholder="e.g. AI Builders Master List"
            value={newListName}
            onChange={e => setNewListName(e.target.value)}
            className="text-sm"
          />
        </div>

        <Button
          onClick={handleMerge}
          disabled={isMerging || selectedListIds.length < 2 || !newListName.trim()}
          className="w-full gap-2"
          size="lg"
        >
          {isMerging ? <Loader2 className="h-4 w-4 animate-spin" /> : <ListPlus className="h-4 w-4" />}
          {isMerging ? "Merging lists…" : `Merge ${selectedListIds.length} Lists`}
        </Button>

        {/* Result */}
        {mergeResult && (
          <Card className={mergeResult.failed > 0 ? "border-yellow-500/30 bg-yellow-500/5" : "border-green-500/30 bg-green-500/5"}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center gap-2">
                {mergeResult.failed === 0 ? (
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-yellow-500" />
                )}
                <span className="text-sm font-semibold text-foreground">
                  Merge Complete
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-background/60 rounded-lg p-2">
                  <p className="text-lg font-bold text-foreground">{mergeResult.total_unique_members}</p>
                  <p className="text-[10px] text-muted-foreground">Unique Members</p>
                </div>
                <div className="bg-background/60 rounded-lg p-2">
                  <p className="text-lg font-bold text-green-500">{mergeResult.added}</p>
                  <p className="text-[10px] text-muted-foreground">Added</p>
                </div>
                <div className="bg-background/60 rounded-lg p-2">
                  <p className="text-lg font-bold text-yellow-500">{mergeResult.failed}</p>
                  <p className="text-[10px] text-muted-foreground">Failed</p>
                </div>
              </div>
              {mergeResult.errors.length > 0 && (
                <div className="text-[10px] text-muted-foreground mt-2 space-y-0.5">
                  {mergeResult.errors.map((e, i) => <p key={i}>⚠ {e}</p>)}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  );
}
