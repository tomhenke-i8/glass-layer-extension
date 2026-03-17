import { useState, useMemo, useCallback } from "react";
import { usePageTitle } from "@/hooks/usePageTitle";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useAgentRun } from "@/hooks/useAgentRun";
import { useTemplateActivity } from "@/hooks/useTemplateActivity";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Linkedin, Mail, Calendar, HardDrive, Clock, FileText,
  Globe, MessageSquare, Search, Zap, Phone, ShoppingCart,
  MapPin, Heart, Sparkles, Music, Gift, PenTool,
  BookOpen, TrendingUp, Shield, Newspaper, Utensils,
  Plane, Laugh, Star, Flame, Award, Code2, GitFork,
  Download, ExternalLink, Package, FileCode,
} from "lucide-react";

// ─── Category Color System ────────────────────────────────────────
const CATEGORY_COLORS: Record<string, { border: string; bg: string; glow: string; text: string }> = {
  Sales:        { border: "border-l-[hsl(174,72%,50%)]",   bg: "bg-[hsl(174,72%,50%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(174,72%,50%,0.2)]",  text: "text-[hsl(174,72%,50%)]" },
  Email:        { border: "border-l-[hsl(38,92%,55%)]",    bg: "bg-[hsl(38,92%,55%,0.08)]",   glow: "hover:shadow-[0_0_24px_hsl(38,92%,55%,0.2)]",   text: "text-[hsl(38,92%,55%)]" },
  Productivity: { border: "border-l-[hsl(262,72%,60%)]",   bg: "bg-[hsl(262,72%,60%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(262,72%,60%,0.2)]",  text: "text-[hsl(262,72%,60%)]" },
  Finance:      { border: "border-l-[hsl(152,60%,48%)]",   bg: "bg-[hsl(152,60%,48%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(152,60%,48%,0.2)]",  text: "text-[hsl(152,60%,48%)]" },
  Research:     { border: "border-l-[hsl(210,80%,60%)]",   bg: "bg-[hsl(210,80%,60%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(210,80%,60%,0.2)]",  text: "text-[hsl(210,80%,60%)]" },
  Social:       { border: "border-l-[hsl(330,70%,60%)]",   bg: "bg-[hsl(330,70%,60%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(330,70%,60%,0.2)]",  text: "text-[hsl(330,70%,60%)]" },
  Life:         { border: "border-l-[hsl(15,85%,60%)]",    bg: "bg-[hsl(15,85%,60%,0.08)]",   glow: "hover:shadow-[0_0_24px_hsl(15,85%,60%,0.2)]",   text: "text-[hsl(15,85%,60%)]" },
  Creative:     { border: "border-l-[hsl(280,80%,65%)]",   bg: "bg-[hsl(280,80%,65%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(280,80%,65%,0.2)]",  text: "text-[hsl(280,80%,65%)]" },
  Maintenance:  { border: "border-l-[hsl(200,50%,50%)]",   bg: "bg-[hsl(200,50%,50%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(200,50%,50%,0.2)]",  text: "text-[hsl(200,50%,50%)]" },
  Developer:    { border: "border-l-[hsl(142,60%,45%)]",   bg: "bg-[hsl(142,60%,45%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(142,60%,45%,0.2)]",  text: "text-[hsl(142,60%,45%)]" },
  Creator:      { border: "border-l-[hsl(340,75%,55%)]",   bg: "bg-[hsl(340,75%,55%,0.08)]",  glow: "hover:shadow-[0_0_24px_hsl(340,75%,55%,0.2)]",  text: "text-[hsl(340,75%,55%)]" },
};

const getCategoryStyle = (cat: string) =>
  CATEGORY_COLORS[cat] ?? { border: "border-l-primary", bg: "bg-primary/5", glow: "hover:shadow-[0_0_24px_hsl(174,72%,50%,0.15)]", text: "text-primary" };

// ─── Types ─────────────────────────────────────────────────────────
interface TaskTemplate {
  id: string;
  title: string;
  description: string;
  category: string;
  icon: React.ReactNode;
  estimatedSteps: number;
  riskLevel: "low" | "medium" | "high";
  badge?: "popular" | "staff-pick" | "new" | "fun";
  template_json: {
    steps: Array<{
      action_type: string;
      description: string;
      consent_required: boolean;
      params: Record<string, unknown>;
    }>;
  };
}

