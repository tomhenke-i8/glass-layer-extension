import { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  accent: "primary" | "success" | "accent" | "warning";
}

const accentMap = {
  primary: {
    bg: "bg-primary/10",
    text: "text-primary",
    glow: "glow-primary",
  },
  success: {
    bg: "bg-success/10",
    text: "text-success",
    glow: "",
  },
  accent: {
    bg: "bg-accent/10",
    text: "text-accent",
    glow: "glow-accent",
  },
  warning: {
    bg: "bg-warning/10",
    text: "text-warning",
    glow: "",
  },
};

export default function StatsCard({ title, value, icon: Icon, accent }: StatsCardProps) {
  const styles = accentMap[accent];

  return (
    <div className="rounded-xl border border-border/50 bg-card p-5 transition-all hover:border-border">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{title}</p>
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${styles.bg}`}>
          <Icon className={`h-4 w-4 ${styles.text}`} />
        </div>
      </div>
      <p className={`mt-3 text-3xl font-bold ${styles.text}`}>{value}</p>
    </div>
  );
}
