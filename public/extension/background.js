// Glass AI Background Service Worker
// Handles context menus, message routing, API calls, auth, and passive scribe mode

const API_BASE = "https://mmgooizxfzrexioyzqvl.supabase.co/functions/v1";
const API_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1tZ29vaXp4ZnpyZXhpb3l6cXZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM1ODUzMzksImV4cCI6MjA4OTE2MTMzOX0.Wqjwg2aY5TLSkJjguDSpXprn9oyI0PeC4TlzKVaEViE";
const RAW_APP_URL = "%%DASHBOARD_URL%%";
const APP_URL = RAW_APP_URL.startsWith("%%") ? "https://glassai.dev" : RAW_APP_URL;
let refreshInFlight = null;
let refreshBackoffUntil = 0;

async function clearStoredAuthSession() {
  await chrome.storage.local.remove([
    "glassai_access_token",
    "glassai_refresh_token",
    "glassai_token_expiry",
    "glassai_user_email",
    "glassai_user_id",
  ]);
}

// ===== Auth Token Helper =====
async function getAuthToken(retryCount = 0) {
  try {
    const result = await chrome.storage.local.get([
      "glassai_access_token", "glassai_token_expiry", "glassai_refresh_token"
    ]);

    console.log("[Glass AI Auth] Token check:", {
      hasToken: !!result.glassai_access_token,
      hasRefresh: !!result.glassai_refresh_token,
      expiry: result.glassai_token_expiry,
      now: Date.now(),
      retryCount,
    });

    if (result.glassai_access_token) {
      const expiryMs = Number(result.glassai_token_expiry);
      const hasNumericExpiry = Number.isFinite(expiryMs);

      // Legacy compatibility: if expiry is missing or malformed, optimistically try current token.
      if (!hasNumericExpiry) {
        return result.glassai_access_token;
      }

      if (Date.now() < expiryMs) {
        return result.glassai_access_token;
      }
      // Token expired — try refresh
      if (result.glassai_refresh_token) {
        console.log("[Glass AI Auth] Token expired, attempting refresh...");
        const refreshed = await doRefreshToken(result.glassai_refresh_token);
        if (refreshed) return refreshed;
      }
      console.warn("[Glass AI Auth] Expired token could not be refreshed");
      return null;
    }

    // No token found — service worker may have just woken up; retry once after brief delay
    if (retryCount < 1) {
      console.log("[Glass AI Auth] No token found, retrying after 500ms...");
      await new Promise(r => setTimeout(r, 500));
      return getAuthToken(retryCount + 1);
    }

    console.warn("[Glass AI Auth] No auth tokens found after retry.");
    return null;
  } catch (e) {
    console.error("[Glass AI Auth] Error reading tokens:", e);
    return null;
  }
}

