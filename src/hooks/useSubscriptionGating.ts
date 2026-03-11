import { useAuth } from "@/contexts/AuthContext";
import { useMemo } from "react";

export type SubscriptionTierId = "free" | "starter" | "pro" | "power";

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
  loading: boolean;
}

export function useSubscriptionGating(): GatingResult {
  const { subscription } = useAuth();

  return useMemo(() => {
    const tier = (subscription.tier || "free") as SubscriptionTierId;
    const isFreeTier = tier === "free" && !subscription.isTrial;
    const isTrial = subscription.isTrial;

    // During trial, full access
    const effectiveTier = isTrial ? "pro" : tier;

    return {
      tier,
      isFreeTier,
      isTrial,
      canRunTask: true, // throttling handled server-side
      maxConcurrentAgents:
        effectiveTier === "power" ? 999 :
        effectiveTier === "pro" ? 3 :
        effectiveTier === "starter" ? 1 : 0,
      canPublishToMarketplace: effectiveTier === "pro" || effectiveTier === "power",
      canCreateCustomAgents: effectiveTier !== "free",
      hasAdvancedConnectors: effectiveTier === "pro" || effectiveTier === "power",
      hasSimpleConnectors: effectiveTier !== "free",
      loading: subscription.loading,
    };
  }, [subscription]);
}
