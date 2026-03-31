import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Sparkles, LogIn, Zap } from "lucide-react";

interface ActivationPromptProps {
  open: boolean;
  onClose: () => void;
  feature?: string;
}

/**
 * Soft-gate modal that nudges unauthenticated users to sign up
 * when they try to use an active feature.
 */
export default function ActivationPrompt({ open, onClose, feature = "this feature" }: ActivationPromptProps) {
  const navigate = useNavigate();

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/15 flex items-center justify-center">
            <Sparkles className="w-7 h-7 text-primary" />
          </div>
          <DialogTitle className="text-xl">Activate {feature}</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Create a free account to unlock {feature}, save your progress, and access the full Glass AI™ experience.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 pt-2">
          <div className="grid grid-cols-1 gap-2 text-xs text-muted-foreground">
            {["Unlimited chat & agent tasks", "Save sessions & preferences", "Access all personas & modes"].map((perk) => (
              <div key={perk} className="flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>{perk}</span>
              </div>
            ))}
          </div>

          <Button className="w-full" size="lg" onClick={() => navigate("/auth")}>
            <Sparkles className="mr-2 h-4 w-4" />
            Get Started Free
          </Button>
          <Button variant="ghost" className="w-full" size="sm" onClick={() => navigate("/auth")}>
            <LogIn className="mr-2 h-3.5 w-3.5" />
            Already have an account? Log in
          </Button>
          <Button variant="link" className="w-full text-xs text-muted-foreground" size="sm" onClick={onClose}>
            Keep browsing
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
