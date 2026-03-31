import { Briefcase, CreditCard, Mail, Settings, Search, ShoppingCart, DollarSign, GraduationCap } from "lucide-react";

interface QuickActionsProps {
  onSelect: (goal: string) => void;
}

const actions = [
  { icon: DollarSign, label: "Find a better deal", goal: "Help me compare prices and find the best deal on this product" },
  { icon: CreditCard, label: "Cancel a subscription", goal: "Find the cancellation page and help me cancel this subscription" },
  { icon: ShoppingCart, label: "Apply coupon codes", goal: "Find and apply available coupon codes at checkout" },
  { icon: Mail, label: "Set up email filters", goal: "Set up a new email filter in Gmail" },
  { icon: Briefcase, label: "Update LinkedIn profile", goal: "Change my profile picture on LinkedIn" },
  { icon: GraduationCap, label: "Find a tutorial", goal: "Help me find the best tutorial or guide for what I'm looking at" },
  { icon: Settings, label: "Optimize privacy settings", goal: "Review and tighten privacy settings on this site" },
  { icon: Search, label: "Navigate to settings", goal: "Navigate to the settings or account page" },
];

const QuickActions = ({ onSelect }: QuickActionsProps) => (
  <div className="space-y-2">
    <div className="text-xs text-muted-foreground font-medium px-1">Quick Actions</div>
    <div className="grid grid-cols-1 gap-1.5">
      {actions.map((action) => (
        <button
          key={action.label}
          onClick={() => onSelect(action.goal)}
          className="flex items-center gap-2 p-2.5 rounded-lg border border-border bg-card hover:border-primary/30 transition-all text-left group"
        >
          <action.icon className="w-4 h-4 text-primary flex-shrink-0 group-hover:scale-110 transition-transform" />
          <span className="text-xs text-foreground">{action.label}</span>
        </button>
      ))}
    </div>
  </div>
);

export default QuickActions;
