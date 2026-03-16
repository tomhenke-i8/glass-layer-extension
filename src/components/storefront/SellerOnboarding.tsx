import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, ExternalLink, Loader2, Wallet, Shield, DollarSign } from "lucide-react";
import { toast } from "sonner";

interface SellerOnboardingProps {
  onComplete?: () => void;
}

export default function SellerOnboarding({ onComplete }: SellerOnboardingProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"not_started" | "pending" | "active">("not_started");

  const handleStartOnboarding = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("seller-onboarding", {
        body: { action: "create_account" },
      });
      if (error) throw error;

      if (data?.onboarding_url) {
        window.open(data.onboarding_url, "_blank");
        setStatus("pending");
        toast.success("Complete your seller setup in the new window");
      } else if (data?.status === "active") {
        setStatus("active");
        toast.success("Your seller account is already active!");
        onComplete?.();
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to start seller onboarding");
    } finally {
      setLoading(false);
    }
  };

  const handleCheckStatus = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("seller-onboarding", {
        body: { action: "check_status" },
      });
      if (error) throw error;

      if (data?.status === "active") {
        setStatus("active");
        toast.success("Seller account verified!");
        onComplete?.();
      } else {
        toast.info("Setup not complete yet. Please finish in the Stripe window.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to check status");
    } finally {
      setLoading(false);
    }
  };

  if (status === "active") {
    return (
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="p-6 flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h3 className="font-bold text-foreground">Payouts Active</h3>
            <p className="text-sm text-muted-foreground">
              You're set up to receive payments. Earnings are deposited automatically.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Wallet className="h-5 w-5 text-primary" />
          Set Up Payouts
        </CardTitle>
        <CardDescription>
          Connect your bank account to receive earnings from report sales. 
          You keep 75% of every sale — payouts are automatic.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center p-3 rounded-lg bg-secondary/40">
            <DollarSign className="h-5 w-5 text-primary mx-auto mb-1" />
            <p className="text-xs font-medium text-foreground">75/25 Split</p>
            <p className="text-[10px] text-muted-foreground">You keep 75%</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-secondary/40">
            <Shield className="h-5 w-5 text-primary mx-auto mb-1" />
            <p className="text-xs font-medium text-foreground">Secure</p>
            <p className="text-[10px] text-muted-foreground">Powered by Stripe</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-secondary/40">
            <CheckCircle2 className="h-5 w-5 text-primary mx-auto mb-1" />
            <p className="text-xs font-medium text-foreground">Automatic</p>
            <p className="text-[10px] text-muted-foreground">Daily payouts</p>
          </div>
        </div>

        {status === "not_started" ? (
          <Button onClick={handleStartOnboarding} disabled={loading} className="w-full gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ExternalLink className="h-4 w-4" />}
            Set Up Stripe Connect
          </Button>
        ) : (
          <div className="space-y-2">
            <Badge variant="secondary" className="w-full justify-center py-1.5">
              ⏳ Waiting for you to complete setup in Stripe...
            </Badge>
            <Button onClick={handleCheckStatus} disabled={loading} variant="outline" className="w-full gap-2">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              I've Completed Setup — Verify
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
