import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  BarChart3, Users, Heart, MessageCircle, Repeat2, Eye, TrendingUp,
  Loader2, RefreshCw, ExternalLink, UserPlus, ArrowUp, ArrowDown,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from "recharts";

interface TweetMetrics {
  id: string;
  text: string;
  created_at: string;
  public_metrics: {
    retweet_count: number;
    reply_count: number;
    like_count: number;
    quote_count: number;
    impression_count: number;
    bookmark_count: number;
  };
}

interface ProfileMetrics {
  followers_count: number;
  following_count: number;
  tweet_count: number;
  listed_count: number;
  like_count: number;
}

export default function XDashboard() {
  const { user } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ["x_profile", user?.id, refreshKey],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("x-analytics", {
        body: { action: "get_profile" },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      return data.data as any;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  const { data: tweetsData, isLoading: tweetsLoading } = useQuery({
    queryKey: ["x_recent_tweets", user?.id, refreshKey],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("x-analytics", {
        body: { action: "get_recent_tweets", max_results: 50 },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      return (data.data || []) as TweetMetrics[];
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });

  const tweets = tweetsData || [];
  const isLoading = profileLoading || tweetsLoading;

  // Compute aggregated stats
  const totalImpressions = tweets.reduce((s, t) => s + (t.public_metrics?.impression_count || 0), 0);
  const totalLikes = tweets.reduce((s, t) => s + (t.public_metrics?.like_count || 0), 0);
  const totalReplies = tweets.reduce((s, t) => s + (t.public_metrics?.reply_count || 0), 0);
  const totalRetweets = tweets.reduce((s, t) => s + (t.public_metrics?.retweet_count || 0), 0);
  const totalBookmarks = tweets.reduce((s, t) => s + (t.public_metrics?.bookmark_count || 0), 0);
  const avgEngagement = tweets.length > 0
    ? ((totalLikes + totalReplies + totalRetweets) / tweets.length).toFixed(1)
    : "0";

  // Chart data: engagement per tweet (most recent first → reverse for chart)
  const chartData = [...tweets].reverse().map(t => ({
    date: new Date(t.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    likes: t.public_metrics?.like_count || 0,
    replies: t.public_metrics?.reply_count || 0,
    retweets: t.public_metrics?.retweet_count || 0,
    impressions: t.public_metrics?.impression_count || 0,
    text: t.text?.substring(0, 60) + (t.text?.length > 60 ? "..." : ""),
  }));

  // Best time analysis
  const hourBuckets: Record<number, { count: number; engagement: number }> = {};
  tweets.forEach(t => {
    const hour = new Date(t.created_at).getHours();
    if (!hourBuckets[hour]) hourBuckets[hour] = { count: 0, engagement: 0 };
    hourBuckets[hour].count++;
    hourBuckets[hour].engagement += (t.public_metrics?.like_count || 0) + (t.public_metrics?.reply_count || 0) + (t.public_metrics?.retweet_count || 0);
  });
  const bestTimeData = Object.entries(hourBuckets)
    .map(([hour, data]) => ({
      hour: `${parseInt(hour) % 12 || 12}${parseInt(hour) < 12 ? "am" : "pm"}`,
      hourNum: parseInt(hour),
      avgEngagement: data.count > 0 ? Math.round(data.engagement / data.count) : 0,
      tweets: data.count,
    }))
    .sort((a, b) => a.hourNum - b.hourNum);

  // Top tweets
  const topTweets = [...tweets]
    .sort((a, b) => {
      const engA = (a.public_metrics?.like_count || 0) + (a.public_metrics?.reply_count || 0) + (a.public_metrics?.retweet_count || 0);
      const engB = (b.public_metrics?.like_count || 0) + (b.public_metrics?.reply_count || 0) + (b.public_metrics?.retweet_count || 0);
      return engB - engA;
    })
    .slice(0, 10);

  const handleRefresh = () => {
    setRefreshKey(k => k + 1);
    toast({ title: "Refreshing data..." });
  };

  if (!user) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-12 text-center">
          <p className="text-sm text-muted-foreground">Sign in to view your X analytics.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {profile?.profile_image_url && (
            <img src={profile.profile_image_url} alt="" className="w-10 h-10 rounded-full" />
          )}
          <div>
            <p className="font-semibold text-foreground">{profile?.name || "Loading..."}</p>
            <p className="text-xs text-muted-foreground">@{profile?.username || "..."}</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isLoading} className="gap-1.5">
          <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {/* Profile Stats */}
      {profile?.public_metrics && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <StatCard icon={<Users className="h-4 w-4" />} label="Followers" value={formatNum(profile.public_metrics.followers_count)} />
          <StatCard icon={<UserPlus className="h-4 w-4" />} label="Following" value={formatNum(profile.public_metrics.following_count)} />
          <StatCard icon={<MessageCircle className="h-4 w-4" />} label="Tweets" value={formatNum(profile.public_metrics.tweet_count)} />
          <StatCard icon={<BarChart3 className="h-4 w-4" />} label="Listed" value={formatNum(profile.public_metrics.listed_count)} />
          <StatCard icon={<Heart className="h-4 w-4" />} label="Likes Given" value={formatNum(profile.public_metrics.like_count)} />
        </div>
      )}

      {isLoading ? (
        <div className="py-12 text-center">
          <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground">Loading your tweet analytics...</p>
        </div>
      ) : tweets.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <BarChart3 className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-sm text-muted-foreground">No tweets found. Post some content and check back!</p>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="top">Top Tweets</TabsTrigger>
            <TabsTrigger value="timing">Best Times</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            {/* Aggregate stats for recent tweets */}
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
              <StatCard icon={<Eye className="h-4 w-4" />} label="Impressions" value={formatNum(totalImpressions)} />
              <StatCard icon={<Heart className="h-4 w-4" />} label="Likes" value={formatNum(totalLikes)} />
              <StatCard icon={<MessageCircle className="h-4 w-4" />} label="Replies" value={formatNum(totalReplies)} />
              <StatCard icon={<Repeat2 className="h-4 w-4" />} label="Retweets" value={formatNum(totalRetweets)} />
              <StatCard icon={<TrendingUp className="h-4 w-4" />} label="Avg Engagement" value={avgEngagement} />
              <StatCard icon={<BarChart3 className="h-4 w-4" />} label="Bookmarks" value={formatNum(totalBookmarks)} />
            </div>

            {/* Engagement chart */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Engagement Per Tweet</CardTitle>
                <CardDescription className="text-xs">Likes, replies, and retweets across your last {tweets.length} tweets</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} barGap={1}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} className="text-muted-foreground" />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }}
                        labelFormatter={(_, payload) => payload?.[0]?.payload?.text || ""}
                      />
                      <Bar dataKey="likes" fill="hsl(var(--primary))" radius={[2, 2, 0, 0]} />
                      <Bar dataKey="replies" fill="hsl(var(--primary) / 0.6)" radius={[2, 2, 0, 0]} />
                      <Bar dataKey="retweets" fill="hsl(var(--primary) / 0.3)" radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Impressions trend */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Impressions Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
                      <Line type="monotone" dataKey="impressions" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="top" className="space-y-3">
            <p className="text-sm text-muted-foreground">Your highest-engagement tweets from the last {tweets.length} posts</p>
            {topTweets.map((tweet, i) => {
              const eng = (tweet.public_metrics?.like_count || 0) + (tweet.public_metrics?.reply_count || 0) + (tweet.public_metrics?.retweet_count || 0);
              return (
                <Card key={tweet.id} className={cn("border-border/50", i === 0 && "border-primary/40 ring-1 ring-primary/20")}>
                  <CardContent className="p-3 space-y-2">
                    <div className="flex items-start gap-3">
                      <div className={cn(
                        "w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0",
                        i === 0 ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground"
                      )}>
                        #{i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-foreground line-clamp-3">{tweet.text}</p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1"><Heart className="h-3 w-3" /> {tweet.public_metrics?.like_count || 0}</span>
                          <span className="flex items-center gap-1"><MessageCircle className="h-3 w-3" /> {tweet.public_metrics?.reply_count || 0}</span>
                          <span className="flex items-center gap-1"><Repeat2 className="h-3 w-3" /> {tweet.public_metrics?.retweet_count || 0}</span>
                          <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {formatNum(tweet.public_metrics?.impression_count || 0)}</span>
                          <span className="text-muted-foreground/60">
                            {new Date(tweet.created_at).toLocaleDateString()}
                          </span>
                          <a
                            href={`https://x.com/i/status/${tweet.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline flex items-center gap-0.5 ml-auto"
                          >
                            <ExternalLink className="h-3 w-3" /> View
                          </a>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </TabsContent>

          <TabsContent value="timing" className="space-y-4">
            <p className="text-sm text-muted-foreground">Average engagement by hour of day (based on your last {tweets.length} tweets)</p>
            {bestTimeData.length > 0 ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={bestTimeData}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                        <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip
                          contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }}
                          formatter={(value: number, name: string) => [value, name === "avgEngagement" ? "Avg Engagement" : "Tweets"]}
                        />
                        <Bar dataKey="avgEngagement" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {bestTimeData
                      .sort((a, b) => b.avgEngagement - a.avgEngagement)
                      .slice(0, 3)
                      .map((t, i) => (
                        <Badge key={t.hour} variant={i === 0 ? "default" : "secondary"} className="text-xs">
                          {i === 0 ? "🏆" : ""} {t.hour} — avg {t.avgEngagement} eng ({t.tweets} tweets)
                        </Badge>
                      ))}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">Not enough data to determine best times yet.</p>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="p-3 text-center space-y-1">
        <div className="flex items-center justify-center text-muted-foreground">{icon}</div>
        <p className="font-bold text-foreground text-lg">{value}</p>
        <p className="text-[10px] text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}

function formatNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return n.toString();
}
