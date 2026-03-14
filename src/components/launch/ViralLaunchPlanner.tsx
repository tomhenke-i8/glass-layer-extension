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
  Zap, Send, Target, Sparkles, CalendarDays, Award
} from "lucide-react";

type StepStatus = "todo" | "in_progress" | "done" | "skipped";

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
}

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

export default function ViralLaunchPlanner() {
  const [stepStatuses, setStepStatuses] = useState<Record<string, StepStatus>>(() => {
    const initial: Record<string, StepStatus> = {};
    PHASES.forEach(p => p.steps.forEach(s => { initial[s.id] = s.status; }));
    return initial;
  });
  const [openSteps, setOpenSteps] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleStep = (id: string) => setOpenSteps(prev => ({ ...prev, [id]: !prev[id] }));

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
    toast.success("Message copied to clipboard");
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
      case "skipped": return <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30 bg-muted shrink-0 line-through" />;
      default: return <Circle className="w-5 h-5 text-muted-foreground/40 shrink-0" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Progress bar */}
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

      {/* Phases */}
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
                            <span className="text-xs text-muted-foreground">{step.timing}</span>
                          </div>
                        </div>
                        {isOpen ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                      </button>
                    </CollapsibleTrigger>

                    <CollapsibleContent>
                      <div className="px-4 pb-4 space-y-4 border-t border-border pt-4">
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
            Once finalized, this entire launch playbook can be published as a "Go Viral" agent task in the marketplace — so any creator can run their own launch with AI assistance.
          </p>
        </div>
      </Card>
    </div>
  );
}