async function doRefreshToken(refreshTok) {
  if (!refreshTok) return null;
  if (refreshInFlight) return refreshInFlight;
  if (Date.now() < refreshBackoffUntil) return null;

  refreshInFlight = (async () => {
    try {
      const supaUrl = API_BASE.replace("/functions/v1", "");
      const resp = await fetch(`${supaUrl}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST",
        headers: { "apikey": API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshTok }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        const code = String(err?.error || err?.error_code || "");
        const terminalRefreshError =
          resp.status === 400 ||
          resp.status === 401 ||
          ["refresh_token_already_used", "invalid_grant", "refresh_token_not_found", "bad_jwt"].includes(code);

        if (terminalRefreshError) {
          await clearStoredAuthSession();
        } else if (resp.status === 429 || resp.status >= 500) {
          refreshBackoffUntil = Date.now() + 30_000;
        }

        return null;
      }

      const data = await resp.json();
      await chrome.storage.local.set({
        glassai_access_token: data.access_token,
        glassai_refresh_token: data.refresh_token,
        glassai_token_expiry: Date.now() + (data.expires_in * 1000) - 60000,
        glassai_user_email: data.user?.email || "",
        glassai_user_id: data.user?.id || "",
      });
      refreshBackoffUntil = 0;
      return data.access_token;
    } catch {
      refreshBackoffUntil = Date.now() + 15_000;
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

// ===== Proactive Token Refresh =====
const TOKEN_REFRESH_ALARM = "glassai_token_refresh";
chrome.alarms.create(TOKEN_REFRESH_ALARM, { periodInMinutes: 10 });

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== TOKEN_REFRESH_ALARM) return;
  const result = await chrome.storage.local.get(["glassai_refresh_token", "glassai_token_expiry"]);
  if (!result.glassai_refresh_token) return;
  // Always refresh if within 15 min of expiry (or already expired)
  if (!result.glassai_token_expiry || result.glassai_token_expiry - Date.now() < 15 * 60 * 1000) {
    console.log("[Glass AI] Proactive token refresh...");
    const refreshed = await doRefreshToken(result.glassai_refresh_token);
    console.log("[Glass AI] Proactive refresh", refreshed ? "succeeded" : "failed");
  }
});

// Refresh on service worker startup (browser launch / wake)
(async () => {
  const result = await chrome.storage.local.get(["glassai_refresh_token", "glassai_token_expiry"]);
  if (result.glassai_refresh_token && (!result.glassai_token_expiry || result.glassai_token_expiry - Date.now() < 15 * 60 * 1000)) {
    console.log("[Glass AI] Startup token refresh...");
    await doRefreshToken(result.glassai_refresh_token);
  }
})();

// ===== Auto Re-Auth Helper =====
let autoReauthInProgress = false;
async function triggerAutoReauth(openTab = false) {
  if (autoReauthInProgress) return;
  autoReauthInProgress = true;
  console.log("[Glass AI] Auth required.", openTab ? "Opening re-auth tab..." : "Notifying content script.");

  // Notify active tab's content script to show a subtle re-auth prompt
  try {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (activeTab?.id) {
      chrome.tabs.sendMessage(activeTab.id, {
        type: "SHOW_TOAST",
        message: "🔑 Session expired — click the Glass AI popup to sign in.",
        variant: "warning",
      }).catch(() => {});
    }
  } catch {}

  // Only open a new tab if explicitly requested (avoid disruptive behavior)
  if (openTab) {
    try {
      const extId = chrome?.runtime?.id ? `&ext_id=${encodeURIComponent(chrome.runtime.id)}` : "";
      await chrome.tabs.create({
        url: `${APP_URL}/auth?extension_login=true&auto_reauth=true${extId}`,
        active: true,
      });
    } catch (e) {
      console.warn("[Glass AI] Auto re-auth tab failed:", e);
    }
  }

  setTimeout(() => { autoReauthInProgress = false; }, 30000);
}

// Authenticated fetch wrapper with automatic 401 retry
async function authFetch(url, options = {}, _retried = false) {
  const token = await getAuthToken();
  if (!token) {
    triggerAutoReauth();
    return new Response(JSON.stringify({ error: "Not authenticated. Please log in via the Glass AI extension popup.", authRequired: true }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  const headers = { ...options.headers, "Authorization": `Bearer ${token}`, "apikey": API_KEY };
  const resp = await fetch(url, { ...options, headers });

  // Auto-retry once on 401 by forcing a token refresh
  if (resp.status === 401 && !_retried) {
    console.log("[Glass AI] authFetch got 401, forcing token refresh and retrying...");
    const stored = await chrome.storage.local.get("glassai_refresh_token");
    if (stored.glassai_refresh_token) {
      const refreshed = await doRefreshToken(stored.glassai_refresh_token);
      if (refreshed) {
        return authFetch(url, options, true);
      }
    }
    // Refresh failed — trigger background re-auth
    triggerAutoReauth();
  }
  return resp;
}

// ===== Scribe State =====
let scribeBuffer = [];
const SCRIBE_FLUSH_INTERVAL = 60000;
let scribeFlushTimer = null;

// Task-scoped auto-Scribe: tracks whether Scribe was auto-activated for a guidance session
let autoScribeSessionId = null;  // non-null = Scribe was auto-started for this session

let profilesCache = null;
let profilesCacheTime = 0;

function startScribeFlushTimer() {
  if (scribeFlushTimer) return;
  scribeFlushTimer = setInterval(flushScribeBuffer, SCRIBE_FLUSH_INTERVAL);
}

function stopScribeFlushTimer() {
  if (scribeFlushTimer) { clearInterval(scribeFlushTimer); scribeFlushTimer = null; }
}

const SCRIBE_SOURCE_APP = "glassai-extension";

function satelliteArtifactIdFromObservation(obs) {
  const et = String(obs?.event_type || "x");
  const ts = String(obs?.timestamp || Date.now()).replace(/[^\w.-]/g, "_");
  const u = String(obs?.payload?.url || "").slice(0, 64);
  const d = String(obs?.payload?.description || "").slice(0, 48);
  try {
    return `scribe-${et}-${btoa(unescape(encodeURIComponent(`${ts}|${u}|${d}`))).slice(0, 120)}`;
  } catch {
    return `scribe-${et}-${ts}`.slice(0, 200);
  }
}

async function flushScribeBuffer() {
  if (scribeBuffer.length === 0) return;
  const batch = scribeBuffer.splice(0, 100);
  const normalizedBatch = batch.map((obs) => {
    const o = obs && typeof obs === "object" ? obs : {};
    return { ...o, source_app: o.source_app || SCRIBE_SOURCE_APP };
  });
  try {
    const resp = await authFetch(`${API_BASE}/ingest-scribe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ observations: normalizedBatch }),
    });
    if (!resp.ok) {
      console.warn("[Scribe] Flush failed, re-queuing:", resp.status);
      scribeBuffer.unshift(...batch);
    } else {
      const result = await resp.json().catch(() => ({}));
      console.log(`[Scribe] Flushed ${result.ingested ?? normalizedBatch.length} observations`);

      const highValue = normalizedBatch.filter((obs) => {
        const desc = obs.payload?.description;
        const descOk = typeof desc === "string";
        const conf = typeof obs.payload?.confidence === "number" ? obs.payload.confidence : null;
        const typed = ["summary", "conversation", "intent"].includes(String(obs.event_type || ""));
        if (typed && descOk && desc.length > 100) return true;
        if (conf != null && conf >= 0.8 && descOk && desc.length > 50) return true;
        return false;
      });
      if (highValue.length > 0) {
        try {
          const sat = await authFetch(`${API_BASE}/satellite-sync`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "batch",
              items: highValue.map((obs) => ({
                content: obs.payload.description,
                title: obs.payload.title || `Scribe: ${obs.event_type}`,
                source_app: SCRIBE_SOURCE_APP,
                source_artifact_id: satelliteArtifactIdFromObservation(obs),
                tags: obs.payload.cross_project_tags || [],
                category: obs.event_type,
                event_type: "scribe_observation",
              })),
            }),
          });
          if (!sat.ok) console.warn("[Scribe→Satellite] non-OK:", sat.status);
        } catch (e) {
          console.warn("[Scribe→Satellite] Bridge failed:", e?.message || e);
        }
      }
    }
  } catch (e) {
    console.warn("[Scribe] Flush error, re-queuing:", e.message);
    scribeBuffer.unshift(...batch);
  }
}

// ===== Swarm trigger nudge (opt-in; badge only — never auto-runs agents) =====
const swarmEvalThrottle = new Map();
const SWARM_EVAL_MS = 12000;

function matchDomainPatternSwarm(pattern, hostname) {
  const p = String(pattern || "").trim().toLowerCase();
  const h = String(hostname || "").toLowerCase();
  if (!p || !h) return false;
  if (p.startsWith("*.")) {
    const suffix = p.slice(2);
    return h === suffix || h.endsWith("." + suffix);
  }
  return h === p || h.endsWith("." + p);
}

