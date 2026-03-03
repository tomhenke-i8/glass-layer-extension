import { Trophy, Star, Flame, Zap, Target, Clock, Shield, Users } from "lucide-react";

const badges = [
  { icon: Trophy, name: "Task Master", desc: "Complete 10 sessions", earned: true, progress: 100 },
  { icon: Zap, name: "Speed Runner", desc: "Finish under 1 min", earned: true, progress: 100 },
  { icon: Flame, name: "5-Day Streak", desc: "Use Glass Companion 5 days in a row", earned: true, progress: 100 },
  { icon: Target, name: "Precision", desc: "100% success rate in a day", earned: true, progress: 100 },
  { icon: Star, name: "Explorer", desc: "Guide on 10 different sites", earned: false, progress: 70 },
  { icon: Clock, name: "Marathon", desc: "50 total sessions", earned: false, progress: 48 },
  { icon: Shield, name: "Privacy Pro", desc: "Enable all privacy settings", earned: false, progress: 30 },
  { icon: Users, name: "Team Player", desc: "Share 5 guides", earned: false, progress: 20 },
];

export default function AchievementsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          <span className="text-primary">Achievements</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          4 of 8 badges earned — keep going!
        </p>
      </div>

      {/* Streak banner */}
      <div className="rounded-xl border border-primary/30 bg-card p-5 flex items-center gap-4">
        <div className="text-4xl">🔥</div>
        <div>
          <h3 className="text-sm font-bold text-foreground">5-Day Streak!</h3>
          <p className="text-xs text-muted-foreground">You're on fire. Come back tomorrow to keep it going.</p>
        </div>
        <div className="ml-auto flex gap-1">
          {[1, 2, 3, 4, 5, 6, 7].map((d) => (
            <div
              key={d}
              className={`w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold ${
                d <= 5
                  ? "bg-primary/20 text-primary"
                  : "bg-secondary/40 text-muted-foreground"
              }`}
            >
              {d <= 5 ? "✓" : d}
            </div>
          ))}
        </div>
      </div>

      {/* Badge grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {badges.map((badge) => (
          <div
            key={badge.name}
            className={`rounded-xl border bg-card p-5 text-center transition-all duration-300 ${
              badge.earned ? "border-primary/30" : "border-border opacity-70 hover:opacity-100"
            }`}
          >
            <div
              className={`w-12 h-12 rounded-xl mx-auto flex items-center justify-center mb-3 ${
                badge.earned ? "bg-primary/20" : "bg-secondary/40"
              }`}
            >
              <badge.icon
                className={`w-6 h-6 ${badge.earned ? "text-primary" : "text-muted-foreground"}`}
              />
            </div>
            <h3 className={`text-sm font-semibold ${badge.earned ? "text-foreground" : "text-muted-foreground"}`}>
              {badge.name}
            </h3>
            <p className="text-[10px] text-muted-foreground mt-1">{badge.desc}</p>
            {!badge.earned && (
              <div className="mt-3">
                <div className="h-1 bg-secondary rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary/50"
                    style={{ width: `${badge.progress}%` }}
                  />
                </div>
                <p className="text-[10px] text-muted-foreground mt-1">{badge.progress}%</p>
              </div>
            )}
            {badge.earned && (
              <p className="text-[10px] text-primary mt-2 font-medium">✓ Earned</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
