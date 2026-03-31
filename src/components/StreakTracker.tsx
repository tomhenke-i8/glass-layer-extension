import { Flame, Trophy, Calendar } from "lucide-react";
import { useEngagementStreak } from "@/hooks/useEngagementStreak";
import { motion } from "framer-motion";

export default function StreakTracker() {
  const { currentStreak, longestStreak, totalActiveDays, isLoading } = useEngagementStreak();

  if (isLoading) return null;

  const streakEmoji = currentStreak >= 30 ? "🔥🔥🔥" : currentStreak >= 7 ? "🔥🔥" : currentStreak >= 1 ? "🔥" : "💤";
  const streakMessage = currentStreak === 0
    ? "Start your streak today!"
    : currentStreak === 1
    ? "Day 1 — let's build momentum!"
    : currentStreak < 7
    ? `${currentStreak} days strong — keep going!`
    : currentStreak < 30
    ? `${currentStreak}-day streak! You're on fire!`
    : `${currentStreak}-day streak! Legendary!`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-border bg-card p-4 space-y-3"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Flame className="h-4 w-4 text-primary" />
          Activity Streak
        </h3>
        <span className="text-lg">{streakEmoji}</span>
      </div>

      <p className="text-sm text-muted-foreground">{streakMessage}</p>

      <div className="grid grid-cols-3 gap-2">
        <div className="text-center p-2 rounded-lg bg-muted/50">
          <div className="text-lg font-bold text-foreground">{currentStreak}</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Current</div>
        </div>
        <div className="text-center p-2 rounded-lg bg-muted/50">
          <div className="text-lg font-bold text-foreground flex items-center justify-center gap-1">
            <Trophy className="h-3 w-3 text-primary" />
            {longestStreak}
          </div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Best</div>
        </div>
        <div className="text-center p-2 rounded-lg bg-muted/50">
          <div className="text-lg font-bold text-foreground flex items-center justify-center gap-1">
            <Calendar className="h-3 w-3 text-primary" />
            {totalActiveDays}
          </div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Total</div>
        </div>
      </div>
    </motion.div>
  );
}
