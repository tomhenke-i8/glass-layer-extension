import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { Loader2, ListPlus, Users, CheckCircle2, AlertTriangle, RefreshCw, LogOut, ExternalLink, Search } from "lucide-react";
import XListDiscovery from "./XListDiscovery";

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
  const { user } = useAuth();
  const [connectionStatus, setConnectionStatus] = useState<"loading" | "disconnected" | "connected">("loading");
  const [screenName, setScreenName] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);

  const [lists, setLists] = useState<XList[]>([]);
  const [selectedListIds, setSelectedListIds] = useState<string[]>([]);
  const [newListName, setNewListName] = useState("");
  const [isLoadingLists, setIsLoadingLists] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [mergeResult, setMergeResult] = useState<MergeResult | null>(null);

  // Check for stored X credentials on mount
  useEffect(() => {
    if (!user) return;
    checkConnection();
  }, [user]);

  // Handle OAuth callback (check URL for oauth_token & oauth_verifier)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthToken = params.get("oauth_token");
    const oauthVerifier = params.get("oauth_verifier");
    if (oauthToken && oauthVerifier && user) {
      handleOAuthCallback(oauthToken, oauthVerifier);
      // Clean URL
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [user]);

  const checkConnection = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("x-oauth", {
        body: { action: "get_credentials" },
      });
      if (error) throw error;
      if (data?.connected) {
        setConnectionStatus("connected");
        setScreenName(data.screen_name || "");
        loadLists();
      } else {
        setConnectionStatus("disconnected");
      }
    } catch {
      setConnectionStatus("disconnected");
    }
  };

  const handleConnectX = async () => {
    setIsConnecting(true);
    try {
      const callbackUrl = `${window.location.origin}/social-copilot`;
      const { data, error } = await supabase.functions.invoke("x-oauth", {
        body: { action: "request_token", callback_url: callbackUrl },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      // Redirect to X authorization page
      window.location.href = data.auth_url;
    } catch (err: any) {
      toast({ title: "Connection failed", description: err.message, variant: "destructive" });
      setIsConnecting(false);
    }
  };

  const handleOAuthCallback = async (oauthToken: string, oauthVerifier: string) => {
    setConnectionStatus("loading");
    try {
      const { data, error } = await supabase.functions.invoke("x-oauth", {
        body: { action: "exchange_token", oauth_token: oauthToken, oauth_verifier: oauthVerifier },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setScreenName(data.screen_name);
      setConnectionStatus("connected");
      toast({ title: "Connected to X!", description: `Signed in as @${data.screen_name}` });
      loadLists();
    } catch (err: any) {
      toast({ title: "OAuth failed", description: err.message, variant: "destructive" });
      setConnectionStatus("disconnected");
    }
  };

  const handleDisconnect = async () => {
    try {
      await supabase.functions.invoke("x-oauth", {
        body: { action: "disconnect" },
      });
      setConnectionStatus("disconnected");
      setLists([]);
      setSelectedListIds([]);
      setScreenName("");
      toast({ title: "Disconnected", description: "Your X account has been disconnected." });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const [creditsError, setCreditsError] = useState(false);

  const loadLists = async () => {
    setIsLoadingLists(true);
    setCreditsError(false);
    try {
      const { data, error } = await supabase.functions.invoke("x-list-merger", {
        body: { action: "get_owned_lists" },
      });
      if (error) throw error;
      if (data?.error) {
        if (data.error.includes("CreditsDepleted") || data.error.includes("credits")) {
          setCreditsError(true);
          return;
        }
        throw new Error(data.error);
      }
      setLists(data.lists || []);
      if (data.username && !screenName) setScreenName(data.username);
    } catch (err: any) {
      if (err.message?.includes("CreditsDepleted") || err.message?.includes("credits")) {
        setCreditsError(true);
        return;
      }
      toast({ title: "Failed to load lists", description: err.message, variant: "destructive" });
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
      const { data, error } = await supabase.functions.invoke("x-list-merger", {
        body: {
          action: "merge_lists",
          source_list_ids: selectedListIds,
          destination_list_name: newListName.trim(),
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setMergeResult(data);
      toast({ title: "Merge complete!", description: `Added ${data.added} members to "${newListName}".` });
    } catch (err: any) {
      toast({ title: "Merge failed", description: err.message, variant: "destructive" });
    } finally {
      setIsMerging(false);
    }
  };

  // Loading state
  if (connectionStatus === "loading") {
    return (
      <Card className="border-border">
        <CardContent className="p-8 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-sm">Checking X connection…</span>
        </CardContent>
      </Card>
    );
  }

  // Disconnected - show Connect button
  if (connectionStatus === "disconnected") {
    return (
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ListPlus className="h-4 w-4 text-primary" />
            X List Merger
          </CardTitle>
          <CardDescription>
            Merge members from multiple X lists into a new combined list. Connect your X account to get started.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-secondary/30 rounded-lg p-4 text-sm text-muted-foreground space-y-2">
            <p className="font-medium text-foreground">How it works:</p>
            <ol className="list-decimal list-inside space-y-1 text-xs">
              <li>Connect your X account with one click</li>
              <li>Select the lists you want to merge</li>
              <li>Name your new combined list</li>
              <li>We'll deduplicate and add all members automatically</li>
            </ol>
          </div>
          <Button onClick={handleConnectX} disabled={isConnecting} className="w-full gap-2" size="lg">
            {isConnecting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ExternalLink className="h-4 w-4" />
            )}
            {isConnecting ? "Redirecting to X…" : "Connect with X"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Connected - show list merger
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
              Connected as <span className="font-medium text-foreground">@{screenName}</span> · Select lists to merge
            </CardDescription>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={loadLists} disabled={isLoadingLists} title="Refresh lists">
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingLists ? "animate-spin" : ""}`} />
            </Button>
            <Button variant="ghost" size="sm" onClick={handleDisconnect} title="Disconnect X account" className="text-muted-foreground hover:text-destructive">
              <LogOut className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Tabs defaultValue="my-lists">
          <TabsList className="w-full">
            <TabsTrigger value="my-lists" className="flex-1 gap-1.5">
              <ListPlus className="h-3.5 w-3.5" />
              My Lists
            </TabsTrigger>
            <TabsTrigger value="discover" className="flex-1 gap-1.5">
              <Search className="h-3.5 w-3.5" />
              Discover
            </TabsTrigger>
          </TabsList>

          {/* My Lists Tab - Merge */}
          <TabsContent value="my-lists" className="space-y-4 mt-3">
            {/* Source list selection */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Select Source Lists ({selectedListIds.length} selected)
              </label>
              {creditsError ? (
                <div className="flex flex-col items-center py-6 gap-3 text-center">
                  <AlertTriangle className="h-8 w-8 text-amber-500" />
                  <div>
                    <p className="text-sm font-medium text-foreground">X API Credits Depleted</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Your X developer account has no remaining API credits. Visit the{" "}
                      <a href="https://developer.x.com/en/portal/products" target="_blank" rel="noopener noreferrer" className="underline text-primary">
                        X Developer Portal → Billing
                      </a>{" "}
                      to purchase credits or upgrade to the Basic tier.
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={loadLists} disabled={isLoadingLists}>
                    <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isLoadingLists ? "animate-spin" : ""}`} />
                    Retry
                  </Button>
                </div>
              ) : isLoadingLists ? (
                <div className="flex items-center justify-center py-8 gap-2 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Loading lists…</span>
                </div>
              ) : lists.length === 0 ? (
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
              <Card className={mergeResult.failed > 0 ? "border-amber-500/30 bg-amber-500/5" : "border-emerald-500/30 bg-emerald-500/5"}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    {mergeResult.failed === 0 ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-amber-500" />
                    )}
                    <span className="text-sm font-semibold text-foreground">Merge Complete</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-background/60 rounded-lg p-2">
                      <p className="text-lg font-bold text-foreground">{mergeResult.total_unique_members}</p>
                      <p className="text-[10px] text-muted-foreground">Unique Members</p>
                    </div>
                    <div className="bg-background/60 rounded-lg p-2">
                      <p className="text-lg font-bold text-primary">{mergeResult.added}</p>
                      <p className="text-[10px] text-muted-foreground">Added</p>
                    </div>
                    <div className="bg-background/60 rounded-lg p-2">
                      <p className="text-lg font-bold text-destructive">{mergeResult.failed}</p>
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
          </TabsContent>

          {/* Discover Tab */}
          <TabsContent value="discover" className="mt-3">
            <XListDiscovery lists={lists} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
