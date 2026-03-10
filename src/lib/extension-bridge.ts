// Chrome Extension messaging utilities
// Provides a bridge between the React popup UI and the Chrome extension APIs

/* eslint-disable @typescript-eslint/no-explicit-any */
declare const chrome: any;

// Check if we're running as a Chrome extension
export const isChromeExtension = (): boolean => {
  try {
    return typeof chrome !== "undefined" && !!chrome?.runtime?.id;
  } catch {
    return false;
  }
};

// Send message to background script
export async function sendToBackground<T = any>(
  type: string,
  payload?: any
): Promise<T> {
  if (!isChromeExtension()) {
    return mockResponse(type, payload) as T;
  }

  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type, payload }, (response: any) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(response);
      }
    });
  });
}

// Send message to content script in active tab
export async function sendToContentScript<T = any>(
  type: string,
  payload?: any
): Promise<T> {
  if (!isChromeExtension()) {
    return mockResponse(type, payload) as T;
  }

  return new Promise((resolve, reject) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs: any[]) => {
      if (!tabs[0]?.id) {
        reject(new Error("No active tab found"));
        return;
      }
      chrome.tabs.sendMessage(tabs[0].id, { type, payload }, (response: any) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  });
}

// Open the floating chat panel on the active tab
export async function openChatPanel(options?: { selectedText?: string; prefill?: string }) {
  return sendToContentScript("OPEN_CHAT_PANEL", options);
}

// Get DOM context from the active tab
export async function getDOMContext() {
  return sendToContentScript("GET_DOM_CONTEXT");
}

// Start a guidance session
export async function startGuidance(query: string) {
  const domContext = await getDOMContext();
  return sendToBackground("START_GUIDANCE", {
    query,
    domContext,
    url: domContext?.context?.url || "",
  });
}

// Get active session
export async function getActiveSession() {
  return sendToBackground("GET_SESSION");
}

// End session
export async function endSession() {
  return sendToBackground("END_SESSION");
}

// Show visual highlights on the active tab via the extension content script
export async function showHighlightsViaExtension(
  targets: Array<{ text?: string; selector?: string; label: string; description?: string }>
): Promise<{ ok: boolean }> {
  return sendToContentScript("SHOW_HIGHLIGHTS", { targets });
}

// Clear highlights on the active tab
export async function clearHighlightsViaExtension(): Promise<{ ok: boolean }> {
  return sendToContentScript("CLEAR_HIGHLIGHTS");
}

// ===== Agent Action Dispatch =====
// Send active DOM manipulation commands to the extension content script

export async function agentAction(
  action: "click" | "type" | "navigate" | "screenshot" | "assert" | "extract",
  params?: Record<string, unknown>
): Promise<{ success: boolean; error?: string; [key: string]: unknown }> {
  return sendToContentScript("AGENT_ACTION", { action, params });
}

// Get session history from storage
export async function getSessionHistory(): Promise<any[]> {
  if (!isChromeExtension()) return getMockSessions();
  
  return new Promise((resolve) => {
    chrome.storage.local.get("sessionHistory", (result: any) => {
      resolve(result.sessionHistory || []);
    });
  });
}

// Mock responses for web preview mode
function mockResponse(type: string, _payload?: any): any {
  switch (type) {
    case "GET_DOM_CONTEXT":
      return {
        context: {
          title: "Demo Page",
          url: "https://example.com/settings",
          domain: "example.com",
          headings: [{ level: "H1", text: "Settings" }],
          forms: [],
          modals: 0,
        },
        elements: [
          { tag: "button", text: "Change Password", cssSelector: ".btn-password", role: "button" },
          { tag: "a", text: "Security", cssSelector: "nav a.security", role: "link" },
          { tag: "input", text: "", placeholder: "Current password", cssSelector: "#current-password" },
        ],
      };
    case "GET_SESSION":
      return { session: null };
    case "START_GUIDANCE":
      return {
        success: true,
        session: {
          id: "mock-1",
          query: "Change password",
          steps: [
            { instruction: "Navigate to Settings → Security", selector: "nav a.security", targetText: "Security", status: "done" },
            { instruction: 'Click "Change password"', selector: ".btn-password", targetText: "Change Password", status: "active" },
            { instruction: "Enter your current password", selector: "#current-password", placeholder: "Current password", status: "pending" },
          ],
          currentStep: 1,
          status: "active",
        },
      };
    default:
      return { success: true };
  }
}

function getMockSessions() {
  return [
    { id: "1", query: "Change password on GitHub", site: "github.com", status: "completed", steps: Array(5), startTime: Date.now() - 150000, endTime: Date.now() - 120000 },
    { id: "2", query: "Export data from Google Sheets", site: "sheets.google.com", status: "completed", steps: Array(4), startTime: Date.now() - 300000, endTime: Date.now() - 195000 },
  ];
}
