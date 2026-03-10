import { useState, useEffect } from "react";
import { Check, Crown, Zap, Shield, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const plans = [
  {
    id: "free",
    name: "Starter",
    price: "$0",
    period: "forever",
    description: "Get started with AI-guided browsing",
    icon: Zap,
    features: [
      "5 coaching sessions/day",
      "Basic page analysis",
      "Session history (7 days)",
      "Community support",
    ],
    gated: [],
  },
  {
    id: "pro",
    name: "Pro",
    price: "$19",
    period: "/month",
    description: "Unlock the full Glass AI experience",
    icon: Crown,
    popular: true,
    features: [
      "Unlimited coaching sessions",
      "Voice Companion",
      "Daily AI Reports",
      "Behavioral Memory (90 days)",
      "PII auto-redaction",
      "Priority support",
    ],
    gated: ["voice", "daily-reports", "memory-90"],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "Custom",
    period: "",
    description: "For teams and organizations",
    icon: Shield,
    features: [
      "Everything in Pro",
      "Organization management",
      "SSO & SAML",
      "HIPAA BAA available",
      "Custom retention policies",
      "Dedicated support",
    ],
    gated: ["org-management", "sso", "hipaa"],
  },
];

export default function BillingPage() {
  const { user } = useAuth();
  const [currentPlan, setCurrentPlan] = useState("free");
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("subscriptions")
        .select("plan")
        .eq("user_id", user.id)
        .maybeSingle();
      setCurrentPlan(data?.plan || "free");
      setLoading(false);
    })();
  }, [user]);

  const handleUpgrade = async (planId: string) => {
    if (planId === "enterprise") {
      window.open("mailto:tom@innov8.healthcare?subject=Glass AI Enterprise", "_blank");
      return;
    }

    setUpgrading(planId);
    // Mock upgrade — will wire to Stripe later
    try {
      const { error } = await supabase
        .from("subscriptions")
        .upsert({ user_id: user!.id, plan: planId, status: "active" }, { onConflict: "user_id" });
      if (error) throw error;
      setCurrentPlan(planId);
      toast.success(`Upgraded to ${planId === "pro" ? "Pro" : "Starter"}!`);
    } catch (e: any) {
      toast.error(e.message || "Upgrade failed");
    } finally {
      setUpgrading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6 max-w-5xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Billing & Plans</h2>
        <p className="text-muted-foreground mt-1">
          Choose the plan that fits your workflow. Upgrade or downgrade anytime.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = currentPlan === plan.id;
          const Icon = plan.icon;

          return (
            <Card
              key={plan.id}
              className={`relative flex flex-col transition-all ${
                plan.popular
                  ? "border-primary shadow-lg shadow-primary/10 scale-[1.02]"
                  : "border-border"
              }`}
            >
              {plan.popular && (
                <Badge className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs px-3">
                  <Sparkles className="w-3 h-3 mr-1" />
                  Most Popular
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
                <Button
                  className="w-full"
                  variant={isCurrent ? "outline" : plan.popular ? "default" : "secondary"}
                  disabled={isCurrent || upgrading !== null}
                  onClick={() => handleUpgrade(plan.id)}
                >
                  {upgrading === plan.id ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : null}
                  {isCurrent
                    ? "Current Plan"
                    : plan.id === "enterprise"
                    ? "Contact Sales"
                    : `Upgrade to ${plan.name}`}
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      <Card className="border-border/50 bg-card/50">
        <CardContent className="p-6">
          <p className="text-xs text-muted-foreground text-center">
            Billing is powered by Stripe. Your payment information is never stored on our servers.
            When Stripe is connected, you'll be redirected to a secure checkout page.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