function swarmProfileMatchesUrl(profile, url) {
  if (!profile || profile.is_active === false) return false;
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return false;
  }
  if (profile.trigger_type === "always") return true;
  const patterns = profile.domain_patterns || profile.domainPatterns;
  if (Array.isArray(patterns)) {
    for (const pat of patterns) {
      if (typeof pat === "string" && matchDomainPatternSwarm(pat, host)) return true;
    }
  }
  const single = profile.domain_pattern || profile.domain;
  if (typeof single === "string" && matchDomainPatternSwarm(single, host)) return true;
  const up = profile.url_pattern || profile.urlPattern || profile.matcher;
  if (typeof up === "string" && up.trim()) {
    const s = up.trim();
    try {
      if (s.startsWith("/") && s.lastIndexOf("/") > 0) {
        const last = s.lastIndexOf("/");
        const body = s.slice(1, last);
        const flags = s.slice(last + 1) || "i";
        if (body) return new RegExp(body, flags).test(url);
      }
      return url.toLowerCase().includes(s.toLowerCase());
    } catch {
      return false;
    }
  }
  if (typeof profile.seed_url === "string" && profile.seed_url && url.includes(profile.seed_url)) return true;
  return false;
}

async function ensureTaskProfilesForSwarm() {
  if (profilesCache && Date.now() - profilesCacheTime < 300000) return profilesCache;
  try {
    const r = await authFetch(`${API_BASE}/bridge-memory`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "get_task_profiles" }),
    });
    if (!r.ok) return profilesCache || [];
    const data = await r.json();
    profilesCache = data.profiles || [];
    profilesCacheTime = Date.now();
    return profilesCache;
  } catch {
    return profilesCache || [];
  }
}

async function checkSwarmTriggers(tabId, url) {
  if (!url || url.startsWith("chrome://") || url.startsWith("chrome-extension://") || url.startsWith("about:")) {
    return;
  }
  const { swarm_triggers_enabled } = await chrome.storage.local.get("swarm_triggers_enabled");
  if (!swarm_triggers_enabled) {
    try {
      await chrome.action.setBadgeText({ tabId, text: "" });
    } catch {
      try {
        await chrome.action.setBadgeText({ text: "" });
      } catch {
        /* ignore */
      }
    }
    return;
  }

  const key = `${tabId}:${url.split("#")[0]}`;
  const now = Date.now();
  if ((swarmEvalThrottle.get(key) || 0) + SWARM_EVAL_MS > now) return;
  swarmEvalThrottle.set(key, now);

  const token = await getAuthToken();
  if (!token) return;

  let matched = [];
  try {
    const resp = await authFetch(`${API_BASE}/agent-run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "check_triggers", url }),
    });
    if (resp.ok) {
      const data = await resp.json().catch(() => ({}));
      if (Array.isArray(data.matches)) matched = data.matches;
      else if (Array.isArray(data.matched_profiles)) matched = data.matched_profiles;
    }
  } catch {
    /* optional server action */
  }

  if (!matched.length) {
    const profiles = await ensureTaskProfilesForSwarm();
    matched = profiles.filter((p) => swarmProfileMatchesUrl(p, url));
  }

  const has = matched.length > 0;
  try {
    await chrome.action.setBadgeBackgroundColor({ color: "#16a34a" });
    await chrome.action.setBadgeText({ tabId, text: has ? "·" : "" });
  } catch {
    try {
      await chrome.action.setBadgeText({ text: has ? "·" : "" });
    } catch {
      /* ignore */
    }
  }
}

// ===== Task-Scoped Auto-Scribe =====
// Automatically enables Scribe when a guidance session starts, scoped to that session.
// Sends a disclosure notice to the content script so the user sees an inline notification.
async function enableAutoScribe(sessionId, tabId) {
  // Don't override if user already has global Scribe enabled
  const { scribe_enabled } = await chrome.storage.local.get("scribe_enabled");
  if (scribe_enabled) {
    console.log("[Auto-Scribe] Global Scribe already active, skipping auto-enable");
    return;
  }

  autoScribeSessionId = sessionId;
  startScribeFlushTimer();

  // Inject + enable Scribe on the active tab with session tagging
  const targetTabId = tabId || await getActiveTabId();
  if (targetTabId) {
    try {
      await chrome.scripting.executeScript({ target: { tabId: targetTabId }, files: ["content.js"] });
    } catch (e) { /* already injected */ }
    try {
      await chrome.tabs.sendMessage(targetTabId, {
        type: "SCRIBE_MODE",
        enabled: true,
        autoScribe: true,
        sessionId: sessionId,
      });
    } catch (e) {}
  }
  console.log(`[Auto-Scribe] Enabled for session ${sessionId}`);
}

async function disableAutoScribe(tabId) {
  if (!autoScribeSessionId) return; // wasn't auto-started

  const sessionId = autoScribeSessionId;
  autoScribeSessionId = null;

  // Flush remaining observations tagged to this session
  await flushScribeBuffer();
  stopScribeFlushTimer();

  const targetTabId = tabId || await getActiveTabId();
  if (targetTabId) {
    try {
      await chrome.tabs.sendMessage(targetTabId, {
        type: "SCRIBE_MODE",
        enabled: false,
        autoScribe: false,
      });
    } catch (e) {}
  }
  console.log(`[Auto-Scribe] Disabled after session ${sessionId}`);
}

async function getActiveTabId() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0]?.id || null;
}

const GLASS_MIND_MENU_ID = "glassai-save-glass-mind";

function glassMindSanitizeSubpath(raw) {
  const s = String(raw || "glass-mind/raw")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/\/+$/, "");
  if (!s || s.includes("..")) return "glass-mind/raw";
  return s;
}

function glassMindSlugify(title) {
  const base = String(title || "page")
    .toLowerCase()
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
  return base || "page";
}

function glassMindFileStamp(d) {
  const dt = d || new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}-${p(dt.getHours())}${p(dt.getMinutes())}`;
}

function glassMindYamlEscape(s) {
  return String(s ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, " ")
    .trim();
}

function glassMindBuildMarkdown(payload) {
  const savedIso = payload.savedIso || new Date().toISOString();
  const title = glassMindYamlEscape(payload.title);
  const url = glassMindYamlEscape(payload.url);
  let md = "---\n";
  md += `title: "${title}"\n`;
  md += `url: "${url}"\n`;
  md += `saved: "${savedIso}"\n`;
  md += "tags: []\n";
  md += "---\n\n";
  md += "[Intent Summary]: Web save — topic to come back to\n\n";
  if (payload.selectionText) {
    md += "## Selected text\n\n";
    md += String(payload.selectionText).trim();
    md += "\n\n";
  }
  if (payload.linkUrl) {
    md += "## Context link\n\n";
    md += String(payload.linkUrl).trim();
    md += "\n\n";
  }
  md += "## Page content\n\n";
  md += (payload.mainMarkdown || "_No extractable content._").trim();
  md += "\n";
  return md;
}

function glassMindNotifySaved(ok, detail) {
  const manifest = chrome.runtime.getManifest();
  const icon48 =
    manifest.icons && manifest.icons["48"] ? chrome.runtime.getURL(manifest.icons["48"]) : undefined;
  const note = {
    type: "basic",
    title: "Glass Mind",
    message: ok
      ? "Saved to Glass Mind raw/ — processed automatically by dashboard"
      : `Save failed: ${detail || "unknown error"}`,
  };
  if (icon48) note.iconUrl = icon48;
  try {
    chrome.notifications.create(`glass-mind-${Date.now()}`, note, () => {
      if (chrome.runtime.lastError) {
        /* ignore */
      }
    });
  } catch (_) {
    /* ignore */
  }
}

function urlIsInjectableGlassMind(url) {
  return typeof url === "string" && /^https?:/i.test(url);
}

async function glassMindCaptureFromTab(tabId, info, tabHint) {
  const msg = {
    type: "GL_GLASS_MIND_CAPTURE",
    selectionText: String(info.selectionText || "").trim(),
    linkUrl: String(info.linkUrl || "").trim(),
  };
  try {
    const res = await chrome.tabs.sendMessage(tabId, msg);
    if (res && res.ok) return res;
  } catch (_) {
    /* inject path */
  }
  const tabMeta = tabHint && tabHint.url ? tabHint : null;
  if (!tabMeta || !urlIsInjectableGlassMind(tabMeta.url)) {
    return { ok: false, error: "Page cannot be scripted (restricted URL)." };
  }
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["glass-mind-capture.js"],
    });
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
  try {
    const res = await chrome.tabs.sendMessage(tabId, msg);
    if (res && res.ok) return res;
    return { ok: false, error: (res && res.error) || "No capture response." };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}

async function glassMindPingDashboard(dashboardUrl, meta) {
  const u = String(dashboardUrl || "").trim();
  if (!u) return;
  try {
    await fetch(u, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "glass_mind_raw_saved",
        source: "glass-ai-extension",
        ...meta,
      }),
      mode: "cors",
    });
  } catch (_) {
    /* optional */
  }
}

