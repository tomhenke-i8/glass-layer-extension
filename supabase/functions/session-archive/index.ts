import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

// Sentiment patterns for signal extraction
const POSITIVE_PATTERNS = [
  /i love this/i, /this is great/i, /amazing/i, /perfect/i, /awesome/i,
  /well done/i, /nice work/i, /that's exactly/i, /brilliant/i, /fantastic/i,
  /love it/i, /nailed it/i, /beautiful/i, /excellent/i,
];
const NEGATIVE_PATTERNS = [
  /ugh/i, /this is wrong/i, /doesn't work/i, /broken/i, /hate this/i,
  /not what i/i, /frustrat/i, /terrible/i, /awful/i, /disappointed/i,
  /that's not right/i, /please fix/i, /still broken/i,
];

function extractSentimentSignals(transcript: string): Array<{ text: string; sentiment: 'positive' | 'negative'; confidence: number }> {
  const signals: Array<{ text: string; sentiment: 'positive' | 'negative'; confidence: number }> = [];
  const lines = transcript.split('\n');
  
  for (const line of lines) {
    for (const pattern of POSITIVE_PATTERNS) {
      if (pattern.test(line)) {
        signals.push({ text: line.trim().slice(0, 200), sentiment: 'positive', confidence: 0.8 });
        break;
      }
    }
    for (const pattern of NEGATIVE_PATTERNS) {
      if (pattern.test(line)) {
        signals.push({ text: line.trim().slice(0, 200), sentiment: 'negative', confidence: 0.8 });
        break;
      }
    }
  }
  return signals;
}

