// UniCoach Content Script — Glass Layer Engine
// Shadow DOM isolated overlay with chat panel, visual guidance, and context menu support

(function () {
  "use strict";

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

  // ===== Constants =====
  const ACCENT = "#3B82F6";
  const ACCENT_RGB = "59, 130, 246";
  const SUCCESS = "#10B981";
  const WARNING = "#F59E0B";
  const ERROR = "#EF4444";
  const PANEL_W = 400;
  const PANEL_H = 500;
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
    if (shadowHost) return shadowRoot;
    shadowHost = document.createElement("div");
    shadowHost.id = "unicoach-shadow-host";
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
        min-width: 320px;
        min-height: 360px;
        max-width: 90vw;
        max-height: 85vh;
        border-radius: 16px;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        pointer-events: auto;
        z-index: 2147483647;
        background: rgba(15, 18, 25, 0.85);
        backdrop-filter: blur(24px) saturate(1.4);
        -webkit-backdrop-filter: blur(24px) saturate(1.4);
        border: 1px solid rgba(255, 255, 255, 0.08);
        box-shadow:
          0 24px 80px rgba(0, 0, 0, 0.5),
          0 0 0 1px rgba(255, 255, 255, 0.05),
          inset 0 1px 0 rgba(255, 255, 255, 0.06);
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

      /* ===== Header ===== */
      .uc-header {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 12px 16px;
        background: rgba(255, 255, 255, 0.03);
        border-bottom: 1px solid rgba(255, 255, 255, 0.06);
        cursor: grab;
        user-select: none;
        flex-shrink: 0;
      }
      .uc-header:active { cursor: grabbing; }

      .uc-logo {
        width: 28px;
        height: 28px;
        border-radius: 8px;
        background: linear-gradient(135deg, ${ACCENT}, #6366f1);
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 800;
        font-size: 13px;
        color: #fff;
        flex-shrink: 0;
      }

      .uc-title {
        flex: 1;
        font-size: 14px;
        font-weight: 600;
        color: #f3f4f6;
      }
      .uc-mode {
        font-size: 11px;
        color: rgba(${ACCENT_RGB}, 0.8);
        font-weight: 500;
      }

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
        font-size: 13px;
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
        font-size: 13px;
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

      /* ===== Resize Handle ===== */
      .uc-resize {
        position: absolute;
        bottom: 0;
        right: 0;
        width: 16px;
        height: 16px;
        cursor: nwse-resize;
        pointer-events: auto;
        opacity: 0.3;
        transition: opacity 0.2s;
      }
      .uc-resize:hover { opacity: 0.6; }
      .uc-resize::after {
        content: '';
        position: absolute;
        bottom: 4px;
        right: 4px;
        width: 8px;
        height: 8px;
        border-right: 2px solid #6b7280;
        border-bottom: 2px solid #6b7280;
      }

      /* ===== Visual Guidance Elements ===== */

      /* Highlight rectangle */
      .uc-highlight {
        position: fixed;
        border: 3px solid ${ACCENT};
        border-radius: 8px;
        pointer-events: none;
        z-index: 2147483645;
        animation: uc-highlight-pulse 2s ease-in-out infinite;
        box-shadow:
          0 0 0 4px rgba(${ACCENT_RGB}, 0.15),
          0 0 24px rgba(${ACCENT_RGB}, 0.3),
          inset 0 0 12px rgba(${ACCENT_RGB}, 0.05);
      }
      @keyframes uc-highlight-pulse {
        0%, 100% {
          box-shadow: 0 0 0 4px rgba(${ACCENT_RGB}, 0.15), 0 0 24px rgba(${ACCENT_RGB}, 0.3), inset 0 0 12px rgba(${ACCENT_RGB}, 0.05);
          transform: scale(1);
        }
        50% {
          box-shadow: 0 0 0 6px rgba(${ACCENT_RGB}, 0.25), 0 0 40px rgba(${ACCENT_RGB}, 0.45), inset 0 0 16px rgba(${ACCENT_RGB}, 0.08);
          transform: scale(1.01);
        }
      }

      /* Spotlight dimming overlay */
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

      /* Guidance tooltip */
      .uc-guide-tooltip {
        position: fixed;
        background: rgba(15, 18, 25, 0.92);
        backdrop-filter: blur(16px) saturate(1.3);
        -webkit-backdrop-filter: blur(16px) saturate(1.3);
        border: 1px solid rgba(${ACCENT_RGB}, 0.25);
        border-radius: 14px;
        padding: 14px 18px;
        max-width: 340px;
        color: #e5e7eb;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
        font-size: 13px;
        line-height: 1.5;
        pointer-events: auto;
        z-index: 2147483647;
        box-shadow: 0 16px 48px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.04);
        animation: uc-tooltip-in 0.25s ease-out;
      }
      @keyframes uc-tooltip-in {
        from { opacity: 0; transform: translateY(8px); }
        to { opacity: 1; transform: translateY(0); }
      }

      .uc-guide-tooltip::before {
        content: '';
        position: absolute;
        width: 12px;
        height: 12px;
        background: rgba(15, 18, 25, 0.92);
        border-left: 1px solid rgba(${ACCENT_RGB}, 0.25);
        border-top: 1px solid rgba(${ACCENT_RGB}, 0.25);
        transform: rotate(45deg);
      }
      .uc-guide-tooltip.uc-tooltip-below::before {
        top: -7px;
        left: 24px;
      }
      .uc-guide-tooltip.uc-tooltip-above::before {
        bottom: -7px;
        left: 24px;
        transform: rotate(225deg);
      }

      .uc-step-label {
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: ${ACCENT};
        margin-bottom: 6px;
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .uc-step-dot {
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: ${ACCENT};
        color: #fff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: 800;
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
        margin-top: 12px;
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
        background: ${ACCENT};
        color: #fff;
      }
      .uc-tooltip-btn-next:hover { filter: brightness(1.15); }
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
        stroke: ${ACCENT};
        stroke-width: 3;
        stroke-linecap: round;
        stroke-dasharray: var(--path-length);
        stroke-dashoffset: var(--path-length);
        animation: uc-draw-arrow 0.6s ease-out forwards;
        filter: drop-shadow(0 0 6px rgba(${ACCENT_RGB}, 0.4));
      }
      @keyframes uc-draw-arrow {
        to { stroke-dashoffset: 0; }
      }
      .uc-arrow-head {
        fill: ${ACCENT};
        filter: drop-shadow(0 0 4px rgba(${ACCENT_RGB}, 0.5));
        animation: uc-arrow-head-in 0.3s ease-out 0.5s both;
      }
      @keyframes uc-arrow-head-in {
        from { opacity: 0; transform: scale(0.5); }
        to { opacity: 1; transform: scale(1); }
      }

      /* Ripple dot */
      .uc-ripple-dot {
        position: fixed;
        pointer-events: none;
        z-index: 2147483645;
      }
      .uc-ripple-center {
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: ${ACCENT};
        box-shadow: 0 0 12px rgba(${ACCENT_RGB}, 0.5);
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
        width: 14px;
        height: 14px;
        border-radius: 50%;
        border: 2px solid rgba(${ACCENT_RGB}, 0.5);
        animation: uc-ripple 1.5s ease-out infinite;
      }
      .uc-ripple-ring:nth-child(2) { animation-delay: 0.5s; }
      .uc-ripple-ring:nth-child(3) { animation-delay: 1s; }
      @keyframes uc-ripple {
        0% { width: 14px; height: 14px; opacity: 1; }
        100% { width: 50px; height: 50px; opacity: 0; }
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

      extracted.push({
        tag: el.tagName,
        text: (el.textContent || "").trim().slice(0, 100),
        id: el.id || "",
        ariaLabel: el.getAttribute("aria-label") || "",
        role: el.getAttribute("role") || "",
        classes: Array.from(el.classList).slice(0, 5),
        placeholder: el.getAttribute("placeholder") || "",
        bbox: {
          top: Math.round(rect.top),
          left: Math.round(rect.left),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        },
      });
    });

    return extracted.slice(0, 80);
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
      return;
    }

    const panel = document.createElement("div");
    panel.className = "uc-panel";

    // Position
    const x = panelPos.x >= 0 ? panelPos.x : window.innerWidth - PANEL_W - 24;
    const y = panelPos.y >= 0 ? panelPos.y : window.innerHeight - PANEL_H - 24;
    panel.style.left = x + "px";
    panel.style.top = y + "px";

    panel.innerHTML = `
      <div class="uc-header">
        <div class="uc-logo">U</div>
        <div style="flex:1">
          <div class="uc-title">UniCoach</div>
          <div class="uc-mode">Ready</div>
        </div>
        <button class="uc-header-btn uc-btn-minimize" title="Minimize">─</button>
        <button class="uc-header-btn uc-btn-close" title="Close">✕</button>
      </div>
      <div class="uc-messages">
        <div class="uc-msg uc-msg-assistant">
          Hey! I'm UniCoach — your Universal Task Engine. Ask me anything or tell me what you're trying to do on this page. 🚀
        </div>
        ${options.selectedText ? `<div class="uc-context-chip">📎 Selected: "${options.selectedText.slice(0, 60)}${options.selectedText.length > 60 ? '…' : ''}"</div>` : ''}
      </div>
      <div class="uc-composer">
        <textarea class="uc-input" placeholder="Ask anything or describe your task…" rows="1"></textarea>
        <button class="uc-send" title="Send">▶</button>
      </div>
      <div class="uc-resize"></div>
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

  // ===== Resize Logic =====
  function setupResize(panel) {
    const handle = panel.querySelector(".uc-resize");
    let resizing = false;

    handle.addEventListener("mousedown", (e) => {
      resizing = true;
      e.preventDefault();
      e.stopPropagation();
    });

    document.addEventListener("mousemove", (e) => {
      if (!resizing) return;
      const rect = panel.getBoundingClientRect();
      const w = Math.max(320, e.clientX - rect.left);
      const h = Math.max(360, e.clientY - rect.top);
      panel.style.width = w + "px";
      panel.style.height = h + "px";
    });

    document.addEventListener("mouseup", () => { resizing = false; });
  }

  // ===== Chat Events =====
  function setupChatEvents(panel, options) {
    const input = panel.querySelector(".uc-input");
    const sendBtn = panel.querySelector(".uc-send");
    const closeBtn = panel.querySelector(".uc-btn-close");
    const minBtn = panel.querySelector(".uc-btn-minimize");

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

    // Focus input
    setTimeout(() => input.focus(), 100);
  }

  function sendMessage(panel) {
    const input = panel.querySelector(".uc-input");
    const text = input.value.trim();
    if (!text) return;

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

    // Send to background
    const pageContext = {
      url: window.location.href,
      title: document.title,
      elements: extractPageElements().slice(0, 20),
    };

    chatMessages.push({ role: "user", content: text });

    chrome.runtime.sendMessage({
      type: "CHAT_MESSAGE",
      payload: { messages: chatMessages, pageContext },
    }, (response) => {
      typing.remove();
      mode.textContent = "Ready";

      if (chrome.runtime.lastError) {
        appendMessage(panel, "assistant", "Sorry, I couldn't connect. Please try again.");
        return;
      }

      if (response?.error) {
        appendMessage(panel, "assistant", "⚠️ " + response.error);
        return;
      }

      // Extract reply from chat mode response
      const reply = response?.response || response?.plan?.response || response?.plan?.steps?.[0]?.description || response?.message || "I'm processing your request…";
      chatMessages.push({ role: "assistant", content: reply });
      appendMessage(panel, "assistant", reply);

      // If response contains guidance steps, offer to start guidance
      const guidanceSteps = response?.plan?.steps || response?.steps;
      if (guidanceSteps?.length > 1) {
        const messages = panel.querySelector(".uc-messages");
        const guideBtn = document.createElement("div");
        guideBtn.innerHTML = `<button class="uc-tooltip-btn uc-tooltip-btn-next" style="margin-top:8px;">🧭 Start Guided Navigation (${guidanceSteps.length} steps)</button>`;
        guideBtn.querySelector("button").addEventListener("click", () => {
          steps = guidanceSteps;
          currentStepIndex = 0;
          showStep(0);
        });
        messages.appendChild(guideBtn);
        messages.scrollTop = messages.scrollHeight;
      }
    });
  }

  function appendMessage(panel, role, text) {
    const messages = panel.querySelector(".uc-messages");
    const msg = document.createElement("div");
    msg.className = `uc-msg uc-msg-${role}`;
    msg.textContent = text;
    messages.appendChild(msg);
    messages.scrollTop = messages.scrollHeight;

    if (isMinimized && role === "assistant") {
      unreadCount++;
      updatePillBadge();
    }
  }

  // ===== Minimize / Restore =====
  function minimizeToFab(panel) {
    isMinimized = true;
    panel.style.display = "none";

    const root = ensureShadowHost();
    const pill = document.createElement("div");
    pill.className = "uc-pill";
    pill.innerHTML = "U";
    pill.style.bottom = "24px";
    pill.style.right = "24px";
    pill.setAttribute("data-role", "pill");

    pill.addEventListener("click", () => restoreFromPill());

    // Drag support for pill
    let pillDragging = false;
    let pdx = 0, pdy = 0;
    pill.addEventListener("mousedown", (e) => {
      pillDragging = true;
      pdx = e.clientX - pill.getBoundingClientRect().left;
      pdy = e.clientY - pill.getBoundingClientRect().top;
      e.preventDefault();
    });
    document.addEventListener("mousemove", (e) => {
      if (!pillDragging) return;
      pill.style.left = (e.clientX - pdx) + "px";
      pill.style.top = (e.clientY - pdy) + "px";
      pill.style.right = "auto";
      pill.style.bottom = "auto";
    });
    document.addEventListener("mouseup", () => { pillDragging = false; });

    root.appendChild(pill);
  }

  function restoreFromPill() {
    isMinimized = false;
    unreadCount = 0;
    const pill = shadowRoot.querySelector("[data-role='pill']");
    if (pill) pill.remove();
    if (chatPanel) chatPanel.style.display = "flex";
  }

  function updatePillBadge() {
    const pill = shadowRoot?.querySelector("[data-role='pill']");
    if (!pill) return;
    let badge = pill.querySelector(".uc-badge");
    if (unreadCount <= 0) {
      if (badge) badge.remove();
      return;
    }
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "uc-badge";
      pill.appendChild(badge);
    }
    badge.textContent = unreadCount > 9 ? "9+" : unreadCount;
  }

  function closePanel(panel) {
    panel.classList.add("uc-closing");
    setTimeout(() => {
      panel.style.display = "none";
      panel.classList.remove("uc-closing");
    }, 200);
  }

  // ===== Visual Guidance Engine =====
  function clearGuidanceOverlays() {
    if (!shadowRoot) return;
    const els = shadowRoot.querySelectorAll(".uc-highlight, .uc-guide-tooltip, .uc-arrow-svg, .uc-spotlight, .uc-ripple-dot, .uc-complete-toast");
    els.forEach(el => el.remove());
  }

  function findTargetElement(step) {
    const allElements = document.querySelectorAll("a, button, input, select, textarea, [role], [onclick]");
    let bestMatch = null;
    let bestScore = 0;

    allElements.forEach((el) => {
      let score = 0;
      const text = (el.textContent || "").trim().toLowerCase();
      const targetText = (step.targetText || "").toLowerCase();
      const role = (el.getAttribute("role") || el.tagName).toLowerCase();
      const targetRole = (step.targetRole || "").toLowerCase();

      if (targetText && text.includes(targetText)) {
        score += 10;
        if (text === targetText) score += 5;
      }
      if (targetRole && role === targetRole) score += 3;
      if (el.getAttribute("aria-label")?.toLowerCase().includes(targetText)) score += 8;
      if (step.selector) {
        try { if (el.matches(step.selector)) score += 15; } catch (e) {}
      }

      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && score > bestScore) {
        bestScore = score;
        bestMatch = el;
      }
    });

    return bestMatch;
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
      <rect width="100%" height="100%" fill="rgba(0,0,0,0.55)" mask="url(#uc-spotlight-mask)"/>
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
        goal: window.__unicoach_goal || "",
        steps: steps,
        completedSteps: Math.min(currentStepIndex, steps.length),
        totalSteps: steps.length,
        result: result,
      },
    });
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

    if (message.type === "OPEN_CHAT_PANEL") {
      createChatPanel({
        selectedText: message.selectedText || "",
        prefill: message.prefill || "",
        autoGuide: message.autoGuide || false,
      });
      sendResponse({ ok: true });
      return true;
    }

    if (message.type === "START_GUIDANCE") {
      steps = message.steps || [];
      currentStepIndex = 0;
      window.__unicoach_goal = message.goal || "";
      showStep(0);
      sendResponse({ ok: true });
      return true;
    }

    if (message.type === "STOP_GUIDANCE") {
      clearGuidanceOverlays();
      sendResponse({ ok: true });
      return true;
    }
  });
})();