async function handleGlassMindSave(info, tab) {
  const tabId = tab.id;
  if (tabId == null || tabId < 0) return;

  const settings = await new Promise((resolve) => {
    chrome.storage.sync.get(
      { glassMindRawSubpath: "glass-mind/raw", glassMindDashboardUrl: "" },
      resolve
    );
  });
  const sub = glassMindSanitizeSubpath(settings.glassMindRawSubpath);
  const dashboardUrl = settings.glassMindDashboardUrl;

  const cap = await glassMindCaptureFromTab(tabId, info, tab);
  if (!cap.ok) {
    glassMindNotifySaved(false, cap.error);
    return;
  }

  const pageTitle = cap.title || tab.title || "Untitled";
  const pageUrl = cap.url || tab.url || "";
  const savedIso = new Date().toISOString();
  const fname = `${glassMindFileStamp()}-${glassMindSlugify(pageTitle)}.md`;
  const relPath = `${sub}/${fname}`.replace(/\/+/g, "/");

  const md = glassMindBuildMarkdown({
    title: pageTitle,
    url: pageUrl,
    savedIso,
    selectionText: cap.selectionText,
    linkUrl: cap.linkUrl,
    mainMarkdown: cap.mainMarkdown,
  });

  const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
  const blobUrl = URL.createObjectURL(blob);

  chrome.downloads.download(
    {
      url: blobUrl,
      filename: relPath,
      saveAs: false,
    },
    () => {
      URL.revokeObjectURL(blobUrl);
      if (chrome.runtime.lastError) {
        glassMindNotifySaved(false, chrome.runtime.lastError.message);
        return;
      }
      glassMindNotifySaved(true);
      void glassMindPingDashboard(dashboardUrl, {
        filename: fname,
        relativePath: relPath,
        title: pageTitle,
        url: pageUrl,
        saved: savedIso,
      });
    }
  );
}

function createContextMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: "glassai-open", title: "Glass Layer", contexts: ["all"] });
    chrome.contextMenus.create({ id: "glassai-open-selection", title: "Glass Layer — \"%s\"", contexts: ["selection"] });
    chrome.contextMenus.create({ id: "glassai-reply-social", title: "📝 Reply with Glass AI", contexts: ["all"],
      documentUrlPatterns: ["*://x.com/*", "*://twitter.com/*", "*://www.linkedin.com/*", "*://linkedin.com/*", "*://www.reddit.com/*", "*://www.facebook.com/*", "*://www.youtube.com/*", "*://threads.net/*", "*://www.threads.net/*"]
    });
    chrome.contextMenus.create({
      id: GLASS_MIND_MENU_ID,
      title: "Save to Glass Mind (raw/)",
      contexts: ["page", "selection", "link"],
    });
  });
}

