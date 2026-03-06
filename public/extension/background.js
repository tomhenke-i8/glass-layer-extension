// Glass AI Background Service Worker
// Handles context menus, message routing, API calls, and passive scribe mode

const API_BASE = "%%SUPABASE_URL%%/functions/v1";
const API_KEY = "%%SUPABASE_ANON_KEY%%";

// ===== Scribe State =====
let scribeBuffer = []; // buffered observations waiting to be flushed
const SCRIBE_FLUSH_INTERVAL = 60000; // flush every 60s
let scribeFlushTimer = null;

// ===== Task Profiles Cache =====
let profilesCache = null;
let profilesCacheTime = 0;

function startScribeFlushTimer() {
  if (scribeFlushTimer) return;
  scribeFlushTimer = setInterval(flushScribeBuffer, SCRIBE_FLUSH_INTERVAL);
}

function stopScribeFlushTimer() {
  if (scribeFlushTimer) { clearInterval(scribeFlushTimer); scribeFlushTimer = null; }
}

async function flushScribeBuffer() {
  if (scribeBuffer.length === 0) return;
  const batch = scribeBuffer.splice(0, 100);
  try {
    const resp = await fetch(`${API_BASE}/ingest-scribe`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({ observations: batch }),
    });
    if (!resp.ok) {
      console.warn("[Scribe] Flush failed, re-queuing:", resp.status);
      scribeBuffer.unshift(...batch);
    } else {
      const result = await resp.json();
      console.log(`[Scribe] Flushed ${result.ingested} observations`);
    }
  } catch (e) {
    console.warn("[Scribe] Flush error, re-queuing:", e.message);
    scribeBuffer.unshift(...batch);
  }
}

// ===== Context Menu Setup =====
chrome.runtime.onInstalled.addListener(() => {
  console.log("Glass AI installed");
  chrome.storage.local.set({ glassai_enabled: true });
  chrome.contextMenus.create({
    id: "glassai-ask",
    title: "Chat with Companion",
    contexts: ["all"],
  });

  chrome.contextMenus.create({
    id: "glassai-guide",
    title: "Start Walkthrough",
    contexts: ["page", "frame"],
  });

  chrome.contextMenus.create({
    id: "glassai-selection",
    title: "Ask Companion about '%s'",
    contexts: ["selection"],
  });

  chrome.contextMenus.create({
    id: "glassai-save-followup",
    title: "Save to Second Brain for Follow-up",
    contexts: ["selection"],
  });
});

// ===== Extension Icon Click — open floating panel on page =====
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab?.id) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "OPEN_CHAT_PANEL" });
  } catch (e) {
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"],
      });
      await chrome.tabs.sendMessage(tab.id, { type: "OPEN_CHAT_PANEL" });
    } catch (injectErr) {
      console.warn("Cannot inject on this page:", injectErr.message);
    }
  }
});

