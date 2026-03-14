import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { TrendingUp, MessageCircle, ArrowRight, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";

interface PopularQuery {
  id: string;
  query_text: string;
  category: string;
  query_count: number;
  promoted_to_task: boolean;
}

export function TrendingQueries() {
  const [queries, setQueries] = useState<PopularQuery[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchTrending();
  }, []);

  const fetchTrending = async () => {
    const { data } = await supabase
      .from("popular_queries")
      .select("id, query_text, category, query_count, promoted_to_task")
      .order("query_count", { ascending: false })
      .limit(12);
    setQueries((data as PopularQuery[]) || []);
  };

  const handleQueryClick = (q: PopularQuery) => {
    // Navigate to chat with pre-filled query
    navigate(`/chat?q=${encodeURIComponent(q.query_text)}`);
  };

  if (queries.length === 0) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <TrendingUp className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-bold">Trending Questions</h2>
        <Badge variant="secondary" className="text-[10px]">
          <Sparkles className="h-3 w-3 mr-1" />
          From real users
        </Badge>
      </div>
      <p className="text-sm text-muted-foreground">
        People are asking Glass AI these questions. Tap any to try it yourself — or browse below for pre-built tasks.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {queries.map((q) => (
          <button
            key={q.id}
            onClick={() => handleQueryClick(q)}
            className="group flex items-start gap-3 p-3 rounded-xl border border-border/50 bg-card/50 hover:bg-primary/5 hover:border-primary/30 transition-all text-left"
          >
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
              <MessageCircle className="h-4 w-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground line-clamp-2">
                "{q.query_text}"
              </p>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline" className="text-[10px]">{q.category}</Badge>
                <span className="text-[10px] text-muted-foreground">
                  asked {q.query_count}×
                </span>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0 mt-1 transition-colors" />
          </button>
        ))}
      </div>
    </div>
  );
}