chrome.runtime.onInstalled.addListener(() => {
  console.log("Glass AI installed");
  chrome.storage.local.set({ glassai_enabled: true });
  createContextMenus();
});

// Also create menus on every service worker startup (handles reload/wake edge cases)
createContextMenus();

// ===== Context Menu Click Handler =====
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab?.id) return;

  if (info.menuItemId === GLASS_MIND_MENU_ID) {
    await handleGlassMindSave(info, tab);
    return;
  }

  // Social reply context menu
  if (info.menuItemId === "glassai-reply-social") {
    const payload = {
      type: "SOCIAL_CAPTURE_CONTEXT_MENU",
      selectedText: info.selectionText || "",
      pageUrl: info.pageUrl || "",
    };
    try {
      await chrome.tabs.sendMessage(tab.id, payload);
    } catch (e) {
      try {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
        await chrome.tabs.sendMessage(tab.id, payload);
      } catch (injectErr) {
        console.warn("Cannot inject content script on this page:", injectErr.message);
      }
    }
    return;
  }

  // Build a single, clean open-panel payload
  const payload = {
    type: "OPEN_CHAT_PANEL",
    selectedText: info.selectionText || "",
    menuItemId: info.menuItemId,
    pageUrl: info.pageUrl || "",
  };

  // If text was selected, prefill the chat with context
  if (info.selectionText) {
    payload.prefill = `About this: "${info.selectionText.slice(0, 300)}"`;
  }

  try {
    await chrome.tabs.sendMessage(tab.id, payload);
  } catch (e) {
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
      await chrome.tabs.sendMessage(tab.id, payload);
    } catch (injectErr) {
      console.warn("Cannot inject content script on this page:", injectErr.message);
    }
  }
});

// ===== Message Listener =====
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_COACHING_PLAN" || message.type === "PLAN_STEPS") {
    const sessionId = "session_" + Date.now();
    enableAutoScribe(sessionId, sender?.tab?.id);
    planSteps(message.goal || message.payload?.goal, message.payload?.domData || message.domData)
      .then(sendResponse)
      .catch(err => sendResponse({ error: err.message }));
    return true;
  }

  if (message.type === "CHECK_VERSION") {
    const manifest = chrome.runtime.getManifest();
    sendResponse({ latestVersion: manifest.version });
    return false;
  }

  if (message.type === "CHAT_MESSAGE") {
    handleChatMessage(message.payload)
      .then(sendResponse)
      .catch(err => sendResponse({ error: err.message }));
    return true;
  }

  if (message.type === "SOCIAL_DRAFT") {
    handleSocialDraft(message.payload)
      .then(sendResponse)
      .catch(err => sendResponse({ error: err.message }));
    return true;
  }

  if (message.type === "LOG_SESSION") {
    // Auto-disable Scribe when session ends (if it was auto-started)
    disableAutoScribe(sender?.tab?.id);
    logSession(message.data || message.payload)
      .then(sendResponse)
      .catch(err => sendResponse({ error: err.message }));
    return true;
  }

  // Explicit session end (stop button in guidance panel)
  if (message.type === "END_SESSION" || message.type === "STOP_GUIDANCE") {
    disableAutoScribe(sender?.tab?.id);
    sendResponse({ ok: true });
    return false;
  }

  if (message.type === "GENERATE_REPORT") {
    generateReport(message.payload)
      .then(sendResponse)
      .catch(err => sendResponse({ error: err.message }));
    return true;
  }

  if (message.type === "OPEN_PANEL") {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (tabs[0]?.id) {
        try { await chrome.tabs.sendMessage(tabs[0].id, { type: "OPEN_CHAT_PANEL" }); } catch (e) {}
      }
    });
    return false;
  }

  // ===== Passive Scribe Toggle =====
  if (message.type === "TOGGLE_SCRIBE") {
    const enabled = message.enabled;
    chrome.storage.local.set({ scribe_enabled: enabled });
    if (enabled) {
      startScribeFlushTimer();
      // Inject content script into current active tab and enable scribe
      chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
        for (const tab of tabs) {
          if (tab.id && tab.url && !tab.url.startsWith("chrome://")) {
            try {
              await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
            } catch (e) { /* already injected or restricted page */ }
            try { await chrome.tabs.sendMessage(tab.id, { type: "SCRIBE_MODE", enabled: true }); } catch (e) {}
          }
        }
      });
    } else {
      flushScribeBuffer();
      stopScribeFlushTimer();
      // Send disable to active tab only
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        for (const tab of tabs) {
          if (tab.id) {
            try { chrome.tabs.sendMessage(tab.id, { type: "SCRIBE_MODE", enabled: false }); } catch (e) {}
          }
        }
      });
    }
    sendResponse({ ok: true, scribe_enabled: enabled });
    return false;
  }

  if (message.type === "GET_SCRIBE_STATUS") {
    chrome.storage.local.get("scribe_enabled", (result) => {
      sendResponse({ scribe_enabled: !!result.scribe_enabled, buffer_size: scribeBuffer.length });
    });
    return true;
  }

  if (message.type === "GET_PAGE_CONTEXT" || message.type === "GET_STRUCTURED_CONTEXT") {
    (async () => {
      try {
        let tabId = message.tabId;
        if (!tabId) {
          const [t] = await chrome.tabs.query({ active: true, currentWindow: true });
          tabId = t?.id;
        }
        if (!tabId) {
          sendResponse({ error: "No active tab" });
          return;
        }
        const context = await fetchStructuredPageContextForTab(tabId);
        let dom = null;
        try {
          dom = await fetchDomSnapshotForTab(tabId);
        } catch (_) {
          /* dom is optional for dashboards that only need structured context */
        }
        sendResponse({ context, dom });
      } catch (e) {
        sendResponse({ error: String(e?.message || e) || "Content script not available" });
      }
    })();
    return true;
  }

  if (message.type === "SCRIBE_OBSERVATION") {
    const raw = message.observation && typeof message.observation === "object" ? message.observation : {};
    scribeBuffer.push({
      ...raw,
      source_app: raw.source_app || SCRIBE_SOURCE_APP,
    });
    if (scribeBuffer.length >= 50) flushScribeBuffer();
    sendResponse({ buffered: scribeBuffer.length });
    return false;
  }

  if (message.type === "GET_TASK_PROFILES") {
    if (profilesCache && Date.now() - profilesCacheTime < 300000) {
      sendResponse({ profiles: profilesCache });
      return false;
    }
    (async () => {
      try {
        const r = await authFetch(`${API_BASE}/bridge-memory`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "get_task_profiles" }),
        });
        const data = await r.json();
        profilesCache = data.profiles || [];
        profilesCacheTime = Date.now();
        sendResponse({ profiles: profilesCache });
      } catch { sendResponse({ profiles: profilesCache || [] }); }
    })();
    return true;
  }

  if (message.type === "PROFILE_TRIGGERED") {
    for (const id of (message.profile_ids || [])) {
      authFetch(`${API_BASE}/bridge-memory`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "increment_trigger", profile_id: id }),
      }).catch(() => {});
    }
    sendResponse({ ok: true });
    return false;
  }

  if (message.type === "HIGHLIGHT_ELEMENT") {
    highlightFromExternal(message).then(sendResponse).catch(err => sendResponse({ error: err.message }));
    return true;
  }

  if (message.type === "CLEAR_HIGHLIGHTS") {
    clearHighlightsOnActiveTab().then(sendResponse).catch(err => sendResponse({ error: err.message }));
    return true;
  }

  if (message.type === "COPILOT_HANDSHAKE") {
    chrome.storage.local.set({ copilotEnabled: true, glassai_is_primary_observer: true });
    sendResponse({ primary: "glassai", acknowledged: true });
    return false;
  }

  if (message.type === "GET_VERSION") {
    sendResponse({ version: chrome.runtime.getManifest().version });
    return false;
  }

  // ===== Universal Form Intelligence =====
  if (message.type === "POPULATE_FORM") {
    (async () => {
      try {
        const resp = await authFetch(`${API_BASE}/populate-form`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(message.payload),
        });
        if (!resp.ok) {
          const status = resp.status;
          const errData = await resp.json().catch(() => ({}));
          sendResponse({
            error: errData.error || `API error: ${status}`,
            authRequired: !!errData.authRequired || status === 401,
          });
          return;
        }
        const data = await resp.json();
        sendResponse(data);
      } catch (e) {
        sendResponse({ error: e.message || "Form population failed" });
      }
    })();
    return true;
  }
});

