import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { Loader2, Search, Users, ListPlus, Sparkles, ExternalLink } from "lucide-react";

interface DiscoveredList {
  id: string;
  name: string;
  member_count?: number;
  description?: string;
  source?: string; // "url" | "ai"
}

interface DiscoveredUser {
  id: string;
  name: string;
  username: string;
  followers_count?: number;
  profile_image_url?: string;
  description?: string;
  verified?: boolean;
}

interface Props {
  lists: { id: string; name: string; member_count?: number }[];
  onListsDiscovered?: (lists: DiscoveredList[]) => void;
}

export default function XListDiscovery({ lists, onListsDiscovered }: Props) {
  const [activeTab, setActiveTab] = useState("lists");

  // List discovery state
  const [listSearchQuery, setListSearchQuery] = useState("");
  const [listUrlInput, setListUrlInput] = useState("");
  const [isSearchingLists, setIsSearchingLists] = useState(false);
  const [discoveredLists, setDiscoveredLists] = useState<DiscoveredList[]>([]);
  const [selectedDiscoveredIds, setSelectedDiscoveredIds] = useState<string[]>([]);

  // People search state
  const [peopleQuery, setPeopleQuery] = useState("");
  const [isSearchingPeople, setIsSearchingPeople] = useState(false);
  const [discoveredPeople, setDiscoveredPeople] = useState<DiscoveredUser[]>([]);
  const [selectedPeopleIds, setSelectedPeopleIds] = useState<string[]>([]);

  // Add to list state
  const [targetListName, setTargetListName] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  // --- List Discovery ---
  const handleListUrlLookup = async () => {
    if (!listUrlInput.trim()) return;
    setIsSearchingLists(true);
    try {
      // Extract list ID from URL like https://x.com/i/lists/123456
      const match = listUrlInput.match(/lists\/(\d+)/);
      const listId = match ? match[1] : listUrlInput.trim();

      // Validate that the ID is numeric
      if (!/^\d+$/.test(listId)) {
        toast({
          title: "Invalid list ID",
          description: "Please paste a valid X list URL (e.g. https://x.com/i/lists/123456) or a numeric list ID.",
          variant: "destructive",
        });
        setIsSearchingLists(false);
        return;
      }

      const { data, error } = await supabase.functions.invoke("x-list-merger", {
        body: { action: "lookup_list", list_id: listId },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      if (data?.list) {
        const found: DiscoveredList = {
          id: data.list.id,
          name: data.list.name,
          member_count: data.list.member_count,
          description: data.list.description,
          source: "url",
        };
        setDiscoveredLists(prev => {
          const exists = prev.some(l => l.id === found.id);
          return exists ? prev : [...prev, found];
        });
        toast({ title: "List found!", description: `"${found.name}" with ${found.member_count ?? "?"} members` });
      }
    } catch (err: any) {
      toast({ title: "List not found", description: err.message, variant: "destructive" });
    } finally {
      setIsSearchingLists(false);
      setListUrlInput("");
    }
  };

  const handleAIListSearch = async () => {
    if (!listSearchQuery.trim()) return;
    setIsSearchingLists(true);
    try {
      const { data, error } = await supabase.functions.invoke("contextual-search", {
        body: {
          query: `Find popular X (Twitter) lists about "${listSearchQuery}". Return a list of X list URLs (https://x.com/i/lists/...) with the list name and what they cover. Focus on curated, actively maintained lists.`,
          options: { model: "sonar" },
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      // Parse list URLs from the AI response
      const answer: string = data?.answer || "";
      const urlMatches = answer.matchAll(/(?:https?:\/\/)?(?:x\.com|twitter\.com)\/i\/lists\/(\d+)/g);
      const foundIds = new Set<string>();

      for (const m of urlMatches) {
        foundIds.add(m[1]);
      }

      if (foundIds.size === 0) {
        toast({
          title: "Search complete",
          description: "No list URLs found. Try a different topic or paste a list URL directly.",
        });
        return;
      }

      // Look up each found list
      let added = 0;
      for (const listId of foundIds) {
        try {
          const { data: lookupData } = await supabase.functions.invoke("x-list-merger", {
            body: { action: "lookup_list", list_id: listId },
          });
          if (lookupData?.list) {
            const found: DiscoveredList = {
              id: lookupData.list.id,
              name: lookupData.list.name,
              member_count: lookupData.list.member_count,
              description: lookupData.list.description,
              source: "ai",
            };
            setDiscoveredLists(prev => {
              const exists = prev.some(l => l.id === found.id);
              return exists ? prev : [...prev, found];
            });
            added++;
          }
        } catch {
          // Skip invalid lists
        }
      }

      toast({
        title: `Found ${added} list${added !== 1 ? "s" : ""}`,
        description: added > 0 ? "Select lists to import members from." : "Try different search terms.",
      });
    } catch (err: any) {
      toast({ title: "Search failed", description: err.message, variant: "destructive" });
    } finally {
      setIsSearchingLists(false);
    }
  };

  // --- People Search ---
  const handlePeopleSearch = async () => {
    if (!peopleQuery.trim()) return;
    setIsSearchingPeople(true);
    try {
      const { data, error } = await supabase.functions.invoke("x-list-merger", {
        body: { action: "search_users", query: peopleQuery.trim() },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setDiscoveredPeople(data?.users || []);
    } catch (err: any) {
      toast({ title: "Search failed", description: err.message, variant: "destructive" });
    } finally {
      setIsSearchingPeople(false);
    }
  };

  // --- Add to list ---
  const handleAddToList = async () => {
    const hasLists = selectedDiscoveredIds.length > 0;
    const hasPeople = selectedPeopleIds.length > 0;
    if (!hasLists && !hasPeople) return;
    if (!targetListName.trim()) {
      toast({ title: "Name your list", description: "Enter a name for the destination list.", variant: "destructive" });
      return;
    }

    setIsAdding(true);
    try {
      // If lists selected, merge their members
      if (hasLists) {
        const { data, error } = await supabase.functions.invoke("x-list-merger", {
          body: {
            action: "merge_lists",
            source_list_ids: selectedDiscoveredIds,
            destination_list_name: targetListName.trim(),
          },
        });
        if (error) throw error;
        if (data?.error) throw new Error(data.error);
        toast({ title: "Lists merged!", description: `Added ${data.added} members from ${selectedDiscoveredIds.length} list(s).` });
      }

      // If people selected, add them directly
      if (hasPeople) {
        const { data, error } = await supabase.functions.invoke("x-list-merger", {
          body: {
            action: "add_users_to_list",
            user_ids: selectedPeopleIds,
            list_name: !hasLists ? targetListName.trim() : undefined,
          },
        });
        if (error) throw error;
        if (data?.error) throw new Error(data.error);
        toast({ title: "People added!", description: `Added ${data.added} people to the list.` });
      }

      setSelectedDiscoveredIds([]);
      setSelectedPeopleIds([]);
      setTargetListName("");
    } catch (err: any) {
      toast({ title: "Failed", description: err.message, variant: "destructive" });
    } finally {
      setIsAdding(false);
    }
  };

  const totalSelected = selectedDiscoveredIds.length + selectedPeopleIds.length;

  return (
    <div className="space-y-4">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full">
          <TabsTrigger value="lists" className="flex-1 gap-1.5">
            <ListPlus className="h-3.5 w-3.5" />
            Discover Lists
          </TabsTrigger>
          <TabsTrigger value="people" className="flex-1 gap-1.5">
            <Users className="h-3.5 w-3.5" />
            Find People
          </TabsTrigger>
        </TabsList>

        {/* Lists Discovery Tab */}
        <TabsContent value="lists" className="space-y-3 mt-3">
          {/* URL/ID Lookup */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Paste List URL or ID
            </label>
            <div className="flex gap-2">
              <Input
                placeholder="https://x.com/i/lists/123456 or list ID"
                value={listUrlInput}
                onChange={e => setListUrlInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleListUrlLookup()}
                className="text-sm"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={handleListUrlLookup}
                disabled={isSearchingLists || !listUrlInput.trim()}
              >
                {isSearchingLists ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>

          {/* AI Topic Search */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-primary" />
              AI List Search
            </label>
            <div className="flex gap-2">
              <Input
                placeholder="e.g. AI builders, crypto VCs, indie hackers"
                value={listSearchQuery}
                onChange={e => setListSearchQuery(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleAIListSearch()}
                className="text-sm"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={handleAIListSearch}
                disabled={isSearchingLists || !listSearchQuery.trim()}
              >
                {isSearchingLists ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>

          {/* Discovered Lists */}
          {discoveredLists.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Found Lists ({selectedDiscoveredIds.length}/{discoveredLists.length} selected)
              </label>
              <div className="max-h-48 overflow-y-auto space-y-1 rounded-lg border border-border p-2">
                {discoveredLists.map(list => (
                  <label
                    key={list.id}
                    className="flex items-center gap-3 p-2 rounded-md hover:bg-secondary/40 cursor-pointer transition-colors"
                  >
                    <Checkbox
                      checked={selectedDiscoveredIds.includes(list.id)}
                      onCheckedChange={() =>
                        setSelectedDiscoveredIds(prev =>
                          prev.includes(list.id) ? prev.filter(id => id !== list.id) : [...prev, list.id]
                        )
                      }
                    />
                    <div className="flex-1 min-w-0">
                      <span className="text-sm text-foreground block truncate">{list.name}</span>
                      {list.description && (
                        <span className="text-[10px] text-muted-foreground block truncate">{list.description}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {list.member_count != null && (
                        <Badge variant="secondary" className="text-[10px]">{list.member_count}</Badge>
                      )}
                      {list.source === "ai" && (
                        <Sparkles className="h-3 w-3 text-primary" />
                      )}
                      <a
                        href={`https://x.com/i/lists/${list.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={e => e.stopPropagation()}
                        className="text-muted-foreground hover:text-primary"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}
        </TabsContent>

        {/* People Search Tab */}
        <TabsContent value="people" className="space-y-3 mt-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Search X Users
            </label>
            <div className="flex gap-2">
              <Input
                placeholder="Search by name, username, or topic"
                value={peopleQuery}
                onChange={e => setPeopleQuery(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handlePeopleSearch()}
                className="text-sm"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={handlePeopleSearch}
                disabled={isSearchingPeople || !peopleQuery.trim()}
              >
                {isSearchingPeople ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>

          {/* People Results */}
          {discoveredPeople.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Results ({selectedPeopleIds.length}/{discoveredPeople.length} selected)
              </label>
              <div className="max-h-60 overflow-y-auto space-y-1 rounded-lg border border-border p-2">
                {discoveredPeople.map(user => (
                  <label
                    key={user.id}
                    className="flex items-center gap-3 p-2 rounded-md hover:bg-secondary/40 cursor-pointer transition-colors"
                  >
                    <Checkbox
                      checked={selectedPeopleIds.includes(user.id)}
                      onCheckedChange={() =>
                        setSelectedPeopleIds(prev =>
                          prev.includes(user.id) ? prev.filter(id => id !== user.id) : [...prev, user.id]
                        )
                      }
                    />
                    {user.profile_image_url && (
                      <img
                        src={user.profile_image_url}
                        alt=""
                        className="h-8 w-8 rounded-full shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-medium text-foreground truncate">{user.name}</span>
                        {user.verified && (
                          <Badge variant="secondary" className="text-[8px] px-1">✓</Badge>
                        )}
                      </div>
                      <span className="text-[11px] text-muted-foreground">@{user.username}</span>
                      {user.description && (
                        <span className="text-[10px] text-muted-foreground block truncate mt-0.5">{user.description}</span>
                      )}
                    </div>
                    {user.followers_count != null && (
                      <Badge variant="outline" className="text-[10px] shrink-0">
                        {user.followers_count >= 1000 ? `${(user.followers_count / 1000).toFixed(1)}K` : user.followers_count}
                      </Badge>
                    )}
                  </label>
                ))}
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Add to List action (shared across tabs) */}
      {totalSelected > 0 && (
        <div className="space-y-2 pt-2 border-t border-border">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Add {totalSelected} selected to new list
          </label>
          <Input
            placeholder="Name for the new list"
            value={targetListName}
            onChange={e => setTargetListName(e.target.value)}
            className="text-sm"
          />
          <Button
            onClick={handleAddToList}
            disabled={isAdding || !targetListName.trim()}
            className="w-full gap-2"
          >
            {isAdding ? <Loader2 className="h-4 w-4 animate-spin" /> : <ListPlus className="h-4 w-4" />}
            {isAdding ? "Adding…" : `Create List with ${totalSelected} Selection${totalSelected > 1 ? "s" : ""}`}
          </Button>
        </div>
      )}
    </div>
  );
}
