/**
 * useSessionLog — Automatically captures chat messages for protocol archiving.
 *
 * Messages are buffered in sessionStorage so they survive page reloads
 * but clear when the browser tab closes. The protocol can pull the full
 * log when "run protocol" is triggered.
 *
 * Same-day dedup: if a protocol archive already exists for today,
 * the edge function merges instead of creating a duplicate.
 */
import { useCallback } from "react";

const SESSION_LOG_KEY = "glass_session_log";
const SESSION_META_KEY = "glass_session_meta";

export interface SessionLogEntry {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
  context?: string; // e.g. page route, task name
}

export interface SessionMeta {
  startedAt: string;
  topics: string[];
  decisions: string[];
  filesChanged: string[];
}

function getLog(): SessionLogEntry[] {
  try {
    const raw = sessionStorage.getItem(SESSION_LOG_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function getMeta(): SessionMeta {
  try {
    const raw = sessionStorage.getItem(SESSION_META_KEY);
    return raw ? JSON.parse(raw) : { startedAt: new Date().toISOString(), topics: [], decisions: [], filesChanged: [] };
  } catch {
    return { startedAt: new Date().toISOString(), topics: [], decisions: [], filesChanged: [] };
  }
}

function saveLog(entries: SessionLogEntry[]) {
  sessionStorage.setItem(SESSION_LOG_KEY, JSON.stringify(entries));
}

function saveMeta(meta: SessionMeta) {
  sessionStorage.setItem(SESSION_META_KEY, JSON.stringify(meta));
}

export function useSessionLog() {
  const logMessage = useCallback((role: "user" | "assistant" | "system", content: string, context?: string) => {
    const entries = getLog();
    entries.push({
      role,
      content: content.slice(0, 10000), // Cap per-message size
      timestamp: new Date().toISOString(),
      context,
    });
    // Keep max 500 messages per session
    if (entries.length > 500) entries.splice(0, entries.length - 500);
    saveLog(entries);
  }, []);

  const addTopic = useCallback((topic: string) => {
    const meta = getMeta();
    if (!meta.topics.includes(topic)) {
      meta.topics.push(topic);
      saveMeta(meta);
    }
  }, []);

  const addDecision = useCallback((decision: string) => {
    const meta = getMeta();
    meta.decisions.push(decision);
    saveMeta(meta);
  }, []);

  const addFileChanged = useCallback((file: string) => {
    const meta = getMeta();
    if (!meta.filesChanged.includes(file)) {
      meta.filesChanged.push(file);
      saveMeta(meta);
    }
  }, []);

  const getFullTranscript = useCallback((): string => {
    const entries = getLog();
    return entries.map(e => `[${e.role}] ${e.content}`).join("\n\n");
  }, []);

  const getSessionData = useCallback(() => {
    return {
      log: getLog(),
      meta: getMeta(),
      transcript: getLog().map(e => `[${e.role}] ${e.content}`).join("\n\n"),
    };
  }, []);

  const clearSession = useCallback(() => {
    sessionStorage.removeItem(SESSION_LOG_KEY);
    sessionStorage.removeItem(SESSION_META_KEY);
  }, []);

  return {
    logMessage,
    addTopic,
    addDecision,
    addFileChanged,
    getFullTranscript,
    getSessionData,
    clearSession,
  };
}