// ===== Restore scribe timer on startup =====
chrome.storage.local.get("scribe_enabled", (result) => {
  if (result.scribe_enabled) startScribeFlushTimer();
});

// ===== On-demand injection: inject content script when Scribe is active and user switches tabs =====
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  const { scribe_enabled } = await chrome.storage.local.get("scribe_enabled");
  if (!scribe_enabled) return;
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (tab.url && !tab.url.startsWith("chrome://") && !tab.url.startsWith("chrome-extension://")) {
      await chrome.scripting.executeScript({ target: { tabId: activeInfo.tabId }, files: ["content.js"] });
      await chrome.tabs.sendMessage(activeInfo.tabId, { type: "SCRIBE_MODE", enabled: true });
    }
  } catch (e) { /* restricted page */ }
});

// ===== Active Guidance Session Tracking =====
// Track which tabs have active guidance sessions so we can auto-resume on navigation
let activeGuidanceTabs = new Set();

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.type === "GUIDANCE_SESSION_ACTIVE" && sender?.tab?.id) {
    activeGuidanceTabs.add(sender.tab.id);
  }
  if ((message.type === "GUIDANCE_SESSION_ENDED" || message.type === "STOP_GUIDANCE" || message.type === "END_SESSION") && sender?.tab?.id) {
    activeGuidanceTabs.delete(sender.tab.id);
  }
});

// Clean up on tab close
chrome.tabs.onRemoved.addListener((tabId) => {
  activeGuidanceTabs.delete(tabId);
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
  if (changeInfo.status !== "complete") return;
  
  try {
    const tab = await chrome.tabs.get(tabId);
    if (!tab.url || tab.url.startsWith("chrome://") || tab.url.startsWith("chrome-extension://")) return;
    
    // Always re-inject if there's an active guidance session for this tab
    const hasActiveSession = activeGuidanceTabs.has(tabId);
    
    // Also check chrome.storage.local for persisted session (matches content.js SESSION_KEY)
    const sessionResult = await chrome.storage.local.get("glassai_session");
    const persisted = sessionResult?.glassai_session;
    const isFresh = Date.now() - (persisted?.savedAt || 0) < 2 * 60 * 60 * 1000;
    const hasContext = !!(
      persisted?.goal ||
      (Array.isArray(persisted?.steps) && persisted.steps.length > 0) ||
      (Array.isArray(persisted?.chatMessages) && persisted.chatMessages.length > 0)
    );
    const hasPersistedSession = isFresh && hasContext;
    
    if (hasActiveSession || hasPersistedSession) {
      await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
      // Send resume signal — content script will auto-open panel with restored state
      setTimeout(async () => {
        try {
          await chrome.tabs.sendMessage(tabId, { type: "RESUME_SESSION" });
        } catch (e) { /* content script not ready */ }
      }, 500);
    }
    
    // Also handle Scribe
    const { scribe_enabled } = await chrome.storage.local.get("scribe_enabled");
    if (scribe_enabled) {
      await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
      await chrome.tabs.sendMessage(tabId, { type: "SCRIBE_MODE", enabled: true });
    }

    void checkSwarmTriggers(tabId, tab.url);
  } catch (e) { /* restricted page */ }
});

