// Glass AI Content Script — Glass Layer Engine
// Shadow DOM isolated overlay with chat panel, visual guidance, and context menu support

(function () {
  "use strict";

  // Guard against double-injection
  if (window.__glassai_content_loaded) return;
  window.__glassai_content_loaded = true;


  // ===== State =====
  let shadowHost = null;
  let shadowRoot = null;
  let currentStepIndex = 0;
  let steps = [];
  let chatPanel = null;
  let chatMessages = [];
  let isMinimized = false;
  let isDragging = false;
  let dragOffset = { x: 0, y: 0 };
  let panelPos = { x: -1, y: -1 }; // -1 = use default
  let unreadCount = 0;
  let fontSize = 14; // base font size in px
  let guidanceStepTotal = 0; // for progress bar
  const FONT_MIN = 11;
  const FONT_MAX = 22;
  const FONT_STEP = 1;

  const RAW_APP_URL = "%%DASHBOARD_URL%%";
  const APP_URL = RAW_APP_URL.startsWith("%%") ? "https://glassai.dev" : RAW_APP_URL;
  const APP_HOST = (() => { try { return new URL(APP_URL).hostname; } catch { return "glassai.dev"; } })();
  const EXTENSION_ID = chrome?.runtime?.id || "";
  function getExtensionAuthUrl(autoReauth = false) {
    const params = new URLSearchParams({ extension_login: "true" });
    if (autoReauth) params.set("auto_reauth", "true");
    if (EXTENSION_ID) params.set("ext_id", EXTENSION_ID);
    return `${APP_URL}/auth?${params.toString()}`;
  }

  // ===== Step Execution Engine State =====
  let executionActive = false;
  let executionObserver = null;  // MutationObserver for DOM changes
  let executionClickHandler = null;
  let executionTimeout = null;
  let pendingReanalysis = false;

  // ===== P1: Session Continuity State =====
  const SESSION_KEY = "glassai_session";
  const HISTORY_KEY = "glassai_session_history";
  const MAX_HISTORY = 10;

  function inferGoalFromSteps(stepList = []) {
    if (!Array.isArray(stepList) || stepList.length === 0) return "";
    const seed = stepList.find((s) => s?.description || s?.instruction);
    return (seed?.description || seed?.instruction || "").trim().slice(0, 200);
  }

  function inferGoalFromState(state) {
    if (!state) return "";
    if (typeof state.goal === "string" && state.goal.trim()) return state.goal.trim();
    const lastUser = Array.isArray(state.chatMessages)
      ? [...state.chatMessages].reverse().find((m) => m?.role === "user" && m?.content)
      : null;
    if (lastUser?.content) return String(lastUser.content).trim().slice(0, 200);
    return inferGoalFromSteps(state.steps);
  }

  function hasRecoverableSession(state) {
    if (!state) return false;
    const hasGoal = !!inferGoalFromState(state);
    const hasSteps = Array.isArray(state.steps) && state.steps.length > 0;
    const hasMessages = Array.isArray(state.chatMessages) && state.chatMessages.length > 0;
    return hasGoal || hasSteps || hasMessages;
  }

  function buildSessionSnapshot() {
    const inferredGoal = inferGoalFromState({
      goal: window.__glassai_goal || reactiveGoal || "",
      chatMessages,
      steps,
    });

    return {
      goal: inferredGoal,
      steps,
      currentStepIndex,
      chatMessages: chatMessages.slice(-50),
      url: window.location.href,
      title: document.title,
      savedAt: Date.now(),
      executionActive,
      reactiveActive: !!reactiveGoal,
    };
  }

  async function saveSessionState() {
    try {
      const state = buildSessionSnapshot();
      if (!hasRecoverableSession(state)) return;
      // Content scripts can't use chrome.storage.session — use local instead
      await chrome.storage.local.set({ [SESSION_KEY]: state });
      chrome.runtime.sendMessage({ type: "GUIDANCE_SESSION_ACTIVE" }).catch(() => {});
    } catch (e) {
      // Silently ignore — storage may not be available in all contexts
    }
  }

  async function loadSessionState() {
    try {
      const result = await chrome.storage.local.get(SESSION_KEY);
      const state = result[SESSION_KEY];
      if (!state) return null;
      if (Date.now() - state.savedAt > 2 * 60 * 60 * 1000) {
        await chrome.storage.local.remove(SESSION_KEY);
        return null;
      }
      return state;
    } catch (e) {
      return null;
    }
  }

  async function clearSessionState() {
    try { await chrome.storage.local.remove(SESSION_KEY); } catch (e) {}
    chrome.runtime.sendMessage({ type: "GUIDANCE_SESSION_ENDED" }).catch(() => {});
  }

  // Save session before page unload so it persists across navigations
  window.addEventListener("pagehide", () => {
    try {
      const state = buildSessionSnapshot();
      if (hasRecoverableSession(state)) {
        // Use synchronous-ish storage write via chrome.storage.local
        chrome.storage.local.set({ [SESSION_KEY]: state });
        chrome.runtime.sendMessage({ type: "GUIDANCE_SESSION_ACTIVE" }).catch(() => {});
      }
    } catch (e) { /* ignore */ }
  });


  async function saveSessionToHistory(goal, messageCount, stepCount) {
    try {
      const result = await chrome.storage.local.get(HISTORY_KEY);
      const history = result[HISTORY_KEY] || [];
      
      // Don't save empty or duplicate recent entries
      if (!goal || (history.length > 0 && history[0].goal === goal && Date.now() - history[0].endedAt < 60000)) return;
      
      history.unshift({
        goal: goal,
        messageCount: messageCount,
        stepCount: stepCount,
        url: window.location.href,
        title: document.title,
        endedAt: Date.now(),
        id: Date.now().toString(36),
      });
      
      // Keep only last N entries
      await chrome.storage.local.set({ [HISTORY_KEY]: history.slice(0, MAX_HISTORY) });
    } catch (e) {
      console.warn("[Glass AI] Failed to save session history:", e);
    }
  }

  async function getSessionHistory() {
    try {
      const result = await chrome.storage.local.get(HISTORY_KEY);
      return (result[HISTORY_KEY] || []).slice(0, MAX_HISTORY);
    } catch (e) {
      return [];
    }
  }

  // ===== Reactive Continuation State =====
  let reactiveWatcher = null;       // interval/observer for watching user actions
  let lastKnownUrl = window.location.href;
  let reactiveGoal = "";            // the original goal for continuation
  let reactivePanel = null;         // reference to chat panel for auto-continuation

  // ===== Social Draft Context State =====
  let activeSocialContext = null;
  let socialLauncher = null;
  let autoLoginLastOpenedAt = 0;

  // ===== Constants =====
  const ACCENT = "#3B82F6";
  const ACCENT_RGB = "59, 130, 246";
  const SUCCESS = "#10B981";
  const WARNING = "#F59E0B";
  const ERROR = "#EF4444";
  const PANEL_W = 360;
  const PANEL_H = 340;
  const MIN_PILL_SIZE = 56;
  const SNAP_THRESHOLD = 40;
  let hostIsLight = false;

  // Detect host page theme
  function detectHostTheme() {
    const bg = window.getComputedStyle(document.body).backgroundColor;
    if (!bg || bg === 'transparent') return;
    const match = bg.match(/\d+/g);
    if (match && match.length >= 3) {
      const [r, g, b] = match.map(Number);
      const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      hostIsLight = luminance > 0.6;
    }
  }

  // ===== Shadow DOM Setup =====
  function ensureShadowHost() {
    // If shadowHost exists but was detached from the DOM, reset it
    if (shadowHost && !shadowHost.isConnected) {
      shadowHost = null;
      shadowRoot = null;
    }
    if (shadowHost) return shadowRoot;
    shadowHost = document.createElement("div");
    shadowHost.id = "glassai-shadow-host";
    shadowHost.style.cssText = "position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;pointer-events:none;";
    document.documentElement.appendChild(shadowHost);
    shadowRoot = shadowHost.attachShadow({ mode: "closed" });

    const style = document.createElement("style");
    style.textContent = getStyles();
    shadowRoot.appendChild(style);
    return shadowRoot;
  }

  // ===== Master Stylesheet =====
  function getStyles() {
    return `
      /* ===== Reset ===== */
      *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

      /* ===== Chat Panel ===== */
      .uc-panel {
        position: fixed;
        width: ${PANEL_W}px;
        height: ${PANEL_H}px;
        min-width: 300px;
        min-height: 280px;
        max-width: 90vw;
        max-height: 85vh;
        border-radius: 24px;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        pointer-events: auto;
        z-index: 2147483647;
        background: rgba(12, 14, 20, 0.92);
        backdrop-filter: blur(32px) saturate(1.5);
        -webkit-backdrop-filter: blur(32px) saturate(1.5);
        border: 1px solid rgba(255, 255, 255, 0.06);
        box-shadow:
          0 20px 60px rgba(0, 0, 0, 0.55),
          0 0 0 1px rgba(255, 255, 255, 0.04),
          inset 0 1px 0 rgba(255, 255, 255, 0.05);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
        color: #e5e7eb;
        font-size: 14px;
        transition: opacity 0.25s ease, transform 0.25s ease;
        animation: uc-slide-in 0.3s ease-out;
      }
      .uc-panel.uc-closing {
        animation: uc-slide-out 0.2s ease-in forwards;
      }

      @keyframes uc-slide-in {
        from { opacity: 0; transform: translateY(20px) scale(0.95); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes uc-slide-out {
        from { opacity: 1; transform: scale(1); }
        to { opacity: 0; transform: translateY(10px) scale(0.95); }
      }

      /* ===== Header (compact) ===== */
      .uc-header {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        background: rgba(255, 255, 255, 0.02);
        border-bottom: 1px solid rgba(255, 255, 255, 0.05);
        cursor: grab;
        user-select: none;
        flex-shrink: 0;
      }
      .uc-header:active { cursor: grabbing; }

      .uc-logo {
        width: 24px;
        height: 24px;
        border-radius: 7px;
        background: linear-gradient(135deg, ${ACCENT}, #818cf8, #c084fc);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 800;
        font-size: 11px;
        color: #fff;
        flex-shrink: 0;
      }

      .uc-title {
        flex: 1;
        font-size: 13px;
        font-weight: 600;
        color: #f3f4f6;
      }
      .uc-mode {
        font-size: 10px;
        color: rgba(${ACCENT_RGB}, 0.7);
        font-weight: 500;
      }

      /* ===== Progress Bar ===== */
      .uc-progress-bar {
        height: 2px;
        background: rgba(255, 255, 255, 0.04);
        flex-shrink: 0;
        overflow: hidden;
      }
      .uc-progress-fill {
        height: 100%;
        background: linear-gradient(90deg, ${ACCENT}, #818cf8, #c084fc);
        border-radius: 1px;
        transition: width 0.4s ease;
        width: 0%;
      }

      /* ===== More Menu ===== */
      .uc-more-menu {
        position: absolute;
        top: 44px;
        right: 12px;
        background: rgba(10, 12, 18, 0.96);
        backdrop-filter: blur(20px);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 12px;
        padding: 4px;
        z-index: 10;
        min-width: 160px;
        animation: uc-msg-in 0.15s ease-out;
        box-shadow: 0 12px 32px rgba(0,0,0,0.5);
      }
      .uc-more-item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        border-radius: 8px;
        border: none;
        background: none;
        color: #d1d5db;
        font-size: 12px;
        font-family: inherit;
        cursor: pointer;
        width: 100%;
        text-align: left;
        transition: background 0.1s;
        pointer-events: auto;
      }
      .uc-more-item:hover { background: rgba(255, 255, 255, 0.06); color: #f3f4f6; }

      .uc-header-btn {
        width: 28px;
        height: 28px;
        border-radius: 8px;
        border: none;
        background: rgba(255, 255, 255, 0.06);
        color: #9ca3af;
        font-size: 14px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s;
        pointer-events: auto;
      }
      .uc-header-btn:hover { background: rgba(255, 255, 255, 0.12); color: #e5e7eb; }

      /* Font size control */
      .uc-font-ctrl {
        display: flex;
        align-items: center;
        gap: 2px;
        margin-right: 2px;
      }
      .uc-font-btn {
        width: 24px;
        height: 24px;
        border-radius: 6px;
        border: none;
        background: rgba(255, 255, 255, 0.06);
        color: #9ca3af;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s;
        pointer-events: auto;
        font-family: inherit;
        line-height: 1;
      }
      .uc-font-btn:hover { background: rgba(255, 255, 255, 0.12); color: #e5e7eb; }
      .uc-font-label { font-size: 10px; color: #6b7280; min-width: 14px; text-align: center; }

      /* ===== Messages ===== */
      .uc-messages {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        scrollbar-width: thin;
        scrollbar-color: rgba(255,255,255,0.1) transparent;
      }
      .uc-messages::-webkit-scrollbar { width: 4px; }
      .uc-messages::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }

      .uc-msg {
        max-width: 85%;
        padding: 10px 14px;
        border-radius: 14px;
        line-height: 1.5;
        font-size: inherit;
        animation: uc-msg-in 0.2s ease-out;
        word-wrap: break-word;
      }
      @keyframes uc-msg-in {
        from { opacity: 0; transform: translateY(8px); }
        to { opacity: 1; transform: translateY(0); }
      }

      .uc-msg-user {
        align-self: flex-end;
        background: linear-gradient(135deg, ${ACCENT}, #2563eb);
        color: #fff;
        border-bottom-right-radius: 4px;
      }
      .uc-msg-assistant {
        align-self: flex-start;
        background: rgba(255, 255, 255, 0.07);
        border: 1px solid rgba(255, 255, 255, 0.06);
        border-bottom-left-radius: 4px;
        color: #d1d5db;
      }
      .uc-msg-assistant strong { color: #f3f4f6; }
      .uc-msg-assistant code {
        background: rgba(0,0,0,0.3);
        padding: 1px 5px;
        border-radius: 4px;
        font-size: 12px;
      }

      .uc-typing {
        align-self: flex-start;
        display: flex;
        gap: 4px;
        padding: 12px 16px;
      }
      .uc-typing-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: rgba(${ACCENT_RGB}, 0.6);
        animation: uc-bounce 1.2s infinite;
      }
      .uc-typing-dot:nth-child(2) { animation-delay: 0.15s; }
      .uc-typing-dot:nth-child(3) { animation-delay: 0.3s; }
      @keyframes uc-bounce {
        0%, 60%, 100% { transform: translateY(0); }
        30% { transform: translateY(-6px); }
      }

      /* ===== Composer ===== */
      .uc-composer {
        display: flex;
        gap: 8px;
        padding: 12px 16px;
        border-top: 1px solid rgba(255, 255, 255, 0.06);
        background: rgba(0, 0, 0, 0.2);
        flex-shrink: 0;
        align-items: flex-end;
      }
      .uc-input {
        flex: 1;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 12px;
        padding: 10px 14px;
        color: #e5e7eb;
        font-size: inherit;
        font-family: inherit;
        resize: none;
        outline: none;
        min-height: 40px;
        max-height: 120px;
        line-height: 1.4;
        transition: border-color 0.2s;
      }
      .uc-input:focus { border-color: rgba(${ACCENT_RGB}, 0.5); }
      .uc-input::placeholder { color: #6b7280; }

      .uc-send {
        width: 40px;
        height: 40px;
        border-radius: 12px;
        border: none;
        background: linear-gradient(135deg, ${ACCENT}, #2563eb);
        color: #fff;
        font-size: 16px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s;
        flex-shrink: 0;
        pointer-events: auto;
      }
      .uc-send:hover { filter: brightness(1.15); transform: scale(1.05); }
      .uc-send:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }

      /* ===== Context Chip ===== */
      .uc-context-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px 10px;
        background: rgba(${ACCENT_RGB}, 0.12);
        border: 1px solid rgba(${ACCENT_RGB}, 0.2);
        border-radius: 20px;
        font-size: 11px;
        color: rgba(${ACCENT_RGB}, 0.9);
        margin-bottom: 4px;
      }

      /* ===== Social Context Banner ===== */
      .uc-social-context {
        padding: 8px 12px;
        background: rgba(255, 255, 255, 0.04);
        border-bottom: 1px solid rgba(255, 255, 255, 0.06);
        flex-shrink: 0;
      }
      .uc-social-context-label {
        font-size: 10px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: rgba(${ACCENT_RGB}, 0.7);
        margin-bottom: 4px;
      }
      .uc-social-context-post {
        font-size: 12px;
        color: #9ca3af;
        line-height: 1.4;
        max-height: 60px;
        overflow-y: auto;
        scrollbar-width: thin;
        scrollbar-color: rgba(255,255,255,0.1) transparent;
      }

      /* ===== Intent Chips ===== */
      .uc-intent-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 8px 12px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.06);
        flex-shrink: 0;
      }
      .uc-intent-chip {
        padding: 5px 12px;
        border-radius: 16px;
        border: 1px solid rgba(${ACCENT_RGB}, 0.25);
        background: rgba(${ACCENT_RGB}, 0.08);
        color: rgba(${ACCENT_RGB}, 0.95);
        font-size: 11px;
        font-weight: 500;
        font-family: inherit;
        cursor: pointer;
        transition: all 0.15s;
        pointer-events: auto;
      }
      .uc-intent-chip:hover {
        background: rgba(${ACCENT_RGB}, 0.2);
        border-color: rgba(${ACCENT_RGB}, 0.4);
        transform: translateY(-1px);
      }

      /* ===== Copy Draft Button ===== */
      .uc-copy-draft {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 6px 14px;
        border-radius: 12px;
        border: 1px solid rgba(16, 185, 129, 0.3);
        background: rgba(16, 185, 129, 0.12);
        color: ${SUCCESS};
        font-size: 12px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        transition: all 0.15s;
        pointer-events: auto;
        margin-top: 6px;
      }
      .uc-copy-draft:hover {
        background: rgba(16, 185, 129, 0.25);
        border-color: rgba(16, 185, 129, 0.5);
      }
      .uc-copy-draft.copied {
        background: rgba(16, 185, 129, 0.3);
        color: #fff;
      }

      /* ===== Quick Action Buttons ===== */
      .uc-quick-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 0 4px;
        align-self: flex-start;
        animation: uc-msg-in 0.3s ease-out;
      }
      .uc-quick-action {
        padding: 6px 14px;
        border-radius: 20px;
        border: 1px solid rgba(${ACCENT_RGB}, 0.25);
        background: rgba(${ACCENT_RGB}, 0.08);
        color: rgba(${ACCENT_RGB}, 0.95);
        font-size: 12px;
        font-weight: 500;
        font-family: inherit;
        cursor: pointer;
        transition: all 0.15s;
        pointer-events: auto;
      }
      .uc-quick-action:hover {
        background: rgba(${ACCENT_RGB}, 0.2);
        border-color: rgba(${ACCENT_RGB}, 0.4);
        transform: translateY(-1px);
      }

      /* ===== Minimized Pill ===== */
      .uc-pill {
        position: fixed;
        width: ${MIN_PILL_SIZE}px;
        height: ${MIN_PILL_SIZE}px;
        border-radius: 50%;
        background: linear-gradient(135deg, ${ACCENT}, #6366f1);
        box-shadow: 0 8px 32px rgba(${ACCENT_RGB}, 0.35), 0 0 0 2px rgba(255,255,255,0.1);
        cursor: pointer;
        pointer-events: auto;
        z-index: 2147483647;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 800;
        font-size: 20px;
        color: #fff;
        transition: transform 0.2s, box-shadow 0.2s;
        animation: uc-pill-in 0.3s ease-out;
        user-select: none;
      }
      .uc-pill:hover { transform: scale(1.1); box-shadow: 0 12px 40px rgba(${ACCENT_RGB}, 0.5); }
      @keyframes uc-pill-in {
        from { opacity: 0; transform: scale(0.5); }
        to { opacity: 1; transform: scale(1); }
      }

      .uc-badge {
        position: absolute;
        top: -4px;
        right: -4px;
        min-width: 20px;
        height: 20px;
        border-radius: 10px;
        background: ${ERROR};
        color: #fff;
        font-size: 11px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0 5px;
        border: 2px solid rgba(15, 18, 25, 0.9);
      }

      /* ===== Resize Handles (all edges + corners) ===== */
      .uc-resize-handle {
        position: absolute;
        pointer-events: auto;
        z-index: 10;
      }
      .uc-resize-n { top: -3px; left: 8px; right: 8px; height: 6px; cursor: n-resize; }
      .uc-resize-s { bottom: -3px; left: 8px; right: 8px; height: 6px; cursor: s-resize; }
      .uc-resize-e { right: -3px; top: 8px; bottom: 8px; width: 6px; cursor: e-resize; }
      .uc-resize-w { left: -3px; top: 8px; bottom: 8px; width: 6px; cursor: w-resize; }
      .uc-resize-ne { top: -3px; right: -3px; width: 12px; height: 12px; cursor: ne-resize; }
      .uc-resize-nw { top: -3px; left: -3px; width: 12px; height: 12px; cursor: nw-resize; }
      .uc-resize-se { bottom: -3px; right: -3px; width: 12px; height: 12px; cursor: se-resize; }
      .uc-resize-sw { bottom: -3px; left: -3px; width: 12px; height: 12px; cursor: sw-resize; }
      /* Visual indicator for SE corner */
      .uc-resize-se::after {
        content: '';
        position: absolute;
        bottom: 4px;
        right: 4px;
        width: 8px;
        height: 8px;
        border-right: 2px solid #6b7280;
        border-bottom: 2px solid #6b7280;
        opacity: 0.3;
        transition: opacity 0.2s;
      }
      .uc-resize-se:hover::after { opacity: 0.6; }

      /* ===== Minimized Bar ===== */
      .uc-minimized-bar {
        position: fixed;
        height: 40px;
        min-width: 280px;
        max-width: 90vw;
        border-radius: 28px;
        overflow: hidden;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 0 12px;
        pointer-events: auto;
        z-index: 2147483647;
        background: rgba(15, 18, 25, 0.9);
        backdrop-filter: blur(24px) saturate(1.4);
        -webkit-backdrop-filter: blur(24px) saturate(1.4);
        border: 1px solid rgba(255, 255, 255, 0.08);
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
        color: #e5e7eb;
        font-size: 13px;
        cursor: grab;
        user-select: none;
        animation: uc-slide-in 0.25s ease-out;
      }
      .uc-minimized-bar:active { cursor: grabbing; }
      .uc-minimized-bar .uc-bar-logo {
        width: 24px; height: 24px; border-radius: 6px;
        background: linear-gradient(135deg, ${ACCENT}, #6366f1);
        display: flex; align-items: center; justify-content: center;
        font-weight: 800; font-size: 11px; color: #fff; flex-shrink: 0;
      }
      .uc-minimized-bar .uc-bar-title {
        font-size: 12px; font-weight: 600; color: #f3f4f6; white-space: nowrap;
      }
      .uc-minimized-bar .uc-bar-input {
        flex: 1; min-width: 100px;
        background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08);
        border-radius: 8px; padding: 5px 10px; color: #e5e7eb;
        font-size: 12px; font-family: inherit; outline: none;
      }
      .uc-minimized-bar .uc-bar-input:focus { border-color: rgba(${ACCENT_RGB}, 0.5); }
      .uc-minimized-bar .uc-bar-input::placeholder { color: #6b7280; }
      .uc-minimized-bar .uc-bar-btn {
        width: 26px; height: 26px; border-radius: 6px; border: none;
        background: rgba(255,255,255,0.06); color: #9ca3af;
        font-size: 12px; cursor: pointer; display: flex;
        align-items: center; justify-content: center; transition: all 0.15s;
        flex-shrink: 0; pointer-events: auto;
      }
      .uc-minimized-bar .uc-bar-btn:hover { background: rgba(255,255,255,0.12); color: #e5e7eb; }

      /* ===== Glass Beam Highlight System ===== */

      /* Subtle highlight indicator — non-intrusive, doesn't change page feel */
      .uc-highlight {
        position: fixed;
        border: 2px solid rgba(${ACCENT_RGB}, 0.6);
        border-radius: 8px;
        pointer-events: none;
        z-index: 2147483645;
        box-shadow: 0 0 0 1px rgba(${ACCENT_RGB}, 0.15);
        animation: uc-subtle-pulse 2.5s ease-in-out infinite;
      }
      @keyframes uc-subtle-pulse {
        0%, 100% { border-color: rgba(${ACCENT_RGB}, 0.5); box-shadow: 0 0 0 1px rgba(${ACCENT_RGB}, 0.1); }
        50% { border-color: rgba(${ACCENT_RGB}, 0.8); box-shadow: 0 0 8px rgba(${ACCENT_RGB}, 0.2); }
      }

      /* No spotlight overlay in real-world mode — keeps page feel intact */
      .uc-spotlight {
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        pointer-events: none;
        z-index: 2147483644;
        animation: uc-dim-in 0.4s ease-out;
      }
      @keyframes uc-dim-in {
        from { opacity: 0; }
        to { opacity: 1; }
      }

      /* Guidance tooltip — compact speech bubble */
      .uc-guide-tooltip {
        position: fixed;
        background: rgba(12, 14, 20, 0.94);
        backdrop-filter: blur(20px) saturate(1.4);
        -webkit-backdrop-filter: blur(20px) saturate(1.4);
        border: 1px solid rgba(129, 140, 248, 0.2);
        border-radius: 16px;
        padding: 12px 16px;
        max-width: 280px;
        color: #e5e7eb;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
        font-size: 13px;
        line-height: 1.5;
        pointer-events: none;
        z-index: 2147483647;
        box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5), 0 0 20px rgba(129, 140, 248, 0.08);
        animation: uc-tooltip-in 0.3s ease-out;
      }
      @keyframes uc-tooltip-in {
        from { opacity: 0; transform: translateY(6px) scale(0.97); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }

      .uc-guide-tooltip::before {
        content: '';
        position: absolute;
        width: 10px;
        height: 10px;
        background: rgba(12, 14, 20, 0.94);
        border-left: 1px solid rgba(129, 140, 248, 0.2);
        border-top: 1px solid rgba(129, 140, 248, 0.2);
        transform: rotate(45deg);
      }
      .uc-guide-tooltip.uc-tooltip-below::before {
        top: -6px;
        left: 24px;
      }
      .uc-guide-tooltip.uc-tooltip-above::before {
        bottom: -6px;
        left: 24px;
        transform: rotate(225deg);
      }

      .uc-step-label {
        font-size: 13px;
        font-weight: 600;
        color: #f3f4f6;
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .uc-step-dot {
        font-size: 14px;
      }

      .uc-coach-tip {
        margin-top: 8px;
        padding: 8px 10px;
        background: rgba(${ACCENT_RGB}, 0.08);
        border-radius: 8px;
        border-left: 3px solid ${ACCENT};
        font-size: 12px;
        color: #93c5fd;
      }

      .uc-tooltip-actions {
        display: flex;
        gap: 8px;
        margin-top: 10px;
      }
      .uc-tooltip-btn {
        padding: 6px 14px;
        border-radius: 8px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        border: none;
        transition: all 0.15s;
        pointer-events: auto;
      }
      .uc-tooltip-btn-next {
        background: linear-gradient(135deg, ${ACCENT}, #818cf8);
        color: #fff;
      }
      .uc-tooltip-btn-next:hover { filter: brightness(1.15); transform: translateY(-1px); }
      .uc-tooltip-btn-skip {
        background: rgba(255, 255, 255, 0.08);
        color: #9ca3af;
      }
      .uc-tooltip-btn-skip:hover { background: rgba(255, 255, 255, 0.14); }
      .uc-tooltip-btn-cancel {
        background: rgba(239, 68, 68, 0.15);
        color: #fca5a5;
      }
      .uc-tooltip-btn-cancel:hover { background: rgba(239, 68, 68, 0.25); }

      /* SVG Arrow */
      .uc-arrow-svg {
        position: fixed;
        pointer-events: none;
        z-index: 2147483645;
        overflow: visible;
      }
      .uc-arrow-path {
        fill: none;
        stroke: url(#glass-beam-gradient);
        stroke-width: 2.5;
        stroke-linecap: round;
        stroke-dasharray: var(--path-length);
        stroke-dashoffset: var(--path-length);
        animation: uc-draw-arrow 0.6s ease-out forwards;
        filter: drop-shadow(0 0 6px rgba(129, 140, 248, 0.4));
      }
      @keyframes uc-draw-arrow {
        to { stroke-dashoffset: 0; }
      }
      .uc-arrow-head {
        fill: #818cf8;
        filter: drop-shadow(0 0 4px rgba(129, 140, 248, 0.5));
        animation: uc-arrow-head-in 0.3s ease-out 0.5s both;
      }
      @keyframes uc-arrow-head-in {
        from { opacity: 0; transform: scale(0.5); }
        to { opacity: 1; transform: scale(1); }
      }

      /* Particle shimmer (replaces ripple dot) */
      .uc-ripple-dot {
        position: fixed;
        pointer-events: none;
        z-index: 2147483645;
      }
      .uc-ripple-center {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: linear-gradient(135deg, ${ACCENT}, #c084fc);
        box-shadow: 0 0 16px rgba(129, 140, 248, 0.6), 0 0 32px rgba(192, 132, 252, 0.3);
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
      }
      .uc-ripple-ring {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 10px;
        height: 10px;
        border-radius: 50%;
        border: 1.5px solid rgba(129, 140, 248, 0.4);
        animation: uc-ripple 2s ease-out infinite;
      }
      .uc-ripple-ring:nth-child(2) { animation-delay: 0.6s; }
      .uc-ripple-ring:nth-child(3) { animation-delay: 1.2s; }
      @keyframes uc-ripple {
        0% { width: 10px; height: 10px; opacity: 0.8; }
        100% { width: 60px; height: 60px; opacity: 0; }
      }

      /* Scroll indicator (off-screen element) */
      .uc-scroll-indicator {
        position: fixed;
        left: 50%;
        transform: translateX(-50%);
        padding: 8px 16px;
        border-radius: 20px;
        background: rgba(12, 14, 20, 0.92);
        backdrop-filter: blur(16px);
        border: 1px solid rgba(129, 140, 248, 0.25);
        color: #e5e7eb;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
        font-size: 12px;
        font-weight: 600;
        z-index: 2147483646;
        pointer-events: auto;
        cursor: pointer;
        animation: uc-bounce-gentle 1.5s ease-in-out infinite;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
      }
      .uc-scroll-indicator:hover { background: rgba(20, 22, 30, 0.95); }
      @keyframes uc-bounce-gentle {
        0%, 100% { transform: translateX(-50%) translateY(0); }
        50% { transform: translateX(-50%) translateY(-4px); }
      }

      /* Voice input button */
      .uc-voice-btn {
        width: 36px;
        height: 36px;
        border-radius: 10px;
        border: none;
        background: rgba(255, 255, 255, 0.06);
        color: #9ca3af;
        font-size: 16px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.15s;
        flex-shrink: 0;
        pointer-events: auto;
      }
      .uc-voice-btn:hover { background: rgba(255, 255, 255, 0.12); color: #e5e7eb; }
      .uc-voice-btn.uc-voice-active {
        background: rgba(239, 68, 68, 0.2);
        color: #fca5a5;
        animation: uc-voice-pulse 1.5s ease-in-out infinite;
      }
      @keyframes uc-voice-pulse {
        0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.3); }
        50% { box-shadow: 0 0 0 6px rgba(239, 68, 68, 0); }
      }

      /* Rotating placeholder animation */
      .uc-input.uc-placeholder-rotate::placeholder {
        transition: opacity 0.3s ease;
      }

      /* Completion toast */
      .uc-complete-toast {
        position: fixed;
        top: 24px;
        right: 24px;
        background: rgba(16, 185, 129, 0.15);
        backdrop-filter: blur(16px);
        border: 1px solid rgba(16, 185, 129, 0.3);
        border-radius: 14px;
        padding: 16px 20px;
        color: #a7f3d0;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
        font-size: 14px;
        pointer-events: auto;
        z-index: 2147483647;
        box-shadow: 0 16px 48px rgba(0, 0, 0, 0.3);
        animation: uc-toast-in 0.35s ease-out;
        display: flex;
        align-items: center;
        gap: 10px;
      }
      @keyframes uc-toast-in {
        from { opacity: 0; transform: translateY(-16px) scale(0.95); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .uc-complete-icon { font-size: 22px; }

      /* ===== Step Cards ===== */
      .uc-step-card {
        display: flex;
        gap: 10px;
        padding: 12px 14px;
        border-radius: 14px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.08);
        animation: uc-msg-in 0.3s ease-out;
        align-self: flex-start;
        max-width: 95%;
      }
      .uc-step-card.uc-step-active {
        background: rgba(${ACCENT_RGB}, 0.08);
        border-color: rgba(${ACCENT_RGB}, 0.25);
      }
      .uc-step-card.uc-step-done {
        opacity: 0.6;
      }
      .uc-step-card.uc-step-complete {
        background: rgba(16, 185, 129, 0.1);
        border-color: rgba(16, 185, 129, 0.25);
      }
      .uc-step-card-num {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: ${ACCENT};
        color: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: 800;
        flex-shrink: 0;
        margin-top: 2px;
      }
      .uc-step-card-icon {
        font-size: 22px;
        flex-shrink: 0;
        margin-top: 2px;
      }
      .uc-step-card-body {
        flex: 1;
        min-width: 0;
      }
      .uc-step-card-label {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: rgba(${ACCENT_RGB}, 0.8);
        margin-bottom: 4px;
      }
      .uc-step-card-desc {
        font-size: 13px;
        line-height: 1.5;
        color: #e5e7eb;
      }
      .uc-step-card-link {
        display: inline-block;
        margin-top: 6px;
        font-size: 12px;
        color: rgba(${ACCENT_RGB}, 0.9);
        text-decoration: underline;
        word-break: break-all;
      }
      .uc-step-card-actions {
        display: flex;
        gap: 6px;
        margin-top: 10px;
        flex-wrap: wrap;
      }

      /* ===== Mini History Drawer ===== */
      .uc-history-drawer {
        position: absolute;
        top: 52px;
        left: 0;
        right: 0;
        max-height: 280px;
        overflow-y: auto;
        background: rgba(10, 12, 18, 0.95);
        backdrop-filter: blur(20px);
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        z-index: 10;
        animation: uc-slide-in 0.2s ease-out;
        scrollbar-width: thin;
        scrollbar-color: rgba(255,255,255,0.1) transparent;
      }
      .uc-history-drawer-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 14px 6px;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #6b7280;
      }
      .uc-history-item {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 10px 14px;
        cursor: pointer;
        transition: background 0.15s;
        border-bottom: 1px solid rgba(255, 255, 255, 0.04);
      }
      .uc-history-item:hover { background: rgba(${ACCENT_RGB}, 0.08); }
      .uc-history-item-icon {
        width: 28px; height: 28px; border-radius: 8px;
        background: rgba(${ACCENT_RGB}, 0.1);
        display: flex; align-items: center; justify-content: center;
        font-size: 13px; flex-shrink: 0; margin-top: 1px;
      }
      .uc-history-item-active .uc-history-item-icon {
        background: rgba(${ACCENT_RGB}, 0.2);
        box-shadow: 0 0 0 2px rgba(${ACCENT_RGB}, 0.3);
      }
      .uc-history-item-body { flex: 1; min-width: 0; }
      .uc-history-item-goal {
        font-size: 12px; font-weight: 500; color: #e5e7eb;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .uc-history-item-meta {
        font-size: 10px; color: #6b7280; margin-top: 2px;
        display: flex; gap: 8px;
      }
      .uc-history-empty {
        padding: 20px; text-align: center;
        font-size: 12px; color: #6b7280;
      }

      /* ===== Floating G Button (FAB) ===== */
      .uc-fab {
        position: fixed;
        bottom: 24px;
        right: 24px;
        width: 48px;
        height: 48px;
        border-radius: 50%;
        background: linear-gradient(135deg, ${ACCENT}, #6366f1);
        color: #fff;
        font-weight: 800;
        font-size: 20px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
        border: none;
        cursor: grab;
        display: flex;
        align-items: center;
        justify-content: center;
        pointer-events: auto;
        touch-action: none;
        z-index: 2147483646;
        box-shadow: 0 4px 20px rgba(0,0,0,0.35), 0 0 0 2px rgba(255,255,255,0.08);
        transition: transform 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
        animation: uc-fab-in 0.4s ease-out;
      }
      .uc-fab:hover {
        transform: scale(1.1);
        box-shadow: 0 6px 28px rgba(${ACCENT_RGB}, 0.45), 0 0 0 2px rgba(255,255,255,0.12);
      }
      .uc-fab:active { transform: scale(0.95); }
      .uc-fab.uc-fab-hidden { opacity: 0; pointer-events: none; transform: scale(0.5); }
      @keyframes uc-fab-in {
        from { opacity: 0; transform: scale(0.3) translateY(20px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }
      .uc-fab-badge {
        position: absolute;
        top: -2px; right: -2px;
        width: 14px; height: 14px;
        border-radius: 50%;
        background: ${SUCCESS};
        border: 2px solid rgba(15, 18, 25, 0.9);
        display: none;
      }
      .uc-fab-badge.uc-fab-badge-visible { display: block; }
    `;
  }

  // ===== DOM Extraction =====
  function extractPageElements() {
    const selectors = "a, button, input, select, textarea, [role='button'], [role='link'], [role='tab'], [role='menuitem'], [onclick]";
    const elements = document.querySelectorAll(selectors);
    const extracted = [];

    elements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      if (rect.top > window.innerHeight * 2) return;

      // Build a unique CSS selector for this element
      let cssSelector = "";
      if (el.id) {
        cssSelector = `#${CSS.escape(el.id)}`;
      } else {
        const tag = el.tagName.toLowerCase();
        const nthIdx = Array.from(el.parentElement?.children || []).filter(c => c.tagName === el.tagName).indexOf(el);
        cssSelector = tag + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).map(c => CSS.escape(c)).join(".") : "") + (nthIdx > 0 ? `:nth-of-type(${nthIdx + 1})` : "");
      }

      extracted.push({
        tag: el.tagName,
        text: (el.textContent || "").trim().slice(0, 100),
        id: el.id || "",
        ariaLabel: el.getAttribute("aria-label") || "",
        role: el.getAttribute("role") || "",
        classes: Array.from(el.classList).slice(0, 5),
        placeholder: el.getAttribute("placeholder") || "",
        href: el.getAttribute("href") || "",
        type: el.getAttribute("type") || "",
        cssSelector: cssSelector,
        bbox: {
          top: Math.round(rect.top),
          left: Math.round(rect.left),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        },
      });
    });

    return extracted.slice(0, 100);
  }

  // ===== Swarm-aware structured page context (compact; no full HTML) =====
  function glTruncate(s, max) {
    const t = String(s || "").replace(/\s+/g, " ").trim();
    if (t.length <= max) return t;
    return t.slice(0, max - 1) + "…";
  }

  function classifyPageType() {
    const url = String(location.href || "").toLowerCase();
    const body = (document.body?.innerText || "").substring(0, 2000);
    if (document.querySelectorAll("form").length > 0) return "form";
    if (document.querySelectorAll("table, [role='grid']").length > 0) return "spreadsheet";
    if (url.includes("mail") || url.includes("inbox")) return "email";
    if (url.includes("search") || document.querySelectorAll("[data-result], .search-result").length > 0) {
      return "search_results";
    }
    if (document.querySelectorAll("article, [role='article']").length > 0) return "article";
    if (
      document.querySelectorAll("[class*='dashboard'], [class*='analytics']").length > 0 ||
      /\b(dashboard|analytics)\b/i.test(body.slice(0, 400))
    ) {
      return "dashboard";
    }
    const h = location.hostname.toLowerCase();
    if (["twitter.com", "x.com", "linkedin.com", "facebook.com"].some((d) => h.includes(d))) return "social_feed";
    return "unknown";
  }

  function labelForInput(el) {
    try {
      if (el.id && typeof CSS !== "undefined" && CSS.escape) {
        const lab = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (lab) return glTruncate(lab.textContent, 120);
      }
    } catch {
      /* ignore */
    }
    const p = el.closest("label");
    if (p) return glTruncate(p.innerText, 120);
    const aria = el.getAttribute("aria-label");
    if (aria) return glTruncate(aria, 120);
    const ph = el.getAttribute("placeholder");
    return ph ? glTruncate(ph, 80) : "";
  }

  function extractForms() {
    const forms = Array.from(document.querySelectorAll("form")).slice(0, 8);
    return forms.map((form) => {
      const fields = Array.from(form.querySelectorAll("input, select, textarea")).slice(0, 15).map((el) => ({
        name: el.getAttribute("name") || "",
        type: el.getAttribute("type") || el.tagName.toLowerCase(),
        label: labelForInput(el),
        value:
          el.tagName === "INPUT" && ["password", "hidden"].includes((el.getAttribute("type") || "").toLowerCase())
            ? ""
            : glTruncate((el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) ? el.value : "", 120),
      }));
      return {
        action: glTruncate(form.getAttribute("action") || "", 500),
        method: (form.getAttribute("method") || "get").toUpperCase(),
        fields,
      };
    });
  }

  function extractTables() {
    return Array.from(document.querySelectorAll("table")).slice(0, 3).map((table) => {
      const rows = Array.from(table.querySelectorAll("tr")).slice(0, 4);
      const headerRow = rows[0];
      const headers = headerRow
        ? Array.from(headerRow.querySelectorAll("th, td")).map((c) => glTruncate(c.textContent, 80))
        : [];
      const sample_rows = rows.slice(1, 4).map((tr) =>
        Array.from(tr.querySelectorAll("td, th")).map((c) => glTruncate(c.textContent, 100))
      );
      const row_count = table.querySelectorAll("tr").length;
      return { headers, row_count, sample_rows };
    });
  }

  function extractHeadings() {
    const out = [];
    document.querySelectorAll("h1, h2, h3").forEach((el) => {
      const level = parseInt(el.tagName[1], 10);
      const text = glTruncate(el.textContent, 200);
      if (text) out.push({ level, text });
    });
    return out.slice(0, 30);
  }

  function extractKeyLinks() {
    const seen = new Set();
    const add = (a) => {
      const href = a.getAttribute("href");
      if (!href || href.startsWith("javascript:") || href === "#") return;
      let abs = href;
      try {
        abs = new URL(href, location.href).href;
      } catch {
        return;
      }
      if (seen.has(abs)) return;
      seen.add(abs);
      out.push({
        text: glTruncate(a.textContent, 100),
        href: glTruncate(abs, 400),
        rel: a.getAttribute("rel") || "",
      });
    };
    const out = [];
    document.querySelectorAll("nav a, [role='navigation'] a, header a").forEach((a) => {
      if (out.length >= 20) return;
      add(a);
    });
    if (out.length < 20) {
      document.querySelectorAll('a[href*="apply"], a[href*="sign"], a[href*="login"], a[href*="download"]').forEach((a) => {
        if (out.length >= 20) return;
        add(a);
      });
    }
    return out.slice(0, 20);
  }

  function extractMeta() {
    const desc =
      document.querySelector('meta[name="description"]')?.getAttribute("content") ||
      document.querySelector('meta[property="og:description"]')?.getAttribute("content") ||
      "";
    const og_title = document.querySelector('meta[property="og:title"]')?.getAttribute("content") || "";
    const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute("href") || "";
    let structured_data_types = [];
    document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => {
      try {
        const j = JSON.parse(s.textContent || "{}");
        const t = j["@type"];
        if (typeof t === "string") structured_data_types.push(t);
        else if (Array.isArray(t)) structured_data_types.push(...t.filter((x) => typeof x === "string"));
      } catch {
        /* skip */
      }
    });
    structured_data_types = [...new Set(structured_data_types)].slice(0, 12);
    return {
      description: glTruncate(desc, 400),
      og_title: glTruncate(og_title, 200),
      canonical: glTruncate(canonical, 500),
      structured_data_types,
    };
  }

  function summarizeVisibleText(max) {
    const t = (document.body?.innerText || "").replace(/\s+/g, " ").trim();
    return glTruncate(t, max);
  }

  function countInteractiveElements() {
    return {
      buttons: document.querySelectorAll("button, [role='button']").length,
      inputs: document.querySelectorAll("input:not([type='hidden'])").length,
      selects: document.querySelectorAll("select").length,
      textareas: document.querySelectorAll("textarea").length,
    };
  }

  function extractStructuredContext() {
    return {
      url: location.href,
      domain: location.hostname,
      title: document.title,
      page_type: classifyPageType(),
      forms: extractForms(),
      tables: extractTables(),
      headings: extractHeadings(),
      links: extractKeyLinks(),
      meta: extractMeta(),
      content_summary: summarizeVisibleText(500),
      interactive_elements: countInteractiveElements(),
      timestamp: Date.now(),
    };
  }

  // ===== P0: Task-Scoped Value Capture System =====
  // Detects OTPs, confirmation codes, reference numbers, API keys on the current page
  // Stores them in chrome.storage.session with TTL for cross-page suggestion

  const CAPTURE_PATTERNS = [
    // === Generic P0 Patterns ===
    { type: "otp",       ttl: 5 * 60 * 1000,  regex: /\b(\d{4,8})\b/g,                             contextWords: ["code", "otp", "verify", "verification", "confirm", "pin", "token", "2fa", "mfa", "one-time", "one time"] },
    { type: "reference", ttl: 60 * 60 * 1000,  regex: /\b([A-Z0-9]{2,4}[-–][A-Z0-9]{4,16})\b/gi,   contextWords: ["reference", "ref", "tracking", "order", "ticket", "case", "confirmation", "booking", "invoice", "receipt"] },
    { type: "reference", ttl: 60 * 60 * 1000,  regex: /\b([A-Z]{2,5}\d{5,15})\b/g,                  contextWords: ["reference", "ref", "tracking", "order", "ticket", "case", "id", "number"] },
    { type: "apikey",    ttl: 60 * 60 * 1000,  regex: /\b((?:sk|pk|api|key|token)[_-][A-Za-z0-9_-]{20,})\b/g, contextWords: ["key", "token", "secret", "api", "credential"] },
    { type: "temppass",  ttl: 10 * 60 * 1000,  regex: /\b([A-Za-z0-9!@#$%^&*]{6,30})\b/g,           contextWords: ["temporary password", "temp password", "one-time password", "reset password", "initial password"] },
    { type: "config",    ttl: 60 * 60 * 1000,  regex: /:\s*([A-Za-z0-9._:/-]{3,60})\b/g,            contextWords: ["port", "host", "region", "endpoint", "server", "database", "bucket", "domain"] },
    // === Vertical-Specific Patterns ===
    // Insurance: VIN numbers (17 chars, alphanumeric excluding I, O, Q)
    { type: "vin",       ttl: 24 * 60 * 60 * 1000, regex: /\b([A-HJ-NPR-Z0-9]{17})\b/g,            contextWords: ["vin", "vehicle", "identification", "car", "auto", "insurance", "registration"] },
    // Tax: EIN / Employer ID (XX-XXXXXXX)
    { type: "ein",       ttl: 24 * 60 * 60 * 1000, regex: /\b(\d{2}-\d{7})\b/g,                     contextWords: ["ein", "employer", "tax id", "federal", "w-2", "w2", "1099", "employer identification"] },
    // Academic: Course codes (DEPT 101 / DEPT-101)
    { type: "course",    ttl: 24 * 60 * 60 * 1000, regex: /\b([A-Z]{2,5}[\s-]?\d{3,4}[A-Z]?)\b/g,   contextWords: ["course", "class", "section", "enroll", "register", "semester", "credit", "syllabus"] },
    // Healthcare: MRN / Medical Record Numbers
    { type: "mrn",       ttl: 2 * 60 * 60 * 1000,  regex: /\b(MRN[:\s#-]*[A-Z0-9]{4,12})\b/gi,     contextWords: ["medical record", "mrn", "patient id", "chart", "health record", "record number"] },
    // E-commerce: Order IDs
    { type: "order",     ttl: 24 * 60 * 60 * 1000, regex: /\b(\d{3,4}[-–]\d{5,10}[-–]\d{3,8})\b/g,  contextWords: ["order", "purchase", "receipt", "shipped", "delivery", "tracking"] },
    // Finance: Routing numbers (9 digits)
    { type: "routing",   ttl: 4 * 60 * 60 * 1000,  regex: /\b(\d{9})\b/g,                           contextWords: ["routing", "aba", "bank", "transit", "wire", "direct deposit"] },
    // Government: Case/application numbers
    { type: "caseid",    ttl: 24 * 60 * 60 * 1000, regex: /\b([A-Z]{1,3}\d{8,13})\b/g,              contextWords: ["case", "application", "petition", "filing", "docket", "receipt number", "uscis"] },
    // Insurance: Policy numbers
    { type: "policy",    ttl: 24 * 60 * 60 * 1000, regex: /\b([A-Z]{1,4}\d{6,12})\b/g,              contextWords: ["policy", "coverage", "insured", "premium", "claim", "insurance"] },
  ];

  // PII patterns that must NEVER be captured
  const PII_BLOCK_PATTERNS = [
    /\b\d{3}[-.]?\d{2}[-.]?\d{4}\b/,                    // SSN
    /\b(?:\d[ -]*?){13,19}\b/,                           // Credit card (13-19 digits)
    /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/,                     // Phone (US) — block at Tier 0
  ];

  // HIPAA keywords — blocked when HIPAA mode is on
  const HIPAA_KEYWORDS = ["diagnosis", "icd-", "icd10", "medication", "prescription", "patient", "medical record", "health record", "treatment plan", "blood pressure", "hemoglobin", "cholesterol"];

  function isPIIBlocked(value) {
    for (const pattern of PII_BLOCK_PATTERNS) {
      if (pattern.test(value)) return true;
    }
    return false;
  }

  function isHIPAABlocked(text) {
    // Check setting — default off
    // In real extension, this would come from chrome.storage.sync
    const lower = text.toLowerCase();
    return HIPAA_KEYWORDS.some(kw => lower.includes(kw));
  }

  function scanPageForCapturableValues() {
    const captures = [];
    // Scan visible text nodes for patterns
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => {
        // Skip our own overlay
        if (node.parentElement?.closest?.("#glassai-shadow-host")) return NodeFilter.FILTER_REJECT;
        // Skip hidden elements
        const el = node.parentElement;
        if (!el) return NodeFilter.FILTER_REJECT;
        const style = window.getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden") return NodeFilter.FILTER_REJECT;
        // Skip script/style
        const tag = el.tagName;
        if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const textBlocks = [];
    let node;
    while (node = walker.nextNode()) {
      const text = node.textContent.trim();
      if (text.length > 3 && text.length < 2000) {
        textBlocks.push({ text, element: node.parentElement });
      }
    }

    // Build a combined text for context matching (surrounding 200 chars)
    for (const block of textBlocks) {
      const blockLower = block.text.toLowerCase();

      for (const pattern of CAPTURE_PATTERNS) {
        // Check if context words are present nearby
        const hasContext = pattern.contextWords.some(cw => blockLower.includes(cw));
        if (!hasContext) continue;

        // Find matches
        pattern.regex.lastIndex = 0;
        let match;
        while ((match = pattern.regex.exec(block.text)) !== null) {
          const value = match[1] || match[0];

          // Skip trivially short/long values
          if (value.length < 3 || value.length > 200) continue;

          // PII filter — absolute block
          if (isPIIBlocked(value)) continue;

          // HIPAA filter
          if (isHIPAABlocked(block.text)) continue;

          // Skip common false positives
          if (pattern.type === "otp" && /^(19|20)\d{2}$/.test(value)) continue; // years
          if (pattern.type === "otp" && value.length < 4) continue;

          // Determine a label from surrounding context
          const label = extractLabel(block.text, value, pattern.type);

          captures.push({
            value,
            type: pattern.type,
            label,
            sourceUrl: window.location.href,
            sourceTitle: document.title,
            capturedAt: Date.now(),
            ttl: pattern.ttl,
            expiresAt: Date.now() + pattern.ttl,
          });
        }
      }
    }

    // Deduplicate by value
    const seen = new Set();
    return captures.filter(c => {
      if (seen.has(c.value)) return false;
      seen.add(c.value);
      return true;
    });
  }

  function extractLabel(text, value, type) {
    // Try to find a descriptive label near the value
    const idx = text.indexOf(value);
    const before = text.slice(Math.max(0, idx - 60), idx).trim();
    const after = text.slice(idx + value.length, idx + value.length + 40).trim();
    
    // Common label patterns: "Your code: 123456" → "Your code"
    const colonMatch = before.match(/([A-Za-z][A-Za-z\s]{2,30})[:：]\s*$/);
    if (colonMatch) return colonMatch[1].trim();

    const typeLabels = {
      otp: "Verification code",
      reference: "Reference number",
      apikey: "API key",
      temppass: "Temporary password",
      config: "Configuration value",
      vin: "VIN number",
      ein: "Employer ID (EIN)",
      course: "Course code",
      mrn: "Medical record number",
      order: "Order ID",
      routing: "Routing number",
      caseid: "Case/application number",
      policy: "Policy number",
    };
    return typeLabels[type] || "Captured value";
  }

  async function storeCapturedValues(captures) {
    if (captures.length === 0) return;
    try {
      // Content scripts cannot use chrome.storage.session — use local with prefix
      const result = await chrome.storage.local.get("glassai_capturedValues");
      const existing = result.glassai_capturedValues || [];
      
      // Remove expired entries
      const now = Date.now();
      const valid = existing.filter(v => v.expiresAt > now);
      
      // Merge new captures (don't duplicate by value)
      const existingValues = new Set(valid.map(v => v.value));
      const newCaptures = captures.filter(c => !existingValues.has(c.value));
      
      const merged = [...valid, ...newCaptures].slice(-50); // cap at 50 entries
      await chrome.storage.local.set({ glassai_capturedValues: merged });
      
      if (newCaptures.length > 0) {
        console.log(`[Glass AI] Captured ${newCaptures.length} value(s) from this page`);
      }
    } catch (e) {
      console.warn("[Glass AI] Failed to store captured values:", e);
    }
  }

  async function getCapturedValues() {
    try {
      const result = await chrome.storage.local.get("glassai_capturedValues");
      const all = result.glassai_capturedValues || [];
      const now = Date.now();
      return all.filter(v => v.expiresAt > now);
    } catch (e) {
      return [];
    }
  }

  // Check for fillable input fields that match captured values
  async function checkForFillableMatches() {
    const captured = await getCapturedValues();
    if (captured.length === 0) return;

    // Find empty input fields on the page
    const inputs = document.querySelectorAll("input:not([type='hidden']):not([type='submit']):not([type='button']):not([type='checkbox']):not([type='radio']), textarea");
    const emptyInputs = [];
    
    for (const input of inputs) {
      if (input.closest("#glassai-shadow-host")) continue;
      if (input.value && input.value.trim().length > 0) continue;
      
      const label = getInputLabel(input);
      const placeholder = input.getAttribute("placeholder") || "";
      const name = input.getAttribute("name") || "";
      const id = input.id || "";
      const type = input.getAttribute("type") || "text";
      
      emptyInputs.push({ element: input, label, placeholder, name, id, type });
    }

    if (emptyInputs.length === 0) return;

    // Match captured values to input fields
    const matches = [];
    for (const cap of captured) {
      for (const inp of emptyInputs) {
        if (isFieldMatch(cap, inp)) {
          matches.push({ captured: cap, input: inp });
          break; // one capture per field
        }
      }
    }

    if (matches.length > 0) {
      showCapturedValueSuggestion(matches);
    }
  }

  function getInputLabel(input) {
    // Check for associated <label>
    if (input.id) {
      const label = document.querySelector(`label[for="${input.id}"]`);
      if (label) return label.textContent.trim();
    }
    // Check parent label
    const parentLabel = input.closest("label");
    if (parentLabel) return parentLabel.textContent.trim();
    // Check aria-label
    const ariaLabel = input.getAttribute("aria-label");
    if (ariaLabel) return ariaLabel;
    // Check preceding sibling text
    const prev = input.previousElementSibling;
    if (prev && prev.tagName === "LABEL") return prev.textContent.trim();
    return "";
  }

  function isFieldMatch(captured, input) {
    const fieldText = `${input.label} ${input.placeholder} ${input.name} ${input.id}`.toLowerCase();
    
    // OTP/verification codes → fields mentioning code, otp, verify, token, pin
    if (captured.type === "otp") {
      return /code|otp|verif|token|pin|2fa|mfa|one.?time/i.test(fieldText);
    }
    if (captured.type === "reference") {
      return /ref|track|order|ticket|case|confirm|booking|invoice/i.test(fieldText);
    }
    if (captured.type === "apikey") {
      return /key|token|secret|api|credential/i.test(fieldText);
    }
    if (captured.type === "temppass") {
      return input.type === "password" || /password|pass/i.test(fieldText);
    }
    if (captured.type === "config") {
      const capLabel = captured.label.toLowerCase();
      return fieldText.includes(capLabel.split(" ")[0]);
    }
    // === Vertical-specific field matching ===
    if (captured.type === "vin") {
      return /vin|vehicle|identification/i.test(fieldText);
    }
    if (captured.type === "ein") {
      return /ein|employer|tax.?id|federal/i.test(fieldText);
    }
    if (captured.type === "course") {
      return /course|class|section|subject/i.test(fieldText);
    }
    if (captured.type === "mrn") {
      return /mrn|medical.?record|patient.?id|chart/i.test(fieldText);
    }
    if (captured.type === "order") {
      return /order|purchase|receipt/i.test(fieldText);
    }
    if (captured.type === "routing") {
      return /routing|aba|transit|bank/i.test(fieldText);
    }
    if (captured.type === "caseid") {
      return /case|application|petition|receipt.?number|filing/i.test(fieldText);
    }
    if (captured.type === "policy") {
      return /policy|coverage|insurance/i.test(fieldText);
    }
    return false;
  }

  function showCapturedValueSuggestion(matches) {
    if (!chatPanel) return; // Only show if Glass Panel is open
    
    const messages = chatPanel.querySelector(".uc-messages");
    if (!messages) return;

    const card = document.createElement("div");
    card.className = "uc-step-card";
    card.style.cssText = "background:rgba(16,185,129,0.08);border-color:rgba(16,185,129,0.25);";
    
    const matchList = matches.map((m, i) => 
      `<div style="font-size:12px;padding:4px 0;display:flex;gap:8px;align-items:center;">
        <span style="color:${SUCCESS};font-weight:600;">${i + 1}.</span>
        <span style="color:#d1d5db;">${m.captured.label}:</span>
        <code style="background:rgba(0,0,0,0.3);padding:1px 6px;border-radius:4px;font-size:11px;color:#a7f3d0;">${m.captured.value.length > 30 ? m.captured.value.slice(0, 27) + "…" : m.captured.value}</code>
        <span style="color:#6b7280;font-size:10px;">→ ${m.input.label || m.input.placeholder || m.input.name || "input field"}</span>
      </div>`
    ).join("");

    card.innerHTML = `
      <div class="uc-step-card-icon">📋</div>
      <div class="uc-step-card-body">
        <div class="uc-step-card-label" style="color:${SUCCESS};">Captured Values Available</div>
        <div class="uc-step-card-desc">
          I have <strong>${matches.length} value${matches.length > 1 ? "s" : ""}</strong> from your recent browsing that match fields on this page.
        </div>
        ${matchList}
        <div class="uc-step-card-actions" style="margin-top:10px;">
          <button class="uc-tooltip-btn uc-tooltip-btn-next uc-fill-all-btn">✓ Fill All</button>
          <button class="uc-tooltip-btn uc-tooltip-btn-skip uc-show-fields-btn">👁 Show Fields First</button>
          <button class="uc-tooltip-btn uc-tooltip-btn-skip uc-dismiss-capture-btn">Dismiss</button>
        </div>
      </div>
    `;

    messages.appendChild(card);
    messages.scrollTop = messages.scrollHeight;

    // Wire buttons
    card.querySelector(".uc-fill-all-btn").addEventListener("click", () => {
      fillMatchedFields(matches);
      card.querySelector(".uc-step-card-actions").innerHTML = `<span style="color:${SUCCESS};font-size:12px;font-weight:600;">✓ Filled ${matches.length} field${matches.length > 1 ? "s" : ""}! Review and save.</span>`;
    });

    card.querySelector(".uc-show-fields-btn").addEventListener("click", () => {
      // Highlight the matching input fields with glow
      const targets = matches.map(m => ({
        text: m.input.label || m.input.placeholder || "",
        selector: m.input.element.id ? `#${m.input.element.id}` : null,
        label: m.captured.label,
        description: `Will fill with: ${m.captured.value.length > 40 ? m.captured.value.slice(0, 37) + "…" : m.captured.value}`,
      }));
      showHighlightTargets(targets);
    });

    card.querySelector(".uc-dismiss-capture-btn").addEventListener("click", () => {
      card.style.opacity = "0";
      card.style.transition = "opacity 0.2s";
      setTimeout(() => card.remove(), 200);
    });
  }

  function fillMatchedFields(matches) {
    for (const m of matches) {
      const input = m.input.element;
      if (!input) continue;
      
      // Set value via native input setter to trigger React/Vue/Angular change detection
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
      const nativeTextareaValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
      
      if (input.tagName === "TEXTAREA" && nativeTextareaValueSetter) {
        nativeTextareaValueSetter.call(input, m.captured.value);
      } else if (nativeInputValueSetter) {
        nativeInputValueSetter.call(input, m.captured.value);
      } else {
        input.value = m.captured.value;
      }
      
      // Dispatch events to trigger framework change handlers
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      
      // Brief glow animation
      const origOutline = input.style.outline;
      const origTransition = input.style.transition;
      input.style.transition = "outline 0.3s, box-shadow 0.3s";
      input.style.outline = `2px solid ${SUCCESS}`;
      input.style.boxShadow = `0 0 12px rgba(16, 185, 129, 0.3)`;
      setTimeout(() => {
        input.style.outline = origOutline;
        input.style.boxShadow = "";
        input.style.transition = origTransition;
      }, 1500);
    }
  }

  // Run value scan on page load and after navigations
  function runValueCaptureScan() {
    // Delay scan to let page fully render
    setTimeout(async () => {
      const captures = scanPageForCapturableValues();
      await storeCapturedValues(captures);
      // After storing, also check if current page has fields we can fill
      await checkForFillableMatches();
    }, 2000);
  }

  // Initial scan on page load
  runValueCaptureScan();

  // ===== P2: Behavioral Memory — IndexedDB (30-day rolling) =====
  // Persists structured data (names, emails, companies, form values) across sessions
  // for Universal Form Intelligence

  const BEHAVIORAL_DB_NAME = "glassai_behavioral";
  const BEHAVIORAL_DB_VERSION = 1;
  const BEHAVIORAL_STORE = "observations";
  const BEHAVIORAL_TTL = 30 * 24 * 60 * 60 * 1000; // 30 days

  function openBehavioralDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(BEHAVIORAL_DB_NAME, BEHAVIORAL_DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(BEHAVIORAL_STORE)) {
          const store = db.createObjectStore(BEHAVIORAL_STORE, { keyPath: "id", autoIncrement: true });
          store.createIndex("type", "type", { unique: false });
          store.createIndex("domain", "domain", { unique: false });
          store.createIndex("expiresAt", "expiresAt", { unique: false });
          store.createIndex("value", "value", { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  // Structured data patterns for P2 behavioral extraction
  const BEHAVIORAL_PATTERNS = [
    { type: "email",    regex: /\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g,   contextWords: ["email", "contact", "mail", "address", "@"], pii: false },
    { type: "phone",    regex: /\b(\+?1?[-.\s]?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})\b/g,    contextWords: ["phone", "tel", "call", "mobile", "cell", "contact"], pii: false },
    { type: "name",     regex: /(?:(?:Mr|Mrs|Ms|Dr|Prof)\.?\s+)?([A-Z][a-z]{1,15}\s[A-Z][a-z]{1,20})/g, contextWords: ["name", "contact", "representative", "agent", "advisor", "manager", "author", "by"], pii: false },
    { type: "company",  regex: /(?:at|from|by|for|company|org|organization|employer)[\s:]+([A-Z][A-Za-z\s&.,]{2,40}(?:Inc|LLC|Corp|Ltd|Co|Group|Solutions|Technologies|Services)?)/gi, contextWords: ["company", "employer", "organization", "business", "firm", "client", "vendor"], pii: false },
    { type: "address",  regex: /\b(\d{1,5}\s[A-Z][a-z]+(?:\s[A-Z][a-z]+)*\s(?:St|Ave|Blvd|Dr|Ln|Rd|Way|Ct|Pl|Cir)\.?(?:\s(?:Apt|Suite|Unit|#)\s?\w+)?)\b/g, contextWords: ["address", "location", "street", "mailing", "ship", "billing"], pii: false },
  ];

  async function scanAndStoreBehavioralData() {
    try {
      const db = await openBehavioralDB();
      const captures = [];
      const domain = window.location.hostname;

      // Walk visible text
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => {
          if (node.parentElement?.closest?.("#glassai-shadow-host")) return NodeFilter.FILTER_REJECT;
          const el = node.parentElement;
          if (!el) return NodeFilter.FILTER_REJECT;
          const style = window.getComputedStyle(el);
          if (style.display === "none" || style.visibility === "hidden") return NodeFilter.FILTER_REJECT;
          const tag = el.tagName;
          if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });

      const textBlocks = [];
      let node;
      while (node = walker.nextNode()) {
        const text = node.textContent.trim();
        if (text.length > 3 && text.length < 2000) {
          textBlocks.push(text);
        }
      }

      for (const block of textBlocks) {
        const blockLower = block.toLowerCase();
        for (const pattern of BEHAVIORAL_PATTERNS) {
          const hasContext = pattern.contextWords.some(cw => blockLower.includes(cw));
          if (!hasContext) continue;

          pattern.regex.lastIndex = 0;
          let match;
          while ((match = pattern.regex.exec(block)) !== null) {
            const value = (match[1] || match[0]).trim();
            if (value.length < 2 || value.length > 200) continue;
            if (isPIIBlocked(value)) continue;
            if (isHIPAABlocked(block)) continue;

            captures.push({
              type: pattern.type,
              value,
              label: extractLabel(block, value, pattern.type),
              domain,
              sourceUrl: window.location.href,
              sourceTitle: document.title,
              capturedAt: Date.now(),
              expiresAt: Date.now() + BEHAVIORAL_TTL,
            });
          }
        }
      }

      // Also capture filled form values on the page
      const filledInputs = document.querySelectorAll("input:not([type='hidden']):not([type='submit']):not([type='password']):not([type='checkbox']):not([type='radio']), textarea");
      for (const input of filledInputs) {
        if (input.closest("#glassai-shadow-host")) continue;
        const val = input.value?.trim();
        if (!val || val.length < 2 || val.length > 200) continue;
        if (isPIIBlocked(val)) continue;
        const label = getInputLabel(input) || input.getAttribute("placeholder") || input.getAttribute("name") || "";
        if (!label) continue;

        captures.push({
          type: "formvalue",
          value: val,
          label: label,
          fieldName: input.getAttribute("name") || "",
          fieldType: input.getAttribute("type") || "text",
          domain,
          sourceUrl: window.location.href,
          sourceTitle: document.title,
          capturedAt: Date.now(),
          expiresAt: Date.now() + BEHAVIORAL_TTL,
        });
      }

      if (captures.length === 0) return;

      // Deduplicate and store in IndexedDB
      const tx = db.transaction(BEHAVIORAL_STORE, "readwrite");
      const store = tx.objectStore(BEHAVIORAL_STORE);
      const idx = store.index("value");

      for (const cap of captures) {
        // Check for duplicates by value
        const existing = await new Promise((resolve) => {
          const req = idx.getAll(cap.value);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve([]);
        });
        const isDup = existing.some(e => e.type === cap.type && e.domain === cap.domain);
        if (!isDup) {
          store.add(cap);
        }
      }

      console.log(`[Glass AI] P2: Stored ${captures.length} behavioral observation(s) from ${domain}`);
    } catch (e) {
      console.warn("[Glass AI] P2 behavioral memory error:", e);
    }
  }

  // Query behavioral memory for form suggestions (cross-domain)
  async function getBehavioralSuggestions(fieldLabel, fieldType) {
    try {
      const db = await openBehavioralDB();
      const tx = db.transaction(BEHAVIORAL_STORE, "readonly");
      const store = tx.objectStore(BEHAVIORAL_STORE);
      const all = await new Promise((resolve) => {
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve([]);
      });

      const now = Date.now();
      const valid = all.filter(o => o.expiresAt > now);
      const labelLower = fieldLabel.toLowerCase();

      // Score each observation against the field
      const scored = valid.map(obs => {
        let score = 0;
        const obsLabel = (obs.label || "").toLowerCase();
        // Direct label match
        if (obsLabel && labelLower.includes(obsLabel)) score += 10;
        if (obsLabel && obsLabel.includes(labelLower)) score += 8;
        // Type-based matching
        if (fieldType === "email" && obs.type === "email") score += 15;
        if (fieldType === "tel" && obs.type === "phone") score += 15;
        if (/name/i.test(labelLower) && obs.type === "name") score += 12;
        if (/company|org/i.test(labelLower) && obs.type === "company") score += 12;
        if (/address|street/i.test(labelLower) && obs.type === "address") score += 12;
        if (/email/i.test(labelLower) && obs.type === "email") score += 12;
        if (/phone|tel|mobile/i.test(labelLower) && obs.type === "phone") score += 12;
        // Recency bonus
        const ageHours = (now - obs.capturedAt) / (1000 * 60 * 60);
        if (ageHours < 1) score += 5;
        else if (ageHours < 24) score += 3;
        else if (ageHours < 168) score += 1;
        return { ...obs, score };
      }).filter(o => o.score > 5).sort((a, b) => b.score - a.score);

      return scored.slice(0, 5); // top 5 suggestions
    } catch (e) {
      return [];
    }
  }

  // Purge expired entries from IndexedDB
  async function purgeExpiredBehavioralData() {
    try {
      const db = await openBehavioralDB();
      const tx = db.transaction(BEHAVIORAL_STORE, "readwrite");
      const store = tx.objectStore(BEHAVIORAL_STORE);
      const idx = store.index("expiresAt");
      const now = Date.now();

      const range = IDBKeyRange.upperBound(now);
      const req = idx.openCursor(range);
      req.onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };
    } catch (e) {
      console.warn("[Glass AI] Purge error:", e);
    }
  }

  // ===== P3: Cloud Sync — push/pull behavioral memory =====
  const SYNC_INTERVAL = 10 * 60 * 1000; // 10 minutes
  const LAST_SYNC_KEY = "glassai_last_sync";

  async function syncBehavioralMemoryToCloud() {
    try {
      const { glassai_auth_token, glassai_sync_enabled } = await chrome.storage.local.get(["glassai_auth_token", "glassai_sync_enabled"]);
      if (!glassai_sync_enabled || !glassai_auth_token) return;

      const db = await openBehavioralDB();
      const tx = db.transaction(BEHAVIORAL_STORE, "readonly");
      const store = tx.objectStore(BEHAVIORAL_STORE);
      const all = await new Promise((resolve) => {
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve([]);
      });

      const now = Date.now();
      const valid = all.filter(o => o.expiresAt > now);
      if (valid.length === 0) return;

      // Push to cloud
      const resp = await fetch(`${getApiBase()}/sync-memory`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${glassai_auth_token}`,
        },
        body: JSON.stringify({ action: "push", observations: valid }),
      });

      if (resp.ok) {
        const result = await resp.json();
        console.log(`[Glass AI] P3: Synced ${result.pushed} observations to cloud`);
        await chrome.storage.local.set({ [LAST_SYNC_KEY]: new Date().toISOString() });
      }
    } catch (e) {
      console.warn("[Glass AI] P3 cloud sync error:", e);
    }
  }

  async function pullCloudMemory() {
    try {
      const { glassai_auth_token, glassai_sync_enabled } = await chrome.storage.local.get(["glassai_auth_token", "glassai_sync_enabled"]);
      if (!glassai_sync_enabled || !glassai_auth_token) return;

      const { [LAST_SYNC_KEY]: lastSync } = await chrome.storage.local.get(LAST_SYNC_KEY);

      const resp = await fetch(`${getApiBase()}/sync-memory`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${glassai_auth_token}`,
        },
        body: JSON.stringify({ action: "pull", since: lastSync || null }),
      });

      if (!resp.ok) return;
      const { observations } = await resp.json();
      if (!observations || observations.length === 0) return;

      const db = await openBehavioralDB();
      const tx = db.transaction(BEHAVIORAL_STORE, "readwrite");
      const store = tx.objectStore(BEHAVIORAL_STORE);
      const idx = store.index("value");

      let merged = 0;
      for (const obs of observations) {
        const existing = await new Promise((resolve) => {
          const req = idx.getAll(obs.value);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve([]);
        });
        const isDup = existing.some(e => e.type === obs.type && e.domain === obs.domain);
        if (!isDup) {
          store.add({
            type: obs.type,
            value: obs.value,
            label: obs.label,
            domain: obs.domain,
            sourceUrl: obs.source_url,
            sourceTitle: obs.source_title,
            fieldName: obs.field_name,
            fieldType: obs.field_type,
            capturedAt: new Date(obs.captured_at).getTime(),
            expiresAt: new Date(obs.expires_at).getTime(),
          });
          merged++;
        }
      }

      if (merged > 0) {
        console.log(`[Glass AI] P3: Merged ${merged} observations from cloud`);
      }
      await chrome.storage.local.set({ [LAST_SYNC_KEY]: new Date().toISOString() });
    } catch (e) {
      console.warn("[Glass AI] P3 pull error:", e);
    }
  }

  function getApiBase() {
    // Use the same API_BASE pattern as background.js — injected at download time
    return "%%SUPABASE_URL%%/functions/v1";
  }

  // Message handler for memory management from dashboard
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "GET_BEHAVIORAL_MEMORY") {
      (async () => {
        try {
          const db = await openBehavioralDB();
          const tx = db.transaction(BEHAVIORAL_STORE, "readonly");
          const store = tx.objectStore(BEHAVIORAL_STORE);
          const all = await new Promise((resolve) => {
            const req = store.getAll();
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve([]);
          });
          const now = Date.now();
          sendResponse({ observations: all.filter(o => o.expiresAt > now) });
        } catch (e) {
          sendResponse({ observations: [], error: e.message });
        }
      })();
      return true;
    }

    if (message.type === "CLEAR_BEHAVIORAL_MEMORY") {
      (async () => {
        try {
          const db = await openBehavioralDB();
          const tx = db.transaction(BEHAVIORAL_STORE, "readwrite");
          tx.objectStore(BEHAVIORAL_STORE).clear();
          sendResponse({ success: true });
        } catch (e) {
          sendResponse({ success: false, error: e.message });
        }
      })();
      return true;
    }

    if (message.type === "DELETE_BEHAVIORAL_ENTRY") {
      (async () => {
        try {
          const db = await openBehavioralDB();
          const tx = db.transaction(BEHAVIORAL_STORE, "readwrite");
          tx.objectStore(BEHAVIORAL_STORE).delete(message.id);
          sendResponse({ success: true });
        } catch (e) {
          sendResponse({ success: false, error: e.message });
        }
      })();
      return true;
    }

    if (message.type === "TRIGGER_CLOUD_SYNC") {
      syncBehavioralMemoryToCloud().then(() => pullCloudMemory()).then(() => sendResponse({ success: true }));
      return true;
    }
  });

  // Run behavioral scan after page settles (delayed more than Tier 0)
  const isPerformanceSensitiveSite = () => {
    const host = window.location.hostname.replace(/^www\./, "");
    return host === "x.com" || host === "twitter.com";
  };

  setTimeout(() => {
    if (isPerformanceSensitiveSite()) return;
    scanAndStoreBehavioralData();
    purgeExpiredBehavioralData();
  }, 5000);

  // Cloud sync on a delay after behavioral scan
  setTimeout(() => {
    if (isPerformanceSensitiveSite()) return;
    syncBehavioralMemoryToCloud();
    pullCloudMemory();
  }, 15000);

  // Periodic sync
  setInterval(() => {
    if (isPerformanceSensitiveSite()) return;
    syncBehavioralMemoryToCloud();
  }, SYNC_INTERVAL);

  // ===== Entity Classification for Cross-Product Bridge =====
  // Tags captured values with standardized entity_type for shared_memory consumers
  // (e.g., TeamMate Forge, Innov8 Hub)

  const ENTITY_TYPE_MAP = {
    vin: "vin",
    ein: "ein",
    mrn: "mrn",
    policy: "policy_number",
    order: "order_id",
    routing: "routing_number",
    caseid: "case_number",
    course: "course_code",
    email: "email",
    phone: "phone",
    name: "person_name",
    company: "company_name",
    address: "address",
    formvalue: "form_value",
    otp: "otp",
    reference: "reference_number",
    apikey: "api_key",
    temppass: "temp_password",
    config: "config_value",
  };

  function classifyEntityType(capturedType) {
    return ENTITY_TYPE_MAP[capturedType] || capturedType;
  }

  // Publish classified entities to shared_memory via bridge-memory edge function
  async function publishEntitiesToBridge(captures) {
    if (captures.length === 0) return;
    try {
      const { glassai_auth_token } = await chrome.storage.local.get("glassai_auth_token");
      if (!glassai_auth_token) return;

      const events = captures.map(cap => ({
        source: "glassai",
        event_type: "extracted_entity",
        payload: {
          entity_type: classifyEntityType(cap.type),
          value: cap.value,
          label: cap.label,
          domain: cap.domain || new URL(cap.sourceUrl || window.location.href).hostname,
          page_url: cap.sourceUrl || window.location.href,
          page_title: cap.sourceTitle || document.title,
          confidence: 0.85,
          captured_at: cap.capturedAt || Date.now(),
        },
        metadata: { bridged_from: "capture_pipeline" },
      }));

      const resp = await fetch(`${getApiBase()}/bridge-memory`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${glassai_auth_token}`,
        },
        body: JSON.stringify({ action: "publish", events }),
      });

      if (resp.ok) {
        const result = await resp.json();
        if (result.published > 0) {
          console.log(`[Glass AI] Bridge: Published ${result.published} classified entities`);
        }
      }
    } catch (e) {
      console.warn("[Glass AI] Bridge entity publish error:", e);
    }
  }

  // ===== Intent Signal Publishing =====
  // Detects when user is on carrier/enrollment/quoting pages and publishes
  // structured intent events for cross-product consumers

  const INTENT_PATTERNS = [
    // Insurance carrier portals
    { intent: "carrier_quoting",     urlPatterns: [/quote/i, /rating/i, /premium/i],       titlePatterns: [/quote/i, /rating/i, /premium/i],       carriers: true },
    { intent: "carrier_enrollment",  urlPatterns: [/enroll/i, /application/i, /submit/i],  titlePatterns: [/enroll/i, /application/i, /new.?business/i], carriers: true },
    { intent: "policy_servicing",    urlPatterns: [/policy/i, /service/i, /endorsement/i], titlePatterns: [/policy/i, /service/i, /endorsement/i],  carriers: true },
    { intent: "claims_filing",       urlPatterns: [/claim/i, /loss/i, /fnol/i],            titlePatterns: [/claim/i, /loss.?notice/i, /fnol/i],     carriers: true },
    // General work intents
    { intent: "email_compose",       urlPatterns: [/compose/i, /mail.*new/i],              titlePatterns: [/compose/i, /new.?message/i],            carriers: false },
    { intent: "crm_data_entry",      urlPatterns: [/lead|contact|opportunity|deal/i],      titlePatterns: [/new.?(lead|contact|deal)/i],            carriers: false },
    { intent: "compliance_research", urlPatterns: [/regulation|compliance|filing|audit/i],  titlePatterns: [/compliance|regulation|filing/i],        carriers: false },
    { intent: "prospecting",         urlPatterns: [/linkedin.*search|prospect|lead.?gen/i], titlePatterns: [/search|prospect/i],                     carriers: false },
  ];

  // Known carrier domains for richer context
  const CARRIER_DOMAINS = [
    "aetna.com", "anthem.com", "bcbs.com", "cigna.com", "humana.com",
    "uhc.com", "unitedhealthcare.com", "kaiser", "metlife.com",
    "hartford.com", "travelers.com", "chubb.com", "zurich.com",
    "progressive.com", "geico.com", "statefarm.com", "allstate.com",
    "libertymutual.com", "nationwide.com", "usaa.com", "amfam.com",
    "erieinsurance.com", "hanover.com", "markel.com", "applied.com",
    "vertafore.com", "ivans.com", "ams360", "epic.com", "sagitta",
  ];

  function detectCarrier(hostname) {
    const domain = hostname.toLowerCase();
    for (const cd of CARRIER_DOMAINS) {
      if (domain.includes(cd.replace(".com", ""))) return cd.replace(".com", "").charAt(0).toUpperCase() + cd.replace(".com", "").slice(1);
    }
    return null;
  }

  async function detectAndPublishIntent() {
    try {
      const { glassai_auth_token } = await chrome.storage.local.get("glassai_auth_token");
      if (!glassai_auth_token) return;

      const url = window.location.href;
      const title = document.title;
      const hostname = window.location.hostname;
      const carrier = detectCarrier(hostname);

      const detectedIntents = [];
      for (const pattern of INTENT_PATTERNS) {
        // If it requires carrier context, skip non-carrier domains
        if (pattern.carriers && !carrier) continue;

        const urlMatch = pattern.urlPatterns.some(p => p.test(url));
        const titleMatch = pattern.titlePatterns.some(p => p.test(title));

        if (urlMatch || titleMatch) {
          detectedIntents.push({
            intent_type: pattern.intent,
            confidence: (urlMatch && titleMatch) ? 0.95 : 0.75,
          });
        }
      }

      if (detectedIntents.length === 0) return;

      // Deduplicate — don't re-publish the same intent for the same page
      const cacheKey = `glassai_intent_${hostname}_${detectedIntents[0].intent_type}`;
      const { [cacheKey]: lastPublished } = await chrome.storage.session.get(cacheKey);
      if (lastPublished && Date.now() - lastPublished < 5 * 60 * 1000) return; // 5min cooldown

      const events = detectedIntents.map(intent => ({
        source: "glassai",
        event_type: "intent_signal",
        payload: {
          intent_type: intent.intent_type,
          carrier_name: carrier,
          page_url: url,
          page_title: title,
          page_domain: hostname,
          confidence: intent.confidence,
          page_context: {
            has_forms: document.querySelectorAll("form").length > 0,
            form_count: document.querySelectorAll("form").length,
            has_tables: document.querySelectorAll("table").length > 0,
            input_count: document.querySelectorAll("input, select, textarea").length,
          },
          detected_at: new Date().toISOString(),
        },
        metadata: { auto_detected: true },
      }));

      const resp = await fetch(`${getApiBase()}/bridge-memory`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${glassai_auth_token}`,
        },
        body: JSON.stringify({ action: "publish", events }),
      });

      if (resp.ok) {
        const result = await resp.json();
        if (result.published > 0) {
          console.log(`[Glass AI] Intent: Published ${detectedIntents.map(i => i.intent_type).join(", ")} for ${carrier || hostname}`);
          await chrome.storage.session.set({ [cacheKey]: Date.now() });
        }
      }
    } catch (e) {
      console.warn("[Glass AI] Intent signal publish error:", e);
    }
  }

  // ===== Observer Deduplication Handshake =====
  // If TeamMate Forge (or another copilot extension) is active, Glass AI becomes
  // the primary observer and the other extension defers.

  async function checkAndClaimPrimaryObserver() {
    try {
      const { copilotEnabled } = await chrome.storage.local.get("copilotEnabled");
      if (copilotEnabled) {
        // Another copilot is installed. Glass AI claims primary observer role
        // because of its richer DOM extraction and PII masking.
        await chrome.storage.local.set({ glassai_is_primary_observer: true });
        console.log("[Glass AI] Dedup: Claimed primary observer role (copilot detected)");
      }
    } catch (e) {
      // Not critical — proceed normally
    }
  }

  // Run dedup check early
  checkAndClaimPrimaryObserver();

  // Hook entity publishing into the existing capture pipeline
  const _origStoreCapturedValues = storeCapturedValues;
  storeCapturedValues = async function(captures) {
    await _origStoreCapturedValues(captures);
    // Also publish classified entities to bridge
    publishEntitiesToBridge(captures);
  };

  // Hook entity publishing into behavioral scan
  const _origScanAndStore = scanAndStoreBehavioralData;
  scanAndStoreBehavioralData = async function() {
    await _origScanAndStore();
    // After behavioral scan, also detect and publish intent
    detectAndPublishIntent();
  };

  // ===== Proactive Preprocessing (ADR Decision 4) =====
  // On page load, predict top user intents and pre-cache guidance plans

  const PREPROCESS_CACHE_KEY = "glassai_preprocess";
  const PREPROCESS_TTL = 24 * 60 * 60 * 1000; // 24 hours

  // Domain → likely intents mapping
  const DOMAIN_INTENT_MAP = {
    "github.com":         ["create a new repository", "review pull requests", "manage settings"],
    "mail.google.com":    ["compose an email", "search emails", "manage labels"],
    "docs.google.com":    ["create a new document", "share with collaborators", "download as PDF"],
    "linkedin.com":       ["write a thoughtful comment on this post", "draft a connection request", "create a post inspired by this"],
    "x.com":              ["draft a reply to this tweet", "quote tweet with my take", "create a thread inspired by this"],
    "twitter.com":        ["draft a reply to this tweet", "quote tweet with my take", "create a thread inspired by this"],
    "youtube.com":        ["write a comment on this video", "summarize this video", "draft a response to a comment"],
    "instagram.com":      ["draft a comment on this post", "create a caption inspired by this", "suggest hashtags"],
    "reddit.com":         ["draft a reply to this post", "summarize the discussion", "write a top-level comment"],
    "facebook.com":       ["write a comment on this post", "draft a reply", "create a post inspired by this"],
    "threads.net":        ["draft a reply to this thread", "create a post inspired by this"],
    "salesforce.com":     ["create a new lead", "log an activity", "run a report"],
    "hubspot.com":        ["add a contact", "create a deal", "send an email sequence"],
    "amazon.com":         ["track my order", "manage returns", "update payment method"],
    "turbotax.intuit.com":["enter W-2 information", "review deductions", "file my return"],
  };

  // Social platforms get special treatment — quick action buttons in chat
  const SOCIAL_PLATFORMS = {
    "x.com":         { name: "X", icon: "𝕏", actions: ["Draft reply", "Quote with my take", "Create thread"] },
    "twitter.com":   { name: "X", icon: "𝕏", actions: ["Draft reply", "Quote with my take", "Create thread"] },
    "linkedin.com":  { name: "LinkedIn", icon: "💼", actions: ["Write comment", "Draft post", "Connection message"] },
    "youtube.com":   { name: "YouTube", icon: "▶️", actions: ["Write comment", "Summarize video", "Reply to comment"] },
    "instagram.com": { name: "Instagram", icon: "📸", actions: ["Draft comment", "Write caption", "Suggest hashtags"] },
    "reddit.com":    { name: "Reddit", icon: "🔴", actions: ["Draft reply", "Summarize thread", "Top-level comment"] },
    "facebook.com":  { name: "Facebook", icon: "📘", actions: ["Write comment", "Draft reply", "Create post"] },
    "threads.net":   { name: "Threads", icon: "🧵", actions: ["Draft reply", "Create post"] },
  };

  function detectSocialPlatform() {
    const domain = window.location.hostname.replace("www.", "");
    for (const [pattern, info] of Object.entries(SOCIAL_PLATFORMS)) {
      if (domain.includes(pattern)) return { ...info, domain: pattern };
    }
    return null;
  }

  async function runProactivePreprocessing() {
    try {
      const domain = window.location.hostname;
      const cacheKey = `${PREPROCESS_CACHE_KEY}_${domain}`;

      // Check if we have cached plans for this domain
      const cached = await chrome.storage.local.get(cacheKey);
      if (cached[cacheKey]) {
        const entry = cached[cacheKey];
        if (Date.now() - entry.cachedAt < PREPROCESS_TTL) {
          console.log(`[Glass AI] Proactive: Using cached plans for ${domain} (${entry.plans.length} intents)`);
          return; // Cache still valid
        }
      }

      // Find matching intents for this domain
      let intents = [];
      for (const [pattern, domainIntents] of Object.entries(DOMAIN_INTENT_MAP)) {
        if (domain.includes(pattern)) {
          intents = domainIntents;
          break;
        }
      }

      // If no predefined intents, generate from page structure
      if (intents.length === 0) {
        intents = inferIntentsFromPage();
      }

      if (intents.length === 0) return;

      // Pre-generate plans for top intents (fire-and-forget, don't block UX)
      const elements = extractPageElements().slice(0, 50);
      const plans = [];

      for (const intent of intents.slice(0, 3)) {
        try {
          const resp = await new Promise((resolve) => {
            chrome.runtime.sendMessage({
              type: "PLAN_STEPS",
              goal: intent,
              payload: {
                goal: intent,
                domData: {
                  url: window.location.href,
                  title: document.title,
                  elements,
                  viewport: { width: window.innerWidth, height: window.innerHeight },
                },
              },
            }, resolve);
          });

          if (resp?.plan || resp?.success) {
            plans.push({ intent, plan: resp.plan || resp, cachedAt: Date.now() });
          }
        } catch (e) {
          // Silently skip failed intents
        }
      }

      if (plans.length > 0) {
        await chrome.storage.local.set({
          [cacheKey]: { plans, cachedAt: Date.now(), domain }
        });
        console.log(`[Glass AI] Proactive: Cached ${plans.length} guidance plans for ${domain}`);
      }
    } catch (e) {
      console.warn("[Glass AI] Proactive preprocessing error:", e);
    }
  }

  function inferIntentsFromPage() {
    const intents = [];
    const headings = document.querySelectorAll("h1, h2");
    const buttons = document.querySelectorAll("button, a[role='button'], [class*='btn']");
    const forms = document.querySelectorAll("form");

    // Infer from primary CTA buttons
    for (const btn of buttons) {
      const text = (btn.textContent || "").trim();
      if (text.length > 2 && text.length < 40 && !text.match(/^(x|close|cancel|dismiss)$/i)) {
        const intent = text.replace(/^\+\s*/, "").replace(/^>\s*/, "");
        if (intent.length > 2) intents.push(intent);
      }
      if (intents.length >= 5) break;
    }

    // Infer from forms
    if (forms.length > 0) {
      intents.push("fill out the form on this page");
    }

    return intents.slice(0, 5);
  }

  // Retrieve cached plan if available (called when user asks a question)
  async function getCachedPlan(query) {
    try {
      const domain = window.location.hostname;
      const cacheKey = `${PREPROCESS_CACHE_KEY}_${domain}`;
      const cached = await chrome.storage.local.get(cacheKey);
      if (!cached[cacheKey]) return null;

      const entry = cached[cacheKey];
      if (Date.now() - entry.cachedAt > PREPROCESS_TTL) return null;

      const queryLower = query.toLowerCase();
      // Find best matching cached intent
      for (const p of entry.plans) {
        const intentLower = p.intent.toLowerCase();
        if (queryLower.includes(intentLower) || intentLower.includes(queryLower)) {
          console.log(`[Glass AI] Proactive: Cache HIT for "${query}" → "${p.intent}"`);
          return p.plan;
        }
        // Fuzzy: check word overlap
        const queryWords = queryLower.split(/\s+/);
        const intentWords = intentLower.split(/\s+/);
        const overlap = queryWords.filter(w => w.length > 3 && intentWords.includes(w)).length;
        if (overlap >= 2) {
          console.log(`[Glass AI] Proactive: Fuzzy cache HIT for "${query}" → "${p.intent}"`);
          return p.plan;
        }
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  // Run proactive preprocessing after page settles (8s delay to not compete with primary UX)
  setTimeout(() => {
    if (isPerformanceSensitiveSite()) return;
    runProactivePreprocessing();
  }, 8000);

  // Rotating placeholder examples
  const PLACEHOLDER_EXAMPLES = [
    "Set up a new repo on GitHub…",
    "Configure DNS on Cloudflare…",
    "Find my latest invoice on Stripe…",
    "Create an app registration in Azure…",
    "Update my billing info on AWS…",
    "Add a team member in Slack…",
  ];
  let placeholderIdx = 0;
  let placeholderInterval = null;

  function startPlaceholderRotation(input) {
    if (placeholderInterval) return;
    input.classList.add("uc-placeholder-rotate");
    placeholderInterval = setInterval(() => {
      input.style.opacity = "1";
      placeholderIdx = (placeholderIdx + 1) % PLACEHOLDER_EXAMPLES.length;
      input.placeholder = PLACEHOLDER_EXAMPLES[placeholderIdx];
    }, 3500);
  }

  function stopPlaceholderRotation(input) {
    if (placeholderInterval) { clearInterval(placeholderInterval); placeholderInterval = null; }
    input.classList.remove("uc-placeholder-rotate");
  }

  function buildWelcomeMessage(options) {
    const social = detectSocialPlatform();
    const contextChip = options.selectedText
      ? `<div class="uc-context-chip">📎 Selected: "${options.selectedText.slice(0, 60)}${options.selectedText.length > 60 ? '…' : ''}"</div>`
      : '';

    // Social reply mode
    if (social && activeSocialContext?.postText) {
      return `
        <div class="uc-msg uc-msg-assistant">
          ${social.icon} <strong>Reply Mode</strong> — Pick an intent below or type your own angle.
        </div>
      `;
    }

    // Social platform (no specific post context)
    if (social) {
      const actionButtons = social.actions.map(a =>
        `<button class="uc-quick-action" data-action="${a}">${a}</button>`
      ).join('');
      return `
        <div class="uc-msg uc-msg-assistant">
          ${social.icon} <strong>${social.name}</strong> — What would you like to do?
        </div>
        <div class="uc-quick-actions">${actionButtons}</div>
        ${contextChip}
      `;
    }

    // Normal page — warm, generic helper
    return `
      <div class="uc-msg uc-msg-assistant" style="font-size:13px;">
        Hey! I can answer questions, guide you through tasks, or build things for you. What do you need?
      </div>
      ${contextChip}
    `;
  }

  // ===== Chat Panel =====
  function createChatPanel(options = {}) {
    detectHostTheme();
    const root = ensureShadowHost();
    if (chatPanel) {
      chatPanel.style.display = "flex";
      if (isMinimized) restoreFromPill();
      if (options.prefill) {
        const input = shadowRoot.querySelector(".uc-input");
        if (input) input.value = options.prefill;
      }
      if (fabEl) fabEl.classList.add("uc-fab-hidden");
      return;
    }

    const panel = document.createElement("div");
    panel.className = "uc-panel";

    // Position
    const x = panelPos.x >= 0 ? panelPos.x : window.innerWidth - PANEL_W - 24;
    const y = panelPos.y >= 0 ? panelPos.y : window.innerHeight - PANEL_H - 24;
    panel.style.left = x + "px";
    panel.style.top = y + "px";

    // Build social context sections if in reply mode
    const hasSocialContext = activeSocialContext?.postText;
    const socialContextHTML = hasSocialContext ? `
      <div class="uc-social-context">
        <div class="uc-social-context-label">📌 Replying to</div>
        <div class="uc-social-context-post">${activeSocialContext.postText.slice(0, 300)}${activeSocialContext.postText.length > 300 ? '…' : ''}</div>
      </div>
      <div class="uc-intent-chips">
        <button class="uc-intent-chip" data-intent="engage">💬 Engage authentically</button>
        <button class="uc-intent-chip" data-intent="promote">🚀 Subtly mention our product</button>
        <button class="uc-intent-chip" data-intent="insight">🧠 Add industry insight</button>
        <button class="uc-intent-chip" data-intent="helpful">🤝 Be helpful/supportive</button>
      </div>
    ` : '';

    panel.innerHTML = `
      <div class="uc-header">
        <div class="uc-logo">G</div>
        <div style="flex:1">
          <div class="uc-title">Glass AI</div>
          <div class="uc-mode">${hasSocialContext ? '📝 Reply Mode' : ''}</div>
        </div>
        <button class="uc-header-btn uc-btn-more" title="More" style="font-size:14px;position:relative;">⋯</button>
        <button class="uc-header-btn uc-btn-minimize" title="Minimize">─</button>
        <button class="uc-header-btn uc-btn-close" title="Close">✕</button>
      </div>
      <div class="uc-progress-bar"><div class="uc-progress-fill"></div></div>
      ${socialContextHTML}
      <div class="uc-messages">
        ${buildWelcomeMessage(options)}
      </div>
      <div class="uc-composer">
        <button class="uc-voice-btn" title="Voice input">🎤</button>
        <textarea class="uc-input" placeholder="${hasSocialContext ? 'Type your angle…' : PLACEHOLDER_EXAMPLES[0]}" rows="1"></textarea>
        <button class="uc-send" title="Send">▶</button>
      </div>
      <div class="uc-resize-handle uc-resize-n" data-dir="n"></div>
      <div class="uc-resize-handle uc-resize-s" data-dir="s"></div>
      <div class="uc-resize-handle uc-resize-e" data-dir="e"></div>
      <div class="uc-resize-handle uc-resize-w" data-dir="w"></div>
      <div class="uc-resize-handle uc-resize-ne" data-dir="ne"></div>
      <div class="uc-resize-handle uc-resize-nw" data-dir="nw"></div>
      <div class="uc-resize-handle uc-resize-se" data-dir="se"></div>
      <div class="uc-resize-handle uc-resize-sw" data-dir="sw"></div>
    `;

    root.appendChild(panel);
    chatPanel = panel;

    // Wire up events
    setupDrag(panel);
    setupResize(panel);
    setupChatEvents(panel, options);

    if (options.prefill) {
      const input = panel.querySelector(".uc-input");
      input.value = options.prefill;
    }

    // Hide fab while panel is open
    if (fabEl) fabEl.classList.add("uc-fab-hidden");
  }

  // ===== Drag Logic =====
  function setupDrag(panel) {
    const header = panel.querySelector(".uc-header");

    header.addEventListener("mousedown", (e) => {
      if (e.target.closest(".uc-header-btn")) return;
      isDragging = true;
      const rect = panel.getBoundingClientRect();
      dragOffset.x = e.clientX - rect.left;
      dragOffset.y = e.clientY - rect.top;
      panel.style.transition = "none";
      e.preventDefault();
    });

    document.addEventListener("mousemove", (e) => {
      if (!isDragging) return;
      let nx = e.clientX - dragOffset.x;
      let ny = e.clientY - dragOffset.y;

      // Clamp to viewport
      nx = Math.max(0, Math.min(nx, window.innerWidth - panel.offsetWidth));
      ny = Math.max(0, Math.min(ny, window.innerHeight - panel.offsetHeight));

      panel.style.left = nx + "px";
      panel.style.top = ny + "px";
      panelPos.x = nx;
      panelPos.y = ny;
    });

    document.addEventListener("mouseup", () => {
      if (!isDragging) return;
      isDragging = false;
      panel.style.transition = "";

      // Snap to edges
      const rect = panel.getBoundingClientRect();
      if (rect.left < SNAP_THRESHOLD) panel.style.left = "12px";
      if (rect.top < SNAP_THRESHOLD) panel.style.top = "12px";
      if (window.innerWidth - rect.right < SNAP_THRESHOLD) panel.style.left = (window.innerWidth - rect.width - 12) + "px";
      if (window.innerHeight - rect.bottom < SNAP_THRESHOLD) panel.style.top = (window.innerHeight - rect.height - 12) + "px";

      panelPos.x = parseInt(panel.style.left);
      panelPos.y = parseInt(panel.style.top);
    });
  }

  // ===== Multi-directional Resize Logic =====
  function setupResize(panel) {
    const handles = panel.querySelectorAll(".uc-resize-handle");
    let resizing = false;
    let resizeDir = "";
    let startX = 0, startY = 0, startW = 0, startH = 0, startL = 0, startT = 0;

    handles.forEach(handle => {
      handle.addEventListener("mousedown", (e) => {
        resizing = true;
        resizeDir = handle.dataset.dir;
        startX = e.clientX;
        startY = e.clientY;
        const rect = panel.getBoundingClientRect();
        startW = rect.width;
        startH = rect.height;
        startL = rect.left;
        startT = rect.top;
        panel.style.transition = "none";
        e.preventDefault();
        e.stopPropagation();
      });
    });

    document.addEventListener("mousemove", (e) => {
      if (!resizing) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      let newW = startW, newH = startH, newL = startL, newT = startT;

      if (resizeDir.includes("e")) newW = Math.max(320, startW + dx);
      if (resizeDir.includes("w")) { newW = Math.max(320, startW - dx); newL = startL + dx; if (newW <= 320) newL = startL + startW - 320; }
      if (resizeDir.includes("s")) newH = Math.max(360, startH + dy);
      if (resizeDir.includes("n")) { newH = Math.max(360, startH - dy); newT = startT + dy; if (newH <= 360) newT = startT + startH - 360; }

      panel.style.width = newW + "px";
      panel.style.height = newH + "px";
      panel.style.left = newL + "px";
      panel.style.top = newT + "px";
      panelPos.x = newL;
      panelPos.y = newT;
    });

    document.addEventListener("mouseup", () => {
      if (resizing) {
        resizing = false;
        panel.style.transition = "";
      }
    });
  }

  // ===== Chat Events =====
  function setupChatEvents(panel, options) {
    const input = panel.querySelector(".uc-input");
    const sendBtn = panel.querySelector(".uc-send");
    const closeBtn = panel.querySelector(".uc-btn-close");
    const minBtn = panel.querySelector(".uc-btn-minimize");
    const moreBtn = panel.querySelector(".uc-btn-more");
    const voiceBtn = panel.querySelector(".uc-voice-btn");

    // Start rotating placeholders (stop when user types)
    startPlaceholderRotation(input);
    input.addEventListener("focus", () => stopPlaceholderRotation(input));
    input.addEventListener("blur", () => {
      if (!input.value.trim()) startPlaceholderRotation(input);
    });

    // ⋯ More menu (font controls, history, watch me)
    let moreMenuOpen = false;
    moreBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (moreMenuOpen) {
        const existing = panel.querySelector(".uc-more-menu");
        if (existing) existing.remove();
        moreMenuOpen = false;
        return;
      }
      const menu = document.createElement("div");
      menu.className = "uc-more-menu";
      menu.innerHTML = `
        <button class="uc-more-item" data-action="history">📋 Session History</button>
        <button class="uc-more-item" data-action="font-up">A+ Larger Text</button>
        <button class="uc-more-item" data-action="font-down">A− Smaller Text</button>
        <button class="uc-more-item" data-action="watch-me">👁️ Watch Me Mode</button>
      `;
      panel.appendChild(menu);
      moreMenuOpen = true;

      menu.querySelectorAll(".uc-more-item").forEach(item => {
        item.addEventListener("click", () => {
          const action = item.dataset.action;
          menu.remove();
          moreMenuOpen = false;
          if (action === "history") openSessionHistory(panel);
          if (action === "font-up" && fontSize < FONT_MAX) { fontSize += FONT_STEP; panel.style.fontSize = fontSize + "px"; }
          if (action === "font-down" && fontSize > FONT_MIN) { fontSize -= FONT_STEP; panel.style.fontSize = fontSize + "px"; }
          if (action === "watch-me") startWatchMeMode(panel);
        });
      });

      // Close on outside click
      setTimeout(() => {
        const closer = (ev) => {
          if (!menu.contains(ev.target) && ev.target !== moreBtn) {
            menu.remove();
            moreMenuOpen = false;
            document.removeEventListener("click", closer, true);
          }
        };
        document.addEventListener("click", closer, true);
      }, 50);
    });

    // Voice input (P2)
    let voiceRecognition = null;
    if (voiceBtn) {
      voiceBtn.addEventListener("click", () => {
        if (voiceRecognition) {
          voiceRecognition.stop();
          voiceRecognition = null;
          voiceBtn.classList.remove("uc-voice-active");
          return;
        }
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
          appendMessage(panel, "assistant", "Voice input isn't supported in this browser.");
          return;
        }
        voiceRecognition = new SpeechRecognition();
        voiceRecognition.continuous = false;
        voiceRecognition.interimResults = true;
        voiceRecognition.lang = "en-US";
        voiceBtn.classList.add("uc-voice-active");

        voiceRecognition.onresult = (event) => {
          let transcript = "";
          for (let i = 0; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
          }
          input.value = transcript;
          input.style.height = "auto";
          input.style.height = Math.min(input.scrollHeight, 120) + "px";
        };
        voiceRecognition.onend = () => {
          voiceBtn.classList.remove("uc-voice-active");
          voiceRecognition = null;
          // Auto-send if we got text
          if (input.value.trim()) sendMessage(panel);
        };
        voiceRecognition.onerror = () => {
          voiceBtn.classList.remove("uc-voice-active");
          voiceRecognition = null;
        };
        voiceRecognition.start();
      });
    }

    // Auto-expand textarea
    input.addEventListener("input", () => {
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight, 120) + "px";
    });

    // Send on Enter (shift+enter for newline)
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage(panel);
      }
    });

    sendBtn.addEventListener("click", () => sendMessage(panel));
    closeBtn.addEventListener("click", () => closePanel(panel));
    minBtn.addEventListener("click", () => minimizeToFab(panel));

    // ===== Intent Chips (social reply mode) =====
    panel.querySelectorAll(".uc-intent-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        const intent = chip.dataset.intent;
        const social = detectSocialPlatform();
        const postText = activeSocialContext?.postText || "";
        const intentMap = {
          engage: "Write an authentic, conversational reply that adds value to the discussion",
          promote: "Write a reply that subtly positions Glass AI as a helpful solution — no hard sell, just naturally relevant",
          insight: "Write a reply that adds genuine industry insight or a fresh perspective to this conversation",
          helpful: "Write a supportive, helpful reply that offers genuine value or encouragement",
        };
        const intentPrompt = intentMap[intent] || "Draft a thoughtful reply";
        // Remove intent chips after selection
        const chipsRow = panel.querySelector(".uc-intent-chips");
        if (chipsRow) chipsRow.remove();
        // Build the full prompt with context
        input.value = intentPrompt;
        sendSocialDraft(panel, intentPrompt, postText, social);
      });
    });

    // ===== Quick Action Buttons (social platforms) =====
    panel.querySelectorAll(".uc-quick-action").forEach(btn => {
      btn.addEventListener("click", () => {
        const action = btn.dataset.action;
        const social = detectSocialPlatform();
        const pageTitle = document.title || "";
        const selectedText = window.getSelection()?.toString()?.trim() || "";
        let prompt = action;
        if (selectedText) {
          prompt = `${action} about this: "${selectedText.slice(0, 300)}"`;
        } else if (pageTitle) {
          prompt = `${action} — I'm looking at: "${pageTitle}"`;
        }
        const actionsRow = panel.querySelector(".uc-quick-actions");
        if (actionsRow) actionsRow.remove();
        input.value = prompt;
        sendMessage(panel);
      });
    });

    // ===== History Button =====
    const historyBtn = panel.querySelector(".uc-btn-history");
    let historyDrawerOpen = false;
    if (historyBtn) {
      historyBtn.addEventListener("click", async () => {
        const existing = panel.querySelector(".uc-history-drawer");
        if (existing) { existing.remove(); historyDrawerOpen = false; return; }
        historyDrawerOpen = true;
        const history = await getSessionHistory();
        const activeSession = await loadSessionState();
        const drawer = document.createElement("div");
        drawer.className = "uc-history-drawer";
        let html = `<div class="uc-history-drawer-header"><span>Recent Sessions</span><button class="uc-header-btn" style="width:24px;height:24px;font-size:12px;" title="Close">✕</button></div>`;
        if (activeSession?.goal) {
          html += `<div class="uc-history-item uc-history-item-active" data-action="resume-active"><div class="uc-history-item-icon">⚡</div><div class="uc-history-item-body"><div class="uc-history-item-goal">${activeSession.goal}</div><div class="uc-history-item-meta"><span>Active · Step ${(activeSession.currentStepIndex||0)+1}/${(activeSession.steps||[]).length}</span></div></div></div>`;
        }
        if (history.length === 0 && !activeSession?.goal) {
          html += `<div class="uc-history-empty">No recent sessions yet.<br/>Start a task to build your history.</div>`;
        } else {
          for (const item of history) {
            const ago = formatTimeAgo(item.endedAt);
            html += `<div class="uc-history-item" data-action="reuse" data-goal="${item.goal.replace(/"/g, '&quot;')}"><div class="uc-history-item-icon">💬</div><div class="uc-history-item-body"><div class="uc-history-item-goal">${item.goal}</div><div class="uc-history-item-meta"><span>${ago}</span><span>${item.stepCount || 0} steps</span></div></div></div>`;
          }
        }
        drawer.innerHTML = html;
        panel.style.position && panel.appendChild(drawer);
        // Wire close
        drawer.querySelector(".uc-header-btn")?.addEventListener("click", () => { drawer.remove(); historyDrawerOpen = false; });
        // Wire item clicks
        drawer.querySelectorAll(".uc-history-item").forEach(item => {
          item.addEventListener("click", () => {
            const action = item.dataset.action;
            if (action === "resume-active") {
              drawer.remove(); historyDrawerOpen = false;
              // Already restored — just scroll to bottom
              const msgs = panel.querySelector(".uc-messages");
              if (msgs) msgs.scrollTop = msgs.scrollHeight;
            } else if (action === "reuse") {
              drawer.remove(); historyDrawerOpen = false;
              const goal = item.dataset.goal;
              if (goal) {
                const inp = panel.querySelector(".uc-input");
                if (inp) { inp.value = goal; inp.focus(); }
              }
            }
          });
        });
      });
    }

    // Focus input only if no other element is focused (don't steal focus from host page)
    setTimeout(() => {
      const active = document.activeElement;
      const isHostInput = active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.isContentEditable) && !active.closest("#glassai-shadow-host");
      if (!isHostInput) input.focus();
    }, 100);

    // P1: Restore session state if available
    loadSessionState().then(state => {
      if (!hasRecoverableSession(state)) return;
      const restoredGoal = inferGoalFromState(state);
      // Restore chat history
      if (state.chatMessages?.length > 0) {
        chatMessages = state.chatMessages;
        const messages = panel.querySelector(".uc-messages");
        for (const msg of state.chatMessages) {
          appendMessage(panel, msg.role === "user" ? "user" : "assistant", msg.content);
        }
      }
      // Restore goal and steps
      if (restoredGoal) {
        window.__glassai_goal = restoredGoal;
        reactiveGoal = restoredGoal;
      }
      if (state.steps?.length > 0) {
        steps = state.steps;
        currentStepIndex = state.currentStepIndex || 0;
        // Show a restoration notice
        const messages = panel.querySelector(".uc-messages");
        const notice = document.createElement("div");
        notice.style.cssText = `align-self:flex-start;font-size:11px;color:#9ca3af;padding:4px 10px;animation:uc-msg-in 0.2s ease-out;`;
        notice.textContent = `🔄 Restored session: "${restoredGoal || "in-progress guidance"}" (step ${currentStepIndex + 1}/${steps.length})`;
        messages.appendChild(notice);
        messages.scrollTop = messages.scrollHeight;
        // Resume execution if it was active
        if ((state.executionActive || state.reactiveActive || steps.length > 0) && currentStepIndex < steps.length) {
          startStepExecution(panel, currentStepIndex);
        }
      }
    });
  }

  // ===== Watchdog Validation (ADR Decision 2) =====
  // Non-blocking validation of guidance steps for safety and accuracy
  async function validateWithWatchdog(goal, stepsToValidate, panel) {
    try {
      const stepsText = stepsToValidate.map((s, i) => 
        `${i + 1}. ${s.description || s.instruction || ""} [target: ${s.targetText || s.targetSelector || "none"}]`
      ).join("\n");

      return await new Promise((resolve) => {
        chrome.runtime.sendMessage({
          type: "PLAN_STEPS",
          goal: goal,
          payload: {
            mode: "watchdog",
            goal: goal,
            stepsToValidate: stepsText,
          },
        }, (response) => {
          if (chrome.runtime.lastError) { resolve(null); return; }
          resolve(response);
        });
      });
    } catch (e) {
      console.warn("[Glass AI] Watchdog validation error:", e);
      return null;
    }
  }

  // ===== Social Draft Sender =====
  // Sends to the social-draft edge function, shows result with copy button
  async function sendSocialDraft(panel, userAngle, postText, social) {
    const input = panel.querySelector(".uc-input");
    appendMessage(panel, "user", userAngle);
    input.value = "";
    input.style.height = "auto";

    const messages = panel.querySelector(".uc-messages");
    const typing = document.createElement("div");
    typing.className = "uc-typing";
    typing.innerHTML = '<div class="uc-typing-dot"></div><div class="uc-typing-dot"></div><div class="uc-typing-dot"></div>';
    messages.appendChild(typing);
    messages.scrollTop = messages.scrollHeight;

    const mode = panel.querySelector(".uc-mode");
    mode.textContent = "Drafting…";

    try {
      // Call via background script which has auth
      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage({
          type: "SOCIAL_DRAFT",
          payload: {
            platform: social?.domain?.replace(".com", "").replace(".net", "") || "other",
            source_url: window.location.href,
            source_text: postText,
            user_angle: userAngle,
          },
        }, (resp) => {
          if (chrome.runtime.lastError) resolve({ error: chrome.runtime.lastError.message });
          else resolve(resp || { error: "No response" });
        });
      });

      typing.remove();
      mode.textContent = "📝 Reply Mode";

      if (response?.error) {
        if (response.authRequired || response.error.toLowerCase().includes("not authenticated")) {
          appendMessage(panel, "assistant", "🔑 Please sign in via the Glass AI extension popup (click the icon in your toolbar).");
          showGlassToast("🔑 Click the Glass AI extension icon to sign in", "warning");
        } else {
          appendMessage(panel, "assistant", "⚠️ " + response.error);
        }
        return;
      }

      const draft = response?.draft || "";
      if (!draft) {
        appendMessage(panel, "assistant", "I couldn't generate a draft. Try rephrasing your angle.");
        return;
      }

      // Show draft with copy button
      appendDraftMessage(panel, draft);

    } catch (err) {
      typing.remove();
      mode.textContent = "📝 Reply Mode";
      appendMessage(panel, "assistant", "⚠️ Something went wrong. Please try again.");
    }
  }

  function appendDraftMessage(panel, draftText) {
    const messages = panel.querySelector(".uc-messages");
    const wrapper = document.createElement("div");
    wrapper.style.cssText = "align-self:flex-start;max-width:90%;animation:uc-msg-in 0.2s ease-out;";

    const msg = document.createElement("div");
    msg.className = "uc-msg uc-msg-assistant";
    msg.style.cssText = "max-width:100%;margin-bottom:4px;";
    msg.textContent = draftText;

    const copyBtn = document.createElement("button");
    copyBtn.className = "uc-copy-draft";
    copyBtn.innerHTML = "📋 Copy to clipboard";
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(draftText);
        copyBtn.innerHTML = "✅ Copied!";
        copyBtn.classList.add("copied");
        setTimeout(() => {
          copyBtn.innerHTML = "📋 Copy to clipboard";
          copyBtn.classList.remove("copied");
        }, 2000);
      } catch (e) {
        // Fallback
        const ta = document.createElement("textarea");
        ta.value = draftText;
        ta.style.cssText = "position:fixed;left:-9999px;";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        copyBtn.innerHTML = "✅ Copied!";
        copyBtn.classList.add("copied");
        setTimeout(() => {
          copyBtn.innerHTML = "📋 Copy to clipboard";
          copyBtn.classList.remove("copied");
        }, 2000);
      }
    });

    wrapper.appendChild(msg);
    wrapper.appendChild(copyBtn);
    messages.appendChild(wrapper);
    messages.scrollTop = messages.scrollHeight;

    if (isMinimized) {
      unreadCount++;
      updatePillBadge();
    }
  }

  async function sendMessage(panel) {
    const input = panel.querySelector(".uc-input");
    const text = input.value.trim();
    if (!text) return;

    // If in social reply mode, route through social draft
    if (activeSocialContext?.postText) {
      const social = detectSocialPlatform();
      sendSocialDraft(panel, text, activeSocialContext.postText, social);
      return;
    }

    // Check for Watch Me stop command
    if (watchMeActive && /\b(done watching|stop watching|stop capture|end capture|finish capture)\b/i.test(text)) {
      input.value = "";
      input.style.height = "auto";
      appendMessage(panel, "user", text);
      stopWatchMeMode(panel);
      return;
    }

    // If Watch Me is active and user types text, treat as label for last step
    if (watchMeActive && watchMeSteps.length > 0) {
      const lastStep = watchMeSteps[watchMeSteps.length - 1];
      if (!lastStep.copy) {
        lastStep.copy = text;
        appendMessage(panel, "user", text);
        input.value = "";
        input.style.height = "auto";
        appendMessage(panel, "assistant", `✓ Step ${watchMeSteps.length} labeled: "${text}"`);
        // Update persisted data
        chrome.storage.local.set({
          glassai_watchme: {
            active: true,
            steps: watchMeSteps,
            flow_id: `capture_${Date.now()}`,
          },
        });
        return;
      }
    }

    // Add user message
    appendMessage(panel, "user", text);
    input.value = "";
    input.style.height = "auto";

    // Show typing indicator
    const messages = panel.querySelector(".uc-messages");
    const typing = document.createElement("div");
    typing.className = "uc-typing";
    typing.innerHTML = '<div class="uc-typing-dot"></div><div class="uc-typing-dot"></div><div class="uc-typing-dot"></div>';
    messages.appendChild(typing);
    messages.scrollTop = messages.scrollHeight;

    // Update mode
    const mode = panel.querySelector(".uc-mode");
    mode.textContent = "Thinking…";

    // ===== Proactive Cache Check =====
    // Try to use pre-cached guidance plan for instant response
    const cachedPlan = await getCachedPlan(text);
    if (cachedPlan) {
      typing.remove();
      mode.textContent = "⚡ Instant";
      const cachedSteps = cachedPlan.steps || cachedPlan.plan?.steps || [];
      if (cachedSteps.length > 0) {
        chatMessages.push({ role: "user", content: text });
        appendMessage(panel, "assistant", `⚡ I already prepared guidance for this! Here's your plan:`);
        chatMessages.push({ role: "assistant", content: "Pre-cached guidance loaded instantly." });
        steps = cachedSteps;
        currentStepIndex = 0;
        window.__glassai_goal = text;
        startStepExecution(panel, 0);
        startReactiveContinuation(panel, text);
        saveSessionState();
        return;
      }
    }

    // Send to background
    const pageContext = {
      url: window.location.href,
      title: document.title,
      elements: extractPageElements().slice(0, 20),
    };

    // Include active guidance context so AI continues walkthrough instead of treating as fresh question
    const guidanceContext = {};
    const activeGoal = reactiveGoal || window.__glassai_goal || "";
    if (activeGoal) guidanceContext.activeGoal = activeGoal;
    if (Array.isArray(steps) && steps.length > 0) {
      guidanceContext.steps = steps.map((s, i) => ({
        index: i,
        description: s.description || s.instruction || s.targetText || "",
        completed: i < currentStepIndex,
        current: i === currentStepIndex,
      }));
      guidanceContext.currentStepIndex = currentStepIndex;
      guidanceContext.totalSteps = steps.length;
    }

    chatMessages.push({ role: "user", content: text });
    saveSessionState(); // P1: persist after each user message

    chrome.runtime.sendMessage({
      type: "CHAT_MESSAGE",
      payload: { messages: chatMessages, pageContext, guidanceContext },
    }, (response) => {
      typing.remove();
      mode.textContent = "Ready";

      if (chrome.runtime.lastError) {
        appendMessage(panel, "assistant", "Sorry, I couldn't connect. Please try again.");
        return;
      }

      if (response?.error) {
        if (response.error.toLowerCase().includes("not authenticated") || response.error.toLowerCase().includes("log in") || response.authRequired) {
          appendMessage(panel, "assistant", "🔑 Session expired — click the Glass AI extension icon to sign in.");
          showGlassToast("🔑 Click the Glass AI extension icon to sign in", "warning");
        } else {
          appendMessage(panel, "assistant", "⚠️ " + response.error);
        }
        return;
      }

      // Extract reply
      const reply = response?.response || response?.message || "I'm working on that for you…";
      chatMessages.push({ role: "assistant", content: reply });
      appendMessage(panel, "assistant", reply);
      saveSessionState(); // P1: persist after each AI reply

      // Auto-detect page elements mentioned in the response and offer highlights
      const highlightTargets = detectHighlightableElements(reply, text);
      if (highlightTargets.length > 0 && !response?.steps && !response?.plan?.steps) {
        addShowOnPageButton(panel, highlightTargets);
      }

      // If AI returned guidance steps — auto-detect nav intent and start immediately
      const guidanceSteps = response?.steps || response?.plan?.steps;
      if (guidanceSteps?.length > 0) {
        steps = guidanceSteps;
        currentStepIndex = 0;
        guidanceStepTotal = guidanceSteps.length;
        window.__glassai_goal = text;

        // Run watchdog validation in background (non-blocking)
        validateWithWatchdog(text, guidanceSteps, panel).then(validation => {
          if (validation && !validation.valid && validation.issues?.length > 0) {
            const issueText = validation.issues.map(i => `⚠️ Step ${i.stepNumber}: ${i.concern}`).join("\n");
            appendMessage(panel, "assistant", `🛡️ **Safety Check:**\n${issueText}\n\n_Proceed with caution on flagged steps._`);
          }
        });

        // Auto-detect navigational intent — skip "Guide me" for obvious navigation requests
        const navPatterns = /\b(go to|take me|navigate|open|get to|show me how to get|how do i get|bring me|head to|visit)\b/i;
        if (navPatterns.test(text)) {
          // Navigational intent — start immediately
          updateProgressBar(panel, 0, guidanceSteps.length);
          startStepExecution(panel, 0);
          startReactiveContinuation(panel, text);
        } else {
          // Ambiguous — offer the button
          const messages = panel.querySelector(".uc-messages");
          const offerRow = document.createElement("div");
          offerRow.style.cssText = "display:flex;gap:8px;padding:4px 0;animation:uc-msg-in 0.2s ease-out;";
          const guideBtn = document.createElement("button");
          guideBtn.className = "uc-tooltip-btn uc-tooltip-btn-next";
          guideBtn.textContent = "🧭 Guide me there";
          guideBtn.style.cssText = "font-size:13px;padding:8px 16px;";
          guideBtn.addEventListener("click", () => {
            offerRow.remove();
            updateProgressBar(panel, 0, guidanceSteps.length);
            startStepExecution(panel, 0);
            startReactiveContinuation(panel, text);
          });
          offerRow.appendChild(guideBtn);
          messages.appendChild(offerRow);
          messages.scrollTop = messages.scrollHeight;
        }
      } else {
        // No steps — start reactive continuation for general chat
        startReactiveContinuation(panel, text);
      }
    });
  }

  // ===== Progress Bar =====
  function updateProgressBar(panel, current, total) {
    const fill = panel?.querySelector(".uc-progress-fill");
    if (!fill) return;
    const pct = total > 0 ? Math.round(((current) / total) * 100) : 0;
    fill.style.width = pct + "%";
    const mode = panel.querySelector(".uc-mode");
    if (mode && total > 0) mode.textContent = `Step ${current + 1} of ${total}`;
  }

  // ===== Watch Me Capture Mode =====
  // Records user clicks with full bounding-box, selector, URL, viewport, and screenshot data
  // for deterministic walkthrough creation per demo-click-capture-playbook.md

  let watchMeActive = false;
  let watchMeSteps = [];
  let watchMeStepCounter = 0;
  let watchMeIndicator = null;

  function buildUniqueSelector(el) {
    if (el.id) return `#${el.id}`;
    // Try aria-label
    const ariaLabel = el.getAttribute("aria-label");
    if (ariaLabel) return `[aria-label="${ariaLabel}"]`;
    // Try data-testid
    const testId = el.getAttribute("data-testid");
    if (testId) return `[data-testid="${testId}"]`;
    // Try href for links
    if (el.tagName === "A" && el.getAttribute("href")) {
      const href = el.getAttribute("href");
      return `a[href="${href}"]`;
    }
    // Build path: tag.class nth-child
    const parts = [];
    let cur = el;
    while (cur && cur !== document.body && parts.length < 4) {
      let seg = cur.tagName.toLowerCase();
      if (cur.className && typeof cur.className === "string") {
        const cls = cur.className.trim().split(/\s+/).filter(c => c.length < 40).slice(0, 2).join(".");
        if (cls) seg += "." + cls;
      }
      const parent = cur.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter(c => c.tagName === cur.tagName);
        if (siblings.length > 1) seg += `:nth-child(${Array.from(parent.children).indexOf(cur) + 1})`;
      }
      parts.unshift(seg);
      cur = parent;
    }
    return parts.join(" > ");
  }

  function determineBubbleSide(rect) {
    const rightSpace = window.innerWidth - rect.right;
    return rightSpace >= 320 ? "right" : "left";
  }

  function showWatchMeCaptureFeedback(rect, stepNum) {
    const root = ensureShadowHost();
    // Flash ring at click location
    const ring = document.createElement("div");
    ring.style.cssText = `
      position:fixed;
      top:${rect.top - 6}px;left:${rect.left - 6}px;
      width:${rect.width + 12}px;height:${rect.height + 12}px;
      border:3px solid ${SUCCESS};border-radius:8px;
      pointer-events:none;z-index:2147483646;
      animation:uc-watchme-flash 0.8s ease-out forwards;
      box-shadow:0 0 20px rgba(16,185,129,0.4);
    `;
    const badge = document.createElement("div");
    badge.style.cssText = `
      position:fixed;
      top:${rect.top - 18}px;left:${rect.right + 4}px;
      background:${SUCCESS};color:#fff;
      font-size:11px;font-weight:700;
      padding:2px 8px;border-radius:10px;
      pointer-events:none;z-index:2147483647;
      font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;
      animation:uc-msg-in 0.2s ease-out;
    `;
    badge.textContent = `Step ${stepNum} ✓`;
    root.appendChild(ring);
    root.appendChild(badge);
    setTimeout(() => { ring.remove(); badge.remove(); }, 1200);
  }

  function updateWatchMeIndicator() {
    if (!watchMeIndicator) return;
    const countEl = watchMeIndicator.querySelector(".wm-count");
    if (countEl) countEl.textContent = `${watchMeSteps.length} step${watchMeSteps.length !== 1 ? "s" : ""} captured`;
  }

  function startWatchMeMode(panel) {
    watchMeActive = true;
    watchMeSteps = [];
    watchMeStepCounter = 0;

    appendMessage(panel, "assistant",
      "🎯 **Watch Me Capture** is active!\n\n" +
      "Click on the elements you want to highlight in your walkthrough. " +
      "I'll record the **exact position**, **selector**, and **page URL** for each click.\n\n" +
      "• Navigate between pages — I'll follow and keep recording\n" +
      "• Each click = one walkthrough step\n" +
      "• Type a description after each click to label it\n\n" +
      "Say **\"done watching\"** or click **Stop Capture** when finished."
    );

    // Add recording indicator bar
    const root = ensureShadowHost();
    watchMeIndicator = document.createElement("div");
    watchMeIndicator.style.cssText = `
      position:fixed;top:8px;left:50%;transform:translateX(-50%);
      background:rgba(16,185,129,0.95);color:#fff;
      padding:6px 16px;border-radius:20px;
      font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;
      font-size:12px;font-weight:600;
      display:flex;align-items:center;gap:8px;
      z-index:2147483647;pointer-events:auto;
      box-shadow:0 4px 20px rgba(16,185,129,0.4);
      animation:uc-msg-in 0.3s ease-out;
    `;
    watchMeIndicator.innerHTML = `
      <span style="width:8px;height:8px;border-radius:50%;background:#fff;animation:uc-bounce 1.2s infinite;"></span>
      <span>Recording</span>
      <span class="wm-count" style="opacity:0.8;">0 steps captured</span>
      <button class="wm-stop" style="
        margin-left:8px;padding:3px 10px;border-radius:12px;
        border:1px solid rgba(255,255,255,0.4);background:rgba(255,255,255,0.15);
        color:#fff;font-size:11px;font-weight:600;cursor:pointer;
        font-family:inherit;
      ">Stop</button>
    `;
    root.appendChild(watchMeIndicator);

    // Stop button handler
    watchMeIndicator.querySelector(".wm-stop").addEventListener("click", () => {
      stopWatchMeMode(panel);
    });

    // Add flash animation to shadow styles
    const existingStyle = root.querySelector("style");
    if (existingStyle && !existingStyle.textContent.includes("uc-watchme-flash")) {
      existingStyle.textContent += `
        @keyframes uc-watchme-flash {
          0% { opacity:1; transform:scale(1); }
          50% { opacity:0.8; transform:scale(1.05); }
          100% { opacity:0; transform:scale(1.1); }
        }
      `;
    }

    // Click capture handler
    const watchClickHandler = (e) => {
      const el = e.target;
      // Ignore clicks on our own UI
      if (el.closest("#glassai-shadow-host")) return;
      if (el.closest(".uc-panel")) return;

      const rect = el.getBoundingClientRect();
      watchMeStepCounter++;

      const stepData = {
        id: `step_${String(watchMeStepCounter).padStart(2, "0")}`,
        url: window.location.href,
        page_title: document.title,
        selector: buildUniqueSelector(el),
        tag: el.tagName.toLowerCase(),
        text: (el.textContent || "").trim().slice(0, 80),
        aria_label: el.getAttribute("aria-label") || null,
        bbox: {
          x: Math.round(rect.left),
          y: Math.round(rect.top),
          w: Math.round(rect.width),
          h: Math.round(rect.height),
        },
        scroll: {
          x: Math.round(window.scrollX),
          y: Math.round(window.scrollY),
        },
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
        },
        bubble_side: determineBubbleSide(rect),
        copy: "", // User will label this
        captured_at: new Date().toISOString(),
      };

      watchMeSteps.push(stepData);
      showWatchMeCaptureFeedback(rect, watchMeStepCounter);
      updateWatchMeIndicator();

      // Show capture confirmation in chat
      const shortText = stepData.text.slice(0, 40) || stepData.tag;
      appendMessage(panel, "assistant",
        `✓ **Step ${watchMeStepCounter}** captured: "${shortText}"\n` +
        `📍 ${stepData.bbox.x},${stepData.bbox.y} (${stepData.bbox.w}×${stepData.bbox.h})\n` +
        `💬 _Type a label for this step, or keep clicking to capture more._`
      );

      // Save to storage for cross-page persistence
      chrome.storage.local.set({
        glassai_watchme: {
          active: true,
          steps: watchMeSteps,
          flow_id: `capture_${Date.now()}`,
          started_at: watchMeSteps[0]?.captured_at,
        },
      });
    };

    document.addEventListener("click", watchClickHandler, true);
    window.__glassai_watchMe = { handler: watchClickHandler, steps: watchMeSteps, panel, active: true };
  }

  function stopWatchMeMode(panel) {
    watchMeActive = false;

    // Remove click handler
    if (window.__glassai_watchMe?.handler) {
      document.removeEventListener("click", window.__glassai_watchMe.handler, true);
    }

    // Remove indicator
    if (watchMeIndicator) {
      watchMeIndicator.remove();
      watchMeIndicator = null;
    }

    // Clear persisted Watch Me state
    chrome.storage.local.remove("glassai_watchme");

    if (watchMeSteps.length === 0) {
      appendMessage(panel, "assistant", "No steps were captured. Watch Me mode ended.");
      window.__glassai_watchMe = null;
      return;
    }

    // Build export payload
    const captureData = {
      flow_id: `capture_${Date.now()}`,
      viewport: watchMeSteps[0]?.viewport || { width: window.innerWidth, height: window.innerHeight },
      captured_at: new Date().toISOString(),
      step_count: watchMeSteps.length,
      steps: watchMeSteps,
    };

    // Save to chrome storage
    chrome.storage.local.set({ glassai_watchme_export: captureData });

    // Show summary
    const stepList = watchMeSteps.map((s, i) =>
      `${i + 1}. **${s.text?.slice(0, 50) || s.tag}** @ ${s.url.replace(/^https?:\/\//, "").split("/").slice(0, 2).join("/")}`
    ).join("\n");

    appendMessage(panel, "assistant",
      `🎬 **Capture Complete!** ${watchMeSteps.length} steps recorded.\n\n${stepList}\n\n` +
      `📋 Copy the JSON below to use in walkthroughs, or say **"create walkthrough"** to build one now.`
    );

    // Add copy JSON button
    const messages = panel.querySelector(".uc-messages");
    const btnRow = document.createElement("div");
    btnRow.style.cssText = "display:flex;gap:8px;padding:6px 0;animation:uc-msg-in 0.2s ease-out;";

    const copyBtn = document.createElement("button");
    copyBtn.className = "uc-copy-draft";
    copyBtn.textContent = "📋 Copy Capture JSON";
    copyBtn.addEventListener("click", () => {
      navigator.clipboard.writeText(JSON.stringify(captureData, null, 2)).then(() => {
        copyBtn.textContent = "✓ Copied!";
        copyBtn.classList.add("copied");
        setTimeout(() => { copyBtn.textContent = "📋 Copy Capture JSON"; copyBtn.classList.remove("copied"); }, 2000);
      });
    });
    btnRow.appendChild(copyBtn);

    const replayBtn = document.createElement("button");
    replayBtn.className = "uc-tooltip-btn uc-tooltip-btn-next";
    replayBtn.textContent = "▶️ Preview as Walkthrough";
    replayBtn.style.cssText = "font-size:12px;padding:6px 14px;";
    replayBtn.addEventListener("click", () => {
      // Convert captured steps to guidance steps and preview
      const guidanceSteps = watchMeSteps.map(s => ({
        description: s.copy || s.text || `Click ${s.tag}`,
        instruction: s.copy || s.text || `Click ${s.tag}`,
        targetText: s.text,
        targetSelector: s.selector,
        url: s.url,
      }));
      steps = guidanceSteps;
      currentStepIndex = 0;
      startStepExecution(panel, 0);
    });
    btnRow.appendChild(replayBtn);

    messages.appendChild(btnRow);
    messages.scrollTop = messages.scrollHeight;

    window.__glassai_watchMe = null;
  }

  // ===== End-of-Guidance Conversion Hook =====
  function showEndOfGuidanceHook(panel) {
    const goal = window.__glassai_goal || reactiveGoal || "";
    const messages = panel.querySelector(".uc-messages");
    const hookRow = document.createElement("div");
    hookRow.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;padding:6px 0;animation:uc-msg-in 0.3s ease-out;";
    const saveBtn = document.createElement("button");
    saveBtn.className = "uc-tooltip-btn uc-tooltip-btn-next";
    saveBtn.textContent = "💾 Remember this for next time";
    saveBtn.style.cssText = "font-size:12px;padding:6px 14px;";
    saveBtn.addEventListener("click", () => {
      hookRow.remove();
      appendMessage(panel, "assistant", "✓ Saved! I'll remember this workflow for you.");
      saveSessionState();
    });
    hookRow.appendChild(saveBtn);
    messages.appendChild(hookRow);
    messages.scrollTop = messages.scrollHeight;
  }

  // ===== Session History Opener =====
  function openSessionHistory(panel) {
    // Delegate to existing history drawer logic
    const historyBtn = panel.querySelector(".uc-btn-history");
    if (historyBtn) { historyBtn.click(); return; }
    appendMessage(panel, "assistant", "No previous sessions found.");
  }

  function appendMessage(panel, role, text) {
    const messages = panel.querySelector(".uc-messages");
    const msg = document.createElement("div");
    msg.className = `uc-msg uc-msg-${role}`;
    // Render basic markdown: **bold** and [links](url)
    const rendered = text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\)]+)\)/g, '<a href="$2" target="_blank" style="color:inherit;text-decoration:underline">$1</a>')
      .replace(/\n/g, '<br>');
    msg.innerHTML = rendered;
    messages.appendChild(msg);
    messages.scrollTop = messages.scrollHeight;

    if (isMinimized && role === "assistant") {
      unreadCount++;
      updatePillBadge();
    }
  }

  // ===== Step Execution Engine =====
  // Combines click tracking + MutationObserver for auto-advancing steps
  // with hybrid re-analysis when significant DOM changes occur

  function stopExecution() {
    executionActive = false;
    if (executionObserver) { executionObserver.disconnect(); executionObserver = null; }
    if (executionTimeout) { clearTimeout(executionTimeout); executionTimeout = null; }
    pendingReanalysis = false;
  }

  function startStepExecution(panel, startIdx) {
    stopExecution();
    executionActive = true;
    currentStepIndex = startIdx;
    showStepCard(panel, startIdx);
  }

  function showStepCard(panel, stepIdx) {
    if (stepIdx >= steps.length) {
      // All steps complete
      stopExecution();
      clearGuidanceOverlays();
      updateProgressBar(panel, steps.length, steps.length);
      appendMessage(panel, "assistant", "✅ All done!");
      showEndOfGuidanceHook(panel);
      return;
    }

    const step = steps[stepIdx];
    const desc = step.description || step.instruction || `Step ${stepIdx + 1}`;
    const hasUrl = step.url && step.actionType === "navigate";
    const isChoice = step.actionType === "choose" || step.actionType === "decide" || step.choices?.length > 0;
    const isFill = step.actionType === "fill" || step.actionType === "type" || step.actionType === "input";

    // === Decision point: present choices and wait for user ===
    if (isChoice) {
      const choices = step.choices || [];
      const recommendation = step.recommendation || "";
      let choiceMsg = `🤔 **${desc}**`;
      if (choices.length > 0) {
        choiceMsg += "\n\n" + choices.map((c, i) => `**${i + 1}.** ${c}`).join("\n");
      }
      if (recommendation) {
        choiceMsg += `\n\n💡 **I recommend:** ${recommendation}`;
      }
      appendMessage(panel, "assistant", choiceMsg);

      // Show choice buttons if we have them
      if (choices.length > 0) {
        const messages = panel.querySelector(".uc-messages");
        const choiceRow = document.createElement("div");
        choiceRow.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;padding:4px 0;animation:uc-msg-in 0.2s ease-out;";
        choices.forEach((choice, i) => {
          const btn = document.createElement("button");
          btn.className = "uc-tooltip-btn uc-tooltip-btn-next";
          btn.textContent = choice;
          btn.style.cssText = "font-size:12px;padding:6px 12px;";
          btn.addEventListener("click", () => {
            choiceRow.remove();
            appendMessage(panel, "user", choice);
            chatMessages.push({ role: "user", content: `I chose: "${choice}" for step: "${desc}"` });
            chatMessages.push({ role: "assistant", content: `Great, going with "${choice}".` });
            // Try to click the matching element on the page
            const el = findBestElementByText(choice.toLowerCase());
            if (el) {
              clearHighlightOverlays();
              el.click();
              el.focus && el.focus();
            }
            advanceStep(panel, stepIdx);
          });
          choiceRow.appendChild(btn);
        });
        messages.appendChild(choiceRow);
        messages.scrollTop = messages.scrollHeight;
      }
      saveSessionState();
      return;
    }

    // === Form fill: offer to insert known values ===
    if (isFill) {
      appendMessage(panel, "assistant", `✏️ **${desc}**`);
      const targetText = (step.targetText || step.description || "").toLowerCase();
      const targetSelector = step.targetSelector || step.selector || "";
      const targetEl = findStepTarget(targetText, targetSelector);
      if (targetEl) {
        showHighlightTargets([{
          text: targetText,
          selector: targetSelector,
          label: desc,
          description: step.fillValue ? `I can fill this with: "${step.fillValue}"` : `Step ${stepIdx + 1} of ${steps.length}`,
        }], { onClickAdvance: true, stepIdx: stepIdx, panel: panel });

        // If we have a value to fill, offer it
        if (step.fillValue && (targetEl.tagName === "INPUT" || targetEl.tagName === "TEXTAREA" || targetEl.tagName === "SELECT")) {
          const messages = panel.querySelector(".uc-messages");
          const fillRow = document.createElement("div");
          fillRow.style.cssText = "display:flex;gap:6px;padding:4px 0;animation:uc-msg-in 0.2s ease-out;";
          const fillBtn = document.createElement("button");
          fillBtn.className = "uc-tooltip-btn uc-tooltip-btn-next";
          fillBtn.textContent = `📋 Fill with "${step.fillValue}"`;
          fillBtn.style.cssText = "font-size:12px;padding:6px 12px;";
          fillBtn.addEventListener("click", () => {
            fillRow.remove();
            targetEl.value = step.fillValue;
            targetEl.dispatchEvent(new Event("input", { bubbles: true }));
            targetEl.dispatchEvent(new Event("change", { bubbles: true }));
            appendMessage(panel, "assistant", `✓ Filled in "${step.fillValue}"`);
            advanceStep(panel, stepIdx);
          });
          fillRow.appendChild(fillBtn);
          messages.appendChild(fillRow);
          messages.scrollTop = messages.scrollHeight;
        }
      } else {
        watchForTargetAppearance(panel, step, stepIdx);
      }
      saveSessionState();
      return;
    }

    // === Navigation step: auto-navigate ===
    if (hasUrl) {
      appendMessage(panel, "assistant", `👆 **${desc}**`);
      setTimeout(() => { window.location.href = step.url; }, 600);
      return;
    }

    // === Standard click step ===
    appendMessage(panel, "assistant", `👆 **${desc}**`);

    // Find and highlight the target element
    const targetText = (step.targetText || step.description || "").toLowerCase();
    const targetSelector = step.targetSelector || step.selector || "";
    const targetEl = findStepTarget(targetText, targetSelector);

    if (targetEl) {
      // Use the spotlight highlight system with click-to-advance
      showHighlightTargets([{
        text: targetText,
        selector: targetSelector,
        label: desc,
        description: `Step ${stepIdx + 1} of ${steps.length}`,
      }], { onClickAdvance: true, stepIdx: stepIdx, panel: panel });
    } else {
      // Element not found — show instruction and wait for page changes
      const mode = panel.querySelector(".uc-mode");
      if (mode) mode.textContent = `Step ${stepIdx + 1}/${steps.length}`;
      watchForTargetAppearance(panel, step, stepIdx);
    }

    saveSessionState();
  }

  function updateStepStatus(card, text) {
    const status = card.querySelector(".uc-step-card-status");
    if (status) {
      status.style.display = "block";
      status.textContent = text;
    }
  }

  function advanceStep(panel, fromIdx) {
    // Clean up current detection
    if (executionObserver) { executionObserver.disconnect(); executionObserver = null; }
    if (executionTimeout) { clearTimeout(executionTimeout); executionTimeout = null; }
    clearHighlightOverlays();

    currentStepIndex = fromIdx + 1;
    saveSessionState();
    updateProgressBar(panel, currentStepIndex, guidanceStepTotal || steps.length);
    
    setTimeout(() => {
      if (!executionActive) return;
      showStepCard(panel, currentStepIndex);
    }, 500);
  }

  // Watch for a target element to appear in the DOM (e.g. after page transition)
  // If not found after timeout, ask AI for an alternative approach
  function watchForTargetAppearance(panel, step, stepIdx) {
    const targetText = (step.targetText || step.description || "").toLowerCase();
    const targetSelector = step.targetSelector || step.selector || "";
    let attempts = 0;
    const maxAttempts = 20; // 10 seconds
    const checker = setInterval(() => {
      attempts++;
      const el = findStepTarget(targetText, targetSelector);
      if (el) {
        clearInterval(checker);
        const desc = step.description || step.instruction || `Step ${stepIdx + 1}`;
        showHighlightTargets([{
          text: targetText,
          selector: targetSelector,
          label: desc,
          description: `Step ${stepIdx + 1} of ${steps.length}`,
        }], { onClickAdvance: true, stepIdx: stepIdx, panel: panel });
      } else if (attempts >= maxAttempts) {
        clearInterval(checker);
        // Element not found — ask AI for an alternative
        requestAlternativePath(panel, step, stepIdx);
      }
    }, 500);
  }

  // When an expected element isn't found, ask AI to re-analyze the page and suggest alternatives
  function requestAlternativePath(panel, failedStep, stepIdx) {
    const desc = failedStep.description || failedStep.instruction || "";
    const freshElements = extractPageElements().slice(0, 40);
    const goal = window.__glassai_goal || reactiveGoal || "";

    appendMessage(panel, "assistant", `🔍 I can't find "${desc}" on this page. Let me look for another way…`);

    const messages = panel.querySelector(".uc-messages");
    const typing = document.createElement("div");
    typing.className = "uc-typing";
    typing.innerHTML = '<div class="uc-typing-dot"></div><div class="uc-typing-dot"></div><div class="uc-typing-dot"></div>';
    messages.appendChild(typing);
    messages.scrollTop = messages.scrollHeight;

    chrome.runtime.sendMessage({
      type: "CHAT_MESSAGE",
      payload: {
        messages: [
          ...chatMessages,
          { role: "user", content: `I'm trying to: "${goal}". The expected element "${desc}" is NOT on this page — it may have been moved, renamed, or the site was updated. Here are the elements I can see on this page. Find an alternative way to accomplish the same thing. Give me ONLY the single next action to take. Be brief.` },
        ],
        pageContext: {
          url: window.location.href,
          title: document.title,
          elements: freshElements,
        },
      },
    }, (response) => {
      typing.remove();

      if (chrome.runtime.lastError || response?.error) {
        appendMessage(panel, "assistant", "I couldn't find an alternative. Try scrolling down — the element might be below the fold. Or let me know what you see!");
        return;
      }

      const reply = response?.response || response?.message || "";
      const newSteps = response?.steps || response?.plan?.steps;

      if (newSteps?.length > 0) {
        // Replace remaining steps with AI's new plan
        steps = [...steps.slice(0, stepIdx), ...newSteps];
        currentStepIndex = stepIdx;
        chatMessages.push({ role: "assistant", content: reply || "Found an alternative path!" });
        if (reply) appendMessage(panel, "assistant", reply);
        showStepCard(panel, stepIdx);
      } else if (reply) {
        chatMessages.push({ role: "assistant", content: reply });
        appendMessage(panel, "assistant", reply);
        // Try to highlight anything mentioned in the reply
        const highlights = detectHighlightableElements(reply, goal);
        if (highlights.length > 0) {
          showHighlightTargets(highlights, { onClickAdvance: true, stepIdx: stepIdx, panel: panel });
        }
      }
    });
  }

  function attachStepDetection(panel, card, step, stepIdx) {
    const targetText = (step.targetText || step.description || "").toLowerCase();
    const targetSelector = step.targetSelector || step.selector || "";
    const actionType = step.actionType || "click";

    // Find target element
    const targetEl = findStepTarget(targetText, targetSelector);

    if (targetEl) {
      // Highlight the target
      highlightStepTarget(targetEl);
      updateStepStatus(card, "👆 Waiting for you to " + actionType + "…");

      // Track click on target
      const clickHandler = () => {
        updateStepStatus(card, "✓ Clicked! Watching for changes…");
        // Start watching DOM for resulting changes (dropdown, modal, navigation)
        watchDOMAfterAction(panel, card, stepIdx);
      };
      targetEl.addEventListener("click", clickHandler, { once: true });
      executionClickHandler = { el: targetEl, handler: clickHandler };

      // Also watch for any click in the general area (user may click slightly different element)
      const generalClickHandler = (e) => {
        // If user clicked somewhere meaningful near the target
        const clicked = e.target;
        if (clicked === targetEl || targetEl.contains(clicked) || clicked.contains(targetEl)) return; // handled above
        
        // Check if user clicked a related element (e.g., dropdown item that appeared)
        const clickedText = (clicked.textContent || "").trim().toLowerCase();
        if (clickedText && targetText && (clickedText.includes(targetText) || targetText.includes(clickedText))) {
          updateStepStatus(card, "✓ Action detected! Watching…");
          watchDOMAfterAction(panel, card, stepIdx);
        }
      };
      document.addEventListener("click", generalClickHandler, { once: true, capture: true });
    } else {
      updateStepStatus(card, "🔍 Element not found on page — perform the action manually, then click Done");
    }
  }

  function findStepTarget(targetText, targetSelector) {
    // Try selector first
    if (targetSelector) {
      try { const el = document.querySelector(targetSelector); if (el) return el; } catch (e) {}
    }
    // Text-based search
    if (!targetText) return null;
    return findBestElementByText(targetText);
  }

  // Shared smart element finder — prefers smallest interactive elements, rejects oversized containers
  function findBestElementByText(targetText) {
    const searchText = targetText.toLowerCase();
    const INTERACTIVE_TAGS = new Set(["A", "BUTTON", "INPUT", "SELECT", "TEXTAREA"]);
    const INTERACTIVE_ROLES = new Set(["button", "link", "tab", "menuitem", "option", "checkbox", "radio"]);
    const candidates = document.querySelectorAll("a, button, input, select, textarea, [role='button'], [role='link'], [role='tab'], [role='menuitem'], [role='option'], [onclick], li, span, label, div[class*='menu'], div[class*='item'], div[class*='btn'], div[class*='button']");
    let bestMatch = null;
    let bestScore = -1;
    let bestTextLen = Infinity;

    for (const el of candidates) {
      // Skip elements inside our own overlay
      if (el.closest && el.closest("#glassai-shadow-host")) continue;

      const txt = (el.textContent || "").trim().toLowerCase();
      const ariaLabel = (el.getAttribute("aria-label") || "").toLowerCase();
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;

      let score = 0;

      // Text matching
      if (txt === searchText) score = 20;
      else if (txt.includes(searchText)) score = 10;
      else if (searchText.includes(txt) && txt.length > 3) score = 8;
      if (ariaLabel === searchText) score += 8;
      else if (ariaLabel.includes(searchText)) score += 5;

      if (score === 0) continue;

      // Bonus for interactive elements (a, button, input, etc.)
      const tag = el.tagName;
      const role = el.getAttribute("role") || "";
      if (INTERACTIVE_TAGS.has(tag)) score += 6;
      if (INTERACTIVE_ROLES.has(role)) score += 4;

      // Penalty for oversized containers (likely not the target)
      if (rect.width > 500 && rect.height > 200) score -= 8;
      if (rect.width > 800 || rect.height > 400) score -= 10;

      // Prefer elements with shorter text (more specific match)
      const textLen = txt.length;

      if (score > bestScore || (score === bestScore && textLen < bestTextLen)) {
        bestScore = score;
        bestMatch = el;
        bestTextLen = textLen;
      }
    }
    return bestMatch;
  }

  function highlightStepTarget(el) {
    clearGuidanceOverlays();
    const root = ensureShadowHost();
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    // Subtle highlight ring (no spotlight to keep it non-interruptive)
    const ring = document.createElement("div");
    ring.className = "uc-highlight";
    ring.style.cssText = `top:${rect.top - 6}px;left:${rect.left - 6}px;width:${rect.width + 12}px;height:${rect.height + 12}px;`;
    root.appendChild(ring);

    // Ripple dot
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    root.appendChild(createRippleDot(cx, cy));

    // Scroll into view if needed
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function watchDOMAfterAction(panel, card, stepIdx) {
    let mutationCount = 0;
    let significantChange = false;
    let settleTimer = null;

    // Watch for DOM mutations after the user's action
    if (executionObserver) executionObserver.disconnect();
    
    executionObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        // Count significant changes (new nodes added, not just text updates)
        if (m.type === "childList" && m.addedNodes.length > 0) {
          for (const node of m.addedNodes) {
            if (node.nodeType === 1) { // Element node
              mutationCount++;
              const el = node;
              // Detect significant UI changes: dropdowns, modals, new sections
              const tag = el.tagName?.toLowerCase() || "";
              const role = el.getAttribute?.("role") || "";
              const cls = el.className || "";
              if (role === "menu" || role === "listbox" || role === "dialog" ||
                  cls.toString().match(/dropdown|modal|popup|menu|overlay|popover/i) ||
                  tag === "dialog" || tag === "ul" || tag === "select") {
                significantChange = true;
              }
            }
          }
        }
        if (m.type === "attributes" && m.attributeName === "class") {
          mutationCount++;
        }
      }

      // Debounce: wait for DOM to settle
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        executionObserver?.disconnect();
        
        if (significantChange) {
          // Significant DOM change detected — trigger re-analysis
          updateStepStatus(card, "🔄 New UI detected — analyzing…");
          requestReanalysis(panel, stepIdx);
        } else if (mutationCount > 0) {
          // Minor changes — just advance to next step
          advanceStep(panel, stepIdx);
        } else {
          // No changes — advance anyway (user may have done the action)
          advanceStep(panel, stepIdx);
        }
      }, 800); // Wait 800ms for DOM to settle
    });

    executionObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "style", "hidden", "aria-expanded", "aria-hidden", "open"],
    });

    // Safety timeout: if no DOM changes after 5s, just advance
    executionTimeout = setTimeout(() => {
      if (executionObserver) executionObserver.disconnect();
      advanceStep(panel, stepIdx);
    }, 5000);
  }

  function requestReanalysis(panel, completedStepIdx) {
    if (pendingReanalysis) return;
    pendingReanalysis = true;

    const remainingSteps = steps.slice(completedStepIdx + 1);
    const originalGoal = window.__glassai_goal || (steps[0]?.description || "");
    const completedDescriptions = steps.slice(0, completedStepIdx + 1).map(s => s.description || s.instruction || "").join(" → ");

    // Get fresh DOM elements
    const freshElements = extractPageElements().slice(0, 30);

    // Show typing indicator
    const messages = panel.querySelector(".uc-messages");
    const typing = document.createElement("div");
    typing.className = "uc-typing";
    typing.innerHTML = '<div class="uc-typing-dot"></div><div class="uc-typing-dot"></div><div class="uc-typing-dot"></div>';
    messages.appendChild(typing);
    messages.scrollTop = messages.scrollHeight;

    const mode = panel.querySelector(".uc-mode");
    mode.textContent = "Re-analyzing…";

    chrome.runtime.sendMessage({
      type: "CHAT_MESSAGE",
      payload: {
        messages: [
          { role: "user", content: `Continue guiding me. Original goal: "${originalGoal}". Steps completed so far: ${completedDescriptions}. The page has changed — I see new elements (possibly a dropdown, modal, or new page section). What should I do next?` },
        ],
        pageContext: {
          url: window.location.href,
          title: document.title,
          elements: freshElements,
        },
      },
    }, (response) => {
      typing.remove();
      mode.textContent = "Guiding";
      pendingReanalysis = false;

      if (chrome.runtime.lastError || response?.error) {
        // Fallback: just advance to next pre-planned step
        currentStepIndex = completedStepIdx + 1;
        showStepCard(panel, currentStepIndex);
        return;
      }

      // Check if AI returned new steps
      const newSteps = response?.steps || response?.plan?.steps;
      if (newSteps?.length > 0) {
        // Replace remaining steps with fresh ones from AI
        steps = [...steps.slice(0, completedStepIdx + 1), ...newSteps];
        currentStepIndex = completedStepIdx + 1;

        // Show a re-analysis notice
        const notice = document.createElement("div");
        notice.style.cssText = `align-self:flex-start;font-size:11px;color:#9ca3af;padding:4px 10px;animation:uc-msg-in 0.2s ease-out;`;
        notice.textContent = `🔄 Adjusted plan based on what appeared (${newSteps.length} new step${newSteps.length > 1 ? "s" : ""})`;
        messages.appendChild(notice);

        showStepCard(panel, currentStepIndex);
      } else {
        // No new steps — show response and advance
        const reply = response?.response || response?.message || "";
        if (reply) {
          appendMessage(panel, "assistant", reply);
        }
        currentStepIndex = completedStepIdx + 1;
        showStepCard(panel, currentStepIndex);
      }
    });
  }

  // ===== Reactive Continuation System =====
  // Watches for user actions after Quick Tips (typing in search boxes, page navigation)
  // and automatically continues guidance without requiring a new prompt.

  function startReactiveContinuation(panel, goal) {
    stopReactiveContinuation();
    reactivePanel = panel;
    reactiveGoal = goal || window.__glassai_goal || inferGoalFromState({ chatMessages, steps }) || "";
    lastKnownUrl = window.location.href;

    // 1. Watch for URL changes (navigation after clicking a link or submitting a form)
    const urlCheckInterval = setInterval(() => {
      const currentUrl = window.location.href;
      if (currentUrl !== lastKnownUrl) {
        lastKnownUrl = currentUrl;
        // User navigated! Auto-continue guidance on new page
        onReactiveNavigation(panel, "navigated to a new page");
      }
    }, 500);

    // 2. Listen for popstate/hashchange
    const popstateHandler = () => {
      setTimeout(() => {
        if (window.location.href !== lastKnownUrl) {
          lastKnownUrl = window.location.href;
          onReactiveNavigation(panel, "navigated via back/forward");
        }
      }, 300);
    };
    window.addEventListener("popstate", popstateHandler);
    window.addEventListener("hashchange", popstateHandler);

    // 3. Watch for user typing in search/input fields (following Quick Tips)
    // IMPORTANT: Only observe, never preventDefault/stopPropagation on host page inputs
    const inputHandler = (e) => {
      const el = e.target;
      if (!el || el.closest("#glassai-shadow-host")) return;
      const tag = el.tagName;
      const isContentEditable = el.getAttribute("contenteditable") === "true" || el.isContentEditable;
      if (tag !== "INPUT" && tag !== "TEXTAREA" && !isContentEditable) return;

      // Skip social compose areas — never interfere with post/reply composition
      const isSocialCompose = el.closest("[data-testid='tweetTextarea_0']") ||
        el.closest("[role='textbox'][data-placeholder]") ||
        el.closest(".ql-editor") ||
        el.closest("[contenteditable='true'][role='textbox']") ||
        el.closest("[aria-label*='Post']") ||
        el.closest("[aria-label*='Reply']") ||
        el.closest("[aria-label*='Comment']");
      if (isSocialCompose) return;

      // Only attach to search-like inputs, not general text fields
      const inputType = (el.getAttribute("type") || "").toLowerCase();
      const isSearchLike = inputType === "search" || el.getAttribute("role") === "searchbox" ||
        (el.getAttribute("placeholder") || "").toLowerCase().includes("search");
      if (!isSearchLike && tag !== "INPUT") return;

      // Detect form submission after typing (Enter key or form submit)
      if (!el.__glassai_submit_listener) {
        el.__glassai_submit_listener = true;
        el.addEventListener("keydown", (ke) => {
          if (ke.key === "Enter") {
            // User pressed Enter in an input — likely following a Quick Tip
            setTimeout(() => {
              if (window.location.href !== lastKnownUrl) {
                lastKnownUrl = window.location.href;
                onReactiveNavigation(panel, `searched/submitted: "${el.value}"`);
              } else {
                // Page didn't navigate but content may have changed
                onReactivePageUpdate(panel, `typed "${el.value}" and pressed Enter`);
              }
            }, 1500); // Wait for page to respond
          }
        });
      }
    };
    document.addEventListener("focusin", inputHandler, true);

    // 4. Watch for form submissions
    const submitHandler = (e) => {
      const form = e.target;
      if (form.closest && form.closest("#glassai-shadow-host")) return;
      setTimeout(() => {
        if (window.location.href !== lastKnownUrl) {
          lastKnownUrl = window.location.href;
          onReactiveNavigation(panel, "submitted a form");
        } else {
          onReactivePageUpdate(panel, "submitted a form");
        }
      }, 1500);
    };
    document.addEventListener("submit", submitHandler, true);

    reactiveWatcher = {
      urlCheckInterval,
      popstateHandler,
      inputHandler,
      submitHandler,
    };
  }

  function stopReactiveContinuation() {
    if (!reactiveWatcher) return;
    clearInterval(reactiveWatcher.urlCheckInterval);
    window.removeEventListener("popstate", reactiveWatcher.popstateHandler);
    window.removeEventListener("hashchange", reactiveWatcher.popstateHandler);
    document.removeEventListener("focusin", reactiveWatcher.inputHandler, true);
    document.removeEventListener("submit", reactiveWatcher.submitHandler, true);
    reactiveWatcher = null;
    reactivePanel = null;
  }

  function onReactiveNavigation(panel, actionDescription) {
    if (!panel || pendingReanalysis) return;
    const activeGoal = reactiveGoal || inferGoalFromState({ goal: window.__glassai_goal, chatMessages, steps });
    if (!reactiveGoal && activeGoal) reactiveGoal = activeGoal;

    // Keep companion visible while navigating
    if (isMinimized) restoreFromPill();
    panel.style.display = "flex";
    if (fabEl) fabEl.classList.add("uc-fab-hidden");

    // Re-scan for capturable values on the new page
    runValueCaptureScan();

    // Wait for new page to load
    setTimeout(() => {
      const freshElements = extractPageElements().slice(0, 30);
      const mode = panel.querySelector(".uc-mode");
      if (mode) mode.textContent = "Guiding…";

      // Show typing indicator
      const messages = panel.querySelector(".uc-messages");
      const typing = document.createElement("div");
      typing.className = "uc-typing";
      typing.innerHTML = '<div class="uc-typing-dot"></div><div class="uc-typing-dot"></div><div class="uc-typing-dot"></div>';
      messages.appendChild(typing);
      messages.scrollTop = messages.scrollHeight;

      pendingReanalysis = true;

      // Build step progress context for the continuation goal
      let continuationGoal = activeGoal || "this task";
      if (Array.isArray(steps) && steps.length > 0) {
        const remaining = steps.slice(currentStepIndex).map((s, i) =>
          `${currentStepIndex + i + 1}. ${s.description || s.instruction || s.targetText || ""}`
        ).join("; ");
        continuationGoal += ` | Remaining steps: ${remaining}`;
      }

      // Use PLAN_STEPS instead of CHAT_MESSAGE so AI returns structured steps with targetText
      // This enables auto-highlighting without user needing to type "now what"
      chrome.runtime.sendMessage({
        type: "PLAN_STEPS",
        goal: `Continue guiding on this new page toward: "${activeGoal || "this task"}". I just ${actionDescription}. Give me the steps for THIS page only — what to click, fill, or do next. Be specific about which element to interact with.`,
        payload: {
          goal: continuationGoal,
          domData: {
            url: window.location.href,
            title: document.title,
            elements: freshElements,
          },
        },
      }, (response) => {
        typing.remove();
        if (mode) mode.textContent = "Guiding";
        pendingReanalysis = false;

        if (chrome.runtime.lastError || response?.error) {
          appendMessage(panel, "assistant", "I'm here — tell me what you need on this page!");
          return;
        }

        // PLAN_STEPS returns structured steps — auto-execute with highlights
        const newSteps = response?.steps || response?.plan?.steps;
        if (newSteps?.length > 0) {
          steps = newSteps;
          currentStepIndex = 0;
          // Auto-start highlighting the first step — no user input needed
          startStepExecution(panel, 0);
          saveSessionState();
        } else {
          // Fallback: if AI returned prose instead of steps, show it
          const reply = response?.response || response?.message || "";
          if (reply) {
            chatMessages.push({ role: "assistant", content: reply });
            appendMessage(panel, "assistant", reply);
            const highlights = detectHighlightableElements(reply, activeGoal || reactiveGoal);
            if (highlights.length > 0) addShowOnPageButton(panel, highlights);
          } else {
            appendMessage(panel, "assistant", "I'm on the new page with you. What should we do here?");
          }
        }
      });
    }, 1200); // slightly longer delay for page to fully render
  }

  function onReactivePageUpdate(panel, actionDescription) {
    if (!panel || pendingReanalysis) return;
    const activeGoal = reactiveGoal || inferGoalFromState({ goal: window.__glassai_goal, chatMessages, steps });
    if (!reactiveGoal && activeGoal) reactiveGoal = activeGoal;

    // Keep companion visible while navigating
    if (isMinimized) restoreFromPill();
    panel.style.display = "flex";
    if (fabEl) fabEl.classList.add("uc-fab-hidden");

    // Similar to navigation but for same-page updates (AJAX, dynamic content)
    setTimeout(() => {
      // Check if DOM has significantly changed
      const freshElements = extractPageElements().slice(0, 30);
      const mode = panel.querySelector(".uc-mode");
      if (mode) mode.textContent = "Watching…";

      // Silently check — no verbose message

      const messages = panel.querySelector(".uc-messages");
      const typing = document.createElement("div");
      typing.className = "uc-typing";
      typing.innerHTML = '<div class="uc-typing-dot"></div><div class="uc-typing-dot"></div><div class="uc-typing-dot"></div>';
      messages.appendChild(typing);
      messages.scrollTop = messages.scrollHeight;

      pendingReanalysis = true;

      chrome.runtime.sendMessage({
        type: "CHAT_MESSAGE",
        payload: {
          messages: [
            ...chatMessages,
            { role: "user", content: `I ${actionDescription} on this page (${window.location.href}). The page may have updated with new content. Continue guiding me toward: "${activeGoal || "this task"}". What should I do next?` },
          ],
          pageContext: {
            url: window.location.href,
            title: document.title,
            elements: freshElements,
          },
        },
      }, (response) => {
        typing.remove();
        if (mode) mode.textContent = "Ready";
        pendingReanalysis = false;

        if (chrome.runtime.lastError || response?.error) return;

        const reply = response?.response || response?.message || "";
        if (reply) {
          chatMessages.push({ role: "assistant", content: reply });
          appendMessage(panel, "assistant", reply);
        }

        const newSteps = response?.steps || response?.plan?.steps;
        if (newSteps?.length > 0) {
          steps = newSteps;
          currentStepIndex = 0;
          startStepExecution(panel, 0);
        } else {
          const highlights = detectHighlightableElements(reply, activeGoal || reactiveGoal);
          if (highlights.length > 0) addShowOnPageButton(panel, highlights);
        }
      });
    }, 1200);
  }

  function isNavigationModeSticky() {
    const hasGoal = !!(reactiveGoal || window.__glassai_goal || inferGoalFromState({ chatMessages, steps }));
    const hasLiveGuidance = executionActive || !!reactiveWatcher || pendingReanalysis;
    const hasPendingSteps = Array.isArray(steps) && steps.length > 0 && currentStepIndex < steps.length;
    return (hasGoal || hasPendingSteps) && (hasLiveGuidance || hasPendingSteps);
  }

  let minimizedBar = null;

  function minimizeToFab(panel) {
    // Always allow minimize — user should be able to collapse the panel

    isMinimized = true;
    panel.style.display = "none";
    if (fabEl) fabEl.classList.remove("uc-fab-hidden");

    const root = ensureShadowHost();
    const rect = panel.getBoundingClientRect();

    const bar = document.createElement("div");
    bar.className = "uc-minimized-bar";
    bar.style.left = rect.left + "px";
    bar.style.bottom = "24px";
    bar.style.width = Math.max(280, rect.width) + "px";
    bar.style.top = "auto";
    bar.setAttribute("data-role", "minimized-bar");

    bar.innerHTML = `
      <div class="uc-bar-logo">G</div>
      <span class="uc-bar-title">Glass AI</span>
      <input class="uc-bar-input" placeholder="Ask anything..." />
      <button class="uc-bar-btn uc-bar-expand" title="Expand">⬆</button>
      <button class="uc-bar-btn uc-bar-close-btn" title="Close">✕</button>
    `;

    // Wire bar events
    const barInput = bar.querySelector(".uc-bar-input");
    const expandBtn = bar.querySelector(".uc-bar-expand");
    const closeBarBtn = bar.querySelector(".uc-bar-close-btn");

    barInput.addEventListener("mousedown", (e) => e.stopPropagation());
    barInput.addEventListener("click", (e) => e.stopPropagation());
    barInput.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        const text = barInput.value.trim();
        if (text) {
          barInput.value = "";
          restoreFromBar();
          // Send the message after restoring
          if (chatPanel) {
            const input = chatPanel.querySelector(".uc-input");
            if (input) { input.value = text; sendMessage(chatPanel); }
          }
        }
      }
    });

    expandBtn.addEventListener("click", (e) => { e.stopPropagation(); restoreFromBar(); });
    closeBarBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      bar.remove();
      minimizedBar = null;
    });

    // Drag support for bar
    let barDragging = false;
    let bdx = 0, bdy = 0;
    bar.addEventListener("mousedown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "BUTTON") return;
      barDragging = true;
      bdx = e.clientX - bar.getBoundingClientRect().left;
      bdy = e.clientY - bar.getBoundingClientRect().top;
      bar.style.transition = "none";
      e.preventDefault();
    });
    document.addEventListener("mousemove", (e) => {
      if (!barDragging) return;
      bar.style.left = (e.clientX - bdx) + "px";
      bar.style.top = (e.clientY - bdy) + "px";
      bar.style.bottom = "auto";
    });
    document.addEventListener("mouseup", () => {
      if (barDragging) { barDragging = false; bar.style.transition = ""; }
    });

    root.appendChild(bar);
    minimizedBar = bar;
    setTimeout(() => barInput.focus(), 100);
  }

  function restoreFromBar() {
    isMinimized = false;
    unreadCount = 0;
    if (minimizedBar) { minimizedBar.remove(); minimizedBar = null; }
    const oldBar = shadowRoot?.querySelector("[data-role='minimized-bar']");
    if (oldBar) oldBar.remove();
    const pill = shadowRoot?.querySelector("[data-role='pill']");
    if (pill) pill.remove();
    if (chatPanel) chatPanel.style.display = "flex";
    if (fabEl) fabEl.classList.add("uc-fab-hidden");
  }

  // Keep legacy restoreFromPill as alias
  function restoreFromPill() { restoreFromBar(); }

  function updatePillBadge() {
    // Update badge on minimized bar
    const bar = shadowRoot?.querySelector("[data-role='minimized-bar']");
    if (!bar) return;
    let badge = bar.querySelector(".uc-badge");
    if (unreadCount <= 0) {
      if (badge) badge.remove();
      return;
    }
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "uc-badge";
      badge.style.cssText = "position:absolute;top:-6px;right:-6px;";
      bar.appendChild(badge);
    }
    badge.textContent = unreadCount > 9 ? "9+" : unreadCount;
  }

  function closePanel(panel, forceClose) {
    // User explicitly clicked X — always allow close
    if (!forceClose && isNavigationModeSticky()) {
      // Show a brief confirmation instead of blocking
      if (!panel._closeConfirmPending) {
        panel._closeConfirmPending = true;
        const orig = panel.querySelector(".uc-btn-close");
        if (orig) { orig.title = "Click again to close"; orig.textContent = "⚠"; }
        setTimeout(() => {
          panel._closeConfirmPending = false;
          if (orig) { orig.title = "Close"; orig.textContent = "✕"; }
        }, 2000);
        return;
      }
    }
    panel._closeConfirmPending = false;

    stopReactiveContinuation();
    stopExecution();
    const goal = window.__glassai_goal || reactiveGoal || "";
    if (goal) {
      saveSessionToHistory(goal, chatMessages.length, steps.length);
    }
    clearSessionState();
    activeSocialContext = null; // Clear social reply context
    panel.classList.add("uc-closing");
    setTimeout(() => {
      panel.style.display = "none";
      panel.classList.remove("uc-closing");
    }, 200);
    // Show fab again
    if (fabEl) fabEl.classList.remove("uc-fab-hidden");
  }

  // ===== Visual Guidance Engine =====
  function clearGuidanceOverlays() {
    if (!shadowRoot) return;
    const els = shadowRoot.querySelectorAll(".uc-highlight, .uc-guide-tooltip, .uc-arrow-svg, .uc-spotlight, .uc-ripple-dot, .uc-complete-toast");
    els.forEach(el => el.remove());
  }

  function findTargetElement(step) {
    // Try selector first
    if (step.selector) {
      try { const el = document.querySelector(step.selector); if (el) return el; } catch (e) {}
    }
    // Use smart text-based finder
    const targetText = step.targetText || step.description || "";
    if (targetText) return findBestElementByText(targetText);
    return null;
  }

  // Spotlight with cutout
  function createSpotlight(targetRect) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "uc-spotlight");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;";

    const pad = 8;
    const rx = Math.max(0, targetRect.left - pad);
    const ry = Math.max(0, targetRect.top - pad);
    const rw = targetRect.width + pad * 2;
    const rh = targetRect.height + pad * 2;

    svg.innerHTML = `
      <defs>
        <mask id="uc-spotlight-mask">
          <rect width="100%" height="100%" fill="white"/>
          <rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="10" fill="black"/>
        </mask>
      </defs>
      <rect width="100%" height="100%" fill="rgba(0,0,0,0.12)" mask="url(#uc-spotlight-mask)"/>
    `;

    return svg;
  }

  // SVG arrow from point A to B
  function createArrow(x1, y1, x2, y2) {
    const padding = 20;
    const minX = Math.min(x1, x2) - padding;
    const minY = Math.min(y1, y2) - padding;
    const w = Math.abs(x2 - x1) + padding * 2;
    const h = Math.abs(y2 - y1) + padding * 2;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "uc-arrow-svg");
    svg.setAttribute("width", w);
    svg.setAttribute("height", h);
    svg.style.left = minX + "px";
    svg.style.top = minY + "px";

    const lx1 = x1 - minX, ly1 = y1 - minY;
    const lx2 = x2 - minX, ly2 = y2 - minY;
    const cx = (lx1 + lx2) / 2;
    const cy = Math.min(ly1, ly2) - 30;

    const pathD = `M ${lx1} ${ly1} Q ${cx} ${cy} ${lx2} ${ly2}`;
    const pathLen = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2) * 1.3;

    // Arrowhead
    const angle = Math.atan2(ly2 - cy, lx2 - cx);
    const headSize = 10;
    const hx1 = lx2 - headSize * Math.cos(angle - 0.4);
    const hy1 = ly2 - headSize * Math.sin(angle - 0.4);
    const hx2 = lx2 - headSize * Math.cos(angle + 0.4);
    const hy2 = ly2 - headSize * Math.sin(angle + 0.4);

    svg.innerHTML = `
      <path class="uc-arrow-path" d="${pathD}" style="--path-length:${pathLen}"/>
      <polygon class="uc-arrow-head" points="${lx2},${ly2} ${hx1},${hy1} ${hx2},${hy2}"/>
    `;

    return svg;
  }

  // Ripple dot at position
  function createRippleDot(x, y) {
    const dot = document.createElement("div");
    dot.className = "uc-ripple-dot";
    dot.style.left = (x - 25) + "px";
    dot.style.top = (y - 25) + "px";
    dot.style.width = "50px";
    dot.style.height = "50px";
    dot.innerHTML = `
      <div class="uc-ripple-ring"></div>
      <div class="uc-ripple-ring"></div>
      <div class="uc-ripple-ring"></div>
      <div class="uc-ripple-center"></div>
    `;
    return dot;
  }

  function showStep(stepIndex) {
    clearGuidanceOverlays();
    if (stepIndex >= steps.length) {
      showCompletion();
      return;
    }

    const step = steps[stepIndex];
    const target = findTargetElement(step);
    const root = ensureShadowHost();

    if (!target) {
      // Show tooltip without target
      const tooltip = document.createElement("div");
      tooltip.className = "uc-guide-tooltip";
      tooltip.style.cssText = "top:80px;right:24px;";
      tooltip.innerHTML = `
        <div class="uc-step-label"><span class="uc-step-dot">${stepIndex + 1}</span> Step ${stepIndex + 1} of ${steps.length}</div>
        <div>⚠️ Could not locate: <strong>${step.description || step.targetText || 'target element'}</strong></div>
        <div class="uc-coach-tip">Try scrolling or navigating to make the element visible.</div>
        <div class="uc-tooltip-actions">
          <button class="uc-tooltip-btn uc-tooltip-btn-skip" data-action="skip">Skip</button>
          <button class="uc-tooltip-btn uc-tooltip-btn-cancel" data-action="cancel">Cancel</button>
        </div>
      `;
      tooltip.addEventListener("click", (e) => handleGuidanceAction(e));
      root.appendChild(tooltip);
      return;
    }

    const rect = target.getBoundingClientRect();

    // Spotlight
    const spotlight = createSpotlight(rect);
    root.appendChild(spotlight);

    // Highlight ring
    const highlight = document.createElement("div");
    highlight.className = "uc-highlight";
    highlight.style.cssText = `top:${rect.top - 6}px;left:${rect.left - 6}px;width:${rect.width + 12}px;height:${rect.height + 12}px;`;
    root.appendChild(highlight);

    // Ripple dot on target center
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    root.appendChild(createRippleDot(cx, cy));

    // Tooltip positioning
    const spaceBelow = window.innerHeight - rect.bottom;
    const tooltipBelow = spaceBelow > 180;
    const tooltip = document.createElement("div");
    tooltip.className = `uc-guide-tooltip ${tooltipBelow ? "uc-tooltip-below" : "uc-tooltip-above"}`;

    const ty = tooltipBelow ? rect.bottom + 16 : rect.top - 16;
    const tx = Math.max(12, Math.min(rect.left, window.innerWidth - 356));
    tooltip.style.left = tx + "px";

    if (tooltipBelow) {
      tooltip.style.top = ty + "px";
    } else {
      tooltip.style.bottom = (window.innerHeight - ty) + "px";
    }

    const coachTip = step.coachTip ? `<div class="uc-coach-tip">💡 ${step.coachTip}</div>` : "";

    tooltip.innerHTML = `
      <div class="uc-step-label"><span class="uc-step-dot">${stepIndex + 1}</span> Step ${stepIndex + 1} of ${steps.length}</div>
      <div>${step.description || step.instruction || ""}</div>
      ${coachTip}
      <div class="uc-tooltip-actions">
        <button class="uc-tooltip-btn uc-tooltip-btn-skip" data-action="skip">Skip</button>
        <button class="uc-tooltip-btn uc-tooltip-btn-cancel" data-action="cancel">Cancel</button>
      </div>
    `;
    tooltip.addEventListener("click", (e) => handleGuidanceAction(e));
    root.appendChild(tooltip);

    // Arrow from tooltip to highlight
    const arrowStartX = tx + 24;
    const arrowStartY = tooltipBelow ? ty : rect.top - 20;
    const arrowEndX = cx;
    const arrowEndY = tooltipBelow ? rect.bottom + 4 : rect.top - 4;
    if (Math.abs(arrowStartY - arrowEndY) > 30) {
      root.appendChild(createArrow(arrowStartX, arrowStartY, arrowEndX, arrowEndY));
    }

    // Listen for click on target
    target.addEventListener("click", () => {
      currentStepIndex++;
      showStep(currentStepIndex);
    }, { once: true });

    // Scroll target into view if needed
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function handleGuidanceAction(e) {
    const action = e.target?.dataset?.action;
    if (action === "skip") {
      currentStepIndex++;
      showStep(currentStepIndex);
    } else if (action === "cancel") {
      clearGuidanceOverlays();
      logCurrentSession("cancelled");
    }
  }

  function showCompletion() {
    const root = ensureShadowHost();
    const toast = document.createElement("div");
    toast.className = "uc-complete-toast";
    toast.innerHTML = `
      <span class="uc-complete-icon">✅</span>
      <div>
        <strong>All steps completed!</strong><br/>
        <span style="font-size:12px;opacity:0.8;">Great job — task finished successfully.</span>
      </div>
      <button class="uc-tooltip-btn uc-tooltip-btn-skip" style="margin-left:12px;" data-action="dismiss">Dismiss</button>
    `;
    toast.querySelector("button").addEventListener("click", () => {
      toast.remove();
      logCurrentSession("completed");
    });
    root.appendChild(toast);

    // Auto-dismiss after 8s
    setTimeout(() => { if (toast.parentNode) toast.remove(); }, 8000);
  }

  function logCurrentSession(result) {
    chrome.runtime.sendMessage({
      type: "LOG_SESSION",
      payload: {
        url: window.location.href,
        title: document.title,
        goal: window.__glassai_goal || "",
        steps: steps,
        completedSteps: Math.min(currentStepIndex, steps.length),
        totalSteps: steps.length,
        result: result,
      },
    });
  }

  // ===== Auto-detect highlightable elements from AI response =====
  function detectHighlightableElements(aiReply, userQuery) {
    const targets = [];
    const q = userQuery.toLowerCase();
    const replyLower = aiReply.toLowerCase();

    // Extract bold text from the reply (likely element references)
    const boldMatches = aiReply.match(/\*\*"?([^*"]+)"?\*\*/g) || [];
    const mentionedTexts = boldMatches.map(m => m.replace(/\*\*/g, '').replace(/"/g, '').trim());

    // Also scan for common UI element references
    const navLinks = document.querySelectorAll("nav a, nav button, header a, header button");
    const allButtons = document.querySelectorAll("a, button, [role='button'], [role='link'], h1, h2, h3");

    for (const text of mentionedTexts) {
      if (text.length < 2 || text.length > 60) continue;
      const searchText = text.toLowerCase();

      // Search through page elements
      for (const el of allButtons) {
        const elText = (el.textContent || "").trim().toLowerCase();
        if (elText === searchText || (elText.includes(searchText) && elText.length < searchText.length * 3)) {
          // Skip if inside the Glass AI panel itself
          if (el.closest && el.closest("#glassai-shadow-host")) continue;
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0 && rect.top < window.innerHeight && rect.bottom > 0) {
            // Avoid duplicates
            if (!targets.find(t => t.text === text)) {
              targets.push({
                text: text,
                label: text,
                description: getContextDescription(text, q),
              });
            }
            break;
          }
        }
      }
    }

    // If no bold matches, try matching based on query keywords
    if (targets.length === 0) {
      const keywords = ["demo", "feature", "extension", "download", "dashboard", "use case", "chat", "sign"];
      for (const kw of keywords) {
        if (q.includes(kw) || replyLower.includes(kw)) {
          for (const el of navLinks) {
            const elText = (el.textContent || "").trim();
            if (elText.toLowerCase().includes(kw) && elText.length < 30) {
              if (!targets.find(t => t.text === elText)) {
                targets.push({
                  text: elText,
                  label: elText,
                  description: getContextDescription(elText, q),
                });
              }
              break;
            }
          }
        }
      }
    }

    return targets;
  }

  function getContextDescription(elementText, query) {
    const t = elementText.toLowerCase();
    if (t.includes("demo") || t.includes("see it") || t.includes("action")) {
      return "Click here to see Glass AI in action with a live walkthrough demonstration.";
    }
    if (t.includes("feature")) {
      return "Explore all of Glass AI's capabilities — visual coaching, Second Brain, and more.";
    }
    if (t.includes("extension") || t.includes("download") || t.includes("get")) {
      return "Download the Glass AI browser extension to get AI guidance on any website.";
    }
    if (t.includes("dashboard")) {
      return "Access your personal command center with session history and analytics.";
    }
    if (t.includes("use case")) {
      return "Browse real-world examples of Glass AI helping with taxes, healthcare, finance, and more.";
    }
    if (t.includes("chat")) {
      return "Open the Glass AI chat to ask questions and get help.";
    }
    return `Click this to navigate to ${elementText}.`;
  }

  function addShowOnPageButton(panel, targets) {
    const messages = panel.querySelector(".uc-messages");
    const btn = document.createElement("div");
    btn.style.cssText = `
      align-self: flex-start;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 8px;
      background: rgba(${ACCENT_RGB}, 0.12);
      border: 1px solid rgba(${ACCENT_RGB}, 0.25);
      color: rgba(${ACCENT_RGB}, 0.95);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s;
      pointer-events: auto;
      animation: uc-msg-in 0.2s ease-out;
      font-family: inherit;
      margin-top: -4px;
    `;
    btn.innerHTML = `👁 Show on page (${targets.length})`;
    btn.addEventListener("mouseenter", () => { btn.style.background = `rgba(${ACCENT_RGB}, 0.2)`; });
    btn.addEventListener("mouseleave", () => { btn.style.background = `rgba(${ACCENT_RGB}, 0.12)`; });
    btn.addEventListener("click", () => {
      showHighlightTargets(targets);
    });
    messages.appendChild(btn);
    messages.scrollTop = messages.scrollHeight;

    // Auto-show highlights after a brief delay
    setTimeout(() => showHighlightTargets(targets), 500);
  }

  // ===== Reposition on scroll/resize =====
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (steps.length > 0 && currentStepIndex < steps.length) {
        showStep(currentStepIndex);
      }
    }, 200);
  });

  // ===== Message Listener =====
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "EXTRACT_DOM") {
      sendResponse({
        url: window.location.href,
        title: document.title,
        elements: extractPageElements(),
      });
      return true;
    }

    if (message.type === "EXTRACT_CONTEXT" || message.type === "EXTRACT_STRUCTURED_CONTEXT") {
      try {
        sendResponse(extractStructuredContext());
      } catch (e) {
        sendResponse({
          url: location.href,
          domain: location.hostname,
          title: document.title,
          page_type: "unknown",
          forms: [],
          tables: [],
          headings: [],
          links: [],
          meta: {},
          content_summary: "",
          interactive_elements: { buttons: 0, inputs: 0, selects: 0, textareas: 0 },
          timestamp: Date.now(),
          error: String(e?.message || e),
        });
      }
      return true;
    }

    if (message.type === "OPEN_CHAT_PANEL") {
      // If panel already exists, just show it and optionally prefill
      if (chatPanel) {
        chatPanel.style.display = "flex";
        if (isMinimized) restoreFromPill();
        if (message.prefill) {
          const input = shadowRoot.querySelector(".uc-input");
          if (input) input.value = message.prefill;
        }
        // If there's selected text, add it as context to the existing chat
        if (message.selectedText && chatMessages.length > 0) {
          appendMessage(chatPanel, "assistant", `📎 New context: "${message.selectedText.slice(0, 200)}"`);
        }
        sendResponse({ ok: true });
        return true;
      }
      // No panel yet — create with session restore
      createChatPanel({
        selectedText: message.selectedText || "",
        prefill: message.prefill || "",
        autoGuide: message.autoGuide || false,
        restoreSession: true, // Signal to check for active session
      });
      // Check for fillable matches when panel opens
      setTimeout(() => checkForFillableMatches(), 1000);
      sendResponse({ ok: true });
      return true;
    }

    // ===== RESUME_SESSION: Auto-open panel and restore state after full page navigation =====
    if (message.type === "RESUME_SESSION") {
      loadSessionState().then(state => {
        if (!hasRecoverableSession(state)) {
          sendResponse({ ok: false, reason: "no_session" });
          return;
        }
        const restoredGoal = inferGoalFromState(state);
        // Pre-restore goal so onReactiveNavigation can use it immediately
        reactiveGoal = restoredGoal;
        window.__glassai_goal = restoredGoal;
        // Create panel and restore — this is the key cross-page navigation fix
        createChatPanel({ restoreSession: true });
        // After panel is created, trigger reactive continuation for the new page
        setTimeout(() => {
          if (chatPanel && reactiveGoal) {
            onReactiveNavigation(chatPanel, "navigated to a new page");
          } else if (chatPanel && Array.isArray(steps) && currentStepIndex < steps.length) {
            startStepExecution(chatPanel, currentStepIndex);
          }
        }, 1500);
        sendResponse({ ok: true });
      });
      return true;
    }

    if (message.type === "START_GUIDANCE") {
      steps = message.steps || [];
      currentStepIndex = 0;
      window.__glassai_goal = message.goal || "";
      showStep(0);
      sendResponse({ ok: true });
      return true;
    }

    if (message.type === "STOP_GUIDANCE") {
      clearGuidanceOverlays();
      sendResponse({ ok: true });
      return true;
    }

    // ===== Show Highlights (triggered from web app chat or extension popup) =====
    if (message.type === "SHOW_HIGHLIGHTS") {
      showHighlightTargets(message.targets || []);
      sendResponse({ ok: true });
      return true;
    }

    if (message.type === "CLEAR_HIGHLIGHTS") {
      clearHighlightOverlays();
      sendResponse({ ok: true });
      return true;
    }
  });

  // ===== Highlight System (multi-element spotlight with rich tooltips) =====
  let highlightOverlayEls = [];

  function clearHighlightOverlays() {
    highlightOverlayEls.forEach(el => el.remove());
    highlightOverlayEls = [];
    highlightClickListeners.forEach(({ el, handler }) => el.removeEventListener("click", handler));
    highlightClickListeners = [];
  }

  function findElementByTextOrSelector(query) {
    // Try selector first
    if (query.selector) {
      try { const el = document.querySelector(query.selector); if (el) return el; } catch (e) {}
    }
    // Use smart text-based finder
    if (query.text) return findBestElementByText(query.text);
    return null;
  }

  // Track active highlight click listeners for cleanup
  let highlightClickListeners = [];

  function showHighlightTargets(targets, options = {}) {
    clearHighlightOverlays();
    clearGuidanceOverlays();
    const root = ensureShadowHost();

    const found = [];
    for (const t of targets) {
      const el = findElementByTextOrSelector(t);
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0 && rect.top < window.innerHeight && rect.bottom > 0) {
          found.push({ ...t, element: el, rect });
        }
      }
    }

    if (found.length === 0) return;

    // Build spotlight SVG with cutouts
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 8;
    let maskPath = `M0,0 H${vw} V${vh} H0 Z `;
    for (const { rect } of found) {
      const x = rect.left - pad, y = rect.top - pad;
      const w = rect.width + pad * 2, h = rect.height + pad * 2;
      const r = 8;
      maskPath += `M${x+r},${y} H${x+w-r} Q${x+w},${y} ${x+w},${y+r} V${y+h-r} Q${x+w},${y+h} ${x+w-r},${y+h} H${x+r} Q${x},${y+h} ${x},${y+h-r} V${y+r} Q${x},${y} ${x+r},${y} Z `;
    }

    const spotlightSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    spotlightSvg.setAttribute("class", "uc-spotlight");
    spotlightSvg.setAttribute("width", "100%");
    spotlightSvg.setAttribute("height", "100%");
    spotlightSvg.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483644;";
    spotlightSvg.innerHTML = `<path d="${maskPath}" fill="rgba(0,0,0,0.12)" fill-rule="evenodd"/>`;

    // Only auto-dismiss if explicitly requested (legacy behavior), otherwise persist
    if (options.autoDismiss) {
      setTimeout(() => clearHighlightOverlays(), options.autoDismiss);
    }

    root.appendChild(spotlightSvg);
    highlightOverlayEls.push(spotlightSvg);

    // Render highlight rings + tooltips for each target
    found.forEach(({ label, description, rect, element }, i) => {
      // Highlight ring
      const ring = document.createElement("div");
      ring.className = "uc-highlight";
      ring.style.cssText = `top:${rect.top - 8}px;left:${rect.left - 8}px;width:${rect.width + 16}px;height:${rect.height + 16}px;pointer-events:none;`;
      root.appendChild(ring);
      highlightOverlayEls.push(ring);

      // Clickable overlay zone on top of the actual element — lets user click through to it
      const clickZone = document.createElement("div");
      clickZone.style.cssText = `position:fixed;top:${rect.top}px;left:${rect.left}px;width:${rect.width}px;height:${rect.height}px;z-index:2147483645;pointer-events:auto;cursor:pointer;background:transparent;`;
      root.appendChild(clickZone);
      highlightOverlayEls.push(clickZone);

      // When user clicks the highlighted element, clear highlights, click the real element, and notify advancement
      const clickHandler = (e) => {
        e.preventDefault();
        e.stopPropagation();
        clearHighlightOverlays();

        // Click the actual underlying element
        if (element) {
          element.click();
          element.focus && element.focus();
        }

        // If this is a guided step, auto-advance to next step
        if (options.onClickAdvance && options.panel && typeof options.stepIdx === "number") {
          advanceStep(options.panel, options.stepIdx);
        }

        // Notify the web app that this step was completed
        try {
          chrome.runtime.sendMessage({
            type: "HIGHLIGHT_STEP_CLICKED",
            stepIndex: options.onClickAdvance ? options.stepIdx : i,
            label: label,
            url: window.location.href,
          }).catch(() => {});
        } catch (err) {}

        // Save session state
        saveSessionState();
      };

      clickZone.addEventListener("click", clickHandler);
      highlightClickListeners.push({ el: clickZone, handler: clickHandler });

      // Numbered badge
      const badge = document.createElement("div");
      badge.style.cssText = `position:fixed;top:${rect.top - 16}px;left:${rect.left - 16}px;width:28px;height:28px;border-radius:50%;background:${ACCENT};color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;z-index:2147483646;pointer-events:none;box-shadow:0 2px 8px rgba(${ACCENT_RGB},0.4);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;`;
      badge.textContent = i + 1;
      root.appendChild(badge);
      highlightOverlayEls.push(badge);

      // Rich tooltip with "Click here" prompt
      const spaceBelow = window.innerHeight - rect.bottom;
      const useBelow = spaceBelow > 140;
      const tooltip = document.createElement("div");
      tooltip.className = `uc-guide-tooltip ${useBelow ? 'uc-tooltip-below' : 'uc-tooltip-above'}`;

      const ty = useBelow ? rect.bottom + 16 : rect.top - 16;
      const tx = Math.max(12, Math.min(rect.left + rect.width / 2, window.innerWidth - 200));

      if (useBelow) {
        tooltip.style.top = ty + "px";
      } else {
        tooltip.style.bottom = (window.innerHeight - ty) + "px";
      }
      tooltip.style.left = tx + "px";
      tooltip.style.transform = "translateX(-50%)";
      tooltip.style.pointerEvents = "none";
      tooltip.style.zIndex = "2147483647";
      tooltip.style.maxWidth = "320px";
      tooltip.style.animation = "uc-tooltip-in 0.3s ease-out";

      tooltip.innerHTML = `
        <div class="uc-step-label"><span class="uc-step-dot">👆</span> ${label}</div>
        ${description ? `<div style="font-size:12px;line-height:1.5;color:#d1d5db;margin-top:4px;">${description}</div>` : ''}
        <div style="font-size:11px;color:rgba(${ACCENT_RGB},0.9);margin-top:6px;font-weight:600;">Click to continue →</div>
      `;
      root.appendChild(tooltip);
      highlightOverlayEls.push(tooltip);
    });

    // Dismiss on Escape
    const escHandler = (e) => {
      if (e.key === "Escape") {
        clearHighlightOverlays();
        document.removeEventListener("keydown", escHandler);
      }
    };
    document.addEventListener("keydown", escHandler);

    // Reposition on scroll (re-render rather than dismiss)
    let scrollDebounce = null;
    const scrollHandler = () => {
      clearTimeout(scrollDebounce);
      scrollDebounce = setTimeout(() => {
        // Re-render highlights at new positions
        showHighlightTargets(targets, options);
      }, 200);
    };
    window.addEventListener("scroll", scrollHandler, { capture: true, once: true });
  }

  // ===== PASSIVE SCRIBE MODE =====
  // When enabled, quietly observes page activity and sends structured
  // observations to background.js for batched ingestion into shared_memory.

  let scribeActive = false;
  let scribeMutationObserver = null;
  let scribeNavigationInterval = null;
  let scribeLastUrl = window.location.href;
  let scribePageSummary = null;
  let scribeMutationCount = 0;
  const SCRIBE_SUMMARY_INTERVAL = 30000; // summarize every 30s if changes detected

  function detectProjectName() {
    const url = window.location.href;
    const hostname = window.location.hostname;
    // Detect Glass AI pages
    if (url.includes(APP_HOST) || url.includes("innov8.healthcare")) {
      const titleMatch = document.title.match(/^(.+?)(?:\s*[-|])/);
      return titleMatch ? titleMatch[1].trim() : "Glass AI";
    }
    // Detect Lovable build sessions — extract project name from subdomain or title
    if (hostname.endsWith(".lovable.app") || hostname.endsWith(".lovableproject.com")) {
      const titleMatch = document.title.match(/^(.+?)(?:\s*[-|—])/);
      if (titleMatch) return titleMatch[1].trim();
      // Extract from subdomain: "projectname.lovable.app"
      const sub = hostname.split(".")[0];
      return sub || "Lovable Project";
    }
    // Generic: use domain
    return hostname;
  }

  function capturePageSnapshot() {
    return {
      url: window.location.href,
      title: document.title,
      timestamp: new Date().toISOString(),
      project_name: detectProjectName(),
    };
  }

  function sendScribeObservation(eventType, description, extra = {}) {
    if (!scribeActive) return;
    const snap = capturePageSnapshot();
    chrome.runtime.sendMessage({
      type: "SCRIBE_OBSERVATION",
      observation: {
        project_name: snap.project_name,
        source_app: "glassai-extension",
        event_type: eventType,
        payload: {
          url: snap.url,
          title: snap.title,
          description,
          ...extra,
        },
        timestamp: snap.timestamp,
      },
    });
  }

  // ===== Task Profile Matching =====
  let cachedProfiles = [];
  let profilesCacheTime = 0;
  const PROFILE_CACHE_TTL = 300000; // 5 min

  function fetchTaskProfiles() {
    chrome.runtime.sendMessage({ type: "GET_TASK_PROFILES" }, (response) => {
      if (response?.profiles) {
        cachedProfiles = response.profiles;
        profilesCacheTime = Date.now();
        console.log(`[Glass AI Scribe] Loaded ${cachedProfiles.length} task profiles`);
      }
    });
  }

  function matchDomainPattern(pattern, hostname) {
    if (pattern.startsWith("*.")) {
      const suffix = pattern.slice(2);
      return hostname === suffix || hostname.endsWith("." + suffix);
    }
    return hostname === pattern;
  }

  function getMatchingProfiles() {
    if (Date.now() - profilesCacheTime > PROFILE_CACHE_TTL) fetchTaskProfiles();
    const hostname = window.location.hostname;
    return cachedProfiles
      .filter(p => p.is_active)
      .filter(p => {
        if (p.trigger_type === "always") return true;
        if (p.domain_patterns && p.domain_patterns.length > 0) {
          return p.domain_patterns.some(pat => matchDomainPattern(pat, hostname));
        }
        return p.trigger_type === "content"; // content profiles always activate, filter by captures
      })
      .sort((a, b) => (a.priority || 5) - (b.priority || 5));
  }

  function startScribeMode() {
    if (scribeActive) return;
    scribeActive = true;
    scribeLastUrl = window.location.href;
    scribeMutationCount = 0;

    // Load task profiles
    fetchTaskProfiles();

    // Record initial page visit with matched profiles
    const matched = getMatchingProfiles();
    sendScribeObservation("navigation", `Opened: ${document.title}`, {
      confidence: 1,
      matched_profiles: matched.map(p => ({ name: p.name, id: p.id, goal: p.profile_config?.goal })),
    });

    // Notify background about profile match for trigger counting
    if (matched.length > 0) {
      chrome.runtime.sendMessage({
        type: "PROFILE_TRIGGERED",
        profile_ids: matched.map(p => p.id),
        url: window.location.href,
      });
    }

    // Watch for DOM mutations
    scribeMutationObserver = new MutationObserver((mutations) => {
      scribeMutationCount += mutations.length;
    });
    scribeMutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: false,
      characterData: false,
    });

    // Periodic summary + navigation detection
    scribeNavigationInterval = setInterval(() => {
      const currentUrl = window.location.href;

      // Detect SPA navigation
      if (currentUrl !== scribeLastUrl) {
        const matched = getMatchingProfiles();
        sendScribeObservation("navigation", `Navigated to: ${document.title}`, {
          from_url: scribeLastUrl,
          confidence: 1,
          matched_profiles: matched.map(p => ({ name: p.name, id: p.id })),
        });
        scribeLastUrl = currentUrl;
        scribeMutationCount = 0;

        if (matched.length > 0) {
          chrome.runtime.sendMessage({
            type: "PROFILE_TRIGGERED",
            profile_ids: matched.map(p => p.id),
            url: currentUrl,
          });
        }
      }

      // If significant DOM activity, log with active profile context
      if (scribeMutationCount > 20) {
        const matched = getMatchingProfiles();
        const activeGoals = matched.map(p => p.profile_config?.goal).filter(Boolean);
        sendScribeObservation("intent", `Active editing on ${document.title}`, {
          mutation_count: scribeMutationCount,
          confidence: 0.7,
          active_profiles: matched.map(p => p.name),
          active_goals: activeGoals,
          captures: matched.flatMap(p => p.profile_config?.captures || []),
        });
        scribeMutationCount = 0;
      }
    }, SCRIBE_SUMMARY_INTERVAL);

    console.log("[Glass AI Scribe] Passive observation started");
  }

  function stopScribeMode() {
    if (!scribeActive) return;
    scribeActive = false;
    if (scribeMutationObserver) { scribeMutationObserver.disconnect(); scribeMutationObserver = null; }
    if (scribeNavigationInterval) { clearInterval(scribeNavigationInterval); scribeNavigationInterval = null; }
    console.log("[Glass AI Scribe] Passive observation stopped");
  }

  // Listen for scribe toggle and toast notifications from background
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === "SCRIBE_MODE") {
      if (msg.enabled) startScribeMode();
      else stopScribeMode();
      sendResponse({ ok: true });
    }

    if (msg.type === "SHOW_TOAST") {
      showGlassToast(msg.message, msg.variant || "success");
      sendResponse({ ok: true });
    }
  });

  // ===== Glass Toast Notification =====
  function showGlassToast(message, variant = "success") {
    const root = ensureShadowHost();
    const toast = document.createElement("div");
    const bgColor = variant === "success" ? "rgba(16, 185, 129, 0.95)"
                  : variant === "error"   ? "rgba(239, 68, 68, 0.95)"
                  : "rgba(245, 158, 11, 0.95)";
    toast.style.cssText = `
      position: fixed; bottom: 24px; right: 24px; z-index: 2147483647;
      padding: 12px 20px; border-radius: 12px;
      background: ${bgColor}; color: #fff;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
      font-size: 14px; font-weight: 600;
      box-shadow: 0 8px 32px rgba(0,0,0,0.3);
      pointer-events: auto; cursor: pointer;
      animation: uc-slide-in 0.3s ease-out;
      backdrop-filter: blur(12px);
    `;
    toast.textContent = message;
    toast.title = "Click to dismiss";
    root.appendChild(toast);
    const duration = variant === "success" ? 2500 : 8000;
    const dismissToast = () => {
      toast.style.transition = "opacity 0.3s ease, transform 0.3s ease";
      toast.style.opacity = "0";
      toast.style.transform = "translateY(10px)";
      setTimeout(() => toast.remove(), 300);
    };
    toast.addEventListener("click", dismissToast, { once: true });
    setTimeout(dismissToast, duration);
  }

  // Auto-start if scribe was previously enabled
  chrome.storage.local.get("scribe_enabled", (result) => {
    if (result.scribe_enabled) startScribeMode();
  });

  // ===== Glass Active Indicator (green border + corner dot) =====

  let glassIndicatorPaused = false;
  let glassIndicatorBorder = null;
  let glassIndicatorDot = null;
  let glassIndicatorMenu = null;
  let glassProcessingInterval = null;
  let glassBlockedDomains = [];
  let glassIndicatorInitialized = false;

  function isDomainBlocked(blockedList, domain) {
    // Support both legacy string[] and new {domain, blocked_at}[] formats
    return blockedList.some((entry) =>
      typeof entry === "string" ? entry === domain : entry.domain === domain
    );
  }

  function initGlassIndicator() {
    // Check if this domain is blocked before rendering anything
    const currentDomain = window.location.hostname;
    chrome.storage.local.get("glassai_blocked_domains", (result) => {
      glassBlockedDomains = result.glassai_blocked_domains || [];
      if (isDomainBlocked(glassBlockedDomains, currentDomain)) {
        return; // Don't render indicator on blocked domains
      }
      if (!glassIndicatorInitialized) {
        glassIndicatorInitialized = true;
        renderGlassIndicator();
      }
    });
  }

  // Re-initialize indicator when a sleeping tab wakes up
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      // Tab woke up — re-check if indicator elements are still in the DOM
      if (!glassIndicatorInitialized) {
        initGlassIndicator();
      } else if (
        (shadowHost && !shadowHost.isConnected) ||
        (glassIndicatorBorder && !glassIndicatorBorder.isConnected)
      ) {
        // Shadow host or elements were removed, re-render everything
        glassIndicatorInitialized = false;
        shadowHost = null;
        shadowRoot = null;
        glassIndicatorBorder = null;
        glassIndicatorDot = null;
        glassIndicatorMenu = null;
        if (glassProcessingInterval) clearInterval(glassProcessingInterval);
        initGlassIndicator();
      }
    }
  });

  function renderGlassIndicator() {
    const root = ensureShadowHost();

    // Add indicator styles
    const indicatorStyle = document.createElement("style");
    indicatorStyle.textContent = `
      .glass-border {
        position: fixed; inset: 0; pointer-events: none; z-index: 2147483640;
        box-shadow: inset 0 0 0 1.5px rgba(16, 185, 129, 0.35);
        transition: box-shadow 0.8s ease, opacity 0.6s ease;
      }
      .glass-border.processing {
        box-shadow: inset 0 0 0 2px rgba(16, 185, 129, 0.7), inset 0 0 12px rgba(16, 185, 129, 0.15);
      }
      .glass-border.hidden { opacity: 0; }

      .glass-dot {
        position: fixed; bottom: 16px; right: 16px; z-index: 2147483641;
        width: 14px; height: 14px; border-radius: 50%;
        background: #10B981; cursor: pointer; pointer-events: auto;
        box-shadow: 0 0 6px rgba(16, 185, 129, 0.4);
        transition: transform 0.2s, background 0.3s, box-shadow 0.3s;
      }
      .glass-dot:hover { transform: scale(1.5); }
      .glass-dot.paused { background: #6b7280; box-shadow: none; }
      .glass-dot.processing {
        box-shadow: 0 0 8px rgba(16, 185, 129, 0.8), 0 0 20px rgba(16, 185, 129, 0.3);
      }

      .glass-dot-ping {
        position: fixed; bottom: 16px; right: 16px; z-index: 2147483640;
        width: 14px; height: 14px; border-radius: 50%;
        background: rgba(16, 185, 129, 0.4); pointer-events: none;
        animation: glass-ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
      }
      @keyframes glass-ping {
        75%, 100% { transform: scale(2.5); opacity: 0; }
      }

      .glass-snooze-menu {
        position: fixed; bottom: 36px; right: 10px; z-index: 2147483642;
        width: 150px; border-radius: 10px; overflow: hidden;
        background: rgba(15, 18, 25, 0.95); backdrop-filter: blur(16px);
        border: 1px solid rgba(255,255,255,0.1);
        box-shadow: 0 12px 40px rgba(0,0,0,0.5);
        pointer-events: auto; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
        animation: uc-slide-in 0.15s ease-out;
      }
      .glass-snooze-menu .menu-title {
        padding: 8px 12px 4px; font-size: 10px; font-weight: 700;
        text-transform: uppercase; letter-spacing: 0.05em; color: #6b7280;
      }
      .glass-snooze-menu button {
        display: block; width: 100%; padding: 8px 12px; border: none;
        background: transparent; color: #e5e7eb; font-size: 12px; font-weight: 500;
        text-align: left; cursor: pointer; font-family: inherit;
        transition: background 0.15s;
      }
      .glass-snooze-menu button:hover { background: rgba(255,255,255,0.08); }
    `;
    root.appendChild(indicatorStyle);

    // Border
    glassIndicatorBorder = document.createElement("div");
    glassIndicatorBorder.className = "glass-border";
    root.appendChild(glassIndicatorBorder);

    // Dot
    glassIndicatorDot = document.createElement("div");
    glassIndicatorDot.className = "glass-dot";
    glassIndicatorDot.title = "Glass AI active — click to pause";
    glassIndicatorDot.addEventListener("click", onDotClick);
    root.appendChild(glassIndicatorDot);

    // Simulate processing pulses
    glassProcessingInterval = setInterval(() => {
      if (glassIndicatorPaused) return;
      glassIndicatorBorder?.classList.add("processing");
      glassIndicatorDot?.classList.add("processing");
      // Add ping element
      const ping = document.createElement("div");
      ping.className = "glass-dot-ping";
      root.appendChild(ping);
      setTimeout(() => {
        glassIndicatorBorder?.classList.remove("processing");
        glassIndicatorDot?.classList.remove("processing");
        ping.remove();
      }, 2000);
    }, 8000);

    // Check stored pause state
    chrome.storage.local.get("glassai_paused_until", (result) => {
      const val = result.glassai_paused_until;
      if (!val) return;
      if (val === "indefinite") {
        setIndicatorPaused(true);
      } else {
        const until = parseInt(val, 10);
        if (until > Date.now()) {
          setIndicatorPaused(true);
          setTimeout(() => setIndicatorPaused(false), until - Date.now());
        } else {
          chrome.storage.local.remove("glassai_paused_until");
        }
      }
    });
  }

  function onDotClick() {
    if (glassIndicatorPaused) {
      setIndicatorPaused(false);
      chrome.storage.local.remove("glassai_paused_until");
      return;
    }
    // Toggle snooze menu
    if (glassIndicatorMenu) {
      glassIndicatorMenu.remove();
      glassIndicatorMenu = null;
      return;
    }
    showSnoozeMenu();
  }

  function showSnoozeMenu() {
    const root = ensureShadowHost();
    glassIndicatorMenu = document.createElement("div");
    glassIndicatorMenu.className = "glass-snooze-menu";
    glassIndicatorMenu.innerHTML = '<div class="menu-title">Pause Glass</div>';

    const options = [
      { label: "15 minutes", minutes: 15 },
      { label: "1 hour", minutes: 60 },
      { label: "Until I resume", minutes: null },
    ];

    options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.textContent = opt.label;
      btn.addEventListener("click", () => {
        setIndicatorPaused(true);
        if (opt.minutes !== null) {
          const until = Date.now() + opt.minutes * 60 * 1000;
          chrome.storage.local.set({ glassai_paused_until: String(until) });
          setTimeout(() => setIndicatorPaused(false), opt.minutes * 60 * 1000);
        } else {
          chrome.storage.local.set({ glassai_paused_until: "indefinite" });
        }
        glassIndicatorMenu.remove();
        glassIndicatorMenu = null;
      });
      glassIndicatorMenu.appendChild(btn);
    });

    // Divider
    const divider = document.createElement("div");
    divider.style.cssText = "height:1px;margin:4px 8px;background:rgba(255,255,255,0.08);";
    glassIndicatorMenu.appendChild(divider);

    // "Never for this website" option
    const currentDomain = window.location.hostname;
    const blockBtn = document.createElement("button");
    blockBtn.textContent = "Never on " + currentDomain;
    blockBtn.style.color = "#f87171";
    blockBtn.addEventListener("click", () => {
      // Add domain to blocklist with timestamp for audit trail
      chrome.storage.local.get("glassai_blocked_domains", (result) => {
        const blocked = result.glassai_blocked_domains || [];
        if (!isDomainBlocked(blocked, currentDomain)) {
          blocked.push({ domain: currentDomain, blocked_at: new Date().toISOString() });
          chrome.storage.local.set({ glassai_blocked_domains: blocked });
        }
      });
      // Remove indicator elements immediately
      glassIndicatorBorder?.remove();
      glassIndicatorDot?.remove();
      glassIndicatorMenu.remove();
      glassIndicatorMenu = null;
      if (glassProcessingInterval) clearInterval(glassProcessingInterval);
    });
    glassIndicatorMenu.appendChild(blockBtn);

    root.appendChild(glassIndicatorMenu);

    // Close on outside click
    setTimeout(() => {
      const closer = (e) => {
        if (glassIndicatorMenu && !glassIndicatorMenu.contains(e.target) && e.target !== glassIndicatorDot) {
          glassIndicatorMenu.remove();
          glassIndicatorMenu = null;
          document.removeEventListener("click", closer, true);
        }
      };
      document.addEventListener("click", closer, true);
    }, 50);
  }

  function setIndicatorPaused(paused) {
    glassIndicatorPaused = paused;
    if (paused) {
      glassIndicatorBorder?.classList.add("hidden");
      glassIndicatorDot?.classList.add("paused");
      glassIndicatorDot?.classList.remove("processing");
      glassIndicatorBorder?.classList.remove("processing");
      if (glassIndicatorDot) glassIndicatorDot.title = "Glass AI paused — click to resume";
    } else {
      glassIndicatorBorder?.classList.remove("hidden");
      glassIndicatorDot?.classList.remove("paused");
      if (glassIndicatorDot) glassIndicatorDot.title = "Glass AI active — click to pause";
      chrome.storage.local.remove("glassai_paused_until");
    }
  }

  // Listen for pause toggle from background/popup
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === "GLASS_INDICATOR_PAUSE") {
      setIndicatorPaused(msg.paused);
      sendResponse({ ok: true });
    }
  });

  // Initialize the indicator on every page
  initGlassIndicator();

  // ===== Universal Form Intelligence =====
  // Detects form fields, sends descriptors to AI for classification,
  // and shows an overlay with suggested values from the knowledge graph + behavioral memory

  let formIntelActive = false;
  let formIntelOverlays = [];
  let formIntelDebounce = null;

  function extractFormFields() {
    const fields = [];
    const inputs = document.querySelectorAll(
      'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="image"]), textarea, select'
    );

    inputs.forEach((el, idx) => {
      // Skip fields that already have values (unless they're default/placeholder)
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return; // hidden

      // Find associated label
      let label = "";
      if (el.id) {
        const labelEl = document.querySelector(`label[for="${el.id}"]`);
        if (labelEl) label = labelEl.textContent.trim();
      }
      if (!label) {
        const parent = el.closest("label");
        if (parent) label = parent.textContent.replace(el.value || "", "").trim();
      }
      if (!label) {
        // Check preceding sibling or parent text
        const prev = el.previousElementSibling;
        if (prev && (prev.tagName === "LABEL" || prev.tagName === "SPAN" || prev.tagName === "DIV")) {
          label = prev.textContent.trim();
        }
      }

      fields.push({
        index: idx,
        id: el.id || "",
        name: el.name || "",
        type: el.type || el.tagName.toLowerCase(),
        label: label.slice(0, 100),
        placeholder: el.placeholder || "",
        autocomplete: el.autocomplete || "",
        ariaLabel: el.getAttribute("aria-label") || "",
        hasValue: !!(el.value && el.value.trim()),
        rect: { top: rect.top, left: rect.left, width: rect.width, height: rect.height },
      });
    });

    return fields;
  }

  function showFormIntelButton() {
    const fields = extractFormFields();
    const emptyFields = fields.filter(f => !f.hasValue);
    if (emptyFields.length < 2) return; // Only show for forms with 2+ empty fields

    const root = ensureShadowHost();

    // Remove existing button
    const existing = root.querySelector(".glass-form-intel-btn");
    if (existing) existing.remove();

    const btn = document.createElement("div");
    btn.className = "glass-form-intel-btn";
    btn.style.cssText = `
      position: fixed; bottom: 56px; right: 12px; z-index: 2147483641;
      display: flex; align-items: center; gap: 6px;
      padding: 8px 14px; border-radius: 10px;
      background: linear-gradient(135deg, rgba(99, 102, 241, 0.9), rgba(59, 130, 246, 0.9));
      backdrop-filter: blur(12px);
      border: 1px solid rgba(255,255,255,0.15);
      box-shadow: 0 4px 20px rgba(99, 102, 241, 0.3);
      color: #fff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
      font-size: 12px; font-weight: 600; cursor: pointer; pointer-events: auto;
      transition: transform 0.2s, box-shadow 0.2s;
      animation: uc-slide-in 0.3s ease-out;
    `;
    btn.innerHTML = `🧠 Smart Fill (${emptyFields.length} fields)`;
    btn.addEventListener("mouseenter", () => { btn.style.transform = "scale(1.05)"; });
    btn.addEventListener("mouseleave", () => { btn.style.transform = "scale(1)"; });
    btn.addEventListener("click", () => triggerFormPopulation(fields));
    root.appendChild(btn);
  }

  async function triggerFormPopulation(fields) {
    const root = ensureShadowHost();
    const btn = root.querySelector(".glass-form-intel-btn");
    if (btn) btn.innerHTML = "🧠 Analyzing...";

    // Clear previous overlays
    clearFormOverlays();

    try {
      const result = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          type: "POPULATE_FORM",
          payload: {
            fields: fields.filter(f => !f.hasValue),
            page_url: window.location.href,
            page_title: document.title,
            domain: window.location.hostname,
          },
        }, (resp) => {
          if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
          else if (resp?.error) {
            const err = new Error(resp.error);
            err.authRequired = !!resp.authRequired;
            reject(err);
          }
          else resolve(resp);
        });
      });

      if (btn) btn.innerHTML = `🧠 Smart Fill (${result.matched_count}/${result.field_count} matched)`;

      // Show suggestion overlays on matched fields
      renderFormSuggestions(result.suggestions, fields);

    } catch (e) {
      const authRequired = !!e?.authRequired || /not authenticated|log in|sign in/i.test(String(e?.message || ""));
      if (authRequired) {
        console.log("[Glass AI Form Intel] Auth required — showing sign-in prompt");
        if (btn) {
          btn.innerHTML = "🔑 Sign in to use Smart Fill";
          btn.style.background = "linear-gradient(135deg, rgba(245, 158, 11, 0.9), rgba(234, 88, 12, 0.9))";
          const newBtn = btn.cloneNode(true);
          btn.replaceWith(newBtn);
          newBtn.addEventListener("click", () => {
            chrome.runtime.sendMessage({ type: "OPEN_POPUP" });
            showGlassToast("Open the Glass AI popup (extension icon) to sign in", "warning");
          });
        }
        return;
      }
      console.warn("[Glass AI Form Intel] Error:", e);
      if (btn) btn.innerHTML = "🧠 Smart Fill — Retry";
      showGlassToast("Smart Fill couldn't connect — try again", "warning");
    }
  }

  function renderFormSuggestions(suggestions, allFields) {
    const root = ensureShadowHost();
    const inputs = document.querySelectorAll(
      'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="image"]), textarea, select'
    );

    suggestions.forEach((suggestion) => {
      if (!suggestion.candidates || suggestion.candidates.length === 0) return;

      // Find the matching input element
      const fieldDesc = allFields.find(f => (f.id || f.name || f.label) === suggestion.field_id);
      if (!fieldDesc) return;

      // Find actual DOM element
      let targetEl = null;
      if (fieldDesc.id) targetEl = document.getElementById(fieldDesc.id);
      if (!targetEl && fieldDesc.name) targetEl = document.querySelector(`[name="${fieldDesc.name}"]`);
      if (!targetEl) return;

      const rect = targetEl.getBoundingClientRect();
      if (rect.width === 0) return;

      // Create suggestion chip
      const chip = document.createElement("div");
      chip.className = "glass-form-suggestion";
      chip.style.cssText = `
        position: fixed;
        top: ${rect.top + rect.height + 4}px;
        left: ${rect.left}px;
        z-index: 2147483646;
        display: flex; flex-wrap: wrap; gap: 4px;
        max-width: ${Math.max(rect.width, 200)}px;
        pointer-events: auto;
        animation: uc-msg-in 0.2s ease-out;
      `;

      suggestion.candidates.slice(0, 3).forEach((candidate) => {
        const tag = document.createElement("button");
        const sourceIcon = candidate.source === "entity" ? "🔗" : candidate.source === "entity_attribute" ? "🏷️" : "💾";
        const confPct = Math.round((candidate.confidence || 0.5) * 100);
        tag.style.cssText = `
          padding: 4px 10px; border-radius: 8px; border: 1px solid rgba(99, 102, 241, 0.3);
          background: rgba(15, 18, 25, 0.92); backdrop-filter: blur(12px);
          color: #e5e7eb; font-size: 11px; font-weight: 500; cursor: pointer;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
          transition: all 0.15s; white-space: nowrap; max-width: 100%;
          overflow: hidden; text-overflow: ellipsis; display: inline-flex; align-items: center; gap: 4px;
          box-shadow: 0 4px 16px rgba(0,0,0,0.3);
        `;
        tag.innerHTML = `${sourceIcon} <span style="color:#a5b4fc">${escapeHtml(candidate.value)}</span> <span style="color:#6b7280;font-size:9px">${confPct}%</span>`;
        tag.title = `${candidate.label || candidate.type} · ${candidate.domain || candidate.source || "memory"}\nClick to fill`;

        tag.addEventListener("mouseenter", () => {
          tag.style.borderColor = "rgba(99, 102, 241, 0.7)";
          tag.style.background = "rgba(99, 102, 241, 0.15)";
        });
        tag.addEventListener("mouseleave", () => {
          tag.style.borderColor = "rgba(99, 102, 241, 0.3)";
          tag.style.background = "rgba(15, 18, 25, 0.92)";
        });

        tag.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          // Set the value using native input setter to trigger React/Vue change detection
          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype, "value"
          )?.set || Object.getOwnPropertyDescriptor(
            window.HTMLTextAreaElement.prototype, "value"
          )?.set;
          if (nativeInputValueSetter) {
            nativeInputValueSetter.call(targetEl, candidate.value);
          } else {
            targetEl.value = candidate.value;
          }
          targetEl.dispatchEvent(new Event("input", { bubbles: true }));
          targetEl.dispatchEvent(new Event("change", { bubbles: true }));

          // Flash green to confirm
          const origBorder = targetEl.style.border;
          targetEl.style.border = "2px solid #10B981";
          setTimeout(() => { targetEl.style.border = origBorder; }, 1000);

          // Remove this suggestion chip
          chip.remove();
          formIntelOverlays = formIntelOverlays.filter(o => o !== chip);
        });

        chip.appendChild(tag);
      });

      root.appendChild(chip);
      formIntelOverlays.push(chip);
    });
  }

  function clearFormOverlays() {
    formIntelOverlays.forEach(o => o.remove());
    formIntelOverlays = [];
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // Auto-detect forms on page load and SPA navigation
  function checkForForms() {
    if (glassIndicatorPaused) return;
    const fields = extractFormFields();
    const emptyFields = fields.filter(f => !f.hasValue);
    if (emptyFields.length >= 2) {
      showFormIntelButton();
    }
  }

  // Debounced form detection
  function scheduleFormCheck() {
    if (formIntelDebounce) clearTimeout(formIntelDebounce);
    formIntelDebounce = setTimeout(checkForForms, 1500);
  }

  // Watch for dynamic forms
  const formObserver = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.addedNodes.length > 0) {
        for (const node of m.addedNodes) {
          if (node.nodeType === 1 && (node.tagName === "FORM" || node.tagName === "INPUT" || node.querySelector?.("input, textarea, select"))) {
            scheduleFormCheck();
            return;
          }
        }
      }
    }
  });

  // Start form intelligence after short delay
  setTimeout(() => {
    checkForForms();
    formObserver.observe(document.body, { childList: true, subtree: true });
  }, 2000);

  // Clear overlays on scroll/resize
  window.addEventListener("scroll", clearFormOverlays, { passive: true });
  window.addEventListener("resize", clearFormOverlays, { passive: true });

  // Listen for form population trigger from background
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === "TRIGGER_FORM_INTEL") {
      const fields = extractFormFields();
      triggerFormPopulation(fields);
      sendResponse({ ok: true });
    }
  });

  // ===== AGENT ACTION HANDLERS =====
  // Active DOM manipulation for the autonomous agent engine

  function findElementBySelector(selector) {
    try { return document.querySelector(selector); } catch { return null; }
  }

  function findElementByText(text, tag) {
    const elements = document.querySelectorAll(tag || "*");
    for (const el of elements) {
      if (el.textContent?.trim().toLowerCase().includes(text.toLowerCase())) {
        return el;
      }
    }
    return null;
  }

  function findElement(params) {
    if (params.selector) {
      const el = findElementBySelector(params.selector);
      if (el) return el;
    }
    if (params.text) {
      return findElementByText(params.text, params.tag);
    }
    return null;
  }

  async function agentClick(params) {
    const el = findElement(params);
    if (!el) return { success: false, error: "Element not found" };
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    await new Promise(r => setTimeout(r, 300));
    el.click();
    return { success: true, clicked: el.tagName, text: el.textContent?.trim().slice(0, 100) };
  }

  async function agentType(params) {
    const el = findElement(params);
    if (!el) return { success: false, error: "Input element not found" };
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    await new Promise(r => setTimeout(r, 200));
    el.focus();
    // Clear existing value
    if ("value" in el) {
      el.value = "";
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
    // Type character by character for realistic input
    const text = params.value || "";
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      el.dispatchEvent(new KeyboardEvent("keydown", { key: char, bubbles: true }));
      if ("value" in el) {
        el.value += char;
      } else {
        el.textContent = (el.textContent || "") + char;
      }
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new KeyboardEvent("keyup", { key: char, bubbles: true }));
      await new Promise(r => setTimeout(r, 30 + Math.random() * 50));
    }
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return { success: true, typed: text.length + " characters" };
  }

  async function agentNavigate(params) {
    const url = params.url;
    if (!url) return { success: false, error: "No URL provided" };
    window.location.href = url;
    return { success: true, navigatedTo: url };
  }

  async function agentScreenshot() {
    // Content scripts can't capture screenshots directly — delegate to background
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: "CAPTURE_SCREENSHOT" }, (response) => {
        resolve(response || { success: false, error: "Screenshot failed" });
      });
    });
  }

  async function agentAssert(params) {
    const el = findElement(params);
    if (!el) return { success: false, error: "Assertion target not found" };
    const text = el.textContent?.trim() || "";
    if (params.contains && text.toLowerCase().includes(params.contains.toLowerCase())) {
      return { success: true, found: text.slice(0, 200) };
    }
    if (params.exists) {
      return { success: true, exists: true, text: text.slice(0, 200) };
    }
    return { success: false, error: "Assertion failed", actual: text.slice(0, 200) };
  }

  async function agentExtract(params) {
    const el = findElement(params);
    if (!el) return { success: false, error: "Element not found for extraction" };
    return {
      success: true,
      text: el.textContent?.trim().slice(0, 2000),
      html: el.innerHTML?.slice(0, 2000),
      tag: el.tagName,
    };
  }

  // Main agent action dispatcher
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === "AGENT_ACTION") {
      const { action, params } = msg;
      (async () => {
        let result;
        switch (action) {
          case "click": result = await agentClick(params || {}); break;
          case "type": result = await agentType(params || {}); break;
          case "navigate": result = await agentNavigate(params || {}); break;
          case "screenshot": result = await agentScreenshot(); break;
          case "assert": result = await agentAssert(params || {}); break;
          case "extract": result = await agentExtract(params || {}); break;
          default: result = { success: false, error: `Unknown action: ${action}` };
        }
        sendResponse(result);
      })();
      return true; // async response
    }
  });

  // ===== Social Click-to-Capture System =====
  // On social platforms, hovering over posts shows a subtle "📝" capture button.
  // Clicking it captures the post text and opens the Glass AI Reply Mode panel.
  // Also handles right-click → "Reply with Glass AI" context menu.

  const POST_SELECTORS = {
    "x.com":        'article[data-testid="tweet"], div[data-testid="cellInnerDiv"] article',
    "twitter.com":  'article[data-testid="tweet"], div[data-testid="cellInnerDiv"] article',
    "linkedin.com": '.feed-shared-update-v2, .feed-shared-update-v2__description-wrapper, .occludable-update',
    "reddit.com":   '.Post, [data-testid="post-container"], .thing.link, shreddit-post',
    "facebook.com": '[role="article"], .x1yztbdb',
    "youtube.com":  'ytd-comment-renderer, ytd-compact-video-renderer',
    "threads.net":  '[data-pressable-container="true"]',
  };

  let captureBtn = null;
  let captureTarget = null;
  let captureDebounce = null;

  function extractPostContent(postEl, social) {
    let postText = "";
    let authorName = "";

    if (social.domain === "x.com" || social.domain === "twitter.com") {
      const tweetText = postEl.querySelector('[data-testid="tweetText"]');
      if (tweetText) postText = tweetText.textContent?.trim().slice(0, 500) || "";
      const nameEl = postEl.querySelector('[data-testid="User-Name"]');
      if (nameEl) authorName = nameEl.textContent?.trim().split("\n")[0] || "";
    }

    if (social.domain === "linkedin.com") {
      const pText = postEl.querySelector('.feed-shared-text, .break-words, .feed-shared-inline-show-more-text');
      if (pText) postText = pText.textContent?.trim().slice(0, 500) || "";
      const nameEl = postEl.querySelector('.feed-shared-actor__name, .update-components-actor__name');
      if (nameEl) authorName = nameEl.textContent?.trim() || "";
    }

    if (social.domain === "reddit.com") {
      const body = postEl.querySelector('[data-testid="comment-body"], .md, .RichTextJSON-root, [slot="text-body"]');
      if (body) postText = body.textContent?.trim().slice(0, 500) || "";
      const title = postEl.querySelector('[data-testid="post-title"], h3, [slot="title"]');
      if (title && !postText) postText = title.textContent?.trim().slice(0, 500) || "";
    }

    if (social.domain === "youtube.com") {
      const contentEl = postEl.querySelector('#content-text');
      if (contentEl) postText = contentEl.textContent?.trim().slice(0, 500) || "";
    }

    if (social.domain === "facebook.com") {
      const textEl = postEl.querySelector('[data-ad-comet-preview="message"], [dir="auto"]');
      if (textEl) postText = textEl.textContent?.trim().slice(0, 500) || "";
    }

    if (social.domain === "threads.net") {
      const textEl = postEl.querySelector('[data-text="true"], span[dir="auto"]');
      if (textEl) postText = textEl.textContent?.trim().slice(0, 500) || "";
    }

    return { postText, authorName };
  }

  function openReplyModeWithPost(postText, authorName, social) {
    activeSocialContext = {
      postText: postText || "(Post content not detected — describe what you're replying to)",
      authorName: authorName,
      platform: social.domain,
      composeType: "reply",
    };

    // Close existing panel to reset to Reply Mode
    if (chatPanel) {
      closePanel(chatPanel);
      chatPanel = null;
    }

    createChatPanel({ selectedText: postText });
  }

  function showCaptureButton(postEl, social) {
    removeCaptureButton();
    const rect = postEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const root = ensureShadowHost();
    captureBtn = document.createElement("button");
    captureBtn.style.cssText = `
      position: fixed;
      top: ${rect.top + 8}px;
      right: ${window.innerWidth - rect.right + 8}px;
      z-index: 2147483646;
      width: 32px; height: 32px; border-radius: 8px;
      background: linear-gradient(135deg, ${ACCENT}, #6366f1);
      border: 1px solid rgba(255,255,255,0.2);
      color: #fff; font-size: 16px; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      pointer-events: auto; opacity: 0.85;
      box-shadow: 0 4px 16px rgba(0,0,0,0.3);
      transition: opacity 0.15s, transform 0.15s;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
      animation: uc-msg-in 0.15s ease-out;
    `;
    captureBtn.innerHTML = "📝";
    captureBtn.title = "Reply with Glass AI";
    captureBtn.addEventListener("mouseenter", () => {
      captureBtn.style.opacity = "1";
      captureBtn.style.transform = "scale(1.1)";
    });
    captureBtn.addEventListener("mouseleave", () => {
      captureBtn.style.opacity = "0.85";
      captureBtn.style.transform = "scale(1)";
    });
    captureBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      const { postText, authorName } = extractPostContent(postEl, social);
      openReplyModeWithPost(postText, authorName, social);
      removeCaptureButton();
    });

    captureTarget = postEl;
    root.appendChild(captureBtn);
  }

  function removeCaptureButton() {
    if (captureBtn) { captureBtn.remove(); captureBtn = null; }
    captureTarget = null;
  }

  function setupSocialClickCapture() {
    const social = detectSocialPlatform();
    if (!social) return;

    const postSelector = POST_SELECTORS[social.domain];
    if (!postSelector) return;

    // Show capture button on hover over posts
    document.addEventListener("mouseover", (e) => {
      if (e.target.closest?.("#glassai-shadow-host")) return;
      if (shadowHost?.contains(e.target)) return;

      const post = e.target.closest?.(postSelector);
      if (!post) {
        // Only remove if mouse isn't over the capture button itself
        if (captureBtn && !captureBtn.contains(e.target)) {
          clearTimeout(captureDebounce);
          captureDebounce = setTimeout(removeCaptureButton, 300);
        }
        return;
      }

      if (post === captureTarget) return; // already showing for this post
      clearTimeout(captureDebounce);
      captureDebounce = setTimeout(() => showCaptureButton(post, social), 200);
    }, { passive: true });

    // Keep capture button visible when hovering over it
    document.addEventListener("mouseout", (e) => {
      if (!captureBtn) return;
      const relatedTarget = e.relatedTarget;
      if (relatedTarget && (captureBtn.contains(relatedTarget) || (captureTarget && captureTarget.contains(relatedTarget)))) return;
      clearTimeout(captureDebounce);
      captureDebounce = setTimeout(removeCaptureButton, 400);
    }, { passive: true });
  }

  // Handle context menu "Reply with Glass AI"
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === "SOCIAL_CAPTURE_CONTEXT_MENU") {
      const social = detectSocialPlatform();
      if (!social) { sendResponse({ ok: false }); return; }

      // Try to find the post nearest to the right-click location
      // Use selection text if available, otherwise try to detect from DOM
      let postText = msg.selectedText || "";
      let authorName = "";

      if (!postText) {
        // Try to find the most recently hovered post
        const postSelector = POST_SELECTORS[social.domain];
        if (postSelector) {
          // Use document.elementsFromPoint or find focused/active post
          const hoveredPosts = document.querySelectorAll(postSelector + ":hover");
          if (hoveredPosts.length > 0) {
            const result = extractPostContent(hoveredPosts[hoveredPosts.length - 1], social);
            postText = result.postText;
            authorName = result.authorName;
          } else {
            // Fallback: find post in active viewport center
            const centerX = window.innerWidth / 2;
            const centerY = window.innerHeight / 2;
            const els = document.elementsFromPoint(centerX, centerY);
            for (const el of els) {
              const post = el.closest?.(postSelector);
              if (post) {
                const result = extractPostContent(post, social);
                postText = result.postText;
                authorName = result.authorName;
                break;
              }
            }
          }
        }
      }

      openReplyModeWithPost(postText, authorName, social);
      sendResponse({ ok: true });
      return true;
    }
  });

  // Start click-to-capture after delay
  setTimeout(setupSocialClickCapture, 3000);

  // ===== Social Compose Auto-Detection =====
  // When user clicks a reply/compose box on social media, Glass AI opens in Reply Mode
  // with the original post pulled in as context + intent chips. Complete isolation:
  // Glass AI NEVER writes into the host page's compose box.
  function setupSocialComposeWatcher() {
    const social = detectSocialPlatform();
    if (!social) return;

    const COMPOSE_SELECTORS = {
      "x.com":        '[data-testid="tweetTextarea_0"], [role="textbox"][data-testid]',
      "twitter.com":  '[data-testid="tweetTextarea_0"], [role="textbox"][data-testid]',
      "linkedin.com": '.ql-editor[data-placeholder], .comments-comment-box__form-container [role="textbox"]',
      "reddit.com":   '[name="body"], .DraftEditor-root [contenteditable]',
      "facebook.com": '[role="textbox"][contenteditable]',
      "threads.net":  '[role="textbox"][contenteditable]',
    };

    const selector = COMPOSE_SELECTORS[social.domain];
    if (!selector) return;

    let lastFocusedCompose = null;
    let lastFocusTime = 0;

    document.addEventListener("focusin", (e) => {
      // ISOLATION: Ignore focus events from within our own shadow DOM
      if (e.target.closest?.("#glassai-shadow-host")) return;
      if (shadowHost?.contains(e.target)) return;

      const compose = e.target.closest?.(selector) || (e.target.matches?.(selector) ? e.target : null);
      if (!compose) return;

      // Debounce: don't re-trigger within 2 seconds
      const now = Date.now();
      if (compose === lastFocusedCompose && now - lastFocusTime < 2000) return;
      lastFocusedCompose = compose;
      lastFocusTime = now;

      // Extract the original post being replied to
      let postContext = "";
      let authorName = "";

      if (social.domain === "x.com" || social.domain === "twitter.com") {
        const tweetArticle = compose.closest('div[data-testid="cellInnerDiv"]')
          || compose.closest('[role="dialog"]')
          || compose.closest('article');
        if (tweetArticle) {
          const tweetText = tweetArticle.querySelector('[data-testid="tweetText"]');
          if (tweetText) postContext = tweetText.textContent?.trim().slice(0, 500) || "";
          const nameEl = tweetArticle.querySelector('[data-testid="User-Name"]');
          if (nameEl) authorName = nameEl.textContent?.trim().split("\n")[0] || "";
        }
      }

      if (social.domain === "linkedin.com") {
        const feedUpdate = compose.closest('.feed-shared-update-v2, .comments-comment-item');
        if (feedUpdate) {
          const postText = feedUpdate.querySelector('.feed-shared-text, .break-words');
          if (postText) postContext = postText.textContent?.trim().slice(0, 500) || "";
          const nameEl = feedUpdate.querySelector('.feed-shared-actor__name, .update-components-actor__name');
          if (nameEl) authorName = nameEl.textContent?.trim() || "";
        }
      }

      if (social.domain === "reddit.com") {
        const postEl = compose.closest('[data-testid="comment"], .Comment, .thing');
        if (postEl) {
          const body = postEl.querySelector('[data-testid="comment-body"], .md, .RichTextJSON-root');
          if (body) postContext = body.textContent?.trim().slice(0, 500) || "";
        }
      }

      if (social.domain === "youtube.com") {
        // Try to get comment being replied to or video title
        const commentThread = compose.closest('ytd-comment-thread-renderer, ytd-comment-renderer');
        if (commentThread) {
          const contentEl = commentThread.querySelector('#content-text');
          if (contentEl) postContext = contentEl.textContent?.trim().slice(0, 500) || "";
        } else {
          // Fallback to video title
          const titleEl = document.querySelector('h1.ytd-watch-metadata yt-formatted-string, h1.title');
          if (titleEl) postContext = titleEl.textContent?.trim() || "";
        }
      }

      // Set social context state — this drives the Reply Mode UI
      activeSocialContext = {
        postText: postContext || "(Post content not detected — describe what you're replying to)",
        authorName: authorName,
        platform: social.domain,
        composeType: compose.closest('[data-testid*="reply"]') || compose.closest('[role="dialog"]') ? "reply" : "post",
      };

      // Silently store context — do NOT steal focus or auto-open panel.
      // The user can open the panel via the FAB when ready.
      // This prevents interference with WhisperTyping and other input tools.
    }, true);
  }

  // Start watcher after a short delay so it doesn't interfere with page load
  setTimeout(setupSocialComposeWatcher, 3000);

  // ===== Floating G Button (FAB) =====
  let fabEl = null;

  function createFab() {
    if (fabEl) return;
    const root = ensureShadowHost();
    const btn = document.createElement("button");
    btn.className = "uc-fab";
    btn.title = "Glass AI";
    btn.innerHTML = 'G<span class="uc-fab-badge"></span>';
    // Drag support
    let isDragging = false;
    let dragStartY = 0;
    let fabStartBottom = 24;
    let currentBottom = 24;

    btn.addEventListener("mousedown", (e) => {
      isDragging = false;
      dragStartY = e.clientY;
      fabStartBottom = currentBottom;
      const onMove = (ev) => {
        const dy = dragStartY - ev.clientY;
        if (Math.abs(dy) > 5) isDragging = true;
        const newBottom = Math.max(8, Math.min(window.innerHeight - 60, fabStartBottom + dy));
        currentBottom = newBottom;
        btn.style.bottom = newBottom + "px";
      };
      const onUp = () => {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
      };
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    });

    // Touch drag support
    btn.addEventListener("touchstart", (e) => {
      isDragging = false;
      dragStartY = e.touches[0].clientY;
      fabStartBottom = currentBottom;
      const onMove = (ev) => {
        const dy = dragStartY - ev.touches[0].clientY;
        if (Math.abs(dy) > 5) isDragging = true;
        const newBottom = Math.max(8, Math.min(window.innerHeight - 60, fabStartBottom + dy));
        currentBottom = newBottom;
        btn.style.bottom = newBottom + "px";
      };
      const onUp = () => {
        document.removeEventListener("touchmove", onMove);
        document.removeEventListener("touchend", onUp);
      };
      document.addEventListener("touchmove", onMove);
      document.addEventListener("touchend", onUp);
    }, { passive: true });

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (isDragging) return; // Don't toggle if user was dragging
      if (chatPanel && chatPanel.style.display !== "none") {
        chatPanel.style.display = "none";
      } else {
        createChatPanel({});
      }
    });
    root.appendChild(btn);
    fabEl = btn;
  }

  // Show fab shortly after page load (non-blocking)
  setTimeout(createFab, 1500);

  // ===== Auto-Resume Active Guidance Session After Navigation =====
  // When the content script loads on a new page (e.g., after login redirect),
  // check if there's an active guidance session and auto-resume with highlights.
  setTimeout(async () => {
    try {
      // Check for active Watch Me capture session (cross-page persistence)
      const watchResult = await chrome.storage.local.get("glassai_watchme");
      if (watchResult?.glassai_watchme?.active && watchResult.glassai_watchme.steps?.length >= 0) {
        const savedSteps = watchResult.glassai_watchme.steps;
        watchMeSteps = savedSteps;
        watchMeStepCounter = savedSteps.length;
        watchMeActive = true;
        createChatPanel({});
        setTimeout(() => {
          if (chatPanel) {
            appendMessage(chatPanel, "assistant",
              `🎯 **Watch Me Capture** resumed on this page. ${savedSteps.length} step${savedSteps.length !== 1 ? "s" : ""} captured so far.\n\nKeep clicking targets or say **"done watching"** to finish.`
            );
            // Re-attach click handler
            const watchClickHandler = (e) => {
              const el = e.target;
              if (el.closest("#glassai-shadow-host")) return;
              if (el.closest(".uc-panel")) return;
              const rect = el.getBoundingClientRect();
              watchMeStepCounter++;
              const stepData = {
                id: `step_${String(watchMeStepCounter).padStart(2, "0")}`,
                url: window.location.href,
                page_title: document.title,
                selector: buildUniqueSelector(el),
                tag: el.tagName.toLowerCase(),
                text: (el.textContent || "").trim().slice(0, 80),
                aria_label: el.getAttribute("aria-label") || null,
                bbox: { x: Math.round(rect.left), y: Math.round(rect.top), w: Math.round(rect.width), h: Math.round(rect.height) },
                scroll: { x: Math.round(window.scrollX), y: Math.round(window.scrollY) },
                viewport: { width: window.innerWidth, height: window.innerHeight },
                bubble_side: determineBubbleSide(rect),
                copy: "",
                captured_at: new Date().toISOString(),
              };
              watchMeSteps.push(stepData);
              showWatchMeCaptureFeedback(rect, watchMeStepCounter);
              updateWatchMeIndicator();
              const shortText = stepData.text.slice(0, 40) || stepData.tag;
              appendMessage(chatPanel, "assistant", `✓ **Step ${watchMeStepCounter}** captured: "${shortText}"`);
              chrome.storage.local.set({ glassai_watchme: { active: true, steps: watchMeSteps, flow_id: `capture_${Date.now()}` } });
            };
            document.addEventListener("click", watchClickHandler, true);
            window.__glassai_watchMe = { handler: watchClickHandler, steps: watchMeSteps, panel: chatPanel, active: true };

            // Re-create indicator
            const root = ensureShadowHost();
            watchMeIndicator = document.createElement("div");
            watchMeIndicator.style.cssText = `position:fixed;top:8px;left:50%;transform:translateX(-50%);background:rgba(16,185,129,0.95);color:#fff;padding:6px 16px;border-radius:20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;font-size:12px;font-weight:600;display:flex;align-items:center;gap:8px;z-index:2147483647;pointer-events:auto;box-shadow:0 4px 20px rgba(16,185,129,0.4);animation:uc-msg-in 0.3s ease-out;`;
            watchMeIndicator.innerHTML = `<span style="width:8px;height:8px;border-radius:50%;background:#fff;animation:uc-bounce 1.2s infinite;"></span><span>Recording</span><span class="wm-count" style="opacity:0.8;">${savedSteps.length} steps captured</span><button class="wm-stop" style="margin-left:8px;padding:3px 10px;border-radius:12px;border:1px solid rgba(255,255,255,0.4);background:rgba(255,255,255,0.15);color:#fff;font-size:11px;font-weight:600;cursor:pointer;font-family:inherit;">Stop</button>`;
            root.appendChild(watchMeIndicator);
            watchMeIndicator.querySelector(".wm-stop").addEventListener("click", () => stopWatchMeMode(chatPanel));
          }
        }, 1000);
        return; // Don't also restore guidance session
      }

      const state = await loadSessionState();
      if (hasRecoverableSession(state)) {
        const restoredGoal = inferGoalFromState(state);
        reactiveGoal = restoredGoal;
        window.__glassai_goal = restoredGoal;
        createChatPanel({ restoreSession: true });
        setTimeout(() => {
          // Resume if there's an active goal OR steps OR chat history — be generous about resuming
          if (chatPanel && (reactiveGoal || (state?.steps?.length > 0) || state?.executionActive || state?.reactiveActive || (state?.chatMessages?.length > 0))) {
            onReactiveNavigation(chatPanel, "navigated to a new page");
          } else if (chatPanel && currentStepIndex < steps.length) {
            const step = steps[currentStepIndex];
            const targetText = (step.targetText || step.description || "").toLowerCase();
            const targetSelector = step.targetSelector || step.selector || "";
            const targetEl = findStepTarget(targetText, targetSelector);
            if (targetEl) {
              highlightStepTarget(targetEl);
            }
          }
        }, 2000);
      }
    } catch (e) {
      // Silently ignore — storage may not be available
    }
  }, 2000);

  function formatTimeAgo(ts) {
    const diff = Date.now() - ts;
    if (diff < 60000) return "just now";
    if (diff < 3600000) return `${Math.floor(diff/60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff/3600000)}h ago`;
    return `${Math.floor(diff/86400000)}d ago`;
  }

})();


