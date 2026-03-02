// UniCoach Popup Script
document.addEventListener("DOMContentLoaded", () => {
  const goalInput = document.getElementById("goalInput");
  const guideBtn = document.getElementById("guideBtn");
  const statusDiv = document.getElementById("status");
  const errorDiv = document.getElementById("error");
  const reportBtn = document.getElementById("reportBtn");
  const reportPreview = document.getElementById("reportPreview");
  const dashboardLink = document.getElementById("dashboardLink");

  // Set dashboard link - UPDATE THIS to your deployed URL
  dashboardLink.href = "%%DASHBOARD_URL%%";
  dashboardLink.addEventListener("click", (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: dashboardLink.href });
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
      // Get current tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      // Extract DOM from content script
      const domData = await chrome.tabs.sendMessage(tab.id, { type: "EXTRACT_DOM" });

      // Call backend via background script
      guideBtn.textContent = "🤖 Planning steps...";
      const result = await chrome.runtime.sendMessage({
        type: "PLAN_STEPS",
        payload: {
          url: domData.url,
          title: domData.title,
          goal: goal,
          elements: domData.elements,
        },
      });

      if (result.error) {
        showError(result.error);
        return;
      }

      if (!result.canAchieve) {
        showError(result.message || "Cannot achieve this goal on the current page.");
        return;
      }

      // Show status
      showStatus(result.steps);

      // Send steps to content script for overlay
      await chrome.tabs.sendMessage(tab.id, {
        type: "START_GUIDANCE",
        steps: result.steps,
        goal: goal,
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
      reportPreview.textContent = result.summary || "No data to report yet. Use UniCoach on a few pages first!";
    } catch (err) {
      showError(err.message);
    } finally {
      reportBtn.disabled = false;
      reportBtn.textContent = "📊 Generate Today's Report";
    }
  });

  function showStatus(steps) {
    statusDiv.style.display = "block";
    statusDiv.innerHTML = `
      <div class="status">
        <div class="status-step">Step 1 of ${steps.length}</div>
        <div class="status-text">${steps[0]?.description || "Starting..."}</div>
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