// ===== External Message Listener =====
chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
  console.log(`[Glass AI] External message from ${sender.id}:`, message.type);

  // ===== Extension Auth Tokens from Web App =====
  if (message.type === "EXTENSION_AUTH_TOKENS") {
    chrome.storage.local.set({
      glassai_access_token: message.access_token,
      glassai_refresh_token: "",
      glassai_token_expiry: Date.now() + ((message.expires_in || 3600) * 1000) - 60000,
      glassai_user_email: message.email || "",
      glassai_user_id: message.user_id || "",
      glassai_auth_source: "oauth_bridge",
    }, () => {
      // Forward to popup if open
      chrome.runtime.sendMessage({ type: "EXTENSION_AUTH_TOKENS", ...message, refresh_token: "" }).catch(() => {});
      sendResponse({ ok: true });
    });
    return true;
  }

  if (message.type === "HIGHLIGHT_ELEMENT") {
    highlightFromExternal(message).then(sendResponse).catch(err => sendResponse({ error: err.message }));
    return true;
  }

  if (message.type === "CLEAR_HIGHLIGHTS") {
    clearHighlightsOnActiveTab().then(sendResponse).catch(err => sendResponse({ error: err.message }));
    return true;
  }

  if (message.type === "COPILOT_HANDSHAKE") {
    chrome.storage.local.set({ copilotEnabled: true, copilot_extension_id: sender.id, glassai_is_primary_observer: true });
    sendResponse({ primary: "glassai", acknowledged: true, capabilities: ["highlight", "dom_extract", "entity_capture", "intent_signal"] });
    return false;
  }

  if (message.type === "GET_PAGE_CONTEXT") {
    getPageContextFromActiveTab().then(sendResponse).catch(err => sendResponse({ error: err.message }));
    return true;
  }

  if (message.type === "GET_VERSION") {
    sendResponse({ version: chrome.runtime.getManifest().version });
    return false;
  }

  sendResponse({ error: "Unknown message type" });
  return false;
});

// ===== Highlight Helpers =====
async function highlightFromExternal({ selector, selectors, text, label, description }) {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tabs[0]?.id) throw new Error("No active tab");

  const targets = [];
  if (selectors && Array.isArray(selectors)) {
    for (const s of selectors) {
      targets.push({ selector: s.selector, text: s.text || "", label: s.label || "", description: s.description || "" });
    }
  } else {
    targets.push({ selector: selector || "", text: text || "", label: label || "Highlighted Element", description: description || "" });
  }

  try {
    await chrome.tabs.sendMessage(tabs[0].id, { type: "SHOW_HIGHLIGHTS", targets });
  } catch (e) {
    await chrome.scripting.executeScript({ target: { tabId: tabs[0].id }, files: ["content.js"] });
    await chrome.tabs.sendMessage(tabs[0].id, { type: "SHOW_HIGHLIGHTS", targets });
  }

  return { ok: true, highlighted: targets.length };
}

async function clearHighlightsOnActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tabs[0]?.id) return { ok: false };
  try { await chrome.tabs.sendMessage(tabs[0].id, { type: "CLEAR_HIGHLIGHTS" }); } catch (e) {}
  return { ok: true };
}

async function fetchStructuredPageContextForTab(tabId) {
  try {
    return await chrome.tabs.sendMessage(tabId, { type: "EXTRACT_CONTEXT" });
  } catch {
    await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
    return await chrome.tabs.sendMessage(tabId, { type: "EXTRACT_CONTEXT" });
  }
}

async function fetchDomSnapshotForTab(tabId) {
  try {
    return await chrome.tabs.sendMessage(tabId, { type: "EXTRACT_DOM" });
  } catch {
    await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
    return await chrome.tabs.sendMessage(tabId, { type: "EXTRACT_DOM" });
  }
}

async function getPageContextFromActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tabs[0]?.id) throw new Error("No active tab");
  const tabId = tabs[0].id;
  const context = await fetchStructuredPageContextForTab(tabId);
  let dom = null;
  try {
    dom = await fetchDomSnapshotForTab(tabId);
  } catch (_) {}
  return { context, dom };
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes.swarm_triggers_enabled) return;
  if (!changes.swarm_triggers_enabled.newValue) {
    chrome.action.setBadgeText({ text: "" }).catch(() => {});
  }
});

