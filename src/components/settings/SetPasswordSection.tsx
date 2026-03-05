import { useState } from "react";
import { Lock, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function SetPasswordSection() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords don't match");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success("Password set! You can now sign in on the desktop app.");
      setSuccess(true);
      setPassword("");
      setConfirm("");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to set password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Lock className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Set Password for Desktop</h3>
      </div>
      <p className="text-xs text-muted-foreground mb-4">
        If you signed up with Google, set a password here so you can also sign in on the Glass AI desktop app.
      </p>

      {success ? (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/5 border border-primary/20">
          <Check className="w-4 h-4 text-primary" />
          <p className="text-sm text-primary">Password set! You can now use email + password on the desktop app.</p>
        </div>
      ) : (
        <form onSubmit={handleSetPassword} className="space-y-3">
          <div>
            <Label htmlFor="new-password" className="text-xs">New Password</Label>
            <Input
              id="new-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              minLength={6}
              required
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="confirm-password" className="text-xs">Confirm Password</Label>
            <Input
              id="confirm-password"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="••••••••"
              minLength={6}
              required
              className="mt-1"
            />
          </div>
          <Button type="submit" size="sm" disabled={loading} className="w-full">
            {loading ? "Setting password…" : "Set Password"}
          </Button>
        </form>
      )}
    </div>
  );
}
