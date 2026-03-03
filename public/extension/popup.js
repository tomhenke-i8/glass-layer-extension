// Glass AI Popup Script — Glassmorphic Design
document.addEventListener("DOMContentLoaded", () => {
  const goalInput = document.getElementById("goalInput");
  const guideBtn = document.getElementById("guideBtn");
  const statusDiv = document.getElementById("status");
  const errorDiv = document.getElementById("error");
  const reportBtn = document.getElementById("reportBtn");
  const reportPreview = document.getElementById("reportPreview");
  const dashboardLink = document.getElementById("dashboardLink");
  const useContextCheckbox = document.getElementById("useContext");
  const contextBadge = document.getElementById("contextBadge");

  // Set dashboard link
  dashboardLink.href = "%%DASHBOARD_URL%%";
  dashboardLink.addEventListener("click", (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: dashboardLink.href });
  });

  // Context toggle
  useContextCheckbox.addEventListener("change", () => {
    contextBadge.textContent = useContextCheckbox.checked ? "Active" : "Off";
    contextBadge.style.opacity = useContextCheckbox.checked ? "1" : "0.5";
  });

  // Quick actions
  document.querySelectorAll(".quick-action").forEach((btn) => {
    btn.addEventListener("click", () => {
      goalInput.value = btn.dataset.goal;
      goalInput.focus();
    });
  });

  // Guide Me button
  guideBtn.addEventListener("click", async () => {
    const goal = goalInput.value.trim();
    if (!goal) {
      showError("Please describe what you're trying to do.");
      return;
    }

    guideBtn.disabled = true;
    guideBtn.textContent = "⏳ Analyzing page...";
    hideError();

    try {
      const useContext = useContextCheckbox.checked;
      let domData = null;

      if (useContext) {
        // Get current tab and extract DOM
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        try {
          domData = await chrome.tabs.sendMessage(tab.id, { type: "EXTRACT_DOM" });
        } catch (e) {
          console.warn("Could not extract DOM, proceeding without context:", e);
        }
      }

      // Call backend via background script
      guideBtn.textContent = "🤖 Planning steps...";
      const result = await chrome.runtime.sendMessage({
        type: "PLAN_STEPS",
        payload: {
          goal: goal,
          domData: domData ? {
            url: domData.url,
            title: domData.title,
            elements: domData.elements,
            goal: goal,
          } : null,
        },
      });

      if (result.error) {
        showError(result.error);
        return;
      }

      // Determine steps from response
      const steps = result.plan?.steps || result.steps || [];
      const canAchieve = result.canAchieve !== false && result.plan?.feasible !== false;

      if (!canAchieve || steps.length === 0) {
        showError(result.message || result.plan?.notes || "Cannot achieve this goal on the current page.");
        return;
      }

      // Show status
      showStatus(steps);

      // Send steps to content script for overlay
      if (useContext) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        await chrome.tabs.sendMessage(tab.id, {
          type: "START_GUIDANCE",
          steps: steps,
          goal: goal,
        });
      }

      // Log session
      chrome.runtime.sendMessage({
        type: "LOG_SESSION",
        payload: {
          url: domData?.url || "popup",
          title: domData?.title || "Popup guidance",
          goal: goal,
          steps: steps,
          completedSteps: 0,
          totalSteps: steps.length,
          result: "started",
        },
      });

    } catch (err) {
      showError(err.message || "Something went wrong. Try refreshing the page.");
    } finally {
      guideBtn.disabled = false;
      guideBtn.textContent = "🧭 Guide Me";
    }
  });

  // Report button
  reportBtn.addEventListener("click", async () => {
    reportBtn.disabled = true;
    reportBtn.textContent = "⏳ Generating...";

    try {
      const result = await chrome.runtime.sendMessage({
        type: "GENERATE_REPORT",
        payload: {},
      });

      if (result.error) {
        showError(result.error);
        return;
      }

      reportPreview.style.display = "block";
      reportPreview.textContent = result.summary || "No data to report yet. Use Glass AI on a few pages first!";
    } catch (err) {
      showError(err.message);
    } finally {
      reportBtn.disabled = false;
      reportBtn.textContent = "📊 Generate Today's Report";
    }
  });

  function showStatus(steps) {
    statusDiv.style.display = "block";
    const firstStep = steps[0];
    const desc = firstStep?.description || firstStep?.instruction || "Starting...";
    statusDiv.innerHTML = `
      <div class="status">
        <div class="status-step">Step 1 of ${steps.length}</div>
        <div class="status-text">${desc}</div>
      </div>
    `;
  }

  function showError(msg) {
    errorDiv.style.display = "block";
    errorDiv.textContent = msg;
  }

  function hideError() {
    errorDiv.style.display = "none";
  }
});