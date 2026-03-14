import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "@/components/ui/sonner";
import {
  Copy, Check, ChevronDown, ChevronRight, Circle, CheckCircle2,
  Mail, MessageSquare, Globe, Mic, Video, Users, Megaphone,
  Zap, Send, Target, Sparkles, CalendarDays, Award,
  ShieldCheck, AlertTriangle, Eye, Play, Search, Link2,
  CheckCircle, XCircle, Info, Plug
} from "lucide-react";

type StepStatus = "todo" | "in_progress" | "done" | "skipped";
type RiskLevel = "low" | "medium" | "high";

interface TransparencyInfo {
  whatHappens: string;
  whyItMatters: string;
  risk: RiskLevel;
  rollback: string;
  dryRunPreview?: string;
}

interface LaunchStep {
  id: string;
  title: string;
  channel: string;
  channelIcon: typeof Mail;
  timing: string;
  target: string;
  why: string;
  message: string;
  tips: string[];
  status: StepStatus;
  transparency: TransparencyInfo;
  recipientDiscovery?: {
    description: string;
    searchQuery: string;
    estimatedTargets: string;
  };
}

interface ConnectorRequirement {
  id: string;
  name: string;
  icon: typeof Mail;
  purpose: string;
  required: boolean;
  status: "connected" | "not_connected" | "optional";
}

const CONNECTORS: ConnectorRequirement[] = [
  { id: "twitter", name: "X / Twitter", icon: MessageSquare, purpose: "Post threads & tweets as you", required: true, status: "not_connected" },
  { id: "linkedin", name: "LinkedIn", icon: Users, purpose: "Publish posts & send DMs as you", required: true, status: "not_connected" },
  { id: "gmail", name: "Gmail / Email", icon: Mail, purpose: "Send outreach emails & newsletter blasts", required: true, status: "not_connected" },
  { id: "reddit", name: "Reddit", icon: Globe, purpose: "Post to subreddits (manual — no API needed)", required: false, status: "optional" },
  { id: "youtube", name: "YouTube", icon: Video, purpose: "Comment & DM creators (manual assist)", required: false, status: "optional" },
];

const RISK_CONFIG: Record<RiskLevel, { color: string; bgColor: string; label: string; icon: typeof ShieldCheck }> = {
  low: { color: "text-emerald-600", bgColor: "bg-emerald-50 dark:bg-emerald-950/30", label: "Low Risk", icon: ShieldCheck },
  medium: { color: "text-amber-600", bgColor: "bg-amber-50 dark:bg-amber-950/30", label: "Medium Risk", icon: AlertTriangle },
  high: { color: "text-red-600", bgColor: "bg-red-50 dark:bg-red-950/30", label: "High Risk", icon: AlertTriangle },
};

