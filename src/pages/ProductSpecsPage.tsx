import { usePageTitle } from "@/hooks/usePageTitle";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Brain, Shield, Layers, Globe, Zap, Eye, Lock, Users,
  Workflow, MessageSquare, BarChart3, Chrome, Monitor, Smartphone,
  ArrowRight, CheckCircle2, ExternalLink
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const capabilities = [
  {
    icon: Brain,
    title: "Autonomous Agent Engine",
    description: "Goal → Task Decomposition → Action Execution → Verification loop. 42+ skills across cognitive (research, analysis, scoring) and action (email, web, social) categories.",
    details: [
      "Natural language goal input — no code required",
      "Multi-step task planning with real-time progress",
      "Auto-retry with failure recovery",
      "Immutable audit logs with consent timestamps",
    ],
  },
  {
    icon: Layers,
    title: "Glass Layer — Simplicity Interface",
    description: "A removable visual abstraction layer that transforms complex agent capabilities into simple, approachable interactions — adapting to user expertise.",
    details: [
      "Three persona modes: Personal, Professional, OpenClaw",
      "Progressive complexity disclosure",
      "Same engine underneath — different surfaces",
      "Earned trust system unlocks automation tiers",
    ],
  },
  {
    icon: Eye,
    title: "Transparency-First Architecture",
    description: "Every action requires explicit user approval before execution. No background operations. Full visibility into what the agent plans to do, why, and what it will affect.",
    details: [
      "Task plan preview before any execution",
      "Risk level disclosure per action",
      "Dry-run simulation mode",
      "Screenshot capture at each step",
    ],
  },
  {
    icon: Workflow,
    title: "Agent Chaining & Workflows",
    description: "Chain multiple agents into automated pipelines. Output from one agent feeds as input to the next, enabling complex multi-step operations.",
    details: [
      "Visual workflow composer",
      "Pre-built workflow templates",
      "Result data handoff between agents",
      "Parallel and sequential execution",
    ],
  },
  {
    icon: Globe,
    title: "Browser Extension (Chrome)",
    description: "Manifest V3 extension providing real-time guidance overlay on any website. Context-aware task suggestions based on the page you're viewing.",
    details: [
      "DOM-aware page analysis",
      "Quick actions for common tasks",
      "Secure token management with auto-refresh",
      "Context menu integration",
    ],
  },
  {
    icon: Monitor,
    title: "Desktop Companion (Tauri)",
    description: "Native desktop application with system-level capabilities including screen capture, clipboard intelligence, and transparent overlay guidance.",
    details: [
      "System-wide screen capture and OCR",
      "Click-through transparent overlay",
      "Window and process awareness",
      "Cross-application context bridging",
    ],
  },
  {
    icon: MessageSquare,
    title: "AI Chat & Coaching",
    description: "Conversational interface powered by multiple AI models with automatic model routing based on task complexity and cost optimization.",
    details: [
      "Multi-model support (Gemini, GPT-5, and more)",
      "Cost-optimized model routing per task",
      "Persistent conversation memory",
      "Voice interaction support",
    ],
  },
  {
    icon: Lock,
    title: "Privacy & Security",
    description: "Three-tier privacy model with options from cloud-assisted to fully local-only processing. HIPAA-ready configuration available.",
    details: [
      "PII auto-redaction before cloud processing",
      "Configurable data retention (7–365 days)",
      "Domain exclusion lists",
      "Full data export and deletion",
    ],
  },
  {
    icon: Users,
    title: "CRM & Outreach Suite",
    description: "Built-in contact management, deal pipeline, email campaigns, and booking system — all agent-assisted with AI enrichment.",
    details: [
      "Contact and company management",
      "Multi-step email campaigns",
      "Booking pages with calendar integration",
      "Lead scoring and next-best-action suggestions",
    ],
  },
  {
    icon: BarChart3,
    title: "Analytics & Reports",
    description: "Configurable daily reports, session analytics, and behavioral insights. AI-generated summaries of activity patterns.",
    details: [
      "Customizable report dimensions",
      "Scheduled daily/weekly synthesis",
      "Behavioral memory insights",
      "Entity relationship mapping",
    ],
  },
];

const differentiators = [
  {
    title: "Outcome Search, Not Tool Search",
    description: "Users describe what they want done — the system figures out how. No need to learn which tool does what.",
  },
  {
    title: "Earned Trust Escalation",
    description: "Automation permissions grow with successful task history. Start manual, graduate to auto-approval as trust builds.",
  },
  {
    title: "Self-Marketing Outputs",
    description: "Every agent output carries a watermark. Shared reports, audits, and micro-sites become organic acquisition channels.",
  },
  {
    title: "Creator Marketplace",
    description: "Users can build, share, and monetize custom agent templates. Community-driven expansion of capabilities.",
  },
  {
    title: "Cross-Surface Consistency",
    description: "Same engine powers the browser extension, desktop app, and web dashboard. Memory and context sync across all surfaces.",
  },
  {
    title: "Relationship to OpenClaw",
    description: "Glass AI provides an accessible interface layer over OpenClaw's powerful open-source agent capabilities, making them usable by non-technical users while preserving full power for developers.",
  },
];

