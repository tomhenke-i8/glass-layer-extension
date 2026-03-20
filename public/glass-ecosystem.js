/**
 * Glass AI Ecosystem Conversion Snippet
 * Include in any satellite app: <script src="https://glassai.dev/glass-ecosystem.js" data-app="greatest-gift"></script>
 * 
 * Tiers:
 *   1. Footer badge (always)
 *   2. Floating widget (after 30s)
 *   3. Post-task CTA (on glass:task-complete event)
 *
 * Fires attribution via ref= and task= query params to glassai.dev/auth
 */
(function () {
  "use strict";

  var GLASS_URL = "https://glassai.dev";
  var DISMISS_KEY = "glass_eco_dismissed";
  var WIDGET_DELAY_MS = 30000;

  var script = document.currentScript;
  var appName = (script && script.getAttribute("data-app")) || "unknown";
  var customTasks = (script && script.getAttribute("data-tasks")) || "";

  // Default task suggestions per satellite app
  var TASK_MAP = {
    "greatest-gift": [
      { label: "Plan a family event", task: "event-planner" },
      { label: "Write a heartfelt letter", task: "letter-writer" },
      { label: "Create a memory book", task: "memory-book" },
    ],
    "siteelev8": [
      { label: "Run an outreach campaign", task: "email-outreach" },
      { label: "Build a content calendar", task: "content-calendar" },
      { label: "Audit another site", task: "site-audit" },
    ],
    "default": [
      { label: "Try an AI-powered task", task: "explore" },
      { label: "Automate your workflow", task: "workflow" },
      { label: "Get career coaching", task: "career-coach" },
    ],
  };

  function getTasks() {
    if (customTasks) {
      return customTasks.split(",").map(function (t) {
        return { label: t.trim(), task: t.trim() };
      });
    }
    return TASK_MAP[appName] || TASK_MAP["default"];
  }

  function authUrl(task) {
    return GLASS_URL + "/auth?ref=" + encodeURIComponent(appName) + "&task=" + encodeURIComponent(task);
  }

  function isDismissed() {
    try {
      var ts = localStorage.getItem(DISMISS_KEY);
      if (!ts) return false;
      return Date.now() - parseInt(ts, 10) < 7 * 24 * 60 * 60 * 1000; // 7 days
    } catch (e) {
      return false;
    }
  }

  function setDismissed() {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) { /* noop */ }
  }

  // ── Tier 1: Footer Badge ──
  function injectBadge() {
    if (document.querySelector("[data-glass-badge]")) return;
    var badge = document.createElement("a");
    badge.href = GLASS_URL + "?ref=" + appName;
    badge.target = "_blank";
    badge.rel = "noopener";
    badge.setAttribute("data-glass-badge", "true");
    badge.textContent = "Powered by Glass AI";
    badge.style.cssText =
      "display:block;text-align:center;padding:12px;font-size:11px;color:#888;text-decoration:none;font-family:system-ui,sans-serif;";
    badge.addEventListener("mouseenter", function () { badge.style.color = "#6d28d9"; });
    badge.addEventListener("mouseleave", function () { badge.style.color = "#888"; });
    document.body.appendChild(badge);
  }

  // ── Tier 2: Floating Widget ──
  function injectWidget() {
    if (isDismissed()) return;
    if (document.querySelector("[data-glass-widget]")) return;

    var container = document.createElement("div");
    container.setAttribute("data-glass-widget", "true");
    container.style.cssText =
      "position:fixed;bottom:20px;right:20px;z-index:99999;font-family:system-ui,sans-serif;";

    // Toggle button
    var btn = document.createElement("button");
    btn.innerHTML = "&#10024;";
    btn.title = "Need help with something else?";
    btn.style.cssText =
      "width:48px;height:48px;border-radius:50%;border:none;background:#6d28d9;color:#fff;font-size:20px;cursor:pointer;box-shadow:0 4px 16px rgba(109,40,217,0.3);transition:transform 0.2s ease;";
    btn.addEventListener("mouseenter", function () { btn.style.transform = "scale(1.08)"; });
    btn.addEventListener("mouseleave", function () { btn.style.transform = "scale(1)"; });

    // Popup menu (hidden by default)
    var popup = document.createElement("div");
    popup.style.cssText =
      "display:none;position:absolute;bottom:56px;right:0;width:240px;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:16px;box-shadow:0 8px 32px rgba(0,0,0,0.12);";

    var title = document.createElement("p");
    title.textContent = "Need help with something else?";
    title.style.cssText = "margin:0 0 12px;font-size:13px;font-weight:600;color:#1f2937;";
    popup.appendChild(title);

    var tasks = getTasks();
    tasks.forEach(function (t) {
      var link = document.createElement("a");
      link.href = authUrl(t.task);
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = t.label;
      link.style.cssText =
        "display:block;padding:8px 12px;margin:4px 0;border-radius:8px;font-size:12px;color:#6d28d9;text-decoration:none;background:#f5f3ff;transition:background 0.15s;";
      link.addEventListener("mouseenter", function () { link.style.background = "#ede9fe"; });
      link.addEventListener("mouseleave", function () { link.style.background = "#f5f3ff"; });
      popup.appendChild(link);
    });

    // Dismiss link
    var dismiss = document.createElement("button");
    dismiss.textContent = "Not now";
    dismiss.style.cssText =
      "display:block;width:100%;margin-top:8px;padding:6px;border:none;background:none;color:#9ca3af;font-size:11px;cursor:pointer;text-align:center;";
    dismiss.addEventListener("click", function () {
      setDismissed();
      container.remove();
    });
    popup.appendChild(dismiss);

    var popupOpen = false;
    btn.addEventListener("click", function () {
      popupOpen = !popupOpen;
      popup.style.display = popupOpen ? "block" : "none";
    });

    container.appendChild(popup);
    container.appendChild(btn);
    document.body.appendChild(container);
  }

  // ── Tier 3: Post-Task CTA ──
  function showCompletionCTA(taskName) {
    if (isDismissed()) return;

    var overlay = document.createElement("div");
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.4);font-family:system-ui,sans-serif;";

    var card = document.createElement("div");
    card.style.cssText =
      "background:#fff;border-radius:16px;padding:32px;max-width:380px;width:90%;text-align:center;box-shadow:0 16px 48px rgba(0,0,0,0.15);";

    card.innerHTML =
      '<p style="font-size:28px;margin:0 0 8px;">✨</p>' +
      '<h3 style="margin:0 0 8px;font-size:18px;font-weight:700;color:#1f2937;">Nice work!</h3>' +
      '<p style="margin:0 0 20px;font-size:14px;color:#6b7280;">Want Glass AI to help with something for <em>you</em>?</p>';

    var tasks = getTasks();
    tasks.forEach(function (t) {
      var link = document.createElement("a");
      link.href = authUrl(t.task);
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = t.label;
      link.style.cssText =
        "display:block;padding:10px;margin:6px 0;border-radius:8px;font-size:13px;color:#6d28d9;text-decoration:none;background:#f5f3ff;font-weight:500;transition:background 0.15s;";
      link.addEventListener("mouseenter", function () { link.style.background = "#ede9fe"; });
      link.addEventListener("mouseleave", function () { link.style.background = "#f5f3ff"; });
      card.appendChild(link);
    });

    var skip = document.createElement("button");
    skip.textContent = "Maybe later";
    skip.style.cssText =
      "display:block;width:100%;margin-top:12px;padding:8px;border:none;background:none;color:#9ca3af;font-size:12px;cursor:pointer;";
    skip.addEventListener("click", function () {
      setDismissed();
      overlay.remove();
    });
    card.appendChild(skip);

    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) overlay.remove();
    });

    overlay.appendChild(card);
    document.body.appendChild(overlay);
  }

  // ── Init ──
  function init() {
    injectBadge();
    setTimeout(injectWidget, WIDGET_DELAY_MS);
    window.addEventListener("glass:task-complete", function (e) {
      var detail = e.detail || {};
      showCompletionCTA(detail.task || "unknown");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