// ===== Context Menu Click Handler =====
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab?.id) return;

  // ===== Save to Second Brain for Follow-up =====
  if (info.menuItemId === "glassai-save-followup") {
    const selectedText = info.selectionText || "";
    if (!selectedText.trim()) return;

    const entry = {
      type: "follow_up",
      value: selectedText.trim(),
      label: "Follow-up",
      source_url: info.pageUrl || tab.url || "",
      source_title: tab.title || "",
      domain: (() => { try { return new URL(info.pageUrl || tab.url || "").hostname; } catch { return ""; } })(),
      field_name: "user_saved",
      field_type: "selection",
      embedding_text: `Follow-up: ${selectedText.trim()} (from ${tab.title || "unknown page"})`,
      captured_at: new Date().toISOString(),
    };

    // Save to backend via bridge-memory
    try {
      const resp = await fetch(`${API_BASE}/bridge-memory`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${API_KEY}`,
        },
        body: JSON.stringify({ action: "save_followup", entry }),
      });

      const result = await resp.json();
      // Notify content script to show toast
      try {
        await chrome.tabs.sendMessage(tab.id, {
          type: "SHOW_TOAST",
          message: resp.ok ? "✅ Saved to Second Brain" : "⚠️ Save failed — try again",
          variant: resp.ok ? "success" : "error",
        });
      } catch (e) { /* content script not available */ }

      console.log("[Glass AI] Follow-up saved:", result);
    } catch (err) {
      console.warn("[Glass AI] Follow-up save error:", err);
      try {
        await chrome.tabs.sendMessage(tab.id, {
          type: "SHOW_TOAST",
          message: "⚠️ Offline — saved locally",
          variant: "warning",
        });
      } catch (e) {}

      // Queue in scribe buffer as fallback
      scribeBuffer.push({
        ...entry,
        event_type: "follow_up_queued",
      });
    }
    return;
  }

  const payload = {
    type: "OPEN_CHAT_PANEL",
    selectedText: info.selectionText || "",
    menuItemId: info.menuItemId,
    pageUrl: info.pageUrl || "",
  };

  if (info.menuItemId === "glassai-selection") {
    payload.prefill = `Tell me about: "${info.selectionText}"`;
  } else if (info.menuItemId === "glassai-guide") {
    payload.prefill = "";
    payload.autoGuide = true;
  }

  try {
    await chrome.tabs.sendMessage(tab.id, payload);
  } catch (e) {
    // Content script not injected on this tab (e.g. chrome:// pages) — inject it first
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"],
      });
      await chrome.tabs.sendMessage(tab.id, payload);
    } catch (injectErr) {
      console.warn("Cannot inject content script on this page:", injectErr.message);
    }
  }
});

// ===== Message Listener =====
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_COACHING_PLAN" || message.type === "PLAN_STEPS") {
    planSteps(message.goal || message.payload?.goal, message.payload?.domData || message.domData)
      .then(sendResponse)
      .catch(err => sendResponse({ error: err.message }));
    return true;
  }

  if (message.type === "CHAT_MESSAGE") {
    handleChatMessage(message.payload)
      .then(sendResponse)
      .catch(err => sendResponse({ error: err.message }));
    return true;
  }

  if (message.type === "LOG_SESSION") {
    logSession(message.data || message.payload)
      .then(sendResponse)
      .catch(err => sendResponse({ error: err.message }));
    return true;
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
        try {
          await chrome.tabs.sendMessage(tabs[0].id, { type: "OPEN_CHAT_PANEL" });
        } catch (e) {
          console.warn("Content script not available on this tab:", e.message);
        }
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
      // Notify all tabs to start observing
      chrome.tabs.query({}, (tabs) => {
        for (const tab of tabs) {
          if (tab.id) {
            try { chrome.tabs.sendMessage(tab.id, { type: "SCRIBE_MODE", enabled: true }); } catch (e) {}
          }
        }
      });
    } else {
      flushScribeBuffer(); // flush remaining
      stopScribeFlushTimer();
      chrome.tabs.query({}, (tabs) => {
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

  // ===== Scribe Observation from Content Script =====
  if (message.type === "SCRIBE_OBSERVATION") {
    scribeBuffer.push(message.observation);
    // Auto-flush if buffer is large
    if (scribeBuffer.length >= 50) flushScribeBuffer();
    sendResponse({ buffered: scribeBuffer.length });
    return false;
  }

  // ===== Task Profile Fetching for Content Script =====
  if (message.type === "GET_TASK_PROFILES") {
    // Serve from cache if fresh
    if (profilesCache && Date.now() - profilesCacheTime < 300000) {
      sendResponse({ profiles: profilesCache });
      return false;
    }
    // Fetch from API
    fetch(`${API_BASE}/bridge-memory`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${API_KEY}` },
      body: JSON.stringify({ action: "get_task_profiles" }),
    }).then(r => r.json()).then(data => {
      profilesCache = data.profiles || [];
      profilesCacheTime = Date.now();
      sendResponse({ profiles: profilesCache });
    }).catch(() => sendResponse({ profiles: profilesCache || [] }));
    return true;
  }

  // ===== Profile Trigger Count Update =====
  if (message.type === "PROFILE_TRIGGERED") {
    // Fire-and-forget: increment trigger counts
    for (const id of (message.profile_ids || [])) {
      fetch(`${API_BASE}/bridge-memory`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${API_KEY}` },
        body: JSON.stringify({ action: "increment_trigger", profile_id: id }),
      }).catch(() => {});
    }
    sendResponse({ ok: true });
    return false;
  }

  // ===== Cross-Extension Highlight Protocol =====
  if (message.type === "HIGHLIGHT_ELEMENT") {
    highlightFromExternal(message).then(sendResponse).catch(err => sendResponse({ error: err.message }));
    return true;
  }

  if (message.type === "CLEAR_HIGHLIGHTS") {
    clearHighlightsOnActiveTab().then(sendResponse).catch(err => sendResponse({ error: err.message }));
    return true;
  }

  // ===== Observer Deduplication =====
  if (message.type === "COPILOT_HANDSHAKE") {
    chrome.storage.local.set({ copilotEnabled: true, glassai_is_primary_observer: true });
    console.log("[Glass AI] Handshake: External copilot detected, claiming primary observer");
    sendResponse({ primary: "glassai", acknowledged: true });
    return false;
  }
});

// ===== Restore scribe timer on startup =====
chrome.storage.local.get("scribe_enabled", (result) => {
  if (result.scribe_enabled) startScribeFlushTimer();
});

// ===== External Message Listener (from other extensions) =====
// Allows TeamMate Forge and other extensions to communicate directly
// via chrome.runtime.sendMessage using Glass AI's extension ID
chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
  console.log(`[Glass AI] External message from ${sender.id}:`, message.type);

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
    console.log(`[Glass AI] Handshake with ${sender.id}: Glass AI is primary observer`);
    sendResponse({ primary: "glassai", acknowledged: true, capabilities: ["highlight", "dom_extract", "entity_capture", "intent_signal"] });
    return false;
  }

  if (message.type === "GET_PAGE_CONTEXT") {
    // Let external extensions request current page DOM data through Glass AI
    getPageContextFromActiveTab().then(sendResponse).catch(err => sendResponse({ error: err.message }));
    return true;
  }

  // Unknown external message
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
    // Inject content script first
    await chrome.scripting.executeScript({ target: { tabId: tabs[0].id }, files: ["content.js"] });
    await chrome.tabs.sendMessage(tabs[0].id, { type: "SHOW_HIGHLIGHTS", targets });
  }

  return { ok: true, highlighted: targets.length };
}

async function clearHighlightsOnActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tabs[0]?.id) return { ok: false };
  try {
    await chrome.tabs.sendMessage(tabs[0].id, { type: "CLEAR_HIGHLIGHTS" });
  } catch (e) { /* content script not loaded, nothing to clear */ }
  return { ok: true };
}

async function getPageContextFromActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tabs[0]?.id) throw new Error("No active tab");
  try {
    return await chrome.tabs.sendMessage(tabs[0].id, { type: "EXTRACT_DOM" });
  } catch (e) {
    await chrome.scripting.executeScript({ target: { tabId: tabs[0].id }, files: ["content.js"] });
    return await chrome.tabs.sendMessage(tabs[0].id, { type: "EXTRACT_DOM" });
  }
}

// ===== Chat Message Handler =====
async function handleChatMessage({ messages, pageContext }) {
  const payload = {
    mode: "chat",
    messages: messages || [],
    goal: messages?.[messages.length - 1]?.content || "",
  };

  // If page context is available, include it in the system prompt
  if (pageContext) {
    payload.systemPrompt = `You are Glass AI, a Universal Task Engine that helps users accomplish tasks on any website. You are currently on: ${pageContext.url} (${pageContext.title}). Available interactive elements on this page: ${JSON.stringify(pageContext.elements?.slice(0, 30))}. If the user asks for guidance on this page, provide step-by-step instructions referencing specific elements. For general questions, respond conversationally and helpfully.`;
  }

  const resp = await fetch(`${API_BASE}/plan-steps`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${API_KEY}`,
    },
    body: JSON.stringify(payload),
  });

  if (!resp.ok) {
    const status = resp.status;
    if (status === 429) return { error: "Rate limit exceeded. Please try again in a moment." };
    if (status === 402) return { error: "AI credits exhausted. Please add credits to continue." };
    throw new Error(`API error: ${status}`);
  }
  
  const data = await resp.json();
  
  // Persist to database
  try {
    await fetch(`${API_BASE}/log-session`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEY}`,
      },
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

// ===== Plan Steps =====
async function planSteps(goal, domData) {
  const payload = domData
    ? { goal, domData, mode: "navigate" }
    : { goal, url: "", title: "", elements: [], mode: "coach" };

  const resp = await fetch(`${API_BASE}/plan-steps`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${API_KEY}`,
    },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) throw new Error(`API error: ${resp.status}`);
  const data = await resp.json();

  // Light Watchdog: validate guidance before returning
  const validated = await watchdogValidate(goal, data);
  return { success: true, plan: validated.plan || validated };
}

