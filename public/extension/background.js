// UniCoach Background Service Worker

// API Configuration — set these to your deployed backend
const API_BASE = "%%SUPABASE_URL%%/functions/v1";
const API_KEY = "%%SUPABASE_ANON_KEY%%";

chrome.runtime.onInstalled.addListener(() => {
  console.log("UniCoach installed");
  chrome.storage.local.set({ unicoach_enabled: true });
});

// Listen for messages from content script or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_COACHING_PLAN" || message.type === "PLAN_STEPS") {
    planSteps(message.goal || message.payload?.goal, message.payload?.domData || message.domData)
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
    // Forward to content script on active tab
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: "OPEN_PANEL" });
      }
    });
    return false;
  }
});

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
