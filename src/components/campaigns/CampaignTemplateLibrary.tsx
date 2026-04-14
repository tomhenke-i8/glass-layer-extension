import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Rocket, Users, Star, Mail, Copy, ArrowRight, Sparkles, Briefcase, Building2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Json } from "@/integrations/supabase/types";

interface EmailStep {
  subject: string;
  body: string;
  delay_days: number;
  step_type: string;
}

interface CampaignTemplate {
  id: string;
  name: string;
  description: string;
  category: "influencer" | "early_adopter" | "re_engagement" | "insurance";
  icon: React.ReactNode;
  steps: EmailStep[];
  tags: string[];
}

const TEMPLATES: CampaignTemplate[] = [
  {
    id: "influencer-audit-cold",
    name: "Influencer Audit — Cold Outreach",
    description: "Send a free revenue-leak audit report to creators, positioning Glass AI as the solution to their monetization gaps.",
    category: "influencer",
    icon: <Star className="w-5 h-5" />,
    tags: ["YouTube", "creators", "cold outreach"],
    steps: [
      {
        subject: "I found {{estimated_revenue}}/mo you're leaving on the table",
        body: `Hi {{first_name}},

I'm a fan of your channel — especially your recent video on {{recent_video_topic}}.

I ran a quick audit on your channel and found some monetization gaps that could be worth {{estimated_revenue}}/mo. I put together a free report for you:

👉 {{audit_report_url}}

It covers:
• Revenue leaks in your current strategy
• Thumbnail performance analysis
• Content gaps your competitors are filling
• Quick wins you can implement this week

No strings attached — I built this using Glass AI, our new tool that automates creator analytics. Would love to hear what you think.

Best,
{{sender_name}}`,
        delay_days: 0,
        step_type: "initial",
      },
      {
        subject: "Re: Your channel audit — one thing stood out",
        body: `Hey {{first_name}},

Just circling back on the audit I sent. One thing that really stood out:

{{top_finding_summary}}

Most creators in your space miss this — it's an easy {{quick_win_value}}/mo fix.

Here's the report again if you missed it: {{audit_report_url}}

Happy to jump on a 15-min call to walk through it if that's easier.

{{sender_name}}`,
        delay_days: 3,
        step_type: "follow_up",
      },
      {
        subject: "Last one — your audit expires Friday",
        body: `Hi {{first_name}},

I'll keep this short — the free audit I ran on your channel will expire this Friday (we refresh the data weekly).

If you want to keep access to it, just let me know and I'll lock it in for you: {{audit_report_url}}

Either way, keep making great content 🙌

{{sender_name}}`,
        delay_days: 5,
        step_type: "breakup",
      },
    ],
  },
  {
    id: "influencer-partnership",
    name: "Influencer Partnership Pitch",
    description: "Follow up on the audit with a partnership offer — free pro access in exchange for a review video.",
    category: "influencer",
    icon: <Users className="w-5 h-5" />,
    tags: ["partnership", "review", "sponsored"],
    steps: [
      {
        subject: "Quick idea for your next video (+ free tool access)",
        body: `Hi {{first_name}},

Thanks for checking out the audit report! Based on your content style, I think your audience would love a video on "How I automated {{use_case}} with AI."

Here's what I'm thinking:
• I'll give you **lifetime Pro access** to Glass AI (worth $708/yr)
• You make an honest review video — no script, no talking points
• We promote it across our channels (50K+ reach)

Glass AI is launching next month and we're partnering with 10 creators for early access reviews. Your style is a perfect fit.

Interested? I can set up your account today.

{{sender_name}}`,
        delay_days: 0,
        step_type: "initial",
      },
      {
        subject: "Re: Partnership — quick demo link",
        body: `Hey {{first_name}},

In case a video demo is easier than reading, here's a 2-min walkthrough of what Glass AI does:

🎬 {{demo_video_url}}

The TLDR: it's an AI agent that actually does things for you (cancel subscriptions, run email outreach, manage tasks) — and you approve every action. No coding required.

Let me know if you're in and I'll set up your Pro account.

{{sender_name}}`,
        delay_days: 4,
        step_type: "follow_up",
      },
    ],
  },
  {
    id: "early-adopter-launch",
    name: "Early Adopter — Launch Announcement",
    description: "Announce the Glass AI launch to early adopters with exclusive pricing and priority access.",
    category: "early_adopter",
    icon: <Rocket className="w-5 h-5" />,
    tags: ["launch", "early access", "discount"],
    steps: [
      {
        subject: "Glass AI is live — you're getting early access",
        body: `Hi {{first_name}},

Glass AI just launched and you're on the early access list. Here's what that means for you:

🎁 **25% off for 3 months** (code: EARLYBIRD25)
🚀 **Priority support** — direct Slack channel with our team
⚡ **Unlimited tasks** for 6 months on the Starter plan

What is Glass AI? It's an AI agent that actually does things for you:
• Cancel forgotten subscriptions (saves avg $58/mo)
• Run email outreach campaigns on autopilot
• Manage your calendar, book travel, pay bills
• You approve every action — safe by default

Get started in 60 seconds: {{signup_url}}

No GitHub. No Docker. No API keys. Just tell it what you need done.

{{sender_name}}
P.S. — This pricing goes away after {{deadline_date}}. Lock it in while you can.`,
        delay_days: 0,
        step_type: "initial",
      },
      {
        subject: "3 things people are doing with Glass AI this week",
        body: `Hey {{first_name}},

Quick update — here's what early adopters are doing with Glass AI this week:

1. **Sarah K.** canceled 4 forgotten subscriptions → saving $58.97/mo
2. **Marcus R.** set up an outreach campaign → 12 meetings booked in 3 days
3. **Priya D.** automated her weekly report → 3 hours saved per week

These are all one-click task templates. No setup, no coding.

Your early access is still active: {{signup_url}}

{{sender_name}}`,
        delay_days: 3,
        step_type: "follow_up",
      },
      {
        subject: "Your early access expires in 48 hours",
        body: `Hi {{first_name}},

Just a heads up — your early access pricing (25% off for 3 months) expires in 48 hours.

After that, it goes back to full price. No pressure, but if you've been thinking about it:

👉 {{signup_url}}

Here's what you get:
• All 100+ agent task templates
• Per-action consent (you control everything)
• Chrome extension + desktop app
• Priority support

See you inside,
{{sender_name}}`,
        delay_days: 5,
        step_type: "breakup",
      },
    ],
  },
  {
    id: "early-adopter-onboarding",
    name: "Early Adopter — Onboarding Drip",
    description: "Guide new signups through their first week with daily tips and quick wins.",
    category: "early_adopter",
    icon: <Sparkles className="w-5 h-5" />,
    tags: ["onboarding", "retention", "education"],
    steps: [
      {
        subject: "Welcome to Glass AI — here's your first quick win",
        body: `Hi {{first_name}},

Welcome to Glass AI! 🎉 Let's get you a quick win in the next 60 seconds.

**Your first task:** Tell Glass AI "Cancel my unused subscriptions"

Here's what happens:
1. Glass AI scans your email for subscription receipts
2. It finds services you're paying for but not using
3. It shows you a plan to cancel each one
4. You approve each cancellation individually

Most people save $30–80/mo on their first day.

Try it now → {{dashboard_url}}

{{sender_name}}`,
        delay_days: 0,
        step_type: "initial",
      },
      {
        subject: "Day 2: The feature nobody expects",
        body: `Hey {{first_name}},

Here's something most people don't discover until week 2: Glass AI can **run email outreach for you**.

Tell it: "Find 50 potential customers for my {{business_type}} and draft personalized emails"

It will:
• Research potential leads using web search
• Draft personalized emails for each one
• Show you every email before it sends
• Track opens, replies, and follow-ups

This alone is worth the subscription for most freelancers and founders.

{{sender_name}}`,
        delay_days: 1,
        step_type: "follow_up",
      },
      {
        subject: "Day 5: You've barely scratched the surface",
        body: `Hi {{first_name}},

By now you've probably tried a few tasks. Here are 3 power moves most people miss:

🎯 **Stacking tasks:** "Cancel subscriptions AND email me a summary AND set a reminder to review in 30 days"

📊 **Daily briefings:** "Every morning, summarize my emails, calendar, and news about {{industry}}"

🤖 **Custom agents:** Build your own reusable task templates in the Agent Dashboard

Your dashboard → {{dashboard_url}}

What's the one thing you wish Glass AI could do? Reply to this email — I read every one.

{{sender_name}}`,
        delay_days: 5,
        step_type: "follow_up",
      },
    ],
  },
  {
    id: "thought-leadership-diamandis",
    name: "Thought Leadership — AI Jobs Response",
    description: "Strategic response to Peter Diamandis's AI job displacement post, positioning Glass AI as the bridge from pre-AI to full-AI economy.",
    category: "early_adopter",
    icon: <Sparkles className="w-5 h-5" />,
    tags: ["thought leadership", "Twitter/X", "viral", "Peter Diamandis", "launch"],
    steps: [
      {
        subject: "X/Twitter Thread — Response to @PeterDiamandis",
        body: `🧵 @PeterDiamandis just dropped a truth bomb: 108K jobs cut in January. Sam Altman says AI could replace him as CEO.

But here's what nobody's talking about — and why I'm cautiously optimistic:

1/ The old playbook is dead. "Get a degree → get a job → climb the ladder" doesn't work when the ladder itself is being automated.

But a NEW playbook is emerging. And it's actually better for most people. Here's why 👇

2/ We just launched Glass AI — a WORLD FIRST: an AI agent platform where non-technical people can build, package, and sell AI-powered tools using nothing but their domain expertise.

No coding. No API keys. No Docker. Just your knowledge + AI = a business.

🔗 https://innov8.healthcare

3/ Here's the thing @PeterDiamandis — the people losing jobs aren't losing VALUE. A 20-year logistics manager understands supply chain pain points that no AI researcher ever will.

Glass AI turns that expertise into sellable AI products. TODAY.

4/ Our Career Intelligence tool helps people see BOTH paths:

✅ Path A: Find AI companies that desperately need your domain expertise (they DO — JPMorgan, Mayo Clinic, John Deere are all hiring domain experts for AI teams)

✅ Path B: Skip the job search entirely. Build your own AI business as a solopreneur.

5/ Path B is what excites me most. With our Turnkey Business tier, you can:

• Build an AI-powered report or tool
• Set your price
• Start selling immediately
• Get paid via Stripe
• No technical skills needed

You go from "looking for a job" to "running an AI business" in one afternoon.

6/ This isn't theory. This is the OpenClaw vision — an open ecosystem where anyone can create, share, and monetize AI tools.

Peter talks about the transition from pre-AI to full-AI economy. We're building the bridge.

7/ To everyone reading @PeterDiamandis's post feeling anxious:

Your expertise is not obsolete. It's more valuable than ever. The question isn't "will AI replace me?" — it's "will I use AI to 10x my impact?"

We built Glass AI to make that second option easy.

Try it free → https://innov8.healthcare

#AI #FutureOfWork #Entrepreneurship #GlassAI`,
        delay_days: 0,
        step_type: "initial",
      },
      {
        subject: "LinkedIn Post — Career Bridge Narrative",
        body: `Sam Altman says AI could replace him as CEO.

108,000 jobs were cut in January alone.

Peter Diamandis is right — economic shifts are happening FAST.

But I see something most people are missing:

The people losing jobs aren't losing VALUE. They're losing ROLES.

A 20-year supply chain manager understands logistics pain points that no AI researcher ever will. A veteran teacher understands learning gaps that no algorithm can diagnose. A healthcare administrator knows the workflows that actually need fixing.

That domain expertise? It's GOLD in the AI economy.

Today, we're announcing Glass AI — a platform that turns domain expertise into AI-powered businesses. No coding required.

Here's what that means practically:

→ Our Career Intelligence tool shows you two paths:
  1. Companies desperately hiring domain experts for AI teams
  2. Building your own AI business as a solopreneur

→ Our Turnkey Business tier lets you create, price, and sell AI tools using your expertise — and start earning today.

→ Our OpenClaw ecosystem means your tools can reach thousands of people with the same problems you've spent years solving.

The bridge from the pre-AI economy to the full-AI economy isn't a corporate training program. It's empowerment tools that let people use what they already know.

We're building that bridge.

🔗 https://innov8.healthcare

#FutureOfWork #AI #CareerTransition #Entrepreneurship`,
        delay_days: 0,
        step_type: "initial",
      },
      {
        subject: "Follow-up Tweet — Results & Social Proof",
        body: `Update on our Glass AI launch response to @PeterDiamandis:

The reaction has been incredible. Here's what we're seeing:

📊 Career Intelligence sessions started: {{session_count}}
🏗️ Turnkey businesses created: {{business_count}}  
💰 First solopreneur sales: {{sales_count}}

The most common message we're getting:

"I didn't realize I could turn my {{domain}} experience into an AI product."

Yes. You can. And you can start today.

The future of work isn't about competing WITH AI. It's about building ON AI.

https://innov8.healthcare`,
        delay_days: 3,
        step_type: "follow_up",
      },
    ],
  },
];