// --- PHASES DATA ---
const PHASES: { label: string; color: string; icon: typeof Zap; steps: LaunchStep[] }[] = [
  {
    label: "Phase 1 — Build Hype (4–2 Weeks Before)",
    color: "text-amber-500",
    icon: Sparkles,
    steps: [
      {
        id: "teaser-twitter",
        title: "Teaser Thread — Twitter/X",
        channel: "Twitter/X",
        channelIcon: MessageSquare,
        timing: "T-28 days",
        target: "Your followers + AI/SaaS community",
        why: "Seed curiosity. Threads get 3–5x more impressions than single tweets.",
        transparency: {
          whatHappens: "A 5-tweet thread is posted to your X account. Each tweet goes live sequentially over 2 minutes. Your profile is temporarily pinned to the first tweet.",
          whyItMatters: "This is the first public signal about Glass AI. It seeds curiosity without revealing too much and triggers the algorithm for thread engagement.",
          risk: "low",
          rollback: "Tweets can be deleted individually or as a thread. No external data is shared — only your public account is used.",
          dryRunPreview: "Thread will appear on your timeline to your [X] followers. Estimated impressions: 2,000–15,000 based on your follower count.",
        },
        recipientDiscovery: {
          description: "Find AI/SaaS influencers on X who engage with browser automation, AI tools, and productivity content.",
          searchQuery: "AI tools, browser automation, productivity hacks — accounts with 5K–500K followers",
          estimatedTargets: "20–40 relevant accounts to engage with (reply, quote-tweet, DM)",
        },
        message: `🧵 I've been building something for 6 months and I'm finally ready to talk about it.

The problem: You use 15+ apps to run your business. Your AI assistant knows nothing about what you actually do all day.

What if your AI could watch, learn, and act — across every tab, every app?

Thread 👇

1/ Most "AI assistants" are glorified chatbots. You paste context in. You get a response out. Repeat 1000x/day.

2/ What if instead, AI could observe your actual workflow — the tabs you open, the forms you fill, the emails you send — and proactively help?

3/ That's what we built. It's called Glass AI. Think of it as an AI copilot that rides shotgun in your browser.

4/ It doesn't just answer questions. It:
→ Auto-fills forms with your real data
→ Drafts emails in your voice
→ Suggests next steps based on what you're doing RIGHT NOW

5/ We're opening the beta in [X] days. Drop a 🔥 if you want early access.

Link in bio. DMs open.`,
        tips: [
          "Post between 8–10am EST for max reach",
          "Pin the thread to your profile",
          "Reply to your own thread with a demo GIF 30 min later",
          "Engage with every reply within first hour",
        ],
        status: "todo",
      },
      {
        id: "teaser-linkedin",
        title: "Founder Story Post — LinkedIn",
        channel: "LinkedIn",
        channelIcon: Users,
        timing: "T-26 days",
        target: "Professional network, SaaS founders, enterprise buyers",
        why: "LinkedIn organic reach is 5–10x higher than other platforms for B2B.",
        transparency: {
          whatHappens: "A single text post is published to your LinkedIn profile. No links in body (added as first comment). Post is visible to your connections and followers.",
          whyItMatters: "LinkedIn's algorithm heavily favors text-only posts from personal accounts. This establishes founder credibility and seeds B2B interest.",
          risk: "low",
          rollback: "Post can be deleted or edited at any time from your LinkedIn profile. No DMs are sent — this is a passive broadcast only.",
          dryRunPreview: "Post will appear in feeds of your [X] connections. LinkedIn typically shows founder posts to 5–15% of connections organically.",
        },
        recipientDiscovery: {
          description: "Find SaaS founders, VP-level executives, and AI thought leaders on LinkedIn who discuss productivity and automation.",
          searchQuery: "SaaS founders, AI enthusiasts, productivity leaders — 2nd degree connections with 1K+ followers",
          estimatedTargets: "30–50 profiles to tag, comment on, or DM after posting",
        },
        message: `6 months ago I quit my job to build something I couldn't stop thinking about.

The insight was simple: We spend 8+ hours a day in our browsers, but our AI tools know nothing about what we're actually doing.

So I built Glass AI — an AI copilot that observes your real workflow and acts on your behalf.

Not another chatbot. Not another prompt box.

An AI that watches, learns, and executes — across every website, every app, every tab.

Here's what it does:
✅ Auto-fills any form with YOUR real data
✅ Drafts emails in YOUR voice from context
✅ Runs multi-step tasks across websites autonomously
✅ Builds a "second brain" from your browsing patterns

We're opening beta access in [X] weeks.

If you're drowning in browser tabs and repetitive tasks, this is for you.

Comment "GLASS" and I'll send you early access.

#AI #Startup #ProductLaunch #Automation`,
        tips: [
          "No external links in the post (kills reach). Add link in first comment.",
          "Reply to every comment within 2 hours",
          "Ask 2-3 friends to comment early to boost algorithm",
          "Repost with a different angle 3 days later",
        ],
        status: "todo",
      },
      {
        id: "influencer-outreach",
        title: "Influencer & Creator Outreach — Cold DM/Email",
        channel: "Email / DM",
        channelIcon: Mail,
        timing: "T-21 days",
        target: "AI/tech YouTubers, newsletter writers, Twitter creators (10K–500K followers)",
        why: "One influencer mention = 1000 organic signups. Start early — they have content calendars.",
        transparency: {
          whatHappens: "Personalized emails are drafted for each influencer target. You review EVERY email before it sends. The agent customizes the [NAME], [TOPIC], and opening line based on their recent content.",
          whyItMatters: "Cold outreach to influencers has a 5–15% response rate. Personalization doubles that. Each email represents your brand's first impression.",
          risk: "medium",
          rollback: "Emails are queued in draft mode. You approve each send individually. Nothing leaves your outbox without explicit confirmation.",
          dryRunPreview: "Agent will show you: each recipient's name, follower count, recent content topic, and the exact personalized email — before any send.",
        },
        recipientDiscovery: {
          description: "Search X, YouTube, and newsletters for AI/tech creators who cover browser tools, automation, and productivity.",
          searchQuery: "AI tool reviewers, tech YouTubers (Matt Wolfe, The AI Advantage, Liam Ottley, Greg Isenberg), newsletter editors (Ben's Bites, TLDR, The Neuron)",
          estimatedTargets: "15–25 high-value influencer targets with personalized outreach",
        },
        message: `Subject: Quick demo of something wild — AI that watches your browser

Hey [NAME],

I'm [YOUR NAME], founder of Glass AI. I've been following your content on [TOPIC] and thought this might genuinely interest you.

We built an AI copilot that lives in your browser and actually watches what you do — then helps you do it faster. Not another chatbot. It observes your real workflow and acts autonomously.

Think: Cursor for the entire internet.

A few things it does that usually surprise people:
• Watches you fill out a form once, then auto-fills it everywhere forever
• Drafts contextual emails by observing what you're reading
• Runs multi-step browser tasks while you grab coffee

We're launching beta in [X] weeks. Would you be open to a 10-min demo? Happy to give you lifetime access for a review.

No pressure at all — just thought it aligns with what your audience cares about.

Best,
[YOUR NAME]`,
        tips: [
          "Personalize first line — reference their recent video/post",
          "Target list: Matt Wolfe, The AI Advantage, Liam Ottley, Greg Isenberg",
          "Follow up once after 5 days if no response",
          "Offer exclusive early access or affiliate deal",
        ],
        status: "todo",
      },
      {
        id: "reddit-seeding",
        title: "Community Seeding — Reddit & Discord",
        channel: "Reddit / Discord",
        channelIcon: Globe,
        timing: "T-21 to T-7 days",
        target: "r/SaaS, r/startups, r/artificial, r/productivity, relevant Discords",
        why: "Authentic community posts drive high-intent traffic. Reddit = discovery engine.",
        transparency: {
          whatHappens: "A text post is submitted to selected subreddits from your Reddit account. No images, no promotional links in title. The agent adapts tone for each community's norms.",
          whyItMatters: "Reddit communities are extremely sensitive to self-promotion. Authentic 'Show my build' framing gets positive reception; ads get banned.",
          risk: "medium",
          rollback: "Posts can be deleted. However, comments from others will remain. Agent will flag if a subreddit has strict self-promotion rules before posting.",
          dryRunPreview: "Agent shows: target subreddit, subscriber count, their self-promo rules, and the exact post text adapted for that community's tone.",
        },
        recipientDiscovery: {
          description: "Identify the most active and relevant subreddits and Discord servers for AI tools, startups, and productivity.",
          searchQuery: "r/SaaS, r/startups, r/artificial, r/productivity, r/SideProject, r/InternetIsBeautiful — moderator rules check",
          estimatedTargets: "6–10 subreddits + 3–5 Discord servers",
        },
        message: `Title: I built an AI that watches your browser and does your repetitive work

Post: I've been a solo dev for the past 6 months building something I'm pretty excited about.

The core idea: instead of YOU feeding context to an AI chatbot, what if the AI could observe your actual browser activity and proactively help?

Glass AI is a Chrome extension + dashboard that:
- Watches your workflow (with full privacy controls)
- Learns your patterns (form data, writing style, routines)
- Acts autonomously (fill forms, draft emails, run multi-step tasks)

It's basically a "second brain" that actually does things, not just remembers them.

I'm opening beta access next week. Would love feedback from this community on the concept.

Demo GIF: [link]
Waitlist: [link]

Happy to answer any questions about the tech stack, privacy model, or business model.`,
        tips: [
          "DO NOT hard-sell. Frame as 'showing my build' not advertising",
          "Engage genuinely with every comment for 24 hours",
          "Post early morning EST for US audiences",
          "Cross-post adapted versions to r/SideProject, r/InternetIsBeautiful",
        ],
        status: "todo",
      },
      {
        id: "newsletter-pitches",
        title: "Newsletter & Press Pitches",
        channel: "Email",
        channelIcon: Mail,
        timing: "T-14 days",
        target: "Tech newsletters (Ben's Bites, TLDR, The Neuron, Superhuman, Product Hunt newsletter)",
        why: "Newsletter features drive 500–2000 signups per mention. High-intent audience.",
        transparency: {
          whatHappens: "Individual pitch emails are sent to newsletter editors. Each email is personalized with their newsletter name and audience focus. You approve every email before send.",
          whyItMatters: "Newsletter editors receive 50+ pitches/day. Personalization and timing (Tue–Thu, 7–9am their TZ) dramatically increase open rates.",
          risk: "low",
          rollback: "Emails are drafts until you approve. Follow-up is scheduled for Day 4 but requires re-approval. No automated sequences.",
          dryRunPreview: "Agent shows: editor name, newsletter name, subscriber count estimate, your pitch email, and suggested send time.",
        },
        recipientDiscovery: {
          description: "Find tech newsletter editors and their submission/pitch processes.",
          searchQuery: "AI newsletters with 10K+ subscribers — Ben's Bites, TLDR AI, The Neuron, Superhuman, There's An AI For That",
          estimatedTargets: "8–12 newsletter editors with direct pitch contacts",
        },
        message: `Subject: Exclusive: AI copilot that watches your browser (launching [DATE])

Hi [EDITOR NAME],

I'm launching Glass AI on [DATE] — an AI browser copilot that observes your real workflow and acts autonomously. Think "Cursor for the entire internet."

Why this is different from every other AI tool:
• It WATCHES what you do (with consent) instead of waiting for prompts
• It builds a behavioral memory of your patterns
• It executes multi-step tasks across websites autonomously

Key stats:
- [X] beta users on waitlist
- 42+ autonomous agent skills at launch
- Chrome extension + web dashboard + desktop app

Would you be interested in featuring this in [NEWSLETTER NAME]? Happy to provide:
- Exclusive demo access
- Founder interview
- Custom screenshots/GIFs

Launch date: [DATE]
Website: innov8.healthcare

Thanks for considering,
[YOUR NAME]`,
        tips: [
          "Send pitches Tuesday–Thursday, 7–9am their timezone",
          "One follow-up after 4 days, then move on",
          "Offer exclusive 'first look' angle to top-tier newsletters",
          "Track opens with a simple email tracker",
        ],
        status: "todo",
      },
    ],
  },
  {
    label: "Phase 2 — Launch Day",
    color: "text-emerald-500",
    icon: Zap,
    steps: [
      {
        id: "ph-launch",
        title: "Product Hunt Launch",
        channel: "Product Hunt",
        channelIcon: Award,
        timing: "Launch Day, 12:01am PST",
        target: "Product Hunt community, tech early adopters",
        why: "Top 5 PH launch = 3000–8000 visits in 24hrs. Establishes credibility.",
        transparency: {
          whatHappens: "Your product page goes live on Product Hunt at 12:01am PST. The tagline, description, images, and maker comments are published. Your hunter (if using one) submits the listing.",
          whyItMatters: "Product Hunt rankings are determined in the first 4 hours. Early upvotes and genuine comments are critical for Top 5 placement.",
          risk: "low",
          rollback: "PH listings can be edited after posting but not deleted. Maker comments can be added/edited anytime. This is a one-way public action.",
          dryRunPreview: "Agent shows: your complete PH listing (tagline, description, images, first maker comment) exactly as it will appear. Review every word.",
        },
        message: `Tagline: Your AI copilot that watches, learns, and acts across every browser tab

Description:
Glass AI is the first AI assistant that actually observes your workflow. Instead of copy-pasting context into chatbots, Glass AI watches what you do in your browser and proactively helps.

🔍 Observes — Watches your tabs, forms, and patterns (with full privacy controls)
🧠 Learns — Builds a behavioral memory of your work style
⚡ Acts — Auto-fills forms, drafts emails, runs multi-step tasks autonomously

Think of it as hiring an AI employee that already knows how you work.

Built for:
→ Sales teams drowning in CRM data entry
→ Founders juggling 15+ SaaS tools
→ Anyone who's tired of being the glue between their apps

Available as: Chrome Extension + Web Dashboard + Desktop App

🚀 Get lifetime early-adopter pricing today only.`,
        tips: [
          "Launch at 12:01am PST (PH resets midnight PST)",
          "Have your hunter post it (higher credibility)",
          "Prepare 5 maker comments answering likely questions",
          "DM your network to support in first 2 hours (critical window)",
          "Respond to every comment within 15 minutes",
        ],
        status: "todo",
      },
      {
        id: "launch-twitter-storm",
        title: "Launch Day Twitter Storm",
        channel: "Twitter/X",
        channelIcon: MessageSquare,
        timing: "Launch Day, 8am EST",
        target: "Twitter followers + AI community",
        why: "Coordinated launch tweets in first 4 hours drive 60% of day-one traffic.",
        transparency: {
          whatHappens: "4 scheduled tweets posted at 8am, 12pm, 4pm, 8pm EST from your account. Each has different content: launch announcement, demo video, PH link, and milestone update.",
          whyItMatters: "Staggered posting catches different timezone audiences and keeps momentum in the algorithm throughout the day.",
          risk: "low",
          rollback: "Each tweet can be deleted individually. Scheduled tweets can be cancelled before they post. Agent shows you the exact schedule.",
          dryRunPreview: "Agent shows: all 4 tweet texts, their scheduled times, and estimated reach per tweet based on your follower count.",
        },
        recipientDiscovery: {
          description: "Identify supporters to retweet, AI community accounts to tag, and trending hashtags to join.",
          searchQuery: "Engaged followers, AI community leaders, trending #AI #launch hashtags for the day",
          estimatedTargets: "10 retweet supporters + 5 accounts to tag + 3 hashtags",
        },
        message: `🚀 Glass AI is LIVE.

After 6 months of building, today I'm launching the AI copilot I wish existed.

It watches your browser. Learns your patterns. And does your repetitive work.

Here's what makes it different 🧵

1/ Most AI = you paste context → get response → repeat forever

Glass AI flips this. It OBSERVES your real workflow and acts proactively.

2/ Watch the 60-second demo:
[VIDEO/GIF]

3/ Launch-day only: lifetime early-adopter pricing.

Try it free → innov8.healthcare

We're live on @ProductHunt — your support means the world 🙏
[PH LINK]`,
        tips: [
          "Schedule tweets at 8am, 12pm, 4pm, 8pm EST",
          "Quote-retweet your PH launch with a personal note",
          "Ask 10 friends to retweet the launch tweet specifically",
          "Go live on Twitter Spaces at noon to demo",
        ],
        status: "todo",
      },
      {
        id: "launch-linkedin",
        title: "Launch Day LinkedIn Announcement",
        channel: "LinkedIn",
        channelIcon: Users,
        timing: "Launch Day, 9am EST",
        target: "Professional network",
        why: "LinkedIn launch posts with founder narrative get 5–10x normal engagement.",
        transparency: {
          whatHappens: "One LinkedIn post published to your profile with founder narrative. PH link added as first comment (not in post body). No DMs sent.",
          whyItMatters: "LinkedIn's algorithm rewards posts without external links. The emotional founder journey narrative drives comments, which boost distribution.",
          risk: "low",
          rollback: "Post can be edited or deleted. First comment with link can be removed independently. No automated follow-ups.",
        },
        message: `Today I'm launching Glass AI to the world.

6 months ago this was a sketch on a whiteboard. Today it's live.

Glass AI is an AI copilot that watches your browser, learns your workflow, and acts on your behalf.

I built this because I was tired of being the "glue" between 15 different apps. Copy-pasting data. Filling the same forms. Writing the same emails.

What if AI could just... watch me work and handle it?

That's Glass AI.

🔗 Try it free: innov8.healthcare
🏆 We're live on Product Hunt: [LINK]

If you've ever felt like you spend more time managing your tools than doing actual work — this is for you.

A like, comment, or share would mean the world today. 🙏`,
        tips: [
          "Add link in FIRST COMMENT not in post body",
          "Tag relevant connections who'd genuinely care",
          "Share in relevant LinkedIn groups",
        ],
        status: "todo",
      },
      {
        id: "launch-email",
        title: "Launch Email to Waitlist",
        channel: "Email",
        channelIcon: Mail,
        timing: "Launch Day, 10am EST",
        target: "Waitlist subscribers",
        why: "Your warmest audience. 30–50% open rate expected. Drive first reviews.",
        transparency: {
          whatHappens: "A single email blast is sent to your waitlist. The agent personalizes [FIRST_NAME] for each recipient. No follow-up is sent automatically — a Day 2 follow-up requires separate approval.",
          whyItMatters: "Waitlist subscribers are your highest-intent audience. This email drives first PH upvotes, first signups, and first reviews — all critical for launch momentum.",
          risk: "medium",
          rollback: "Email cannot be unsent once delivered. However, the email contains no commitments — only access links and a PH ask. Follow-up email requires separate approval.",
          dryRunPreview: "Agent shows: subject line, full email body with sample personalization, total recipient count, and estimated open/click rates.",
        },
        message: `Subject: 🚀 Glass AI is live — you're in

Hey [FIRST_NAME],

You signed up early. Today's the day.

Glass AI is officially live — and you have priority access.

→ Your free account: innov8.healthcare

As a thank-you for being on the waitlist, you get:
✅ Extended free trial (no credit card needed)
✅ Early-adopter pricing locked for life
✅ Direct access to me for feedback

One favor: We're live on Product Hunt today. If you have 30 seconds, an upvote or comment would mean the world:
[PH LINK]

I built this to solve a problem I had every single day — drowning in browser tabs, repetitive tasks, and context-switching. I hope it helps you too.

Reply to this email with any questions. I read every one.

— [YOUR NAME]
Founder, Glass AI`,
        tips: [
          "Send at 10am EST (after PH has momentum)",
          "Segment: send to most-engaged waitlist members first",
          "Include a clear CTA for Product Hunt support",
          "Follow up non-openers after 24 hours with different subject line",
        ],
        status: "todo",
      },
      {
        id: "launch-hn",
        title: "Hacker News — Show HN Post",
        channel: "Hacker News",
        channelIcon: Globe,
        timing: "Launch Day, 11am EST",
        target: "Developer/hacker community",
        why: "Front page of HN = 10,000–50,000 visits. Technical audience = best feedback.",
        transparency: {
          whatHappens: "A 'Show HN' post is submitted to Hacker News from your account. The post leads with technical architecture, not marketing. You write all comments manually.",
          whyItMatters: "HN is anti-marketing. Technical depth and authentic founder engagement in comments determines whether you get upvoted or flagged.",
          risk: "medium",
          rollback: "HN posts cannot be deleted after ~30 minutes. Comments persist permanently. This is a one-way, permanent public action. Agent will confirm before submission.",
          dryRunPreview: "Agent shows: exact HN title, full post body, and 3 pre-drafted responses to likely technical questions (privacy model, agent architecture, data handling).",
        },
        message: `Title: Show HN: Glass AI – An AI copilot that observes your browser workflow

Post: Hi HN, I'm [NAME], and I've been building Glass AI for the past 6 months.

The core idea: instead of copying context into AI chatbots, what if AI could observe your actual browser activity and help proactively?

Glass AI is a Chrome extension that:
- Watches your browsing patterns (privacy-first, user-controlled)
- Builds a behavioral memory (form data, writing style, routines)
- Executes tasks autonomously (multi-step browser automation)

Tech stack: React + Vite, Supabase (auth, DB, edge functions), Chrome Extension (Manifest V3), Tauri for desktop.

The agent engine uses a goal → decompose → execute → verify loop with 42+ browser skills. All actions require user consent and are logged with screenshots.

Live demo: innov8.healthcare
Extension: [Chrome Web Store link]

I'd love technical feedback, especially on the privacy model and agent architecture. AMA.`,
        tips: [
          "HN values technical depth — lead with architecture, not marketing",
          "Don't ask for upvotes (against HN rules)",
          "Respond to every comment thoughtfully",
          "Best posting times: 8–11am EST weekdays",
        ],
        status: "todo",
      },
    ],
  },
  {
    label: "Phase 3 — Post-Launch Momentum (Days 2–14)",
    color: "text-blue-500",
    icon: Target,
    steps: [
      {
        id: "youtube-outreach",
        title: "YouTube Creator Follow-Up",
        channel: "YouTube",
        channelIcon: Video,
        timing: "Day 2–3",
        target: "AI/tech YouTubers who responded to initial outreach",
        why: "YouTube videos have 2+ year shelf life. One review = months of organic traffic.",
        transparency: {
          whatHappens: "Follow-up emails sent to influencers who responded in Phase 1. Each email references your PH results and offers specific collab formats. You approve each email.",
          whyItMatters: "Post-launch social proof (PH ranking, signup numbers) dramatically increases influencer interest. This is the highest-ROI follow-up window.",
          risk: "low",
          rollback: "These are individual emails — cancel any before sending. No commitments are made beyond offering a demo.",
        },
        recipientDiscovery: {
          description: "Filter Phase 1 outreach responses + find new YouTube creators who covered similar launches.",
          searchQuery: "YouTubers who reviewed similar AI tools in the last 30 days, channels with 10K–500K subscribers",
          estimatedTargets: "5–10 warm leads from Phase 1 + 5 new cold targets",
        },
        message: `Subject: Re: Glass AI demo — we just launched (Product Hunt #[X])

Hey [NAME],

Quick update — we launched Glass AI yesterday and hit #[X] on Product Hunt with [X]+ upvotes.

The response has been incredible, especially around the autonomous agent feature.

I'd still love to give you a private demo + lifetime access. Could work as:
- A standalone review/first look video
- Part of a "best new AI tools" roundup
- A collab where you try it live on stream

Happy to work around your content calendar. What works best?

— [YOUR NAME]`,
        tips: [
          "Reference your PH results for social proof",
          "Offer to write a script outline to reduce their work",
          "Provide high-res screenshots and b-roll footage",
          "Consider offering affiliate commission (20–30%)",
        ],
        status: "todo",
      },
      {
        id: "podcast-pitches",
        title: "Podcast Guest Pitches",
        channel: "Podcasts",
        channelIcon: Mic,
        timing: "Day 3–7",
        target: "AI/startup/productivity podcasts (My First Million, Lenny's, The AI Podcast)",
        why: "Podcast listeners are high-intent. 45-min episode = deep trust building.",
        transparency: {
          whatHappens: "Pitch emails are sent to podcast hosts/producers. Each pitch is tailored with specific talking points for their show's format. You approve every pitch.",
          whyItMatters: "Podcasts have a 2–4 week lead time. Starting Day 3 means episodes air during your post-launch growth window.",
          risk: "low",
          rollback: "Individual emails only. No commitments made — just expressing interest. Cancel any before send.",
        },
        recipientDiscovery: {
          description: "Find AI, startup, and productivity podcasts that accept guest pitches and have featured similar tools.",
          searchQuery: "Podcasts covering AI tools, SaaS startups, automation — episodes with 5K+ downloads, open to guest pitches",
          estimatedTargets: "10–15 podcast hosts with tailored pitch angles",
        },
        message: `Subject: Podcast guest pitch — founder who built an AI that watches your browser

Hi [HOST NAME],

I'm [YOUR NAME], founder of Glass AI — an AI copilot that observes your real browser workflow and acts autonomously.

We just launched on Product Hunt and hit #[X].

I think your audience would find this interesting because:

1. The "observe first, act second" paradigm is genuinely new
2. I can talk about the trust/privacy challenges of building AI that watches users
3. The solo founder journey — from idea to 42+ agent skills in 6 months

Some talking points that resonate:
- "Cursor for the entire internet" — what that means
- Why AI assistants are broken (and what's next)
- Building a trust layer for autonomous AI
- The economics of AI-first SaaS

I'm available anytime in the next 4 weeks. Happy to adjust to your format.

Bio & headshot: [LINK]
Product: innov8.healthcare

Thanks for considering,
[YOUR NAME]`,
        tips: [
          "Research each podcast's format and tailor your pitch angle",
          "Offer 3–4 specific talking points, not just 'happy to chat'",
          "Send a 60-second audio intro of yourself if the podcast accepts pitches",
          "Follow up once after 7 days",
        ],
        status: "todo",
      },
      {
        id: "partnership-dms",
        title: "Strategic Partnership Outreach",
        channel: "Email / DM",
        channelIcon: Send,
        timing: "Day 5–10",
        target: "Complementary SaaS founders, integration partners, affiliate marketers",
        why: "Partnerships compound. One integration announcement = access to their entire user base.",
        transparency: {
          whatHappens: "Individual outreach emails to potential partners. Each proposes a specific collaboration angle. You approve every message and choose which partners to pursue.",
          whyItMatters: "Strategic partnerships extend your reach into established audiences you can't access through content alone.",
          risk: "medium",
          rollback: "Each email is independent. No contracts or commitments are made — only exploratory conversation starters.",
        },
        recipientDiscovery: {
          description: "Find complementary SaaS products, integration partners, and affiliate marketers in the AI/productivity space.",
          searchQuery: "SaaS tools with overlapping audience (CRM, email, project management), affiliate marketers in AI niche, integration directories",
          estimatedTargets: "10–20 potential partners across 3 categories: integrations, co-marketing, bundle deals",
        },
        message: `Subject: Integration opportunity — Glass AI x [THEIR PRODUCT]

Hi [NAME],

I'm [YOUR NAME], founder of Glass AI. We just launched and got great traction ([X] signups, PH #[X]).

I noticed our products are complementary:
- Glass AI helps users automate browser workflows
- [THEIR PRODUCT] helps users [THEIR VALUE PROP]

I see a few collaboration angles:
1. Native integration — Glass AI could [SPECIFIC USE CASE] inside [THEIR PRODUCT]
2. Co-marketing — joint webinar or blog post about [SHARED TOPIC]
3. Bundle deal — offer our users a discount on [THEIR PRODUCT] and vice versa

Would you be open to a 15-min call to explore? No pressure if the timing isn't right.

— [YOUR NAME]`,
        tips: [
          "Be specific about the integration value — don't just say 'let's partner'",
          "Start with smaller companies (faster decisions) then work up",
          "Offer to do the implementation work yourself",
          "Create a 1-page partnership proposal for serious targets",
        ],
        status: "todo",
      },
      {
        id: "user-stories",
        title: "User Story Content Blitz",
        channel: "Twitter/X + LinkedIn",
        channelIcon: Megaphone,
        timing: "Day 7–14",
        target: "Your audience + early users' audiences",
        why: "User stories are 3x more credible than founder posts. Creates viral flywheel.",
        transparency: {
          whatHappens: "Social posts featuring real user testimonials. Agent collects stories from your inbox/DMs, drafts social posts, and shows you the complete package. You approve each post and confirm user permission.",
          whyItMatters: "Social proof from real users is the most powerful growth lever. One authentic user story can outperform 10 founder posts.",
          risk: "low",
          rollback: "Posts can be deleted. Agent will verify you have explicit permission from each user before drafting their story.",
        },
        message: `Twitter version:
"I saved 3 hours this week with @GlassAI. 

It watched me fill out the same supplier form 4 times, then offered to do it automatically.

Now it just... does it. With my real data. No copy-paste.

This is what AI should feel like." — [USER NAME]

We didn't ask [USER] to post this. They just... did.

This is the reaction we're building for. More stories like this every day.

Try it: innov8.healthcare

---

LinkedIn version:
One of our early users just sent me this message:

"I was skeptical about an AI watching my browser. Then it auto-filled a 47-field insurance form with my client's real data in 8 seconds. I'm converted."

This is why we built Glass AI.

Not another chatbot. An AI that actually watches how you work — and handles the repetitive parts.

We're 1 week post-launch and the feedback is making me emotional (in a good way).

If you haven't tried it: innov8.healthcare`,
        tips: [
          "Ask happy users permission to share their story (most say yes)",
          "Screenshot DMs/emails (with permission) for authenticity",
          "Create a template users can customize and post themselves",
          "Offer 'extended premium' for users who share publicly",
        ],
        status: "todo",
      },
      {
        id: "retargeting-content",
        title: "Content Retargeting Wave",
        channel: "All Channels",
        channelIcon: Target,
        timing: "Day 10–14",
        target: "People who visited but didn't sign up",
        why: "95% of visitors don't convert first time. Retargeting captures the rest.",
        transparency: {
          whatHappens: "Multi-channel follow-up: a Twitter thread with metrics, a LinkedIn update with user stories, and a 'what held you back?' email to non-converters. Each is a separate approval.",
          whyItMatters: "Most visitors need 3–7 touchpoints before converting. This wave provides social proof and directly addresses objections.",
          risk: "low",
          rollback: "Each post/email is independent. The non-converter email is particularly valuable — reply data helps you improve onboarding.",
        },
        message: `Twitter:
Glass AI update, 1 week in:

📊 [X]+ users signed up
⭐ [X] 5-star reviews on Product Hunt
🤯 Most-used feature: [FEATURE]

The one thing I didn't expect? How many people use it for [UNEXPECTED USE CASE].

If you looked but didn't try it yet — what's holding you back? Genuine question.

---

Email to non-converters:
Subject: What held you back?

Hey [NAME],

You signed up for the Glass AI waitlist but haven't tried it yet.

No judgment — I'm genuinely curious what stopped you:

[ ] Didn't have time yet
[ ] Privacy concerns
[ ] Not sure it works for my use case
[ ] Waiting for [specific feature]

Reply with a letter and I'll personally address your concern.

— [YOUR NAME]`,
        tips: [
          "Share real metrics (builds credibility and FOMO)",
          "Ask for objections publicly — shows confidence",
          "Use 'reply to vote' emails — highest response rates",
          "Run the non-converter email exactly on Day 10",
        ],
        status: "todo",
      },
    ],
  },
];