// ===== Light Multi-Agent Watchdog =====
// Single fast verification call to catch hallucinated guidance before display
// Uses a cheap/fast model to validate the primary agent's output

async function watchdogValidate(goal, plan) {
  try {
    const steps = plan?.plan?.steps || plan?.steps || [];
    if (steps.length === 0) return plan; // nothing to validate

    const stepsText = steps.map((s, i) =>
      `${i + 1}. ${s.instruction || s.description || ""} → target: "${s.targetSelector || s.targetText || ""}"`
    ).join("\n");

    const resp = await fetch(`${API_BASE}/plan-steps`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        mode: "watchdog",
        goal,
        stepsToValidate: stepsText,
      }),
    });

    if (!resp.ok) {
      console.warn("[Watchdog] Validation failed, using unvalidated plan");
      return plan;
    }

    const result = await resp.json();

    // If watchdog flagged issues, annotate steps with warnings
    if (result.issues && result.issues.length > 0) {
      console.log(`[Watchdog] Found ${result.issues.length} issue(s):`, result.issues);
      // Add confidence warnings to flagged steps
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
    return plan; // Fail open — show unvalidated guidance rather than nothing
  }
}

// ===== Log Session =====
async function logSession(payload) {
  const { sessions = [] } = await chrome.storage.local.get("sessions");
  sessions.push({ ...payload, timestamp: new Date().toISOString() });
  await chrome.storage.local.set({ sessions });

  try {
    await fetch(`${API_BASE}/log-session`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEY}`,
      },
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

  const resp = await fetch(`${API_BASE}/daily-report`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({ date: today, sessions: todaySessions }),
  });
  if (!resp.ok) throw new Error(`API error: ${resp.status}`);
  return resp.json();
}