// ===== Chat Message Handler =====
async function handleChatMessage({ messages, pageContext, guidanceContext }) {
  const payload = {
    mode: "chat",
    messages: messages || [],
    goal: messages?.[messages.length - 1]?.content || "",
  };

  if (pageContext) {
    let systemPrompt = `You are Glass AI, a Universal Task Engine that helps users accomplish tasks on any website. You are currently on: ${pageContext.url} (${pageContext.title}). Available interactive elements on this page: ${JSON.stringify(pageContext.elements?.slice(0, 30))}.`;

    // If there's an active walkthrough, inject that context so AI continues guidance
    if (guidanceContext?.activeGoal) {
      systemPrompt += `\n\nIMPORTANT: The user is in an ACTIVE WALKTHROUGH session. Their goal is: "${guidanceContext.activeGoal}".`;
      if (guidanceContext.steps?.length > 0) {
        const stepsDesc = guidanceContext.steps.map(s => 
          `${s.index + 1}. ${s.completed ? '✅' : s.current ? '👉' : '⬜'} ${s.description}`
        ).join('\n');
        systemPrompt += `\n\nWalkthrough progress (step ${(guidanceContext.currentStepIndex || 0) + 1} of ${guidanceContext.totalSteps}):\n${stepsDesc}`;
        systemPrompt += `\n\nWhen the user asks "now what", "next", "continue", or similar — give them the NEXT specific action in this walkthrough. Do NOT restart or give generic page advice. Continue from where they left off.`;
      } else {
        systemPrompt += `\nContinue guiding them toward this goal. Give the single next action to take on this page.`;
      }
    } else {
      systemPrompt += ` If the user asks for guidance on this page, provide step-by-step instructions referencing specific elements. For general questions, respond conversationally and helpfully.`;
    }

    payload.systemPrompt = systemPrompt;
  }

  const resp = await authFetch(`${API_BASE}/plan-steps`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!resp.ok) {
    const status = resp.status;
    if (status === 401) {
      const errData = await resp.json().catch(() => ({}));
      return { error: errData.error || "Not authenticated. Please log in via the Glass AI extension popup.", authRequired: true };
    }
    if (status === 429) return { error: "Rate limit exceeded. Please try again in a moment." };
    if (status === 402) return { error: "AI credits exhausted. Please add credits to continue." };
    throw new Error(`API error: ${status}`);
  }

  const data = await resp.json();

  try {
    await authFetch(`${API_BASE}/log-session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: pageContext?.url || "chat",
        title: pageContext?.title || "Chat session",
        goal: messages?.[messages.length - 1]?.content || "",
        steps: messages,
        completedSteps: messages.length,
        totalSteps: messages.length,
        result: "chat",
      }),
    });
  } catch (e) {
    console.warn("Failed to persist chat session:", e);
  }

  return data;
}

// ===== Social Draft Handler =====
const CLOUD_API_BASE = "https://mmgooizxfzrexioyzqvl.supabase.co/functions/v1";
const CLOUD_API_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1tZ29vaXp4ZnpyZXhpb3l6cXZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM1ODUzMzksImV4cCI6MjA4OTE2MTMzOX0.Wqjwg2aY5TLSkJjguDSpXprn9oyI0PeC4TlzKVaEViE";

async function handleSocialDraft({ platform, source_url, source_text, user_angle }) {
  const token = await getAuthToken();
  if (!token) {
    triggerAutoReauth();
    return { error: "Not authenticated. Please log in.", authRequired: true };
  }

  const resp = await fetch(`${CLOUD_API_BASE}/social-draft`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
      "apikey": CLOUD_API_KEY,
    },
    body: JSON.stringify({ platform, source_url, source_text, user_angle }),
  });

  if (!resp.ok) {
    if (resp.status === 401) {
      return { error: "Not authenticated.", authRequired: true };
    }
    const errText = await resp.text().catch(() => "Unknown error");
    throw new Error(`Social draft error: ${resp.status} - ${errText}`);
  }

  return await resp.json();
}

// ===== Plan Steps =====
async function planSteps(goal, domData) {
  const payload = domData
    ? { goal, domData, mode: "navigate" }
    : { goal, url: "", title: "", elements: [], mode: "coach" };

  const resp = await authFetch(`${API_BASE}/plan-steps`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) {
    if (resp.status === 401) {
      const errData = await resp.json().catch(() => ({}));
      return { error: errData.error || "Not authenticated. Please log in via the Glass AI extension popup.", authRequired: true };
    }
    throw new Error(`API error: ${resp.status}`);
  }
  const data = await resp.json();

  const validated = await watchdogValidate(goal, data);
  return { success: true, plan: validated.plan || validated };
}

// ===== Light Multi-Agent Watchdog =====
async function watchdogValidate(goal, plan) {
  try {
    const steps = plan?.plan?.steps || plan?.steps || [];
    if (steps.length === 0) return plan;

    const stepsText = steps.map((s, i) =>
      `${i + 1}. ${s.instruction || s.description || ""} → target: "${s.targetSelector || s.targetText || ""}"`
    ).join("\n");

    const resp = await authFetch(`${API_BASE}/plan-steps`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "watchdog", goal, stepsToValidate: stepsText }),
    });

    if (!resp.ok) {
      console.warn("[Watchdog] Validation failed, using unvalidated plan");
      return plan;
    }

    const result = await resp.json();

    if (result.issues && result.issues.length > 0) {
      console.log(`[Watchdog] Found ${result.issues.length} issue(s):`, result.issues);
      for (const issue of result.issues) {
        const stepIdx = issue.stepNumber - 1;
        if (steps[stepIdx]) {
          steps[stepIdx]._watchdogWarning = issue.concern;
          steps[stepIdx].confidence = Math.min(steps[stepIdx].confidence || 100, issue.confidence || 50);
        }
      }
    } else {
      console.log("[Watchdog] All steps validated ✓");
    }

    return plan;
  } catch (e) {
    console.warn("[Watchdog] Error during validation:", e);
    return plan;
  }
}

// ===== Log Session =====
async function logSession(payload) {
  const { sessions = [] } = await chrome.storage.local.get("sessions");
  sessions.push({ ...payload, timestamp: new Date().toISOString() });
  await chrome.storage.local.set({ sessions });

  try {
    await authFetch(`${API_BASE}/log-session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (e) {
    console.warn("Failed to log to backend, saved locally:", e);
  }

  return { success: true };
}

// ===== Generate Report =====
async function generateReport(payload) {
  const { sessions = [] } = await chrome.storage.local.get("sessions");
  const today = new Date().toISOString().split("T")[0];
  const todaySessions = sessions.filter(s =>
    s.timestamp && s.timestamp.startsWith(today)
  );

  const resp = await authFetch(`${API_BASE}/daily-report`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ date: today, sessions: todaySessions }),
  });
  if (!resp.ok) throw new Error(`API error: ${resp.status}`);
  return resp.json();
}