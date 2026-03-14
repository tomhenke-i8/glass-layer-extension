/**
 * OutreachDraftReview — Review, edit, and approve multi-channel outreach drafts.
 * The agent generates drafts per channel; user reviews and can modify before sending.
 */
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, Edit3, Check, Copy, ChevronDown, ChevronUp,
  MessageSquare, Linkedin, Youtube, Globe, Mail, Star, Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const CHANNEL_ICONS: Record<string, React.ReactNode> = {
  x_dm: <MessageSquare className="h-4 w-4" />,
  linkedin_message: <Linkedin className="h-4 w-4" />,
  youtube_email: <Youtube className="h-4 w-4" />,
  contact_form: <Globe className="h-4 w-4" />,
  direct_email: <Mail className="h-4 w-4" />,
};

const CHANNEL_LABELS: Record<string, string> = {
  x_dm: "X DM",
  linkedin_message: "LinkedIn",
  youtube_email: "YouTube Email",
  contact_form: "Contact Form",
  direct_email: "Direct Email",
};

const CHANNEL_COLORS: Record<string, string> = {
  x_dm: "bg-foreground/10 text-foreground",
  linkedin_message: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  youtube_email: "bg-red-500/10 text-red-600 dark:text-red-400",
  contact_form: "bg-green-500/10 text-green-600 dark:text-green-400",
  direct_email: "bg-primary/10 text-primary",
};

interface ChannelDraft {
  message?: string;
  follow_up?: string;
  char_count?: number;
  subject?: string;
  body?: string;
  follow_up_subject?: string;
  follow_up_body?: string;
  connection_note?: string;
  name_field?: string;
  email_field?: string;
  subject_field?: string;
  message_field?: string;
}

interface OutreachDraftData {
  target_name: string;
  personalization_notes: string;
  recommended_channel: string;
  drafts: Record<string, ChannelDraft>;
  channel_definitions?: Record<string, { label: string; bestFor: string }>;
  audit_link?: string;
  generated_at?: string;
}

interface OutreachDraftReviewProps {
  data: OutreachDraftData;
  onApprove: (channel: string, draft: ChannelDraft, edits: Record<string, string>) => void;
  onRegenerate?: (channel: string) => void;
  className?: string;
}

