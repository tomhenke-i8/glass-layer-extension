import { useState } from "react";
import { HelpCircle, MessageCircle, LayoutTemplate, Package, Settings, Users, Lightbulb } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import InlineChatSheet from "@/components/InlineChatSheet";

const PAGE_HELP: Record<string, string> = {
  "/dashboard": "This is your Dashboard — see agent activity, recent runs, and quick stats at a glance.",
  "/chat": "This is the Chat page — type your goal and let your agent handle it.",
  "/agent": "This is the Agent page — start, monitor, and control your agent runs.",
  "/templates": "Browse and launch one-click task templates for common actions.",
  "/marketplace": "Discover and install community-built agents from the Marketplace.",
  "/sessions": "Review your past agent sessions and their results.",
  "/reports": "View automated reports and summaries of your agent activity.",
  "/settings": "Configure your preferences, privacy, and account settings.",
  "/billing": "Manage your subscription plan and payment details.",
  "/achievements": "Track your milestones and unlocked achievements.",
  "/coach": "Get AI-powered coaching and guidance for your goals.",
  "/followups": "Review and act on follow-up items from past sessions.",
};

const QUICK_LINKS = [
  { to: "/chat", icon: MessageCircle, label: "Chat" },
  { to: "/templates", icon: LayoutTemplate, label: "Tasks" },
  { to: "/marketplace", icon: Package, label: "Marketplace" },
  { to: "/roadmap", icon: Users, label: "Community" },
  { to: "/settings", icon: Settings, label: "Settings" },
];

export default function HelpButton() {
  const location = useLocation();
  const navigate = useNavigate();
  const helpText = PAGE_HELP[location.pathname] || "Need help? Use the links below to navigate or ask Glass AI.";
  const [chatOpen, setChatOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);

  return (
    <>
      <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
        <PopoverTrigger asChild>
          <button
            className="fixed top-20 right-4 z-[60] md:top-4 h-9 w-9 rounded-full bg-secondary/80 backdrop-blur border border-border/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors shadow-sm"
            aria-label="Help"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-72 p-0" sideOffset={8}>
          <div className="p-4 border-b border-border/50">
            <p className="text-sm text-muted-foreground leading-relaxed">{helpText}</p>
          </div>
          <div className="p-2 grid grid-cols-5 gap-1">
            {QUICK_LINKS.map((link) => (
              <button
                key={link.to}
                onClick={() => navigate(link.to)}
                className="flex flex-col items-center gap-1 rounded-lg p-2 text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors"
              >
                <link.icon className="h-4 w-4" />
                <span className="text-[10px] font-medium">{link.label}</span>
              </button>
            ))}
          </div>
          <div className="p-2 pt-0 space-y-1">
            <Button
              variant="default"
              size="sm"
              className="w-full gap-2 text-xs"
              onClick={() => {
                setPopoverOpen(false);
                setChatOpen(true);
              }}
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Ask Glass AI
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full gap-2 text-xs text-muted-foreground"
              onClick={() => navigate("/roadmap")}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              Suggest a Feature
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <InlineChatSheet
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        initialQuery="Help me with this page"
      />
    </>
  );
}
