import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Link } from "react-router-dom";
import {
  Mail, Calendar, Share2, FileBarChart, Building2, Briefcase,
  Globe, ExternalLink, Rocket, Clock, CheckCircle2, Construction, Heart
} from "lucide-react";

type WedgeStatus = "live" | "building" | "planned";

interface WedgeProduct {
  id: string;
  title: string;
  slug: string;
  route: string;
  icon: React.ElementType;
  status: WedgeStatus;
  competitor: string;
  savingsRange: string;
  progress: number;
  notes: string;
  keyDiff: string;
}

const WEDGE_PRODUCTS: WedgeProduct[] = [
  {
    id: "outreach",
    title: "Email Outreach",
    slug: "/try/outreach",
    route: "/try/outreach",
    icon: Mail,
    status: "live",
    competitor: "Instantly / Smartlead",
    savingsRange: "$176–$300/mo",
    progress: 100,
    notes: "Comparison table live. Mailcow infra, agent follow-ups, warmup mesh.",
    keyDiff: "No per-inbox pricing + AI agent replies",
  },
  {
    id: "scheduling",
    title: "Scheduling",
    slug: "/try/scheduling",
    route: "/try/scheduling",
    icon: Calendar,
    status: "planned",
    competitor: "Calendly / Cal.com",
    savingsRange: "$12–$20/mo",
    progress: 0,
    notes: "Google Calendar sync built. Need standalone landing page.",
    keyDiff: "Auto-creates CRM deals from bookings",
  },
  {
    id: "social",
    title: "Social Scheduling",
    slug: "/try/social",
    route: "/try/social",
    icon: Share2,
    status: "planned",
    competitor: "Buffer / Hootsuite",
    savingsRange: "$15–$99/mo",
    progress: 0,
    notes: "Social queue component exists. Need comparison page.",
    keyDiff: "Context-aware AI drafting from your data",
  },
  {
    id: "reports",
    title: "Creator Reports",
    slug: "/try/reports",
    route: "/try/reports",
    icon: FileBarChart,
    status: "planned",
    competitor: "HypeAuditor / Modash",
    savingsRange: "$199–$399/mo",
    progress: 0,
    notes: "Report engine live. Need storefront-focused landing.",
    keyDiff: "Sell reports via built-in storefront",
  },
  {
    id: "agency",
    title: "Agency Flow (E2E)",
    slug: "/try/agency",
    route: "/try/agency",
    icon: Building2,
    status: "building",
    competitor: "GoHighLevel",
    savingsRange: "$97–$497/mo",
    progress: 30,
    notes: "End-to-end: audit → website → outreach → CRM. Template gallery gap.",
    keyDiff: "Entire agency stack without the learning curve",
  },
  {
    id: "crm",
    title: "Lightweight CRM",
    slug: "/try/crm",
    route: "/try/crm",
    icon: Briefcase,
    status: "planned",
    competitor: "HubSpot Free / Pipedrive",
    savingsRange: "$15–$50/mo",
    progress: 0,
    notes: "Kanban pipeline live. Not leading with CRM — it's the pull-through.",
    keyDiff: "CRM populates itself from your agent activity",
  },
  {
    id: "wellness",
    title: "Journey Companion",
    slug: "/journey-companion",
    route: "/journey-companion",
    icon: Heart,
    status: "live",
    competitor: "Medisafe / CareZone",
    savingsRange: "Free → community entry",
    progress: 100,
    notes: "Med tracking, journal, body map, dose countdown. Cancer survivor community wedge.",
    keyDiff: "Simple wellness tracker as ecosystem entry point",
  },
  {
    id: "website",
    title: "Website Builder",
    slug: "/try/websites",
    route: "/try/websites",
    icon: Globe,
    status: "planned",
    competitor: "Wix / Squarespace",
    savingsRange: "$16–$33/mo",
    progress: 0,
    notes: "SiteElev8 handles this. Template gallery needed. Cross-project.",
    keyDiff: "AI audit → fix flow, managed by your agent",
  },
];

const STATUS_CONFIG: Record<WedgeStatus, { label: string; variant: "default" | "secondary" | "outline"; icon: React.ElementType }> = {
  live: { label: "Live", variant: "default", icon: CheckCircle2 },
  building: { label: "Building", variant: "secondary", icon: Construction },
  planned: { label: "Planned", variant: "outline", icon: Clock },
};

export default function WedgeRoadmapPanel() {
  const liveCount = WEDGE_PRODUCTS.filter(w => w.status === "live").length;
  const totalCount = WEDGE_PRODUCTS.length;
  const overallProgress = Math.round(WEDGE_PRODUCTS.reduce((sum, w) => sum + w.progress, 0) / totalCount);

  return (
    <div className="space-y-6">
      {/* Summary strip */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Rocket className="h-5 w-5 text-primary" />
          <span className="text-sm font-medium text-foreground">
            {liveCount} / {totalCount} wedge products live
          </span>
        </div>
        <Progress value={overallProgress} className="flex-1 max-w-xs h-2" />
        <span className="text-xs text-muted-foreground">{overallProgress}% overall</span>
      </div>

      {/* Product cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {WEDGE_PRODUCTS.map((wp) => {
          const statusCfg = STATUS_CONFIG[wp.status];
          const StatusIcon = statusCfg.icon;
          const WpIcon = wp.icon;

          return (
            <Card key={wp.id} className="relative overflow-hidden">
              {wp.status === "live" && (
                <div className="absolute top-0 left-0 w-full h-0.5 bg-primary" />
              )}
              <CardContent className="pt-5 pb-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <WpIcon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{wp.title}</h3>
                      <p className="text-xs text-muted-foreground">vs {wp.competitor}</p>
                    </div>
                  </div>
                  <Badge variant={statusCfg.variant} className="gap-1">
                    <StatusIcon className="h-3 w-3" />
                    {statusCfg.label}
                  </Badge>
                </div>

                <div className="flex items-center gap-4 text-xs">
                  <span className="text-muted-foreground">Saves users</span>
                  <span className="font-medium text-green-500">{wp.savingsRange}</span>
                </div>

                <Progress value={wp.progress} className="h-1.5" />

                <p className="text-xs text-muted-foreground leading-relaxed">{wp.notes}</p>

                <div className="bg-muted/50 rounded px-3 py-2">
                  <p className="text-xs">
                    <span className="font-medium text-foreground">Key diff: </span>
                    <span className="text-muted-foreground">{wp.keyDiff}</span>
                  </p>
                </div>

                {wp.status === "live" ? (
                  <Button variant="outline" size="sm" asChild className="gap-1.5">
                    <Link to={wp.route}>
                      <ExternalLink className="h-3.5 w-3.5" />
                      View page
                    </Link>
                  </Button>
                ) : wp.status === "building" ? (
                  <Button variant="outline" size="sm" asChild className="gap-1.5">
                    <Link to={wp.route}>
                      <Construction className="h-3.5 w-3.5" />
                      Preview draft
                    </Link>
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