// Extract feature requests from transcript
const FEATURE_PATTERNS = [
  /can (?:we|you) (?:add|build|create|implement|make|set up)\s+(.+?)[\?\.\!]/gi,
  /(?:i want|i need|i'd like|we need|we should)\s+(.+?)[\?\.\!]/gi,
  /(?:feature request|enhancement|suggestion)[:;]\s*(.+?)[\.\!]/gi,
  /(?:it would be (?:great|nice|cool) (?:if|to))\s+(.+?)[\?\.\!]/gi,
];

function extractFeatureRequests(transcript: string): Array<{ title: string; source_text: string }> {
  const requests: Array<{ title: string; source_text: string }> = [];
  const seen = new Set<string>();
  
  for (const pattern of FEATURE_PATTERNS) {
    let match;
    while ((match = pattern.exec(transcript)) !== null) {
      const title = match[1].trim().slice(0, 120);
      const key = title.toLowerCase();
      if (!seen.has(key) && title.length > 10) {
        seen.add(key);
        requests.push({ title, source_text: match[0].trim().slice(0, 300) });
      }
    }
  }
  return requests;
}

async function authenticateUser(req: Request, supabaseUrl: string): Promise<string | null> {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;

  const token = authHeader.replace("Bearer ", "");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  if (token === anonKey) return null;

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: { user } } = await userClient.auth.getUser(token);
  return user?.id || null;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body = await req.json();
    const { action } = body;

    // auto_nightly is called by cron with no user auth — skip auth check
    let userId: string | null = null;
    if (action !== "auto_nightly") {
      userId = await authenticateUser(req, supabaseUrl);
      if (!userId) {
        return new Response(JSON.stringify({ error: "Authentication required" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // ═══════════════════════════════════════════════════════════
    // ACTION: run_protocol — Full session end protocol
    // ═══════════════════════════════════════════════════════════
    if (action === "run_protocol") {
      const {
        session_title,
        summary,
        topics,
        decisions_made,
        files_changed,
        requests_log,
        raw_transcript,
        metadata,
        feature_inventory_updates,
        pending_tasks,
        features_documented,
        changes_made,
        next_session_context,
      } = body;

      // 1. Extract sentiment signals from transcript
      const sentimentSignals = raw_transcript ? extractSentimentSignals(raw_transcript) : [];

      // 2. Extract feature requests from transcript
      const featureRequests = raw_transcript ? extractFeatureRequests(raw_transcript) : [];

      // 3. Same-day merge: check if an archive already exists for today
      const today = new Date().toISOString().split("T")[0];
      const { data: existingArchive } = await supabase
        .from("session_archives")
        .select("*")
        .eq("user_id", userId)
        .eq("session_date", today)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      const enrichedMetadata = {
        ...(metadata || {}),
        feature_inventory_updates: feature_inventory_updates || null,
        protocol_version: "1.0",
        archived_at: new Date().toISOString(),
      };

      let archive;

      if (existingArchive) {
        // Merge into existing same-day archive
        const mergedTopics = [...new Set([...(existingArchive.topics || []), ...(topics || [])])];
        const mergedFiles = [...new Set([...(existingArchive.files_changed || []), ...(files_changed || [])])];
        const mergedDecisions = [...(existingArchive.decisions_made as any[] || []), ...(decisions_made || [])];
        const mergedRequests = [...(existingArchive.requests_log as any[] || []), ...(requests_log || [])];
        const mergedPending = pending_tasks || existingArchive.pending_tasks || [];
        const mergedFeatures = [...(existingArchive.features_documented as any[] || []), ...(features_documented || [])];
        const mergedChanges = [...(existingArchive.changes_made as any[] || []), ...(changes_made || [])];
        const mergedTranscript = [existingArchive.raw_transcript, raw_transcript].filter(Boolean).join("\n\n--- Session Update ---\n\n");
        const mergedSummary = [existingArchive.summary, summary].filter(Boolean).join("\n\n---\n\n");

        const { data: updated, error: updateError } = await supabase
          .from("session_archives")
          .update({
            session_title: session_title || existingArchive.session_title,
            summary: mergedSummary,
            topics: mergedTopics,
            decisions_made: mergedDecisions,
            files_changed: mergedFiles,
            requests_log: mergedRequests,
            raw_transcript: mergedTranscript,
            metadata: { ...existingArchive.metadata as any, ...enrichedMetadata, merge_count: ((existingArchive.metadata as any)?.merge_count || 0) + 1 },
            pending_tasks: mergedPending,
            features_documented: mergedFeatures,
            changes_made: mergedChanges,
            sentiment_signals: [...(existingArchive.sentiment_signals as any[] || []), ...sentimentSignals],
            next_session_context: next_session_context || existingArchive.next_session_context,
          })
          .eq("id", existingArchive.id)
          .select()
          .single();

        if (updateError) throw updateError;
        archive = updated;
      } else {
        // Create new archive
        const { data: newArchive, error: archiveError } = await supabase.from("session_archives").insert({
          user_id: userId,
          session_date: today,
          session_title: session_title || `Session ${new Date().toLocaleDateString()}`,
          summary,
          topics: topics || [],
          decisions_made: decisions_made || [],
          files_changed: files_changed || [],
          requests_log: requests_log || [],
          raw_transcript,
          metadata: enrichedMetadata,
          pending_tasks: pending_tasks || [],
          features_documented: features_documented || [],
          changes_made: changes_made || [],
          sentiment_signals: sentimentSignals,
          next_session_context: next_session_context || null,
        }).select().single();

        if (archiveError) throw archiveError;
        archive = newArchive;
      }

      // 4. Store sentiment signals in behavioral_memory
      if (sentimentSignals.length > 0) {
        const memoryRows = sentimentSignals.map(s => ({
          user_id: userId,
          type: 'sentiment_signal',
          value: s.text,
          context: s.sentiment,
          label: s.sentiment === 'positive' ? '👍 Positive feedback' : '👎 Negative feedback',
          domain: 'glass-ai-chat',
          source_title: session_title || 'Dev session',
          expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        }));
        await supabase.from("behavioral_memory").insert(memoryRows);
      }

      // 5. Auto-file extracted feature requests
      const filedRequests: string[] = [];
      for (const fr of featureRequests) {
        const { error: frError } = await supabase.from("feature_requests").insert({
          user_id: userId,
          title: fr.title,
          description: `Auto-extracted from session: ${fr.source_text}`,
          category: 'Auto-detected',
        });
        if (!frError) filedRequests.push(fr.title);
      }

      return new Response(JSON.stringify({
        success: true,
        archive,
        protocol_results: {
          sentiment_signals_found: sentimentSignals.length,
          feature_requests_filed: filedRequests,
          pending_tasks_count: (pending_tasks || []).length,
          features_documented_count: (features_documented || []).length,
          changes_documented_count: (changes_made || []).length,
        },
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════════════════════════════════════════════════════════
    // ACTION: check_unsaved — Check if last session was archived
    // ═══════════════════════════════════════════════════════════
    if (action === "check_unsaved") {
      const { data: lastArchive } = await supabase
        .from("session_archives")
        .select("id, session_date, session_title, pending_tasks, next_session_context")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      const lastDate = lastArchive?.session_date;
      const today = new Date().toISOString().split("T")[0];

      return new Response(JSON.stringify({
        success: true,
        has_recent_archive: lastDate === today,
        last_archive: lastArchive,
        pending_tasks: lastArchive?.pending_tasks || [],
        next_session_context: lastArchive?.next_session_context || null,
        reminder: lastDate !== today
          ? "⚠️ Your last session may not have been archived. Say 'run protocol' to save before starting new work."
          : null,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════════════════════════════════════════════════════════
    // ACTION: auto_nightly — Cron-triggered nightly archive sweep
    // ═══════════════════════════════════════════════════════════
    if (action === "auto_nightly") {
      const today = new Date().toISOString().split("T")[0];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
      const targetDate = body.target_date || yesterday;

      // Get all users who had coaching sessions on the target date but no archive
      const { data: sessions } = await supabase
        .from("coaching_sessions")
        .select("user_id, goal, title, url, tags, completed_steps, total_steps, result, created_at")
        .gte("created_at", `${targetDate}T00:00:00Z`)
        .lt("created_at", `${targetDate}T23:59:59Z`)
        .order("created_at", { ascending: true });

      if (!sessions || sessions.length === 0) {
        return new Response(JSON.stringify({ success: true, message: "No sessions to archive", processed: 0 }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Group by user
      const byUser: Record<string, typeof sessions> = {};
      for (const s of sessions) {
        if (!byUser[s.user_id]) byUser[s.user_id] = [];
        byUser[s.user_id].push(s);
      }

      let processed = 0;
      for (const [uid, userSessions] of Object.entries(byUser)) {
        // Check if archive already exists
        const { data: existing } = await supabase
          .from("session_archives")
          .select("id")
          .eq("user_id", uid)
          .eq("session_date", targetDate)
          .limit(1)
          .single();

        if (existing) continue; // Already archived

        const topics = [...new Set(userSessions.flatMap(s => s.tags || []))];
        const summary = userSessions.map((s, i) =>
          `${i + 1}. **${s.goal}** on ${s.title || s.url} — ${s.completed_steps || 0}/${s.total_steps || 0} steps, result: ${s.result || 'unknown'}`
        ).join('\n');

        await supabase.from("session_archives").insert({
          user_id: uid,
          session_date: targetDate,
          session_title: `Auto-archive: ${targetDate}`,
          summary,
          topics,
          decisions_made: [],
          files_changed: [],
          requests_log: [],
          raw_transcript: null,
          pending_tasks: [],
          features_documented: [],
          changes_made: [],
          sentiment_signals: [],
          next_session_context: null,
          metadata: { source: "auto_nightly", session_count: userSessions.length, archived_at: new Date().toISOString() },
        });
        processed++;
      }

      return new Response(JSON.stringify({ success: true, processed, users: Object.keys(byUser).length }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════════════════════════════════════════════════════════
    // ACTION: auto_session_start — Auto-archive previous session on new start
    // ═══════════════════════════════════════════════════════════
    if (action === "auto_session_start") {
      // Find last archive date
      const { data: lastArchive } = await supabase
        .from("session_archives")
        .select("session_date")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      const today = new Date().toISOString().split("T")[0];
      const lastDate = lastArchive?.session_date;

      // If already archived today, nothing to do
      if (lastDate === today) {
        return new Response(JSON.stringify({ success: true, action_taken: "none", reason: "already_archived_today" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Find unarchived sessions since last archive
      const sinceDate = lastDate || new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0];
      const { data: unarchived } = await supabase
        .from("coaching_sessions")
        .select("goal, title, url, tags, completed_steps, total_steps, result, created_at")
        .eq("user_id", userId)
        .gt("created_at", `${sinceDate}T23:59:59Z`)
        .lt("created_at", `${today}T00:00:00Z`)
        .order("created_at", { ascending: true });

      if (!unarchived || unarchived.length === 0) {
        return new Response(JSON.stringify({ success: true, action_taken: "none", reason: "no_unarchived_sessions" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Group by date and create archives
      const byDate: Record<string, typeof unarchived> = {};
      for (const s of unarchived) {
        const d = s.created_at.split("T")[0];
        if (!byDate[d]) byDate[d] = [];
        byDate[d].push(s);
      }

      let archived = 0;
      for (const [date, dateSessions] of Object.entries(byDate)) {
        const topics = [...new Set(dateSessions.flatMap(s => s.tags || []))];
        const summary = dateSessions.map((s, i) =>
          `${i + 1}. **${s.goal}** on ${s.title || s.url} — ${s.completed_steps || 0}/${s.total_steps || 0} steps, result: ${s.result || 'unknown'}`
        ).join('\n');

        await supabase.from("session_archives").insert({
          user_id: userId,
          session_date: date,
          session_title: `Auto-recovered: ${date}`,
          summary,
          topics,
          decisions_made: [],
          files_changed: [],
          requests_log: [],
          raw_transcript: null,
          pending_tasks: [],
          features_documented: [],
          changes_made: [],
          sentiment_signals: [],
          next_session_context: null,
          metadata: { source: "auto_session_start", session_count: dateSessions.length, recovered_at: new Date().toISOString() },
        });
        archived++;
      }

      return new Response(JSON.stringify({
        success: true,
        action_taken: "auto_archived",
        days_recovered: archived,
        sessions_recovered: unarchived.length,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ═══════════════════════════════════════════════════════════
    // Legacy actions: save, list, get
    // ═══════════════════════════════════════════════════════════
    if (action === "save") {
      const { session_title, summary, topics, decisions_made, files_changed, requests_log, raw_transcript, metadata, feature_inventory_updates } = body;
      const enrichedMetadata = { ...(metadata || {}), feature_inventory_updates: feature_inventory_updates || null };

      const { data, error } = await supabase.from("session_archives").insert({
        user_id: userId,
        session_date: new Date().toISOString().split("T")[0],
        session_title: session_title || `Session ${new Date().toLocaleDateString()}`,
        summary, topics: topics || [], decisions_made: decisions_made || [],
        files_changed: files_changed || [], requests_log: requests_log || [],
        raw_transcript, metadata: enrichedMetadata,
      }).select().single();

      if (error) throw error;
      return new Response(JSON.stringify({ success: true, archive: data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "list") {
      const { data, error } = await supabase
        .from("session_archives").select("*").eq("user_id", userId)
        .order("created_at", { ascending: false }).limit(body.limit || 50);
      if (error) throw error;
      return new Response(JSON.stringify({ success: true, archives: data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "get") {
      const { data, error } = await supabase
        .from("session_archives").select("*").eq("id", body.id).eq("user_id", userId).single();
      if (error) throw error;
      return new Response(JSON.stringify({ success: true, archive: data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action. Use: run_protocol, check_unsaved, save, list, get" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("session-archive error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
