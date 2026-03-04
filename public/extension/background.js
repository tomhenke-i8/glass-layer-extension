// Glass AI Background Service Worker
// Handles context menus, message routing, and API calls

const API_BASE = "%%SUPABASE_URL%%/functions/v1";
const API_KEY = "%%SUPABASE_ANON_KEY%%";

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
});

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
  return { success: true, plan: data.plan || data };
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