export default function ProductSpecsPage() {
  usePageTitle("Product Specifications — Glass AI");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-5xl mx-auto px-6 py-16">
        {/* Header */}
        <div className="mb-12">
          <div className="flex items-center gap-2 mb-4">
            <Badge variant="secondary" className="text-xs">Multiple Patents Pending</Badge>
            <Badge variant="outline" className="text-xs">v0.6</Badge>
          </div>
          <h1 className="text-4xl font-bold mb-3">Glass AI™ — Product Specifications</h1>
          <p className="text-lg text-muted-foreground max-w-3xl">
            A comprehensive, fact-based overview of Glass AI's architecture, capabilities, and differentiators.
            Built for developers, evaluators, and partners who want to understand what's under the hood.
          </p>
        </div>

        {/* Architecture Overview */}
        <section className="mb-16">
          <h2 className="text-2xl font-semibold mb-6">Architecture Overview</h2>
          <Card className="p-6 bg-card/50 border-border">
            <div className="grid sm:grid-cols-3 gap-6 text-sm">
              <div>
                <h3 className="font-semibold text-foreground mb-2">Frontend</h3>
                <ul className="space-y-1 text-muted-foreground">
                  <li>React + TypeScript + Vite</li>
                  <li>Tailwind CSS + shadcn/ui</li>
                  <li>Framer Motion animations</li>
                  <li>PWA-ready manifest</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-2">Backend</h3>
                <ul className="space-y-1 text-muted-foreground">
                  <li>PostgreSQL (Supabase)</li>
                  <li>30+ Edge Functions (Deno)</li>
                  <li>Row Level Security on all tables</li>
                  <li>Vector embeddings (pgvector)</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-2">AI & Models</h3>
                <ul className="space-y-1 text-muted-foreground">
                  <li>Multi-model routing (Gemini, GPT-5)</li>
                  <li>Cost-optimized per task type</li>
                  <li>Vision AI for screen analysis</li>
                  <li>Semantic search & entity extraction</li>
                </ul>
              </div>
            </div>
          </Card>
        </section>

        {/* Platform Stats */}
        <section className="mb-16">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: "Database Tables", value: "32" },
              { label: "Edge Functions", value: "30+" },
              { label: "Agent Skills", value: "42+" },
              { label: "Task Templates", value: "80+" },
            ].map((s) => (
              <Card key={s.label} className="p-4 text-center">
                <div className="text-2xl font-bold text-primary">{s.value}</div>
                <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
              </Card>
            ))}
          </div>
        </section>

        <Separator className="mb-16" />

        {/* Capabilities */}
        <section className="mb-16">
          <h2 className="text-2xl font-semibold mb-8">Core Capabilities</h2>
          <div className="space-y-6">
            {capabilities.map((cap) => (
              <Card key={cap.title} className="p-6">
                <div className="flex items-start gap-4">
                  <div className="p-2 rounded-lg bg-primary/10 shrink-0">
                    <cap.icon className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-foreground mb-1">{cap.title}</h3>
                    <p className="text-sm text-muted-foreground mb-3">{cap.description}</p>
                    <ul className="grid sm:grid-cols-2 gap-1.5">
                      {cap.details.map((d) => (
                        <li key={d} className="flex items-center gap-2 text-sm text-muted-foreground">
                          <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
                          {d}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        <Separator className="mb-16" />

        {/* Differentiators */}
        <section className="mb-16">
          <h2 className="text-2xl font-semibold mb-8">What Makes Glass AI Different</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {differentiators.map((d) => (
              <Card key={d.title} className="p-5">
                <h3 className="font-semibold text-foreground mb-1">{d.title}</h3>
                <p className="text-sm text-muted-foreground">{d.description}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Pricing Summary */}
        <section className="mb-16">
          <h2 className="text-2xl font-semibold mb-6">Pricing Tiers</h2>
          <div className="grid sm:grid-cols-4 gap-4">
            {[
              { name: "Free", price: "$0", features: "1,000 pooled tasks, basic agents" },
              { name: "Starter", price: "$29/mo", features: "1 agent, 5K tasks, email support" },
              { name: "Pro", price: "$59/mo", features: "3 agents, 25K tasks, CRM suite" },
              { name: "Power", price: "$99/mo", features: "Unlimited agents, API access, priority" },
            ].map((tier) => (
              <Card key={tier.name} className="p-4 text-center">
                <h3 className="font-semibold text-foreground">{tier.name}</h3>
                <div className="text-xl font-bold text-primary my-2">{tier.price}</div>
                <p className="text-xs text-muted-foreground">{tier.features}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="text-center py-12 border-t border-border">
          <h2 className="text-2xl font-bold mb-3">Ready to try Glass AI?</h2>
          <p className="text-muted-foreground mb-6">Get started free — no credit card required.</p>
          <div className="flex items-center justify-center gap-4">
            <Button asChild>
              <Link to="/auth">Get Started <ArrowRight className="w-4 h-4 ml-1" /></Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/demo">Try Demo</Link>
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-6">
            © 2026 Glass AI™. A product of Innov8Health LLC. All rights reserved. · Multiple Patents Pending
          </p>
        </section>
      </div>
    </div>
  );
}
