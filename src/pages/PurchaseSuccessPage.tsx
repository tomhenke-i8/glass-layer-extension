import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Check, Sparkles, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

export default function PurchaseSuccessPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const listingId = searchParams.get("listing");
  const sessionId = searchParams.get("session_id");
  const [fulfilling, setFulfilling] = useState(false);
  const [fulfilled, setFulfilled] = useState(false);

  // Auto-fulfill on mount
  const { data: result } = useQuery({
    queryKey: ["fulfill-purchase", sessionId, listingId],
    queryFn: async () => {
      setFulfilling(true);
      try {
        const { data, error } = await supabase.functions.invoke("fulfill-product-purchase", {
          body: { session_id: sessionId, listing_id: listingId },
        });
        if (error) throw error;
        setFulfilled(true);
        return data;
      } finally {
        setFulfilling(false);
      }
    },
    enabled: !!sessionId && !!listingId && !fulfilled,
    retry: false,
  });

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full"
      >
        <Card className="border-primary/20">
          <CardContent className="p-8 text-center space-y-6">
            {fulfilling ? (
              <>
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                  <Loader2 className="w-8 h-8 text-primary animate-spin" />
                </div>
                <h1 className="text-2xl font-bold text-foreground">Setting up your purchase…</h1>
                <p className="text-muted-foreground text-sm">This will only take a moment.</p>
              </>
            ) : fulfilled ? (
              <>
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                  <Check className="w-8 h-8 text-primary" />
                </div>
                <h1 className="text-2xl font-bold text-foreground">Purchase Complete!</h1>
                <p className="text-muted-foreground text-sm">
                  {result?.buyer_account_created
                    ? "We've created your Glass AI account. Check your email for login instructions."
                    : "Your report has been unlocked."}
                </p>

                <div className="space-y-3 pt-4">
                  <Button onClick={() => navigate("/dashboard")} className="w-full gap-2">
                    <Sparkles className="w-4 h-4" />
                    {result?.buyer_account_created ? "Go to Your Dashboard" : "View Dashboard"}
                  </Button>
                  {!result?.buyer_account_created && (
                    <Button variant="outline" onClick={() => navigate("/auth")} className="w-full gap-2">
                      <ArrowRight className="w-4 h-4" />
                      Create Free Account
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                  <Sparkles className="w-8 h-8 text-primary" />
                </div>
                <h1 className="text-2xl font-bold text-foreground">Processing…</h1>
              </>
            )}

            <p className="text-[11px] text-muted-foreground pt-4 border-t border-border">
              Powered by <span className="text-primary font-semibold">Glass AI</span>
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
