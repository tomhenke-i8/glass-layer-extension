// Glass AI Popup — Chat-first floating panel
document.addEventListener("DOMContentLoaded", () => {
  const APP_URL = "%%DASHBOARD_URL%%";

  // Elements
  const chatInput = document.getElementById("chatInput");
  const sendBtn = document.getElementById("sendBtn");
  const chatMessages = document.getElementById("chatMessages");
  const quickChips = document.getElementById("quickChips");
  const useContextCheckbox = document.getElementById("useContext");
  const contextBadge = document.getElementById("contextBadge");
  const guidanceContent = document.getElementById("guidanceContent");
  const guidanceActions = document.getElementById("guidanceActions");
  const skipBtn = document.getElementById("skipBtn");
  const endBtn = document.getElementById("endBtn");
  const stepBadge = document.getElementById("stepBadge");
  const settingsBtn = document.getElementById("settingsBtn");

  // State
  let messages = [];
  let steps = [];
  let currentStepIndex = 0;
  let hasStartedChat = false;

  // ===== Tab switching =====
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("panel-" + btn.dataset.tab).classList.add("active");
    });
  });

  // ===== App links =====
  const links = {
    "link-dashboard": "/dashboard",
    "link-sessions": "/sessions",
    "link-reports": "/reports",
    "link-settings": "/settings",
  };
  Object.entries(links).forEach(([id, path]) => {
    const el = document.getElementById(id);
    if (el) {
      el.href = APP_URL + path;
      el.addEventListener("click", (e) => {
        e.preventDefault();
        chrome.tabs.create({ url: APP_URL + path });
      });
    }
  });

  settingsBtn.addEventListener("click", () => {
    chrome.tabs.create({ url: APP_URL + "/settings" });
  });

  // ===== Context toggle =====
  useContextCheckbox.addEventListener("change", () => {
    contextBadge.textContent = useContextCheckbox.checked ? "Active" : "Off";
    contextBadge.style.opacity = useContextCheckbox.checked ? "1" : "0.5";
  });

  // ===== Quick chips =====
  document.querySelectorAll(".quick-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      chatInput.value = chip.dataset.goal;
      chatInput.focus();
    });
  });

  // ===== Chat =====
  function addMessage(role, content) {
    messages.push({ role, content, time: Date.now() });
    if (!hasStartedChat) {
      hasStartedChat = true;
      // Clear empty state
      const empty = chatMessages.querySelector(".chat-empty");
      if (empty) empty.remove();
      quickChips.style.display = "none";
    }
    const div = document.createElement("div");
    div.className = "chat-msg " + role;
    div.textContent = content;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function showTyping() {
    const div = document.createElement("div");
    div.className = "chat-typing";
    div.id = "typingIndicator";
    div.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function hideTyping() {
    const el = document.getElementById("typingIndicator");
    if (el) el.remove();
  }

  async function handleSend() {
    const text = chatInput.value.trim();
    if (!text) return;

    addMessage("user", text);
    chatInput.value = "";
    sendBtn.disabled = true;
    showTyping();

    try {
      const useContext = useContextCheckbox.checked;
      let domData = null;

      if (useContext) {
        try {
          const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
          domData = await chrome.tabs.sendMessage(tab.id, { type: "EXTRACT_DOM" });
        } catch (e) {
          console.warn("Could not extract DOM:", e);
        }
      }

      const result = await chrome.runtime.sendMessage({
        type: "PLAN_STEPS",
        payload: { goal: text, domData: domData ? { url: domData.url, title: domData.title, elements: domData.elements, goal: text } : null },
      });

      hideTyping();

      if (result.error) {
        addMessage("assistant", "Sorry, I ran into an issue: " + result.error);
        return;
      }

      const planSteps = result.plan?.steps || result.steps || [];
      const canAchieve = result.canAchieve !== false && result.plan?.feasible !== false;

      if (!canAchieve || planSteps.length === 0) {
        addMessage("assistant", result.message || result.plan?.notes || "I couldn't figure out how to do that on this page. Could you try rephrasing?");
        return;
      }

      // Set guidance steps
      steps = planSteps;
      currentStepIndex = 0;
      renderGuidance();

      addMessage("assistant", `I've created a ${steps.length}-step plan for "${text}". Switch to the Guidance tab to follow along! ✨`);

      // Switch to guidance tab
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
      document.querySelector('[data-tab="guidance"]').classList.add("active");
      document.getElementById("panel-guidance").classList.add("active");

      // Send to content script for overlay
      if (useContext) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        await chrome.tabs.sendMessage(tab.id, { type: "START_GUIDANCE", steps, goal: text });
      }

      // Log session
      chrome.runtime.sendMessage({
        type: "LOG_SESSION",
        payload: { url: domData?.url || "popup", title: domData?.title || "Popup", goal: text, steps, completedSteps: 0, totalSteps: steps.length, result: "started" },
      });

    } catch (err) {
      hideTyping();
      addMessage("assistant", "Something went wrong. Please try again.");
    } finally {
      sendBtn.disabled = false;
    }
  }

  sendBtn.addEventListener("click", handleSend);
  chatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleSend();
  });

  // ===== Guidance rendering =====
  function renderGuidance() {
    if (steps.length === 0) {
      guidanceContent.innerHTML = '<div class="guidance-empty">No active guidance session.<br/>Ask a question in Chat to start one.</div>';
      guidanceActions.style.display = "none";
      stepBadge.style.display = "none";
      return;
    }

    stepBadge.style.display = "inline";
    stepBadge.textContent = steps.length;
    guidanceActions.style.display = "flex";

    const progress = steps.length > 0 ? (currentStepIndex / steps.length) * 100 : 0;
    let html = `
      <div class="progress-bar-wrap">
        <div class="progress-label"><span>Progress</span><span>${Math.round(progress)}%</span></div>
        <div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div>
      </div>
    `;

    steps.forEach((step, i) => {
      const status = i < currentStepIndex ? "done" : i === currentStepIndex ? "active" : "pending";
      const desc = step.description || step.instruction || `Step ${i + 1}`;
      html += `
        <div class="step-item ${status}">
          <div class="step-dot">${status === "done" ? "✓" : ""}</div>
          <div class="step-text">${desc}</div>
        </div>
      `;
    });

    guidanceContent.innerHTML = html;
  }

  skipBtn.addEventListener("click", () => {
    if (currentStepIndex < steps.length - 1) {
      currentStepIndex++;
      renderGuidance();
      chrome.runtime.sendMessage({ type: "SKIP_STEP" });
    }
  });

  endBtn.addEventListener("click", () => {
    steps = [];
    currentStepIndex = 0;
    renderGuidance();
    // Switch back to chat
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
    document.querySelector('[data-tab="chat"]').classList.add("active");
    document.getElementById("panel-chat").classList.add("active");
    chrome.runtime.sendMessage({ type: "STOP_GUIDANCE" });
  });

  // Listen for state updates from background
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "STATE_UPDATE" && message.state) {
      if (message.state.currentPlan?.steps) {
        steps = message.state.currentPlan.steps;
        currentStepIndex = message.state.currentStepIndex || 0;
        renderGuidance();
      }
    }
  });
});
