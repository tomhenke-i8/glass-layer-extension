/**
 * Glass AI Native — Universal Guided Tour Widget
 * 
 * Usage: Add to any webpage:
 * <script src="https://dom-navigator-buddy.lovable.app/glass-loader.js"
 *   data-project="your-project-slug"
 *   data-tours="auto"
 *   data-accent="#6366f1"
 *   data-position="bottom-right">
 * </script>
 */
(function () {
  "use strict";

  const SCRIPT = document.currentScript;
  const CONFIG = {
    project: SCRIPT?.getAttribute("data-project") || "",
    tours: SCRIPT?.getAttribute("data-tours") || "auto",
    accent: SCRIPT?.getAttribute("data-accent") || "#6366f1",
    position: SCRIPT?.getAttribute("data-position") || "bottom-right",
    apiBase: SCRIPT?.getAttribute("data-api") || "https://nxksvhovnjgfuszekjdc.supabase.co/functions/v1/glass-widget",
  };

  if (!CONFIG.project) {
    console.warn("[Glass AI] Missing data-project attribute.");
    return;
  }

  const SESSION_ID = crypto.randomUUID?.() || Math.random().toString(36).slice(2);

  // ── Styles ──────────────────────────────────────────────
  const STYLES = `
    :host { all: initial; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .glass-fab {
      position: fixed; z-index: 2147483646; width: 56px; height: 56px;
      border-radius: 50%; border: none; cursor: pointer;
      background: ${CONFIG.accent}; color: #fff;
      box-shadow: 0 4px 20px rgba(0,0,0,0.25);
      display: flex; align-items: center; justify-content: center;
      transition: transform 0.2s, box-shadow 0.2s;
      ${positionCSS(CONFIG.position)}
    }
    .glass-fab:hover { transform: scale(1.08); box-shadow: 0 6px 28px rgba(0,0,0,0.3); }
    .glass-fab svg { width: 24px; height: 24px; }
    .glass-menu {
      position: fixed; z-index: 2147483646;
      ${menuPositionCSS(CONFIG.position)}
      background: #fff; border-radius: 12px; padding: 8px;
      box-shadow: 0 8px 40px rgba(0,0,0,0.18);
      min-width: 240px; display: none;
    }
    .glass-menu.open { display: block; animation: glass-pop 0.2s ease-out; }
    .glass-menu-item {
      display: flex; align-items: center; gap: 10px;
      padding: 10px 14px; border-radius: 8px; cursor: pointer;
      border: none; background: none; width: 100%; text-align: left;
      font-size: 14px; color: #1a1a2e; transition: background 0.15s;
    }
    .glass-menu-item:hover { background: #f0f0ff; }
    .glass-menu-item svg { width: 18px; height: 18px; color: ${CONFIG.accent}; flex-shrink: 0; }
    .glass-overlay {
      position: fixed; inset: 0; z-index: 2147483645;
      pointer-events: none;
    }
    .glass-spotlight {
      position: absolute; border: 3px solid ${CONFIG.accent};
      border-radius: 6px; pointer-events: none;
      box-shadow: 0 0 0 9999px rgba(0,0,0,0.45);
      transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
    }
    .glass-tooltip {
      position: absolute; pointer-events: auto;
      background: #fff; border-radius: 10px; padding: 16px 20px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.18);
      max-width: 320px; font-size: 14px; color: #1a1a2e; line-height: 1.5;
    }
    .glass-tooltip-title { font-weight: 600; margin-bottom: 6px; font-size: 15px; }
    .glass-tooltip-body { color: #555; }
    .glass-tooltip-nav {
      display: flex; justify-content: space-between; align-items: center;
      margin-top: 12px; padding-top: 10px; border-top: 1px solid #eee;
    }
    .glass-btn {
      padding: 6px 16px; border-radius: 6px; border: none; cursor: pointer;
      font-size: 13px; font-weight: 500; transition: background 0.15s;
    }
    .glass-btn-primary { background: ${CONFIG.accent}; color: #fff; }
    .glass-btn-primary:hover { filter: brightness(1.1); }
    .glass-btn-secondary { background: #f0f0f0; color: #333; }
    .glass-step-count { font-size: 12px; color: #999; }
    @keyframes glass-pop { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
  `;

  function positionCSS(pos) {
    const m = "20px";
    if (pos === "bottom-left") return `bottom:${m};left:${m};`;
    if (pos === "top-right") return `top:${m};right:${m};`;
    if (pos === "top-left") return `top:${m};left:${m};`;
    return `bottom:${m};right:${m};`;
  }

  function menuPositionCSS(pos) {
    if (pos.includes("left")) return "bottom:84px;left:20px;";
    return "bottom:84px;right:20px;";
  }

  // ── Shadow DOM Host ─────────────────────────────────────
  const host = document.createElement("div");
  host.id = "glass-native-host";
  const shadow = host.attachShadow({ mode: "closed" });
  document.body.appendChild(host);

  const style = document.createElement("style");
  style.textContent = STYLES;
  shadow.appendChild(style);

  // ── FAB Button ──────────────────────────────────────────
  const fab = document.createElement("button");
  fab.className = "glass-fab";
  fab.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
  fab.title = "Glass AI Guide";
  shadow.appendChild(fab);

  // ── Menu ────────────────────────────────────────────────
  const menu = document.createElement("div");
  menu.className = "glass-menu";
  shadow.appendChild(menu);

  // ── Overlay ─────────────────────────────────────────────
  const overlay = document.createElement("div");
  overlay.className = "glass-overlay";
  overlay.style.display = "none";
  shadow.appendChild(overlay);

  let tours = [];
  let activeTour = null;
  let activeStep = 0;

  // ── API Calls ───────────────────────────────────────────
  async function fetchTours() {
    try {
      const res = await fetch(`${CONFIG.apiBase}?action=tours&project=${CONFIG.project}`, {
        headers: { "x-glass-project": CONFIG.project },
      });
      const data = await res.json();
      tours = data.tours || [];
      buildMenu();
    } catch (e) {
      console.warn("[Glass AI] Failed to load tours:", e);
    }
  }

  function track(eventType, extra = {}) {
    fetch(`${CONFIG.apiBase}?action=track&project=${CONFIG.project}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-glass-project": CONFIG.project },
      body: JSON.stringify({
        tour_key: activeTour?.tour_key,
        event_type: eventType,
        step_index: activeStep,
        session_id: SESSION_ID,
        page_url: location.href,
        metadata: extra,
      }),
    }).catch(() => {});
  }

  // ── Menu Builder ────────────────────────────────────────
  function buildMenu() {
    menu.innerHTML = "";
    if (tours.length === 0) {
      menu.innerHTML = `<div class="glass-menu-item" style="color:#999;cursor:default;">No tours available for this page</div>`;
      return;
    }
    tours.forEach((tour) => {
      const btn = document.createElement("button");
      btn.className = "glass-menu-item";
      btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
        <div><strong>${tour.title}</strong>${tour.description ? `<br><span style="font-size:12px;color:#777;">${tour.description}</span>` : ""}</div>`;
      btn.onclick = () => startTour(tour);
      menu.appendChild(btn);
    });
  }

  // ── Tour Engine ─────────────────────────────────────────
  function startTour(tour) {
    activeTour = tour;
    activeStep = 0;
    menu.classList.remove("open");
    fab.style.display = "none";
    track("tour_start");
    showStep();
  }

  function showStep() {
    const steps = activeTour?.steps || [];
    if (activeStep >= steps.length) {
      endTour();
      return;
    }
    const step = steps[activeStep];
    overlay.style.display = "block";
    overlay.innerHTML = "";

    // Find target element on the host page
    const target = step.selector ? document.querySelector(step.selector) : null;

    if (target) {
      const rect = target.getBoundingClientRect();
      const pad = 6;
      const spotlight = document.createElement("div");
      spotlight.className = "glass-spotlight";
      spotlight.style.left = (rect.left - pad) + "px";
      spotlight.style.top = (rect.top - pad) + "px";
      spotlight.style.width = (rect.width + pad * 2) + "px";
      spotlight.style.height = (rect.height + pad * 2) + "px";
      overlay.appendChild(spotlight);

      // Tooltip positioning
      const tooltip = createTooltip(step, steps.length);
      overlay.appendChild(tooltip);
      positionTooltip(tooltip, rect);
    } else {
      // No target — centered modal
      const tooltip = createTooltip(step, steps.length);
      tooltip.style.position = "fixed";
      tooltip.style.top = "50%";
      tooltip.style.left = "50%";
      tooltip.style.transform = "translate(-50%, -50%)";
      overlay.appendChild(tooltip);
    }

    track("step_view", { step_title: step.title });
  }

  function createTooltip(step, totalSteps) {
    const tooltip = document.createElement("div");
    tooltip.className = "glass-tooltip";
    tooltip.innerHTML = `
      <div class="glass-tooltip-title">${step.title || `Step ${activeStep + 1}`}</div>
      <div class="glass-tooltip-body">${step.body || ""}</div>
      <div class="glass-tooltip-nav">
        <span class="glass-step-count">${activeStep + 1} / ${totalSteps}</span>
        <div style="display:flex;gap:8px;">
          ${activeStep > 0 ? `<button class="glass-btn glass-btn-secondary" data-action="prev">Back</button>` : `<button class="glass-btn glass-btn-secondary" data-action="close">Close</button>`}
          <button class="glass-btn glass-btn-primary" data-action="next">${activeStep < totalSteps - 1 ? "Next" : "Done"}</button>
        </div>
      </div>
    `;
    tooltip.querySelector('[data-action="next"]').onclick = () => { activeStep++; showStep(); };
    const prevBtn = tooltip.querySelector('[data-action="prev"]');
    if (prevBtn) prevBtn.onclick = () => { activeStep--; showStep(); };
    const closeBtn = tooltip.querySelector('[data-action="close"]');
    if (closeBtn) closeBtn.onclick = () => endTour();
    return tooltip;
  }

  function positionTooltip(tooltip, targetRect) {
    const margin = 12;
    // Default: below target
    tooltip.style.position = "absolute";
    tooltip.style.top = (targetRect.bottom + margin) + "px";
    tooltip.style.left = Math.max(10, targetRect.left) + "px";
  }

  function endTour() {
    track("tour_complete");
    overlay.style.display = "none";
    overlay.innerHTML = "";
    fab.style.display = "";
    activeTour = null;
    activeStep = 0;
  }

  // ── FAB Toggle ──────────────────────────────────────────
  fab.onclick = () => menu.classList.toggle("open");
  document.addEventListener("click", (e) => {
    if (!host.contains(e.target)) menu.classList.remove("open");
  });

  // ── Init ────────────────────────────────────────────────
  fetchTours();
  track("widget_loaded");
})();