const CATEGORY_LABELS = {
  influencer: { label: "Influencer Outreach", color: "bg-primary/10 text-primary" },
  early_adopter: { label: "Early Adopter / Thought Leadership", color: "bg-primary/10 text-primary" },
  re_engagement: { label: "Re-engagement", color: "bg-warning/10 text-warning" },
};

interface CampaignTemplateLibraryProps {
  onTemplateApplied?: () => void;
}

export default function CampaignTemplateLibrary({ onTemplateApplied }: CampaignTemplateLibraryProps) {
  const { user } = useAuth();
  const [selectedTemplate, setSelectedTemplate] = useState<CampaignTemplate | null>(null);
  const [deploying, setDeploying] = useState(false);

  const deployTemplate = async (template: CampaignTemplate) => {
    if (!user) return;
    setDeploying(true);
    try {
      const { error } = await supabase.from("email_campaigns").insert({
        user_id: user.id,
        name: template.name,
        status: "draft",
        campaign_type: template.category === "influencer" ? "outreach" : "nurture",
        autonomy_mode: "guardian",
        lead_source: "manual",
        steps: template.steps as unknown as Json,
        settings: { template_id: template.id, tags: template.tags } as unknown as Json,
      });
      if (error) throw error;
      toast.success(`Campaign "${template.name}" created as draft`);
      setSelectedTemplate(null);
      onTemplateApplied?.();
    } catch (err) {
      toast.error("Failed to create campaign");
      console.error(err);
    } finally {
      setDeploying(false);
    }
  };

  return (
    <>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Campaign Templates</h3>
            <p className="text-sm text-muted-foreground">Pre-built email sequences ready to deploy</p>
          </div>
          <Button
            variant="default"
            size="sm"
            className="gap-1.5"
            disabled={deploying}
            onClick={async () => {
              if (!user) return;
              setDeploying(true);
              try {
                // Check existing campaigns to avoid duplicates
                const { data: existing } = await supabase
                  .from("email_campaigns")
                  .select("settings")
                  .eq("user_id", user.id);

                const existingTemplateIds = new Set(
                  (existing || [])
                    .map((c: any) => {
                      const settings = typeof c.settings === 'string' ? JSON.parse(c.settings) : c.settings;
                      return settings?.template_id;
                    })
                    .filter(Boolean)
                );

                const newTemplates = TEMPLATES.filter(t => !existingTemplateIds.has(t.id));

                if (newTemplates.length === 0) {
                  toast.info("All campaign templates are already deployed");
                } else {
                  for (const template of newTemplates) {
                    await supabase.from("email_campaigns").insert({
                      user_id: user.id,
                      name: template.name,
                      status: "draft",
                      campaign_type: template.category === "influencer" ? "outreach" : "nurture",
                      autonomy_mode: "guardian",
                      lead_source: "manual",
                      steps: template.steps as unknown as Json,
                      settings: { template_id: template.id, tags: template.tags } as unknown as Json,
                    });
                  }
                  toast.success(`${newTemplates.length} new campaign${newTemplates.length > 1 ? 's' : ''} deployed as drafts (${existingTemplateIds.size} already existed)`);
                }
                onTemplateApplied?.();
              } catch {
                toast.error("Failed to deploy campaigns");
              } finally {
                setDeploying(false);
              }
            }}
          >
            <Rocket className="h-3.5 w-3.5" />
            Deploy All ({TEMPLATES.length})
          </Button>
        </div>

        <Tabs defaultValue="influencer">
          <TabsList>
            <TabsTrigger value="influencer">Influencer</TabsTrigger>
            <TabsTrigger value="early_adopter">Early Adopter</TabsTrigger>
          </TabsList>

          {(["influencer", "early_adopter"] as const).map((cat) => (
            <TabsContent key={cat} value={cat} className="space-y-3">
              {TEMPLATES.filter((t) => t.category === cat).map((template) => (
                <Card
                  key={template.id}
                  className="cursor-pointer hover:border-primary/30 transition-colors"
                  onClick={() => setSelectedTemplate(template)}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-primary/10 text-primary">
                          {template.icon}
                        </div>
                        <div>
                          <CardTitle className="text-base">{template.name}</CardTitle>
                          <CardDescription className="text-xs mt-0.5">{template.description}</CardDescription>
                        </div>
                      </div>
                      <Badge variant="secondary" className="text-xs shrink-0">
                        {template.steps.length} steps
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="flex flex-wrap gap-1.5">
                      {template.tags.map((tag) => (
                        <span key={tag} className="px-2 py-0.5 rounded-full text-[10px] bg-secondary text-muted-foreground">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          ))}
        </Tabs>
      </div>

      {/* Template preview dialog */}
      <Dialog open={!!selectedTemplate} onOpenChange={() => setSelectedTemplate(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh]">
          {selectedTemplate && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {selectedTemplate.icon}
                  {selectedTemplate.name}
                </DialogTitle>
                <DialogDescription>{selectedTemplate.description}</DialogDescription>
              </DialogHeader>

              <ScrollArea className="max-h-[50vh]">
                <div className="space-y-4 pr-4">
                  {selectedTemplate.steps.map((step, i) => (
                    <div key={i} className="border border-border rounded-xl p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
                            {i + 1}
                          </div>
                          <Badge variant="outline" className="text-[10px] capitalize">
                            {step.step_type.replace("_", " ")}
                          </Badge>
                        </div>
                        {step.delay_days > 0 && (
                          <span className="text-xs text-muted-foreground">+{step.delay_days} days</span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-foreground mb-2">
                        <Mail className="w-3.5 h-3.5 inline mr-1.5 text-muted-foreground" />
                        {step.subject}
                      </p>
                      <pre className="text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed font-sans bg-secondary/30 rounded-lg p-3 max-h-40 overflow-y-auto">
                        {step.body}
                      </pre>
                    </div>
                  ))}
                </div>
              </ScrollArea>

              <DialogFooter className="gap-2">
                <Button variant="outline" onClick={() => setSelectedTemplate(null)}>
                  Cancel
                </Button>
                <Button onClick={() => deployTemplate(selectedTemplate)} disabled={deploying}>
                  {deploying ? "Creating…" : (
                    <>
                      <Copy className="w-4 h-4 mr-1.5" />
                      Deploy as Draft Campaign
                    </>
                  )}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