// === COMPONENT ===
export default function ViralLaunchPlanner() {
  const [stepStatuses, setStepStatuses] = useState<Record<string, StepStatus>>(() => {
    const initial: Record<string, StepStatus> = {};
    PHASES.forEach(p => p.steps.forEach(s => { initial[s.id] = s.status; }));
    return initial;
  });
  const [openSteps, setOpenSteps] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showTransparency, setShowTransparency] = useState<Record<string, boolean>>({});
  const [showDiscovery, setShowDiscovery] = useState<Record<string, boolean>>({});

  const toggleStep = (id: string) => setOpenSteps(prev => ({ ...prev, [id]: !prev[id] }));
  const toggleTransparency = (id: string) => setShowTransparency(prev => ({ ...prev, [id]: !prev[id] }));
  const toggleDiscovery = (id: string) => setShowDiscovery(prev => ({ ...prev, [id]: !prev[id] }));

  const cycleStatus = (id: string) => {
    setStepStatuses(prev => {
      const order: StepStatus[] = ["todo", "in_progress", "done", "skipped"];
      const next = order[(order.indexOf(prev[id]) + 1) % order.length];
      return { ...prev, [id]: next };
    });
  };

  const copyMessage = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const totalSteps = PHASES.reduce((a, p) => a + p.steps.length, 0);
  const doneSteps = Object.values(stepStatuses).filter(s => s === "done").length;

  const statusBadge = (status: StepStatus) => {
    switch (status) {
      case "done": return <Badge className="bg-emerald-600 text-white text-[10px]">Done</Badge>;
      case "in_progress": return <Badge className="bg-amber-500 text-white text-[10px]">In Progress</Badge>;
      case "skipped": return <Badge variant="outline" className="text-[10px] text-muted-foreground">Skipped</Badge>;
      default: return <Badge variant="secondary" className="text-[10px]">To Do</Badge>;
    }
  };

  const statusIcon = (status: StepStatus) => {
    switch (status) {
      case "done": return <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />;
      case "in_progress": return <div className="w-5 h-5 rounded-full border-2 border-amber-500 bg-amber-500/20 shrink-0" />;
      case "skipped": return <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30 bg-muted shrink-0" />;
      default: return <Circle className="w-5 h-5 text-muted-foreground/40 shrink-0" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* === PREREQUISITES CHECK === */}
      <Card className="p-5 border-primary/20">
        <div className="flex items-center gap-2 mb-4">
          <Plug className="w-5 h-5 text-primary" />
          <h3 className="font-semibold text-foreground">Prerequisites — Connected Accounts</h3>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          This task works best when your accounts are connected. The agent can post and send as you — but <strong>every message requires your approval</strong> before it goes live.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {CONNECTORS.map(c => (
            <div key={c.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border">
              <c.icon className="w-4 h-4 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">{c.name}</span>
                  {c.status === "connected" ? (
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                  ) : c.status === "optional" ? (
                    <Badge variant="outline" className="text-[9px]">Manual OK</Badge>
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-muted-foreground/50" />
                  )}
                </div>
                <span className="text-xs text-muted-foreground">{c.purpose}</span>
              </div>
              {c.status === "not_connected" && (
                <Button variant="outline" size="sm" className="text-xs shrink-0">
                  Connect
                </Button>
              )}
            </div>
          ))}
        </div>
        <div className="mt-3 p-3 rounded-lg bg-primary/5 border border-primary/10">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground">
              <strong className="text-foreground">No Surprises guarantee:</strong> Every post, email, and DM shows you a <strong>full preview</strong> before sending. 
              You can also run a <strong>dry run</strong> on any step to see exactly what would happen without taking action. 
              Nothing is ever sent without your explicit approval.
            </p>
          </div>
        </div>
      </Card>

      {/* === PROGRESS BAR === */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-foreground">Launch Progress</h3>
          <span className="text-sm text-muted-foreground">{doneSteps}/{totalSteps} steps complete</span>
        </div>
        <div className="h-3 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all duration-500"
            style={{ width: `${(doneSteps / totalSteps) * 100}%` }}
          />
        </div>
        <div className="flex gap-4 mt-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Circle className="w-3 h-3" /> To Do</span>
          <span className="flex items-center gap-1"><div className="w-3 h-3 rounded-full border border-amber-500 bg-amber-500/20" /> Active</span>
          <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-500" /> Done</span>
        </div>
      </Card>

      {/* === PHASES === */}
      {PHASES.map((phase) => (
        <section key={phase.label} className="space-y-3">
          <div className="flex items-center gap-2">
            <phase.icon className={`w-5 h-5 ${phase.color}`} />
            <h2 className={`text-lg font-bold ${phase.color}`}>{phase.label}</h2>
          </div>

          <div className="space-y-2">
            {phase.steps.map((step) => {
              const isOpen = openSteps[step.id] ?? false;
              const status = stepStatuses[step.id];
              const risk = RISK_CONFIG[step.transparency.risk];

              return (
                <Collapsible key={step.id} open={isOpen} onOpenChange={() => toggleStep(step.id)}>
                  <Card className={`transition-all ${status === "done" ? "opacity-70" : ""}`}>
                    <CollapsibleTrigger asChild>
                      <button className="w-full p-4 flex items-center gap-3 text-left hover:bg-muted/30 transition-colors rounded-lg">
                        {statusIcon(status)}
                        <step.channelIcon className="w-4 h-4 text-primary shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm text-foreground">{step.title}</span>
                            {statusBadge(status)}
                            <Badge variant="outline" className={`text-[9px] ${risk.color}`}>{risk.label}</Badge>
                            <span className="text-xs text-muted-foreground">{step.timing}</span>
                          </div>
                        </div>
                        {isOpen ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                      </button>
                    </CollapsibleTrigger>

                    <CollapsibleContent>
                      <div className="px-4 pb-4 space-y-4 border-t border-border pt-4">
                        {/* No Surprises transparency panel */}
                        <div className={`rounded-lg p-3 ${risk.bgColor} border border-border`}>
                          <button
                            className="w-full flex items-center gap-2 text-left"
                            onClick={(e) => { e.stopPropagation(); toggleTransparency(step.id); }}
                          >
                            <Eye className={`w-4 h-4 ${risk.color} shrink-0`} />
                            <span className="text-sm font-medium text-foreground flex-1">What exactly will happen?</span>
                            {showTransparency[step.id] ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />}
                          </button>
                          {showTransparency[step.id] && (
                            <div className="mt-3 space-y-3 text-sm">
                              <div>
                                <span className="font-medium text-foreground">📋 What happens:</span>
                                <p className="text-muted-foreground mt-0.5">{step.transparency.whatHappens}</p>
                              </div>
                              <div>
                                <span className="font-medium text-foreground">💡 Why it matters:</span>
                                <p className="text-muted-foreground mt-0.5">{step.transparency.whyItMatters}</p>
                              </div>
                              <div className="flex items-start gap-2">
                                <risk.icon className={`w-4 h-4 ${risk.color} shrink-0 mt-0.5`} />
                                <div>
                                  <span className={`font-medium ${risk.color}`}>{risk.label}</span>
                                  <p className="text-muted-foreground mt-0.5">{step.transparency.rollback}</p>
                                </div>
                              </div>
                              {step.transparency.dryRunPreview && (
                                <div className="border-t border-border pt-2">
                                  <div className="flex items-center gap-2 mb-1">
                                    <Play className="w-3.5 h-3.5 text-primary" />
                                    <span className="font-medium text-foreground">Dry Run Preview</span>
                                  </div>
                                  <p className="text-muted-foreground">{step.transparency.dryRunPreview}</p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Find Recipients discovery panel */}
                        {step.recipientDiscovery && (
                          <div className="rounded-lg p-3 bg-primary/5 border border-primary/10">
                            <button
                              className="w-full flex items-center gap-2 text-left"
                              onClick={(e) => { e.stopPropagation(); toggleDiscovery(step.id); }}
                            >
                              <Search className="w-4 h-4 text-primary shrink-0" />
                              <span className="text-sm font-medium text-foreground flex-1">Find Recipients for This Step</span>
                              <Badge variant="secondary" className="text-[9px]">{step.recipientDiscovery.estimatedTargets}</Badge>
                              {showDiscovery[step.id] ? <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />}
                            </button>
                            {showDiscovery[step.id] && (
                              <div className="mt-3 space-y-2 text-sm">
                                <p className="text-muted-foreground">{step.recipientDiscovery.description}</p>
                                <div className="flex items-start gap-2 p-2 rounded bg-muted/50">
                                  <Target className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                                  <span className="text-xs text-muted-foreground font-mono">{step.recipientDiscovery.searchQuery}</span>
                                </div>
                                <Button variant="outline" size="sm" className="gap-1.5 mt-1" onClick={(e) => { e.stopPropagation(); toast.info("Agent will search and present a scored list of targets for your approval."); }}>
                                  <Search className="w-3.5 h-3.5" />
                                  Run Discovery (Agent)
                                </Button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Meta */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                          <div>
                            <span className="text-muted-foreground font-medium">Channel:</span>{" "}
                            <span className="text-foreground">{step.channel}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground font-medium">Target:</span>{" "}
                            <span className="text-foreground">{step.target}</span>
                          </div>
                        </div>

                        <div className="text-sm">
                          <span className="text-muted-foreground font-medium">Why:</span>{" "}
                          <span className="text-foreground">{step.why}</span>
                        </div>

                        {/* Message template */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-foreground">Message Template</span>
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-1.5"
                              onClick={(e) => { e.stopPropagation(); copyMessage(step.id, step.message); }}
                            >
                              {copiedId === step.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                              Copy
                            </Button>
                          </div>
                          <Textarea
                            readOnly
                            value={step.message}
                            className="text-xs font-mono bg-muted/50 resize-none min-h-[120px]"
                            rows={8}
                          />
                        </div>

                        {/* Tips */}
                        <div className="space-y-1.5">
                          <span className="text-sm font-medium text-foreground">Pro Tips</span>
                          <ul className="space-y-1">
                            {step.tips.map((tip, i) => (
                              <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                                <Sparkles className="w-3 h-3 text-primary shrink-0 mt-0.5" />
                                {tip}
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Status toggle */}
                        <div className="flex items-center gap-2 pt-2 border-t border-border">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => { e.stopPropagation(); cycleStatus(step.id); }}
                          >
                            Mark: {stepStatuses[step.id]}
                          </Button>
                          <span className="text-xs text-muted-foreground">Click to cycle status</span>
                        </div>
                      </div>
                    </CollapsibleContent>
                  </Card>
                </Collapsible>
              );
            })}
          </div>
        </section>
      ))}

      <Card className="p-5 border-dashed border-2">
        <div className="text-center space-y-2">
          <CalendarDays className="w-8 h-8 text-muted-foreground mx-auto" />
          <h3 className="font-semibold text-foreground">Ready to Publish as Task Template?</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Once finalized, this entire launch playbook becomes a "Go Viral" agent task in the marketplace — so any creator can run their own launch with AI assistance. Every step keeps the No Surprises guarantee.
          </p>
        </div>
      </Card>
    </div>
  );
}
