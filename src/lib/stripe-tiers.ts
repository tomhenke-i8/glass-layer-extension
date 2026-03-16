import { Zap, Crown, Shield } from "lucide-react";

export const TIERS = {
  starter: {
    id: "starter",
    name: "Starter",
    price: "$29",
    period: "/month",
    annualPrice: "$290/year (save 17%)",
    description: "For individuals who want reliable AI assistance daily",
    icon: Zap,
    product_id: "prod_U7ujqmVaMjHzFG",
    price_id: "price_1T9etnPJcRDpTtF9k8ISijzK",
    features: [
      "1 concurrent agent",
      "50 AI-guided tasks/month",
      "Basic skills (email, calendar, web)",
      "Basic marketplace access",
      "30-day session history",
      "Email support",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: "$59",
    period: "/month",
    annualPrice: "$590/year (save 17%)",
    description: "Unlock the full Glass AI experience",
    icon: Crown,
    popular: true,
    product_id: "prod_U7ujSQ9xAB3KLj",
    price_id: "price_1T9euEPJcRDpTtF9XyNgYJc3",
    features: [
      "Up to 3 concurrent agents",
      "Unlimited AI-guided tasks",
      "Advanced skills (Telegram, Slack, etc.)",
      "Priority queue",
      "Weekly reports",
      "90-day behavioral memory",
      "Priority support",
    ],
  },
  turnkey: {
    id: "turnkey",
    name: "Turnkey",
    price: "$99",
    period: "/month",
    annualPrice: "$990/year (save 17%)",
    description: "Your business in a box — create, sell, and earn",
    icon: Shield,
    product_id: "prod_U7ukvdx3ravwKa",
    price_id: "price_1T9eumPJcRDpTtF9afUZZAQQ",
    features: [
      "Everything in Pro",
      "Full Product Studio access",
      "Unlimited sellable campaigns",
      "Stripe Connect payouts (75/25 split)",
      "Custom report templates",
      "Seller analytics dashboard",
      "10% referral commission (12 months)",
      "Priority support",
    ],
  },
} as const;

export type TierId = keyof typeof TIERS;

export function getTierByProductId(productId: string): TierId | "free" {
  for (const [key, tier] of Object.entries(TIERS)) {
    if (tier.product_id === productId) return key as TierId;
  }
  return "free";
}
