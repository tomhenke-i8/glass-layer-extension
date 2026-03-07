// Glass AI Popup — Auth-first, chat-enabled control center
document.addEventListener("DOMContentLoaded", () => {
  const APP_URL = "%%DASHBOARD_URL%%";
  const SUPABASE_URL = "%%SUPABASE_URL%%";
  const SUPABASE_KEY = "%%SUPABASE_ANON_KEY%%";

  // ===== Auth Elements =====
  const authOverlay = document.getElementById("authOverlay");
  const mainApp = document.getElementById("mainApp");
  const authEmail = document.getElementById("authEmail");
  const authPassword = document.getElementById("authPassword");
  const authLoginBtn = document.getElementById("authLoginBtn");
  const authError = document.getElementById("authError");
  const authSignupLink = document.getElementById("authSignupLink");
  const userEmailEl = document.getElementById("userEmail");
  const logoutBtn = document.getElementById("logoutBtn");

  // ===== Scribe Elements =====
  const scribeToggle = document.getElementById("scribeToggle");
  const scribeStatus = document.getElementById("scribeStatus");

  // ===== Chat Elements =====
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
  const openOnPageBtn = document.getElementById("openOnPageBtn");

  let messages = [];
  let steps = [];
  let currentStepIndex = 0;
  let hasStartedChat = false;

  // ===== Auth Logic =====
  async function checkAuth() {
    const result = await chrome.storage.local.get([
      "glassai_access_token", "glassai_user_email",
      "glassai_token_expiry", "glassai_refresh_token"
    ]);

    if (result.glassai_access_token) {
      // Check expiry and refresh if needed
      if (result.glassai_token_expiry && Date.now() > result.glassai_token_expiry && result.glassai_refresh_token) {
        const refreshed = await refreshToken(result.glassai_refresh_token);
        if (!refreshed) { showLogin(); return; }
      }
      showApp(result.glassai_user_email || "User");
    } else {
      showLogin();
    }
  }

  async function refreshToken(token) {
    try {
      const resp = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST",
        headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: token }),
      });
      if (!resp.ok) return false;
      const data = await resp.json();
      await chrome.storage.local.set({
        glassai_access_token: data.access_token,
        glassai_refresh_token: data.refresh_token,
        glassai_token_expiry: Date.now() + (data.expires_in * 1000) - 60000,
        glassai_user_email: data.user?.email || "",
        glassai_user_id: data.user?.id || "",
      });
      return true;
    } catch { return false; }
  }

  function showLogin() {
    authOverlay.classList.remove("hidden");
    mainApp.style.display = "none";
  }

  function showApp(email) {
    authOverlay.classList.add("hidden");
    mainApp.style.display = "flex";
    userEmailEl.textContent = email;
    loadScribeStatus();
  }

  authLoginBtn.addEventListener("click", async () => {
    const email = authEmail.value.trim();
    const password = authPassword.value;
    if (!email || !password) { showAuthError("Enter email and password"); return; }

    authLoginBtn.disabled = true;
    authLoginBtn.textContent = "Signing in...";
    authError.style.display = "none";

    try {
      const resp = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        showAuthError(err.error_description || err.msg || "Invalid credentials");
        return;
      }

      const data = await resp.json();
      await chrome.storage.local.set({
        glassai_access_token: data.access_token,
        glassai_refresh_token: data.refresh_token,
        glassai_token_expiry: Date.now() + (data.expires_in * 1000) - 60000,
        glassai_user_email: data.user?.email || email,
        glassai_user_id: data.user?.id || "",
      });
      showApp(data.user?.email || email);
    } catch (e) {
      showAuthError("Connection error — check your network");
    } finally {
      authLoginBtn.disabled = false;
      authLoginBtn.textContent = "Sign In";
    }
  });

  authPassword.addEventListener("keydown", (e) => {
    if (e.key === "Enter") authLoginBtn.click();
  });

  function showAuthError(msg) {
    authError.textContent = msg;
    authError.style.display = "block";
  }

  logoutBtn.addEventListener("click", async () => {
    await chrome.storage.local.remove([
      "glassai_access_token", "glassai_refresh_token",
      "glassai_token_expiry", "glassai_user_email", "glassai_user_id"
    ]);
    showLogin();
  });

  authSignupLink.addEventListener("click", (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: APP_URL + "/auth" });
  });

  // ===== Google OAuth =====
  const authGoogleBtn = document.getElementById("authGoogleBtn");
  authGoogleBtn.addEventListener("click", async () => {
    authGoogleBtn.disabled = true;
    authGoogleBtn.textContent = "Signing in...";
    authError.style.display = "none";

    try {
      const redirectUrl = chrome.identity.getRedirectURL();
      const authUrl = `${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectUrl)}`;

      const responseUrl = await new Promise((resolve, reject) => {
        chrome.identity.launchWebAuthFlow(
          { url: authUrl, interactive: true },
          (callbackUrl) => {
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
            } else {
              resolve(callbackUrl);
            }
          }
        );
      });

      // Parse tokens from the redirect URL hash fragment
      const hashParams = new URLSearchParams(responseUrl.split("#")[1] || "");
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");
      const expiresIn = parseInt(hashParams.get("expires_in") || "3600", 10);

      if (!accessToken) {
        showAuthError("Could not retrieve auth token from Google sign-in");
        return;
      }

      // Fetch user info from Supabase using the token
      const userResp = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
        headers: {
          "apikey": SUPABASE_KEY,
          "Authorization": `Bearer ${accessToken}`,
        },
      });
      const userData = await userResp.json();

      await chrome.storage.local.set({
        glassai_access_token: accessToken,
        glassai_refresh_token: refreshToken || "",
        glassai_token_expiry: Date.now() + (expiresIn * 1000) - 60000,
        glassai_user_email: userData.email || "",
        glassai_user_id: userData.id || "",
      });

      showApp(userData.email || "Google User");
    } catch (e) {
      showAuthError(e.message || "Google sign-in failed");
    } finally {
      authGoogleBtn.disabled = false;
      authGoogleBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg> Sign in with Google';
    }
  });

  // ===== Scribe Toggle =====
  function loadScribeStatus() {
    chrome.runtime.sendMessage({ type: "GET_SCRIBE_STATUS" }, (resp) => {
      if (resp) {
        scribeToggle.checked = resp.scribe_enabled;
        scribeStatus.textContent = resp.scribe_enabled ? "On" : "Off";
        scribeStatus.className = "scribe-status " + (resp.scribe_enabled ? "on" : "off");
      }
    });
  }

  scribeToggle.addEventListener("change", () => {
    const enabled = scribeToggle.checked;
    chrome.runtime.sendMessage({ type: "TOGGLE_SCRIBE", enabled }, () => {
      scribeStatus.textContent = enabled ? "On" : "Off";
      scribeStatus.className = "scribe-status " + (enabled ? "on" : "off");
    });
  });

  // ===== Open Glass Layer on Page =====
  openOnPageBtn.addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    try {
      await chrome.tabs.sendMessage(tab.id, { type: "OPEN_CHAT_PANEL" });
    } catch {
      try {
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
        await chrome.tabs.sendMessage(tab.id, { type: "OPEN_CHAT_PANEL" });
      } catch (e) { console.warn("Cannot inject:", e.message); }
    }
    window.close();
  });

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
    "link-followups": "/followups",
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
        } catch (e) { console.warn("Could not extract DOM:", e); }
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

      steps = planSteps;
      currentStepIndex = 0;
      renderGuidance();

      addMessage("assistant", `I've created a ${steps.length}-step plan for "${text}". Switch to the Guidance tab to follow along! ✨`);

      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
      document.querySelector('[data-tab="guidance"]').classList.add("active");
      document.getElementById("panel-guidance").classList.add("active");

      if (useContext) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        await chrome.tabs.sendMessage(tab.id, { type: "START_GUIDANCE", steps, goal: text });
      }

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
  chatInput.addEventListener("keydown", (e) => { if (e.key === "Enter") handleSend(); });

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

    const progress = (currentStepIndex / steps.length) * 100;
    let html = `<div class="progress-bar-wrap"><div class="progress-label"><span>Progress</span><span>${Math.round(progress)}%</span></div><div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div></div>`;

    steps.forEach((step, i) => {
      const status = i < currentStepIndex ? "done" : i === currentStepIndex ? "active" : "pending";
      const desc = step.description || step.instruction || `Step ${i + 1}`;
      html += `<div class="step-item ${status}"><div class="step-dot">${status === "done" ? "✓" : ""}</div><div class="step-text">${desc}</div></div>`;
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
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
    document.querySelector('[data-tab="chat"]').classList.add("active");
    document.getElementById("panel-chat").classList.add("active");
    chrome.runtime.sendMessage({ type: "STOP_GUIDANCE" });
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "STATE_UPDATE" && message.state) {
      if (message.state.currentPlan?.steps) {
        steps = message.state.currentPlan.steps;
        currentStepIndex = message.state.currentStepIndex || 0;
        renderGuidance();
      }
    }
  });

  // ===== Version Display =====
  const versionLabel = document.getElementById("versionLabel");
  const versionStatusEl = document.getElementById("versionStatus");
  const manifest = chrome.runtime.getManifest();
  versionLabel.textContent = `v${manifest.version}`;

  // Check latest version from dashboard
  (async () => {
    try {
      const resp = await fetch(`${APP_URL}/extension/manifest.json`);
      if (resp.ok) {
        const latest = await resp.json();
        if (latest.version && latest.version !== manifest.version) {
          versionStatusEl.textContent = `Update available → v${latest.version}`;
          versionStatusEl.style.color = "hsl(38, 92%, 55%)";
        } else {
          versionStatusEl.textContent = "✓ Up to date";
          versionStatusEl.style.color = "hsl(174, 72%, 50%)";
        }
      }
    } catch { /* offline or unreachable */ }
  })();

  // ===== Initialize =====
  checkAuth();
});