export default function OutreachDraftReview({ data, onApprove, onRegenerate, className }: OutreachDraftReviewProps) {
  const channels = Object.keys(data.drafts);
  const [activeChannel, setActiveChannel] = useState(data.recommended_channel || channels[0]);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, Record<string, string>>>({});
  const [showFollowUp, setShowFollowUp] = useState<Record<string, boolean>>({});
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const getEditedValue = (channel: string, field: string, original: string) => {
    return edits[channel]?.[field] ?? original;
  };

  const setEditValue = (channel: string, field: string, value: string) => {
    setEdits(prev => ({
      ...prev,
      [channel]: { ...prev[channel], [field]: value },
    }));
  };

  const copyToClipboard = (text: string, fieldId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldId);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopiedField(null), 2000);
  };

  const renderDraftField = (channel: string, field: string, label: string, value: string | undefined, multiline = true) => {
    if (!value) return null;
    const fieldId = `${channel}-${field}`;
    const editedValue = getEditedValue(channel, field, value);
    const isEditing = editingField === fieldId;
    const isEdited = edits[channel]?.[field] !== undefined;

    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</span>
          <div className="flex gap-1">
            {isEdited && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">
                edited
              </Badge>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => copyToClipboard(editedValue, fieldId)}
            >
              {copiedField === fieldId ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setEditingField(isEditing ? null : fieldId)}
            >
              <Edit3 className="h-3 w-3" />
            </Button>
          </div>
        </div>
        {isEditing ? (
          <Textarea
            value={editedValue}
            onChange={(e) => setEditValue(channel, field, e.target.value)}
            className="min-h-[80px] text-sm font-mono"
            autoFocus
            onBlur={() => setEditingField(null)}
          />
        ) : (
          <div
            className="text-sm bg-muted/50 rounded-md p-3 whitespace-pre-wrap cursor-pointer hover:bg-muted/70 transition-colors"
            onClick={() => setEditingField(fieldId)}
          >
            {editedValue}
          </div>
        )}
        {field === "message" && channel === "x_dm" && (
          <span className="text-[10px] text-muted-foreground">
            {editedValue.length} chars
            {editedValue.length > 280 && " ⚠️ over 280 limit for single tweet"}
          </span>
        )}
      </div>
    );
  };

  const renderChannelDraft = (channel: string) => {
    const draft = data.drafts[channel];
    if (!draft) return null;
    const hasFollowUp = draft.follow_up || draft.follow_up_body;

    return (
      <div className="space-y-4">
        {/* Channel-specific fields */}
        {channel === "x_dm" && (
          <>
            {renderDraftField(channel, "message", "Initial DM", draft.message)}
          </>
        )}
        {channel === "linkedin_message" && (
          <>
            {renderDraftField(channel, "connection_note", "Connection Request Note", draft.connection_note)}
            {renderDraftField(channel, "message", "Message (after connecting)", draft.message)}
          </>
        )}
        {channel === "youtube_email" && (
          <>
            {renderDraftField(channel, "subject", "Subject Line", draft.subject, false)}
            {renderDraftField(channel, "body", "Email Body", draft.body)}
          </>
        )}
        {channel === "contact_form" && (
          <>
            {renderDraftField(channel, "subject_field", "Subject", draft.subject_field, false)}
            {renderDraftField(channel, "message_field", "Message", draft.message_field)}
          </>
        )}
        {channel === "direct_email" && (
          <>
            {renderDraftField(channel, "subject", "Subject Line", draft.subject, false)}
            {renderDraftField(channel, "body", "Email Body", draft.body)}
          </>
        )}

        {/* Follow-up section */}
        {hasFollowUp && (
          <div className="border-t border-border pt-3">
            <button
              onClick={() => setShowFollowUp(prev => ({ ...prev, [channel]: !prev[channel] }))}
              className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {showFollowUp[channel] ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              Follow-up (3-5 days later)
            </button>
            <AnimatePresence>
              {showFollowUp[channel] && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden mt-3 space-y-3"
                >
                  {draft.follow_up && renderDraftField(channel, "follow_up", "Follow-up Message", draft.follow_up)}
                  {draft.follow_up_subject && renderDraftField(channel, "follow_up_subject", "Follow-up Subject", draft.follow_up_subject, false)}
                  {draft.follow_up_body && renderDraftField(channel, "follow_up_body", "Follow-up Body", draft.follow_up_body)}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-2 pt-2">
          <Button
            onClick={() => onApprove(channel, draft, edits[channel] || {})}
            className="flex-1"
          >
            <Send className="h-4 w-4 mr-2" />
            Approve & Queue
          </Button>
          {onRegenerate && (
            <Button
              variant="outline"
              onClick={() => onRegenerate(channel)}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Regenerate
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-lg">Outreach to {data.target_name}</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">{data.personalization_notes}</p>
          </div>
          {data.audit_link && (
            <Badge variant="outline" className="text-[10px] shrink-0">
              Audit attached
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={activeChannel} onValueChange={setActiveChannel}>
          <TabsList className="w-full justify-start gap-1 bg-transparent p-0 mb-4">
            {channels.map(ch => (
              <TabsTrigger
                key={ch}
                value={ch}
                className={cn(
                  "gap-1.5 text-xs rounded-full px-3 py-1.5 data-[state=active]:shadow-none",
                  ch === data.recommended_channel && "ring-1 ring-primary/30",
                  CHANNEL_COLORS[ch] || "bg-muted"
                )}
              >
                {CHANNEL_ICONS[ch]}
                {CHANNEL_LABELS[ch] || ch}
                {ch === data.recommended_channel && <Star className="h-3 w-3 fill-current" />}
              </TabsTrigger>
            ))}
          </TabsList>

          {channels.map(ch => (
            <TabsContent key={ch} value={ch} className="mt-0">
              {renderChannelDraft(ch)}
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}
