// UniCoach Background Service Worker
// Handles context menus, message routing, and API calls

const API_BASE = "%%SUPABASE_URL%%/functions/v1";
const API_KEY = "%%SUPABASE_ANON_KEY%%";

// ===== Context Menu Setup =====
chrome.runtime.onInstalled.addListener(() => {
  console.log("UniCoach installed");
  chrome.storage.local.set({ unicoach_enabled: true });

  // Create right-click context menu
  chrome.contextMenus.create({
    id: "unicoach-ask",
    title: "Ask UniCoach AI",
    contexts: ["all"],
  });

  chrome.contextMenus.create({
    id: "unicoach-guide",
    title: "Guide me on this page",
    contexts: ["page", "frame"],
  });

  chrome.contextMenus.create({
    id: "unicoach-selection",
    title: "Ask UniCoach about '%s'",
    contexts: ["selection"],
  });
});

// ===== Context Menu Click Handler =====
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab?.id) return;

  const payload = {
    type: "OPEN_CHAT_PANEL",
    selectedText: info.selectionText || "",
    menuItemId: info.menuItemId,
    pageUrl: info.pageUrl || "",
  };

  // If selection context, pre-fill chat with selected text
  if (info.menuItemId === "unicoach-selection") {
    payload.prefill = `Tell me about: "${info.selectionText}"`;
  } else if (info.menuItemId === "unicoach-guide") {
    payload.prefill = "";
    payload.autoGuide = true;
  }

  chrome.tabs.sendMessage(tab.id, payload);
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
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: "OPEN_CHAT_PANEL" });
      }
    });
    return false;
  }
});

// ===== Chat Message Handler =====
async function handleChatMessage({ messages, pageContext }) {
  const systemPrompt = pageContext
    ? `You are UniCoach, a Universal Task Engine that helps users accomplish tasks on any website. You are currently on: ${pageContext.url} (${pageContext.title}). Available elements on this page: ${JSON.stringify(pageContext.elements?.slice(0, 30))}. If the user asks for guidance on this page, respond with a structured plan. For general questions, respond conversationally.`
    : `You are UniCoach, a Universal Task Engine. You help users with any question or task. Be concise, helpful, and actionable.`;

  const resp = await fetch(`${API_BASE}/plan-steps`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      goal: messages[messages.length - 1]?.content || "",
      mode: "chat",
      messages,
      systemPrompt,
    }),
  });

  if (!resp.ok) throw new Error(`API error: ${resp.status}`);
  return resp.json();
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