// ─── Template Library (~28 templates) ──────────────────────────────
const TEMPLATES: TaskTemplate[] = [
  // ── Sales ──
  {
    id: "linkedin-outreach",
    title: "LinkedIn Outreach Campaign",
    description: "Send personalized connection requests and follow-up messages to prospects in your industry.",
    category: "Sales",
    icon: <Linkedin className="h-5 w-5" />,
    estimatedSteps: 6,
    riskLevel: "high",
    badge: "popular",
    template_json: { steps: [
      { action_type: "web_navigate", description: "Open LinkedIn and navigate to search", consent_required: true, params: { url: "https://linkedin.com/search" } },
      { action_type: "web_type", description: "Search for target prospects by industry/title", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture search results for review", consent_required: false, params: {} },
      { action_type: "web_click", description: "Open first prospect profile", consent_required: true, params: {} },
      { action_type: "web_click", description: "Send personalized connection request", consent_required: true, params: {} },
      { action_type: "send_email", description: "Send follow-up email with intro template", consent_required: true, params: {} },
    ] },
  },
  {
    id: "cold-call",
    title: "Sales Cold Call Campaign",
    description: "Initiate voice calls to leads with a scripted intro and log outcomes automatically.",
    category: "Sales",
    icon: <Phone className="h-5 w-5" />,
    estimatedSteps: 4,
    riskLevel: "high",
    template_json: { steps: [
      { action_type: "api_call", description: "Load lead list and call script", consent_required: true, params: {} },
      { action_type: "api_call", description: "Initiate voice call to first lead", consent_required: true, params: { type: "voice_call" } },
      { action_type: "web_screenshot", description: "Log call outcome and notes", consent_required: false, params: {} },
      { action_type: "send_email", description: "Send follow-up email to contacted leads", consent_required: true, params: {} },
    ] },
  },
  {
    id: "competitor-spy",
    title: "Competitor Intelligence Report",
    description: "Monitor competitor websites, pricing pages, and social accounts — get a weekly summary of changes.",
    category: "Sales",
    icon: <TrendingUp className="h-5 w-5" />,
    estimatedSteps: 5,
    riskLevel: "low",
    badge: "staff-pick",
    template_json: { steps: [
      { action_type: "web_navigate", description: "Visit competitor website", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture pricing page", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Check competitor social media accounts", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture recent posts and announcements", consent_required: false, params: {} },
      { action_type: "file_operation", description: "Generate comparison report", consent_required: true, params: {} },
    ] },
  },

  // ── Email ──
  {
    id: "email-followup",
    title: "3-Email Follow-up Sequence",
    description: "Draft and send a 3-email nurture sequence to your unanswered contacts from this week.",
    category: "Email",
    icon: <Mail className="h-5 w-5" />,
    estimatedSteps: 5,
    riskLevel: "high",
    badge: "popular",
    template_json: { steps: [
      { action_type: "api_call", description: "Scan inbox for unanswered emails from the past 7 days", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Review list of contacts needing follow-up", consent_required: false, params: {} },
      { action_type: "send_email", description: "Send follow-up #1 — gentle check-in", consent_required: true, params: { template: "followup_1" } },
      { action_type: "wait", description: "Wait 2 days before next follow-up", consent_required: false, params: { delay_hours: 48 } },
      { action_type: "send_email", description: "Send follow-up #2 — value-add message", consent_required: true, params: { template: "followup_2" } },
    ] },
  },
  {
    id: "inbox-zero",
    title: "Inbox Zero Blitz",
    description: "Triage your inbox: archive newsletters, flag urgent items, draft quick replies to easy ones.",
    category: "Email",
    icon: <Mail className="h-5 w-5" />,
    estimatedSteps: 4,
    riskLevel: "medium",
    badge: "new",
    template_json: { steps: [
      { action_type: "api_call", description: "Fetch unread emails and categorize by priority", consent_required: true, params: {} },
      { action_type: "api_call", description: "Archive newsletters and promotional emails", consent_required: true, params: {} },
      { action_type: "api_call", description: "Flag urgent emails requiring immediate response", consent_required: true, params: {} },
      { action_type: "send_email", description: "Draft quick replies to easy-response emails", consent_required: true, params: {} },
    ] },
  },

  // ── Productivity ──
  {
    id: "calendar-cleanup",
    title: "Weekly Calendar Optimization",
    description: "Review upcoming events, suggest cancellations for low-priority meetings, and block focus time.",
    category: "Productivity",
    icon: <Calendar className="h-5 w-5" />,
    estimatedSteps: 4,
    riskLevel: "medium",
    template_json: { steps: [
      { action_type: "api_call", description: "Fetch calendar events for next 7 days", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Display weekly overview for review", consent_required: false, params: {} },
      { action_type: "api_call", description: "Identify low-priority meetings and suggest cancellations", consent_required: true, params: {} },
      { action_type: "api_call", description: "Block 2-hour focus time slots on open days", consent_required: true, params: {} },
    ] },
  },
  {
    id: "file-organization",
    title: "Desktop File Organization",
    description: "Scan your downloads folder, categorize files, and move them into organized directories.",
    category: "Productivity",
    icon: <HardDrive className="h-5 w-5" />,
    estimatedSteps: 4,
    riskLevel: "medium",
    template_json: { steps: [
      { action_type: "file_operation", description: "Scan Downloads folder for unsorted files", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Show categorized file list for approval", consent_required: false, params: {} },
      { action_type: "file_operation", description: "Create organized directories (Documents, Images, Receipts)", consent_required: true, params: {} },
      { action_type: "file_operation", description: "Move files into categorized folders", consent_required: true, params: {} },
    ] },
  },
  {
    id: "summarize-tabs",
    title: "Summarize My Open Tabs",
    description: "Read through all your open browser tabs and generate a quick summary of each — then suggest which to close.",
    category: "Productivity",
    icon: <BookOpen className="h-5 w-5" />,
    estimatedSteps: 3,
    riskLevel: "low",
    badge: "fun",
    template_json: { steps: [
      { action_type: "web_screenshot", description: "Capture titles and content from open tabs", consent_required: true, params: {} },
      { action_type: "api_call", description: "Generate one-line summary for each tab", consent_required: false, params: {} },
      { action_type: "file_operation", description: "Create summary document with close/keep recommendations", consent_required: true, params: {} },
    ] },
  },
  {
    id: "negotiate-bill",
    title: "Negotiate a Bill Down",
    description: "Research negotiation scripts for your provider, draft a cancellation threat email, and prepare talking points.",
    category: "Productivity",
    icon: <Shield className="h-5 w-5" />,
    estimatedSteps: 4,
    riskLevel: "low",
    badge: "fun",
    template_json: { steps: [
      { action_type: "web_navigate", description: "Research negotiation tips for your provider", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture competitor pricing for leverage", consent_required: false, params: {} },
      { action_type: "api_call", description: "Generate personalized negotiation script", consent_required: true, params: {} },
      { action_type: "file_operation", description: "Save talking points and draft cancellation email", consent_required: true, params: {} },
    ] },
  },

  // ── Finance ──
  {
    id: "bill-pay",
    title: "Bill Payment Assistant",
    description: "Navigate to your provider websites and process pending bill payments safely.",
    category: "Finance",
    icon: <ShoppingCart className="h-5 w-5" />,
    estimatedSteps: 5,
    riskLevel: "high",
    template_json: { steps: [
      { action_type: "web_navigate", description: "Open billing portal", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture current balance and due date", consent_required: false, params: {} },
      { action_type: "web_click", description: "Navigate to payment page", consent_required: true, params: {} },
      { action_type: "web_type", description: "Enter payment amount", consent_required: true, params: {} },
      { action_type: "web_click", description: "Submit payment", consent_required: true, params: {} },
    ] },
  },
  {
    id: "invoice-generator",
    title: "Invoice Generator",
    description: "Generate and send professional invoices based on your recent completed work or time entries.",
    category: "Finance",
    icon: <FileText className="h-5 w-5" />,
    estimatedSteps: 4,
    riskLevel: "medium",
    template_json: { steps: [
      { action_type: "api_call", description: "Fetch recent time entries or completed tasks", consent_required: true, params: {} },
      { action_type: "file_operation", description: "Generate invoice PDF with line items", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Preview invoice for approval", consent_required: false, params: {} },
      { action_type: "send_email", description: "Email invoice to client", consent_required: true, params: {} },
    ] },
  },

  // ── Research ──
  {
    id: "web-research",
    title: "Web Research Report",
    description: "Research a topic across multiple sources and compile a summary report with citations.",
    category: "Research",
    icon: <Globe className="h-5 w-5" />,
    estimatedSteps: 5,
    riskLevel: "low",
    badge: "popular",
    template_json: { steps: [
      { action_type: "web_navigate", description: "Search for the research topic", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture relevant sources", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Visit top 3 sources for detailed reading", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Extract key findings from each source", consent_required: false, params: {} },
      { action_type: "file_operation", description: "Compile summary report with citations", consent_required: true, params: {} },
    ] },
  },
  {
    id: "morning-briefing",
    title: "Morning News Briefing",
    description: "Scan your industry news sources, trending topics, and social mentions — get a personalized morning digest.",
    category: "Research",
    icon: <Newspaper className="h-5 w-5" />,
    estimatedSteps: 4,
    riskLevel: "low",
    badge: "staff-pick",
    template_json: { steps: [
      { action_type: "web_navigate", description: "Visit top 5 industry news sites", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture trending headlines and stories", consent_required: false, params: {} },
      { action_type: "api_call", description: "Summarize top stories into briefing format", consent_required: false, params: {} },
      { action_type: "send_email", description: "Send morning briefing to your inbox", consent_required: true, params: {} },
    ] },
  },

  // ── Social ──
  {
    id: "social-post",
    title: "Social Media Post",
    description: "Draft and publish a post to X (Twitter) with AI-generated copy matched to your voice.",
    category: "Social",
    icon: <MessageSquare className="h-5 w-5" />,
    estimatedSteps: 3,
    riskLevel: "high",
    template_json: { steps: [
      { action_type: "api_call", description: "Generate post copy based on your topic/input", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Preview the draft post for your review", consent_required: false, params: {} },
      { action_type: "post_social", description: "Publish post to X", consent_required: true, params: { platform: "x" } },
    ] },
  },
  {
    id: "roast-linkedin",
    title: "Roast My LinkedIn Profile",
    description: "Get a brutally honest (but helpful) review of your LinkedIn profile with specific improvement suggestions.",
    category: "Social",
    icon: <Laugh className="h-5 w-5" />,
    estimatedSteps: 3,
    riskLevel: "low",
    badge: "fun",
    template_json: { steps: [
      { action_type: "web_navigate", description: "Open your LinkedIn profile", consent_required: true, params: { url: "https://linkedin.com/in/me" } },
      { action_type: "web_screenshot", description: "Capture full profile for analysis", consent_required: false, params: {} },
      { action_type: "api_call", description: "Generate roast + actionable improvement tips", consent_required: false, params: {} },
    ] },
  },
  {
    id: "social-augmentation",
    title: "Social Media Augmentation — X, LinkedIn, YouTube",
    description: "Load your context and voice, then get AI-powered reply suggestions and post improvements on X (Twitter), LinkedIn, YouTube, Facebook, and any social platform via right-click.",
    category: "Social",
    icon: <Sparkles className="h-5 w-5" />,
    estimatedSteps: 4,
    riskLevel: "low",
    badge: "new",
    template_json: { steps: [
      { action_type: "api_call", description: "Load your voice profile and context — describe what topics, tone, and goals to use for responses", consent_required: true, params: { type: "context_load", route: "/social-copilot" } },
      { action_type: "api_call", description: "Activate Social Copilot overlay for real-time augmentation", consent_required: true, params: { type: "activate_overlay" } },
      { action_type: "web_navigate", description: "Navigate to your social platform (X, LinkedIn, YouTube, etc.)", consent_required: true, params: {} },
      { action_type: "api_call", description: "Right-click any post or comment to get AI-improved responses grounded in your loaded context", consent_required: false, params: { type: "augment_loop" } },
    ] },
  },
  {
    id: "feedback-capture",
    title: "Visual Feedback & Annotation",
    description: "Capture screenshots with inline notes to share feedback on a website, document, or project. Generates a shareable report with visuals and commentary.",
    category: "Productivity",
    icon: <FileText className="h-5 w-5" />,
    estimatedSteps: 3,
    riskLevel: "low",
    badge: "new",
    template_json: { steps: [
      { action_type: "api_call", description: "Open the Feedback capture panel — name your review session and navigate to the page you want to annotate", consent_required: false, params: { type: "open_feedback_panel" } },
      { action_type: "web_screenshot", description: "Capture screenshots and add notes for each observation — repeat as many times as needed", consent_required: false, params: {} },
      { action_type: "api_call", description: "Save your review — all screenshots and notes are stored and can be shared or exported as a report", consent_required: true, params: { type: "save_review" } },
    ] },
  },

  // ── Life ──
  {
    id: "plan-date-night",
    title: "Plan the Perfect Date Night",
    description: "Find top-rated restaurants nearby, check availability, suggest a movie or show, and draft a reservation request.",
    category: "Life",
    icon: <Heart className="h-5 w-5" />,
    estimatedSteps: 5,
    riskLevel: "low",
    badge: "fun",
    template_json: { steps: [
      { action_type: "web_navigate", description: "Search for top-rated restaurants in your area", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture top 5 options with ratings and prices", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Check movie listings or local events for tonight", consent_required: true, params: {} },
      { action_type: "api_call", description: "Generate date night itinerary with timing", consent_required: false, params: {} },
      { action_type: "web_click", description: "Submit reservation request for top pick", consent_required: true, params: {} },
    ] },
  },
  {
    id: "trip-planner",
    title: "Trip Itinerary Builder",
    description: "Research flights, hotels, and activities for your next trip — get a day-by-day itinerary.",
    category: "Life",
    icon: <Plane className="h-5 w-5" />,
    estimatedSteps: 5,
    riskLevel: "low",
    badge: "popular",
    template_json: { steps: [
      { action_type: "web_navigate", description: "Search flights for your destination and dates", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture best flight options", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Search hotels near key attractions", consent_required: true, params: {} },
      { action_type: "web_navigate", description: "Find top-rated activities and restaurants", consent_required: true, params: {} },
      { action_type: "file_operation", description: "Compile day-by-day itinerary with links", consent_required: true, params: {} },
    ] },
  },
  {
    id: "gift-finder",
    title: "Perfect Gift Finder",
    description: "Tell me about the person and your budget — I'll research unique gift ideas across the web.",
    category: "Life",
    icon: <Gift className="h-5 w-5" />,
    estimatedSteps: 4,
    riskLevel: "low",
    badge: "fun",
    template_json: { steps: [
      { action_type: "api_call", description: "Analyze person profile and preferences", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Search for unique gifts matching their interests", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture top 10 options with prices and reviews", consent_required: false, params: {} },
      { action_type: "file_operation", description: "Generate gift report with buy links", consent_required: true, params: {} },
    ] },
  },
  {
    id: "best-local",
    title: "Find the Best [X] Near Me",
    description: "Search for the highest-rated local spot — pizza, coffee, barber, mechanic — you name it.",
    category: "Life",
    icon: <MapPin className="h-5 w-5" />,
    estimatedSteps: 3,
    riskLevel: "low",
    badge: "fun",
    template_json: { steps: [
      { action_type: "web_navigate", description: "Search Google Maps for your query", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture top 5 results with ratings, hours, distance", consent_required: false, params: {} },
      { action_type: "api_call", description: "Generate ranked recommendation with pros/cons", consent_required: false, params: {} },
    ] },
  },
  {
    id: "meal-planner",
    title: "Weekly Meal Plan + Grocery List",
    description: "Generate a week of healthy meals based on your preferences and create a consolidated shopping list.",
    category: "Life",
    icon: <Utensils className="h-5 w-5" />,
    estimatedSteps: 3,
    riskLevel: "low",
    badge: "new",
    template_json: { steps: [
      { action_type: "api_call", description: "Generate 7-day meal plan based on dietary preferences", consent_required: false, params: {} },
      { action_type: "api_call", description: "Create consolidated grocery list by aisle", consent_required: false, params: {} },
      { action_type: "file_operation", description: "Save meal plan and shopping list", consent_required: true, params: {} },
    ] },
  },

  // ── Creative ──
  {
    id: "generate-meme",
    title: "Generate a Meme",
    description: "Describe the vibe, and I'll find the perfect template and generate caption text for a shareable meme.",
    category: "Creative",
    icon: <Sparkles className="h-5 w-5" />,
    estimatedSteps: 3,
    riskLevel: "low",
    badge: "fun",
    template_json: { steps: [
      { action_type: "api_call", description: "Generate meme concept from your prompt", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Find matching meme template", consent_required: true, params: {} },
      { action_type: "file_operation", description: "Create captioned meme image", consent_required: true, params: {} },
    ] },
  },
  {
    id: "daily-haiku",
    title: "Write a Haiku About My Day",
    description: "I'll review your calendar, emails, and activity — then distill your day into a perfect haiku.",
    category: "Creative",
    icon: <PenTool className="h-5 w-5" />,
    estimatedSteps: 3,
    riskLevel: "low",
    badge: "fun",
    template_json: { steps: [
      { action_type: "api_call", description: "Fetch today's calendar events and email summaries", consent_required: true, params: {} },
      { action_type: "api_call", description: "Compose haiku capturing the essence of your day", consent_required: false, params: {} },
      { action_type: "web_screenshot", description: "Display your daily haiku", consent_required: false, params: {} },
    ] },
  },
  {
    id: "playlist-generator",
    title: "Create a Playlist for My Mood",
    description: "Describe your mood or activity and get a curated Spotify playlist recommendation.",
    category: "Creative",
    icon: <Music className="h-5 w-5" />,
    estimatedSteps: 3,
    riskLevel: "low",
    badge: "fun",
    template_json: { steps: [
      { action_type: "api_call", description: "Analyze mood/activity and select matching genres", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Search Spotify for matching tracks", consent_required: true, params: {} },
      { action_type: "file_operation", description: "Generate playlist with track links and descriptions", consent_required: true, params: {} },
    ] },
  },
  {
    id: "resignation-letter",
    title: "Draft a Resignation Letter",
    description: "Professional, graceful, and customized to your situation. Because you deserve better.",
    category: "Creative",
    icon: <PenTool className="h-5 w-5" />,
    estimatedSteps: 2,
    riskLevel: "low",
    badge: "fun",
    template_json: { steps: [
      { action_type: "api_call", description: "Generate resignation letter based on your situation and tone", consent_required: false, params: {} },
      { action_type: "file_operation", description: "Save polished letter as document", consent_required: true, params: {} },
    ] },
  },

  // ── Developer ──
  {
    id: "document-repo",
    title: "Document My Repo",
    description: "Read your GitHub codebase, understand the architecture, and generate a comprehensive README with install instructions, API docs, and architecture overview — then open a PR.",
    category: "Developer",
    icon: <FileCode className="h-5 w-5" />,
    estimatedSteps: 6,
    riskLevel: "medium",
    badge: "new",
    template_json: { steps: [
      { action_type: "web_navigate", description: "Navigate to your GitHub repository", consent_required: true, params: { url: "https://github.com" } },
      { action_type: "web_screenshot", description: "Read project structure and key files (package.json, src/)", consent_required: false, params: {} },
      { action_type: "api_call", description: "Analyze codebase architecture, dependencies, and patterns", consent_required: false, params: {} },
      { action_type: "api_call", description: "Generate README with install steps, usage, API reference, and architecture overview", consent_required: true, params: {} },
      { action_type: "web_click", description: "Create new branch 'docs/auto-readme'", consent_required: true, params: {} },
      { action_type: "web_click", description: "Open Pull Request with generated documentation", consent_required: true, params: {} },
    ] },
  },
  {
    id: "audit-dependencies",
    title: "Audit & Fix My Dependencies",
    description: "Read your package manifest, check for outdated packages and known CVEs — then create a prioritized update PR explaining WHY each change matters.",
    category: "Developer",
    icon: <Package className="h-5 w-5" />,
    estimatedSteps: 6,
    riskLevel: "medium",
    badge: "new",
    template_json: { steps: [
      { action_type: "web_navigate", description: "Navigate to your GitHub repository", consent_required: true, params: { url: "https://github.com" } },
      { action_type: "web_screenshot", description: "Read package.json / requirements.txt / Cargo.toml", consent_required: false, params: {} },
      { action_type: "web_navigate", description: "Check CVE databases and advisories for vulnerabilities", consent_required: true, params: {} },
      { action_type: "api_call", description: "Generate prioritized update plan — critical security fixes first, then maintenance", consent_required: true, params: {} },
      { action_type: "web_click", description: "Create branch 'chore/dependency-audit' with safe updates", consent_required: true, params: {} },
      { action_type: "web_click", description: "Open Pull Request with per-package explanations", consent_required: true, params: {} },
    ] },
  },

  // ── Creator ──
  {
    id: "repurpose-everywhere",
    title: "Repurpose & Cross-Post Everywhere",
    description: "Take one piece of content and adapt it for X, LinkedIn, and Instagram — then navigate to each platform and post via browser.",
    category: "Creator",
    icon: <Globe className="h-5 w-5" />,
    estimatedSteps: 7,
    riskLevel: "high",
    badge: "new",
    template_json: { steps: [
      { action_type: "web_navigate", description: "Open your source content (blog post, video, or thread)", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture content for analysis", consent_required: false, params: {} },
      { action_type: "api_call", description: "Adapt content into platform-specific formats (thread, caption, post)", consent_required: true, params: {} },
      { action_type: "web_navigate", description: "Navigate to X and compose thread", consent_required: true, params: {} },
      { action_type: "web_navigate", description: "Navigate to LinkedIn and paste adapted post", consent_required: true, params: {} },
      { action_type: "web_navigate", description: "Navigate to Instagram and prepare caption", consent_required: true, params: {} },
      { action_type: "web_click", description: "Post to each platform with your approval", consent_required: true, params: {} },
    ] },
  },


  {
    id: "weekly-backup",
    title: "Weekly Data Backup",
    description: "Back up important documents and project files to your cloud storage provider.",
    category: "Maintenance",
    icon: <Clock className="h-5 w-5" />,
    estimatedSteps: 3,
    riskLevel: "low",
    template_json: { steps: [
      { action_type: "file_operation", description: "Identify files modified in the past 7 days", consent_required: true, params: {} },
      { action_type: "file_operation", description: "Compress files into backup archive", consent_required: true, params: {} },
      { action_type: "api_call", description: "Upload backup to cloud storage", consent_required: true, params: {} },
    ] },
  },
  {
    id: "password-audit",
    title: "Password Security Audit",
    description: "Check for reused, weak, or breached passwords across your accounts and suggest replacements.",
    category: "Maintenance",
    icon: <Shield className="h-5 w-5" />,
    estimatedSteps: 3,
    riskLevel: "medium",
    badge: "new",
    template_json: { steps: [
      { action_type: "web_navigate", description: "Check Have I Been Pwned for your email", consent_required: true, params: {} },
      { action_type: "web_screenshot", description: "Capture breach results", consent_required: false, params: {} },
      { action_type: "api_call", description: "Generate security report with password strength recommendations", consent_required: true, params: {} },
    ] },
  },
];

// ─── Badge rendering ───────────────────────────────────────────────
const BADGE_CONFIG: Record<string, { label: string; icon: React.ReactNode; className: string }> = {
  popular:     { label: "Popular",     icon: <Flame className="h-3 w-3" />,  className: "bg-[hsl(15,85%,55%,0.15)] text-[hsl(15,85%,60%)] border-[hsl(15,85%,55%,0.3)]" },
  "staff-pick": { label: "Staff Pick", icon: <Star className="h-3 w-3" />,   className: "bg-[hsl(38,92%,55%,0.15)] text-[hsl(38,92%,55%)] border-[hsl(38,92%,55%,0.3)]" },
  new:         { label: "New",         icon: <Sparkles className="h-3 w-3" />, className: "bg-[hsl(174,72%,50%,0.15)] text-[hsl(174,72%,50%)] border-[hsl(174,72%,50%,0.3)]" },
  fun:         { label: "Fun",         icon: <Award className="h-3 w-3" />,  className: "bg-[hsl(280,80%,65%,0.15)] text-[hsl(280,80%,65%)] border-[hsl(280,80%,65%,0.3)]" },
};

const RISK_COLORS: Record<string, string> = {
  low: "bg-success/15 text-success border-success/30",
  medium: "bg-warning/15 text-warning border-warning/30",
  high: "bg-destructive/15 text-destructive border-destructive/30",
};

const CATEGORIES = ["All", ...Array.from(new Set(TEMPLATES.map(t => t.category)))];

// ─── Component ─────────────────────────────────────────────────────
export default function TaskTemplatesPage() {
  const [search, setSearch] = useState("");
  usePageTitle("Templates");
  const [category, setCategory] = useState("All");
  const [devMode, setDevMode] = useState(false);
  const { startRun, activeRun, isLoading } = useAgentRun();
  const { trackActivity, getSmartBadge } = useTemplateActivity();

  const filtered = useMemo(() => TEMPLATES.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === "All" || t.category === category;
    return matchesSearch && matchesCategory;
  }), [search, category]);

  const handleStart = useCallback(async (template: TaskTemplate) => {
    if (activeRun) {
      toast.error("An agent is already running. Cancel it first.");
      return;
    }
    await trackActivity(template.id, "run");
    await startRun(template.title, template.template_json);
  }, [activeRun, startRun, trackActivity]);

  // Suggested row: staff picks + popular
  const suggestedTemplates = useMemo(
    () => TEMPLATES.filter(t => t.badge === "staff-pick" || t.badge === "popular"),
    []
  );

  return (
    <div className="container mx-auto p-4 space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Task Templates</h1>
          <p className="text-muted-foreground">
            {TEMPLATES.length} one-click agents ready to work for you. Every action requires your approval.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 pt-1">
          <Label htmlFor="dev-mode" className="text-xs text-muted-foreground flex items-center gap-1.5 cursor-pointer">
            <Code2 className="h-3.5 w-3.5" />
            Dev Mode
          </Label>
          <Switch id="dev-mode" checked={devMode} onCheckedChange={setDevMode} />
        </div>
      </div>

      {/* Dev Mode Banner */}
      {devMode && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="rounded-lg border border-[hsl(142,60%,45%,0.3)] bg-[hsl(142,60%,45%,0.06)] p-3 flex items-center gap-3"
        >
          <Code2 className="h-5 w-5 text-[hsl(142,60%,45%)] shrink-0" />
          <div className="text-xs">
            <span className="font-semibold text-[hsl(142,60%,45%)]">Developer Mode Active</span>
            <span className="text-muted-foreground"> — Export template JSON or fork to your own project. All templates are open and forkable.</span>
          </div>
        </motion.div>
      )}

      {/* Suggested For You */}
      {category === "All" && !search && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Star className="h-4 w-4 text-warning" /> Suggested for You
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {suggestedTemplates.slice(0, 3).map((template, i) => (
              <TemplateCard
                key={template.id}
                template={template}
                index={i}
                onStart={handleStart}
                disabled={isLoading || !!activeRun}
                devMode={devMode}
                onTrack={trackActivity}
                smartBadge={getSmartBadge(template.id)}
                featured
              />
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search templates..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map(cat => {
            const style = getCategoryStyle(cat);
            const isActive = category === cat;
            return (
              <Button
                key={cat}
                variant={isActive ? "default" : "outline"}
                size="sm"
                onClick={() => setCategory(cat)}
                className={isActive ? "" : `hover:${style.text}`}
              >
                {cat === "All" ? "All" : (
                  <span className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${style.border.replace('border-l-', 'bg-')}`} />
                    {cat}
                  </span>
                )}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Template grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((template, index) => (
          <TemplateCard
            key={template.id}
            template={template}
            index={index}
            onStart={handleStart}
            disabled={isLoading || !!activeRun}
            devMode={devMode}
            onTrack={trackActivity}
            smartBadge={getSmartBadge(template.id)}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          No templates match your search. Try a different term.
        </div>
      )}
    </div>
  );
}

// ─── Template Card ─────────────────────────────────────────────────
function TemplateCard({
  template,
  index,
  onStart,
  disabled,
  featured,
  devMode,
  onTrack,
  smartBadge,
}: {
  template: TaskTemplate;
  index: number;
  onStart: (t: TaskTemplate) => void;
  disabled: boolean;
  featured?: boolean;
  devMode?: boolean;
  onTrack?: (templateId: string, type: "run" | "fork" | "export") => void;
  smartBadge?: { label: string; type: "trending" | "community" | "count" } | null;
}) {
  const style = getCategoryStyle(template.category);
  const badgeInfo = template.badge ? BADGE_CONFIG[template.badge] : null;

  const handleExportJSON = () => {
    const json = JSON.stringify(template.template_json, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${template.id}-template.json`;
    a.click();
    URL.revokeObjectURL(url);
    onTrack?.(template.id, "export");
    toast.success("Template JSON downloaded");
  };

  const handleForkToGitHub = () => {
    const description = encodeURIComponent(`Glass AI Template: ${template.title} — ${template.description}`);
    window.open(
      `https://gist.github.com/?description=${description}&filename=${template.id}.json`,
      "_blank"
    );
    onTrack?.(template.id, "fork");
    toast.info("Opening GitHub Gist — paste your template to share it");
  };

  const SMART_BADGE_STYLES = {
    trending: "bg-[hsl(15,85%,55%,0.15)] text-[hsl(15,85%,60%)] border-[hsl(15,85%,55%,0.3)]",
    community: "bg-[hsl(38,92%,55%,0.15)] text-[hsl(38,92%,55%)] border-[hsl(38,92%,55%,0.3)]",
    count: "bg-primary/10 text-primary border-primary/30",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04 }}
    >
      <Card
        className={`
          flex flex-col border-l-4 ${style.border}
          transition-all duration-300 cursor-default
          hover:scale-[1.02] ${style.glow}
          ${featured ? `${style.bg} ring-1 ring-border` : ""}
        `}
      >
        <CardContent className="p-5 flex flex-col gap-3 flex-1">
          {/* Top row: icon + title + badges */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`h-10 w-10 rounded-lg ${style.bg} flex items-center justify-center shrink-0 ${style.text}`}>
                {template.icon}
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-sm leading-tight truncate">{template.title}</h3>
                <span className={`text-xs ${style.text} font-medium`}>{template.category}</span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              {badgeInfo && (
                <Badge variant="outline" className={`text-[10px] gap-1 ${badgeInfo.className}`}>
                  {badgeInfo.icon} {badgeInfo.label}
                </Badge>
              )}
              <Badge variant="outline" className={`text-[10px] ${RISK_COLORS[template.riskLevel]}`}>
                {template.riskLevel} risk
              </Badge>
              {smartBadge && (
                <Badge variant="outline" className={`text-[10px] gap-1 ${SMART_BADGE_STYLES[smartBadge.type]}`}>
                  {smartBadge.type === "trending" ? <Flame className="h-3 w-3" /> : smartBadge.type === "community" ? <Star className="h-3 w-3" /> : <Zap className="h-3 w-3" />}
                  {smartBadge.label}
                </Badge>
              )}
            </div>
          </div>

          {/* Description */}
          <p className="text-xs text-muted-foreground leading-relaxed flex-1">
            {template.description}
          </p>

          {/* Dev Mode: Export/Fork buttons */}
          {devMode && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="flex gap-2 pt-1"
            >
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-[10px] px-2 gap-1 flex-1 border-[hsl(142,60%,45%,0.3)] text-[hsl(142,60%,45%)] hover:bg-[hsl(142,60%,45%,0.08)]"
                onClick={handleExportJSON}
              >
                <Download className="h-3 w-3" />
                Export JSON
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-[10px] px-2 gap-1 flex-1 border-[hsl(142,60%,45%,0.3)] text-[hsl(142,60%,45%)] hover:bg-[hsl(142,60%,45%,0.08)]"
                onClick={handleForkToGitHub}
              >
                <GitFork className="h-3 w-3" />
                Fork to GitHub
              </Button>
            </motion.div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between pt-1 border-t border-border/50">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Zap className="h-3 w-3" />
              {template.estimatedSteps} steps
            </span>
            <Button
              size="sm"
              variant="default"
              className="h-7 text-xs px-3"
              onClick={() => onStart(template)}
              disabled={disabled}
            >
              Run Agent
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
