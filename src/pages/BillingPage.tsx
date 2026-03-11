import { useState, useEffect } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Check, Sparkles, Loader2, ExternalLink, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { TIERS, type TierId } from "@/lib/stripe-tiers";
import { useSearchParams } from "react-router-dom";

const tierList = Object.values(TIERS);

export default function BillingPage() {
  const { user, subscription, refreshSubscription } = useAuth();
  usePageTitle("Billing");
  const [checkingOut, setCheckingOut] = useState<string | null>(null);
  const [managingPortal, setManagingPortal] = useState(false);
  const [searchParams] = useSearchParams();

  // Handle success/cancel redirects
  useEffect(() => {
    if (searchParams.get("success") === "true") {
      toast.success("Subscription activated! Welcome aboard 🎉");
      refreshSubscription();
    }
    if (searchParams.get("cancelled") === "true") {
      toast.info("Checkout cancelled. No changes were made.");
    }
  }, [searchParams, refreshSubscription]);

  const handleCheckout = async (priceId: string) => {
    setCheckingOut(priceId);
    try {
      const { data, error } = await supabase.functions.invoke("create-checkout", {
        body: { priceId },
      });
      if (error) throw error;
      if (data?.url) {
        window.open(data.url, "_blank");
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to start checkout");
    } finally {
      setCheckingOut(null);
    }
  };

  const handleManageSubscription = async () => {
    setManagingPortal(true);
    try {
      const { data, error } = await supabase.functions.invoke("customer-portal");
      if (error) throw error;
      if (data?.url) {
        window.open(data.url, "_blank");
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to open billing portal");
    } finally {
      setManagingPortal(false);
    }
  };

  if (subscription.loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Billing & Plans</h2>
          <p className="text-muted-foreground mt-1">
            {subscription.subscribed
              ? subscription.isTrial
                ? `You're on a 14-day free trial of the ${subscription.tier.charAt(0).toUpperCase() + subscription.tier.slice(1)} plan.`
                : `You're on the ${subscription.tier.charAt(0).toUpperCase() + subscription.tier.slice(1)} plan.`
              : "Start your 14-day free trial — full features, no credit card required."}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={refreshSubscription}>
          <RefreshCw className="h-4 w-4 mr-1" />
          Refresh
        </Button>
      </div>

      {/* Current plan status bar */}
      {subscription.subscribed && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Badge variant="default" className="bg-primary text-primary-foreground">
                {subscription.isTrial ? "Trial" : "Active"}
              </Badge>
              <span className="text-sm text-foreground">
                {subscription.tier.charAt(0).toUpperCase() + subscription.tier.slice(1)} plan
                {subscription.isTrial && subscription.trialEnd
                  ? ` — trial ends ${new Date(subscription.trialEnd).toLocaleDateString()}`
                  : subscription.subscriptionEnd
                  ? ` — renews ${new Date(subscription.subscriptionEnd).toLocaleDateString()}`
                  : ""}
              </span>
            </div>
            <Button variant="outline" size="sm" onClick={handleManageSubscription} disabled={managingPortal}>
              {managingPortal ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <ExternalLink className="h-4 w-4 mr-1" />}
              Manage Subscription
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        {tierList.map((plan) => {
          const isCurrent = subscription.subscribed && subscription.tier === plan.id;
          const Icon = plan.icon;
          const isPopular = "popular" in plan && plan.popular;
          const isPower = plan.id === "power";

          return (
            <Card
              key={plan.id}
              className={`relative flex flex-col transition-all ${
                isPopular
                  ? "border-primary shadow-lg shadow-primary/10 scale-[1.02]"
                  : isCurrent
                  ? "border-primary/50 shadow-md"
                  : "border-border"
              }`}
            >
              {isPopular && (
                <Badge className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs px-3">
                  <Sparkles className="w-3 h-3 mr-1" />
                  Most Popular
                </Badge>
              )}
              {isCurrent && !isPopular && (
                <Badge className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-accent text-accent-foreground text-xs px-3">
                  Your Plan
                </Badge>
              )}
              {isPower && (
                <Badge className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-secondary text-secondary-foreground text-xs px-3">
                  Coming Soon
                </Badge>
              )}

              <CardHeader className="pb-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <CardTitle className="text-lg">{plan.name}</CardTitle>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold">{plan.price}</span>
                  <span className="text-muted-foreground text-sm">{plan.period}</span>
                </div>
                <CardDescription className="mt-1">{plan.description}</CardDescription>
              </CardHeader>

              <CardContent className="flex-1">
                <ul className="space-y-2.5">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <span className="text-foreground/80">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>

              <CardFooter>
                {isPower ? (
                  <div className="w-full text-center space-y-2">
                    <Button className="w-full" variant="outline" disabled>
                      Team & Enterprise — Coming Soon
                    </Button>
                    <p className="text-[10px] text-muted-foreground">
                      Team seats, shared connectors, and audit exports are on the roadmap.
                    </p>
                  </div>
                ) : isCurrent ? (
                  <Button className="w-full" variant="outline" disabled>
                    Current Plan
                  </Button>
                ) : (
                  <Button
                    className="w-full"
                    variant={isPopular ? "default" : "secondary"}
                    disabled={checkingOut !== null}
                    onClick={() => handleCheckout(plan.price_id)}
                  >
                    {checkingOut === plan.price_id ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : null}
                    {subscription.subscribed ? `Switch to ${plan.name}` : `Start Free Trial`}
                  </Button>
                )}
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {/* Free tier info */}
      {!subscription.subscribed && (
        <Card className="border-border/50 bg-card/50">
          <CardContent className="p-6 text-center space-y-2">
            <p className="text-sm font-medium text-foreground">
              All plans include a 14-day free trial with full features
            </p>
            <p className="text-xs text-muted-foreground">
              After your trial, you'll be limited to 5 AI-guided tasks per day until you subscribe.
              No credit card required to start.
            </p>
          </CardContent>
        </Card>
      )}

      <Card className="border-border/50 bg-card/50">
        <CardContent className="p-6">
          <p className="text-xs text-muted-foreground text-center">
            Billing is powered by Stripe. Your payment information is never stored on our servers.
            7-day money-back guarantee on all plans.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
