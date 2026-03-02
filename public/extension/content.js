// UniCoach Content Script
// Handles DOM extraction, overlay rendering, and step execution

(function () {
  "use strict";

  // Shadow DOM container for isolation
  let shadowHost = null;
  let shadowRoot = null;
  let currentOverlay = null;
  let currentStepIndex = 0;
  let steps = [];

  // ===== DOM Extraction =====
  function extractPageElements() {
    const selectors = "a, button, input, select, textarea, [role='button'], [role='link'], [role='tab'], [role='menuitem'], [onclick]";
    const elements = document.querySelectorAll(selectors);
    const extracted = [];

    elements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      if (rect.top > window.innerHeight * 2) return; // skip far off-screen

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

    return extracted.slice(0, 80); // Limit to keep context manageable
  }

  // ===== Shadow DOM Setup =====
  function ensureShadowHost() {
    if (shadowHost) return shadowRoot;
    shadowHost = document.createElement("div");
    shadowHost.id = "unicoach-overlay-host";
    shadowHost.style.cssText = "position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;pointer-events:none;";
    document.body.appendChild(shadowHost);
    shadowRoot = shadowHost.attachShadow({ mode: "closed" });

    const style = document.createElement("style");
    style.textContent = `
      .uc-highlight {
        position: fixed;
        border: 3px solid #2dd4bf;
        border-radius: 8px;
        box-shadow: 0 0 20px rgba(45, 212, 191, 0.3), 0 0 60px rgba(45, 212, 191, 0.1);
        pointer-events: none;
        z-index: 2147483646;
        transition: all 0.3s ease;
        animation: uc-pulse 2s ease-in-out infinite;
      }
      .uc-tooltip {
        position: fixed;
        background: #1a1f2e;
        color: #e5e7eb;
        border: 1px solid #2dd4bf;
        border-radius: 12px;
        padding: 12px 16px;
        font-family: 'Segoe UI', system-ui, sans-serif;
        font-size: 14px;
        max-width: 320px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        pointer-events: auto;
        z-index: 2147483647;
      }
      .uc-tooltip-step {
        color: #2dd4bf;
        font-size: 11px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        margin-bottom: 6px;
      }
      .uc-tooltip-desc {
        line-height: 1.5;
      }
      .uc-tooltip-actions {
        display: flex;
        gap: 8px;
        margin-top: 10px;
      }
      .uc-btn {
        padding: 6px 14px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        border: none;
        transition: all 0.2s;
      }
      .uc-btn-skip { background: #374151; color: #9ca3af; }
      .uc-btn-skip:hover { background: #4b5563; }
      .uc-btn-cancel { background: #7f1d1d; color: #fca5a5; }
      .uc-btn-cancel:hover { background: #991b1b; }
      .uc-arrow {
        position: fixed;
        width: 0;
        height: 0;
        pointer-events: none;
        z-index: 2147483646;
      }
      @keyframes uc-pulse {
        0%, 100% { box-shadow: 0 0 20px rgba(45,212,191,0.3); }
        50% { box-shadow: 0 0 30px rgba(45,212,191,0.5), 0 0 60px rgba(45,212,191,0.2); }
      }
    `;
    shadowRoot.appendChild(style);
    return shadowRoot;
  }

  // ===== Overlay Rendering =====
  function clearOverlays() {
    if (!shadowRoot) return;
    const els = shadowRoot.querySelectorAll(".uc-highlight, .uc-tooltip, .uc-arrow");
    els.forEach((el) => el.remove());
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

      if (text.includes(targetText) || targetText.includes(text)) {
        score += 10;
        if (text === targetText) score += 5;
      }
      if (role === targetRole) score += 3;
      if (el.getAttribute("aria-label")?.toLowerCase().includes(targetText)) score += 8;

      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && score > bestScore) {
        bestScore = score;
        bestMatch = el;
      }
    });

    return bestMatch;
  }

  function showStep(stepIndex) {
    clearOverlays();
    if (stepIndex >= steps.length) {
      // All done!
      showCompletion();
      return;
    }

    const step = steps[stepIndex];
    const target = findTargetElement(step);
    const root = ensureShadowHost();

    if (!target) {
      // Can't find element
      const tooltip = document.createElement("div");
      tooltip.className = "uc-tooltip";
      tooltip.style.cssText = "top:20px;right:20px;";
      tooltip.innerHTML = `
        <div class="uc-tooltip-step">Step ${stepIndex + 1} of ${steps.length}</div>
        <div class="uc-tooltip-desc">⚠️ Could not find: ${step.description}</div>
        <div class="uc-tooltip-actions">
          <button class="uc-btn uc-btn-skip" data-action="skip">Skip</button>
          <button class="uc-btn uc-btn-cancel" data-action="cancel">Cancel</button>
        </div>
      `;
      tooltip.addEventListener("click", handleTooltipAction);
      root.appendChild(tooltip);
      return;
    }

    const rect = target.getBoundingClientRect();

    // Highlight
    const highlight = document.createElement("div");
    highlight.className = "uc-highlight";
    highlight.style.cssText = `top:${rect.top - 4}px;left:${rect.left - 4}px;width:${rect.width + 8}px;height:${rect.height + 8}px;`;
    root.appendChild(highlight);

    // Tooltip
    const tooltip = document.createElement("div");
    tooltip.className = "uc-tooltip";
    const tooltipTop = rect.bottom + 12;
    const tooltipLeft = Math.max(10, Math.min(rect.left, window.innerWidth - 340));
    tooltip.style.cssText = `top:${tooltipTop}px;left:${tooltipLeft}px;`;
    tooltip.innerHTML = `
      <div class="uc-tooltip-step">Step ${stepIndex + 1} of ${steps.length}</div>
      <div class="uc-tooltip-desc">${step.description}</div>
      <div class="uc-tooltip-actions">
        <button class="uc-btn uc-btn-skip" data-action="skip">Skip</button>
        <button class="uc-btn uc-btn-cancel" data-action="cancel">Cancel</button>
      </div>
    `;
    tooltip.addEventListener("click", handleTooltipAction);
    root.appendChild(tooltip);

    // Listen for click on target
    target.addEventListener("click", onTargetClick, { once: true });
    currentOverlay = { highlight, tooltip, target };
  }

  function onTargetClick() {
    currentStepIndex++;
    showStep(currentStepIndex);
  }

  function handleTooltipAction(e) {
    const action = e.target.dataset?.action;
    if (action === "skip") {
      currentStepIndex++;
      showStep(currentStepIndex);
    } else if (action === "cancel") {
      clearOverlays();
      logCurrentSession("cancelled");
    }
  }

  function showCompletion() {
    const root = ensureShadowHost();
    const tooltip = document.createElement("div");
    tooltip.className = "uc-tooltip";
    tooltip.style.cssText = "top:20px;right:20px;";
    tooltip.innerHTML = `
      <div class="uc-tooltip-step">✅ Complete</div>
      <div class="uc-tooltip-desc">All steps completed! Great job.</div>
      <div class="uc-tooltip-actions">
        <button class="uc-btn uc-btn-skip" data-action="close">Close</button>
      </div>
    `;
    tooltip.addEventListener("click", () => {
      clearOverlays();
      logCurrentSession("completed");
    });
    root.appendChild(tooltip);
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

  // ===== Message Listener =====
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "EXTRACT_DOM") {
      const elements = extractPageElements();
      sendResponse({
        url: window.location.href,
        title: document.title,
        elements: elements,
      });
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
      clearOverlays();
      sendResponse({ ok: true });
      return true;
    }
  });
})();
