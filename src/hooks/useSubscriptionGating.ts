import { useAuth } from "@/contexts/AuthContext";
import { useMemo } from "react";

export type SubscriptionTierId = "free" | "starter" | "pro" | "turnkey";

interface GatingResult {
  tier: SubscriptionTierId;
  isFreeTier: boolean;
  isTrial: boolean;
  /** Free users: 5 tasks/day, Starter: 50/month, Pro+: unlimited */
  canRunTask: boolean;
  /** Only Starter+ can run agents */
  maxConcurrentAgents: number;
  /** Only Pro+ can publish to marketplace */
  canPublishToMarketplace: boolean;
  /** Only Starter+ can create custom agents */
  canCreateCustomAgents: boolean;
  /** Pro+ gets advanced connectors (WhatsApp, Telegram) */
  hasAdvancedConnectors: boolean;
  /** Simple connectors (Gmail, Twilio) available for Starter+ */
  hasSimpleConnectors: boolean;
  /** Full Product Studio: unlimited campaigns, Stripe Connect payouts */
  canAccessProductStudio: boolean;
  /** Free users get 1 free gated campaign/month */
  freeCampaignsPerMonth: number;
  loading: boolean;
}

export function useSubscriptionGating(): GatingResult {
  const { subscription } = useAuth();

  return useMemo(() => {
    const tier = (subscription.tier || "free") as SubscriptionTierId;
    const isFreeTier = tier === "free" && !subscription.isTrial;
    const isTrial = subscription.isTrial;

    // During trial, full Turnkey access so they experience the business-in-a-box
    const effectiveTier = isTrial ? "turnkey" : tier;

    return {
      tier,
      isFreeTier,
      isTrial,
      canRunTask: true, // throttling handled server-side
      maxConcurrentAgents:
        effectiveTier === "turnkey" ? 999 :
        effectiveTier === "pro" ? 3 :
        effectiveTier === "starter" ? 1 : 0,
      canPublishToMarketplace: effectiveTier === "pro" || effectiveTier === "turnkey",
      canCreateCustomAgents: effectiveTier !== "free",
      hasAdvancedConnectors: effectiveTier === "pro" || effectiveTier === "turnkey",
      hasSimpleConnectors: effectiveTier !== "free",
      canAccessProductStudio: effectiveTier === "turnkey",
      freeCampaignsPerMonth: effectiveTier === "turnkey" ? 999 : 1,
      loading: subscription.loading,
    };
  }, [subscription]);
}
