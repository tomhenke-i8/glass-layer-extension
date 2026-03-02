// UniCoach Background Service Worker

// API Configuration - UPDATE THIS to your deployed backend URL
const API_BASE = "%%SUPABASE_URL%%/functions/v1";
const API_KEY = "%%SUPABASE_ANON_KEY%%";

// Listen for messages from popup and content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "PLAN_STEPS") {
    planSteps(message.payload).then(sendResponse).catch(err => sendResponse({ error: err.message }));
    return true; // async
  }

  if (message.type === "LOG_SESSION") {
    logSession(message.payload).then(sendResponse).catch(err => sendResponse({ error: err.message }));
    return true;
  }

  if (message.type === "GENERATE_REPORT") {
    generateReport(message.payload).then(sendResponse).catch(err => sendResponse({ error: err.message }));
    return true;
  }
});

async function planSteps(payload) {
  const resp = await fetch(`${API_BASE}/plan-steps`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${API_KEY}`,
    },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) throw new Error(`API error: ${resp.status}`);
  return resp.json();
}

async function logSession(payload) {
  // Store locally first
  const { sessions = [] } = await chrome.storage.local.get("sessions");
  sessions.push({ ...payload, timestamp: new Date().toISOString() });
  await chrome.storage.local.set({ sessions });

  // Also send to backend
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
  // Get local sessions for today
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
