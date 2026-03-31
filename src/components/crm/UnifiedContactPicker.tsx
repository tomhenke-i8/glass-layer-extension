import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, UserPlus, CheckCircle2, Layers, Mail } from "lucide-react";
import { useUnifiedContactSearch, UnifiedContact } from "@/hooks/useUnifiedContactSearch";

interface UnifiedContactPickerProps {
  onSelect: (contact: UnifiedContact) => void;
  placeholder?: string;
  className?: string;
}

/**
 * Unified contact picker — searches CRM contacts first (green),
 * then shadow pool (gray) with one-click promote.
 */
export default function UnifiedContactPicker({
  onSelect,
  placeholder = "Search contacts...",
  className,
}: UnifiedContactPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { crmResults, shadowResults, promote, isPromoting } = useUnifiedContactSearch(search);

  const hasResults = crmResults.length > 0 || shadowResults.length > 0;

  const handleSelect = (contact: UnifiedContact) => {
    onSelect(contact);
    setSearch("");
    setOpen(false);
  };

  const handlePromoteAndSelect = (contact: UnifiedContact) => {
    promote(contact);
    onSelect(contact);
    setSearch("");
    setOpen(false);
  };

  const displayName = (c: UnifiedContact) => {
    if (c.first_name || c.last_name) return `${c.first_name || ""} ${c.last_name || ""}`.trim();
    if (c.display_name) return c.display_name;
    return c.email;
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className={`justify-start font-normal ${className || "w-full"}`}>
          <Search className="h-4 w-4 mr-2 text-muted-foreground" />
          {placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[360px] p-0" align="start">
        <div className="p-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Type to search all contacts..."
              className="pl-8 h-8 text-sm"
              autoFocus
            />
          </div>
        </div>

        {search.length >= 2 && (
          <div className="max-h-72 overflow-y-auto">
            {/* CRM contacts — prioritized */}
            {crmResults.length > 0 && (
              <div>
                <div className="px-3 py-1.5 text-xs font-medium text-muted-foreground flex items-center gap-1.5 bg-muted/50">
                  <CheckCircle2 className="h-3 w-3 text-primary" />
                  Your Contacts
                </div>
                {crmResults.slice(0, 8).map((c) => (
                  <button
                    key={c.id}
                    className="w-full flex items-center gap-3 px-3 py-2 text-sm hover:bg-secondary transition-colors"
                    onClick={() => handleSelect(c)}
                  >
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-xs shrink-0">
                      {(c.first_name?.[0] || c.email?.[0] || "?").toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <p className="font-medium truncate text-xs">{displayName(c)}</p>
                      <p className="text-xs text-muted-foreground truncate">{c.email}</p>
                    </div>
                    {c.company && (
                      <span className="text-xs text-muted-foreground truncate max-w-[80px]">{c.company}</span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Shadow pool — secondary */}
            {shadowResults.length > 0 && (
              <div>
                <div className="px-3 py-1.5 text-xs font-medium text-muted-foreground flex items-center gap-1.5 bg-muted/50 border-t">
                  <Layers className="h-3 w-3" />
                  Shadow Pool — click to use & add
                </div>
                {shadowResults.map((c) => (
                  <button
                    key={c.id}
                    className="w-full flex items-center gap-3 px-3 py-2 text-sm hover:bg-secondary transition-colors group"
                    onClick={() => handlePromoteAndSelect(c)}
                    disabled={isPromoting}
                  >
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-muted-foreground font-semibold text-xs shrink-0">
                      {(c.first_name?.[0] || c.email?.[0] || "?").toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <p className="font-medium truncate text-xs">{displayName(c)}</p>
                      <p className="text-xs text-muted-foreground truncate">{c.email}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {c.source_account && (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0">{c.source_account}</Badge>
                      )}
                      <UserPlus className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </button>
                ))}
              </div>
            )}

            {!hasResults && (
              <div className="px-3 py-4 text-center">
                <Mail className="h-6 w-6 mx-auto text-muted-foreground/30 mb-1" />
                <p className="text-xs text-muted-foreground">No contacts found for "{search}"</p>
              </div>
            )}
          </div>
        )}

        {search.length < 2 && (
          <div className="px-3 py-4 text-center">
            <p className="text-xs text-muted-foreground">Type at least 2 characters to search</p>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
