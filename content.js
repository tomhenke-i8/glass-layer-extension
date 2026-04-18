/**
 * Glass Layer — Content Script v3.0.4 "Hero Path"
 *
 * Domain atlas pre-load, instant Vault fuzzy Solve, portal pierce, Golden Path UI, Mandate 2 ticker, Sentinel heartbeat.
 */

(function glassLayerContentBootstrap() {
'use strict';

if (window.__glV312Initialized) {
  try {
    window.__glassLayerProgrammaticWake?.();
  } catch (e) {
    console.warn('[Glass Layer] programmatic wake', e);
  }
  return;
}
window.__glV312Initialized = true;

// ─────────────────────────────────────────────
// 0. SAFETY WRAP — Neural Link Severed (Zombie Flush)
//
//  Sever only on explicit invalidated / sendMessage errors — never from
//  isContextValid() alone (avoids false "Neural Link Severed" + dead Solve).
// ─────────────────────────────────────────────

const GL_NEURAL_SEVERED_MSG =
  'Neural Link Severed. Please refresh this page to reconnect the Glass Layer.';

let glNeuralRuntimeLost = false;
/** Neural severed sidebar copy is shown at most once per page load (no repeat spam). */
let glNeuralSeveredMessageShown = false;
/** DOMContentLoaded probe: persisted universal roadmap looks active before mount paints. */
let glPersistedRoadmapTaskActiveAtDomReady = false;
let ghostPauseTickIntervalId = null;
let spaObserver = null;
let spaNavRafId = null;
let spaBodyWaitIntervalId = null;
let spaBodyObserverAttached = false;
let spaDomContentLoadedHandler = null;
let glHistorySpaHooked = false;
let glNavigationApiSpaHooked = false;
let glRoadmapPointerRefreshTimer = null;
let glRoadmapPointerRefreshBound = false;
let glUniversalRoadmapClickEl = null;
let glUniversalRoadmapClickHandler = null;
let glUniversalRoadmapAdvanceTimer = null;
/** Solve → first roadmap row (performance / high-friction pre-wire signals). */
let glSolveToRoadmapT0 = 0;
let glSolveAwaitingRoadmap = false;
/** Sentinel Heartbeat — background ping every 30s; soft relink without severed UI. */
let glSentinelHeartbeatIntervalId = null;
const GL_SENTINEL_HEARTBEAT_MS = 30000;
/** Telemetry-only threshold; Brain round-trips often land 600–1200ms — do not treat as user-facing errors. */
const GL_SOLVE_ROADMAP_FRICTION_MS = 1500;
let pageScanTimer = null;
let janitorSnapTimer = null;
/** Obsidian / Industrial — #gl-main-ui void until intent / Sentinel path / roadmap (Diamond humble open). */
let glIndustrialMainUiCollapsed = false;
/** #gl-main-ui shell visible (submitted intent, roadmap, GVO, or void + universal bar). */
let glMainUiIntentRevealed = false;

/** Professional sidebar size when reopening from the ◈ ghost anchor (px). */
const GL_PROFESSIONAL_W = 480;
const GL_PROFESSIONAL_H = 720;
/** Light-DOM shadow host — max 32-bit z-index (Chrome); fixed full viewport. */
const GL_HOST_Z_INDEX = '2147483647';

/** Universal roadmap: { steps, currentIndex, active, intent } */
let glActiveRoadmap = null;

let glDebugTrace = {
  intent: '',
  reasoning: '',
  url: '',
  attemptedSelectors: [],
  model: '',
  recoveryLog: [],
};

/** Last normalized universal intent after a successful Brain reply — drives pivot on topic change. */
let glPrevUniversalIntentNorm = null;
/** Snapshotted with roadmap persist so full navigations can restore chat context. */
let glRoadmapPersistChatUser = '';
let glRoadmapPersistChatAssistant = '';

function snapGlRoadmapPersistChat(userIntent, assistantPlain) {
  glRoadmapPersistChatUser = String(userIntent || '').trim().slice(0, 2000);
  glRoadmapPersistChatAssistant = String(assistantPlain || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 4000);
}

/** SPA URL tracking — initialized before safeInit (document may already be interactive). */
let lastUrl = typeof location !== 'undefined' ? location.href : '';
/** Suppress Path C until mount finishes restoring roadmap (avoids wiping storage mid-init). */
let glGlassSpaNavHold = true;
let glRoadmapPageLifecycleBound = false;

function releaseGlassSpaNavGate() {
  try {
    lastUrl = location.href;
  } catch (_) {
    /* ignore */
  }
  glGlassSpaNavHold = false;
  requestAnimationFrame(() => {
    try {
      processSpaUrlNavigation();
    } catch (_) {
      /* ignore */
    }
  });
}

function primeNeuralSeveredSidebarUi() {
  try {
    const el = shadowRoot?.getElementById('gl-instruction');
    if (el) el.textContent = GL_NEURAL_SEVERED_MSG;
    const h = shadowRoot?.getElementById('gl-hint');
    if (h) h.textContent = '';
    const box = shadowRoot?.getElementById('gl-chatbox');
    if (box) {
      box.classList.add('gl-neural-severed');
      box.classList.remove('gl-thinking', 'gl-searching', 'gl-chatbox--paused');
    }
  } catch (_) {
    /* ignore */
  }
}

/** MV3: SW sleep, client timeout, or race with Promise.race — not always a real failure. */
const GL_CHROME_TRANSIENT_LAST_ERROR_RE =
  /Could not establish connection|Receiving end does not exist|The message port closed before|The message channel closed before|asynchronous response by returning true/i;

function flushNeuralRuntimeLostState() {
  if (glNeuralRuntimeLost) return;
  glNeuralRuntimeLost = true;
  try {
    if (spaDomContentLoadedHandler) {
      try {
        document.removeEventListener('DOMContentLoaded', spaDomContentLoadedHandler);
      } catch (_) {
        /* ignore */
      }
      spaDomContentLoadedHandler = null;
    }
    if (spaBodyWaitIntervalId != null) {
      try {
        clearInterval(spaBodyWaitIntervalId);
      } catch (_) {
        /* ignore */
      }
      spaBodyWaitIntervalId = null;
    }
    if (spaNavRafId != null) {
      try {
        cancelAnimationFrame(spaNavRafId);
      } catch (_) {
        /* ignore */
      }
      spaNavRafId = null;
    }
    if (glSentinelHeartbeatIntervalId != null) {
      try {
        clearInterval(glSentinelHeartbeatIntervalId);
      } catch (_) {
        /* ignore */
      }
      glSentinelHeartbeatIntervalId = null;
    }
    spaBodyObserverAttached = false;
    if (spaObserver) {
      try {
        spaObserver.disconnect();
      } catch (_) {
        /* ignore */
      }
      spaObserver = null;
    }
    stopWatching();
    stopJanitor();
    cancelJanitorSnapTimer();
    cancelPageScanTimer();
    stopThinkingAnimation();
    stopBrainThinkScroll();
    detachSpotlightTracking();
    detachClickDetection();
    hideSpotlight();
    clearUniversalRoadmapState();
    glPrevUniversalIntentNorm = null;
    glCachedGlassTabId = null;
    void clearPersistedRoadmapFromStorage();
    exitHumbleMode();
    clearPortalPierceLayer();
    if (ghostPauseTickIntervalId != null) {
      try {
        clearInterval(ghostPauseTickIntervalId);
      } catch (_) {
        /* ignore */
      }
      ghostPauseTickIntervalId = null;
    }
    try {
      chrome.storage?.onChanged?.removeListener(onGlChromeStorageChanged);
    } catch (_) {
      /* ignore */
    }
    try {
      chrome.runtime.onMessage.removeListener(onGlChromeRuntimeMessage);
    } catch (_) {
      /* ignore */
    }
  } catch (_) {
    /* invalid extension context — fail silent */
  }
  if (!glNeuralSeveredMessageShown) {
    glNeuralSeveredMessageShown = true;
    try {
      primeNeuralSeveredSidebarUi();
    } catch (_) {
      /* ignore */
    }
  }
}

function noteChromeCallbackError(scope) {
  try {
    const m = chrome.runtime?.lastError?.message || '';
    if (/Extension context invalidated|extension context invalidated/i.test(m)) {
      flushNeuralRuntimeLostState();
      return;
    }
    if (GL_CHROME_TRANSIENT_LAST_ERROR_RE.test(m)) {
      console.warn(`[Glass Layer] ${scope} (transient — not severing):`, m);
      return;
    }
    if (/context invalidated/i.test(m)) {
      flushNeuralRuntimeLostState();
      return;
    }
    if (m) console.warn(`[Glass Layer] ${scope}:`, m);
  } catch (_) {
    try {
      if (!chrome.runtime?.id) flushNeuralRuntimeLostState();
    } catch (e2) {
      flushNeuralRuntimeLostState();
    }
  }
}

/** Read-only: never flushes — false positives here caused Neural Link Severed + frozen Solve after refresh. */
function isContextValid() {
  if (glNeuralRuntimeLost) return false;
  try {
    return !!chrome.runtime?.id;
  } catch (_) {
    return false;
  }
}

// Wraps any async function so it returns null (instead of crashing) when
// the extension context has been invalidated.
function glGuard(fn) {
  return async function (...args) {
    if (!isContextValid()) return null;
    try {
      return await fn.apply(this, args);
    } catch (e) {
      if (/context invalidated|Cannot access a chrome|receiving end does not exist/i.test(e?.message || '')) {
        flushNeuralRuntimeLostState();
        return null;
      }
      throw e;
    }
  };
}

const GL_GHOST_UNTIL_KEY = 'glGhostPauseUntil';
const GL_GHOST_FOREVER = -1;
const NEURAL_LINK_STORAGE_KEY = 'gl_neural_link_openrouter';
const GHOST_ANCHOR_POS_KEY = 'gl_ghost_anchor_pos';
/** Cross-site (chrome.storage.local): same island size on LinkedIn, StudentAid, etc. */
const GL_CHATBOX_LAYOUT_KEY = 'gl_chatbox_layout';
const GL_FONT_SCALE_KEY = 'gl_font_scale';
const GL_BRIDGE_SESSION_KEY = 'gl_agentic_bridge_task';
const GL_LAST_INTENT_KEY = 'gl_last_intent';
/** Set on "Let's Go" — chrome.storage.local; triggers Waze auto-open + landing scan on next page. */
const GL_PENDING_TASK_KEY = 'pending_task';
/** chrome.storage.session — blank-tab popup → StudentAid deferment navigation + DCL handshake. */
const GL_SESSION_PENDING_HERO_DEFER = 'gl_pending_hero_deferment';
/** Defer shadow host attach so redirect-heavy pages finish their layout dance first (V2.4.7). */
const GL_HOST_INJECT_DELAY_MS = 500;
/** IRS/USPTO Golden Path — near-instant sidebar (0.1s class target). */
const GL_HOST_INJECT_DELAY_GOV_MS = 100;
/** Universal Solve — max wait for background brain before local DOM fallback (v3.0.4). */
const GL_SOLVE_TIMEOUT_MS = 30000;
/**
 * Primary universal-intent button — works for open-ended chat (“not sure yet”) and guided flows.
 * Alternatives: "Guide me", "Get help", "What now?", "Go".
 */
const GL_PRIMARY_CTA_LABEL = 'Ask Glass';
/** Domain atlas fuzzy match — bypass Brain when confidence meets or exceeds this threshold. */
const GL_SENTINEL_ATLAS_SCORE_MIN = 0.8;
const GL_BRAIN_TIMEOUT_GENERIC_MSG =
  "The Brain is taking longer than usual. I'm scanning this page locally for the best next step…";
const GL_USPTO_BRAIN_TIMEOUT_MSG =
  "The USPTO portal is slow to respond. I'm pivoting to a local strategy scan...";

function instructionTextForBrainTimeoutFallback() {
  try {
    const h = (location.hostname || '').toLowerCase();
    if (h === 'uspto.gov' || h.endsWith('.uspto.gov')) return GL_USPTO_BRAIN_TIMEOUT_MSG;
  } catch (_) {
    /* ignore */
  }
  return GL_BRAIN_TIMEOUT_GENERIC_MSG;
}

let ghostPauseUntil = 0;
/** One 404 self-heal per init() pass (reset at each init). */
let gl404SelfHealRan = false;
/** One Waze landing scan per page init (reset at each init). */
let wazeLandingScanRan = false;
let glLastUniversalIntentInput = '';
/** Vault-Sync: full workflow list from glass_paths (e.g. LinkedIn) for fuzzy Intent Snap. */
let glVaultLibraryWorkflows = [];
/** Background pre-load: demo_ready paths for the active sentinel domain (LinkedIn / IRS / USPTO / healthcare / HealthSherpa). */
let glDomainAtlas = {
  vaultKey: '',
  workflows: [],
  loadedAt: 0,
};
/** StudentAid.gov — Vault Hero Paths pre-loaded by background (deferment / miracle demo). */
let glHeroAtlas = {
  vaultKey: '',
  workflows: [],
  loadedAt: 0,
};
let glVaultSearchSnapWorkflow = null;
let glVaultSearchSnapDebounce = null;
/** True when the visible roadmap came from Intent Snap (typing), not Brain/Sentinel. */
let glLastRoadmapWasVaultSnap = false;
/** Wall-clock start for miracle / friction analytics (workflow or vault golden-path roadmap). */
let glMiracleRunStartedAt = 0;
/** sessionStorage cache key — instant re-read for the tab session (Vault domain slice). */
const GL_VAULT_LINKEDIN_SLICE_KEY = 'gl_vault_linkedin_slice_v309';
let idleWorkflow = null;
let ghostAnchorDragMoved = false;

function storageLocalGet(keys) {
  return new Promise((resolve) => {
    if (!isContextValid()) {
      resolve({});
      return;
    }
    try {
      chrome.storage.local.get(keys, (result) => {
        if (chrome.runtime.lastError) {
          noteChromeCallbackError('storage.get');
          resolve({});
          return;
        }
        resolve(result || {});
      });
    } catch (e) {
      console.warn('[Glass Layer] storage.get', e);
      resolve({});
    }
  });
}

function storageLocalSet(obj) {
  return new Promise((resolve) => {
    if (!isContextValid()) {
      resolve(false);
      return;
    }
    try {
      chrome.storage.local.set(obj, () => {
        if (chrome.runtime.lastError) {
          noteChromeCallbackError('storage.set');
          resolve(false);
          return;
        }
        resolve(true);
      });
    } catch (e) {
      console.warn('[Glass Layer] storage.set', e);
      resolve(false);
    }
  });
}

function storageLocalRemove(keys) {
  return new Promise((resolve) => {
    if (!isContextValid()) {
      resolve();
      return;
    }
    try {
      chrome.storage.local.remove(keys, () => {
        if (chrome.runtime.lastError) {
          noteChromeCallbackError('storage.remove');
        }
        resolve();
      });
    } catch (e) {
      resolve();
    }
  });
}

const GL_ROADMAP_PERSIST_VER = 4;
/** Accept v1–v4 persisted roadmaps (v4 = + chat replay fields). */
function glRoadmapPersistVersionOk(v) {
  return v === 1 || v === 2 || v === 3 || v === GL_ROADMAP_PERSIST_VER;
}
const GL_SHELL_PERSIST_VER = 1;
/** When true, Brain Solve skips tab screenshot (privacy / enterprise). Default false. */
const GL_BRAIN_DOM_ONLY_KEY = 'gl_brain_dom_only_solve';
/** `first_run !== false` in storage → show gated-vision onboarding until user reveals. */
const GL_FIRST_RUN_KEY = 'first_run';
const GL_GATED_VISION_ACTIVE_KEY = 'gl_gated_vision_active';
/** Replace with your live Terms of Service URL before Chrome Web Store submission. */
const GL_TOS_URL = 'https://example.com/glass-layer/terms-of-service';
const GL_VISION_DISABLED_BRAIN_MSG =
  '[Vision Disabled] DOM Sniper did not run and no page excerpt was sent. Enable page vision by mentioning this, that, here, or the page, or tap “Reveal the Glass Layer”.';
/** Deictic / page-reference cues → opt user into page vision (Gated Vision). */
const GL_VISION_DEIXIS_RE = /\b(this|that|here|page)\b/i;
const GL_BUILD_VERSION = '3.0.6';
const GL_BUILD_CODENAME = 'Hero Path';
/** Mandate 2 — measured friction reduction for “minutes saved” ticker (demo / VC line). */
const GL_MANDATE2_FRICTION_REDUCTION = 0.74;
let glCachedGlassTabId = null;

/** Gated Vision — DOM Sniper + body excerpt to the Brain only when true (default off). */
let isVisionActive = false;
try {
  window.__glassLayerIsVisionActive = false;
} catch (_) {
  /* ignore */
}

function roadmapPersistStorageKey(tabId) {
  if (tabId == null || tabId < 0) return 'gl_roadmap_persist_noid';
  return `gl_roadmap_persist_${tabId}`;
}

function tabShellStorageKey(tabId) {
  if (tabId == null || tabId < 0) return 'gl_tab_shell_noid';
  return `gl_tab_shell_${tabId}`;
}

/** DOM-only mode: aria-pressed true = do not send a page screenshot to the Brain. */
function syncDomOnlyBrainSolveUi(domOnly) {
  const btn = getGlEl('gl-neural-vision-btn');
  if (!btn) return;
  btn.setAttribute('aria-pressed', domOnly ? 'true' : 'false');
  btn.classList.toggle('gl-neural-vision-btn--on', !!domOnly);
}

function brainAttachesPageScreenshotFromUi() {
  const btn = getGlEl('gl-neural-vision-btn');
  if (!btn) return true;
  return btn.getAttribute('aria-pressed') !== 'true';
}

async function brainPageScreenshotAllowedFromStorage() {
  const s = await storageLocalGet(GL_BRAIN_DOM_ONLY_KEY);
  if (s[GL_BRAIN_DOM_ONLY_KEY] === true) return false;
  return true;
}

async function persistGlassShellState() {
  if (!isContextValid()) return;
  const tabId = await getGlassTabId();
  const domOnlyBrainSolve = getGlEl('gl-neural-vision-btn')?.getAttribute('aria-pressed') === 'true';
  const roadmapContinuation = !!(glActiveRoadmap?.active && glActiveRoadmap?.steps?.length);
  const shell = {
    v: GL_SHELL_PERSIST_VER,
    buildVersion: GL_BUILD_VERSION,
    /** True while a universal roadmap is in progress — next load reopens the panel automatically. */
    sidebarOpen: roadmapContinuation || !!getChatIsland()?.classList.contains('gl-sidebar--active'),
    domOnlyBrainSolve,
    roadmapContinuation,
    ts: Date.now(),
  };
  await storageLocalSet({
    [tabShellStorageKey(tabId)]: shell,
    [GL_BRAIN_DOM_ONLY_KEY]: domOnlyBrainSolve,
  });
}

function getGlassTabId() {
  if (glCachedGlassTabId != null) return Promise.resolve(glCachedGlassTabId);
  return new Promise((resolve) => {
    if (!isContextValid()) {
      glCachedGlassTabId = -1;
      resolve(-1);
      return;
    }
    try {
      chrome.runtime.sendMessage({ type: 'GL_TAB_ID' }, (r) => {
        if (chrome.runtime.lastError || r?.tabId == null) {
          glCachedGlassTabId = -1;
          resolve(-1);
          return;
        }
        glCachedGlassTabId = r.tabId;
        resolve(r.tabId);
      });
    } catch (_) {
      glCachedGlassTabId = -1;
      resolve(-1);
    }
  });
}

async function persistUniversalRoadmapState() {
  if (!isContextValid()) return;
  if (!glActiveRoadmap?.steps?.length) {
    await clearPersistedRoadmapFromStorage();
    return;
  }
  const tabId = await getGlassTabId();
  const key = roadmapPersistStorageKey(tabId);
  const payload = {
    v: GL_ROADMAP_PERSIST_VER,
    buildVersion: GL_BUILD_VERSION,
    intent: glActiveRoadmap.intent,
    steps: glActiveRoadmap.steps.map((s) => ({
      text: s.text,
      cssSelector: s.cssSelector || '',
      education: !!s.education,
    })),
    currentIndex: glActiveRoadmap.currentIndex,
    active: glActiveRoadmap.active !== false,
    pageUrl: location.href,
    attemptedSelectors: glDebugTrace.attemptedSelectors.slice(0, 48),
    vaultPathId: String(glActiveRoadmap.vaultPathId || '').slice(0, 200),
    chatUserPrompt: String(glRoadmapPersistChatUser || '').slice(0, 2000),
    chatAssistantExcerpt: String(glRoadmapPersistChatAssistant || '').slice(0, 4000),
    ts: Date.now(),
  };
  await storageLocalSet({ [key]: payload });
}

async function clearPersistedRoadmapFromStorage() {
  if (!isContextValid()) return;
  glRoadmapPersistChatUser = '';
  glRoadmapPersistChatAssistant = '';
  const tabId = await getGlassTabId();
  await storageLocalRemove(roadmapPersistStorageKey(tabId));
}

async function loadPersistedRoadmapBriefForMount() {
  if (!isContextValid()) return null;
  try {
    const tabId = await getGlassTabId();
    const key = roadmapPersistStorageKey(tabId);
    const r = await storageLocalGet(key);
    const raw = r[key];
    if (!raw || typeof raw !== 'object' || !glRoadmapPersistVersionOk(raw.v)) return null;
    if (!Array.isArray(raw.steps) || !raw.steps.length) return null;
    if (raw.active === false) return null;
    return raw;
  } catch (_) {
    return null;
  }
}

function hydrateRoadmapChatFromPersist(raw) {
  if (!raw || typeof raw !== 'object') return;
  const u = String(raw.chatUserPrompt || '').trim();
  const a = String(raw.chatAssistantExcerpt || '').trim();
  if (!u && !a) return;
  const wrap = getGlEl('gl-chat-messages');
  if (!wrap || wrap.childNodes.length) return;
  if (u) wrap.appendChild(mountUserChatShell(u));
  if (a) wrap.appendChild(mountBrainChatShell(a, '', null));
}

async function restoreUniversalRoadmapFromStorage() {
  const noop = { keepSidebarOpen: false };
  if (!isContextValid() || !getGlEl('gl-roadmap-panel')) return noop;
  if (currentWorkflow) return noop;
  const tabId = await getGlassTabId();
  const key = roadmapPersistStorageKey(tabId);
  const r = await storageLocalGet(key);
  const raw = r[key];
  if (
    !raw ||
    typeof raw !== 'object' ||
    !glRoadmapPersistVersionOk(raw.v) ||
    !Array.isArray(raw.steps) ||
    !raw.steps.length
  ) {
    return noop;
  }
  const steps = raw.steps
    .slice(0, 5)
    .map((s) => ({
      text: String(s?.text || '').slice(0, 280),
      cssSelector: String(s?.cssSelector || '').trim(),
      education: !!s?.education,
    }))
    .filter((s) => s.text);
  if (!steps.length) return noop;
  const maxIdx = steps.length - 1;
  const ci = Math.min(Math.max(0, Number(raw.currentIndex) || 0), maxIdx);
  glActiveRoadmap = {
    steps,
    currentIndex: ci,
    active: raw.active !== false && ci < steps.length,
    intent: String(raw.intent || '').slice(0, 500),
    vaultPathId: String(raw.vaultPathId || '').slice(0, 200),
  };
  const herePath = glSpaPathKey(location.href);
  const storedPathRaw = String(raw.pageUrl || '').trim();
  const storedPath = storedPathRaw ? glSpaPathKey(storedPathRaw) : '';
  const arrivedFromOtherRoute = !!(storedPath && storedPath !== herePath);
  if (arrivedFromOtherRoute && glActiveRoadmap.active) {
    const maxI = steps.length - 1;
    const cur = glActiveRoadmap.currentIndex;
    if (cur < maxI) {
      glActiveRoadmap.currentIndex = cur + 1;
    } else {
      glActiveRoadmap.active = false;
      disconnectUniversalRoadmapSpotlightObserver();
    }
    void persistUniversalRoadmapState();
  }
  glRoadmapPersistChatUser = String(raw.chatUserPrompt || '').slice(0, 2000);
  glRoadmapPersistChatAssistant = String(raw.chatAssistantExcerpt || '').slice(0, 4000);
  const keepSidebarOpen = !!(glActiveRoadmap?.active && glActiveRoadmap?.steps?.length);
  if (Array.isArray(raw.attemptedSelectors) && raw.attemptedSelectors.length) {
    glDebugTrace.attemptedSelectors = raw.attemptedSelectors
      .map((x) => String(x).slice(0, 220))
      .filter(Boolean)
      .slice(0, 48);
  }
  glDebugTrace.intent = glActiveRoadmap.intent;
  glDebugTrace.url = location.href;
  glPrevUniversalIntentNorm = normalizeIntentForPivot(glActiveRoadmap.intent);
  renderRoadmapChecklistDom();
  expandIndustrialMainUi();
  hydrateRoadmapChatFromPersist(raw);
  if (isLinkedInHostname()) syncLinkedInUniversalRoadmapIndexToCurrentUrl();
  if (keepSidebarOpen) {
    ensureUniversalSolveIslandInteractive();
    ensureUniversalRoadmapSpotlightObserver();
    scheduleUniversalRoadmapNavRetries();
    requestAnimationFrame(() => {
      glSafeObserverRun('roadmap restore continuation', refreshUniversalRoadmapSpotlightForCurrentStep);
    });
    void persistGlassShellState();
  } else {
    /* Step 0 + same URL: humble ◈ until the user opens the panel. */
    hideSpotlight();
    detachSpotlightTracking();
  }
  return { keepSidebarOpen };
}

/**
 * Whether chrome.storage has an active universal roadmap for this tab (mirrors restore rules).
 * Used on DOMContentLoaded + mount to override humble sidebar default.
 */
async function computePersistedUniversalRoadmapActive() {
  if (!isContextValid()) return false;
  if (currentWorkflow) return false;
  try {
    const tabId = await getGlassTabId();
    const key = roadmapPersistStorageKey(tabId);
    const r = await storageLocalGet(key);
    const raw = r[key];
    if (
      !raw ||
      typeof raw !== 'object' ||
      !glRoadmapPersistVersionOk(raw.v) ||
      !Array.isArray(raw.steps) ||
      !raw.steps.length
    ) {
      return false;
    }
    const steps = raw.steps
      .slice(0, 5)
      .map((s) => ({
        text: String(s?.text || '').slice(0, 280),
      }))
      .filter((s) => s.text);
    if (!steps.length) return false;
    const maxIdx = steps.length - 1;
    const ci = Math.min(Math.max(0, Number(raw.currentIndex) || 0), maxIdx);
    return raw.active !== false && ci < steps.length;
  } catch (_) {
    return false;
  }
}

function isGlassSidebarActive() {
  return !!getChatIsland()?.classList.contains('gl-sidebar--active');
}

/** Glass Unbound — show #gl-chat-island (opacity / pointer-events) without display:none (keeps layout measurable). */
function setGlassSidebarActive(on) {
  const island = getChatIsland();
  if (!island) return;
  const wasOpen = island.classList.contains('gl-sidebar--active');
  const next = !!on;
  island.classList.toggle('gl-sidebar--active', next);
  island.style.removeProperty('opacity');
  island.style.removeProperty('visibility');
  island.style.removeProperty('display');
  syncGlassLayerHostPointerEvents();
  if (next) {
    /* Manual popover ring lives in the document top layer above the host — dismiss when showing the shell. */
    hideGlSpotlightTopLayerPopover();
  }
  if (next && !wasOpen) {
    resumeUniversalRoadmapSpotlightIfRoadmapActive();
  } else if (!next && wasOpen && glActiveRoadmap?.active) {
    disconnectUniversalRoadmapSpotlightObserver();
    hideSpotlight();
    detachSpotlightTracking();
  }
}

/**
 * Crit island CSS uses `#gl-chat-island:not(.gl-sidebar--active) * { pointer-events: none }`.
 * If that class is missing while the user is solving, Ask Glass / inputs feel like dead clicks.
 */
function ensureUniversalSolveIslandInteractive() {
  hideGlSpotlightTopLayerPopover();
  const panel = getChatIsland();
  if (!panel) return;
  if (!panel.classList.contains('gl-sidebar--active')) {
    setGlassSidebarActive(true);
  }
  if (hostEl) {
    hostEl.classList.remove('glass-layer-host--sentinel-collapsed');
    delete hostEl.dataset.glSentinelCollapsed;
  }
  getGlEl('gl-ghost-anchor')?.classList.add('gl-hidden');
  slamGlassLayerHostToFront();
  syncGlassLayerHostPointerEvents();
}

/**
 * Read persistence before the chat island is appended (ghost pause, roadmap probe for metrics).
 * Pending intent never auto-opens the sidebar — user opens via ◈ or context menu.
 */
async function fetchSteadyGlassHintsBeforeIsland() {
  const out = {
    ghostPauseUntil: 0,
    roadmapActive: false,
    hadPendingIntent: false,
    shellOpen: false,
  };
  if (!isContextValid()) return out;
  try {
    const gx = await storageLocalGet(GL_GHOST_UNTIL_KEY);
    out.ghostPauseUntil = gx[GL_GHOST_UNTIL_KEY] ?? 0;
  } catch (_) {}
  try {
    out.roadmapActive = await computePersistedUniversalRoadmapActive();
  } catch (_) {}
  try {
    const pSnap = await storageLocalGet(GL_PENDING_TASK_KEY);
    const pt = pSnap[GL_PENDING_TASK_KEY];
    out.hadPendingIntent =
      !!(pt && typeof pt === 'object' && String(pt.intent || '').trim()) ||
      !!peekBridgeFromSession();
  } catch (_) {}
  try {
    const tid = await getGlassTabId();
    const shellR = await storageLocalGet(tabShellStorageKey(tid));
    const sh = shellR[tabShellStorageKey(tid)];
    out.shellOpen = !!(sh && sh.sidebarOpen === true);
  } catch (_) {}
  return out;
}

/**
 * After the island is in the tree: ghost pause → visible sidebar; else humble ◈.
 * Pending tasks, roadmap, and shellOpen never auto-open (◈ or context menu only).
 */
async function applyGlassUnboundIslandFromHints(hints) {
  if (!isContextValid() || !shadowRoot || !getChatIsland()) return;
  slamGlassLayerHostToFront();
  ghostPauseUntil = hints.ghostPauseUntil;

  if (isGhostMode()) {
    setGlassSidebarActive(true);
    if (hostEl) hostEl.dataset.glSteadyGlassPrimed = '1';
    return;
  }

  enterHumbleMode();

  if (hostEl) hostEl.dataset.glSteadyGlassPrimed = '1';
}

function isGhostMode() {
  if (ghostPauseUntil === GL_GHOST_FOREVER) return true;
  return typeof ghostPauseUntil === 'number' && ghostPauseUntil > 0 && Date.now() < ghostPauseUntil;
}

function syncViewportRimPause() {
  getGlEl('gl-viewport-rim')?.classList.toggle('gl-viewport-rim--paused', isGhostMode());
  syncGatedVisionRimClass();
}

async function hasNeuralLinkKey() {
  const r = await storageLocalGet(NEURAL_LINK_STORAGE_KEY);
  const v = r[NEURAL_LINK_STORAGE_KEY];
  return !!(v && String(v).trim().length >= 12);
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// Message bridge to the Dynamic Brain Core (background.js service worker).
function sendBrainMessage(type, extra = {}) {
  return new Promise((resolve) => {
    if (!isContextValid()) {
      resolve(null);
      return;
    }
    if (isGhostMode()) {
      resolve({ ok: false, error: 'ghost_mode', ghostBlocked: true });
      return;
    }
    chrome.runtime.sendMessage({ type, ...extra }, (response) => {
      if (chrome.runtime.lastError) {
        noteChromeCallbackError('Brain sendMessage');
        resolve(null);
        return;
      }
      resolve(response);
    });
  });
}

/**
 * MV3: wake the service worker and confirm messaging. Retries on transient
 * "Receiving end does not exist" without severing the Neural Link.
 */
function pingBackgroundHandshake() {
  if (glNeuralRuntimeLost) return;
  const maxAttempts = 12;
  let n = 0;
  const tick = () => {
    if (glNeuralRuntimeLost) return;
    if (!isContextValid()) return;
    if (n >= maxAttempts) return;
    n += 1;
    try {
      chrome.runtime.sendMessage({ type: 'GL_TAB_ID' }, (r) => {
        const err = chrome.runtime.lastError;
        if (!err && r != null && r.tabId != null) {
          glCachedGlassTabId = r.tabId;
          return;
        }
        const m = (err && err.message) || '';
        if (/Extension context invalidated|extension context invalidated|context invalidated/i.test(m)) {
          noteChromeCallbackError('GL_TAB_ID handshake');
          return;
        }
        if (GL_CHROME_TRANSIENT_LAST_ERROR_RE.test(m) && n < maxAttempts) {
          setTimeout(tick, 100);
        }
      });
    } catch (e) {
      const msg = String(e?.message || '');
      if (/context invalidated|Cannot access a chrome/i.test(msg)) {
        flushNeuralRuntimeLostState();
        return;
      }
      if (n < maxAttempts) setTimeout(tick, 100);
    }
  };
  tick();
}

// ─────────────────────────────────────────────
// 1. LOAD WORKFLOWS
// ─────────────────────────────────────────────

function getWorkflowsAssetUrl() {
  if (!isContextValid()) return '';
  try {
    return chrome.runtime.getURL('workflows.json');
  } catch (_) {
    flushNeuralRuntimeLostState();
    return '';
  }
}

function getExtensionStylesheetUrl() {
  if (!isContextValid()) return '';
  try {
    return chrome.runtime.getURL('styles.css');
  } catch (_) {
    flushNeuralRuntimeLostState();
    return '';
  }
}

function isLinkedInHostname() {
  return /\.linkedin\.com$/i.test(location.hostname || '');
}

function isStudentAidHostname() {
  const h = (location.hostname || '').toLowerCase();
  return h === 'studentaid.gov' || h.endsWith('.studentaid.gov');
}

/**
 * Canonical domain key for Vault atlas + golden paths (PostgREST `domain=eq.<key>`).
 * Includes federal portals, Healthcare.gov, and partner surfaces like HealthSherpa.
 */
function getGovernmentVaultDomain() {
  const h = (location.hostname || '').toLowerCase();
  if (h === 'irs.gov' || h.endsWith('.irs.gov')) return 'irs.gov';
  if (h === 'uspto.gov' || h.endsWith('.uspto.gov')) return 'uspto.gov';
  if (h === 'healthcare.gov' || h.endsWith('.healthcare.gov')) return 'healthcare.gov';
  if (h === 'healthsherpa.com' || h.endsWith('.healthsherpa.com')) return 'healthsherpa.com';
  return null;
}

function isGovernmentVaultHost() {
  return getGovernmentVaultDomain() != null;
}

function currentPageMatchesAtlasVaultKey(vaultKey) {
  const vk = String(vaultKey || '').trim();
  if (!vk) return false;
  if (vk === 'linkedin') return isLinkedInHostname();
  const g = getGovernmentVaultDomain();
  return g != null && vk === g;
}

const GL_VAULT_INTENT_CHIP_MAX = 8;

function isVaultSuggestChipsAtlasHost() {
  const vk = String(glDomainAtlas.vaultKey || '').trim();
  if (!vk || !Array.isArray(glDomainAtlas.workflows) || !glDomainAtlas.workflows.length) {
    return false;
  }
  return currentPageMatchesAtlasVaultKey(vk);
}

function workflowIntentChipLabel(wf) {
  if (!wf) return '';
  const s = String(
    wf.intent_name || wf.intentName || wf.name || wf.intent || wf.description || ''
  )
    .trim()
    .replace(/\s+/g, ' ');
  return s.slice(0, 72) || 'Guide';
}

function refreshVaultIntentSuggestionChips() {
  const wrap = getGlEl('gl-vault-intent-chips');
  if (!wrap) return;
  syncDomainAtlasFromVaultLibraryIfEmpty();
  const atlasOk = isVaultSuggestChipsAtlasHost();
  const linkedInVaultOk =
    isLinkedInHostname() &&
    Array.isArray(glVaultLibraryWorkflows) &&
    glVaultLibraryWorkflows.length > 0;
  if (!atlasOk && !linkedInVaultOk) {
    wrap.classList.add('gl-hidden');
    wrap.innerHTML = '';
    wrap.setAttribute('aria-hidden', 'true');
    return;
  }
  const workflows = atlasOk ? glDomainAtlas.workflows : glVaultLibraryWorkflows;
  const seen = new Set();
  const chips = [];
  if (isLinkedInHostname()) {
    const pinA = 'Export contacts — full account download (recommended)';
    const pinB = 'Export connections list / CSV (My Network)';
    for (const p of [pinA, pinB]) {
      if (chips.length >= GL_VAULT_INTENT_CHIP_MAX) break;
      const k = p.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      chips.push(p);
    }
  }
  for (const wf of workflows) {
    if (chips.length >= GL_VAULT_INTENT_CHIP_MAX) break;
    const label = workflowIntentChipLabel(wf);
    const key = label.toLowerCase();
    if (!label || seen.has(key)) continue;
    seen.add(key);
    chips.push(label);
  }
  if (!chips.length) {
    wrap.classList.add('gl-hidden');
    wrap.innerHTML = '';
    wrap.setAttribute('aria-hidden', 'true');
    return;
  }
  wrap.classList.remove('gl-hidden');
  wrap.setAttribute('aria-hidden', 'false');
  wrap.innerHTML = '';
  for (const label of chips) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gl-vault-intent-chip';
    b.textContent = label;
    b.title = label;
    wrap.appendChild(b);
  }
  if (wrap.dataset.glChipsBound !== '1') {
    wrap.dataset.glChipsBound = '1';
    wrap.addEventListener(
      'click',
      (e) => {
        const t = e.target.closest('.gl-vault-intent-chip');
        if (!t || !eventTargetIsInsideGlassLayerShadow(e)) return;
        e.stopPropagation();
        const label = String(t.textContent || '').trim();
        if (!label) return;
        const input = getGlEl('gl-universal-intent-input');
        if (input) {
          input.value = label;
          glLastUniversalIntentInput = label;
        }
        hideSentinelMatchBadge();
        void glGuard(submitUniversalIntentFromBar)();
      },
      true
    );
  }
}

function hideSentinelMatchBadge() {
  getGlEl('gl-sentinel-match-badge')?.classList.add('gl-hidden');
}

function showSentinelMatchBadge() {
  const el = getGlEl('gl-sentinel-match-badge');
  if (!el) return;
  el.classList.remove('gl-hidden');
}

/** If background has not pushed an atlas yet, mirror vault-backed library rows into glDomainAtlas. */
function syncDomainAtlasFromVaultLibraryIfEmpty() {
  if (glDomainAtlas.workflows && glDomainAtlas.workflows.length > 0) return;
  if (isStudentAidHostname()) return;
  const vaultWfs = glVaultLibraryWorkflows.filter((w) => w && w._vaultSource);
  if (!vaultWfs.length) return;
  let vk = '';
  if (isLinkedInHostname()) vk = 'linkedin';
  else {
    const g = getGovernmentVaultDomain();
    if (g) vk = g;
  }
  if (!vk) return;
  glDomainAtlas = {
    vaultKey: vk,
    workflows: vaultWfs,
    loadedAt: Date.now(),
  };
}

/** Instant Hero Path — defer / pause / SAVE / pause loans → StudentAid Deferment Request vault workflow. */
function intentMatchesStudentAidDefermentKeywords(raw) {
  const s = String(raw || '').toLowerCase();
  if (!s.trim()) return false;
  if (/\bdefer\b/.test(s)) return true;
  if (/\bpause\b/.test(s)) return true;
  if (/\bstop\s+payments?\b/.test(s)) return true;
  if (/\bpause\b/.test(s) && (/\bloan(s)?\b/.test(s) || /\bstudent\s+loans?\b/.test(s))) return true;
  if (/\bloan(s)?\b/.test(s) && /\bpause\b/.test(s)) return true;
  if (/\bforbearance\b/.test(s) || /\bdeferment\b/.test(s)) return true;
  if (/\bsave\b/.test(s) && /\b(plan|litigation|end|ending)\b/.test(s)) return true;
  return false;
}

function findApplyForDefermentHeroWorkflow(workflows) {
  if (!Array.isArray(workflows)) return null;
  for (const wf of workflows) {
    const name = String(wf.name || wf.intent_name || wf.intentName || '').toLowerCase();
    const rest = String(wf.intent || wf.description || '').toLowerCase();
    const blob = `${name} ${rest}`;
    if (/\bstudentaid\s+deferment\s+request\b/.test(blob)) return wf;
    if (/\bdeferment\s+request\b/.test(blob) && blob.includes('studentaid')) return wf;
    if (/\bapply\s+for\s+deferment\b/.test(blob)) return wf;
    if (blob.includes('deferment') && (blob.includes('apply') || /\bdefer\b/.test(blob))) return wf;
  }
  return null;
}

/** When Vault step selectors miss (SPA / alerts), frame a visible primary Apply control (viewport rect). */
function tryStudentAidApplyControlFallback() {
  if (!document.body) return false;
  const roots = [
    document.querySelector('main'),
    document.querySelector('[role="main"]'),
    document.getElementById('main-content'),
    document.body,
  ].filter(Boolean);
  const seen = new Set();
  for (const root of roots) {
    if (seen.has(root)) continue;
    seen.add(root);
    let nodes;
    try {
      nodes = root.querySelectorAll('a, button, [role="button"], [role="link"], input[type="submit"]');
    } catch (_) {
      continue;
    }
    for (const node of nodes) {
      if (!(node instanceof HTMLElement) || isInsideGlassHost(node)) continue;
      const t = String(node.innerText || node.textContent || '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!t || (!/^apply\b/i.test(t) && !/\bapply\s+now\b/i.test(t))) continue;
      const r = node.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      let st;
      try {
        st = window.getComputedStyle(node);
      } catch (_) {
        continue;
      }
      if (st.visibility === 'hidden' || st.display === 'none') continue;
      positionSpotlight(node, { bounce: true, notifyTakeMe: true });
      attachSpotlightTracking(node);
      return true;
    }
  }
  return false;
}

function recordStudentAidHandshakeSpotlightLatency() {
  try {
    performance.mark('gl-handshake-spotlight-visible');
    performance.measure('gl-handshake-dcl-to-spotlight', 'gl-handshake-dcl', 'gl-handshake-spotlight-visible');
    const entries = performance.getEntriesByName('gl-handshake-dcl-to-spotlight');
    const ms = entries.length ? entries[entries.length - 1].duration : -1;
    if (ms >= 0) {
      const tier = ms < 100 ? 'Tier 1 ✓' : 'track for tuning';
      ingestNeuralReasoning(
        `[Handshake] DOMContentLoaded → sea-glass spotlight: ${ms.toFixed(1)}ms (${tier}; VC target <100ms).`
      );
      try {
        logTelemetry('studentaid_handshake_dcl_spotlight_ms', { ms: Math.round(ms) });
      } catch (_) {
        /* ignore */
      }
    }
  } catch (_) {
    /* optional Performance API */
  }
}

async function consumePendingStudentAidHeroDeferFromSession() {
  if (!isStudentAidHostname() || !isContextValid()) return;
  let pending = null;
  try {
    const r = await chrome.storage.session.get(GL_SESSION_PENDING_HERO_DEFER);
    pending = r[GL_SESSION_PENDING_HERO_DEFER];
  } catch (_) {
    return;
  }
  if (!pending || typeof pending !== 'object') return;
  const intent = String(pending.intent || '');
  if (!intentMatchesStudentAidDefermentKeywords(intent)) return;
  try {
    await chrome.storage.session.remove(GL_SESSION_PENDING_HERO_DEFER);
  } catch (_) {
    /* ignore */
  }

  await loadWorkflows();
  const list =
    glHeroAtlas.workflows?.length > 0 ? glHeroAtlas.workflows : glVaultLibraryWorkflows;
  let wf = findApplyForDefermentHeroWorkflow(list);
  if (!wf && Array.isArray(list) && list.length === 1) wf = list[0];
  if (!wf) {
    ingestNeuralReasoning(
      `[Off-site Hero] Vault path not loaded yet — open the panel and tap ${GL_PRIMARY_CTA_LABEL} after the atlas arrives.`
    );
    return;
  }

  await mountUniversalGlassLayer();
  expandIndustrialMainUi();
  applyUniversalIntentPivot(intent);
  clearActiveGlassState({ flushIntentNorm: true });
  resetDebugTrace(intent);
  glVaultSearchSnapWorkflow = null;

  ingestNeuralReasoning(
    '[Off-site Hero] VTB <100ms handshake track — deferment hub (viewport getBoundingClientRect; SAVE / litigation banners).'
  );
  setupUniversalRoadmapFromVaultWorkflow(wf, intent, { openSidebar: false });
  showSentinelMatchBadge();
  setHint('◈ Sentinel Match — Off-site Hero (StudentAid deferment).');

  const spot = getGlEl('gl-spotlight');
  const spotlightOn = spot && !spot.classList.contains('gl-hidden');
  if (!spotlightOn) tryStudentAidApplyControlFallback();

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      recordStudentAidHandshakeSpotlightLatency();
    });
  });

  try {
    logTelemetry('offsite_hero_studentaid_handshake', { id: wf.id });
  } catch (_) {
    /* ignore */
  }
}

function armStudentAidOffsiteHeroHandshakeIfNeeded() {
  if (!isStudentAidHostname() || glNeuralRuntimeLost) return;
  const run = () => {
    try {
      performance.mark('gl-handshake-dcl');
    } catch (_) {
      /* ignore */
    }
    void glGuard(consumePendingStudentAidHeroDeferFromSession)();
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run, { once: true });
  } else {
    run();
  }
}

/** Vault “average friction” (minutes) — VC / demo calibration for golden-path hosts. */
function getVaultAverageFrictionMinutes() {
  const d = getGovernmentVaultDomain();
  if (d === 'irs.gov') return 8.2;
  if (d === 'uspto.gov') return 7.2;
  if (d === 'healthcare.gov') return 11.5;
  if (d === 'healthsherpa.com') return 10.5;
  return 6.5;
}

/**
 * Silent consensus — implicit verification when a path completes (no manual Verify control).
 * @param {string} pathId
 * @param {string} url
 * @param {object} [extra] merged into the stored vault entry
 */
function submitVaultSuccessSignal(pathId, url, extra = null) {
  if (!isContextValid()) return;
  const pid = String(pathId || '').trim().slice(0, 200);
  if (!pid) return;
  const u = String(url || location.href || '').trim().slice(0, 2000);
  const x = extra && typeof extra === 'object' ? { ...extra } : {};
  const src =
    typeof x.source === 'string' && x.source.trim() ? x.source.trim() : 'implicit_verification_done';
  delete x.source;
  const payload = {
    pathId: pid,
    url: u,
    pageUrl: location.href,
    origin: location.origin,
    pathname: location.pathname,
    ...x,
    source: src,
    receivedAt: Date.now(),
  };
  try {
    chrome.runtime.sendMessage({ type: 'GL_VAULT_VERIFY', payload }, () => {
      noteChromeCallbackError('GL_VAULT_VERIFY');
    });
  } catch (_) {
    /* ignore */
  }
}

function glassHubFallbackUrl() {
  const u = currentWorkflow?.homeUrl;
  if (typeof u === 'string' && /^https?:\/\//i.test(u.trim())) return u.trim();
  try {
    return `${location.origin}/`;
  } catch (_) {
    return '';
  }
}

function inferHighFragilityFromIntentLabel(label) {
  const s = String(label || '').toLowerCase();
  if (!s) return false;
  if (/\bjob(s)?\s+search\b|\bsearch\s+jobs?\b|\bopen\s+to\s+work\b/.test(s)) return true;
  if (/\bprofile\b/.test(s) && !/\b(profile\s+visibility|privacy|photo)\b/.test(s)) return true;
  return false;
}

function isHighFragilityWorkflow(wf) {
  if (!wf) return false;
  if (wf.highFragility === true) return true;
  if (wf.high_fragility === true) return true;
  if (String(wf.path_fragility || wf.fragility_tier || '').toLowerCase() === 'high') return true;
  const lab = wf.intent_name || wf.intentName || wf.name || wf.intent || '';
  return inferHighFragilityFromIntentLabel(lab);
}

/**
 * Map a glass_paths row to the in-memory workflow shape. Supports JSON column `workflow`
 * or flat columns: steps, home_url, intent_name, target_app, verified_status, etc.
 */
function normalizeVaultGlassPathRow(row) {
  if (!row || typeof row !== 'object') return null;
  if (row.workflow && typeof row.workflow === 'object') {
    const w = row.workflow;
    const intentNm = row.intent_name || row.intentName || w.intent_name || w.intentName || '';
    const hf =
      w.highFragility === true ||
      row.high_fragility === true ||
      row.path_fragility === 'high' ||
      inferHighFragilityFromIntentLabel(intentNm || w.name);
    return {
      ...w,
      id: String(w.id || row.id || row.slug || `vault-${row.id}`),
      intent_name: intentNm || w.intent_name || w.intentName || '',
      intentName: intentNm || w.intent_name || w.intentName || '',
      highFragility: hf,
      _vaultSource: true,
    };
  }
  let steps = row.steps;
  if (typeof steps === 'string') {
    try {
      steps = JSON.parse(steps);
    } catch (_) {
      steps = [];
    }
  }
  if (!Array.isArray(steps)) steps = [];
  const rawPatterns =
    row.url_patterns ||
    row.trigger_url_patterns ||
    row.urlPatterns ||
    row.trigger_patterns;
  let patterns = [];
  if (Array.isArray(rawPatterns)) patterns = rawPatterns.map((p) => String(p));
  else if (typeof rawPatterns === 'string') {
    patterns = rawPatterns
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (!patterns.length && row.domain) {
    const dom = String(row.domain).replace(/^www\./i, '');
    patterns = [dom, `www.${dom}`];
  }
  if (!patterns.length && /\.linkedin\.com/i.test(location.hostname || '')) {
    patterns = ['linkedin.com', 'www.linkedin.com'];
  }
  let searchTags = row.search_tags || row.intent_keywords || row.keywords;
  if (searchTags == null || (Array.isArray(searchTags) && searchTags.length === 0)) {
    searchTags = Array.isArray(row.labels) ? row.labels : [];
  }
  const intentNm = row.intent_name || row.intentName || '';
  const hf =
    row.high_fragility === true ||
    row.highFragility === true ||
    row.path_fragility === 'high' ||
    row.fragility_tier === 'high' ||
    inferHighFragilityFromIntentLabel(intentNm || row.name);
  return {
    id: String(row.id || row.slug || row.path_key || row.name || `glass-path-${Date.now()}`),
    name: row.name || row.title || row.intent_label || row.intent || intentNm || 'Guide',
    description: row.description || row.intent || row.summary || '',
    intent: row.intent || row.intent_label || intentNm || '',
    intent_name: intentNm,
    intentName: intentNm,
    homeUrl: row.home_url || row.homeUrl || '',
    search_tags: Array.isArray(searchTags) ? searchTags : [],
    trigger: { urlPatterns: patterns },
    steps,
    highFragility: hf,
    _vaultSource: true,
  };
}

function vaultLinkedInSliceReadSession() {
  try {
    const raw = sessionStorage.getItem(GL_VAULT_LINKEDIN_SLICE_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (!o || !Array.isArray(o.workflows)) return null;
    return o.workflows;
  } catch (_) {
    return null;
  }
}

function vaultLinkedInSliceWriteSession(workflows) {
  try {
    sessionStorage.setItem(
      GL_VAULT_LINKEDIN_SLICE_KEY,
      JSON.stringify({ workflows, cachedAt: Date.now() })
    );
  } catch (_) {
    /* quota / private mode */
  }
}

function requestGlassPathsLinkedInSlice() {
  return new Promise((resolve) => {
    if (!isContextValid()) {
      resolve({ ok: false, workflows: [] });
      return;
    }
    chrome.runtime.sendMessage({ type: 'GL_VAULT_GLASS_PATHS' }, (response) => {
      if (chrome.runtime.lastError) {
        noteChromeCallbackError('GL_VAULT_GLASS_PATHS');
        resolve({ ok: false, workflows: [] });
        return;
      }
      const rows = response?.rows;
      if (!response?.ok || !Array.isArray(rows)) {
        resolve({ ok: false, workflows: [] });
        return;
      }
      const workflows = rows.map(normalizeVaultGlassPathRow).filter(Boolean);
      resolve({ ok: true, workflows });
    });
  });
}

function requestGovernmentVaultSlice(domainKey) {
  return new Promise((resolve) => {
    if (!isContextValid()) {
      resolve({ ok: false, workflows: [] });
      return;
    }
    chrome.runtime.sendMessage(
      { type: 'GL_VAULT_GLASS_PATHS', domain: String(domainKey || '').replace(/^www\./i, '') },
      (response) => {
        if (chrome.runtime.lastError) {
          noteChromeCallbackError('GL_VAULT_GLASS_PATHS.gov');
          resolve({ ok: false, workflows: [] });
          return;
        }
        const rows = response?.rows;
        if (!response?.ok || !Array.isArray(rows)) {
          resolve({ ok: false, workflows: [] });
          return;
        }
        const workflows = rows.map(normalizeVaultGlassPathRow).filter(Boolean);
        resolve({ ok: true, workflows });
      }
    );
  });
}

function tokenSetForVaultFuzzy(str) {
  return new Set(
    String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 1)
  );
}

function vaultIntentFuzzyScore(query, wf) {
  const q = tokenSetForVaultFuzzy(query);
  if (!q.size) return 0;
  const intentNm = String(wf.intent_name || wf.intentName || '').trim();
  const tagStr = Array.isArray(wf.search_tags) ? wf.search_tags.join(' ') : '';
  const corpus = tokenSetForVaultFuzzy(
    [intentNm, wf.name, wf.description, wf.intent, tagStr].filter(Boolean).join(' ')
  );
  let inter = 0;
  for (const t of q) {
    if (corpus.has(t)) inter++;
  }
  const sum = corpus.size + q.size;
  const dice = sum ? (2 * inter) / sum : 0;
  const ql = query.toLowerCase().trim();
  const inl = intentNm.toLowerCase();
  const n = (wf.name || '').toLowerCase();
  const d = (wf.description || '').toLowerCase();
  if (ql.length >= 2) {
    if (inl && (inl.includes(ql) || ql.includes(inl))) return Math.max(dice, 0.78);
    if (n && (n.includes(ql) || ql.includes(n))) return Math.max(dice, 0.62);
    if (d && d.includes(ql)) return Math.max(dice, 0.45);
  }
  if (ql.length >= 8) {
    const wantsExportContacts =
      /\bexport\b/.test(ql) && /\b(contact|connections?|network)\b/.test(ql);
    if (wantsExportContacts) {
      const hay = `${intentNm} ${n} ${d} ${tagStr}`.toLowerCase();
      if (/\bexport\b/.test(hay) && /\b(contact|connections?|network|csv|archive|data)\b/.test(hay)) {
        return Math.max(dice, 0.74);
      }
    }
  }
  return dice;
}

function intentWantsLinkedInContactExport(query) {
  const ql = String(query || '').toLowerCase().trim();
  if (ql.length < 6) return false;
  return /\bexport\b/.test(ql) && /\b(contact|connections?|network)\b/.test(ql);
}

/** User asked for Connections / CSV / My Network export — not the default full archive. */
function intentPrefersLinkedInConnectionsCsvExport(query) {
  const s = String(query || '').toLowerCase();
  if (!/\bexport\b/.test(s)) return false;
  return (
    /\bcsv\b/.test(s) ||
    /\bconnections?\s+list\b/.test(s) ||
    /\bmy\s+network\b/.test(s) ||
    /\bsynced\b/.test(s) ||
    /\bfrom\s+connections?\b/.test(s) ||
    /\bconnections?\s+only\b/.test(s)
  );
}

function linkedInExportDefaultsToDataArchiveIntent(query) {
  return intentWantsLinkedInContactExport(query) && !intentPrefersLinkedInConnectionsCsvExport(query);
}

function vaultHayForLinkedInGoldenPick(wf) {
  const intentNm = String(wf.intent_name || wf.intentName || '').trim();
  const tagStr = Array.isArray(wf.search_tags) ? wf.search_tags.join(' ') : '';
  return `${intentNm} ${wf.name || ''} ${wf.description || ''} ${wf.intent || ''} ${tagStr}`.toLowerCase();
}

/** glass_paths row copy mentions exporting contacts / connections (not generic “export post”). */
function vaultGlassPathLooksLikeContactExport(wf) {
  const hay = vaultHayForLinkedInGoldenPick(wf);
  if (!/\bexport\b/.test(hay)) return false;
  return /\bcontact|connections?|csv|network|connection|download\b/.test(hay);
}

/** Settings → Data privacy → Download my data (full account archive including connections). */
function vaultGlassPathLooksLikeLinkedInDataArchive(wf) {
  const hay = vaultHayForLinkedInGoldenPick(wf);
  return /\bdata\s+privacy\b|download\s+my\s+data|download-my-data|mypreferences\/d\/|get\s+a\s+copy\b|data\s+archive\b|\bgdpr\b/i.test(
    hay
  );
}

/** My Network / Connections / synced / CSV-style export (not the default archive path). */
function vaultGlassPathLooksLikeLinkedInConnectionsExport(wf) {
  const hay = vaultHayForLinkedInGoldenPick(wf);
  if (!/\bexport\b/.test(hay)) return false;
  return (
    /\binvite-connect|\/connections\b|synced\s+contact|manage\s+synced|export\s+connections\b/i.test(hay) ||
    (/\bcsv\b/.test(hay) && /\bconnections?\b/.test(hay))
  );
}

function vaultPickLinkedInGoldenByFilter(query, list, filterFn, minScore) {
  if (!Array.isArray(list) || !list.length || typeof filterFn !== 'function') return null;
  let best = null;
  let bestScore = 0;
  for (const wf of list) {
    if (!wf || !filterFn(wf)) continue;
    const s = vaultIntentFuzzyScore(query, wf);
    if (s > bestScore) {
      bestScore = s;
      best = wf;
    }
  }
  if (best && bestScore >= minScore) return { workflow: best, score: bestScore };
  return null;
}

/**
 * Prefer a demo_ready row for the account data archive path (generic “export contacts”).
 */
function vaultPickLinkedInDataArchiveGoldenWorkflow(query, list) {
  if (!linkedInExportDefaultsToDataArchiveIntent(query) || !Array.isArray(list) || !list.length) {
    return null;
  }
  return vaultPickLinkedInGoldenByFilter(query, list, vaultGlassPathLooksLikeLinkedInDataArchive, 0.16);
}

/**
 * Prefer Connections / CSV export row when the user asked for that flow explicitly.
 */
function vaultPickLinkedInConnectionsExportGoldenWorkflow(query, list) {
  if (!intentWantsLinkedInContactExport(query) || !Array.isArray(list) || !list.length) return null;
  if (!intentPrefersLinkedInConnectionsCsvExport(query)) return null;
  return vaultPickLinkedInGoldenByFilter(
    query,
    list,
    vaultGlassPathLooksLikeLinkedInConnectionsExport,
    0.18
  );
}

/**
 * Legacy bucket: any contact-export row (archive or connections). Used only as fallback.
 */
function vaultPickLinkedInExportGoldenWorkflowAny(query, list) {
  if (!intentWantsLinkedInContactExport(query) || !Array.isArray(list) || !list.length) return null;
  return vaultPickLinkedInGoldenByFilter(query, list, vaultGlassPathLooksLikeContactExport, 0.18);
}

/** Ordered: archive first for generic export, else connections-only golden, else any export row. */
function vaultPickLinkedInExportGoldenWorkflow(query, list) {
  if (!intentWantsLinkedInContactExport(query) || !Array.isArray(list) || !list.length) return null;
  if (linkedInExportDefaultsToDataArchiveIntent(query)) {
    const arch = vaultPickLinkedInDataArchiveGoldenWorkflow(query, list);
    if (arch) return arch;
    const conn = vaultPickLinkedInConnectionsExportGoldenWorkflow(query, list);
    if (conn) return conn;
    return vaultPickLinkedInExportGoldenWorkflowAny(query, list);
  }
  const connFirst = vaultPickLinkedInConnectionsExportGoldenWorkflow(query, list);
  if (connFirst) return connFirst;
  const arch = vaultPickLinkedInDataArchiveGoldenWorkflow(query, list);
  if (arch) return arch;
  return vaultPickLinkedInExportGoldenWorkflowAny(query, list);
}

function vaultFuzzyPickBestWorkflow(query, list) {
  let best = null;
  let bestScore = 0;
  for (const wf of list) {
    const s = vaultIntentFuzzyScore(query, wf);
    if (s > bestScore) {
      bestScore = s;
      best = wf;
    }
  }
  if (bestScore < 0.12) return null;
  return { workflow: best, score: bestScore };
}

function workflowToRoadmapStepsFromVault(wf) {
  const raw = wf?.steps;
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (let i = 0; i < raw.length && out.length < 5; i++) {
    const st = raw[i];
    if (st?.actionType === 'done') continue;
    const text = String(st.instruction || st.text || st.semanticHint || `Step ${out.length + 1}`)
      .trim()
      .replace(/\*\*/g, '')
      .slice(0, 280);
    const cssSelector = String(st.selector || st.cssSelector || '').trim();
    if (!text && !cssSelector) continue;
    out.push({
      text: text || `Step ${out.length + 1}`,
      cssSelector,
      education: !!(st.education || isEducationReadStep(st)),
    });
  }
  return out;
}

/** Intent Snap — roadmap checklist + green rim (◈ diamond glow host) + first-step spotlight when possible. */
function setupUniversalRoadmapFromVaultWorkflow(wf, queryLabel, options = {}) {
  const hideUniversalBar = !!options.hideUniversalBar;
  const openSidebar = options.openSidebar !== false;
  const steps = workflowToRoadmapStepsFromVault(wf);
  if (!steps.length) {
    clearUniversalRoadmapState();
    clearSolveLatencyMarkIfPending();
    return false;
  }
  const intent = String(
    queryLabel || wf.intent_name || wf.intentName || wf.name || wf.intent || ''
  ).slice(0, 500);
  glActiveRoadmap = {
    steps,
    currentIndex: 0,
    active: true,
    intent,
    vaultPathId: wf._vaultSource ? String(wf.id || '').slice(0, 200) : '',
  };
  if (wf._vaultSource) glMiracleRunStartedAt = Date.now();
  renderRoadmapChecklistDom();
  expandIndustrialMainUi();
  activateGreenRim();
  const panel = getChatIsland();
  if (openSidebar) {
    if (panel) setGlassSidebarActive(true);
    getGlEl('gl-ghost-anchor')?.classList.add('gl-hidden');
  }
  if (hideUniversalBar) hideUniversalIntentUi();
  else {
    getGlEl('gl-universal-bar')?.classList.remove('gl-hidden');
    syncIndustrialMainUiLayout();
  }
  slamGlassLayerHostToFront();
  void persistUniversalRoadmapState();
  glLastRoadmapWasVaultSnap = true;
  const pseudo = {
    roadmapSteps: steps.map((s) => ({
      text: s.text,
      cssSelector: s.cssSelector,
      education: s.education,
    })),
    cssSelector: steps[0]?.cssSelector || '',
    educationHighlightSelector: '',
    intentKind: 'page',
  };
  universalApplyFirstSpotlight(pseudo);
  setInstruction(intent ? `Vault path: ${intent.slice(0, 120)}` : 'Vault library path');
  setHint(
    hideUniversalBar
      ? 'Verified Golden Path — follow the roadmap; highlights update as you go.'
      : `Roadmap locked — follow highlights or tap ${GL_PRIMARY_CTA_LABEL} to run the full guide.`
  );
  logTelemetry('vault_intent_snap_roadmap', {
    id: wf.id,
    intent_name: wf.intent_name || wf.intentName,
    scorePreview: queryLabel,
    goldenPathNoSolve: hideUniversalBar,
  });
  recordSolveToRoadmapLatency('vault_roadmap');
  ensureUniversalRoadmapSpotlightObserver();
  scheduleUniversalRoadmapNavRetries();
  return true;
}

function scheduleVaultSearchSnapHint(raw) {
  if (!isLinkedInHostname()) {
    glVaultSearchSnapWorkflow = null;
    return;
  }
  if (!glVaultLibraryWorkflows.length) return;
  if (glVaultSearchSnapDebounce) clearTimeout(glVaultSearchSnapDebounce);
  glVaultSearchSnapDebounce = setTimeout(() => {
    glVaultSearchSnapDebounce = null;
    const q = String(raw || '').trim();
    if (q.length < 2) {
      glVaultSearchSnapWorkflow = null;
      if (glLastRoadmapWasVaultSnap) {
        clearUniversalRoadmapState();
        deactivateGreenRim();
      }
      return;
    }
    const pick = vaultFuzzyPickBestWorkflow(q, glVaultLibraryWorkflows);
    if (pick && pick.score >= 0.16) {
      glVaultSearchSnapWorkflow = pick.workflow;
      setupUniversalRoadmapFromVaultWorkflow(pick.workflow, q);
      logTelemetry('vault_intent_snap', {
        name: pick.workflow.name,
        intent_name: pick.workflow.intent_name || pick.workflow.intentName,
        score: pick.score,
      });
    } else {
      glVaultSearchSnapWorkflow = null;
    }
  }, 100);
}

async function loadWorkflows() {
  let local = [];
  const url = getWorkflowsAssetUrl();
  if (url) {
    try {
      const res = await fetch(url);
      const data = await res.json();
      local = data.workflows || [];
    } catch (_) {}
  }

  glVaultLibraryWorkflows = [];

  if (isLinkedInHostname()) {
    const cached = vaultLinkedInSliceReadSession();
    if (cached && cached.length > 0) {
      glVaultLibraryWorkflows = cached;
      syncDomainAtlasFromVaultLibraryIfEmpty();
      refreshVaultIntentSuggestionChips();
      return cached;
    }

    const vault = await requestGlassPathsLinkedInSlice();
    if (vault.ok && vault.workflows.length > 0) {
      glVaultLibraryWorkflows = vault.workflows;
      vaultLinkedInSliceWriteSession(vault.workflows);
      syncDomainAtlasFromVaultLibraryIfEmpty();
      refreshVaultIntentSuggestionChips();
      return vault.workflows;
    }
    refreshVaultIntentSuggestionChips();
    return local;
  }

  if (isStudentAidHostname()) {
    const heroVault = await requestGovernmentVaultSlice('studentaid.gov');
    if (heroVault.ok && heroVault.workflows.length > 0) {
      glVaultLibraryWorkflows = heroVault.workflows;
      glHeroAtlas = {
        vaultKey: 'studentaid.gov',
        workflows: heroVault.workflows,
        loadedAt: Date.now(),
      };
      refreshVaultIntentSuggestionChips();
      return heroVault.workflows;
    }
    refreshVaultIntentSuggestionChips();
    return local;
  }

  const govDom = getGovernmentVaultDomain();
  if (govDom) {
    const govVault = await requestGovernmentVaultSlice(govDom);
    if (govVault.ok && govVault.workflows.length > 0) {
      glVaultLibraryWorkflows = govVault.workflows;
      syncDomainAtlasFromVaultLibraryIfEmpty();
      refreshVaultIntentSuggestionChips();
      return govVault.workflows;
    }
  }

  refreshVaultIntentSuggestionChips();
  return local;
}

// ─────────────────────────────────────────────
// 2. MATCH WORKFLOW TO CURRENT PAGE
// ─────────────────────────────────────────────

function getWorkflowUrlPatterns(wf) {
  const t = wf?.trigger;
  if (!t) return [];
  return t.urlPatterns || (t.urlPattern ? [t.urlPattern] : []);
}

/** Strongest vault URL match: exact / path-prefix / longest pattern — IRS & USPTO Golden Path. */
function matchGoldenPathWorkflow(workflows) {
  const url = window.location.href;
  let pathQ = '';
  try {
    const u = new URL(url);
    pathQ = u.pathname + u.search;
  } catch (_) {
    pathQ = '';
  }
  let best = null;
  let bestScore = -1;
  for (const wf of workflows) {
    for (const p of getWorkflowUrlPatterns(wf)) {
      const pat = String(p || '').trim();
      if (!pat) continue;
      if (!url.includes(pat)) continue;
      let score = pat.length;
      if (url === pat) score += 100000;
      else if (pathQ && pathQ === pat) score += 50000;
      else if (
        pathQ &&
        pathQ.startsWith(pat) &&
        (pathQ.length === pat.length || pathQ[pat.length] === '/' || pathQ[pat.length] === '?')
      ) {
        score += 25000;
      }
      if (score > bestScore) {
        bestScore = score;
        best = wf;
      }
    }
  }
  return best;
}

function matchWorkflow(workflows) {
  const url = window.location.href;
  return workflows.find(wf => {
    const patterns = getWorkflowUrlPatterns(wf);
    return patterns.some(p => url.includes(p));
  }) || null;
}

function matchWorkflowForCurrentPage(workflows) {
  if (isGovernmentVaultHost()) return matchGoldenPathWorkflow(workflows);
  if (isStudentAidHostname()) return matchGoldenPathWorkflow(workflows);
  return matchWorkflow(workflows);
}

// ─────────────────────────────────────────────
// 3. SHADOW DOM SETUP
// ─────────────────────────────────────────────

let shadowRoot = null;
let hostEl     = null;
/** While spotlight is visible, re-append host when pages add same-z siblings after it (LinkedIn nav dropdowns). */
let glHostStackingGuardObs = null;
/** Light-DOM popover ring — paints in the browser top layer above in-page max-z overlays (menus). */
let glSpotlightTopLayerEl = null;

/**
 * True only when the event target is inside the Glass Layer open shadow tree (not the light-DOM host).
 * Gates stopPropagation so parent-site inputs (Gemini, X, Grok) stay unimpeded.
 */
function eventTargetIsInsideGlassLayerShadow(e) {
  if (!e || shadowRoot == null) return false;
  const t = e.target;
  if (t == null || typeof Node === 'undefined') return false;
  try {
    if (!(t instanceof Node)) return false;
  } catch (_) {
    return false;
  }
  try {
    if (typeof shadowRoot.contains === 'function' && shadowRoot.contains(t)) return true;
  } catch (_) {}
  try {
    const r = t.getRootNode && t.getRootNode();
    if (r === shadowRoot) return true;
  } catch (_) {}
  try {
    if (typeof e.composedPath === 'function') {
      const path = e.composedPath();
      for (let i = 0; path && i < path.length; i++) {
        if (path[i] === shadowRoot) return true;
      }
    }
  } catch (_) {}
  return false;
}

/**
 * Humble (◈): host stays pointer-events none; only the ghost anchor (and active sidebar) may receive hits.
 * Sidebar open: drop inline pointer-events on island so crit CSS + .gl-sidebar--active apply.
 */
function syncGlassLayerHostPointerEvents() {
  if (!hostEl) return;
  ensureGlassLayerHostStackCss();
  hostEl.style.setProperty('pointer-events', 'none', 'important');
  const collapsed = hostEl.classList.contains('glass-layer-host--sentinel-collapsed');
  const sidebarOpen = isGlassSidebarActive();
  const island = getChatIsland();
  const anchor = getGlEl('gl-ghost-anchor');
  if (island) {
    if (sidebarOpen) {
      island.style.removeProperty('pointer-events');
    } else {
      island.style.setProperty('pointer-events', 'none', 'important');
    }
  }
  if (anchor) {
    if (collapsed && !sidebarOpen && !anchor.classList.contains('gl-hidden')) {
      anchor.style.setProperty('pointer-events', 'auto', 'important');
    } else {
      anchor.style.removeProperty('pointer-events');
    }
  }
}

function ensureGlassLayerHostStackCss() {
  let s = document.getElementById('glass-layer-host-stack');
  if (!s) {
    s = document.createElement('style');
    s.id = 'glass-layer-host-stack';
    (document.head || document.documentElement).appendChild(s);
  }
  /* Layer Piercer v3.1.2 — light-DOM host must sit above page stacking contexts */
  s.textContent =
    '#glass-layer-host{' +
    'position:fixed!important;top:0!important;left:0!important;' +
    'width:100vw!important;height:100vh!important;' +
    'isolation:isolate!important;z-index:2147483647!important;' +
    'pointer-events:none!important;' +
    /* Do not inherit page custom @font-face (broken data: URLs on some gov/exchange sites spam console). */
    'font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif!important;}' +
    '#glass-layer-host.glass-layer-host--sentinel-collapsed{pointer-events:none!important;}';
}

/** Light-DOM shadow host: always full viewport; clicks pass through to the page except UI. */
function createViewportHost(options = {}) {
  ensureGlassLayerHostStackCss();
  const el = document.createElement('div');
  el.id = 'glass-layer-host';
  el.dataset.glHostMode = options.mode === 'gate' ? 'gate' : 'panel';

  el.style.setProperty('position', 'fixed', 'important');
  el.style.setProperty('top', '0', 'important');
  el.style.setProperty('left', '0', 'important');
  el.style.setProperty('width', '100vw', 'important');
  el.style.setProperty('height', '100vh', 'important');
  el.style.setProperty('resize', 'none', 'important');
  el.style.setProperty('overflow', 'visible', 'important');
  el.style.setProperty('pointer-events', 'none', 'important');
  el.style.setProperty('display', 'block', 'important');
  el.style.setProperty('opacity', '1', 'important');
  el.style.setProperty('z-index', GL_HOST_Z_INDEX, 'important');
  el.style.setProperty('isolation', 'isolate', 'important');
  el.style.setProperty('box-sizing', 'border-box', 'important');

  const root = document.documentElement || document.body;
  if (root) root.appendChild(el);
  return el;
}

function ensureGlassLayerHostLastOnDocumentElement() {
  if (!hostEl || typeof document === 'undefined') return;
  try {
    const html = document.documentElement;
    if (!html || !hostEl.isConnected) return;
    if (html.lastElementChild !== hostEl) {
      html.appendChild(hostEl);
    }
  } catch (_) {
    /* ignore */
  }
}

function disconnectGlassHostStackingGuard() {
  try {
    glHostStackingGuardObs?.disconnect();
  } catch (_) {
    /* ignore */
  }
  glHostStackingGuardObs = null;
}

/**
 * Open menus often append max-z-index portals as later siblings of <html> — same z-index as our host paints in tree order.
 */
function ensureGlassHostStackingGuardActive() {
  if (!hostEl) return;
  ensureGlassLayerHostLastOnDocumentElement();
  if (glHostStackingGuardObs) return;
  const html = document.documentElement;
  if (!html) return;
  try {
    glHostStackingGuardObs = new MutationObserver(() => {
      ensureGlassLayerHostLastOnDocumentElement();
    });
    glHostStackingGuardObs.observe(html, { childList: true });
  } catch (_) {
    glHostStackingGuardObs = null;
  }
}

function hideGlSpotlightTopLayerPopover() {
  try {
    if (glSpotlightTopLayerEl && typeof glSpotlightTopLayerEl.hidePopover === 'function') {
      glSpotlightTopLayerEl.hidePopover();
    }
  } catch (_) {
    /* ignore */
  }
}

function removeGlSpotlightTopLayerPopover() {
  hideGlSpotlightTopLayerPopover();
  try {
    glSpotlightTopLayerEl?.remove();
  } catch (_) {
    /* ignore */
  }
  glSpotlightTopLayerEl = null;
}

function ensureGlSpotlightTopLayerPopoverEl() {
  if (glSpotlightTopLayerEl?.isConnected) return glSpotlightTopLayerEl;
  if (typeof document === 'undefined') return null;
  if (typeof HTMLElement === 'undefined' || typeof HTMLElement.prototype.showPopover !== 'function') {
    return null;
  }
  const el = document.createElement('div');
  el.id = 'gl-spotlight-toplayer';
  el.setAttribute('popover', 'manual');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText =
    'position:fixed;box-sizing:border-box;pointer-events:none;padding:0;margin:0;background:transparent;' +
    'border:3px solid #00b4d8;border-radius:8px;' +
    'box-shadow:0 0 0 4px rgba(0,180,216,0.35),0 0 22px rgba(0,180,216,0.55)';
  document.documentElement.appendChild(el);
  glSpotlightTopLayerEl = el;
  return el;
}

function slamGlassLayerHostToFront() {
  if (!hostEl) return;
  ensureGlassLayerHostStackCss();
  ensureGlassLayerHostLastOnDocumentElement();
  forceObsidianGlassHostLayout(hostEl);
  hostEl.style.setProperty('display', 'block', 'important');
  hostEl.style.setProperty('opacity', '1', 'important');
  hostEl.style.setProperty('isolation', 'isolate', 'important');
  syncGlassLayerHostPointerEvents();
}

function forceObsidianGlassHostLayout(el) {
  if (!el) return;
  el.style.setProperty('position', 'fixed', 'important');
  el.style.setProperty('top', '0', 'important');
  el.style.setProperty('left', '0', 'important');
  el.style.setProperty('width', '100vw', 'important');
  el.style.setProperty('height', '100vh', 'important');
  el.style.setProperty('z-index', GL_HOST_Z_INDEX, 'important');
  el.style.setProperty('pointer-events', 'none', 'important');
}

function glassLayerIsStandardClipboardShortcut(e) {
  if (!e || typeof e !== 'object') return false;
  if (e.ctrlKey || e.metaKey) {
    if (/^[cvxaCVXA]$/.test(e.key)) return true;
    const c = e.code || '';
    if (c === 'KeyC' || c === 'KeyV' || c === 'KeyX' || c === 'KeyA') return true;
  }
  return e.shiftKey && e.key === 'Insert';
}

function glassLayerKeyEventTargetsEditableField(e) {
  const t = e && e.target;
  if (!t || typeof t !== 'object') return false;
  if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return true;
  if (t.isContentEditable) return true;
  if (typeof t.getAttribute === 'function' && t.getAttribute('role') === 'textbox') return true;
  if (t instanceof HTMLPreElement && t.hasAttribute('tabindex')) return true;
  return false;
}

/** Capture on shadow root: block bleed to host except clipboard + real text fields (so Ctrl+C/V work). */
function bindGlassLayerShadowKeyIsolation(sr) {
  if (!sr || sr._glKeyIsolationBound) return;
  sr._glKeyIsolationBound = true;
  const stopBleed = (e) => {
    if (!eventTargetIsInsideGlassLayerShadow(e)) return;
    if (glassLayerIsStandardClipboardShortcut(e) || glassLayerKeyEventTargetsEditableField(e)) return;
    e.stopPropagation();
  };
  sr.addEventListener('keydown', stopBleed, true);
  sr.addEventListener('keyup', stopBleed, true);
}

async function buildConnectGateShadow() {
  if (shadowRoot?.getElementById('gl-connect-gate-only')) return;

  await sleep(isGovernmentVaultHost() ? GL_HOST_INJECT_DELAY_GOV_MS : GL_HOST_INJECT_DELAY_MS);
  if (!isContextValid()) return;

  if (hostEl) {
    hostEl.remove();
    hostEl = null;
    shadowRoot = null;
  }

  hostEl = createViewportHost({ mode: 'gate' });
  forceObsidianGlassHostLayout(hostEl);
  shadowRoot = hostEl.attachShadow({ mode: 'open' });

  const cssHref = getExtensionStylesheetUrl();
  if (!cssHref) {
    hostEl.remove();
    hostEl = null;
    shadowRoot = null;
    return;
  }
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = cssHref;
  shadowRoot.appendChild(link);

  const gate = document.createElement('div');
  gate.id = 'gl-connect-gate-only';
  gate.setAttribute('role', 'dialog');
  gate.setAttribute('aria-labelledby', 'gl-gate-title');
  gate.innerHTML = `
    <div class="gl-connect-card gl-connect-gate-card">
      <div class="gl-connect-glow" aria-hidden="true"></div>
      <div class="gl-connect-icon" aria-hidden="true">🧠</div>
      <h2 class="gl-connect-title" id="gl-gate-title">Connect Your Brain</h2>
      <p class="gl-connect-lead">Your Neural Link is not set. Add an OpenRouter API key to activate Glass Layer on this page.</p>
      <p class="gl-connect-steps">Glass Layer toolbar icon → <strong>⚙ Settings</strong> → paste key → Save.</p>
    </div>
  `;
  shadowRoot.appendChild(gate);
  bindGlassLayerShadowKeyIsolation(shadowRoot);
  syncGlassLayerHostPointerEvents();
}

async function buildShadowDOM() {
  if (shadowRoot?.getElementById('gl-chatbox')) return;

  await sleep(isGovernmentVaultHost() ? GL_HOST_INJECT_DELAY_GOV_MS : GL_HOST_INJECT_DELAY_MS);
  if (!isContextValid()) return;

  if (hostEl) {
    hostEl.remove();
    hostEl = null;
    shadowRoot = null;
  }

  hostEl = createViewportHost({ mode: 'panel' });
  forceObsidianGlassHostLayout(hostEl);
  shadowRoot = hostEl.attachShadow({ mode: 'open' });

  const rim = document.createElement('div');
  rim.id = 'gl-viewport-rim';
  rim.classList.add('gl-hidden');
  rim.style.display = 'block';
  shadowRoot.appendChild(rim);

  const cssHref = getExtensionStylesheetUrl();
  if (!cssHref) {
    hostEl.remove();
    hostEl = null;
    shadowRoot = null;
    return;
  }
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = cssHref;
  shadowRoot.appendChild(link);

  const critIsland = document.createElement('style');
  critIsland.id = 'gl-glass-unbound-island';
  critIsland.textContent =
    '#gl-chat-island{opacity:0!important;pointer-events:none!important;visibility:hidden!important;}' +
    '#gl-chat-island:not(.gl-sidebar--active) *{pointer-events:none!important;}' +
    '#gl-chat-island.gl-sidebar--active{opacity:1!important;pointer-events:auto!important;visibility:visible!important;}' +
    '#gl-ghost-anchor:not(.gl-hidden){pointer-events:auto!important;}' +
    /* Spotlight must not depend on async <link styles.css>; otherwise ring is invisible until load. */
    '#gl-spotlight{position:fixed!important;z-index:2147483647!important;pointer-events:none!important;box-sizing:border-box!important;' +
    'border:3px solid #00b4d8!important;border-radius:8px!important;' +
    'box-shadow:0 0 0 4px rgba(0,180,216,0.35),0 0 22px rgba(0,180,216,0.55)!important;opacity:1!important;}' +
    '#gl-spotlight.gl-hidden{opacity:0!important;}' +
    '#gl-spotlight.gl-spotlight--education{border-color:#8A2BE2!important;' +
    'box-shadow:0 0 0 5px rgba(138,43,226,0.22),0 0 28px rgba(138,43,226,0.45)!important;}';
  shadowRoot.appendChild(critIsland);

  const anchor = document.createElement('button');
  anchor.type = 'button';
  anchor.id = 'gl-ghost-anchor';
  anchor.classList.add('gl-hidden');
  anchor.setAttribute('aria-label', 'Open Glass Layer');
  anchor.innerHTML =
    '<span class="gl-ghost-anchor-diamond" aria-hidden="true">◈</span>';
  shadowRoot.appendChild(anchor);

  const hints = await fetchSteadyGlassHintsBeforeIsland();
  ghostPauseUntil = hints.ghostPauseUntil;

  const islandNode = buildChatBox();
  shadowRoot.appendChild(islandNode);
  await applyGlassUnboundIslandFromHints(hints);
  /* Spotlight after island in DOM; styles: #gl-spotlight 2147483647 vs #gl-chat-island 2147483646. */
  const spotlight = document.createElement('div');
  spotlight.id = 'gl-spotlight';
  spotlight.classList.add('gl-hidden');
  shadowRoot.appendChild(spotlight);
  bindGlassLayerShadowKeyIsolation(shadowRoot);
  syncGlassVersionUi();
  syncGatedVisionRimClass();
  syncGlassLayerHostPointerEvents();
}

// ─────────────────────────────────────────────
// 4. BUILD CHAT BOX HTML
// ─────────────────────────────────────────────

function buildChatBox() {
  const island = document.createElement('div');
  island.id = 'gl-chat-island';

  const box = document.createElement('div');
  box.id = 'gl-chatbox';
  box.innerHTML = `
    <div class="gl-cc-toolbar" id="gl-cc-toolbar">
      <div class="gl-cc-toolbar-left">
        <div id="gl-logo-dot" class="gl-neural-center-badge" aria-hidden="true">
          <span class="gl-neural-center-diamond">◈</span>
        </div>
        <span id="gl-title">Glass Layer</span>
      </div>
      <div id="gl-header-actions">
        <div id="gl-font-scale-toggle" class="gl-font-scale-toggle" role="group" aria-label="Text size">
          <button type="button" id="gl-font-a" class="gl-font-scale-btn" title="Standard text (14px)">A</button>
          <button type="button" id="gl-font-a-plus" class="gl-font-scale-btn" title="Larger text (18px)">A+</button>
        </div>
        <button type="button" id="gl-theater-btn" class="gl-theater-btn" title="Theater mode — wider panel" aria-pressed="false"><span class="gl-theater-icon" aria-hidden="true">&#91;&#93;</span></button>
        <button type="button" id="gl-neural-vision-btn" class="gl-neural-vision-btn gl-neural-vision-btn--advanced" title="Advanced: page text only — no screenshot to the Brain (privacy). Leave off for default help." aria-pressed="false" aria-label="DOM only — no screenshot"><span aria-hidden="true">📝</span></button>
        <div id="gl-pause-wrap">
          <button type="button" id="gl-pause-btn" title="Pause Glass — timed pause">Pause ▾</button>
          <div id="gl-pause-menu" class="gl-hidden">
            <button type="button" class="gl-pause-option" data-pause="15m">15 min</button>
            <button type="button" class="gl-pause-option" data-pause="1h">1 hour</button>
            <button type="button" class="gl-pause-option" data-pause="forever">Until I resume</button>
          </div>
        </div>
        <button id="gl-reset-btn" title="Reset — restart from Step 1">↺</button>
        <button id="gl-close-btn" title="Dismiss">✕</button>
      </div>
    </div>
    <div id="gl-body">
      <div id="gl-main-ui">
        <div id="gl-gated-vision-onboarding" class="gl-gated-vision-onboarding gl-hidden" role="region" aria-label="Glass Layer welcome">
          <p class="gl-gvo-lead">Glass Layer keeps page reading off until you choose.</p>
          <button type="button" id="gl-gvo-reveal" class="gl-btn-primary gl-gvo-reveal">Reveal the Glass Layer</button>
          <p class="gl-gvo-tos-wrap">
            <a id="gl-gvo-tos" class="gl-gvo-tos" href="#" target="_blank" rel="noopener noreferrer">Terms of Service</a>
          </p>
        </div>
        <div id="gl-step-counter"></div>
        <div id="gl-waze-recalc-status" class="gl-waze-recalc-status gl-hidden" role="status" aria-live="polite">Recalculating Path…</div>
        <div id="gl-roadmap-panel" class="gl-roadmap-panel gl-hidden" aria-label="Strategic roadmap"></div>
        <div id="gl-chat-history" class="gl-chat-history" aria-label="Chat history">
          <div id="gl-chat-messages" class="gl-chat-messages"></div>
        </div>
        <div id="gl-instruction"></div>
        <div id="gl-hint"></div>
        <div id="gl-warning">Could not find the target element. Try scrolling or wait a moment.</div>
        <div id="gl-actions"></div>
        <div id="gl-universal-bar" class="gl-hidden" aria-label="Universal intent">
          <label class="gl-uni-label" for="gl-universal-intent-input">Intent</label>
          <span id="gl-sentinel-match-badge" class="gl-sentinel-match-badge gl-hidden" role="status" aria-live="polite">◈ Sentinel Match</span>
          <input type="text" id="gl-universal-intent-input" class="gl-uni-input" placeholder="Ask a question or describe a task…" maxlength="2000" autocomplete="off" />
          <button type="button" id="gl-universal-send" class="gl-btn-primary gl-uni-send gl-solve-pill">${GL_PRIMARY_CTA_LABEL}</button>
          <div id="gl-vault-intent-chips" class="gl-vault-intent-chips gl-hidden" role="group" aria-label="Suggested tasks"></div>
        </div>
      </div>
      <div id="gl-connect-brain" class="gl-hidden" aria-hidden="true">
        <div class="gl-connect-card">
          <div class="gl-connect-glow" aria-hidden="true"></div>
          <div class="gl-connect-icon" aria-hidden="true">🧠</div>
          <h2 class="gl-connect-title">Connect Your Brain</h2>
          <p class="gl-connect-lead">Your Neural Link is not set. Add an OpenRouter API key to unlock Ghost Rail and recovery.</p>
          <p class="gl-connect-steps">Glass Layer toolbar icon → <strong>⚙ Settings</strong> → paste key → Save.</p>
          <button type="button" class="gl-connect-cta" id="gl-connect-dismiss">Continue without Brain</button>
        </div>
      </div>
      <div id="gl-version-pill" class="gl-version-pill" aria-hidden="true"></div>
    </div>
  `;

  const resizeHint = document.createElement('div');
  resizeHint.id = 'gl-resize-corner-hint';
  resizeHint.className = 'gl-resize-corner-hint';
  resizeHint.setAttribute('aria-hidden', 'true');
  resizeHint.title = 'Resize';

  island.appendChild(box);

  const neuralEye = document.createElement('button');
  neuralEye.type = 'button';
  neuralEye.id = 'gl-neural-debug-toggle';
  neuralEye.className = 'gl-neural-debug-toggle';
  neuralEye.setAttribute('aria-label', 'Neural reasoning log');
  neuralEye.setAttribute('aria-expanded', 'false');
  neuralEye.title = 'Neural debugger';
  neuralEye.innerHTML = '<span class="gl-neural-eye-mark" aria-hidden="true"></span>';
  island.appendChild(neuralEye);

  const neuralPanel = document.createElement('div');
  neuralPanel.id = 'gl-neural-debug-panel';
  neuralPanel.className = 'gl-neural-debug-panel gl-hidden';
  neuralPanel.setAttribute('aria-label', 'Reasoning log');
  neuralPanel.innerHTML =
    '<div class="gl-neural-debug-toolbar">' +
    '<div class="gl-neural-debug-title">Reasoning log</div>' +
    '<button type="button" id="gl-copy-trace-btn" class="gl-copy-trace-btn">Copy trace</button>' +
    '</div>' +
    '<pre id="gl-reasoning-log" class="gl-reasoning-log" tabindex="0"></pre>';
  island.appendChild(neuralPanel);

  island.appendChild(resizeHint);
  return island;
}

// ─────────────────────────────────────────────
// 4a. BULLETPROOF SHADOW ROOT ACCESSOR
//
//  getGlEl(id) always returns null instead of throwing when shadowRoot is
//  not yet initialised (e.g. extension reloaded mid-session, or the DOM
//  tears down before an async callback resolves).
// ─────────────────────────────────────────────

function getGlEl(id) {
  return shadowRoot?.getElementById(id) ?? null;
}

function getChatIsland() {
  return getGlEl('gl-chat-island');
}

function syncGlassVersionUi() {
  const label = `v${GL_BUILD_VERSION} ${GL_BUILD_CODENAME}`;
  const pill = getGlEl('gl-version-pill');
  if (pill) pill.textContent = label;
  const anchor = getGlEl('gl-ghost-anchor');
  if (anchor) {
    anchor.setAttribute('title', `Open Glass Layer — ${label}`);
    anchor.setAttribute('aria-label', `Open Glass Layer — ${label}`);
  }
}

/**
 * Sidebar Sea Glass strip during sniper/pivot ('sniper') or heal/recenter ('shift').
 * @param {'sniper'|'shift'} mode
 */
function showGoldenPathRecoveryStatus(mode) {
  const el = getGlEl('gl-waze-recalc-status');
  if (!el) return;
  const shift = mode === 'shift';
  el.classList.toggle('gl-waze-recalc-status--site-shift', shift);
  el.textContent = shift
    ? 'Site shift detected... re-aligning Golden Path.'
    : 'Recalculating Path…';
  el.classList.remove('gl-hidden');
}

function hideGoldenPathRecoveryStatus() {
  const el = getGlEl('gl-waze-recalc-status');
  if (!el) return;
  el.classList.add('gl-hidden');
  el.classList.remove('gl-waze-recalc-status--site-shift');
  el.textContent = 'Recalculating Path…';
}

function buildMiracleFrictionToastText() {
  const baseline = getVaultAverageFrictionMinutes();
  const minutesSaved = Math.round(baseline * GL_MANDATE2_FRICTION_REDUCTION * 10) / 10;
  const pct = Math.round(GL_MANDATE2_FRICTION_REDUCTION * 100);
  const started = glMiracleRunStartedAt || Date.now();
  const elapsedMin = Math.max(0, (Date.now() - started) / 60000);
  const runM = Math.round(elapsedMin * 10) / 10;
  return `Miracle Complete: You saved ~${minutesSaved} minutes (${pct}% friction reduction vs a typical ${baseline}m path). Your run: ~${runM}m.`;
}

function showSeaGlassMiracleToast(text) {
  const t = String(text || '').trim();
  if (!t) return;
  const box = getGlEl('gl-chatbox');
  if (!box) return;
  let el = shadowRoot?.getElementById('gl-miracle-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'gl-miracle-toast';
    el.className = 'gl-miracle-toast gl-hidden';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    box.appendChild(el);
  }
  const prev = el.dataset.glToastTimer;
  if (prev) clearTimeout(Number(prev));
  el.textContent = t;
  el.classList.remove('gl-hidden');
  const id = setTimeout(() => {
    el.classList.add('gl-hidden');
  }, 9000);
  el.dataset.glToastTimer = String(id);
}

function isGlassRimPaused() {
  return (
    isGhostMode() ||
    !!getGlEl('gl-chatbox')?.classList.contains('gl-chatbox--paused')
  );
}

/** Roadmap live or Solve/scout pulse — no idle blue rim on X/Gmail. */
function hasActiveGlassTask() {
  const box = getGlEl('gl-chatbox');
  if (
    box?.classList.contains('gl-thinking') ||
    box?.classList.contains('gl-searching')
  ) {
    return true;
  }
  return !!(
    glActiveRoadmap != null &&
    Array.isArray(glActiveRoadmap.steps) &&
    glActiveRoadmap.steps.length > 0 &&
    glActiveRoadmap.active !== false
  );
}

function hideNeuralRim() {
  const rim = getGlEl('gl-viewport-rim');
  if (!rim) return;
  rim.classList.remove('gl-rim-active', 'gl-viewport-rim--intent');
  rim.classList.add('gl-hidden');
}

function syncGatedVisionRimClass() {
  const rim = getGlEl('gl-viewport-rim');
  if (!rim) return;
  if (isGlassRimPaused() || !hasActiveGlassTask()) {
    hideNeuralRim();
    return;
  }
  rim.classList.remove('gl-hidden');
  rim.classList.add('gl-rim-active');
}

function setVisionActive(on, options = {}) {
  const next = !!on;
  if (!options.force && isVisionActive === next) {
    syncGatedVisionRimClass();
    return;
  }
  isVisionActive = next;
  try {
    window.__glassLayerIsVisionActive = next;
  } catch (_) {
    /* ignore */
  }
  syncGatedVisionRimClass();
  void storageLocalSet({ [GL_GATED_VISION_ACTIVE_KEY]: next });
}

function updateGatedVisionOnboardingVisibility(show) {
  const el = getGlEl('gl-gated-vision-onboarding');
  if (!el) return;
  el.classList.toggle('gl-hidden', !show);
  syncIndustrialMainUiLayout();
}

async function loadGatedVisionStateFromStorage() {
  if (!isContextValid()) return;
  const r = await storageLocalGet([GL_GATED_VISION_ACTIVE_KEY, GL_FIRST_RUN_KEY]);
  const storedOn =
    r[GL_GATED_VISION_ACTIVE_KEY] === true ||
    r[GL_GATED_VISION_ACTIVE_KEY] === 1 ||
    r[GL_GATED_VISION_ACTIVE_KEY] === '1';
  isVisionActive = storedOn;
  try {
    window.__glassLayerIsVisionActive = isVisionActive;
  } catch (_) {
    /* ignore */
  }
  syncGatedVisionRimClass();
  const needsOnboarding = r[GL_FIRST_RUN_KEY] !== false;
  updateGatedVisionOnboardingVisibility(needsOnboarding);
}

function onRevealGlassLayerCta() {
  void storageLocalSet({ [GL_FIRST_RUN_KEY]: false });
  setVisionActive(true, { force: true });
  updateGatedVisionOnboardingVisibility(false);
  expandIndustrialMainUi();
  if (getChatIsland()) setGlassSidebarActive(true);
  setHint(
    `Page vision is on — the Brain can use DOM Sniper on this page when you tap ${GL_PRIMARY_CTA_LABEL}.`
  );
}

function maybeEnableVisionFromIntentDeixis(value) {
  if (isVisionActive) return;
  const t = String(value || '');
  if (!GL_VISION_DEIXIS_RE.test(t)) return;
  setVisionActive(true, { force: true });
  setHint(
    `Page vision enabled — you referenced the page; the Brain will receive DOM Sniper context when you tap ${GL_PRIMARY_CTA_LABEL}.`
  );
}

function bindGatedVisionUi() {
  const tos = getGlEl('gl-gvo-tos');
  if (tos) {
    tos.href = GL_TOS_URL;
  }
  const reveal = getGlEl('gl-gvo-reveal');
  if (reveal && reveal.dataset.glGvoBound !== '1') {
    reveal.dataset.glGvoBound = '1';
    reveal.addEventListener('click', (e) => {
      if (!eventTargetIsInsideGlassLayerShadow(e)) return;
      e.stopPropagation();
      e.preventDefault();
      onRevealGlassLayerCta();
    });
  }
}

function normalizeIntentForPivot(intent) {
  return String(intent || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .slice(0, 500);
}

/** When the user changes topic (e.g. Trademarks → Patents), drop sticky UI and last-intent continuity. */
function applyUniversalIntentPivot(intent) {
  const norm = normalizeIntentForPivot(intent);
  if (glPrevUniversalIntentNorm !== null && glPrevUniversalIntentNorm !== norm) {
    const wrap = getGlEl('gl-chat-messages');
    if (wrap) wrap.innerHTML = '';
    void storageLocalRemove(GL_LAST_INTENT_KEY);
    setInstruction('');
    setHint('New topic — scanning the full page for fresh navigation targets…');
  }
}

function clearUniversalRoadmapState() {
  detachUniversalRoadmapStepClickAdvance();
  disconnectUniversalRoadmapSpotlightObserver();
  glRoadmapPersistChatUser = '';
  glRoadmapPersistChatAssistant = '';
  glLastRoadmapWasVaultSnap = false;
  glActiveRoadmap = null;
  const p = getGlEl('gl-roadmap-panel');
  if (p) {
    p.classList.add('gl-hidden');
    p.innerHTML = '';
  }
  void clearPersistedRoadmapFromStorage();
  syncObsidianMainUiRoadmapHeight();
  syncGatedVisionRimClass();
}

function resetDebugTrace(intent) {
  clearUniversalRoadmapState();
  glDebugTrace = {
    intent: String(intent || '').slice(0, 500),
    reasoning: '',
    url: location.href,
    attemptedSelectors: [],
    model: '',
    recoveryLog: [],
  };
}

function appendDebugTraceFromBrainResult(result, intent) {
  if (intent) glDebugTrace.intent = String(intent).slice(0, 500);
  glDebugTrace.url = location.href;
  if (result) {
    const r = extractBrainReasoning(result);
    if (r) glDebugTrace.reasoning = r.slice(0, 8000);
    if (result.model) glDebugTrace.model = String(result.model);
  }
}

function pushDebugAttemptedSelector(sel) {
  const s = String(sel || '').trim();
  if (!s) return;
  const arr = glDebugTrace.attemptedSelectors;
  if (arr.length >= 48) return;
  if (arr.includes(s)) return;
  arr.push(s.slice(0, 220));
}

function appendGlDebugTraceRecovery(scope, errOrMsg) {
  try {
    let message = '';
    if (errOrMsg instanceof Error) message = String(errOrMsg.message || errOrMsg);
    else message = String(errOrMsg || '');
    const entry = {
      t: new Date().toISOString(),
      scope: String(scope || '').slice(0, 64),
      message: message.slice(0, 400),
    };
    if (!Array.isArray(glDebugTrace.recoveryLog)) glDebugTrace.recoveryLog = [];
    glDebugTrace.recoveryLog.push(entry);
    if (glDebugTrace.recoveryLog.length > 32) glDebugTrace.recoveryLog.shift();
  } catch (_) {
    /* ignore */
  }
}

async function copyDebugTraceToClipboard() {
  const payload = {
    intent: glDebugTrace.intent,
    aiReasoning: glDebugTrace.reasoning,
    currentUrl: location.href,
    attemptedSelectors: [...glDebugTrace.attemptedSelectors],
    model: glDebugTrace.model,
    recoveryLog: [...(glDebugTrace.recoveryLog || [])],
    exportedAt: new Date().toISOString(),
  };
  const text = JSON.stringify(payload, null, 2);
  try {
    await navigator.clipboard.writeText(text);
    ingestNeuralReasoning('[Trace] Copied debug bundle (intent, reasoning, URL, attemptedSelectors).');
  } catch (_) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.documentElement.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand('copy');
      ta.remove();
      ingestNeuralReasoning('[Trace] Copied debug bundle (intent, reasoning, URL, attemptedSelectors).');
    } catch (e2) {
      console.warn('[Glass Layer] Copy trace failed', e2);
    }
  }
}

/** Saved workflow in progress (not on terminal done step). */
function isSavedGuideActive(saved, wf) {
  if (!wf || !saved || saved.workflowId !== wf.id) return false;
  if (typeof saved.stepIndex !== 'number' || saved.stepIndex < 0) return false;
  const st = wf.steps[saved.stepIndex];
  return !!(st && String(st.actionType || '').toLowerCase() !== 'done');
}

function isEducationReadStep(step) {
  if (!step) return false;
  const a = String(step.actionType || '').toLowerCase();
  if (a === 'read' || a === 'education') return true;
  if (step.education === true) return true;
  return String(step.stepKind || '').toLowerCase() === 'education';
}

function extractBrainReasoning(result) {
  if (!result || typeof result !== 'object') return '';
  return String(result.reasoning || result.thought || '').trim();
}

function ingestNeuralReasoning(text) {
  const pre = getGlEl('gl-reasoning-log');
  if (!pre || !text) return;
  const line = `[${new Date().toLocaleTimeString()}] ${String(text).trim()}\n`;
  pre.textContent = (pre.textContent || '') + line;
  pre.scrollTop = pre.scrollHeight;
}

function glSafeObserverRun(scope, fn) {
  try {
    fn();
  } catch (e) {
    const msg = e && e.message != null ? String(e.message) : String(e);
    appendGlDebugTraceRecovery(scope, e);
    try {
      ingestNeuralReasoning(`[Sentinel Recovery] ${scope}: ${msg.slice(0, 280)}`);
    } catch (_) {
      /* ignore */
    }
    if (scope === 'SPA navigation') {
      try {
        spaObserver?.disconnect();
      } catch (_) {}
      spaBodyObserverAttached = false;
      try {
        ensureSpaObserverOnBody();
      } catch (_) {}
    } else if (scope === 'watchForElement') {
      try {
        if (mutationObserver) {
          mutationObserver.disconnect();
          mutationObserver = null;
        }
      } catch (_) {}
      try {
        glWatchElementObserverReconnect?.();
      } catch (e2) {
        appendGlDebugTraceRecovery('watchForElement(reconnect)', e2);
      }
    }
  }
}

function beginSolveLatencyMark() {
  glSolveToRoadmapT0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  glSolveAwaitingRoadmap = true;
}

function recordSolveToRoadmapLatency(source) {
  if (!glSolveAwaitingRoadmap || glSolveToRoadmapT0 <= 0) return;
  glSolveAwaitingRoadmap = false;
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const ms = t1 - glSolveToRoadmapT0;
  glSolveToRoadmapT0 = 0;
  ingestNeuralReasoning(`[Solve→Roadmap] ${ms.toFixed(0)}ms (${source})`);
  if (ms > GL_SOLVE_ROADMAP_FRICTION_MS) {
    try {
      logTelemetry('high_friction_path', {
        ms: Math.round(ms),
        source,
        url: location.href,
      });
    } catch (_) {
      /* ignore */
    }
  }
}

function clearSolveLatencyMarkIfPending() {
  glSolveAwaitingRoadmap = false;
  glSolveToRoadmapT0 = 0;
}

function focusNeuralReasoningLog() {
  const panel = getGlEl('gl-neural-debug-panel');
  const eye = getGlEl('gl-neural-debug-toggle');
  const pre = getGlEl('gl-reasoning-log');
  if (panel) {
    panel.classList.remove('gl-hidden');
    eye?.setAttribute('aria-expanded', 'true');
  }
  void requestAnimationFrame(() => {
    try {
      pre?.focus();
    } catch (_) {}
  });
}

function scheduleChatIslandTeleportFadeIn() {
  const island = getGlEl('gl-chat-island');
  if (!island) return;
  island.classList.add('gl-chat-island--teleport-wait');
  setTimeout(() => {
    island.classList.remove('gl-chat-island--teleport-wait');
  }, 500);
}

function clearUniversalIntentInput(input) {
  if (!input) return;
  input.value = '';
  try {
    input.innerText = '';
  } catch (_) {}
  try {
    input.textContent = '';
  } catch (_) {}
  glLastUniversalIntentInput = '';
  try {
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  } catch (_) {}
  requestAnimationFrame(() => {
    input.value = '';
    try {
      input.innerText = '';
    } catch (_) {}
    glLastUniversalIntentInput = '';
  });
}

function showConnectBrainPanel() {
  hideUniversalIntentUi();
  getGlEl('gl-main-ui')?.classList.add('gl-hidden');
  const p = getGlEl('gl-connect-brain');
  if (p) {
    p.classList.remove('gl-hidden');
    p.setAttribute('aria-hidden', 'false');
  }
}

function hideConnectBrainPanel() {
  getGlEl('gl-connect-brain')?.classList.add('gl-hidden');
  getGlEl('gl-connect-brain')?.setAttribute('aria-hidden', 'true');
  getGlEl('gl-main-ui')?.classList.remove('gl-hidden');
}

function hideUniversalIntentUi() {
  getGlEl('gl-universal-bar')?.classList.add('gl-hidden');
  syncIndustrialMainUiLayout();
}

function showUniversalIntentUi(opts = {}) {
  hideConnectBrainPanel();
  if (!opts.preserveChat) clearBrainChatMessages();
  const bar = getGlEl('gl-universal-bar');
  if (bar) bar.classList.remove('gl-hidden');
  const ctr = getGlEl('gl-step-counter');
  if (ctr) ctr.innerHTML = '';
  if (!opts.preserveInstruction) {
    setInstruction("What's on your mind? I can answer questions or guide you through a task.");
    setHint('Close the panel anytime — the ◈ is your home base.');
  }
  clearActions();
  syncIndustrialMainUiLayout();
  refreshVaultIntentSuggestionChips();
}

function syncIndustrialMainUiLayout() {
  const main = getGlEl('gl-main-ui');
  if (!main) return;
  const gvo = getGlEl('gl-gated-vision-onboarding');
  const gvoVisible = !!(gvo && !gvo.classList.contains('gl-hidden'));
  main.classList.toggle('gl-main-ui--void', glIndustrialMainUiCollapsed && !gvoVisible);
  syncObsidianMainUiRoadmapHeight();
}

function syncObsidianMainUiRoadmapHeight() {
  const main = getGlEl('gl-main-ui');
  if (!main) return;
  const hasRoadmap = !!(glActiveRoadmap?.steps?.length);
  main.classList.toggle('gl-main-ui--roadmap-expanded', hasRoadmap);
  const gvo = getGlEl('gl-gated-vision-onboarding');
  const gvoVisible = !!(gvo && !gvo.classList.contains('gl-hidden'));
  const bar = getGlEl('gl-universal-bar');
  const barOn = !!(bar && !bar.classList.contains('gl-hidden'));
  const islandOpen = !!getChatIsland()?.classList.contains('gl-sidebar--active');
  const shellOpen =
    hasRoadmap ||
    gvoVisible ||
    glMainUiIntentRevealed ||
    (glIndustrialMainUiCollapsed && barOn) ||
    (islandOpen && barOn);
  main.classList.toggle('gl-main-ui--panel-expanded', shellOpen);
}

function expandIndustrialMainUi() {
  glIndustrialMainUiCollapsed = false;
  glMainUiIntentRevealed = true;
  syncIndustrialMainUiLayout();
}

function collapseIndustrialMainUiForDiamondOpen() {
  glIndustrialMainUiCollapsed = true;
  syncIndustrialMainUiLayout();
}

// ─────────────────────────────────────────────
// 5. SPOTLIGHT ENGINE
// ─────────────────────────────────────────────

const SPOTLIGHT_PADDING = 6;
const GL_TAKE_ME_THERE_ID = 'gl-take-me-there-btn';

/**
 * Bounding rect in the top-level browser viewport (for spotlight positioning).
 * Walks iframe offsets when the element lives in a nested frame (same-origin chain).
 */
function getViewportClientRectForSpotlight(el) {
  if (!(el instanceof Element)) return new DOMRect(0, 0, 0, 0);
  const doc = el.ownerDocument;
  const win = doc && doc.defaultView;
  if (!win) {
    try {
      return el.getBoundingClientRect();
    } catch (_) {
      return new DOMRect(0, 0, 0, 0);
    }
  }
  let r = el.getBoundingClientRect();
  let w = win;
  try {
    while (w && w !== w.top) {
      const fe = w.frameElement;
      if (!fe || !(fe instanceof Element)) break;
      const fr = fe.getBoundingClientRect();
      r = new DOMRect(r.left + fr.left, r.top + fr.top, r.width, r.height);
      w = w.parent;
    }
  } catch (_) {
    try {
      return el.getBoundingClientRect();
    } catch (_) {
      return new DOMRect(0, 0, 0, 0);
    }
  }
  return r;
}

/** Union of viewport rects for multi-surface spotlight (trigger + open dropdown). */
function unionViewportRectsForSpotlight(elements) {
  const rects = [];
  for (const el of elements) {
    if (!(el instanceof Element)) continue;
    const r = getViewportClientRectForSpotlight(el);
    if (r.width >= 2 && r.height >= 2) rects.push(r);
  }
  if (!rects.length) return new DOMRect(0, 0, 0, 0);
  let minL = Infinity;
  let minT = Infinity;
  let maxR = -Infinity;
  let maxB = -Infinity;
  for (const r of rects) {
    minL = Math.min(minL, r.left);
    minT = Math.min(minT, r.top);
    maxR = Math.max(maxR, r.right);
    maxB = Math.max(maxB, r.bottom);
  }
  const w = maxR - minL;
  const h = maxB - minT;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 0;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
  if (vw > 0 && vh > 0 && w * h > vw * vh * 0.9) {
    return rects[0];
  }
  return new DOMRect(minL, minT, w, h);
}

function surfaceVisibleForSpotlightUnion(el) {
  if (!(el instanceof Element)) return false;
  try {
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') return false;
    const op = parseFloat(st.opacity);
    if (!Number.isNaN(op) && op < 0.04) return false;
  } catch (_) {
    return false;
  }
  return true;
}

/**
 * Surfaces to include with the spotlight trigger — open menus, aria-controls targets,
 * popovers, LinkedIn-style dropdown content (so the ring wraps Me + the open panel).
 */
function collectOpenDropdownSurfacesForSpotlight(triggerEl) {
  if (!(triggerEl instanceof Element) || !document.body) return [];
  const tr = getViewportClientRectForSpotlight(triggerEl);
  const seen = new Set();
  const out = [];

  const add = (node) => {
    if (!(node instanceof Element) || seen.has(node) || isInsideGlassHost(node)) return;
    if (!surfaceVisibleForSpotlightUnion(node)) return;
    const r = getViewportClientRectForSpotlight(node);
    if (r.width < 20 || r.height < 20) return;
    seen.add(node);
    out.push(node);
  };

  for (const attr of ['aria-controls', 'aria-owns']) {
    const raw = triggerEl.getAttribute(attr);
    if (!raw) continue;
    for (const id of raw.trim().split(/\s+/)) {
      if (!id) continue;
      try {
        const t = document.getElementById(id);
        if (t) add(t);
      } catch (_) {
        /* ignore */
      }
    }
  }

  const triggerOnRight = tr.right > (typeof window !== 'undefined' ? window.innerWidth : 1200) * 0.5;

  const anchoredToTrigger = (r) => {
    const hNear =
      r.right > tr.left - 140 &&
      r.left < tr.right + 140 &&
      r.bottom > tr.top - 40 &&
      r.top < tr.bottom + 560;
    if (!hNear) return false;
    if (triggerOnRight) {
      return (
        r.left >= tr.left - 420 &&
        r.width >= 72 &&
        r.height >= 44 &&
        r.top >= tr.top - 24
      );
    }
    return r.height >= 40 && r.width >= 72 && r.top >= tr.top - 32;
  };

  const runRoleScan = () => {
    try {
      document.querySelectorAll('[role="menu"],[role="listbox"]').forEach((node) => {
        const r = getViewportClientRectForSpotlight(node);
        if (r.width < 28 || r.height < 32) return;
        if (anchoredToTrigger(r)) add(node);
      });
    } catch (_) {
      /* ignore */
    }
  };

  runRoleScan();

  try {
    document.querySelectorAll('[popover]').forEach((node) => {
      try {
        if (!node.matches(':popover-open')) return;
      } catch (_) {
        return;
      }
      const r = getViewportClientRectForSpotlight(node);
      if (anchoredToTrigger(r)) add(node);
    });
  } catch (_) {
    /* ignore */
  }

  try {
    document
      .querySelectorAll(
        '.artdeco-dropdown__content-inner, .artdeco-dropdown__content, [data-test-global-nav-menu]'
      )
      .forEach((node) => {
        const r = getViewportClientRectForSpotlight(node);
        if (r.width < 64 || r.height < 72) return;
        if (anchoredToTrigger(r)) add(node);
      });
  } catch (_) {
    /* ignore */
  }

  return out;
}

/**
 * closest() within each root, then via shadow host — LinkedIn global nav often nests menu rows in shadow.
 */
function closestInComposedTree(el, selector) {
  if (!(el instanceof Element) || !selector) return null;
  let node = el;
  while (node) {
    if (node instanceof Element) {
      try {
        const hit = node.closest(selector);
        if (hit) return hit;
      } catch (_) {
        /* ignore */
      }
    }
    const root = node.getRootNode && node.getRootNode();
    if (root instanceof ShadowRoot) {
      node = root.host;
    } else {
      break;
    }
  }
  return null;
}

/** Target is already inside an open menu / LinkedIn nav dropdown — do not union with the whole panel. */
function elementIsInsideOpenDropdownSurface(el) {
  if (!(el instanceof Element)) return false;
  const inMenuShell =
    '[role="menu"],[role="listbox"],[role="menuitem"],.artdeco-dropdown__content,.artdeco-dropdown__content-inner,' +
    '[data-test-global-nav-menu],[data-test-artdeco-dropdown-content],.global-nav__content,.global-nav__a11y-menu';
  try {
    if (closestInComposedTree(el, inMenuShell)) return true;
    if (closestInComposedTree(el, '.artdeco-dropdown--is-open')) return true;
  } catch (_) {
    /* ignore */
  }
  try {
    const p = el.closest('[popover]');
    if (p && p.matches(':popover-open')) return true;
  } catch (_) {
    /* ignore */
  }
  return false;
}

function elementIsLikelySprawlingMenuSpotlightRoot(el) {
  if (!(el instanceof Element)) return false;
  try {
    if (
      el.matches(
        '[role="menu"],[role="listbox"],.artdeco-dropdown__content,.artdeco-dropdown__content-inner,' +
          '[data-test-global-nav-menu],[data-test-artdeco-dropdown-content]'
      )
    ) {
      return true;
    }
    try {
      if (el.closest('.artdeco-dropdown--is-open') && el.classList?.contains?.('artdeco-dropdown__content')) {
        return true;
      }
    } catch (_) {
      /* ignore */
    }
  } catch (_) {
    /* ignore */
  }
  const r = getViewportClientRectForSpotlight(el);
  const area = r.width * r.height;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 0;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
  if (vw > 0 && vh > 0 && area > vw * vh * 0.12) return true;
  return area > 90000;
}

function stepTextSuggestsNavMenuRefine(step) {
  const t = normSherpaFuzzyLabel(String(step?.text || ''));
  return (
    /\b(settings|privacy|profile|account|preferences|me\s+menu|sign\s*out|dropdown|nav)\b/.test(t) ||
    /\bdata\s+privacy\b/.test(t)
  );
}

/**
 * When the Brain selector hits a whole dropdown panel, pick the best inner row (e.g. "Settings & privacy")
 * using roadmap step text / action phrases.
 */
function refineSpotlightTargetInsideContainer(el, step) {
  if (!(el instanceof Element) || !step || isInsideGlassHost(el)) return el;
  if (!elementIsLikelySprawlingMenuSpotlightRoot(el)) return el;
  const labels = collectSherpaFuzzyLabelsFromStep(step);
  if (!labels.length) return el;
  const minScore = stepTextSuggestsNavMenuRefine(step) ? 38 : 50;
  const scopedSel =
    'a[href],button,[role="menuitem"],[role="menuitemradio"],[role="menuitemcheckbox"],' +
    'input:not([type="hidden"]),[role="button"],[role="link"],[role="tab"],' +
    'li a[href],li button,a[data-control-name],div[role="button"][tabindex]';
  let nodes;
  try {
    nodes = el.querySelectorAll(scopedSel);
  } catch (_) {
    return el;
  }
  let bestEl = null;
  let bestScore = 0;
  let bestArea = Infinity;
  for (const node of nodes) {
    if (!(node instanceof Element) || isInsideGlassHost(node)) continue;
    if (elementIsSherpaLocaleLanguageNoise(node, step)) continue;
    if (elementIsSherpaFooterNoiseForSettingsStep(node, step)) continue;
    if (elementRejectForContactsExportSpotlightNoise(node, step)) continue;
    if (!elementPassesLinkedInMyNetworkNavGate(node, step)) continue;
    const r = node.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const lab = elementSherpaInteractiveLabel(node);
    if (!lab) continue;
    const area = r.width * r.height;
    let nodeScore = 0;
    const softNorm = (s) => normSherpaFuzzyLabel(String(s).replace(/&/g, ' and '));
    for (const rawLabel of labels) {
      const want = softNorm(rawLabel);
      if (!want || want.length < 2) continue;
      const labCmp = softNorm(lab);
      const wantWords = want.split(' ').filter((w) => w.length > 1);
      let score = 0;
      if (labCmp === want) score = 120;
      else if (labCmp.includes(want) || want.includes(labCmp)) {
        score = 95 + Math.min(labCmp.length, want.length);
      } else if (wantWords.length) {
        const hits = wantWords.filter((w) => labCmp.includes(w)).length;
        if (hits === wantWords.length) score = 70 + hits * 8;
        else if (hits > 0) {
          score = hits * 12;
          const hitSig = wantWords.some((w) => labCmp.includes(w) && GL_SHERPA_SIGNAL_TOKENS.has(w));
          if (labCmp.length <= 32 && hitSig) score = Math.max(score, 78);
          else if (labCmp.length <= 28 && hits >= 2 && wantWords.length >= 4) score = Math.max(score, 58);
        }
      }
      if (score > nodeScore) nodeScore = score;
    }
    if (nodeScore > bestScore || (nodeScore === bestScore && nodeScore >= minScore && area < bestArea)) {
      bestScore = nodeScore;
      bestArea = area;
      bestEl = node;
    }
  }
  return bestEl && bestScore >= minScore ? bestEl : el;
}

function removeTakeMeThereButton() {
  getGlEl(GL_TAKE_ME_THERE_ID)?.remove();
}

function maybeShowTakeMeThereButton(el) {
  removeTakeMeThereButton();
  if (!el) return;
  const wrap = getGlEl('gl-actions');
  if (!wrap) return;
  const btn = document.createElement('button');
  btn.id = GL_TAKE_ME_THERE_ID;
  btn.type = 'button';
  btn.className = 'gl-btn-primary gl-take-me-there';
  btn.textContent = 'Take me there';
  btn.addEventListener('click', () => {
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    } catch (_) {}
    try {
      if (typeof el.focus === 'function') {
        const t = /** @type {HTMLElement} */ (el);
        if (t.matches('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])')) {
          t.focus({ preventScroll: true });
        }
      }
    } catch (_) {}
    setTimeout(() => {
      try {
        if (el instanceof HTMLElement) {
          if (
            el.matches(
              'button,a[href],summary,[role="button"],input[type="button"],input[type="submit"]'
            )
          ) {
            el.click();
          }
        }
      } catch (_) {}
    }, 90);
    setTimeout(() => {
      try {
        positionSpotlight(el, { bounce: true, notifyTakeMe: false, skipScroll: true });
      } catch (_) {}
      if (glActiveRoadmap?.active && !currentWorkflow) {
        scheduleUniversalRoadmapNavRetries();
        glSafeObserverRun('take me there roadmap', refreshUniversalRoadmapSpotlightForCurrentStep);
      }
    }, 600);
  });
  wrap.appendChild(btn);
}

/**
 * Collect matches in the light tree and every open shadow root (deduped).
 * Used for fuzzy Sherpa + site search scoring (V3.0.0 Sentinel).
 */
function collectDeepMatchingElements(selector) {
  const set = new Set();
  const add = (root) => {
    if (!root) return;
    try {
      root.querySelectorAll(selector).forEach((node) => {
        if (node instanceof Element) set.add(node);
      });
    } catch (_) {
      /* malformed selector for this tree */
    }
  };
  add(document);
  function walkElement(el) {
    if (!(el instanceof Element)) return;
    const sr = el.shadowRoot;
    if (sr && !isGlassLayerShadowHostElement(el)) {
      add(sr);
      for (const c of sr.children) walkElement(c);
    }
    for (const c of el.children) walkElement(c);
  }
  if (document.documentElement) walkElement(document.documentElement);
  return [...set];
}

/**
 * Light DOM first, then recursive open shadow roots — same selector string per scope.
 */
function deepQuerySelector(selector) {
  if (!selector || typeof selector !== 'string' || !document.documentElement) return null;
  const s = selector.trim();
  if (!s) return null;
  try {
    const direct = document.querySelector(s);
    if (direct) return direct;
  } catch (_) {
    return null;
  }
  function walk(node) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return null;
    const el = /** @type {Element} */ (node);
    const sr = el.shadowRoot;
    if (sr && !isGlassLayerShadowHostElement(el)) {
      try {
        const hit = sr.querySelector(s);
        if (hit) return hit;
      } catch (_) {
        /* skip */
      }
      for (const c of sr.children) {
        const found = walk(c);
        if (found) return found;
      }
    }
    for (const c of el.children) {
      const found = walk(c);
      if (found) return found;
    }
    return null;
  }
  return walk(document.documentElement);
}

/** Layer Piercer — modal / menu / stacked UI (LinkedIn, X) where targets live above the “primary” tree. */
const GL_PORTAL_Z_MIN = 50;
const GL_PORTAL_MAX_ROOTS = 48;
const GL_PORTAL_MAX_DIVS_PER_ROOT = 650;

let glPortalPierceLayer = null;

function clearPortalPierceLayer() {
  try {
    if (glPortalPierceLayer && glPortalPierceLayer.isConnected) {
      glPortalPierceLayer.style.removeProperty('pointer-events');
    }
  } catch (_) {
    /* ignore */
  }
  glPortalPierceLayer = null;
}

function applyPortalPierceForElement(el) {
  clearPortalPierceLayer();
  if (!el || !(el instanceof Element)) return;
  let node = el;
  const stop = document.body;
  while (node && node !== stop && node !== document.documentElement) {
    if (!(node instanceof Element)) break;
    if (isInsideGlassHost(node)) break;
    let st;
    try {
      st = getComputedStyle(node);
    } catch (_) {
      break;
    }
    const pos = st.position;
    if (pos === 'fixed' || pos === 'absolute' || pos === 'sticky') {
      const zi = parseInt(st.zIndex, 10);
      if (!Number.isNaN(zi) && zi >= GL_PORTAL_Z_MIN) {
        glPortalPierceLayer = node;
        try {
          node.style.setProperty('pointer-events', 'auto', 'important');
        } catch (_) {
          /* ignore */
        }
        try {
          syncGlassLayerHostPointerEvents();
        } catch (_) {
          /* ignore */
        }
        glLog('scan', '[Layer Piercer] Humble pointer-events anchored to portal layer', node);
        return;
      }
    }
    node = node.parentElement;
  }
}

function collectPortalLayerRootsFromTree(root) {
  const out = [];
  if (!root || !root.querySelectorAll) return out;
  let divs;
  try {
    divs = root.querySelectorAll('div');
  } catch (_) {
    return out;
  }
  const cap = Math.min(divs.length, GL_PORTAL_MAX_DIVS_PER_ROOT);
  for (let i = 0; i < cap; i++) {
    const div = divs[i];
    if (isInsideGlassHost(div)) continue;
    let st;
    try {
      st = getComputedStyle(div);
    } catch (_) {
      continue;
    }
    const pos = st.position;
    if (pos !== 'fixed' && pos !== 'absolute' && pos !== 'sticky') continue;
    const zi = parseInt(st.zIndex, 10);
    if (Number.isNaN(zi) || zi < GL_PORTAL_Z_MIN) continue;
    const r = div.getBoundingClientRect();
    if (r.width < 6 && r.height < 6) continue;
    out.push({ el: div, z: zi, area: r.width * r.height });
  }
  return out;
}

function collectPortalScanRoots() {
  const merged = collectPortalLayerRootsFromTree(document);
  function walkShadow(el) {
    if (!(el instanceof Element) || isInsideGlassHost(el)) return;
    const sr = el.shadowRoot;
    if (sr) {
      merged.push(...collectPortalLayerRootsFromTree(sr));
      for (const c of sr.children) walkShadow(c);
    }
    for (const c of el.children) walkShadow(c);
  }
  if (document.documentElement) walkShadow(document.documentElement);
  merged.sort((a, b) => b.z - a.z || b.area - a.area);
  const uniq = [];
  const seen = new Set();
  for (const x of merged) {
    if (seen.has(x.el)) continue;
    seen.add(x.el);
    uniq.push(x.el);
    if (uniq.length >= GL_PORTAL_MAX_ROOTS) break;
  }
  return uniq;
}

function portalScanQuerySelector(selector) {
  if (!selector || typeof selector !== 'string' || !document.body) return null;
  const s = selector.trim();
  if (!s) return null;
  const roots = collectPortalScanRoots();
  for (const root of roots) {
    try {
      const hit = root.querySelector(s);
      if (hit && hit instanceof Element && !isInsideGlassHost(hit)) {
        const r = hit.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) return hit;
      }
    } catch (_) {
      /* invalid selector in this subtree */
    }
  }
  return null;
}

function collectSelectorsForSherpaSnap() {
  const seen = new Set();
  const ordered = [];
  const add = (s) => {
    const t = String(s || '').trim();
    if (!t || seen.has(t)) return;
    seen.add(t);
    ordered.push(t);
  };
  for (const s of glDebugTrace.attemptedSelectors) add(s);
  if (glActiveRoadmap?.steps?.length) {
    const i = glActiveRoadmap.currentIndex;
    const cur = glActiveRoadmap.steps[i];
    if (cur?.cssSelector) add(cur.cssSelector);
    for (const st of glActiveRoadmap.steps) add(st.cssSelector);
  }
  return ordered;
}

/** Ignore query/hash-only churn when deciding universal-roadmap step advances (LinkedIn trk=, etc.). */
function glSpaPathKey(href) {
  try {
    const u = new URL(href, location.origin);
    return `${u.origin}${u.pathname}`;
  } catch (_) {
    return String(href || '').split('#')[0].split('?')[0];
  }
}

const GL_OPEN_NAV_MENU_ROOT_SELECTORS = [
  '.artdeco-dropdown--is-open .artdeco-dropdown__content',
  '.artdeco-dropdown.is-open .artdeco-dropdown__content',
  '.artdeco-dropdown__content-inner',
  '[data-test-artdeco-dropdown-content]',
  '[data-test-global-nav-menu]',
  '[role="menu"]:not([aria-hidden="true"])',
  '.global-nav__content',
];

/**
 * Visible nav / Artdeco menu panels (light DOM + open shadow roots), excluding Glass host.
 */
function collectVisibleOpenNavMenuRoots() {
  const roots = [];
  const seen = new Set();
  const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
  for (const sel of GL_OPEN_NAV_MENU_ROOT_SELECTORS) {
    let nodes = [];
    try {
      nodes = collectDeepMatchingElements(sel);
    } catch (_) {
      continue;
    }
    for (const node of nodes) {
      if (!(node instanceof Element) || isInsideGlassHost(node)) continue;
      if (seen.has(node)) continue;
      const r = node.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) continue;
      if (r.bottom < 2 || (vh > 0 && r.top > vh - 2)) continue;
      seen.add(node);
      roots.push(node);
    }
  }
  return roots;
}

/** Current + next roadmap lines + intent so step 1 can still match "Settings & privacy" inside Me. */
function buildRoadmapStepTextForOpenMenuRefine(index) {
  const steps = glActiveRoadmap?.steps;
  if (!steps?.length) return '';
  const parts = [];
  const i = Math.min(Math.max(0, index), steps.length - 1);
  parts.push(String(steps[i]?.text || ''));
  if (steps[i + 1]) parts.push(String(steps[i + 1].text || ''));
  if (steps[i + 2]) parts.push(String(steps[i + 2].text || ''));
  const intent = String(glActiveRoadmap.intent || '').trim();
  if (intent) parts.push(intent);
  return parts
    .map((p) => p.trim())
    .filter(Boolean)
    .join('\n')
    .slice(0, 800);
}

/**
 * When any open menu exists, refine using current step + next step text (step 1 often only says "Me").
 */
function trySpotlightInsideOpenMenusForRoadmap() {
  if (!document.body || isGhostMode()) return false;
  if (!glActiveRoadmap?.active || !glActiveRoadmap.steps?.length) return false;
  const n = glActiveRoadmap.steps.length;
  const i = Math.min(Math.max(0, Number(glActiveRoadmap.currentIndex) || 0), n - 1);
  const cur = glActiveRoadmap.steps[i];
  if (!cur) return false;
  const roots = collectVisibleOpenNavMenuRoots();
  if (!roots.length) return false;
  const syntheticText = buildRoadmapStepTextForOpenMenuRefine(i);
  if (!syntheticText.trim()) return false;
  const synthetic = { ...cur, text: syntheticText };
  for (const root of roots) {
    let hit;
    try {
      hit = refineSpotlightTargetInsideContainer(root, synthetic);
    } catch (_) {
      continue;
    }
    if (!(hit instanceof Element) || hit === root) continue;
    const r2 = hit.getBoundingClientRect();
    if (r2.width < 2 || r2.height < 2) continue;
    positionSpotlight(hit, { bounce: true, education: !!cur.education, notifyTakeMe: true });
    attachSpotlightTracking(hit, { wireUniversalRoadmapClick: true });
    return true;
  }
  return false;
}

/** LinkedIn loads prefs shells async — retry spotlight after universal roadmap step / navigation. */
function scheduleUniversalRoadmapNavRetries() {
  if (glNeuralRuntimeLost || currentWorkflow || !glActiveRoadmap?.active) return;
  const delays = [160, 400, 900, 1800, 3200, 5500];
  delays.forEach((ms) => {
    setTimeout(() => {
      if (!glActiveRoadmap?.active || currentWorkflow || isGhostMode()) return;
      glSafeObserverRun(`roadmap stagger ${ms}ms`, refreshUniversalRoadmapSpotlightForCurrentStep);
    }, ms);
  });
}

/** Wire DOM observer + spotlight after sidebar opens with a persisted or in-flight roadmap. */
function resumeUniversalRoadmapSpotlightIfRoadmapActive() {
  if (glNeuralRuntimeLost || isGhostMode()) return;
  if (currentWorkflow || !glActiveRoadmap?.active || !glActiveRoadmap.steps?.length) return;
  if (!isGlassSidebarActive()) return;
  ensureUniversalRoadmapSpotlightObserver();
  requestAnimationFrame(() => {
    glSafeObserverRun('roadmap sidebar resume', refreshUniversalRoadmapSpotlightForCurrentStep);
  });
  scheduleUniversalRoadmapNavRetries();
}

/**
 * Re-resolve spotlight for the active universal roadmap step (dropdown opened, SPA shell updated).
 */
function refreshUniversalRoadmapSpotlightForCurrentStep() {
  if (glNeuralRuntimeLost || isGhostMode()) return;
  if (currentWorkflow || !glActiveRoadmap?.active || !glActiveRoadmap.steps?.length) return;
  if (isLinkedInHostname()) syncLinkedInUniversalRoadmapIndexToCurrentUrl();
  const n = glActiveRoadmap.steps.length;
  const i = Math.min(Math.max(0, Number(glActiveRoadmap.currentIndex) || 0), n - 1);
  const step = glActiveRoadmap.steps[i];
  if (!step) return;
  if (trySpotlightInsideOpenMenusForRoadmap()) return;
  const ri = String(glActiveRoadmap.intent || '').slice(0, 500);
  const preferSherpaFirst = sherpaPreferHeuristicsBeforeCssSelector(step.text, ri);
  const umTrack = { wireUniversalRoadmapClick: true };
  let lit = false;
  if (preferSherpaFirst) {
    lit = trySherpaHeuristicSpotlight(step, ri, umTrack);
  }
  if (!lit && step.cssSelector) {
    lit = trySpotlightCssSelector(step.cssSelector, {
      education: !!step.education,
      refineStep: step,
      wireUniversalRoadmapClick: true,
    });
  }
  if (!lit && !preferSherpaFirst) {
    lit = trySherpaHeuristicSpotlight(step, ri, umTrack);
  }
  if (!lit) {
    const fuzzy = fuzzyFindInteractiveForSherpaStep(step);
    if (fuzzy) {
      pushDebugAttemptedSelector(`[fuzzy-action:${fuzzy.label.slice(0, 56)}]`);
      positionSpotlight(fuzzy.hit, {
        bounce: true,
        education: !!step.education,
        notifyTakeMe: true,
      });
      attachSpotlightTracking(fuzzy.hit, umTrack);
      lit = true;
    }
  }
  if (!lit) {
    detachSpotlightTracking();
    hideSpotlight();
  }
}

let glRoadmapSpotlightObserver = null;
let glRoadmapSpotlightDebounceTimer = null;

function disconnectUniversalRoadmapSpotlightObserver() {
  try {
    glRoadmapSpotlightObserver?.disconnect();
  } catch (_) {
    /* ignore */
  }
  glRoadmapSpotlightObserver = null;
  if (glRoadmapSpotlightDebounceTimer != null) {
    clearTimeout(glRoadmapSpotlightDebounceTimer);
    glRoadmapSpotlightDebounceTimer = null;
  }
  if (glRoadmapPointerRefreshTimer != null) {
    clearTimeout(glRoadmapPointerRefreshTimer);
    glRoadmapPointerRefreshTimer = null;
  }
}

/** Debounced DOM watch so opening Me → Settings & privacy reveals rows we can refine onto. */
function ensureUniversalRoadmapSpotlightObserver() {
  if (!document.documentElement && !document.body) return;
  if (currentWorkflow || !glActiveRoadmap?.active || !glActiveRoadmap.steps?.length || isGhostMode()) {
    disconnectUniversalRoadmapSpotlightObserver();
    return;
  }
  if (glRoadmapSpotlightObserver) return;
  glRoadmapSpotlightObserver = new MutationObserver(() => {
    if (!glActiveRoadmap?.active || currentWorkflow || isGhostMode()) {
      disconnectUniversalRoadmapSpotlightObserver();
      return;
    }
    if (glRoadmapSpotlightDebounceTimer != null) clearTimeout(glRoadmapSpotlightDebounceTimer);
    glRoadmapSpotlightDebounceTimer = setTimeout(() => {
      glRoadmapSpotlightDebounceTimer = null;
      glSafeObserverRun('roadmap DOM refresh', refreshUniversalRoadmapSpotlightForCurrentStep);
    }, 120);
  });
  const root = document.documentElement || document.body;
  try {
    glRoadmapSpotlightObserver.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'aria-expanded', 'aria-hidden', 'open', 'data-focus-method'],
    });
  } catch (_) {
    try {
      glRoadmapSpotlightObserver.observe(document.body, { childList: true, subtree: true });
    } catch (_2) {
      disconnectUniversalRoadmapSpotlightObserver();
    }
  }
  ensureUniversalRoadmapPointerRefreshDelegate();
}

/** After any click outside Glass, re-try roadmap spotlight (opens LinkedIn Me menu, etc.). */
function ensureUniversalRoadmapPointerRefreshDelegate() {
  if (glRoadmapPointerRefreshBound) return;
  glRoadmapPointerRefreshBound = true;
  const onPointer = (e) => {
    if (glNeuralRuntimeLost || isGhostMode()) return;
    if (!glActiveRoadmap?.active || !glActiveRoadmap.steps?.length || currentWorkflow) return;
    const t = e.target;
    if (t && isInsideGlassHost(t)) return;
    if (glRoadmapPointerRefreshTimer != null) clearTimeout(glRoadmapPointerRefreshTimer);
    glRoadmapPointerRefreshTimer = setTimeout(() => {
      glRoadmapPointerRefreshTimer = null;
      if (!glActiveRoadmap?.active || currentWorkflow || isGhostMode()) return;
      glSafeObserverRun('roadmap pointerup', refreshUniversalRoadmapSpotlightForCurrentStep);
      setTimeout(() => {
        if (!glActiveRoadmap?.active || currentWorkflow || isGhostMode()) return;
        glSafeObserverRun('roadmap pointerup late', refreshUniversalRoadmapSpotlightForCurrentStep);
      }, 320);
    }, 100);
  };
  document.addEventListener('pointerup', onPointer, true);
}

/** LinkedIn often uses pushState without a body mutation — still advance universal roadmap. */
function ensureHistorySpaHook() {
  if (glHistorySpaHooked) return;
  glHistorySpaHooked = true;
  try {
    const hist = window.history;
    if (!hist || typeof hist.pushState !== 'function' || typeof hist.replaceState !== 'function') return;
    const origPush = hist.pushState.bind(hist);
    const origReplace = hist.replaceState.bind(hist);
    hist.pushState = function (...args) {
      const ret = origPush(...args);
      requestAnimationFrame(() => glSafeObserverRun('hist pushState', processSpaUrlNavigation));
      return ret;
    };
    hist.replaceState = function (...args) {
      const ret = origReplace(...args);
      requestAnimationFrame(() => glSafeObserverRun('hist replaceState', processSpaUrlNavigation));
      return ret;
    };
    window.addEventListener(
      'popstate',
      () => requestAnimationFrame(() => glSafeObserverRun('hist popstate', processSpaUrlNavigation)),
      true
    );
  } catch (_) {
    glHistorySpaHooked = false;
  }
}

/** Some SPAs use the Navigation API without a follow-up DOM mutation — still run roadmap URL logic. */
function ensureNavigationApiSpaHook() {
  if (glNavigationApiSpaHooked) return;
  try {
    const nav = window.navigation;
    if (!nav || typeof nav.addEventListener !== 'function') return;
    glNavigationApiSpaHooked = true;
    nav.addEventListener('currententrychange', () => {
      requestAnimationFrame(() =>
        glSafeObserverRun('nav currententrychange', processSpaUrlNavigation)
      );
    });
  } catch (_) {
    glNavigationApiSpaHooked = false;
  }
}

/** First matching selector on the live page → spotlight (sidebar / restore / ◈ open). */
function trySherpaSnapFromAttemptedSelectorsAndRoadmap() {
  if (!document.body || glNeuralRuntimeLost) return false;
  removeTakeMeThereButton();
  for (const sel of collectSelectorsForSherpaSnap()) {
    try {
      let el = deepQuerySelector(sel);
      if (!el || !(el instanceof Element) || isInsideGlassHost(el)) {
        el = portalScanQuerySelector(sel);
        if (el) applyPortalPierceForElement(el);
      }
      if (!el || !(el instanceof Element) || isInsideGlassHost(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      const edu = glActiveRoadmap?.steps?.[glActiveRoadmap.currentIndex]?.education;
      const umSnap = glActiveRoadmap?.active && !currentWorkflow;
      positionSpotlight(el, { bounce: true, education: !!edu, notifyTakeMe: true });
      attachSpotlightTracking(el, { wireUniversalRoadmapClick: !!umSnap });
      return true;
    } catch (_) {
      /* continue */
    }
  }
  const step = glActiveRoadmap?.steps?.[glActiveRoadmap.currentIndex];
  if (step) {
    const ri = String(glActiveRoadmap?.intent || '').slice(0, 500);
    const umTrack = { wireUniversalRoadmapClick: true };
    if (trySherpaHeuristicSpotlight(step, ri, umTrack)) return true;
    const fuzzy = fuzzyFindInteractiveForSherpaStep(step);
    if (fuzzy) {
      pushDebugAttemptedSelector(`[fuzzy-action:${fuzzy.label.slice(0, 56)}]`);
      positionSpotlight(fuzzy.hit, {
        bounce: true,
        education: !!step.education,
        notifyTakeMe: true,
      });
      attachSpotlightTracking(fuzzy.hit, umTrack);
      return true;
    }
  }
  return false;
}

function positionSpotlight(el, options) {
  const s = getGlEl('gl-spotlight');
  if (!s) return;
  if (!el) {
    hideGlSpotlightTopLayerPopover();
    s.classList.add('gl-hidden');
    s.classList.remove('gl-spotlight--education');
    return;
  }
  const insideOpenMenu = elementIsInsideOpenDropdownSurface(el);
  if (!options?.skipScroll && !insideOpenMenu) {
    try {
      el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
    } catch (_) {
      /* ignore */
    }
  }
  const extras =
    options?.dropdownUnion === false || insideOpenMenu
      ? []
      : collectOpenDropdownSurfacesForSpotlight(el);
  const r = unionViewportRectsForSpotlight([el, ...extras]);
  if (r.width === 0 && r.height === 0) {
    hideGlSpotlightTopLayerPopover();
    s.classList.add('gl-hidden');
    s.classList.remove('gl-spotlight--education');
    return;
  }
  const pad = SPOTLIGHT_PADDING;
  const box = {
    top: `${r.top - pad}px`,
    left: `${r.left - pad}px`,
    width: `${r.width + pad * 2}px`,
    height: `${r.height + pad * 2}px`,
  };
  const wantTopLayer =
    insideOpenMenu &&
    typeof HTMLElement !== 'undefined' &&
    typeof HTMLElement.prototype.showPopover === 'function';
  let usedTopLayer = false;
  if (wantTopLayer) {
    const pop = ensureGlSpotlightTopLayerPopoverEl();
    if (pop) {
      try {
        if (options?.education) {
          pop.style.border = '3px solid #8A2BE2';
          pop.style.boxShadow =
            '0 0 0 5px rgba(138,43,226,0.22),0 0 28px rgba(138,43,226,0.45)';
        } else {
          pop.style.border = '3px solid #00b4d8';
          pop.style.boxShadow = '0 0 0 4px rgba(0,180,216,0.35),0 0 22px rgba(0,180,216,0.55)';
        }
        Object.assign(pop.style, box);
        pop.showPopover();
        s.classList.add('gl-hidden');
        usedTopLayer = true;
      } catch (_) {
        usedTopLayer = false;
      }
    }
  }
  if (!usedTopLayer) {
    hideGlSpotlightTopLayerPopover();
    s.classList.toggle('gl-spotlight--education', !!options?.education);
    Object.assign(s.style, box);
    s.classList.remove('gl-hidden');
  } else {
    s.classList.remove('gl-spotlight--education', 'gl-spotlight-bounce');
    s.style.top = '';
    s.style.left = '';
    s.style.width = '';
    s.style.height = '';
  }
  ensureGlassLayerHostLastOnDocumentElement();
  ensureGlassHostStackingGuardActive();
  requestAnimationFrame(() => {
    ensureGlassLayerHostLastOnDocumentElement();
  });
  if (options?.notifyTakeMe) {
    maybeShowTakeMeThereButton(el);
  }
  if (options?.bounce && !usedTopLayer) {
    s.classList.remove('gl-spotlight-bounce');
    void s.offsetWidth;
    s.classList.add('gl-spotlight-bounce');
    if (s._glBounceT) clearTimeout(s._glBounceT);
    s._glBounceT = setTimeout(() => {
      s.classList.remove('gl-spotlight-bounce');
      s._glBounceT = null;
    }, 620);
  }
}

function hideSpotlight() {
  disconnectGlassHostStackingGuard();
  hideGlSpotlightTopLayerPopover();
  clearPortalPierceLayer();
  removeTakeMeThereButton();
  const s = getGlEl('gl-spotlight');
  if (s) {
    if (s._glBounceT) {
      clearTimeout(s._glBounceT);
      s._glBounceT = null;
    }
    s.classList.add('gl-hidden');
    s.classList.remove('gl-spotlight--education', 'gl-spotlight-bounce');
    s.style.top = '';
    s.style.left = '';
    s.style.width = '';
    s.style.height = '';
  }
}

function trySpotlightCssSelector(sel, options = {}) {
  if (!sel || !document.body) return false;
  const s = String(sel).trim();
  const preferBestAmongMany =
    /a\[href\*=/i.test(s) ||
    /a\[href\^=/i.test(s) ||
    /\[aria-label\*=/i.test(s) ||
    /\[aria-label\^=/i.test(s);
  if (preferBestAmongMany) {
    try {
      const many = collectDeepMatchingElements(s);
      if (many.length > 1) {
        const best = pickBestVisibleHeuristicTarget(s, options.refineStep);
        if (
          best &&
          trySpotlightResolvedHeuristicElement(best, !!options.education, s.slice(0, 120), {
            wireUniversalRoadmapClick: !!options.wireUniversalRoadmapClick,
          })
        ) {
          return true;
        }
      }
    } catch (_) {
      /* fall through */
    }
  }

  let el;
  try {
    el = deepQuerySelector(s);
  } catch (_) {
    return false;
  }
  if (!el || !(el instanceof Element)) {
    try {
      el = portalScanQuerySelector(s);
      if (el) applyPortalPierceForElement(el);
    } catch (_) {
      return false;
    }
  }
  if (!el || !(el instanceof Element)) return false;
  if (options.refineStep) {
    const refined = refineSpotlightTargetInsideContainer(el, options.refineStep);
    if (refined instanceof Element) el = refined;
  }
  if (
    elementIsSherpaLocaleLanguageNoise(el, options.refineStep) ||
    elementIsSherpaFooterNoiseForSettingsStep(el, options.refineStep) ||
    elementRejectForContactsExportSpotlightNoise(el, options.refineStep)
  ) {
    return false;
  }
  if (options.refineStep && !elementPassesLinkedInMyNetworkNavGate(el, options.refineStep)) {
    return false;
  }
  if (isInsideGlassHost(el)) return false;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return false;
  positionSpotlight(el, { bounce: true, education: !!options.education, notifyTakeMe: true });
  attachSpotlightTracking(el, {
    wireUniversalRoadmapClick: !!options.wireUniversalRoadmapClick,
  });
  return true;
}

function brainPageTextExcerptForSocket() {
  if (!isVisionActive) return GL_VISION_DISABLED_BRAIN_MSG;
  const sniper =
    typeof window.__glassLayerPruneDOMToSniperText === 'function'
      ? window.__glassLayerPruneDOMToSniperText(12000)
      : '';
  if (sniper && String(sniper).trim()) return String(sniper);
  return document.body && document.body.innerText
    ? document.body.innerText.slice(0, 12000)
    : '';
}

/** Ask the service worker for VTB + local Sentinel Ghost Path before Waze / Brain. */
function requestSentinelGhostPath(url, intent) {
  return new Promise((resolve) => {
    if (!isContextValid()) {
      resolve({ matched: false });
      return;
    }
    chrome.runtime.sendMessage(
      {
        type: 'GL_GHOST_PATH',
        url: url || location.href,
        intent: String(intent != null ? intent : glLastUniversalIntentInput || '').slice(0, 500),
      },
      (response) => {
        if (chrome.runtime.lastError) {
          noteChromeCallbackError('GL_GHOST_PATH');
          resolve({ matched: false });
          return;
        }
        if (response && response.matched && response.result) resolve(response);
        else resolve({ matched: false });
      }
    );
  });
}

/** Fire-and-forget when a workflow reaches the terminal Done step (implicit verification). */
function sendVaultVerifiedSuccessForCompletedGuide(workflow) {
  if (!isContextValid() || !workflow) return;
  const steps = Array.isArray(workflow.steps) ? workflow.steps : [];
  let topSel = '';
  for (let i = steps.length - 1; i >= 0; i--) {
    const sel = steps[i]?.selector;
    if (typeof sel === 'string' && sel.trim()) {
      topSel = sel.trim();
      break;
    }
  }
  if (!topSel && glDebugTrace.attemptedSelectors?.length) {
    topSel = String(glDebugTrace.attemptedSelectors[0] || '').slice(0, 400);
  }
  const intent =
    workflow.intent_name ||
    workflow.intentName ||
    workflow.name ||
    glLastUniversalIntentInput ||
    '';
  submitVaultSuccessSignal(workflow.id, location.href, {
    intent: String(intent).slice(0, 500),
    workflowId: workflow.id,
    workflowName: workflow.name,
    roadmapSteps: steps.slice(0, 40).map((s) => ({
      text: String(s.instruction || s.text || '').slice(0, 400),
      cssSelector: String(s.selector || s.cssSelector || '').slice(0, 400),
      education: !!isEducationReadStep(s),
      actionType: String(s.actionType || ''),
    })),
    topCssSelector: topSel.slice(0, 400),
    attemptedSelectors: (glDebugTrace.attemptedSelectors || []).slice(0, 32),
    buildVersion: GL_BUILD_VERSION,
    source: 'implicit_workflow_done',
  });
}

/** @returns {'edu'|'ctl'|null} */
function applyBrainSpotlightFromResult(result) {
  if (!result || !document.body) return null;
  const edu = String(
    result.educationHighlightSelector || result.education_highlight_selector || ''
  ).trim();
  const sel = String(result.cssSelector || '').trim();
  const idx = Math.min(
    Math.max(0, Number(glActiveRoadmap?.currentIndex) || 0),
    Math.max(0, (glActiveRoadmap?.steps?.length || 1) - 1)
  );
  const refineStep = glActiveRoadmap?.steps?.[idx] || null;
  const wireUm = !!(glActiveRoadmap?.active && !currentWorkflow);
  if (edu && trySpotlightCssSelector(edu, { education: true, refineStep, wireUniversalRoadmapClick: wireUm })) {
    return 'edu';
  }
  if (sel && trySpotlightCssSelector(sel, { education: false, refineStep, wireUniversalRoadmapClick: wireUm })) {
    return 'ctl';
  }
  return null;
}

const GL_SHERPA_INTERACTIVE_SELECTORS =
  'a[href], button, input:not([type="hidden"]), [role="button"], [role="tab"], [role="link"], select, textarea, summary';

const GL_SHERPA_SIGNAL_TOKENS = new Set([
  'donate',
  'giving',
  'subscribe',
  'subscription',
  'membership',
  'member',
  'support',
  'sign',
  'login',
  'log',
  'register',
  'account',
  'search',
  'menu',
  'cart',
  'checkout',
  'apply',
  'continue',
  'submit',
  'newsletter',
]);

/** Dropped from per-word fuzzy hits — "in"/"on" substring-match inside "linkedin", etc. */
const GL_SHERPA_FUZZY_STOPWORDS = new Set([
  'the',
  'a',
  'an',
  'in',
  'on',
  'at',
  'to',
  'of',
  'or',
  'and',
  'but',
  'for',
  'nor',
  'so',
  'yet',
  'is',
  'it',
  'as',
  'be',
  'we',
  'do',
  'no',
  'go',
  'if',
  'by',
  'us',
]);

function sherpaLabContainsToken(lab, token) {
  if (!lab || !token) return false;
  const t = String(token).toLowerCase();
  if (t.length < 2) return false;
  const padded = ` ${lab} `;
  if (t.length <= 3 || GL_SHERPA_FUZZY_STOPWORDS.has(t)) {
    try {
      const re = new RegExp(`\\s${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s`, 'i');
      return re.test(padded);
    } catch (_) {
      return lab.includes(t);
    }
  }
  return lab.includes(t);
}

function stepImpliesPreferTopChrome(step) {
  const t = normSherpaFuzzyLabel(String(step?.text || ''));
  return /\b(top menu|top navigation|top nav|global nav|header|upper right|upper left|navigation bar|nav bar|in the top)\b/.test(
    t
  );
}

/** When the step says "top menu", prefer global header nav over left-rail / page links (LinkedIn feed). */
function sherpaElementTopChromeBias(el) {
  if (!(el instanceof Element)) return 0;
  try {
    if (
      el.closest(
        '[role="banner"],header,header.global-nav,#global-nav,.global-nav,.global-navigation,[data-test-global-nav]'
      )
    ) {
      return 280000;
    }
    if (el.closest('.search-global-typeahead')) return 120000;
    if (
      el.closest(
        'aside,.scaffold-layout__aside,.scaffold-layout__sidebar,[class*="scaffold-layout__aside"],.community-panel,.scaffold-layout__list-container'
      )
    ) {
      return -360000;
    }
  } catch (_) {
    /* ignore */
  }
  try {
    const r = el.getBoundingClientRect();
    const cy = r.top + r.height / 2;
    const cx = r.left + r.width / 2;
    const vw = window.innerWidth;
    if (r.width > 0 && cy >= 0 && cy < 130 && cx > 200 && cx < vw - 280) return 90000;
    if (cy > 240 && cx < 400) return -140000;
  } catch (_) {
    /* ignore */
  }
  return 0;
}

function normSherpaFuzzyLabel(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function sherpaBlobSuggestsMyNetworkOrContactsExport(textBlob) {
  const b = normSherpaFuzzyLabel(String(textBlob || ''));
  return (
    /\bmy\s+network\b|\bmynetwork\b/i.test(b) ||
    (/\bexport\b/.test(b) && /\b(contact|connections?|network)\b/.test(b)) ||
    /\bmanage\s+synced\b|\bimported\s+contact/i.test(b)
  );
}

/** LinkedIn Settings → Data privacy → Download my data / archive flows. */
function sherpaBlobSuggestsLinkedInDataPrivacyDownload(textBlob) {
  const b = normSherpaFuzzyLabel(String(textBlob || ''));
  return (
    /\bdata\s*privacy\b/.test(b) ||
    /\bdownload\s*(my\s*)?data\b/.test(b) ||
    /\bdata\s*archive\b/.test(b) ||
    /\brequest\s*archive\b/.test(b) ||
    /\bgdpr\b/.test(b) ||
    (/\bexport\b/.test(b) && /\b(data|archive|linkedin)\b/.test(b))
  );
}

function sherpaPreferHeuristicsBeforeCssSelector(stepText, intent) {
  const blob = normSherpaFuzzyLabel(`${stepText || ''} ${intent || ''}`);
  return (
    sherpaBlobSuggestsMyNetworkOrContactsExport(blob) ||
    sherpaBlobSuggestsLinkedInDataPrivacyDownload(blob)
  );
}

function stepTextSuggestsMyNetworkContactsOrExport(step) {
  return sherpaBlobSuggestsMyNetworkOrContactsExport(
    `${String(step?.text || '')} ${String(glActiveRoadmap?.intent || '')}`
  );
}

/** LinkedIn left-rail "Advertise" / ads — wrong target when the step is My Network / export contacts. */
function elementIsSherpaLinkedInPromoSidebarNoise(el, step) {
  if (!(el instanceof Element) || !stepTextSuggestsMyNetworkContactsOrExport(step)) return false;
  try {
    const lab = elementSherpaInteractiveLabel(el);
    const href =
      (el instanceof HTMLAnchorElement && el.href) || String(el.getAttribute('href') || '');
    const h = href.toLowerCase();
    const promo =
      /\badvertis/.test(lab) ||
      /\bad\s*s\b|linkedin ads|marketing solutions|promote your|business\s+solutions/i.test(lab) ||
      /\/ads?\//.test(h) ||
      /business\.linkedin\.com\/marketing|linkedin\.com\/ad/i.test(h);
    if (!promo) return false;
    if (
      el.closest(
        'aside,.scaffold-layout__aside,.scaffold-layout__sidebar,[class*="scaffold-layout__aside"],[class*="scaffold-layout__sidebar"],.community-panel,.feed-shared-aside'
      )
    ) {
      return true;
    }
    if (el.closest('.ad-banner-container,[data-test-ad-card],.feed-shared-sponsored')) return true;
  } catch (_) {
    /* ignore */
  }
  return false;
}

/** Left rail / cards: "Advertise on LinkedIn", Business Manager, etc. — never My Network. */
function elementIsLinkedInPaidGrowthOrAdsLink(el) {
  if (!(el instanceof Element) || !isLinkedInHostname()) return false;
  try {
    const lab = elementSherpaInteractiveLabel(el);
    const href = (
      (el instanceof HTMLAnchorElement && el.href) ||
      String(el.getAttribute('href') || '')
    ).toLowerCase();
    if (
      /\badvertis(e|ing)?\b/i.test(lab) ||
      /\bgrow\s+your\s+business\b/i.test(lab) ||
      /\bpromote\s+your\b/i.test(lab) ||
      /\bmarketing\s+solutions\b/i.test(lab) ||
      /\blinkedin\s+ads\b/i.test(lab) ||
      /\bad\s*solutions\b/i.test(lab)
    ) {
      return true;
    }
    if (
      /business\.linkedin\.com/.test(href) ||
      /linkedin\.com\/campaignmanager/i.test(href) ||
      /linkedin\.com\/marketing\//i.test(href) ||
      /linkedin\.com\/(ad|ads)\b/i.test(href)
    ) {
      return true;
    }
  } catch (_) {
    /* ignore */
  }
  return false;
}

function elementRejectForContactsExportSpotlightNoise(el, step) {
  if (!step || !stepTextSuggestsMyNetworkContactsOrExport(step)) return false;
  if (elementIsSherpaLinkedInPromoSidebarNoise(el, step)) return true;
  return elementIsLinkedInPaidGrowthOrAdsLink(el);
}

/** Step 1-style copy: must resolve only to real global nav My Network, not feed promos. */
function stepTextMentionsMyNetworkHeaderNav(step) {
  const t = normSherpaFuzzyLabel(String(step?.text || ''));
  if (/\bmy\s+network\b|\bmynetwork\b/i.test(t)) return true;
  if (/\bnetwork\b/.test(t) && /\b(header|top|global\s+nav|navigation\s+bar|nav\s+bar)\b/.test(t))
    return true;
  return false;
}

function elementPassesLinkedInMyNetworkNavGate(el, step) {
  if (!isLinkedInHostname() || !step) return true;
  if (!stepTextMentionsMyNetworkHeaderNav(step)) return true;
  try {
    const href = (
      (el instanceof HTMLAnchorElement && el.href) ||
      String(el.getAttribute('href') || '')
    ).toLowerCase();
    const dc = String(el.getAttribute('data-control-name') || '').toLowerCase();
    if (href.includes('/mynetwork') || href.includes('mynetwork')) return true;
    if (dc.includes('mynetwork') || dc.includes('nav_mynetwork')) return true;
    if (
      el.closest(
        '[data-test-global-nav],#global-nav,.global-nav,header.global-nav,[role="banner"] .global-nav__content,[role="banner"] nav'
      )
    ) {
      return true;
    }
    return false;
  } catch (_) {
    return true;
  }
}

function stepTextMentionsConnectionsInLinkedInSidebar(step) {
  const t = normSherpaFuzzyLabel(String(step?.text || ''));
  if (!/\bconnections?\b/.test(t)) return false;
  return (
    /\b(sidebar|left|manage|below|under|panel|rail)\b/.test(t) ||
    /\b(click|open|tap|select|choose|visit|go\s+to)\b/.test(t)
  );
}

/**
 * Generic “export contacts” makes sherpaBlobSuggestsMyNetworkOrContactsExport true for every step.
 * On the default archive path, that injects My Network nav patterns before Data privacy / Me — wrong ring.
 */
function suppressLinkedInMyNetworkHeuristicsForArchiveExportStep(step, intent) {
  if (!isLinkedInHostname()) return false;
  if (!linkedInExportDefaultsToDataArchiveIntent(intent)) return false;
  if (stepTextMentionsMyNetworkHeaderNav(step)) return false;
  if (stepTextMentionsConnectionsInLinkedInSidebar(step)) return false;
  return true;
}

function roadmapIntentIsLinkedInExportClass(intent) {
  const s = String(intent || '').toLowerCase();
  if (!/\bexport\b/.test(s)) return false;
  return /\b(contact|contacts|connections?|network|csv|archive|data)\b/.test(s);
}

function linkedInUrlSuggestsExportFlowTerminal() {
  const pathLower = (location.pathname || '').toLowerCase();
  return /download-my-data|data-privacy|mypreferences\/d\//i.test(pathLower);
}

/** Short non-vault Brain roadmaps can hit “done” on the wrong path — skip Miracle until URL or enough steps. */
function shouldDeferLinkedInExportMiracleCelebration() {
  if (!isLinkedInHostname() || !glActiveRoadmap) return false;
  const intent = glActiveRoadmap.intent || '';
  if (!roadmapIntentIsLinkedInExportClass(intent)) return false;
  if (glLastRoadmapWasVaultSnap) return false;
  const n = glActiveRoadmap.steps?.length || 0;
  if (n >= 4) return false;
  if (linkedInUrlSuggestsExportFlowTerminal()) return false;
  return true;
}

/** URL already reflects completing this checklist row (SPA arrived before the ring updated). */
function linkedInUrlSatisfiesPastUniversalRoadmapStep(step, pathLower) {
  const t = normSherpaFuzzyLabel(String(step?.text || ''));
  if (!t || !pathLower) return false;
  const onMyNetworkSection = /\/mynetwork(\/|$)/i.test(pathLower);
  if (
    (/\bmy\s+network\b|\bmynetwork\b/i.test(t) && /\b(header|top|nav|navigation|bar)\b/.test(t)) ||
    (/click.*my\s+network/i.test(t) && !/\bconnections?\b/.test(t))
  ) {
    return onMyNetworkSection;
  }
  if (/\bconnections?\b/.test(t)) {
    return /invite-connect\/connections|\/mynetwork\/[^/]*connections/i.test(pathLower);
  }
  if (/\bdata\s+privacy\b|download\s+my\s+data|get\s+a\s+copy\b/i.test(t)) {
    return /\/mypreferences\/d\/|data-privacy|download-my-data/i.test(pathLower);
  }
  if (/\bsettings\b/.test(t) && /\bprivacy\b/.test(t)) {
    return /\/mypreferences\//i.test(pathLower);
  }
  return false;
}

/** Align checklist index with /mynetwork/… so we do not keep asking for header clicks already satisfied. */
function syncLinkedInUniversalRoadmapIndexToCurrentUrl() {
  if (!isLinkedInHostname() || !glActiveRoadmap?.active || !glActiveRoadmap.steps?.length) return;
  const pathLower = (location.pathname || '').toLowerCase();
  const steps = glActiveRoadmap.steps;
  let i = Math.min(Math.max(0, Number(glActiveRoadmap.currentIndex) || 0), steps.length - 1);
  while (i < steps.length - 1 && linkedInUrlSatisfiesPastUniversalRoadmapStep(steps[i], pathLower)) {
    i += 1;
  }
  if (i !== glActiveRoadmap.currentIndex) {
    glActiveRoadmap.currentIndex = i;
    updateRoadmapChecklistUi();
    void persistUniversalRoadmapState();
  }
}

/**
 * Ordered labels for fuzzy DOM match (phrases first, then signal tokens like "donate").
 */
function collectSherpaFuzzyLabelsFromStep(step) {
  if (!step?.text) return [];
  const t = String(step.text);
  const out = [];
  const add = (s) => {
    const x = String(s || '').trim();
    if (x.length >= 2 && !out.includes(x)) out.push(x);
  };
  const actionM = t.match(/\*\*Action:\*\*\s*([^\n]+)/i) || t.match(/\bAction:\s*([^\n]+)/i);
  if (actionM) add(actionM[1].replace(/\*\*/g, ''));
  const qm = t.match(/"([^"]{2,80})"/) || t.match(/'([^']{2,80})'/);
  if (qm) add(qm[1]);
  const clickM = t.match(/\bclick\s+(?:on\s+)?(?:the\s+)?([^.!?\n]+)/i);
  if (clickM) {
    let c = clickM[1].trim().replace(/\*\*/g, '').replace(/\s+/g, ' ');
    c = c.replace(/\s+(button|link|tab)\s*$/i, ' $1').trim();
    add(c.slice(0, 120));
  }
  const lines = t
    .replace(/\*\*/g, '')
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
  if (lines[0]) add(lines[0].replace(/^\d+\.\s*/, '').slice(0, 200));
  for (const sep of [' → ', ' -> ', ' — ', ' – ', ' › ', ' > ']) {
    if (t.includes(sep)) {
      for (const part of t.split(sep)) {
        const chunk = part.replace(/\*\*/g, '').trim().slice(0, 120);
        if (chunk.length >= 2) add(chunk);
      }
    }
  }
  const setPriv = t.match(/\bsettings\s*(?:&|and)\s*privacy\b/i);
  if (setPriv) add(setPriv[0]);
  const norm = normSherpaFuzzyLabel(t);
  for (const w of norm.split(' ')) {
    /* Standalone "menu"/"log" etc. cause false positives; only attach longer signals. */
    if (w.length >= 5 && GL_SHERPA_SIGNAL_TOKENS.has(w)) add(w);
  }
  return out;
}

function extractSherpaActionLabelFromStep(step) {
  const labels = collectSherpaFuzzyLabelsFromStep(step);
  if (labels.length) return labels[0];
  if (!step?.text) return '';
  const lines = String(step.text)
    .replace(/\*\*/g, '')
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
  return (lines[0] || '').slice(0, 200);
}

function elementSherpaInteractiveLabel(el) {
  if (!(el instanceof Element)) return '';
  const al = el.getAttribute('aria-label') || '';
  const dc = el.getAttribute('data-control-name') || '';
  const ti = el.getAttribute('title') || '';
  let tl = '';
  if (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement
  ) {
    tl = (el.value && String(el.value).trim()) || el.placeholder || '';
  }
  if (!tl) tl = el.innerText || '';
  return normSherpaFuzzyLabel(`${al} ${tl} ${dc} ${ti}`.replace(/\s+/g, ' ').slice(0, 320));
}

function stepTextMentionsLanguageOrLocale(step) {
  const t = normSherpaFuzzyLabel(
    `${String(step?.text || '')} ${String(glActiveRoadmap?.intent || '')}`
  );
  return /\b(language|languages|locale|locales|idioma|sprache|translate|translation|localization|region)\b/.test(
    t
  );
}

function stepImpliesSettingsPrivacyChrome(step) {
  const t = normSherpaFuzzyLabel(String(step?.text || ''));
  return /\b(settings|privacy|account|preferences|password|security|sign\s*out|log\s*out)\b/.test(t);
}

/** Language / locale switchers (often beside real settings on psettings) — wrong spotlight if step is not about language. */
function elementIsSherpaLocaleLanguageNoise(el, step) {
  if (!(el instanceof Element)) return false;
  if (stepTextMentionsLanguageOrLocale(step)) return false;
  try {
    const href = (el instanceof HTMLAnchorElement && el.href) || el.getAttribute('href') || '';
    const h = String(href).toLowerCase();
    if (
      /locale|lang=|\/language|setlocale|chooselanguage|select-language|googtrans|\/intl\//i.test(h) &&
      !/mypreferences|psettings|privacy|data-privacy/i.test(h)
    ) {
      return true;
    }
    const lab = elementSherpaInteractiveLabel(el);
    if (
      /^(language|languages|idioma|sprache|locale)\b/.test(lab) ||
      /\bchange language\b/.test(lab) ||
      /\bselect language\b/.test(lab)
    ) {
      return true;
    }
    const dc = String(el.getAttribute('data-control-name') || '').toLowerCase();
    if (
      dc &&
      (/\blocale\b/.test(dc) || /\blanguage\b/.test(dc)) &&
      !/privacy|settings|psettings|mypreferences|account/i.test(dc)
    ) {
      return true;
    }
  } catch (_) {
    /* ignore */
  }
  return false;
}

/** Footer / legal crawls — deprioritize when the step is clearly header/settings chrome. */
function elementIsSherpaFooterNoiseForSettingsStep(el, step) {
  if (!(el instanceof Element) || !stepImpliesSettingsPrivacyChrome(step)) return false;
  if (stepTextMentionsLanguageOrLocale(step)) return false;
  try {
    if (
      el.closest(
        'footer,[role="contentinfo"],.artdeco-global-footer,.global-footer,.li-footer,[class*="global-footer"]'
      )
    ) {
      return true;
    }
  } catch (_) {
    /* ignore */
  }
  return false;
}

/** Wrong row when the task is data export but the model points at Account prefs (e.g. Autoplay). */
function elementIsSherpaLinkedInAutoplayPreferenceNoise(el, step) {
  if (!(el instanceof Element)) return false;
  const ctx = normSherpaFuzzyLabel(
    `${String(step?.text || '')} ${String(glActiveRoadmap?.intent || '')}`
  );
  if (!sherpaBlobSuggestsLinkedInDataPrivacyDownload(ctx)) return false;
  try {
    const href = (
      (el instanceof HTMLAnchorElement && el.href) ||
      String(el.getAttribute('href') || '')
    ).toLowerCase();
    if (
      /autoplay|\/settings\/display|\/settings\/visibility|mypreferences\/d\/settings\/(?!download)/.test(
        href
      ) &&
      !/data-privacy|download-my-data|categories\/data/.test(href)
    ) {
      return true;
    }
    const lab = elementSherpaInteractiveLabel(el);
    if (/\bautoplay\s+videos?\b/i.test(lab) && !/data|privacy|download|archive/i.test(href)) return true;
  } catch (_) {
    /* ignore */
  }
  return false;
}

function sherpaSpotlightTargetNoisePenalty(el, step) {
  let p = 0;
  if (elementIsSherpaLocaleLanguageNoise(el, step)) p -= 420000;
  if (elementIsSherpaFooterNoiseForSettingsStep(el, step)) p -= 380000;
  if (elementIsSherpaLinkedInPromoSidebarNoise(el, step)) p -= 480000;
  if (step && stepTextSuggestsMyNetworkContactsOrExport(step) && elementIsLinkedInPaidGrowthOrAdsLink(el)) {
    p -= 620000;
  }
  if (elementIsSherpaLinkedInAutoplayPreferenceNoise(el, step)) p -= 520000;
  return p;
}

/**
 * Fuzzy backup when AI cssSelector misses: match Step Action text to interactive DOM labels.
 * @returns {{ hit: Element, score: number } | null}
 */
function fuzzyFindInteractiveForSherpaActionScored(actionLabel, step) {
  const want = normSherpaFuzzyLabel(actionLabel);
  if (!want || want.length < 2 || !document.body) return null;
  const wantWords = want
    .split(' ')
    .filter((w) => w.length > 1 && !GL_SHERPA_FUZZY_STOPWORDS.has(w));
  const preferTop = step && stepImpliesPreferTopChrome(step);
  let best = null;
  let bestScore = -Infinity;
  let nodes;
  try {
    nodes = collectDeepMatchingElements(GL_SHERPA_INTERACTIVE_SELECTORS);
  } catch (_) {
    return null;
  }
  for (const el of nodes) {
    if (isInsideGlassHost(el)) continue;
    if (elementRejectForContactsExportSpotlightNoise(el, step)) continue;
    if (!elementPassesLinkedInMyNetworkNavGate(el, step)) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    const lab = elementSherpaInteractiveLabel(el);
    if (!lab) continue;
    let score = 0;
    if (lab === want) score = 120;
    else if (lab.includes(want) || want.includes(lab)) {
      score = 95 + Math.min(lab.length, want.length);
    } else if (wantWords.length) {
      const hits = wantWords.filter((w) => sherpaLabContainsToken(lab, w)).length;
      if (hits === wantWords.length) score = 70 + hits * 8;
      else if (hits > 0) {
        score = hits * 12;
        const hitSig = wantWords.some(
          (w) => sherpaLabContainsToken(lab, w) && GL_SHERPA_SIGNAL_TOKENS.has(w)
        );
        if (lab.length <= 32 && hitSig) score = Math.max(score, 78);
        else if (lab.length <= 28 && hits >= 2 && wantWords.length >= 4) score = Math.max(score, 58);
      }
    }
    if (preferTop && score >= 50) score += sherpaElementTopChromeBias(el);
    score += sherpaSpotlightTargetNoisePenalty(el, step);
    if (score > bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best && bestScore >= 55 ? { hit: best, score: bestScore } : null;
}

function fuzzyFindInteractiveForSherpaAction(actionLabel, step) {
  const r = fuzzyFindInteractiveForSherpaActionScored(actionLabel, step);
  return r ? r.hit : null;
}

function fuzzyFindInteractiveForSherpaStep(step) {
  let best = null;
  let bestScore = -Infinity;
  let bestLabel = '';
  for (const label of collectSherpaFuzzyLabelsFromStep(step)) {
    const r = fuzzyFindInteractiveForSherpaActionScored(label, step);
    if (r && r.score > bestScore) {
      bestScore = r.score;
      best = r.hit;
      bestLabel = label;
    }
  }
  return best && bestScore >= 55 ? { hit: best, label: bestLabel } : null;
}

/**
 * Among all deep-DOM matches for a selector, pick a visible node — prefer top chrome (header/nav)
 * so we do not spotlight the first random "support" or "donate" link in the article/footer.
 */
function pickBestVisibleHeuristicTarget(selector, refineStep = null) {
  if (!selector || !document.body) return null;
  let nodes = [];
  try {
    nodes = collectDeepMatchingElements(selector);
  } catch (_) {
    return null;
  }
  const vh = window.innerHeight;
  const vw = window.innerWidth;
  const headerBand = 220;
  let best = null;
  let bestScore = -1;
  for (const el of nodes) {
    if (!(el instanceof Element) || isInsideGlassHost(el)) continue;
    if (elementIsSherpaLocaleLanguageNoise(el, refineStep)) continue;
    if (elementIsSherpaFooterNoiseForSettingsStep(el, refineStep)) continue;
    if (elementRejectForContactsExportSpotlightNoise(el, refineStep)) continue;
    if (refineStep && !elementPassesLinkedInMyNetworkNavGate(el, refineStep)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 3 || r.height < 3) continue;
    const onScreen = r.bottom > 12 && r.top < vh - 12 && r.right > 12 && r.left < vw - 12;
    if (!onScreen) continue;
    let score = Math.min(r.width * r.height, 120000);
    if (r.top >= 0 && r.top < headerBand) score += 200000;
    if (r.top < -2) score -= 8000;
    /* Prefer main column over aside for settings-like flows (LinkedIn language often in left rail). */
    try {
      if (refineStep && stepImpliesSettingsPrivacyChrome(refineStep)) {
        if (el.closest('aside,.scaffold-layout__aside,.scaffold-layout__sidebar')) score -= 120000;
        if (el.closest('main,[role="main"],.scaffold-layout__main,.scaffold-layout__content')) score += 80000;
      }
      if (refineStep && stepTextSuggestsMyNetworkContactsOrExport(refineStep)) {
        const asideSel =
          'aside,.scaffold-layout__aside,.scaffold-layout__sidebar,[class*="scaffold-layout__aside"]';
        const inAside = el.closest(asideSel);
        if (stepTextMentionsConnectionsInLinkedInSidebar(refineStep)) {
          const href = (
            (el instanceof HTMLAnchorElement && el.href) ||
            String(el.getAttribute('href') || '')
          ).toLowerCase();
          const lab = elementSherpaInteractiveLabel(el);
          const looksConnections =
            /invite-connect\/connections|\/mynetwork\/[^/]*connections/i.test(href) ||
            /^connections\b/i.test(lab);
          if (inAside && looksConnections) score += 360000;
          else if (inAside) score += 140000;
          if (
            el.closest(
              '[role="banner"],header,.global-nav,#global-nav,.global-navigation,[data-test-global-nav]'
            )
          ) {
            score -= 140000;
          }
        } else {
          if (inAside) score -= 220000;
          if (
            el.closest(
              '[role="banner"],header,.global-nav,#global-nav,.global-navigation,[data-test-global-nav]'
            )
          ) {
            score += 280000;
          }
        }
      }
    } catch (_) {
      /* ignore */
    }
    if (score > bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

function trySpotlightResolvedHeuristicElement(el, education, debugTag, trackOpts) {
  if (!el || !(el instanceof Element) || isInsideGlassHost(el)) return false;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return false;
  pushDebugAttemptedSelector(debugTag);
  positionSpotlight(el, { bounce: true, education: !!education, notifyTakeMe: true });
  attachSpotlightTracking(el, trackOpts || {});
  return true;
}

/**
 * Keyword-gated CSS heuristics when the model selector misses (e.g. news Donate in header).
 * Uses multi-match scoring — avoids wrong first hit from deepQuerySelector (e.g. footer "support").
 */
function trySherpaHeuristicSpotlight(first, intent, trackOpts) {
  if (!first || !document.body) return false;
  const blob = normSherpaFuzzyLabel(`${first.text || ''} ${intent || ''}`);
  const patterns = [];
  const pathLower = (location.pathname || '').toLowerCase();
  const onLinkedInPrefs =
    isLinkedInHostname() && /\/mypreferences\//i.test(pathLower);
  /* Archive export: try Me + in-page data targets before generic nav heuristics. */
  if (isLinkedInHostname() && linkedInExportDefaultsToDataArchiveIntent(intent)) {
    if (
      /\b(data\s+privacy|download\s*(my\s*)?data|get\s+a\s+copy|request\s+archive|data\s+archive)\b/i.test(
        blob
      ) ||
      (onLinkedInPrefs &&
        /\b(data\s+privacy|download|archive|copy\s+of\s+your\s+data)\b/i.test(blob))
    ) {
      patterns.push(
        'a[href*="download-my-data" i]',
        'a[href*="/download-my-data" i]',
        'a[href*="data-privacy" i]',
        'a[href*="/categories/data-privacy" i]',
        'a[href*="/mypreferences/d/categories/data-privacy" i]',
        '[data-test-settings-nav] a[href*="data-privacy" i]',
        'aside a[href*="download-my-data" i]',
        'aside a[href*="data-privacy" i]',
        'nav a[href*="download-my-data" i]',
        'main a[href*="data-privacy" i]',
        '[aria-label*="Data privacy" i]',
        '[aria-label*="Download my data" i]'
      );
    }
    if (
      /\b(profile|photo|avatar|me\s+menu|your\s+profile|top\s+bar|header)\b/i.test(blob) ||
      /\bclick\s+(on\s+)?me\b/.test(blob) ||
      (/\bme\b/.test(blob) &&
        /\b(header|bar|icon|photo|dropdown|menu|picture|avatar)\b/.test(blob)) ||
      (/\bsettings\b/.test(blob) &&
        /\bprivacy\b/.test(blob) &&
        !/\bmy\s+network\b/i.test(String(first?.text || '')))
    ) {
      patterns.push(
        'button[data-test-global-nav-me-menu-trigger]',
        '[data-test-global-nav-me-menu-trigger]',
        '[data-test-global-nav] button[data-test-global-nav-me-menu-trigger]'
      );
    }
  }
  if (isLinkedInHostname() && stepTextMentionsConnectionsInLinkedInSidebar(first)) {
    patterns.push(
      'aside a[href*="/mynetwork/invite-connect/connections" i]',
      'aside a[href*="invite-connect/connections" i]',
      'a[href*="/mynetwork/invite-connect/connections" i]',
      'nav a[href*="invite-connect/connections" i]',
      '.mn-community-summary a[href*="connections" i]',
      'a[data-control-name*="connections" i]',
      '[aria-label^="Connections" i]',
      '[aria-label*="Connections (" i]'
    );
  }
  if (/\bdonate\b/.test(blob) || /\bgiving\b/.test(blob) || /\bcontribute\b/.test(blob)) {
    patterns.push(
      'header a[href*="donate" i]',
      'nav a[href*="donate" i]',
      '[role="banner"] a[href*="donate" i]',
      'a[href*="donate" i]',
      '[aria-label*="donate" i]',
      'button[aria-label*="donate" i]',
      'a[href*="donate"]',
      'a[href*="Donate"]',
      'a[href*="giving" i]'
    );
  }
  if (/\bsubscribe\b/.test(blob) || /\bmembership\b/.test(blob) || /\bnewsletter\b/.test(blob)) {
    patterns.push(
      'header a[href*="subscribe" i]',
      'nav a[href*="subscribe" i]',
      'a[href*="subscribe" i]',
      'a[href*="membership" i]',
      '[aria-label*="subscribe" i]',
      'a[href*="subscribe"]'
    );
  }
  if (/\bsearch\b/.test(blob)) {
    patterns.push('input[type="search"]', '[aria-label*="search" i]');
  }
  if (
    /\bsettings\b/.test(blob) ||
    /\bprivacy\b/.test(blob) ||
    /\bdata\s*privacy\b/.test(blob) ||
    /\bmypreferences\b/.test(blob) ||
    /\bpsettings\b/.test(blob) ||
    /\baccount\s+preferences\b/.test(blob)
  ) {
    patterns.push(
      '[data-test-global-nav-menu] a[href*="psettings" i]',
      '[data-test-global-nav-menu] a[href*="mypreferences" i]',
      '.artdeco-dropdown__content-inner a[href*="mypreferences" i]',
      '.artdeco-dropdown__content-inner a[href*="psettings" i]',
      '.artdeco-dropdown__content a[href*="mypreferences" i]',
      'a[data-control-name*="settings_and_privacy" i]',
      'a[data-control-name*="settings" i]',
      'div[role="menu"] a[href*="mypreferences" i]',
      '[aria-label*="Settings and privacy" i]',
      '[aria-label*="Settings & privacy" i]',
      'a[href*="/psettings/" i]'
    );
  }
  if (
    sherpaBlobSuggestsMyNetworkOrContactsExport(blob) &&
    !suppressLinkedInMyNetworkHeuristicsForArchiveExportStep(first, intent)
  ) {
    patterns.push(
      'a[data-control-name*="nav_mynetwork" i]',
      '[data-test-global-nav] a[href*="mynetwork" i]',
      '#global-nav a[href*="/mynetwork" i]',
      '.global-nav a[href*="/mynetwork" i]',
      '[role="banner"] a[href*="/mynetwork" i]',
      'header.global-nav a[href*="/mynetwork" i]',
      'header a[href*="/mynetwork" i]',
      'nav a[href*="/mynetwork" i]',
      'a[href*="/mynetwork/" i]',
      '[aria-label*="My Network" i]'
    );
  }
  if (sherpaBlobSuggestsLinkedInDataPrivacyDownload(blob)) {
    patterns.push(
      'a[href*="download-my-data" i]',
      'a[href*="/download-my-data" i]',
      'a[href*="data-privacy" i]',
      'a[href*="/categories/data-privacy" i]',
      'a[href*="/mypreferences/d/categories/data-privacy" i]',
      '[data-test-settings-nav] a[href*="data-privacy" i]',
      'aside a[href*="download-my-data" i]',
      'aside a[href*="data-privacy" i]',
      'nav a[href*="download-my-data" i]',
      '[aria-label*="Data privacy" i]',
      '[aria-label*="Download my data" i]'
    );
  }
  const seen = new Set();
  for (const sel of patterns) {
    if (seen.has(sel)) continue;
    seen.add(sel);
    try {
      const el = pickBestVisibleHeuristicTarget(sel, first);
      if (
        el &&
        trySpotlightResolvedHeuristicElement(
          el,
          !!first.education,
          `[heuristic:${sel.slice(0, 100)}]`,
          trackOpts
        )
      ) {
        return true;
      }
    } catch (_) {
      /* continue */
    }
  }
  return false;
}

function pickRoadmapStepDisplayText(x) {
  let t = String(
    x.stepText ??
      x.step_text ??
      x.text ??
      x.title ??
      x.label ??
      x.instruction ??
      x.description ??
      x.detail ??
      x.name ??
      x.step ??
      ''
  )
    .trim()
    .slice(0, 280);
  if (/^\d{1,3}$/.test(t)) t = '';
  return t;
}

function syntheticStepTextForCssSelector(cssSelector) {
  const s = String(cssSelector || '').trim();
  if (!s) return '';
  const disp = s.length > 80 ? `${s.slice(0, 77)}…` : s;
  return `Click the highlighted control (${disp})`;
}

function normalizeRoadmapStepsFromBrainResult(result) {
  const raw = result?.roadmapSteps ?? result?.roadmap_steps;
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (let i = 0; i < raw.length && out.length < 5; i++) {
    const x = raw[i];
    if (!x || typeof x !== 'object') continue;
    let text = pickRoadmapStepDisplayText(x);
    const cssSelector =
      typeof x.cssSelector === 'string'
        ? x.cssSelector.trim()
        : typeof x.css_selector === 'string'
          ? x.css_selector.trim()
          : '';
    if (!text && cssSelector) text = syntheticStepTextForCssSelector(cssSelector);
    if (!text) continue;
    const education = !!(x?.education ?? x?.isEducation);
    out.push({ text, cssSelector, education });
  }
  return out;
}

function mergeTopLevelIntoFirstRoadmapStep(steps, result) {
  if (!steps.length) return steps;
  const s = steps.map((x) => ({ ...x }));
  if (s[0].cssSelector) return s;
  const topEdu = String(result?.educationHighlightSelector || result?.education_highlight_selector || '').trim();
  const topCtl = String(result?.cssSelector || '').trim();
  if (topEdu) s[0] = { ...s[0], cssSelector: topEdu, education: true };
  else if (topCtl) s[0] = { ...s[0], cssSelector: topCtl, education: !!s[0].education };
  return s;
}

function stripInlineMarkdownBold(s) {
  return String(s || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1');
}

function parseFallbackRoadmapFromPlanText(plan) {
  const raw = String(plan || '');
  const steps = [];
  const reNumbered = /^(?:\s*[-*•]?\s*)?(?:step\s*)?(\d+)\s*[.):\-–]\s*(.+)$/i;
  for (const line of raw.split(/\n/)) {
    const m = line.trim().match(reNumbered);
    if (m) {
      const body = stripInlineMarkdownBold(m[2].trim()).slice(0, 280);
      if (!body || /^\d{1,3}$/.test(body)) continue;
      steps.push({
        text: body,
        cssSelector: '',
        education: false,
      });
    }
    if (steps.length >= 5) break;
  }
  if (steps.length) return steps.slice(0, 5);

  const bulletRe = /^\s*[-*•]\s+(.+)$/;
  for (const line of raw.split(/\n/)) {
    const m = line.match(bulletRe);
    if (m) {
      const body = stripInlineMarkdownBold(m[1].trim()).slice(0, 280);
      if (body.length >= 2 && !/^\d{1,3}$/.test(body)) {
        steps.push({ text: body, cssSelector: '', education: false });
      }
    }
    if (steps.length >= 5) break;
  }
  if (steps.length) return steps.slice(0, 5);

  const paras = raw
    .split(/\n\s*\n/)
    .map((p) => stripInlineMarkdownBold(p.replace(/\s*\n\s*/g, ' ').trim()))
    .filter((p) => p.length >= 8);
  for (const p of paras) {
    steps.push({
      text: p.slice(0, 280),
      cssSelector: '',
      education: false,
    });
    if (steps.length >= 5) break;
  }
  return steps.slice(0, 5);
}

function setupUniversalRoadmapFromBrainResult(result, plan, intent) {
  glLastRoadmapWasVaultSnap = false;
  let steps = normalizeRoadmapStepsFromBrainResult(result);
  if (!steps.length) steps = parseFallbackRoadmapFromPlanText(plan);
  steps = mergeTopLevelIntoFirstRoadmapStep(steps, result).slice(0, 5);
  if (!steps.length) {
    const reasoning = extractBrainReasoning(result);
    const planTrim = String(plan || '').trim();
    let snippet = '';
    if (planTrim) snippet = planTrim.replace(/\s+/g, ' ').trim();
    else if (reasoning) snippet = reasoning.replace(/\s+/g, ' ').trim();
    if (snippet) {
      const cap = 240;
      if (snippet.length > cap) snippet = `${snippet.slice(0, cap - 1)}…`;
      steps = mergeTopLevelIntoFirstRoadmapStep(
        [{ text: snippet, cssSelector: '', education: false }],
        result
      ).slice(0, 5);
    }
  }
  if (!steps.length) {
    clearUniversalRoadmapState();
    clearSolveLatencyMarkIfPending();
    return;
  }
  glActiveRoadmap = {
    steps,
    currentIndex: 0,
    active: true,
    intent: String(intent || '').slice(0, 500),
    vaultPathId: '',
  };
  renderRoadmapChecklistDom();
  expandIndustrialMainUi();
  recordSolveToRoadmapLatency('brain_roadmap');
  ensureUniversalRoadmapSpotlightObserver();
  scheduleUniversalRoadmapNavRetries();
}

/**
 * General-intent Brain answers are chat-first (no checklist / spotlight). Page intent keeps roadmap + ring.
 */
function applyUniversalBrainSurfaceFromResult(result, plan, intent) {
  if (result && result.intentKind === 'general') {
    clearUniversalRoadmapState();
    return null;
  }
  setupUniversalRoadmapFromBrainResult(result, plan, intent);
  return universalApplyFirstSpotlight(result);
}

/** Non-empty chat body when planText is blank but roadmap or reasoning exists. */
function buildSolveChatDisplayPlan(result, planText) {
  const p = String(planText || '').trim();
  if (p) return p;
  if (glActiveRoadmap?.steps?.length) {
    return glActiveRoadmap.steps.map((s) => s.text).filter(Boolean).join('\n\n');
  }
  const rsn = extractBrainReasoning(result);
  if (rsn) return rsn.length > 900 ? `${rsn.slice(0, 897)}…` : rsn;
  return '';
}

function renderRoadmapChecklistDom() {
  const panel = getGlEl('gl-roadmap-panel');
  if (!panel || !glActiveRoadmap?.steps?.length) return;
  panel.classList.remove('gl-hidden');
  const ol = document.createElement('ol');
  ol.className = 'gl-roadmap-checklist';
  ol.setAttribute('start', '1');
  ol.setAttribute('aria-label', 'Roadmap steps 1 through 5');
  glActiveRoadmap.steps.slice(0, 5).forEach((st) => {
    const li = document.createElement('li');
    li.className = 'gl-roadmap-item';
    li.textContent = st.text;
    ol.appendChild(li);
  });
  panel.innerHTML = '';
  panel.appendChild(ol);
  updateRoadmapChecklistUi();
  syncObsidianMainUiRoadmapHeight();
}

function updateRoadmapChecklistUi() {
  if (!glActiveRoadmap) return;
  const panel = getGlEl('gl-roadmap-panel');
  const items = panel?.querySelectorAll('.gl-roadmap-item');
  if (!items?.length) return;
  const idx = glActiveRoadmap.currentIndex;
  items.forEach((li, i) => {
    li.classList.toggle('gl-roadmap-item--done', i < idx);
    li.classList.toggle('gl-roadmap-item--active', i === idx && idx < glActiveRoadmap.steps.length);
  });
}

/** Records attempted selectors in debug trace, then applies edu/ctl spotlight. */
function applyBrainSpotlightFromResultWithTrace(result) {
  if (!result) return null;
  const edu = String(
    result.educationHighlightSelector || result.education_highlight_selector || ''
  ).trim();
  const sel = String(result.cssSelector || '').trim();
  if (edu) pushDebugAttemptedSelector(edu);
  if (sel) pushDebugAttemptedSelector(sel);
  return applyBrainSpotlightFromResult(result);
}

/**
 * First AI response: prefer roadmap step 0 selector on live DOM, else brain result selectors.
 * @returns {'edu'|'ctl'|null}
 */
function universalApplyFirstSpotlight(result) {
  if (!glActiveRoadmap?.steps?.length) {
    return applyBrainSpotlightFromResultWithTrace(result);
  }
  const first = glActiveRoadmap.steps[0];
  const roadmapIntent = String(glActiveRoadmap.intent || '').slice(0, 500);
  const attemptedSel = [];
  const preferSherpaFirst = sherpaPreferHeuristicsBeforeCssSelector(first.text, roadmapIntent);

  const umTrack = { wireUniversalRoadmapClick: true };
  if (preferSherpaFirst && trySherpaHeuristicSpotlight(first, roadmapIntent, umTrack)) {
    if (glActiveRoadmap?.active && !currentWorkflow) scheduleUniversalRoadmapNavRetries();
    return first.education ? 'edu' : 'ctl';
  }

  if (first.cssSelector) {
    pushDebugAttemptedSelector(first.cssSelector);
    attemptedSel.push(first.cssSelector.slice(0, 160));
    if (
      trySpotlightCssSelector(first.cssSelector, {
        education: !!first.education,
        refineStep: first,
        wireUniversalRoadmapClick: true,
      })
    ) {
      if (glActiveRoadmap?.active && !currentWorkflow) scheduleUniversalRoadmapNavRetries();
      return first.education ? 'edu' : 'ctl';
    }
  }

  if (trySpotlightInsideOpenMenusForRoadmap()) {
    if (glActiveRoadmap?.active && !currentWorkflow) scheduleUniversalRoadmapNavRetries();
    return first.education ? 'edu' : 'ctl';
  }

  if (!preferSherpaFirst && trySherpaHeuristicSpotlight(first, roadmapIntent, umTrack)) {
    if (glActiveRoadmap?.active && !currentWorkflow) scheduleUniversalRoadmapNavRetries();
    return first.education ? 'edu' : 'ctl';
  }

  let kind = applyBrainSpotlightFromResultWithTrace(result);
  if (!kind && result && result.intentKind !== 'general') {
    const fuzzy = fuzzyFindInteractiveForSherpaStep(first);
    if (fuzzy) {
      pushDebugAttemptedSelector(`[fuzzy-action:${fuzzy.label.slice(0, 56)}]`);
      positionSpotlight(fuzzy.hit, {
        bounce: true,
        education: !!first.education,
        notifyTakeMe: true,
      });
      attachSpotlightTracking(fuzzy.hit, umTrack);
      kind = first.education ? 'edu' : 'ctl';
    }
  }

  if (!kind && result && result.intentKind !== 'general') {
    const labels = collectSherpaFuzzyLabelsFromStep(first);
    ingestNeuralReasoning(
      `[Spotlight miss] step0 css="${(first.cssSelector || '').slice(0, 120)}"; tried=${attemptedSel.join(' | ') || 'none'}; fuzzyLabels=${labels.length}`
    );
  }
  if (glActiveRoadmap?.active && !currentWorkflow) scheduleUniversalRoadmapNavRetries();
  return kind;
}

function closeGlassSidebarImmediate() {
  enterHumbleMode();
}

function openGlassProfessionalFromAnchor() {
  const panel = getChatIsland();
  const anchor = getGlEl('gl-ghost-anchor');
  if (!panel) return;
  hostEl?.classList.remove('glass-layer-host--sentinel-collapsed');
  if (hostEl) delete hostEl.dataset.glSentinelCollapsed;
  setGlassSidebarActive(true);
  showUniversalIntentUi({ preserveChat: true, preserveInstruction: false });
  collapseIndustrialMainUiForDiamondOpen();
  panel.classList.remove('gl-chat-island--theater');
  getGlEl('gl-theater-btn')?.setAttribute('aria-pressed', 'false');
  panel.style.setProperty('width', `${GL_PROFESSIONAL_W}px`, 'important');
  panel.style.setProperty('height', `${GL_PROFESSIONAL_H}px`, 'important');
  void storageLocalGet(GL_CHATBOX_LAYOUT_KEY).then((r) => {
    const prev = r[GL_CHATBOX_LAYOUT_KEY];
    const L = typeof prev === 'object' && prev ? { ...prev } : {};
    L.width = GL_PROFESSIONAL_W;
    L.height = GL_PROFESSIONAL_H;
    delete L.theater;
    void storageLocalSet({ [GL_CHATBOX_LAYOUT_KEY]: L });
  });
  anchor?.classList.add('gl-hidden');
  activateGreenRim();
  slamGlassLayerHostToFront();
  bindUniversalIntentBar();
  void persistGlassShellState();
}

/** After Solve timeout — spotlight first useful search/nav control on the live page. */
function runUniversalLocalStrategyScan() {
  if (!document.body) return false;
  const selectors = [
    '[aria-label="Search"]',
    'input.search-global-typeahead__input',
    'input[type="search"]',
    'input[name="q"]',
    'input[name="query"]',
    '[aria-label*="search" i]',
    'form[role="search"] input:not([type="hidden"])',
    'a[href*="search"]',
    '#searchform input',
    'header input[type="text"]',
  ];
  for (const sel of selectors) {
    try {
      const el = deepQuerySelector(sel);
      if (!el || !(el instanceof Element) || isInsideGlassHost(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      pushDebugAttemptedSelector(sel);
      positionSpotlight(el, { bounce: true, notifyTakeMe: true });
      attachSpotlightTracking(el);
      glLog('scan', '[Solve timeout] Local strategy spotlight', sel);
      return true;
    } catch (_) {
      /* continue */
    }
  }
  glLog('warn', '[Solve timeout] Local strategy scan — no obvious search/nav control');
  return false;
}

function detachUniversalRoadmapStepClickAdvance() {
  if (glUniversalRoadmapAdvanceTimer != null) {
    clearTimeout(glUniversalRoadmapAdvanceTimer);
    glUniversalRoadmapAdvanceTimer = null;
  }
  if (glUniversalRoadmapClickEl && glUniversalRoadmapClickHandler) {
    try {
      glUniversalRoadmapClickEl.removeEventListener('click', glUniversalRoadmapClickHandler, true);
    } catch (_) {
      /* ignore */
    }
  }
  glUniversalRoadmapClickEl = null;
  glUniversalRoadmapClickHandler = null;
}

/**
 * Vault workflows use attachClickDetection; universal roadmap only advanced on URL (B.5) before.
 * Trusted clicks on the spotlight target advance when navigation does not change pathname.
 * If B.5 already incremented currentIndex, we no-op (avoids double advance).
 */
function attachUniversalRoadmapStepClickAdvance(el) {
  detachUniversalRoadmapStepClickAdvance();
  if (
    !(el instanceof Element) ||
    !hostEl ||
    glNeuralRuntimeLost ||
    isGhostMode() ||
    currentWorkflow ||
    !glActiveRoadmap?.active ||
    !glActiveRoadmap.steps?.length
  ) {
    return;
  }
  glUniversalRoadmapClickEl = el;
  const fromIndex = glActiveRoadmap.currentIndex;
  glUniversalRoadmapClickHandler = (ev) => {
    if (!ev.isTrusted) return;
    const t = ev.target;
    if (!(t instanceof Node)) return;
    try {
      if (t !== el && !el.contains(t)) return;
    } catch (_) {
      return;
    }
    detachUniversalRoadmapStepClickAdvance();
    showFeedback('✓ Moving to next step…');
    glUniversalRoadmapAdvanceTimer = setTimeout(() => {
      glUniversalRoadmapAdvanceTimer = null;
      applyUniversalRoadmapStepClickAdvance(fromIndex);
    }, 520);
  };
  el.addEventListener('click', glUniversalRoadmapClickHandler, true);
}

function applyUniversalRoadmapStepClickAdvance(fromIndex) {
  if (currentWorkflow || !glActiveRoadmap?.active || !glActiveRoadmap.steps?.length) return;
  if (glActiveRoadmap.currentIndex !== fromIndex) return;
  const n = glActiveRoadmap.steps.length;
  const i = glActiveRoadmap.currentIndex;
  if (i < 0 || i >= n) return;
  const next = i + 1;
  glActiveRoadmap.currentIndex = next;
  updateRoadmapChecklistUi();
  clearActiveGlassState({ flushIntentNorm: false });
  if (next >= n) {
    const deferMiracle = shouldDeferLinkedInExportMiracleCelebration();
    glActiveRoadmap.active = false;
    disconnectUniversalRoadmapSpotlightObserver();
    const pid = glActiveRoadmap.vaultPathId;
    if (pid && !deferMiracle) {
      submitVaultSuccessSignal(pid, location.href, { source: 'implicit_roadmap_complete_click' });
    }
    if (!deferMiracle) {
      showSeaGlassMiracleToast(buildMiracleFrictionToastText());
    }
  } else {
    ensureUniversalSolveIslandInteractive();
    ensureUniversalRoadmapSpotlightObserver();
    scheduleUniversalRoadmapNavRetries();
    requestAnimationFrame(() => {
      glSafeObserverRun('roadmap after click advance', refreshUniversalRoadmapSpotlightForCurrentStep);
    });
  }
  void persistUniversalRoadmapState();
  void persistGlassShellState();
}

// requestAnimationFrame loop — re-positions the spotlight every frame (~60fps).
// This makes the ring "velcro" to the element during smooth scrolling, zoom,
// and dynamic layout shifts without any scroll/resize event lag.
function attachSpotlightTracking(el, trackOpts = {}) {
  detachSpotlightTracking();
  if (!el || !hostEl) return;

  let active = true;
  let lastT = NaN;
  let lastL = NaN;
  let lastW = NaN;
  let lastH = NaN;

  function rafLoop() {
    if (!active || !hostEl) return;
    const extras = elementIsInsideOpenDropdownSurface(el)
      ? []
      : collectOpenDropdownSurfacesForSpotlight(el);
    const r = unionViewportRectsForSpotlight([el, ...extras]);
    if (r.top !== lastT || r.left !== lastL || r.width !== lastW || r.height !== lastH) {
      lastT = r.top;
      lastL = r.left;
      lastW = r.width;
      lastH = r.height;
      positionSpotlight(el, { skipScroll: true, notifyTakeMe: false });
    }
    hostEl._glRafId = requestAnimationFrame(rafLoop);
  }

  hostEl._glRafStop = () => { active = false; };
  hostEl._glRafId   = requestAnimationFrame(rafLoop);

  if (trackOpts.wireUniversalRoadmapClick) {
    attachUniversalRoadmapStepClickAdvance(el);
  }
}

function detachSpotlightTracking() {
  detachUniversalRoadmapStepClickAdvance();
  if (!hostEl) return;
  if (hostEl._glRafStop) { hostEl._glRafStop(); hostEl._glRafStop = null; }
  if (hostEl._glRafId)   { cancelAnimationFrame(hostEl._glRafId); hostEl._glRafId = null; }
}

/**
 * Tear down spotlight ring, click monitor, action chrome, and optional intent-norm cache.
 * Call before applying a new universal intent or a fresh DRAW_SPOTLIGHT selector.
 */
function clearActiveGlassState(options = {}) {
  const flushIntentNorm = options.flushIntentNorm !== false;
  try {
    detachClickDetection();
  } catch (_) {
    /* ignore */
  }
  try {
    hideSpotlight();
  } catch (_) {
    /* ignore */
  }
  try {
    detachSpotlightTracking();
  } catch (_) {
    /* ignore */
  }
  try {
    const act = getGlEl('gl-actions');
    if (act) act.innerHTML = '';
  } catch (_) {
    /* ignore */
  }
  const w = getGlEl('gl-warning');
  if (w) w.classList.add('gl-hidden');
  try {
    document
      .querySelectorAll(
        '[data-glass-layer-overlay="1"], svg[data-glass-layer-overlay], [data-glass-layer-ring="1"]'
      )
      .forEach((n) => n.remove());
  } catch (_) {
    /* ignore */
  }
  try {
    document.querySelectorAll('[data-glass-layer-highlight="1"]').forEach((n) => {
      n.classList.remove('glass-layer-dom-highlight');
      n.removeAttribute('data-glass-layer-highlight');
    });
  } catch (_) {
    /* ignore */
  }
  try {
    document.querySelectorAll('.glass-layer-dom-highlight').forEach((n) => {
      n.classList.remove('glass-layer-dom-highlight');
      n.removeAttribute('data-glass-layer-highlight');
    });
  } catch (_) {
    /* ignore */
  }
  if (flushIntentNorm) glPrevUniversalIntentNorm = null;
}

// ─────────────────────────────────────────────
// 6a. LIVE MAP — structured console logging
//
//  Every search attempt, cascade hit, navigation event, and fuzzy recovery
//  is logged to the console in a colour-coded format so the extension's
//  "thinking" is fully transparent and auditable.
// ─────────────────────────────────────────────

const GL_STYLES = {
  scan  : 'color:#6366F1; font-weight:700; font-family:monospace',
  found : 'color:#10B981; font-weight:700; font-family:monospace',
  fuzzy : 'color:#F59E0B; font-weight:700; font-family:monospace',
  map   : 'color:#3B82F6; font-weight:700; font-family:monospace',
  nav   : 'color:#8B5CF6; font-weight:700; font-family:monospace',
  warn  : 'color:#EF4444; font-weight:700; font-family:monospace',
};
const GL_ICONS = {
  scan: '🔍', found: '✅', fuzzy: '🧲', map: '🗺️', nav: '→', warn: '⚠️',
};

function glLog(type, message, detail) {
  const style = GL_STYLES[type] || GL_STYLES.map;
  const icon  = GL_ICONS[type]  || '•';
  const tag   = `%c[Glass Layer ${icon}]`;
  detail !== undefined
    ? console.log(`${tag} ${message}`, style, detail)
    : console.log(`${tag} ${message}`, style);
}

// ─────────────────────────────────────────────
// 6b. CALCULATING STATE — shown on page-change transitions
// ─────────────────────────────────────────────

function showCalculating() {
  hideSpotlight();
  clearActions();
  setInstruction('Calculating next step…');
  setHint('Scout is reading the new page…');
}

// ─────────────────────────────────────────────
// 6. SELF-HEALING PRIORITY CASCADE
//
//  Level 1 — CSS selectors (selector + fallbackSelectors from step)
//  Level 2 — aria-label substring (step.ariaSearch)
//  Level 3 — visible text content on interactive elements (step.textSearch)
//  Level 4 — semantic fuzzy keyword search (step.semanticKeywords array)
// ─────────────────────────────────────────────

function findByAriaLabel(searchText) {
  const term = searchText.toLowerCase();
  for (const el of collectDeepMatchingElements('[aria-label]')) {
    if (el.offsetParent === null) continue;
    if ((el.getAttribute('aria-label') || '').toLowerCase().includes(term)) return el;
  }
  return null;
}

function findByText(searchText) {
  const term = searchText.toLowerCase();

  // ── Pass 1: Exact / prefix match on compact interactive elements ──
  const interactive = document.querySelectorAll(
    'a, button, label, [role="button"], [role="radio"], [role="option"]'
  );
  for (const el of interactive) {
    if (el.offsetParent === null) continue;
    const text = (el.textContent || '').trim().toLowerCase();
    if (text === term || text.startsWith(term)) {
      return resolveClickable(el);
    }
  }

  // ── Pass 2: Contains match — keep to small elements to avoid giant containers ──
  const broader = document.querySelectorAll(
    'a, button, label, li, span, p, h3, h4, [role="button"], [role="radio"], [role="option"]'
  );
  for (const el of broader) {
    if (el.offsetParent === null) continue;
    const text = (el.textContent || '').trim().toLowerCase();
    if (text.length < 300 && text.includes(term)) {
      return resolveClickable(el);
    }
  }
  return null;
}

// For labels: resolve to their associated input rather than the label itself
function resolveClickable(el) {
  if (el.tagName === 'LABEL') {
    if (el.htmlFor) {
      const input = document.getElementById(el.htmlFor);
      if (input) return input;
    }
    const input = el.querySelector('input, button');
    if (input) return input;
  }
  return el;
}

// Tier 3: Spatial proximity scan.
// Finds the anchor element by text (step.spatialAnchor), then returns the
// closest interactive element within SEARCH_RADIUS px below it whose text
// matches step.semanticHint keywords.  This is resilient to ID/class changes
// because it reasons about *position on the page* rather than DOM attributes.
function findBySpatialProximity(step) {
  const anchorText = step.spatialAnchor;
  if (!anchorText) return null;

  const anchorEl = findByText(anchorText);
  if (!anchorEl) {
    glLog('scan', `Spatial scan: anchor "${anchorText}" not found on page`);
    return null;
  }

  const anchorRect    = anchorEl.getBoundingClientRect();
  const anchorAbsBot  = anchorRect.bottom + window.scrollY;
  const SEARCH_RADIUS = 450; // px below anchor bottom edge

  const hint     = step.semanticHint || '';
  const keywords = hint
    ? [hint.toLowerCase()]
    : (step.semanticKeywords || []).map(k => k.toLowerCase());

  const candidates = document.querySelectorAll(
    'a, button, input[type="radio"], label, [role="radio"], [role="button"], [role="option"]'
  );

  let bestEl   = null;
  let bestDist = Infinity;

  for (const el of candidates) {
    if (el.offsetParent === null) continue;
    const rect    = el.getBoundingClientRect();
    const absTop  = rect.top + window.scrollY;
    const dist    = absTop - anchorAbsBot;

    if (dist < -10 || dist > SEARCH_RADIUS) continue; // must be at or below anchor

    const text = (
      (el.textContent || '') + ' ' + (el.getAttribute('aria-label') || '')
    ).toLowerCase().trim();

    if (keywords.length === 0 || keywords.some(k => text.includes(k))) {
      if (dist < bestDist) { bestDist = dist; bestEl = resolveClickable(el); }
    }
  }

  if (bestEl) glLog('found', `Spatial scan: element found ${bestDist.toFixed(0)}px below "${anchorText}"`, bestEl);
  else        glLog('scan',  `Spatial scan miss — nothing within ${SEARCH_RADIUS}px of "${anchorText}"`);

  return bestEl;
}

// Level 4: Semantic fuzzy search driven by step.semanticKeywords from workflows.json.
// Scores every candidate element by how specifically it matches any keyword —
// shorter elements score higher to avoid returning giant layout containers.
function findBySemanticKeywords(keywords) {
  const terms = keywords.map(k => k.toLowerCase());

  const candidates = document.querySelectorAll(
    'a, button, input, label, li, span, h1, h2, h3, h4, ' +
    '[role="button"], [role="radio"], [role="option"], [role="menuitem"]'
  );

  let bestEl    = null;
  let bestScore = 0;
  let bestTerm  = '';

  for (const el of candidates) {
    if (el.offsetParent === null) continue;
    const text = (
      (el.textContent || '') + ' ' + (el.getAttribute('aria-label') || '')
    ).toLowerCase().trim();
    if (!text) continue;

    for (const term of terms) {
      if (text.includes(term)) {
        // Prefer the most specific (shortest) element containing the keyword
        const score = 1000 / (text.length + 1);
        if (score > bestScore) {
          bestScore = score;
          bestEl    = resolveClickable(el);
          bestTerm  = term;
        }
      }
    }
  }

  if (bestEl) glLog('fuzzy', `Semantic recovery matched keyword "${bestTerm}"`, bestEl);
  return bestEl;
}

function findElement(step) {
  if (!step.selector && step.actionType === 'done') return null;
  _lastFindLevel = 0;

  const selectors = [step.selector, ...(step.fallbackSelectors || [])].filter(Boolean);

  glLog('scan', `Reading page — Step ${(currentStepIndex || 0) + 1} | URL: ${location.pathname}`, {
    cssSelectors    : selectors.length,
    semanticHint    : step.semanticHint    || '—',
    ariaSearch      : step.ariaSearch      || '—',
    textSearch      : step.textSearch      || '—',
    semanticKeywords: step.semanticKeywords || [],
    spatialAnchor   : step.spatialAnchor   || '—',
  });

  // ── Level 1: CSS selectors ──
  for (const sel of selectors) {
    try {
      const el = deepQuerySelector(sel);
      if (el) {
        glLog('found', `Level 1 (CSS) → "${sel}"`, el);
        _lastFindLevel = 1;
        return el;
      }
    } catch (_) { /* skip malformed selector */ }
  }
  for (const sel of selectors) {
    try {
      const elP = portalScanQuerySelector(sel);
      if (elP) {
        applyPortalPierceForElement(elP);
        glLog('found', `Level 1b (Layer Piercer / portal scan) → "${sel}"`, elP);
        _lastFindLevel = 1;
        return elP;
      }
    } catch (_) { /* skip malformed selector */ }
  }
  glLog('scan', `Level 1 miss — ${selectors.length} CSS selector(s) returned nothing (incl. portal scan)`);

  // ── Level 2: semanticHint — the step's primary plain-language description ──
  // This is Tier 2 of the Search Cascade.  semanticHint contains the exact
  // human-readable phrase (e.g. "Private mode") defined in workflows.json.
  if (step.semanticHint) {
    const el = findByText(step.semanticHint);
    if (el) { glLog('found', `Level 2 (semanticHint) → "${step.semanticHint}"`, el); _lastFindLevel = 2; return el; }
    glLog('scan', `Level 2 miss — semanticHint: "${step.semanticHint}"`);
  }

  // ── Level 3: textIntent ──
  if (step.textIntent) {
    const el = findByText(step.textIntent);
    if (el) { glLog('found', `Level 3 (textIntent) → "${step.textIntent}"`, el); _lastFindLevel = 3; return el; }
    glLog('scan', `Level 3 miss — textIntent: "${step.textIntent}"`);
  }

  // ── Level 4: aria-label ──
  if (step.ariaSearch) {
    const el = findByAriaLabel(step.ariaSearch);
    if (el) { glLog('found', `Level 4 (aria-label) → "${step.ariaSearch}"`, el); _lastFindLevel = 4; return el; }
    glLog('scan', `Level 4 miss — aria-label: "${step.ariaSearch}"`);
  }

  // ── Level 5: broader textSearch field ──
  if (step.textSearch) {
    const el = findByText(step.textSearch);
    if (el) { glLog('found', `Level 5 (textSearch) → "${step.textSearch}"`, el); _lastFindLevel = 5; return el; }
    glLog('scan', `Level 5 miss — textSearch: "${step.textSearch}"`);
  }

  // ── Level 6: Semantic fuzzy keyword search ──
  if (step.semanticKeywords?.length) {
    const el = findBySemanticKeywords(step.semanticKeywords);
    if (el) { glLog('found', `Level 6 (semantic fuzzy) → keywords: ${JSON.stringify(step.semanticKeywords)}`, el); _lastFindLevel = 6; return el; }
    glLog('warn', `Level 6 miss — all ${step.semanticKeywords.length} keyword(s) exhausted`);
  }

  // ── Level 7: Spatial proximity scan (Tier 3) ──
  // Last resort: find the anchor header by text, then return the nearest
  // interactive element below it that matches semanticHint or semanticKeywords.
  if (step.spatialAnchor) {
    const el = findBySpatialProximity(step);
    if (el) { _lastFindLevel = 7; return el; }
  }

  return null;
}

// ─────────────────────────────────────────────
// 7. ELEMENT WATCHING — Bulletproof Edition
//
//  Phase 1 (0 – 5 s): 200 ms polling + MutationObserver in parallel.
//  Phase 2 (5 s +)  : MutationObserver only (polling stops).
//  Rethink / Brain     : at 4 s — intent-over-instruction recovery (OpenRouter)
//  Help Me UI        : fires at 5 s — text input for user-guided recovery.
//  Aggressive scan   : scrolls the viewport in 5 steps looking for element.
// ─────────────────────────────────────────────

let mutationObserver = null;
/** Recreates the watchForElement MutationObserver after glSafeObserverRun recovery. */
let glWatchElementObserverReconnect = null;
let pollTimer        = null;
/** Waze overlay: immediate semantic sniper on Golden Path step 2 (index 1). */
let wazeStep2SniperTimer = null;
let wazeStep2EarlySniperDone = false;
let thinkingInterval = null;
let brainThinkScrollTimer = null;
let _lastFindLevel   = 0; // 1=CSS 2=semanticHint 3=textIntent 4=aria 5=textSearch 6=semantic 7=spatial 8=related

// Single cleanup call — stops polling, observer, thinking animation, and page-scan timer.
function stopWatching() {
  if (pollTimer)        { clearInterval(pollTimer); pollTimer = null; }
  if (mutationObserver) { mutationObserver.disconnect(); mutationObserver = null; }
  glWatchElementObserverReconnect = null;
  if (wazeStep2SniperTimer) {
    clearTimeout(wazeStep2SniperTimer);
    wazeStep2SniperTimer = null;
  }
  stopThinkingAnimation();
  stopBrainThinkScroll();
  cancelPageScanTimer();
}

// ─────────────────────────────────────────────
// HUMBLE TRANSPARENCY
//
//  Entered whenever the scout falls back to a semantic / best-guess match.
//  Visual signal: yellow "gl-searching" pulse replaces the normal blue ring.
//  Exited when: the user's click confirms the guess, or a step resets.
// ─────────────────────────────────────────────

let humbleMode          = false;
let humbleCandidateText = '';

function enterHumbleMode(candidateText) {
  /** Zero-arg: Sentinel UI humble — collapse sidebar to luminous ◈; host stays pointer-events: none. */
  if (arguments.length === 0) {
    exitHumbleMode();
    detachClickDetection();
    hideSpotlight();
    detachSpotlightTracking();
    stopWatching();
    getGlEl('gl-chatbox')?.classList.remove('gl-thinking', 'gl-searching');
    const panel = getChatIsland();
    if (panel) setGlassSidebarActive(false);
    const anchor = getGlEl('gl-ghost-anchor');
    if (anchor) {
      anchor.classList.remove('gl-hidden');
      anchor.style.setProperty('display', 'flex', 'important');
    }
    if (hostEl) {
      hostEl.classList.add('glass-layer-host--sentinel-collapsed');
      hostEl.dataset.glSentinelCollapsed = '1';
    }
    slamGlassLayerHostToFront();
    updateGhostAnchorVisibility();
    void persistGlassShellState();
    syncGatedVisionRimClass();
    glLog('ui', '[Sentinel] Humble mode — collapsed to ◈ (X)');
    return;
  }

  humbleMode          = true;
  humbleCandidateText = candidateText;

  stopThinkingAnimation(); // clear blue pulse first

  const box = getGlEl('gl-chatbox');
  if (box) { box.classList.remove('gl-thinking'); box.classList.add('gl-searching'); }

  setInstruction(`LinkedIn changed things up! I'm exploring a new path via "${candidateText}"… follow the ring.`);
  setHint('Best Guess active — click the pulsing element to confirm.');
  glLog('fuzzy', `Humble mode ON — best-guess candidate: "${candidateText}"`);
  syncGatedVisionRimClass();
}

function exitHumbleMode() {
  if (!humbleMode) return;
  humbleMode          = false;
  humbleCandidateText = '';

  const box = getGlEl('gl-chatbox');
  if (box) box.classList.remove('gl-searching');
  syncGatedVisionRimClass();
}

// ─── SIMULATED REASONING ──────────────────────────────────────────────────────
// Cycles reasoning messages in the chat box and adds a pulsing blue glow to the
// chat box border, signalling that the scout is actively working.

const THINKING_MESSAGES = [
  'Mapping the path to your goal…',
  'Cross-referencing map with page layout…',
  'Scanning for visual landmarks…',
  'Matching intent patterns across DOM…',
  'Checking related navigation nodes…',
];

function startThinkingAnimation() {
  stopThinkingAnimation(); // clear any previous cycle
  exitHumbleMode();        // strip yellow searching pulse

  const box = getGlEl('gl-chatbox');
  if (box) { box.classList.remove('gl-searching'); box.classList.add('gl-thinking'); }

  let i = 0;
  setInstruction(THINKING_MESSAGES[i]);

  thinkingInterval = setInterval(() => {
    i = (i + 1) % THINKING_MESSAGES.length;
    setInstruction(THINKING_MESSAGES[i]);
  }, 1600);
  syncGatedVisionRimClass();
}

function stopThinkingAnimation() {
  if (thinkingInterval) { clearInterval(thinkingInterval); thinkingInterval = null; }
  const box = getGlEl('gl-chatbox');
  if (box) box.classList.remove('gl-thinking');
  syncGatedVisionRimClass();
}

// Fixed chat copy during OpenRouter calls (no THINKING_MESSAGES carousel).
function startBrainConsultationMessage(intent) {
  stopThinkingAnimation();
  exitHumbleMode();
  const box = getGlEl('gl-chatbox');
  if (box) {
    box.classList.remove('gl-searching');
    box.classList.add('gl-thinking');
  }
  const label = (intent || 'your goal').trim() || 'your goal';
  setInstruction(`Consulting the global map for [${label}]...`);
  syncGatedVisionRimClass();
}

function getMainScrollContainer() {
  return document.querySelector(
    'main, [role="main"], .scaffold-layout__main, .application-outlet__content, .scaffold-layout__list-container'
  );
}

function startBrainThinkScroll() {
  stopBrainThinkScroll();
  const main = getMainScrollContainer();
  const useWin = !main || main.scrollHeight <= main.clientHeight + 48;
  let direction = 1;

  brainThinkScrollTimer = setInterval(() => {
    if (useWin) {
      const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      let y = window.scrollY + 240 * direction;
      if (y >= max - 24) { direction = -1; y = Math.max(0, window.scrollY - 240); }
      if (y <= 0) { direction = 1; y = Math.min(max, window.scrollY + 240); }
      window.scrollTo({ top: Math.max(0, Math.min(max, y)), behavior: 'smooth' });
    } else {
      const max = Math.max(0, main.scrollHeight - main.clientHeight);
      let y = main.scrollTop + 240 * direction;
      if (y >= max - 24) { direction = -1; y = Math.max(0, main.scrollTop - 240); }
      if (y <= 0) { direction = 1; y = Math.min(max, main.scrollTop + 240); }
      main.scrollTo({ top: Math.max(0, Math.min(max, y)), behavior: 'smooth' });
    }
  }, 850);
}

function stopBrainThinkScroll() {
  if (brainThinkScrollTimer) {
    clearInterval(brainThinkScrollTimer);
    brainThinkScrollTimer = null;
  }
}

// ─── BRAIN HANDOFF ───────────────────────────────────────────────────────────
// Triggered when all automated search strategies have failed for 5+ seconds.
// Captures a page snapshot (visible buttons + body text) and logs it for the
// 'Fleet Learning' dataset.  In the future this snapshot feeds the AI Brain.

function captureBrainDiscoverySnapshot(step) {
  const visibleButtons = [...document.querySelectorAll(
    'a, button, input[type="radio"], input[type="checkbox"], [role="button"], [role="radio"], [role="switch"]'
  )]
    .filter(el => el.offsetParent !== null)
    .map(el => ({
      tag    : el.tagName,
      text   : (el.textContent || el.getAttribute('aria-label') || el.value || '').trim().slice(0, 80),
      type   : el.getAttribute('type') || el.getAttribute('role') || '',
      href   : el.getAttribute('href') || '',
      inMain : isInMainContent(el),
    }))
    .filter(b => b.text || b.href)
    .slice(0, 40);

  const pageText = (document.body.innerText || '').slice(0, 2000);

  console.group('%c[Glass Layer 🧠] Brain Discovery Snapshot', 'color:#A855F7; font-weight:bold; font-size:13px');
  console.log('📍 URL:', location.href);
  console.log('🎯 Step:', currentStepIndex + 1, '—', step?.instruction);
  console.log('🔍 Target selector:', step?.selector);
  console.log('🖱️  Visible interactive elements:', visibleButtons);
  console.log('📄 Page text (first 2000 chars):\n', pageText);
  console.groupEnd();

  logTelemetry('brain_discovery_triggered', {
    step        : currentStepIndex + 1,
    selector    : step?.selector,
    buttonCount : visibleButtons.length,
    url         : location.href,
  });
}

function triggerBrainDiscovery(step) {
  if (isGhostMode()) return;
  setInstruction("I'm lost. Waking the Brain to analyze this new territory…");
  setHint('Capturing page snapshot for analysis…');
  captureBrainDiscoverySnapshot(step);
}

// ─── RETHINK PULSE (legacy path — chained from Dynamic Discovery on miss) ────
function showRethinkMessage(step) {
  console.log('[Glass Scout] Target missing. Scanning DOM for intent...');
  glLog('scan', 'Rethink triggered — autonomous scout running on live DOM', {
    step    : (currentStepIndex || 0) + 1,
    url     : location.pathname,
    keywords: step.semanticKeywords || [],
  });

  startThinkingAnimation();
  setHint('Scout is scanning the page…');

  setTimeout(() => {
    if (pollTimer !== null || mutationObserver !== null) aggressiveSearch(step);
  }, 1200);
}

// ─── MAIN CONTENT GEOMETRY (pulse scans + territory scrape) ───────────────────
// Viewport rect for the page main column — excludes nav / sidebar chrome.

function getMainContentViewportRect() {
  const main =
    document.querySelector(
      'main, [role="main"], .scaffold-layout__main, .application-outlet__content, .scaffold-layout__list-container'
    );
  if (main) {
    const r = main.getBoundingClientRect();
    if (r.width > 80 && r.height > 80) return r;
  }
  const navW = Math.min(280, window.innerWidth * 0.22);
  return new DOMRect(navW, 0, Math.max(200, window.innerWidth - navW - 16), window.innerHeight);
}

// Pulses the spotlight ring through the main content band only (not the sidebar).
async function runMainContentPulseScan(durationMs = 2000) {
  const s = getGlEl('gl-spotlight');
  if (!s) return;

  const r   = getMainContentViewportRect();
  const pad = 8;
  const bands = 5;
  const stepMs = Math.max(200, Math.floor(durationMs / bands));

  s.classList.remove('gl-hidden');
  for (let i = 0; i < bands; i++) {
    const frac = bands === 1 ? 0.5 : i / (bands - 1);
    const bandH = Math.max(48, r.height * 0.12);
    const top = r.top + pad + frac * Math.max(0, r.height - bandH - pad * 2);
    Object.assign(s.style, {
      top: `${Math.round(top)}px`,
      left: `${Math.round(r.left + pad)}px`,
      width: `${Math.round(Math.max(80, r.width - pad * 2))}px`,
      height: `${Math.round(bandH)}px`,
    });
    await new Promise(res => setTimeout(res, stepMs));
  }
  s.classList.add('gl-hidden');
}

// Simulated Brain rail: returns a CSS selector when intent maps to a known dynamic path.
function getGhostRail(intent) {
  if (!intent || typeof intent !== 'string') return null;
  if (/privacy/i.test(intent)) return "[href*='profile-visibility']";
  return null;
}

function buildDiscoveryIntent(step) {
  const parts = [
    currentWorkflow?.name,
    step?.spatialAnchor,
    ...(step?.relatedKeywords || []),
    step?.semanticHint,
    step?.textIntent,
    step?.instruction,
  ].filter(Boolean);
  return parts.join(' ');
}

function collectTerritorySnapshot() {
  const root =
    document.querySelector(
      'main, [role="main"], .scaffold-layout__main, .application-outlet__content, .scaffold-layout__list-container'
    ) || document.body;

  const nodes = root.querySelectorAll('a, button, [role="button"], [role="link"], input[type="submit"], input[type="button"]');
  const items = [];
  for (const el of nodes) {
    if (!isInMainContent(el) || el.offsetParent === null) continue;
    const text = (el.textContent || el.getAttribute('aria-label') || el.value || '').trim().slice(0, 140);
    if (!text) continue;
    const href = el.getAttribute('href') || '';
    items.push({ text, tag: el.tagName, href: href.slice(0, 200) });
    if (items.length >= 72) break;
  }
  return { items, itemCount: items.length };
}

async function triggerRecovery(step, intent) {
  if (isGhostMode()) return;
  if (step?.selector) pushDebugAttemptedSelector(step.selector);
  const label = (intent || buildDiscoveryIntent(step) || 'your goal').slice(0, 200);
  startBrainConsultationMessage(label);
  clearActions();
  setHint('');

  glLog('scan', 'Brain Recovery — territory snapshot → OpenRouter', {
    step: (currentStepIndex || 0) + 1,
    url : location.pathname,
  });
  logTelemetry('brain_recovery_started', { step: currentStepIndex + 1, selector: step?.selector });

  const territory = collectTerritorySnapshot();
  startBrainThinkScroll();

  const reply = await sendBrainMessage('GL_RECOVERY', {
    payload: {
      intent: label,
      territory,
      url: location.href,
      stepInstruction: step?.instruction || '',
      selectorTried: step?.selector || '',
    },
  });

  stopBrainThinkScroll();

  if (reply?.ok === false && reply.error === 'no_api_key') {
    stopThinkingAnimation();
    showConnectBrainPanel();
    return;
  }

  let cssSelector = null;
  if (reply?.ok && reply.result?.cssSelector) cssSelector = reply.result.cssSelector;
  if (cssSelector) pushDebugAttemptedSelector(cssSelector);
  if (!cssSelector) {
    const ghost = getGhostRail(label);
    if (ghost) {
      cssSelector = ghost;
      pushDebugAttemptedSelector(cssSelector);
    }
  }

  if (cssSelector) {
    try {
      const hit = [...document.querySelectorAll(cssSelector)].find(
        (el) => el.offsetParent !== null && isInMainContent(el)
      );
      if (hit) {
        glLog('found', `[Brain Recovery] selector → ${cssSelector}`, hit);
        logTelemetry('brain_recovery_resolved', { cssSelector: cssSelector.slice(0, 120) });
        stopThinkingAnimation();
        autoSnapToElement(step, hit);
        return;
      }
    } catch (_) { /* invalid selector */ }
  }

  setHint('Capturing page snapshot for analysis…');
  captureBrainDiscoverySnapshot(step);
  showRethinkMessage(step);
}

// ─── DYNAMIC NAVIGATOR — contextual pivot + consent interference snap (Vault-Sync Waze) ─
function contextualPivotDomExcerpt() {
  const sniper =
    typeof window.__glassLayerPruneDOMToSniperText === 'function'
      ? window.__glassLayerPruneDOMToSniperText(12000)
      : '';
  if (sniper && String(sniper).trim()) return String(sniper).slice(0, 14000);
  return document.body?.innerText?.slice(0, 12000) || '';
}

function detectConsentObstruction() {
  const roots = document.querySelectorAll(
    '[role="dialog"], [aria-modal="true"], dialog, [class*="cookie-banner" i], [class*="consent" i], [id*="cookie" i], [id*="consent" i]'
  );
  for (const root of roots) {
    if (!root || root.offsetParent === null) continue;
    const r = root.getBoundingClientRect();
    if (r.width < 80 || r.height < 40 || r.bottom < 0 || r.top > window.innerHeight) continue;
    const candidates = root.querySelectorAll(
      'button, [role="button"], a[href], input[type="submit"], input[type="button"]'
    );
    for (const b of candidates) {
      if (b.offsetParent === null) continue;
      const t = (b.textContent || b.value || b.getAttribute('aria-label') || '').trim();
      if (!t || t.length > 80) continue;
      if (
        /^(accept( all)?|agree|allow( all)?|ok|okay|got it|continue|i agree|yes|dismiss)$/i.test(t) ||
        /accept all cookies|agree to (all|cookies)/i.test(t)
      ) {
        return b;
      }
    }
  }
  return null;
}

function attachInterferenceClickThenResume(el) {
  detachClickDetection();
  const onClick = () => {
    el.removeEventListener('click', onClick, true);
    showFeedback('Continuing the path…');
    setTimeout(() => runStep(currentStepIndex), 400);
  };
  el.addEventListener('click', onClick, true);
}

/** Un-mapped interference step (e.g. privacy consent) before resuming the Golden Path. */
function trySnapConsentInterferenceStep(step) {
  const el = detectConsentObstruction();
  if (!el) return false;
  stopWatching();
  stopThinkingAnimation();
  stopBrainThinkScroll();
  glLog('nav', 'Dynamic Navigator: interference step — dialog / consent control', el);
  logTelemetry('dynamic_navigator_interference', { reason: 'consent_or_modal' });
  setInstruction('A site dialog appeared — use the highlighted control, then the guide resumes.');
  setHint('Click Accept / Agree / OK when ready.');
  showWarning(false);
  clearActions();
  if (currentStepIndex > 0) addButton('← Back', 'gl-btn-back', goBackStep);
  positionSpotlight(el, { bounce: true, education: false, notifyTakeMe: true });
  attachSpotlightTracking(el);
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  attachInterferenceClickThenResume(el);
  startJanitor();
  return true;
}

function applyDynamicNavigatorSpotlight(el, step) {
  stopThinkingAnimation();
  stopWatching();
  stopBrainThinkScroll();
  glLog('found', 'Dynamic Navigator: pivoted spotlight', el);
  logTelemetry('dynamic_navigator_pivot_resolved', { step: currentStepIndex + 1 });
  showWarning(false);
  positionSpotlight(el, { bounce: true, education: isEducationReadStep(step), notifyTakeMe: true });
  attachSpotlightTracking(el);
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  detachClickDetection();
  attachClickDetection(el, step);
  clearActions();
  if (currentStepIndex > 0) addButton('← Back', 'gl-btn-back', goBackStep);
  setInstruction(step.instruction || '');
  setHint('Path updated — click the highlighted control to continue.');
  startJanitor();
}

/**
 * Golden Path re-route: send goal + DOM excerpt to Brain; patch selectors (and optional roadmapPatches); spotlight on hit.
 * @returns {Promise<boolean>} true if interference snap or a matching element was found
 */
async function analyzeContextualPivot(step, reason = 'element_not_found') {
  if (isGhostMode() || !currentWorkflow || !step) return false;
  showGoldenPathRecoveryStatus('sniper');
  try {
    if (trySnapConsentInterferenceStep(step)) return true;

  const goal_intent = buildDiscoveryIntent(step);
  const dom_excerpt = contextualPivotDomExcerpt();

  glLog('scan', 'Dynamic Navigator — contextual pivot', { reason, step: currentStepIndex + 1 });
  logTelemetry('contextual_pivot_started', { reason, step: currentStepIndex + 1 });
  startBrainConsultationMessage(goal_intent.slice(0, 200));
  clearActions();
  setHint('Re-routing the roadmap to match this page…');
  startBrainThinkScroll();

  const highFragilityPivot =
    !!currentWorkflow?.highFragility ||
    /high_fragility|waze_overlay_step2/i.test(String(reason || ''));

  const reply = await sendBrainMessage('GL_CONTEXTUAL_PIVOT', {
    payload: {
      goal_intent,
      dom_excerpt: String(dom_excerpt || '').slice(0, 14000),
      url: location.href,
      stepInstruction: step?.instruction || '',
      selectorTried: step?.selector || '',
      reason,
      territory: collectTerritorySnapshot(),
      highFragilityPivot,
    },
  });

  stopBrainThinkScroll();

  if (reply?.ok === false && reply.error === 'no_api_key') {
    stopThinkingAnimation();
    showConnectBrainPanel();
    return false;
  }

  if (reply?.ok === false && reply.error === 'ghost_mode') {
    stopThinkingAnimation();
    return false;
  }

  const res = reply?.ok ? reply.result : null;
  const stepsArr = currentWorkflow.steps;
  const idx = currentStepIndex;

  if (res?.roadmapPatches && Array.isArray(res.roadmapPatches)) {
    for (const p of res.roadmapPatches) {
      const si = Number(p.stepIndex);
      const sel = typeof p.cssSelector === 'string' ? p.cssSelector.trim() : '';
      if (Number.isInteger(si) && si >= 0 && si < stepsArr.length && sel) {
        stepsArr[si] = { ...stepsArr[si], selector: sel };
        glLog('map', `Dynamic Navigator: roadmap patch step ${si + 1}`, sel.slice(0, 100));
      }
    }
  }

  let cssSelector = typeof res?.cssSelector === 'string' ? res.cssSelector.trim() : null;
  if (!cssSelector) {
    const ghost = getGhostRail(goal_intent);
    if (ghost) cssSelector = ghost;
  }

  if (cssSelector && stepsArr[idx]) {
    stepsArr[idx] = { ...stepsArr[idx], selector: cssSelector };
    pushDebugAttemptedSelector(cssSelector);
  }

  if (cssSelector) {
    try {
      let hit = deepQuerySelector(cssSelector);
      if (!hit || !(hit instanceof Element)) {
        hit = portalScanQuerySelector(cssSelector);
        if (hit) applyPortalPierceForElement(hit);
      }
      if (hit && hit instanceof Element && !isInsideGlassHost(hit) && isInMainContent(hit)) {
        let pos = '';
        try {
          pos = getComputedStyle(hit).position;
        } catch (_) {}
        const r = hit.getBoundingClientRect();
        const visible =
          r.width > 0 &&
          r.height > 0 &&
          (hit.offsetParent !== null || pos === 'fixed' || pos === 'sticky');
        if (visible) {
          applyDynamicNavigatorSpotlight(hit, stepsArr[idx]);
          return true;
        }
      }
    } catch (_) { /* invalid selector */ }
  }

  stopThinkingAnimation();
  return false;
  } finally {
    hideGoldenPathRecoveryStatus();
  }
}

/** Waze overlay — same contextual pivot / sniper pipeline as Dynamic Navigator (v3.0.8+). */
function runSemanticSniper(step, reason = 'waze_overlay') {
  return analyzeContextualPivot(step, reason);
}

// ─── DEEP ANALYSIS — fires when all known paths are blacklisted ──────────────

// Visually sweeps the spotlight ring down the viewport in 5 positions to signal
// "active thinking". Returns after the 3-second scan completes.
async function runPulseScan() {
  const s = getGlEl('gl-spotlight');
  if (!s) return;

  s.classList.remove('gl-hidden');
  const positions = [
    { top: '8vh',  left: '5%', width: '90%', height: '55px' },
    { top: '25vh', left: '5%', width: '90%', height: '55px' },
    { top: '45vh', left: '5%', width: '90%', height: '55px' },
    { top: '65vh', left: '5%', width: '90%', height: '55px' },
    { top: '82vh', left: '5%', width: '90%', height: '55px' },
  ];

  for (const pos of positions) {
    Object.assign(s.style, pos);
    await new Promise(res => setTimeout(res, 550));
  }
  s.classList.add('gl-hidden');
}

async function triggerDeepAnalysis() {
  const failedPaths = (await loadFailedPaths()) || [];
  logTelemetry('deep_analysis_triggered', {
    reason      : 'all_known_paths_blacklisted',
    failedPaths : failedPaths.map(p => p.url),
  });

  setInstruction("I'm stuck in a loop. Pausing for a Deep Page Analysis…");
  setHint('Running visual scan…');
  clearActions();
  startThinkingAnimation();

  await runPulseScan();
  stopThinkingAnimation();

  // One final attempt after the visual scan
  const match = scanAllSteps();
  if (match) {
    isRecalculating = false;
    await saveState({ workflowId: currentWorkflow.id, stepIndex: match.stepIndex });
    runStep(match.stepIndex);
    return;
  }

  // Truly exhausted — ask the user to point once
  showHumbleCallHome();
}

function showHumbleCallHome() {
  const targetName = currentWorkflow?.steps[currentStepIndex]?.semanticHint
    || currentWorkflow?.steps[currentStepIndex]?.textIntent
    || 'the target element';

  setInstruction(
    `I can't find "${targetName}" via the usual routes. LinkedIn may have changed their security layout. Can you point me to it once?`
  );
  setHint('');
  clearActions();

  addButton('Show me the way once', 'gl-btn-primary', () => {
    enableUserPointingMode();
  });

  logTelemetry('humble_call_home', { targetName });
}

// User clicks anywhere on the page → that element becomes the spotlight target.
function enableUserPointingMode() {
  const step = currentWorkflow?.steps[currentStepIndex];
  if (!step) return;

  setInstruction('Click on the element you want to use as the target.');
  setHint("I'll spotlight it and remember for next time.");
  clearActions();

  function onUserClick(e) {
    document.removeEventListener('click', onUserClick, true);

    if (eventTargetIsInsideGlassLayerShadow(e)) {
      e.stopPropagation();
      return;
    }

    const el = e.target;
    glLog('found', 'User-guided recovery — element identified by user click', el);
    logTelemetry('user_guided_recovery', {
      tagName  : el.tagName,
      text     : (el.textContent || '').trim().slice(0, 60),
      selector : el.id ? `#${el.id}` : el.className ? `.${el.className.split(' ')[0]}` : el.tagName,
    });

    positionSpotlight(el, { education: isEducationReadStep(step) });
    attachSpotlightTracking(el);
    attachClickDetection(el, step);
    setInstruction(step.instruction);
    setHint('Target acquired. Click the highlighted element to continue.');
    clearActions();
    if (currentStepIndex > 0) addButton('← Back', 'gl-btn-back', goBackStep);
  }

  document.addEventListener('click', onUserClick, true);
}

// ─── RELATED KEYWORDS SCAN (Internal Manual Scan) ────────────────────────────
// Broadens the search beyond exact phrases — e.g. if "Private mode" fails,
// also look for "Privacy", "Visibility", "Security" (from step.relatedKeywords).
// Returns a candidate element without spotlighting it directly; the caller
// decides whether to surface a "Suggested Path" proposal.
function findByRelatedKeywords(step) {
  const keywords = (step.relatedKeywords || []).map(k => k.toLowerCase());
  if (!keywords.length) return null;

  const candidates = document.querySelectorAll(
    'a, button, input, label, li, span, h2, h3, h4, ' +
    '[role="button"], [role="radio"], [role="option"], [role="menuitem"]'
  );

  for (const el of candidates) {
    if (el.offsetParent === null) continue;
    const text = (
      (el.textContent || '') + ' ' + (el.getAttribute('aria-label') || '')
    ).toLowerCase().trim();
    if (!text || text.length > 300) continue;

    for (const kw of keywords) {
      if (text.includes(kw)) {
        glLog('fuzzy', `Related keyword "${kw}" matched — auto-snapping spotlight`, el);
        return resolveClickable(el);
      }
    }
  }
  return null;
}

// ─── AUTO-SNAP HIJACK ────────────────────────────────────────────────────────
// When a semantic / related-keyword match is found, immediately spotlight it.
// No proposal button — the guide snaps autonomously and waits for the click.
function autoSnapToElement(step, candidateEl) {
  stopThinkingAnimation();
  stopWatching();

  const label = (candidateEl.textContent || candidateEl.getAttribute('aria-label') || '').trim().slice(0, 50);
  glLog('found', `Auto-snap: spotlight on best-match element "${label}"`, candidateEl);

  showWarning(false);
  positionSpotlight(candidateEl, { education: isEducationReadStep(step) });
  attachSpotlightTracking(candidateEl);
  candidateEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  attachClickDetection(candidateEl, step);

  clearActions();
  if (currentStepIndex > 0) addButton('← Back', 'gl-btn-back', goBackStep);
  enterHumbleMode(label); // yellow pulse + "LinkedIn changed things up!" message

  startJanitor();
}

// Scrolls the page in 5 positions, calling findElement() at each stop.
// Hands off to the normal spotlight setup when the element is found.
// Relentless Auto-Scroll: scrolls the main content area in 200px steps,
// checking for the target element after each movement.
// Never asks the user — fully autonomous until found or page bottom reached.
function aggressiveSearch(step) {
  if (isGhostMode()) return;
  // Target LinkedIn's main content area first; fall back to the whole window
  const mainEl    = document.querySelector('main, [role="main"], .scaffold-layout__main');
  const totalH    = mainEl ? mainEl.scrollHeight : document.body.scrollHeight;
  const STEP_PX   = 300;
  const PAUSE_MS  = 1500; // ms between each 300px scroll
  let   scrollPos = 0;

  setHint('Auto-scanning the page…');

  function scrollAndCheck() {
    // Check before scrolling — element may already be visible
    const el = findElement(step);
    if (el) {
      stopWatching();
      showWarning(false);
      positionSpotlight(el, { education: isEducationReadStep(step) });
      attachSpotlightTracking(el);
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      attachClickDetection(el, step);
      clearActions();
      if (currentStepIndex > 0) addButton('← Back', 'gl-btn-back', goBackStep);
      setHint('Found it! Click the highlighted element to continue.');
      return;
    }

    // Reached the bottom — give up gracefully
    if (scrollPos > totalH + STEP_PX) {
      setHint('');
      showWarning(true);
      return;
    }

    scrollPos += STEP_PX;
    if (mainEl) {
      mainEl.scrollTo({ top: scrollPos, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: scrollPos, behavior: 'smooth' });
    }

    setTimeout(scrollAndCheck, PAUSE_MS);
  }

  scrollAndCheck();
}

// showHelpMeUI() and showSuggestedPath() removed — replaced by autoSnapToElement().

// ─── SEMANTIC HIERARCHY RECOVERY ─────────────────────────────────────────────
// Called at 6 s when the target element still cannot be found.
//
// Priority order:
//   1. EXPLICIT GATEKEEPER: if step.gatekeeper is defined in workflows.json,
//      search for it by selector + text first.  This is the fastest, most precise path.
//   2. BACKWARD STEP SCAN: fall back to searching previous steps for any
//      visible element and route through that step.
//
// Example (explicit gatekeeper):
//   Step 2 can't find "Private Mode" → gatekeeper.selector finds
//   "Profile viewing options" → chat box: "Private Mode is inside
//   'Profile viewing options'. Opening that now…" → spotlight it.
function tryParentGateway(step) {
  if (!currentWorkflow) return false;

  const steps      = currentWorkflow.steps;
  const targetName = step.semanticHint || step.textIntent || step.instruction.slice(0, 35);

  // ── Priority 1: Explicit gatekeeper from workflows.json ──────────────────
  if (step.gatekeeper) {
    const gk  = step.gatekeeper;
    let gkEl  = null;

    // Try each selector in the (possibly comma-separated) list first
    const selectors = (gk.selector || '').split(',').map(s => s.trim()).filter(Boolean);
    for (const sel of selectors) {
      try {
        gkEl = document.querySelector(sel);
        if (gkEl) break;
      } catch (_) {}
    }

    // Fall back to text search
    if (!gkEl && gk.text) gkEl = findByText(gk.text);

    if (gkEl) {
      const gkName = gk.text || 'the gateway element';

      stopWatching();
      stopThinkingAnimation();
      glLog('nav', `Gatekeeper found: "${gkName}" → path to "${targetName}"`, gkEl);

      setInstruction(`${targetName} is inside "${gkName}". Opening that now…`);
      setHint('Entering the parent section…');
      showWarning(false);
      clearActions();
      enterHumbleMode(gkName);

      positionSpotlight(gkEl);
      attachSpotlightTracking(gkEl);
      gkEl.scrollIntoView({ behavior: 'smooth', block: 'center' });

      // Find which workflow step this gatekeeper belongs to so we can roll back correctly
      let gatewayStepIdx = currentStepIndex - 1;
      for (let i = currentStepIndex - 1; i >= 0; i--) {
        if (steps[i].actionType === 'done') continue;
        const el = findElement(steps[i]);
        if (el === gkEl || (el && el.isSameNode(gkEl))) { gatewayStepIdx = i; break; }
      }

      currentStepIndex = gatewayStepIdx;
      saveState({ workflowId: currentWorkflow.id, stepIndex: gatewayStepIdx });
      attachClickDetection(gkEl, steps[gatewayStepIdx]);
      return true;
    }
  }

  // ── Priority 2: Backward step scan (no explicit gatekeeper, or gatekeeper not found) ──
  if (currentStepIndex <= 0) return false;

  for (let i = currentStepIndex - 1; i >= 0; i--) {
    if (steps[i].actionType === 'done') continue;
    const gatewayEl = findElement(steps[i]);
    if (!gatewayEl) continue;

    const gatewayName = steps[i].semanticHint || steps[i].textIntent || `Step ${i + 1}`;

    stopWatching();
    stopThinkingAnimation();
    glLog('nav', `Semantic hierarchy: gateway "${gatewayName}" found for target "${targetName}"`, gatewayEl);

    setInstruction(`I need to get into "${gatewayName}" first to find "${targetName}". Follow me…`);
    setHint('Navigating through the parent page…');
    showWarning(false);
    clearActions();
    enterHumbleMode(gatewayName);

    positionSpotlight(gatewayEl);
    attachSpotlightTracking(gatewayEl);
    gatewayEl.scrollIntoView({ behavior: 'smooth', block: 'center' });

    currentStepIndex = i;
    saveState({ workflowId: currentWorkflow.id, stepIndex: i });
    attachClickDetection(gatewayEl, steps[i]);
    return true;
  }
  return false;
}

function scoutScrollMainPage(deltaPx) {
  const main = document.querySelector(
    'main, [role="main"], .scaffold-layout__main, .application-outlet__content, .scaffold-layout__list-container'
  );
  if (main && main.scrollHeight > main.clientHeight + 24) {
    main.scrollBy({ top: deltaPx, behavior: 'smooth' });
  } else {
    window.scrollBy({ top: deltaPx, behavior: 'smooth' });
  }
}

function watchForElement(step, onFound) {
  stopWatching();

  if (isGhostMode()) return;

  if (!document.body) return;

  if (!step.selector && step.actionType === 'done') { onFound(null); return; }

  if (trySnapConsentInterferenceStep(step)) return;

  const existingImmediate = findElement(step);
  if (existingImmediate) { onFound(existingImmediate); return; }

  let resolved = false;
  let recoveryStarted = false;
  let highFragilitySniperDone = false;

  function resolve(el) {
    if (resolved) return;
    resolved = true;
    stopWatching();
    onFound(el);
  }

  if (currentStepIndex === 1 && !isHighFragilityWorkflow(currentWorkflow)) {
    wazeStep2EarlySniperDone = false;
    if (wazeStep2SniperTimer) {
      clearTimeout(wazeStep2SniperTimer);
      wazeStep2SniperTimer = null;
    }
    wazeStep2SniperTimer = setTimeout(() => {
      wazeStep2SniperTimer = null;
      if (resolved) return;
      if (findElement(step)) return;
      void (async () => {
        await runSemanticSniper(step, 'waze_overlay_step2');
        wazeStep2EarlySniperDone = true;
      })();
    }, 800);
  }

  if (isHighFragilityWorkflow(currentWorkflow)) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (resolved) return;
        if (findElement(step)) return;
        void (async () => {
          highFragilitySniperDone = true;
          await runSemanticSniper(step, 'high_fragility_selector_miss');
        })();
      });
    });
  }

  // ── Phase 1: 200 ms polling + self-healing scroll + Brain recovery ──
  let pollCount = 0;
  pollTimer = setInterval(() => {
    pollCount++;
    const el = findElement(step);
    if (el) { resolve(el); return; }

    // 3 s — auto-scroll 400px (scroll 1)
    if (pollCount === 15 && !resolved) {
      scoutScrollMainPage(400);
      setInstruction('Target not visible. Scrolling to find a path...');
    }

    // 6 s — second auto-scroll
    if (pollCount === 30 && !resolved) {
      scoutScrollMainPage(400);
      setInstruction('Target not visible. Scrolling to find a path...');
    }

    // After 2 scrolls (~6.4 s) — Dynamic Navigator / semantic sniper pivot, then legacy recovery
    if (pollCount === 32 && !resolved && !recoveryStarted) {
      recoveryStarted = true;
      const intent = buildDiscoveryIntent(step);
      void (async () => {
        let pivoted = false;
        if (!(currentStepIndex === 1 && wazeStep2EarlySniperDone) && !highFragilitySniperDone) {
          pivoted = await runSemanticSniper(step, 'element_not_found');
        }
        if (!pivoted) await triggerRecovery(step, intent);
      })();
    }

    // 5-second mark: blacklist this URL + telemetry, then try related keywords
    if (pollCount === 25 && !resolved) {
      const stallUrl = location.href;
      addFailedPath(stallUrl).then(failedList => {
        logTelemetry('path_stall', {
          url             : stallUrl,
          step            : currentStepIndex + 1,
          failedPathCount : failedList.length,
          selector        : step.selector,
        });
      });

      const candidate = findByRelatedKeywords(step);
      if (candidate) {
        autoSnapToElement(step, candidate);
      } else {
        // All automated strategies exhausted — wake the Brain
        triggerBrainDiscovery(step);
      }
    }

    // 6-second semantic hierarchy — look for a parent/gateway step on this page
    if (pollCount === 30 && !resolved) {
      if (tryParentGateway(step)) {
        resolved = true; // gateway took over — stop this search loop
      }
    }

    // Stop polling after 8 s (40 polls); MutationObserver continues watching
    if (pollCount >= 40) { clearInterval(pollTimer); pollTimer = null; }
  }, 200);

  // ── MutationObserver runs in parallel with polling ──
  function wireWatchMutationObserver() {
    if (resolved || !document.body) return;
    try {
      if (mutationObserver) {
        mutationObserver.disconnect();
        mutationObserver = null;
      }
    } catch (_) {}
    mutationObserver = new MutationObserver(() => {
      glSafeObserverRun('watchForElement', () => {
        if (resolved) return;
        const el = findElement(step);
        if (el) resolve(el);
      });
    });
    mutationObserver.observe(document.body, {
      childList: true, subtree: true,
      attributes: true, attributeFilter: ['class', 'style', 'hidden'],
    });
  }
  glWatchElementObserverReconnect = wireWatchMutationObserver;
  wireWatchMutationObserver();

  // Final warning banner at 8 s
  setTimeout(() => { if (!resolved) showWarning(true); }, 8000);
}

// ─────────────────────────────────────────────
// 8. PASSIVE CLICK MONITORING  (Invisible Hand)
//
//  Attaches a click listener to the spotlighted page element.
//  • Steps with completionUrlPattern: show "navigating" feedback, let the
//    URL watchdog in §16 handle the advance (avoids double-fire).
//  • All other steps: advance after 500 ms.
// ─────────────────────────────────────────────

let clickTargetEl = null;
let clickHandler  = null;
let advanceTimer  = null;

function attachClickDetection(el, step) {
  detachClickDetection();
  clickTargetEl = el;

  clickHandler = () => {
    detachClickDetection();

    if (step.completionUrlPattern) {
      showFeedback('↗ Navigating… following you to the next step.');
      return; // SPA observer in §16 will fire next
    }

    showFeedback('✓ Got it! Moving to next step…');
    advanceTimer = setTimeout(() => advanceStep(), 500);
  };

  el.addEventListener('click', clickHandler);
}

function detachClickDetection() {
  if (advanceTimer) { clearTimeout(advanceTimer); advanceTimer = null; }
  if (clickTargetEl && clickHandler) clickTargetEl.removeEventListener('click', clickHandler);
  clickTargetEl = null;
  clickHandler  = null;
}

function showFeedback(message) {
  const h = getGlEl('gl-hint');
  if (!h) return;
  h.textContent = message;
  h.classList.add('gl-hint--active');
  setTimeout(() => {
    const hint = getGlEl('gl-hint');
    hint?.classList.remove('gl-hint--active');
  }, 2500);
}

// ─────────────────────────────────────────────
// 9. AUTOPILOT — SILENT RE-CENTERING + OUTCOME LOCK
//
//  When the user wanders off the expected step URL:
//    1. Show "Recalculating path to goal…" (no banner, no button).
//    2. Scan the DOM for ANY step element (forward-first priority).
//    3. If found → silently jump to that step.
//    4. If not → auto-navigate back to lastKnownRailUrl.
//
//  Outcome Lock (Janitor): a parallel 500ms interval that watches for
//  the FINAL actionable step element regardless of current step.
//  The moment it becomes visible anywhere, the guide snaps to it.
// ─────────────────────────────────────────────

let isRecalculating  = false;
let lastKnownRailUrl = location.href;
let janitorTimer     = null;

// ── Silent Re-Centering ──────────────────────────────────────────────────────

function silentRecalculate() {
  if (isGhostMode()) return;
  if (isRecalculating) return;
  isRecalculating = true;

  const wasHumble = humbleMode;
  exitHumbleMode();

  hideSpotlight();
  detachSpotlightTracking();
  detachClickDetection();
  stopWatching();

  // ── 'Oops' Guardrail ─────────────────────────────────────────────────────
  // The humble best-guess element was clicked but led to a wrong page.
  // Show a gentle reset message and auto-navigate back to the hub — no buttons.
  if (wasHumble) {
    glLog('warn', `Oops Guardrail: humble-mode click led to wrong page (${location.pathname})`);
    setInstruction("That wasn't it. Let's head back to the main Hub and try another way.");
    setHint('Auto-navigating…');
    clearActions();
    setTimeout(() => {
      isRecalculating = false;
      window.location.href = glassHubFallbackUrl();
    }, 1500);
    return;
  }

  showGoldenPathRecoveryStatus('shift');

  glLog('nav', 'Autopilot: off-track — scanning all steps for silent re-centering', { url: location.pathname });

  setInstruction('Mapping the path to your goal…');
  setHint('Scout is scanning for your position…');
  clearActions();

  setTimeout(async () => {
    if (!currentWorkflow || !isRecalculating) {
      hideGoldenPathRecoveryStatus();
      return;
    }

    const match = scanAllSteps();

    if (match) {
      glLog('nav', `Autopilot: snapping to Step ${match.stepIndex + 1} — element visible on current page`, match.el);
      isRecalculating = false;
      hideGoldenPathRecoveryStatus();
      await saveState({ workflowId: currentWorkflow.id, stepIndex: match.stepIndex });
      runStep(match.stepIndex);
    } else {
      // Blacklist check before hopping — avoid re-visiting a URL that already stalled
      const primaryUrl = (lastKnownRailUrl && lastKnownRailUrl !== location.href)
        ? lastKnownRailUrl
        : glassHubFallbackUrl();
      const homeUrl = currentWorkflow?.homeUrl || glassHubFallbackUrl();

      const [primaryFailed, homeFailed] = await Promise.all([
        isPathFailed(primaryUrl),
        isPathFailed(homeUrl),
      ]);

      if (primaryFailed && homeFailed) {
        // All known routes are blacklisted — enter deep analysis + humble call home
        logTelemetry('all_paths_blacklisted', {
          primaryUrl, homeUrl,
          message: 'Triggering deep analysis loop',
        });
        isRecalculating = false;
        hideGoldenPathRecoveryStatus();
        triggerDeepAnalysis();
      } else {
        hideGoldenPathRecoveryStatus();
        const hopUrl = primaryFailed ? homeUrl : primaryUrl;
        if (primaryFailed) {
          glLog('nav', `Blacklisted path avoided: "${primaryUrl}" → using "${hopUrl}"`);
          logTelemetry('path_blacklist_avoided', { skipped: primaryUrl, using: hopUrl });
        }
        glLog('nav', `Autopilot: dead-end — navigating to last correct step in 3 s: ${hopUrl}`);
        setInstruction("This page doesn't have what we need.");
        setHint('Returning to the last correct step in 3 seconds…');
        setTimeout(() => {
          isRecalculating = false;
          window.location.href = hopUrl;
        }, 3000);
      }
    }
  }, 800);
}

// Scans every non-done step for a visible element.
//
//  Pass 1: Full cascade (Levels 1-7), forward from current step — most advanced match wins.
//  Pass 2: Full cascade, backward — handles user going back.
//  Pass 3: Best-guess chain — related keywords for all steps, reverse order so the
//          furthest match (closest to the final goal) wins. This is the "chain" that
//          snaps to 'Private' or 'Privacy' even if we can't find the exact element.
function scanAllSteps() {
  if (!currentWorkflow) return null;
  const steps = currentWorkflow.steps;

  // Pass 1: exact + semantic cascade, forward
  for (let i = currentStepIndex; i < steps.length; i++) {
    if (steps[i].actionType === 'done') continue;
    const el = findElement(steps[i]);
    if (el) return { el, stepIndex: i };
  }

  // Pass 2: exact + semantic cascade, backward
  for (let i = currentStepIndex - 1; i >= 0; i--) {
    if (steps[i].actionType === 'done') continue;
    const el = findElement(steps[i]);
    if (el) return { el, stepIndex: i };
  }

  // Pass 3: best-guess chain via related keywords — furthest step wins
  for (let i = steps.length - 1; i >= 0; i--) {
    if (steps[i].actionType === 'done') continue;
    const el = findByRelatedKeywords(steps[i]);
    if (el) {
      glLog('fuzzy', `Best-guess chain: Step ${i + 1} related-keyword match`, el);
      return { el, stepIndex: i };
    }
  }

  return null;
}

function clearRecalculating() {
  isRecalculating = false;
  clearPortalPierceLayer();
  exitHumbleMode();
}

// ── Outcome Lock — The Janitor ───────────────────────────────────────────────
// Runs a 500ms background interval locked on the FINAL actionable step element.
// The moment it appears on ANY page, the guide snaps to it automatically.

function startJanitor() {
  stopJanitor();
  if (isGhostMode()) return;
  if (!currentWorkflow) return;

  const steps    = currentWorkflow.steps;
  const finalIdx = [...steps].map((s, i) => ({ s, i }))
    .filter(({ s }) => s.actionType !== 'done' && s.selector)
    .pop()?.i ?? -1;

  if (finalIdx < 0 || finalIdx <= currentStepIndex) return;

  const finalStep = steps[finalIdx];
  glLog('nav', `Janitor online — locking on Step ${finalIdx + 1}: "${finalStep.semanticHint || finalStep.instruction}"`, {
    selector : finalStep.selector,
    keywords : finalStep.semanticKeywords,
  });

  janitorTimer = setInterval(() => {
    if (isGhostMode()) return;
    if (!currentWorkflow || isAdvancing || isRecalculating) return;
    if (currentStepIndex >= finalIdx) { stopJanitor(); return; }

    const el = findElement(finalStep);
    if (!el) return;

    // ── Goal Guard: reject nav/sidebar elements and non-toggle elements ──
    if (!isConfidentGoalElement(el)) return; // sidebar link masquerading as goal
    if (isElementBlacklisted(el))    return; // previously unconfirmed snap

    stopJanitor();
    const snapName = finalStep.semanticHint || finalStep.textIntent || `Step ${finalIdx + 1}`;
    glLog('found', `Janitor snap! Confident toggle found at Step ${finalIdx + 1}`, el);
    setInstruction(`Shortcut Found! Snapping to "${snapName}" in the main menu…`);
    setHint('Click the ring to confirm this is the right element.');

    positionSpotlight(el);
    attachSpotlightTracking(el);
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    renderStepPips(currentWorkflow.steps.length, finalIdx);
    currentStepIndex = finalIdx;
    saveState({ workflowId: currentWorkflow.id, stepIndex: finalIdx });
    attachClickDetection(el, finalStep);
    clearActions();
    if (finalIdx > 0) addButton('← Back', 'gl-btn-back', goBackStep);

    // ── Relentless Drivetrain: if user doesn't confirm in 15 s, blacklist + resume ──
    cancelJanitorSnapTimer();
    janitorSnapTimer = setTimeout(() => {
      janitorSnapTimer = null;
      if (currentStepIndex === finalIdx && !isAdvancing) {
        blacklistElement(el);
        hideSpotlight();
        detachSpotlightTracking();
        detachClickDetection();
        setInstruction('Searching for a better match…');
        setHint('Previous candidate was rejected. Resuming relentless search.');
        glLog('warn', `Janitor snap unconfirmed after 15 s — blacklisted, restarting`);
        startJanitor(); // restart with blacklisted element filtered out
      }
    }, 15000);
  }, 500);
}

function stopJanitor() {
  if (janitorTimer) { clearInterval(janitorTimer); janitorTimer = null; }
}

// ─────────────────────────────────────────────
// 10. UI HELPERS
// ─────────────────────────────────────────────

function showWarning(visible) {
  const w = getGlEl('gl-warning');
  if (w) w.classList.toggle('visible', visible);
}

function setHint(text) {
  const h = getGlEl('gl-hint');
  if (h) { h.textContent = text; h.classList.remove('gl-hint--active'); }
}

function renderStepPips(total, current) {
  const c = getGlEl('gl-step-counter');
  if (!c) return;
  c.innerHTML = '';
  for (let i = 0; i < total; i++) {
    const p = document.createElement('div');
    p.className = 'gl-step-pip';
    if (i < current)  p.classList.add('done');
    if (i === current) p.classList.add('active');
    c.appendChild(p);
  }
}

function setInstruction(text) {
  const el = getGlEl('gl-instruction');
  if (el) el.textContent = text;
  const hist = getGlEl('gl-chat-history');
  if (hist) hist.scrollTop = 0;
}

// Chat history scroll + glass message chrome: styles.css (.gl-chat-history, .gl-chat-msg, …).

function clearBrainChatMessages() {
  const wrap = getGlEl('gl-chat-messages');
  if (wrap) wrap.innerHTML = '';
}

function normalizeHttpsActionUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const t = url.trim();
  return /^https:\/\//i.test(t) ? t.slice(0, 2000) : '';
}

function pickActionLink(source) {
  if (!source || typeof source !== 'object') return '';
  return normalizeHttpsActionUrl(
    source.action_link ?? source.actionLink ?? source.action_url ?? source.actionUrl
  );
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function applyBrainInlineBold(escapedLine) {
  return escapedLine.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

function renderBrainMessageHtml(text) {
  const raw = String(text || '');
  const lines = raw.split('\n');
  const parts = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (trimmed === '') {
      parts.push('<p class="gl-chat-msg-gap" aria-hidden="true"></p>');
      continue;
    }
    if (/^(step\s+\d+[\s:.)-]|^\d+\.\s)/i.test(trimmed)) {
      parts.push(`<p class="gl-chat-msg-step"><strong>${applyBrainInlineBold(escapeHtml(line))}</strong></p>`);
    } else {
      parts.push(`<p class="gl-chat-msg-line">${applyBrainInlineBold(escapeHtml(line))}</p>`);
    }
  }
  return parts.join('');
}

function extractSectionTitleFromIntent(intent) {
  const s = String(intent || '').trim();
  if (!s) return 'next';
  const low = s.toLowerCase();
  if (/\bdeferr(al|ment)\b/.test(low)) return 'Deferment';
  const m = s.match(
    /\b(deferment|forbearance|repayment|consolidation|fafsa|enrollment|refund|dispute)\b/i
  );
  if (m) return m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
  const words = s.split(/\s+/).filter(Boolean).slice(0, 3);
  if (words.length === 0) return 'next';
  return words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function peekBridgeFromSession() {
  try {
    const raw = sessionStorage.getItem(GL_BRIDGE_SESSION_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    const intent = String(data?.intent || '').trim();
    return intent ? { intent } : null;
  } catch (_) {
    return null;
  }
}

function clearBridgeFromSession() {
  try {
    sessionStorage.removeItem(GL_BRIDGE_SESSION_KEY);
  } catch (_) {}
}

function mountUserChatShell(userText) {
  const msg = document.createElement('div');
  msg.className = 'gl-chat-msg gl-chat-msg--user';
  msg.setAttribute('role', 'article');
  msg.setAttribute('aria-label', 'Your question');
  const body = document.createElement('div');
  body.className = 'gl-chat-msg-body';
  body.innerHTML = `<p class="gl-chat-msg-line">${escapeHtml(String(userText || '').trim())}</p>`;
  msg.appendChild(body);
  return msg;
}

function mountBrainChatShell(text, actionLink, bridgeIntent) {
  const msg = document.createElement('div');
  msg.className = 'gl-chat-msg gl-chat-msg--assistant';
  const body = document.createElement('div');
  body.className = 'gl-chat-msg-body';
  body.innerHTML = renderBrainMessageHtml(text);
  msg.appendChild(body);
  const go = normalizeHttpsActionUrl(actionLink);
  if (go) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gl-chat-action-go';
    btn.textContent = "Let's Go";
    btn.addEventListener('click', () => {
      if (bridgeIntent) {
        const s = String(bridgeIntent).slice(0, 2000);
        try {
          sessionStorage.setItem(GL_BRIDGE_SESSION_KEY, JSON.stringify({ intent: s, ts: Date.now() }));
        } catch (_) {}
        void storageLocalSet({
          [GL_LAST_INTENT_KEY]: s,
          [GL_PENDING_TASK_KEY]: { intent: s, ts: Date.now() },
        });
      }
      window.location.assign(go);
    });
    msg.appendChild(btn);
  }
  return msg;
}

function prependBrainChatMessage(text, actionLink, bridgeIntent, userPrompt) {
  const wrap = getGlEl('gl-chat-messages');
  if (!wrap) return;
  wrap.prepend(mountBrainChatShell(text, actionLink, bridgeIntent));
  if (userPrompt != null && String(userPrompt).trim()) {
    wrap.prepend(mountUserChatShell(String(userPrompt).trim()));
  }
  const hist = getGlEl('gl-chat-history');
  if (hist) hist.scrollTop = 0;
}

function appendBrainChatMessage(text, actionLink, bridgeIntent, userPrompt) {
  const wrap = getGlEl('gl-chat-messages');
  if (!wrap) return;
  if (userPrompt != null && String(userPrompt).trim()) {
    wrap.appendChild(mountUserChatShell(String(userPrompt).trim()));
  }
  wrap.appendChild(mountBrainChatShell(text, actionLink, bridgeIntent));
  scrollBrainChatToTop();
}

function scrollBrainChatToTop() {
  const hist = getGlEl('gl-chat-history');
  if (hist) hist.scrollTop = 0;
}

async function maybePostNavigateContinuity() {
  if (isGhostMode()) return;

  const wazePending = await storageLocalGet(GL_PENDING_TASK_KEY);
  const wpt = wazePending[GL_PENDING_TASK_KEY];
  if (wpt && typeof wpt === 'object' && String(wpt.intent || '').trim()) return;

  const bridge = peekBridgeFromSession();
  let intent = '';
  let mode = '';

  if (bridge) {
    clearBridgeFromSession();
    await storageLocalRemove(GL_LAST_INTENT_KEY);
    intent = bridge.intent;
    mode = 'arrived';
  } else {
    const r = await storageLocalGet(GL_LAST_INTENT_KEY);
    const s = r[GL_LAST_INTENT_KEY];
    if (typeof s === 'string' && s.trim()) {
      intent = s.trim();
      mode = 'continuing';
    }
  }

  if (!intent) return;

  expandIndustrialMainUi();
  applyUniversalIntentPivot(intent);
  clearActiveGlassState({ flushIntentNorm: true });
  resetDebugTrace(intent);

  scheduleChatIslandTeleportFadeIn();

  const chatInner = getGlEl('gl-chatbox');
  activateGreenRim();

  const lead =
    mode === 'arrived'
      ? `We've arrived. Finding the '${extractSectionTitleFromIntent(intent)}' section now...`
      : `Continuing: ${intent}. I'm scanning this new page now...`;
  prependBrainChatMessage(lead, '', null, intent);
  chatInner?.classList.add('gl-thinking');
  setInstruction('');
  setHint('Scanning this page for your task...');

  if (!isContextValid()) {
    chatInner?.classList.remove('gl-thinking');
    scrollBrainChatToTop();
    return;
  }

  setHint('Checking Sentinel path…');
  const sentinelNav = await requestSentinelGhostPath(location.href, intent);
  if (sentinelNav.matched && sentinelNav.result) {
    await new Promise((r) => setTimeout(r, 100));
    chatInner?.classList.remove('gl-thinking');
    if (mode === 'continuing') await storageLocalRemove(GL_LAST_INTENT_KEY);
    ingestNeuralReasoning('[Sentinel] Ghost Path matched — continuity route.');
    const res = sentinelNav.result;
    const rsn = extractBrainReasoning(res);
    if (rsn) ingestNeuralReasoning(rsn);
    appendDebugTraceFromBrainResult(res, intent);
    const plan = (res.planText || '').trim();
    const spot = applyUniversalBrainSurfaceFromResult(res, plan, intent);
    const contPlan = plan || 'Here is what to do next.';
    appendBrainChatMessage(contPlan, pickActionLink(res), intent, intent);
    snapGlRoadmapPersistChat(intent, contPlan);
    if (spot === 'edu') {
      setHint('Read the highlighted section — click the ring when you are done.');
    } else if (spot === 'ctl') {
      setHint('Follow the highlighted control when you are ready.');
    } else {
      setHint(
        res.intentKind === 'general'
          ? 'Direct answer — use links above if shown.'
          : 'Follow the steps on this page when you are ready.'
      );
    }
    glPrevUniversalIntentNorm = normalizeIntentForPivot(intent);
    void persistUniversalRoadmapState();
    void persistGlassShellState();
    scrollBrainChatToTop();
    return;
  }

  const neuralVision = await brainPageScreenshotAllowedFromStorage();

  const bg = await new Promise((resolve) => {
    chrome.runtime.sendMessage(
      {
        type: 'GL_GLOBAL_BRAIN',
        intent,
        url: location.href,
        bodyText: brainPageTextExcerptForSocket(),
        neuralVision,
      },
      (response) => {
        if (chrome.runtime.lastError) {
          noteChromeCallbackError('GL_GLOBAL_BRAIN');
          resolve(null);
          return;
        }
        resolve(response);
      }
    );
  });

  chatInner?.classList.remove('gl-thinking');

  if (bg?.ghostBlocked) {
    setHint('Glass is paused — click Resume to continue.');
    scrollBrainChatToTop();
    return;
  }
  if (bg?.error === 'no_api_key') {
    showConnectBrainPanel();
    setHint('');
    scrollBrainChatToTop();
    return;
  }
  if (bg?.ok && bg.result) {
    if (mode === 'continuing') await storageLocalRemove(GL_LAST_INTENT_KEY);
    const rsn = extractBrainReasoning(bg.result);
    if (rsn) ingestNeuralReasoning(rsn);
    appendDebugTraceFromBrainResult(bg.result, intent);
    const plan = (bg.result.planText || '').trim();
    const spot = applyUniversalBrainSurfaceFromResult(bg.result, plan, intent);
    const contPlanBg = plan || 'Here is what to do next.';
    appendBrainChatMessage(contPlanBg, pickActionLink(bg.result), intent, intent);
    snapGlRoadmapPersistChat(intent, contPlanBg);
    if (spot === 'edu') {
      setHint('Read the highlighted section — click the ring when you are done.');
    } else if (spot === 'ctl') {
      setHint('Follow the highlighted control when you are ready.');
    } else {
      setHint(
        bg.result.intentKind === 'general'
          ? 'Direct answer — use links above if shown.'
          : 'Follow the steps on this page when you are ready.'
      );
    }
    glPrevUniversalIntentNorm = normalizeIntentForPivot(intent);
    void persistUniversalRoadmapState();
    void persistGlassShellState();
  } else {
    setHint(`Could not refresh the Brain on this page — try ${GL_PRIMARY_CTA_LABEL} again.`);
  }
  scrollBrainChatToTop();
}

function waitForPageLoad() {
  return new Promise((resolve) => {
    if (document.readyState === 'complete') {
      void requestAnimationFrame(() => resolve());
      return;
    }
    window.addEventListener('load', () => resolve(), { once: true });
  });
}

async function runWazeLandingScanIfPending(opts = {}) {
  if (opts.skipBecause404Heal || isGhostMode()) {
    opts.onDone?.();
    return;
  }

  const snap = await storageLocalGet(GL_PENDING_TASK_KEY);
  const pt = snap[GL_PENDING_TASK_KEY];
  let intent = pt && typeof pt === 'object' ? String(pt.intent || '').trim() : '';
  if (!intent) {
    const br = peekBridgeFromSession();
    if (br?.intent) intent = String(br.intent).trim();
  }
  if (!intent) {
    const li = await storageLocalGet(GL_LAST_INTENT_KEY);
    const s = li[GL_LAST_INTENT_KEY];
    if (typeof s === 'string' && s.trim()) intent = s.trim();
  }
  if (!intent) {
    opts.onDone?.();
    return;
  }
  if (wazeLandingScanRan) return;

  wazeLandingScanRan = true;
  let suppressOnDone = false;

  try {
    clearBridgeFromSession();
    applyUniversalIntentPivot(intent);
    clearActiveGlassState({ flushIntentNorm: true });
    resetDebugTrace(intent);

    let recalcMsgShown = false;
    const markPathBlockedRecalc = () => {
      setInstruction('Recalculating path...');
      setHint('');
      if (!recalcMsgShown) {
        ingestNeuralReasoning('[Smart Navigator] Step target missing — fresh landing scan.');
        recalcMsgShown = true;
      }
    };

    if (document.body && hostEl && currentWorkflow?.steps?.[currentStepIndex]) {
      const st0 = currentWorkflow.steps[currentStepIndex];
      if (String(st0.actionType || '').toLowerCase() !== 'done' && !findElement(st0)) {
        markPathBlockedRecalc();
      }
    }

    await waitForPageLoad();
    if (!document.body || !hostEl) return;

    if (currentWorkflow?.steps?.[currentStepIndex]) {
      const st = currentWorkflow.steps[currentStepIndex];
      if (String(st.actionType || '').toLowerCase() !== 'done') {
        const hit = findElement(st);
        if (hit) {
          await storageLocalRemove(GL_PENDING_TASK_KEY);
          showWarning(false);
          exitHumbleMode();
          stopThinkingAnimation();
          stopWatching();
          const edu = isEducationReadStep(st);
          positionSpotlight(hit, { bounce: true, education: edu, notifyTakeMe: true });
          attachSpotlightTracking(hit);
          hit.scrollIntoView({ behavior: 'smooth', block: 'center' });
          attachClickDetection(hit, st);
          clearActions();
          if (currentStepIndex > 0) addButton('← Back', 'gl-btn-back', goBackStep);
          setHint(
            edu
              ? 'Read the highlighted section — click the ring when you are done.'
              : 'Click the highlighted element to continue automatically.'
          );
          setInstruction(st.instruction || '');
          startJanitor();
          getGlEl('gl-chatbox')?.classList.remove('gl-thinking');
          ingestNeuralReasoning('[Smart Navigator] Step target found on load — path clear.');
          suppressOnDone = true;
          return;
        }
        markPathBlockedRecalc();
      }
    }

    setHint('Checking Sentinel path…');
    const sentinelWaze = await requestSentinelGhostPath(location.href, intent);
    if (sentinelWaze.matched && sentinelWaze.result) {
      await new Promise((r) => setTimeout(r, 100));
      getGlEl('gl-chatbox')?.classList.remove('gl-thinking');
      await storageLocalRemove(GL_PENDING_TASK_KEY);
      const res = sentinelWaze.result;
      const plan = (res.planText || '').trim();
      const rsn = extractBrainReasoning(res);
      if (rsn) ingestNeuralReasoning(rsn);
      appendDebugTraceFromBrainResult(res, intent);
      const spotKind = applyUniversalBrainSurfaceFromResult(res, plan, intent);
      const wazeDisplayPlan =
        buildSolveChatDisplayPlan(res, plan) || 'Sentinel route on this page.';
      prependBrainChatMessage(wazeDisplayPlan, pickActionLink(res), intent, intent);
      snapGlRoadmapPersistChat(intent, wazeDisplayPlan);
      setInstruction('');
      setHint(
        spotKind === 'edu'
          ? 'Read the highlighted section — click the ring when you are done.'
          : spotKind === 'ctl'
            ? 'Follow the highlighted control when you are ready.'
            : 'Sentinel path — follow the steps when you are ready.'
      );
      glPrevUniversalIntentNorm = normalizeIntentForPivot(intent);
      void persistUniversalRoadmapState();
      void persistGlassShellState();
      return;
    }

    const rough404 = detectWaze404Signals();
    if (rough404) {
      const searchEl = findBestSiteSearchInput();
      if (searchEl) {
        positionSpotlight(searchEl, { bounce: true, notifyTakeMe: true });
        attachSpotlightTracking(searchEl);
        getGlEl('gl-chatbox')?.classList.add('gl-thinking');
      }
    }

    const bodyText = brainPageTextExcerptForSocket().slice(0, 15000);
    const reply = await sendBrainMessage('GL_LANDING_SCAN', {
      intent,
      url: location.href,
      bodyText,
      rough404,
    });

    getGlEl('gl-chatbox')?.classList.remove('gl-thinking');

    if (!reply) {
      await storageLocalRemove(GL_PENDING_TASK_KEY);
      setHint(`Landing scan lost connection — tap ${GL_PRIMARY_CTA_LABEL}.`);
      return;
    }
    if (reply.ghostBlocked) {
      setHint('Glass is paused — resume to finish the landing scan.');
      return;
    }
    if (reply.error === 'no_api_key') {
      showConnectBrainPanel();
      setHint('Connect the Brain to finish landing calibration.');
      return;
    }

    await storageLocalRemove(GL_PENDING_TASK_KEY);

    if (reply.ok && reply.result) {
      const res = reply.result;
      const plan = (res.planText || '').trim();
      const rsn = extractBrainReasoning(res);
      if (rsn) ingestNeuralReasoning(rsn);
      appendDebugTraceFromBrainResult(res, intent);
      const spotKind = applyUniversalBrainSurfaceFromResult(res, plan, intent);
      let wazeSpotlit = !!spotKind;
      if (spotKind === 'edu') {
        glLog('found', '[Waze] Education highlight (roadmap / brain)', '');
      } else if (spotKind === 'ctl') {
        glLog('found', '[Waze] Control spotlight (roadmap / brain)', '');
      }
      if (!wazeSpotlit && rough404) {
        const se2 = findBestSiteSearchInput();
        if (se2) {
          positionSpotlight(se2, { bounce: true, notifyTakeMe: true });
          attachSpotlightTracking(se2);
        }
      }
      const landingDisplayPlan =
        buildSolveChatDisplayPlan(res, plan) || 'Here is what to do on this page.';
      prependBrainChatMessage(landingDisplayPlan, pickActionLink(res), intent, intent);
      snapGlRoadmapPersistChat(intent, landingDisplayPlan);
      setInstruction('');
      setHint(
        res.intentKind === 'general'
          ? 'Direct guidance — use links above if shown.'
          : 'Follow the highlighted control when you are ready.'
      );
      glPrevUniversalIntentNorm = normalizeIntentForPivot(intent);
      void persistUniversalRoadmapState();
      void persistGlassShellState();
    } else {
      setHint(`Landing scan did not return a plan — tap ${GL_PRIMARY_CTA_LABEL}.`);
    }
  } finally {
    getGlEl('gl-chatbox')?.classList.remove('gl-thinking');
    if (!suppressOnDone) opts.onDone?.();
  }
}

function clearActions() {
  const el = getGlEl('gl-actions');
  if (el) el.innerHTML = '';
}

function addButton(label, className, onClick) {
  const el = getGlEl('gl-actions');
  if (!el) return;
  const btn = document.createElement('button');
  btn.className = className;
  btn.textContent = label;
  btn.addEventListener('click', onClick);
  el.appendChild(btn);
  return btn;
}

// ─────────────────────────────────────────────
// 11. DRAGGABLE CHAT BOX
// ─────────────────────────────────────────────

function makeDraggable() {
  const box    = getChatIsland();
  const handle = getGlEl('gl-cc-toolbar');
  if (!box || !handle) return;

  let dragging = false, startX, startY;

  handle.addEventListener('mousedown', (e) => {
    if (e.target.closest('#gl-header-actions')) return;
    dragging = true;
    startX = e.clientX; startY = e.clientY;
    const r = box.getBoundingClientRect();
    box.style.setProperty('right', 'auto', 'important');
    box.style.setProperty('bottom', 'auto', 'important');
    box.style.setProperty('left', `${r.left}px`, 'important');
    box.style.setProperty('top', `${r.top}px`, 'important');
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    e.preventDefault();
  });

  function onMove(e) {
    if (!dragging) return;
    const r = box.getBoundingClientRect();
    const curL = parseFloat(box.style.left) || 0;
    const curT = parseFloat(box.style.top) || 0;
    const nextL = Math.max(0, Math.min(curL + e.clientX - startX, window.innerWidth - r.width));
    const nextT = Math.max(0, Math.min(curT + e.clientY - startY, window.innerHeight - r.height));
    box.style.setProperty('left', `${nextL}px`, 'important');
    box.style.setProperty('top', `${nextT}px`, 'important');
    startX = e.clientX; startY = e.clientY;
  }
  function onUp() {
    dragging = false;
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', onUp);
  }
}

let suppressGhostAnchorClick = false;

function clampGhostAnchorOnScreen() {
  const anchor = getGlEl('gl-ghost-anchor');
  if (!anchor || anchor.classList.contains('gl-hidden')) return;
  const margin = 6;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const r = anchor.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return;

  const fullyOff =
    r.right < margin || r.left > vw - margin || r.bottom < margin || r.top > vh - margin;
  if (fullyOff) {
    anchor.style.left = 'auto';
    anchor.style.top = '20px';
    anchor.style.right = '20px';
    anchor.style.bottom = 'auto';
    void storageLocalRemove(GHOST_ANCHOR_POS_KEY);
    return;
  }

  const usingLeftTop =
    anchor.style.left &&
    anchor.style.top &&
    anchor.style.right === 'auto' &&
    anchor.style.bottom === 'auto';
  if (!usingLeftTop) return;

  let l = r.left;
  let t = r.top;
  const maxL = vw - r.width - margin;
  const maxT = vh - r.height - margin;
  if (l >= margin && l <= maxL && t >= margin && t <= maxT) return;
  l = Math.min(Math.max(l, margin), Math.max(margin, maxL));
  t = Math.min(Math.max(t, margin), Math.max(margin, maxT));
  anchor.style.left = `${l}px`;
  anchor.style.top = `${t}px`;
  anchor.style.right = 'auto';
  anchor.style.bottom = 'auto';
}

function ensureGhostAnchorResizeClamp() {
  if (window.__glHandshakeResizeBound) return;
  window.__glHandshakeResizeBound = true;
  window.addEventListener(
    'resize',
    () => {
      requestAnimationFrame(() => clampGhostAnchorOnScreen());
    },
    { passive: true }
  );
}

function loadGhostAnchorPosition() {
  void storageLocalGet(GHOST_ANCHOR_POS_KEY).then((r) => {
    const p = r[GHOST_ANCHOR_POS_KEY];
    const anchor = getGlEl('gl-ghost-anchor');
    if (!anchor || !p || typeof p.left !== 'number' || typeof p.top !== 'number') {
      clampGhostAnchorOnScreen();
      return;
    }
    anchor.style.left = `${p.left}px`;
    anchor.style.top = `${p.top}px`;
    anchor.style.right = 'auto';
    anchor.style.bottom = 'auto';
    requestAnimationFrame(() => clampGhostAnchorOnScreen());
  });
}

function updateGhostAnchorVisibility() {
  const panel = getChatIsland();
  const anchor = getGlEl('gl-ghost-anchor');
  if (!anchor) return;
  if (!panel) {
    anchor.classList.add('gl-hidden');
    return;
  }
  const sidebarOpen = isGlassSidebarActive();
  anchor.classList.toggle('gl-hidden', sidebarOpen);
  if (!sidebarOpen) loadGhostAnchorPosition();
}

function bindGhostAnchorDrag() {
  const anchor = getGlEl('gl-ghost-anchor');
  if (!anchor || anchor._glGhostBound) return;
  anchor._glGhostBound = true;

  let dragging = false;
  let startX = 0;
  let startY = 0;

  anchor.addEventListener('mousedown', (e) => {
    e.preventDefault();
    ghostAnchorDragMoved = false;
    suppressGhostAnchorClick = false;
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    const r = anchor.getBoundingClientRect();
    anchor.style.right = 'auto';
    anchor.style.bottom = 'auto';
    anchor.style.left = `${r.left}px`;
    anchor.style.top = `${r.top}px`;

    function onMove(ev) {
      if (!dragging) return;
      if (Math.abs(ev.clientX - startX) + Math.abs(ev.clientY - startY) > 4) ghostAnchorDragMoved = true;
      const ar = anchor.getBoundingClientRect();
      const curL = parseFloat(anchor.style.left) || 0;
      const curT = parseFloat(anchor.style.top) || 0;
      anchor.style.left = `${Math.max(0, Math.min(curL + ev.clientX - startX, window.innerWidth - ar.width))}px`;
      anchor.style.top = `${Math.max(0, Math.min(curT + ev.clientY - startY, window.innerHeight - ar.height))}px`;
      startX = ev.clientX;
      startY = ev.clientY;
    }
    function onUp() {
      dragging = false;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      suppressGhostAnchorClick = ghostAnchorDragMoved;
      const left = parseFloat(anchor.style.left);
      const top = parseFloat(anchor.style.top);
      if (!Number.isNaN(left) && !Number.isNaN(top)) {
        void storageLocalSet({ [GHOST_ANCHOR_POS_KEY]: { left, top } });
      }
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });

  anchor.addEventListener('click', (e) => {
    if (suppressGhostAnchorClick) {
      if (eventTargetIsInsideGlassLayerShadow(e)) {
        e.preventDefault();
        e.stopPropagation();
      }
      suppressGhostAnchorClick = false;
      return;
    }
    openGlassProfessionalFromAnchor();
  });
}

// ─────────────────────────────────────────────
// 12. WORKFLOW STATE (chrome.storage.local)
// ─────────────────────────────────────────────

const STORAGE_KEY = 'glassLayer_state';
const loadState = glGuard(async () => {
  const r = await storageLocalGet(STORAGE_KEY);
  return r[STORAGE_KEY] || {};
});
const saveState = glGuard(async (s) => {
  await storageLocalSet({ [STORAGE_KEY]: s });
});
const clearState = glGuard(async () => {
  await storageLocalRemove(STORAGE_KEY);
});

function detectWaze404Signals() {
  try {
    const rawT = document.title || '';
    const rawB = document.body?.innerText || '';
    const t = rawT.toLowerCase();
    const b = rawB.toLowerCase();
    if (rawT.includes('404') || rawB.includes('404')) return true;
    if (t.includes('not found') || b.includes('not found') || b.includes('page not found')) return true;
    if (t.includes('sorry') || b.includes('sorry')) return true;
    return false;
  } catch (_) {
    return false;
  }
}

function detectHttp404Page() {
  return detectWaze404Signals();
}

async function hasPendingGlassTask() {
  if (peekBridgeFromSession()) return true;
  const r = await storageLocalGet([GL_LAST_INTENT_KEY, STORAGE_KEY, GL_PENDING_TASK_KEY]);
  if (typeof r[GL_LAST_INTENT_KEY] === 'string' && r[GL_LAST_INTENT_KEY].trim()) return true;
  const pt = r[GL_PENDING_TASK_KEY];
  if (pt && typeof pt === 'object' && String(pt.intent || '').trim()) return true;
  const st = r[STORAGE_KEY] || {};
  return !!(st.workflowId && typeof st.stepIndex === 'number');
}

async function resolveSelfHealSearchKeyword(workflow, saved) {
  const bridge = peekBridgeFromSession();
  if (bridge?.intent) return extractSectionTitleFromIntent(bridge.intent);
  const r = await storageLocalGet(GL_LAST_INTENT_KEY);
  const li = r[GL_LAST_INTENT_KEY];
  if (typeof li === 'string' && li.trim()) return extractSectionTitleFromIntent(li);
  if (workflow) {
    return extractSectionTitleFromIntent(
      workflow.description || workflow.name || workflow.id || ''
    );
  }
  const wfId = saved?.workflowId;
  if (typeof wfId === 'string' && wfId.trim()) return extractSectionTitleFromIntent(wfId);
  return 'Deferment';
}

function isInsideGlassHost(node) {
  try {
    if (!node) return false;
    if (node instanceof Element && typeof node.closest === 'function') {
      if (node.closest('#glass-layer-host')) return true;
    }
    const root = node.getRootNode && node.getRootNode();
    if (root instanceof ShadowRoot) {
      const host = root.host;
      if (host instanceof Element && host.id === 'glass-layer-host') return true;
    }
    return false;
  } catch (_) {
    return false;
  }
}

/** Do not pierce Glass Layer’s own shadow — deepQuerySelector / collectDeep would otherwise match #gl-font-a etc. */
function isGlassLayerShadowHostElement(el) {
  return el instanceof Element && el.id === 'glass-layer-host';
}

/**
 * Best visible site search input (excludes #glass-layer-host). Used for 404 sledgehammer + submit.
 */
function findBestSiteSearchInput() {
  if (!document.body) return null;

  const passesSearchHeuristics = (el) => {
    if (!(el instanceof HTMLInputElement)) return false;
    if (isInsideGlassHost(el)) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width < 24 || rect.height < 8) return false;
    if (rect.bottom < 0 || rect.top > window.innerHeight + 80) return false;
    return true;
  };

  let fast = deepQuerySelector('[aria-label="Search"]');
  if (fast && passesSearchHeuristics(fast)) return fast;
  fast = deepQuerySelector('input.search-global-typeahead__input');
  if (fast && passesSearchHeuristics(fast)) return fast;

  const inputs = collectDeepMatchingElements(
    'input:not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="image"])'
  );
  let best = null;
  let bestScore = 0;

  for (const el of inputs) {
    if (!(el instanceof HTMLInputElement)) continue;
    if (isInsideGlassHost(el)) continue;
    const type = (el.type || '').toLowerCase();
    if (type === 'password' || type === 'checkbox' || type === 'radio' || type === 'file') continue;

    const rect = el.getBoundingClientRect();
    if (rect.width < 24 || rect.height < 8) continue;
    if (rect.bottom < 0 || rect.top > window.innerHeight + 80) continue;

    let score = 0;
    if (type === 'search') score += 100;
    const name = (el.name || '').toLowerCase();
    if (name === 'q' || name === 'query' || name === 'search' || name === 'keywords') score += 72;
    const id = (el.id || '').toLowerCase();
    if (id.includes('search')) score += 48;
    const ph = (el.placeholder || '').toLowerCase();
    if (ph.includes('search')) score += 34;
    const al = (el.getAttribute('aria-label') || '').toLowerCase();
    if (al.includes('search')) score += 34;
    if (el.closest('[role="search"], header, [role="banner"], nav, [role="navigation"]')) score += 28;

    if (score > bestScore) {
      bestScore = score;
      best = el;
    }
  }

  if (!best || bestScore < 40) return null;
  return best;
}

/**
 * Fills the most likely site search field (header / role=search / name=q) and submits.
 * Excludes Glass Layer's own shadow host in the light DOM.
 */
function triggerVisibleSiteSearch(keyword) {
  const q = String(keyword || '').trim();
  if (!q || !document.body) return false;

  const best = findBestSiteSearchInput();
  if (!best) return false;

  try {
    best.focus();
    best.value = q;
    best.dispatchEvent(new Event('input', { bubbles: true }));
    best.dispatchEvent(new Event('change', { bubbles: true }));
    try {
      best.dispatchEvent(new Event('keyup', { bubbles: true }));
    } catch (_) {}

    const form = best.form;
    if (form) {
      const submitBtn = form.querySelector('button[type="submit"], input[type="submit"]');
      if (submitBtn) submitBtn.click();
      else if (typeof form.requestSubmit === 'function') form.requestSubmit();
      else form.submit();
    } else {
      best.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true })
      );
    }
    glLog('nav', `[404 heal] Site search triggered for "${q}"`);
    return true;
  } catch (e) {
    glLog('warn', `[404 heal] Site search failed: ${e?.message || e}`);
    return false;
  }
}

async function handleHttp404SelfHeal(workflow, saved) {
  if (gl404SelfHealRan) return false;
  if (isGhostMode()) return false;
  if (!detectHttp404Page()) return false;
  if (!(await hasPendingGlassTask())) return false;

  gl404SelfHealRan = true;

  const section = await resolveSelfHealSearchKeyword(workflow, saved || {});
  const copy = `Looks like that direct link changed. I'm searching the home page for the new '${section}' section now...`;

  const island = getChatIsland();
  if (island) setGlassSidebarActive(true);
  expandIndustrialMainUi();
  getGlEl('gl-ghost-anchor')?.classList.add('gl-hidden');
  activateGreenRim();
  slamGlassLayerHostToFront();

  showGoldenPathRecoveryStatus('shift');

  setInstruction(copy);
  setHint('');
  prependBrainChatMessage(copy);

  setTimeout(() => {
    void triggerVisibleSiteSearch(section);
    setTimeout(() => hideGoldenPathRecoveryStatus(), 4200);
  }, 200);

  return true;
}

// ── Path Blacklisting ─────────────────────────────────────────────────────────
// Tracks URLs where the scout stalled for ≥5 s without finding a match.
// Entries expire after 30 minutes so temporary page-load issues don't
// permanently block a valid route.

const FAILED_PATHS_KEY = 'glassLayer_failedPaths';
const FAILED_PATH_TTL  = 30 * 60 * 1000; // 30 minutes

const loadFailedPaths = glGuard(async () => {
  const r = await storageLocalGet(FAILED_PATHS_KEY);
  return r[FAILED_PATHS_KEY] || [];
});

async function addFailedPath(url) {
  const paths = (await loadFailedPaths()) || [];
  const now   = Date.now();
  const fresh = paths.filter(p => now - p.timestamp < FAILED_PATH_TTL);
  if (!fresh.some(p => p.url === url)) fresh.push({ url, timestamp: now });
  await storageLocalSet({ [FAILED_PATHS_KEY]: fresh });
  return fresh;
}

async function isPathFailed(url) {
  if (!url) return false;
  const paths = (await loadFailedPaths()) || [];
  const now   = Date.now();
  return paths.some(p => p.url === url && now - p.timestamp < FAILED_PATH_TTL);
}

const clearFailedPaths = glGuard(async () => {
  await storageLocalRemove(FAILED_PATHS_KEY);
});

// ── Telemetry ─────────────────────────────────────────────────────────────────
// Logs structured events for the 'Fleet Learning' dataset.
// These appear in DevTools → Console under the [Glass Layer 🗺️] prefix.

function logTelemetry(event, data = {}) {
  glLog('map', `[TELEMETRY] ${event}`, {
    ...data,
    timestamp  : new Date().toISOString(),
    url        : location.href,
    stepIndex  : currentStepIndex,
    workflowId : currentWorkflow?.id ?? null,
  });
}

// ─────────────────────────────────────────────
// 12b. HUMAN CLAW V2.1 — NEW SYSTEMS
// ─────────────────────────────────────────────

// ── Viewport rim — #gl-viewport-rim inside Shadow DOM (green live / gray when paused) ──

function activateGreenRim() {
  syncGatedVisionRimClass();
}

function deactivateGreenRim() {
  hideNeuralRim();
}

// ── Ghost Rail Hook — Pre-Flight Intelligence ─────────────────────────────────
// Placeholder for the future Brain API call.
// Shows a 2-second "Consulting the global map" pulse before the first step,
// so the UI signals that the Scout is calibrating rather than jumping blindly.
// Future: replace the setTimeout with a real API fetch for intent-based routing.

async function fetchPreFlightIntel(intent) {
  if (isGhostMode()) {
    stopThinkingAnimation();
    stopBrainThinkScroll();
    return false;
  }
  hideConnectBrainPanel();
  const label = (intent || 'this goal').trim() || 'this goal';

  stopThinkingAnimation();
  exitHumbleMode();
  const chat = getGlEl('gl-chatbox');
  if (chat) {
    chat.classList.remove('gl-thinking');
    chat.classList.remove('gl-searching');
  }

  clearActions();
  setHint('');
  logTelemetry('preflight_intel', { intent: label, source: 'intentionality_engine' });
  glLog('nav', `[PreFlight] Intentionality sequence for "${label}"`);

  const rim = getGlEl('gl-viewport-rim');
  if (!isGlassRimPaused() && hasActiveGlassTask()) {
    rim?.classList.add('gl-viewport-rim--intent');
  }
  let brainPromise = Promise.resolve(null);
  try {
    setInstruction('Scanning...');
    await sleep(833);
    setInstruction('Consulting map...');
    brainPromise = sendBrainMessage('GL_PREFLIGHT', { intent: label, url: location.href });
    await sleep(833);
    setInstruction('Goal located.');
    await sleep(834);
  } finally {
    rim?.classList.remove('gl-viewport-rim--intent');
  }

  const reply = await brainPromise;

  if (reply?.ok === false && reply.error === 'no_api_key') {
    setInstruction('');
    setHint('');
    showConnectBrainPanel();
    return false;
  }

  if (reply?.ok && reply.result?.ghostRail) {
    glLog('nav', '[PreFlight] Ghost Rail', reply.result.ghostRail);
  }
  if (reply?.ok && reply.result?.planText) {
    glLog('nav', '[PreFlight] Plan text', reply.result.planText);
  } else if (reply && reply.ok === false) {
    glLog('warn', '[PreFlight] Brain error', reply.error);
  }

  setHint('');
  glLog('nav', '[PreFlight] Sequence complete — launching guide');
  return !!reply?.ok;
}

// ── Pause Glass — timed Ghost Mode (synced via chrome.storage.local + background brain guard) ──

function closePauseMenu() {
  getGlEl('gl-pause-menu')?.classList.add('gl-hidden');
}

function applyPausedChatUi() {
  if (!shadowRoot) return;
  hideNeuralRim();
  hideConnectBrainPanel();
  hideUniversalIntentUi();
  stopWatching();
  stopJanitor();
  stopBrainThinkScroll();
  cancelPageScanTimer();
  hideSpotlight();
  detachSpotlightTracking();
  detachClickDetection();

  const box = getGlEl('gl-chatbox');
  if (box) box.classList.add('gl-chatbox--paused');

  const pauseBtn = getGlEl('gl-pause-btn');
  if (pauseBtn) {
    pauseBtn.classList.add('active');
    pauseBtn.title = 'Glass is paused';
  }

  stopThinkingAnimation();
  exitHumbleMode();
  showWarning(false);
  setInstruction('Glass is Paused');
  setHint('Scouting and Brain calls are off. Click Resume when you are ready.');
  clearActions();
  addButton('Resume', 'gl-btn-primary gl-resume-btn', clearGhostPause);
  closePauseMenu();
  syncViewportRimPause();
}

function persistGhostPause(until) {
  ghostPauseUntil = until;
  void storageLocalSet({ [GL_GHOST_UNTIL_KEY]: until });
  syncViewportRimPause();
}

function setGlassPause(kind) {
  let until = 0;
  if (kind === '15m') until = Date.now() + 15 * 60 * 1000;
  else if (kind === '1h') until = Date.now() + 60 * 60 * 1000;
  else if (kind === 'forever') until = GL_GHOST_FOREVER;
  else return;

  persistGhostPause(until);
  applyPausedChatUi();
  logTelemetry('glass_pause', { kind, until });
  glLog('nav', `[Pause Glass] ${kind}`);
}

function clearGhostPause() {
  ghostPauseUntil = 0;
  void storageLocalSet({ [GL_GHOST_UNTIL_KEY]: 0 });

  const box = getGlEl('gl-chatbox');
  if (box) box.classList.remove('gl-chatbox--paused');
  const pauseBtn = getGlEl('gl-pause-btn');
  if (pauseBtn) {
    pauseBtn.classList.remove('active');
    pauseBtn.title = 'Pause Glass — timed pause';
  }
  syncViewportRimPause();

  glLog('nav', 'Glass resumed — scout reactivated');
  logTelemetry('glass_resume', {});

  if (currentWorkflow) runStep(currentStepIndex);
  else if (idleWorkflow) showIdleState(idleWorkflow);
}

function maybeExpireGhostPauseTick() {
  if (glNeuralRuntimeLost) return;
  if (!isContextValid()) return;
  if (ghostPauseUntil === GL_GHOST_FOREVER) return;
  if (ghostPauseUntil > 0 && Date.now() >= ghostPauseUntil) {
    ghostPauseUntil = 0;
    void storageLocalSet({ [GL_GHOST_UNTIL_KEY]: 0 });
    getGlEl('gl-chatbox')?.classList.remove('gl-chatbox--paused');
    const pb = getGlEl('gl-pause-btn');
    if (pb) {
      pb.classList.remove('active');
      pb.title = 'Pause Glass — timed pause';
    }
    syncViewportRimPause();
    if (currentWorkflow) runStep(currentStepIndex);
    else if (idleWorkflow) showIdleState(idleWorkflow);
  }
}

function onGlChromeStorageChanged(changes, area) {
  if (glNeuralRuntimeLost) return;
  if (!isContextValid()) return;
  if (area !== 'local') return;

  if (changes[NEURAL_LINK_STORAGE_KEY]) {
    const nv = changes[NEURAL_LINK_STORAGE_KEY].newValue;
    const ok = nv && String(nv).trim().length >= 12;
    if (ok && shadowRoot?.getElementById('gl-connect-gate-only')) {
      void glGuard(async () => {
        await handleNeuralHandshakeWake(null);
      })();
      return;
    }
  }

  if (!changes[GL_GHOST_UNTIL_KEY]) return;
  ghostPauseUntil = changes[GL_GHOST_UNTIL_KEY].newValue ?? 0;
  syncViewportRimPause();
  if (!shadowRoot) return;
  if (isGhostMode()) applyPausedChatUi();
  else {
    getGlEl('gl-chatbox')?.classList.remove('gl-chatbox--paused');
    const p = getGlEl('gl-pause-btn');
    if (p) {
      p.classList.remove('active');
      p.title = 'Pause Glass — timed pause';
    }
    syncGatedVisionRimClass();
    if (currentWorkflow) runStep(currentStepIndex);
    else if (idleWorkflow) showIdleState(idleWorkflow);
  }
}

try {
  chrome.storage?.onChanged?.addListener(onGlChromeStorageChanged);
} catch (_) {
  /* Gemini / some embeds: chrome exists but chrome.storage is undefined in this world */
}

async function submitUniversalIntentFromBar() {
  hideGlSpotlightTopLayerPopover();
  const input = getGlEl('gl-universal-intent-input');
  const sendBtn = getGlEl('gl-universal-send');
  const intent = String(input?.value ?? glLastUniversalIntentInput ?? '').trim();
  const vaultSnap = glVaultSearchSnapWorkflow;
  if (!intent) {
    setHint(`Add a question or task, then tap ${GL_PRIMARY_CTA_LABEL}.`);
    return;
  }
  if (isGhostMode()) {
    setHint('Glass is paused — click Resume first.');
    return;
  }

  beginSolveLatencyMark();
  hideSentinelMatchBadge();
  ensureUniversalSolveIslandInteractive();

  if (
    isStudentAidHostname() &&
    Array.isArray(glHeroAtlas.workflows) &&
    glHeroAtlas.workflows.length > 0 &&
    intentMatchesStudentAidDefermentKeywords(intent)
  ) {
    const heroWf = findApplyForDefermentHeroWorkflow(glHeroAtlas.workflows);
    if (heroWf) {
      expandIndustrialMainUi();
      applyUniversalIntentPivot(intent);
      clearActiveGlassState({ flushIntentNorm: true });
      resetDebugTrace(intent);
      glVaultSearchSnapWorkflow = null;
      clearUniversalIntentInput(input);
      ingestNeuralReasoning(
        '[Hero Path] StudentAid.gov — instant Apply for Deferment (keyword match, no Brain wait).'
      );
      setupUniversalRoadmapFromVaultWorkflow(heroWf, intent);
      showSentinelMatchBadge();
      setHint('◈ Sentinel Match — Apply for Deferment (60-Second Student Loan Miracle).');
      logTelemetry('hero_path_deferment_instant', { id: heroWf.id });
      return;
    }
  }

  if (
    Array.isArray(glDomainAtlas.workflows) &&
    glDomainAtlas.workflows.length > 0 &&
    currentPageMatchesAtlasVaultKey(glDomainAtlas.vaultKey)
  ) {
    let pickAtlas = vaultFuzzyPickBestWorkflow(intent, glDomainAtlas.workflows);
    const atlasMin =
      glDomainAtlas.vaultKey === 'linkedin' && intentWantsLinkedInContactExport(intent)
        ? 0.42
        : GL_SENTINEL_ATLAS_SCORE_MIN;
    if (glDomainAtlas.vaultKey === 'linkedin' && intentWantsLinkedInContactExport(intent)) {
      const g = vaultPickLinkedInExportGoldenWorkflow(intent, glDomainAtlas.workflows);
      if (g && g.score >= 0.18) {
        if (!pickAtlas) {
          if (g.score >= atlasMin) pickAtlas = g;
        } else if (g.score >= atlasMin || g.score > pickAtlas.score) {
          pickAtlas = g;
        }
      }
    }
    if (pickAtlas && pickAtlas.score >= atlasMin) {
      expandIndustrialMainUi();
      applyUniversalIntentPivot(intent);
      clearActiveGlassState({ flushIntentNorm: true });
      resetDebugTrace(intent);
      glVaultSearchSnapWorkflow = null;
      clearUniversalIntentInput(input);
      ingestNeuralReasoning(
        `[Sentinel Match] ${(pickAtlas.score * 100).toFixed(0)}% — instant roadmap (domain atlas).`
      );
      setupUniversalRoadmapFromVaultWorkflow(pickAtlas.workflow, intent);
      showSentinelMatchBadge();
      setHint('◈ Sentinel Match — instant Vault retrieval.');
      logTelemetry('sentinel_atlas_instant_solve', {
        id: pickAtlas.workflow.id,
        score: pickAtlas.score,
        vaultKey: glDomainAtlas.vaultKey,
      });
      return;
    }
  }

  let vaultGuide = null;
  if (isLinkedInHostname()) {
    await loadWorkflows();
  }
  if (isLinkedInHostname() && glVaultLibraryWorkflows.length > 0) {
    const exportGolden = vaultPickLinkedInExportGoldenWorkflow(intent, glVaultLibraryWorkflows);
    if (exportGolden) {
      vaultGuide = exportGolden.workflow;
    } else if (vaultSnap && vaultIntentFuzzyScore(intent, vaultSnap) >= 0.2) {
      vaultGuide = vaultSnap;
    } else {
      const pick = vaultFuzzyPickBestWorkflow(intent, glVaultLibraryWorkflows);
      const liMin = intentWantsLinkedInContactExport(intent) ? 0.22 : 0.33;
      if (pick && pick.score >= liMin) vaultGuide = pick.workflow;
    }
  }
  let vaultStepsForGolden = [];
  if (vaultGuide) {
    vaultStepsForGolden = workflowToRoadmapStepsFromVault(vaultGuide);
    if (!vaultStepsForGolden.length) {
      ingestNeuralReasoning(
        '[Vault] Matched LinkedIn library row has no checklist steps — using Brain / Sentinel instead.'
      );
      vaultGuide = null;
    }
  }
  if (vaultGuide) {
    expandIndustrialMainUi();
    applyUniversalIntentPivot(intent);
    clearActiveGlassState({ flushIntentNorm: true });
    resetDebugTrace(intent);
    clearSolveLatencyMarkIfPending();
    glVaultSearchSnapWorkflow = null;
    clearUniversalIntentInput(input);
    logTelemetry('vault_solve_started_guide', { id: vaultGuide.id, name: vaultGuide.name });
    ingestNeuralReasoning(
      '[Vault Golden Path] LinkedIn demo_ready guide from the library — verified steps, not a live Brain guess.'
    );
    setupUniversalRoadmapFromVaultWorkflow(vaultGuide, intent, { hideUniversalBar: false });
    showSentinelMatchBadge();
    const planPreview = vaultStepsForGolden.map((s) => s.text).filter(Boolean).join('\n\n');
    const displayPlan =
      planPreview || 'Follow the verified Vault steps in the checklist — highlights update as you go.';
    prependBrainChatMessage(displayPlan, '', null, intent);
    snapGlRoadmapPersistChat(intent, displayPlan);
    void persistUniversalRoadmapState();
    void persistGlassShellState();
    setHint('◈ Golden Path — Vault library; follow each highlight on the real control.');
    return;
  }

  clearActiveGlassState({ flushIntentNorm: false });
  expandIndustrialMainUi();
  applyUniversalIntentPivot(intent);
  clearActiveGlassState({ flushIntentNorm: true });
  resetDebugTrace(intent);
  if (!sendBtn) {
    setHint('Glass UI is still loading — try again in a second.');
    return;
  }
  if (!sendBtn.dataset.glUniLabelBackup) {
    sendBtn.dataset.glUniLabelBackup = sendBtn.textContent.trim() || GL_PRIMARY_CTA_LABEL;
  }
  const labelBackup = sendBtn.dataset.glUniLabelBackup;
  const chatInner = getGlEl('gl-chatbox');

  clearUniversalIntentInput(input);
  focusNeuralReasoningLog();
  sendBtn.disabled = true;
  sendBtn.classList.add('gl-uni-send--loading');
  sendBtn.textContent = '';

  const neuralVision = brainAttachesPageScreenshotFromUi();

  const solveDeadline = Date.now() + GL_SOLVE_TIMEOUT_MS;

  try {
    setHint('Checking Sentinel path…');

    const sentinel = await requestSentinelGhostPath(location.href, intent);
    if (sentinel.matched && sentinel.result) {
      await new Promise((r) => setTimeout(r, 100));
      ingestNeuralReasoning('[Sentinel] Ghost Path matched — instant route (0.1s).');
      const rsn = extractBrainReasoning(sentinel.result);
      if (rsn) ingestNeuralReasoning(rsn);
      appendDebugTraceFromBrainResult(sentinel.result, intent);
      const plan = (sentinel.result.planText || '').trim();
      const actionLink = pickActionLink(sentinel.result);
      setInstruction('');
      const spot = applyUniversalBrainSurfaceFromResult(sentinel.result, plan, intent);
      const displayPlan =
        buildSolveChatDisplayPlan(sentinel.result, plan) || 'Sentinel route.';
      prependBrainChatMessage(displayPlan, actionLink, intent, intent);
      snapGlRoadmapPersistChat(intent, displayPlan);
      glPrevUniversalIntentNorm = normalizeIntentForPivot(intent);
      void persistUniversalRoadmapState();
      if (spot === 'edu') {
        setHint('Sentinel path — read the highlighted section.');
      } else if (spot === 'ctl') {
        setHint('Sentinel path — follow the highlighted control.');
      } else {
        setHint('Sentinel path is active on this URL.');
      }
      return;
    }

    setHint('Consulting the Brain…');
    chatInner?.classList.add('gl-thinking');

    const brainP = new Promise((resolve) => {
      if (!isContextValid()) {
        resolve(null);
        return;
      }
      chrome.runtime.sendMessage(
        {
          type: 'GL_GLOBAL_BRAIN',
          intent,
          url: location.href,
          bodyText: brainPageTextExcerptForSocket(),
          neuralVision,
        },
        (response) => {
          if (chrome.runtime.lastError) {
            noteChromeCallbackError('GL_GLOBAL_BRAIN');
            resolve(null);
            return;
          }
          resolve(response);
        }
      );
    });

    const msLeft = Math.max(0, solveDeadline - Date.now());
    const bg =
      msLeft <= 0
        ? { __glSolveTimedOut: true }
        : await Promise.race([
            brainP,
            new Promise((resolve) =>
              setTimeout(() => resolve({ __glSolveTimedOut: true }), msLeft)
            ),
          ]);

    if (bg && bg.__glSolveTimedOut) {
      clearSolveLatencyMarkIfPending();
      setInstruction(instructionTextForBrainTimeoutFallback());
      setHint('Scanning this page for search fields and key controls…');
      ingestNeuralReasoning('[Solve] Brain timeout — local DOM strategy scan.');
      runUniversalLocalStrategyScan();
      return;
    }

    if (!bg) {
      clearSolveLatencyMarkIfPending();
      setInstruction("What's on your mind? I can answer questions or guide you through a task.");
      setHint('Could not reach the Brain — try again in a moment.');
      return;
    }
    if (bg.ghostBlocked) {
      clearSolveLatencyMarkIfPending();
      setInstruction("What's on your mind? I can answer questions or guide you through a task.");
      setHint('Glass is paused on this page.');
      return;
    }
    if (bg.error === 'no_api_key') {
      clearSolveLatencyMarkIfPending();
      showConnectBrainPanel();
      setHint('');
      return;
    }
    if (!bg.ok) {
      clearSolveLatencyMarkIfPending();
      setInstruction("What's on your mind? I can answer questions or guide you through a task.");
      setHint('That did not go through. Please try again.');
      return;
    }
    const rsn = extractBrainReasoning(bg.result);
    if (rsn) ingestNeuralReasoning(rsn);
    appendDebugTraceFromBrainResult(bg.result, intent);
    const plan = (bg.result?.planText || '').trim();
    const actionLink = pickActionLink(bg.result);
    setInstruction('');
    const spot = applyUniversalBrainSurfaceFromResult(bg.result, plan, intent);
    const displayPlan = buildSolveChatDisplayPlan(bg.result, plan) || 'Here you go.';
    prependBrainChatMessage(displayPlan, actionLink, intent, intent);
    snapGlRoadmapPersistChat(intent, displayPlan);
    glPrevUniversalIntentNorm = normalizeIntentForPivot(intent);
    void persistUniversalRoadmapState();
    if (spot === 'edu') {
      setHint('Read the highlighted section — click the ring when you are done.');
    } else if (spot === 'ctl') {
      setHint('Follow the highlighted control when you are ready.');
    } else if (bg.result?.intentKind === 'general') {
      setHint('Direct answer — no page highlighting.');
    } else {
      setHint('Follow the steps on this page when you are ready.');
    }
  } finally {
    clearSolveLatencyMarkIfPending();
    chatInner?.classList.remove('gl-thinking');
    sendBtn.disabled = false;
    sendBtn.classList.remove('gl-uni-send--loading');
    sendBtn.textContent = labelBackup;
    syncGatedVisionRimClass();
    scrollBrainChatToTop();
    void persistGlassShellState();
  }
}

/** Same as submitUniversalIntentFromBar — instant / universal Solve entry. */
const handleUniversalSolve = submitUniversalIntentFromBar;

function glShadowDelegatedTarget(e, el) {
  if (!shadowRoot || !(el instanceof Element)) return false;
  try {
    if (shadowRoot.contains(el)) return true;
  } catch (_) {
    /* ignore */
  }
  try {
    if (typeof e.composedPath === 'function') {
      const path = e.composedPath();
      for (let i = 0; path && i < path.length; i++) {
        if (path[i] === el) return true;
        if (path[i] === shadowRoot) break;
      }
    }
  } catch (_) {
    /* ignore */
  }
  return false;
}

function bindUniversalIntentBar() {
  if (!shadowRoot) return;

  const stopKeyBleed = (e) => {
    if (!eventTargetIsInsideGlassLayerShadow(e)) return;
    if (glassLayerIsStandardClipboardShortcut(e)) return;
    e.stopPropagation();
  };

  /* ShadowRoot has no `dataset` in Chromium — use expando (same as _glKeyIsolationBound). */
  if (!shadowRoot._glUniBarDelegateBound) {
    shadowRoot._glUniBarDelegateBound = true;
    shadowRoot.addEventListener(
      'click',
      (e) => {
        const send = e.target?.closest?.('#gl-universal-send');
        if (!send || !glShadowDelegatedTarget(e, send)) return;
        e.preventDefault();
        e.stopPropagation();
        void glGuard(submitUniversalIntentFromBar)();
      },
      true
    );
    shadowRoot.addEventListener(
      'keydown',
      (e) => {
        if (e.key !== 'Enter' || e.shiftKey) {
          stopKeyBleed(e);
          return;
        }
        const inputEl = e.target?.closest?.('#gl-universal-intent-input');
        if (!inputEl || !glShadowDelegatedTarget(e, inputEl)) return;
        stopKeyBleed(e);
        e.preventDefault();
        void glGuard(submitUniversalIntentFromBar)();
      },
      true
    );
    shadowRoot.addEventListener('keyup', stopKeyBleed, true);
  }

  if (!shadowRoot._glUniMirrorDelegateBound) {
    shadowRoot._glUniMirrorDelegateBound = true;
    shadowRoot.addEventListener(
      'input',
      (e) => {
        const inputEl = e.target?.closest?.('#gl-universal-intent-input');
        if (!inputEl || !glShadowDelegatedTarget(e, inputEl)) return;
        glLastUniversalIntentInput = inputEl.value;
        hideSentinelMatchBadge();
        maybeEnableVisionFromIntentDeixis(inputEl.value);
        scheduleVaultSearchSnapHint(inputEl.value);
      },
      true
    );
    shadowRoot.addEventListener(
      'change',
      (e) => {
        const inputEl = e.target?.closest?.('#gl-universal-intent-input');
        if (!inputEl || !glShadowDelegatedTarget(e, inputEl)) return;
        glLastUniversalIntentInput = inputEl.value;
      },
      true
    );
  }

  const input = getGlEl('gl-universal-intent-input');
  if (input) glLastUniversalIntentInput = input.value || '';
}

async function mountUniversalGlassLayer() {
  if (!isContextValid()) return;
  if (!/^https?:/i.test(location.href)) return;
  if (shadowRoot?.getElementById('gl-connect-gate-only')) {
    if (hostEl) {
      hostEl.remove();
      hostEl = null;
    }
    shadowRoot = null;
  }
  if (!shadowRoot?.getElementById('gl-chatbox')) {
    await buildShadowDOM();
    const styleLink = shadowRoot.querySelector('link[rel="stylesheet"]');
    await new Promise((resolve) => {
      if (!styleLink) { resolve(); return; }
      if (styleLink.sheet) { resolve(); return; }
      styleLink.addEventListener('load', resolve, { once: true });
      styleLink.addEventListener('error', resolve, { once: true });
    });
    makeDraggable();
    bindGhostAnchorDrag();
    ensureGhostAnchorResizeClamp();
    bindButtons();
  }
  bindUniversalIntentBar();
  bindGatedVisionUi();
  await loadGatedVisionStateFromStorage();
  activateGreenRim();
  const gx = await storageLocalGet(GL_GHOST_UNTIL_KEY);
  ghostPauseUntil = gx[GL_GHOST_UNTIL_KEY] ?? 0;
  syncViewportRimPause();
  slamGlassLayerHostToFront();
  if (isGhostMode()) {
    applyPausedChatUi();
    releaseGlassSpaNavGate();
    return;
  }

  await applyChatLayoutFromStorage();
  applyFontScaleFromStorage();
  const savedUni = await loadState();
  const healed404Uni = await handleHttp404SelfHeal(null, savedUni);

  const pSnap = await storageLocalGet(GL_PENDING_TASK_KEY);
  const bridgeUni = peekBridgeFromSession();
  const hadPending =
    !healed404Uni &&
    !!(
      (pSnap[GL_PENDING_TASK_KEY] &&
        typeof pSnap[GL_PENDING_TASK_KEY] === 'object' &&
        String(pSnap[GL_PENDING_TASK_KEY].intent || '').trim()) ||
      (bridgeUni && String(bridgeUni.intent || '').trim())
    );

  const panel = getChatIsland();
  loadGhostAnchorPosition();

  const tid = await getGlassTabId();
  const shellR = await storageLocalGet([tabShellStorageKey(tid), GL_BRAIN_DOM_ONLY_KEY]);
  const tabShell = shellR[tabShellStorageKey(tid)];
  const domOnly =
    shellR[GL_BRAIN_DOM_ONLY_KEY] === true || tabShell?.domOnlyBrainSolve === true;
  syncDomOnlyBrainSolveUi(!!domOnly);

  const persistedRmBrief = hadPending ? null : await loadPersistedRoadmapBriefForMount();

  if (hadPending) {
    expandIndustrialMainUi();
    setInstruction('Scanning this page to confirm next steps…');
    setHint('Open the ◈ when you want to see progress.');
    showUniversalIntentUi({ preserveChat: true, preserveInstruction: true });
  } else {
    showUniversalIntentUi({ preserveChat: !!persistedRmBrief });
  }

  let roadmapRestore = { keepSidebarOpen: false };
  /* Restore before continuity so chat hydrate wins and we do not double-scan with GL_LAST_INTENT_KEY. */
  if (!glActiveRoadmap?.steps?.length) {
    roadmapRestore = (await restoreUniversalRoadmapFromStorage()) ?? { keepSidebarOpen: false };
  }

  if (!healed404Uni && !hadPending && !glActiveRoadmap?.steps?.length) {
    await glGuard(maybePostNavigateContinuity)();
  }
  if (panel) {
    if (roadmapRestore.keepSidebarOpen) {
      expandIndustrialMainUi();
      hostEl?.classList.remove('glass-layer-host--sentinel-collapsed');
      if (hostEl) delete hostEl.dataset.glSentinelCollapsed;
      setGlassSidebarActive(true);
      getGlEl('gl-ghost-anchor')?.classList.add('gl-hidden');
      activateGreenRim();
      void persistGlassShellState();
    } else {
      setGlassSidebarActive(false);
    }
  }
  updateGhostAnchorVisibility();

  if (hostEl) {
    const islHost = getChatIsland();
    const hidden = !islHost || !isGlassSidebarActive();
    if (!hidden) {
      hostEl.classList.remove('glass-layer-host--sentinel-collapsed');
      delete hostEl.dataset.glSentinelCollapsed;
    } else {
      hostEl.classList.add('glass-layer-host--sentinel-collapsed');
      hostEl.dataset.glSentinelCollapsed = '1';
    }
  }

  updateGhostAnchorVisibility();

  if (!healed404Uni && hadPending) {
    void glGuard(runWazeLandingScanIfPending)({
      onDone: () => {
        if (isGhostMode()) return;
        showUniversalIntentUi();
        const p = getChatIsland();
        if (p) setGlassSidebarActive(false);
      },
    });
  }

  syncGlassVersionUi();
  ensureUniversalRoadmapPageLifecycleHooks();
  pingBackgroundHandshake();
  releaseGlassSpaNavGate();
}

async function handleNeuralHandshakeWake(incomingKey) {
  if (incomingKey && String(incomingKey).trim().length >= 12) {
    await storageLocalSet({ [NEURAL_LINK_STORAGE_KEY]: String(incomingKey).trim() });
  }
  if (shadowRoot?.getElementById('gl-connect-gate-only')) {
    if (hostEl) {
      hostEl.remove();
      hostEl = null;
    }
    shadowRoot = null;
  }
  const workflows = await loadWorkflows();
  const workflow = matchWorkflowForCurrentPage(workflows);
  if (workflow) {
    await glGuard(init)();
    return;
  }
  await mountUniversalGlassLayer();
}

async function slamOpenGlassUi() {
  if (!getGlEl('gl-chatbox')) {
    const hasKey = await hasNeuralLinkKey();
    if (!hasKey) {
      await glGuard(init)();
    } else {
      const workflows = await loadWorkflows();
      const wf = matchWorkflowForCurrentPage(workflows);
      if (wf) {
        await glGuard(init)();
      } else {
        await mountUniversalGlassLayer();
      }
    }
  }
  slamGlassLayerHostToFront();
  const panel = getChatIsland();
  if (panel) {
    expandIndustrialMainUi();
    hostEl?.classList.remove('glass-layer-host--sentinel-collapsed');
    if (hostEl) delete hostEl.dataset.glSentinelCollapsed;
    setGlassSidebarActive(true);
    getGlEl('gl-ghost-anchor')?.classList.add('gl-hidden');
    activateGreenRim();
    bindUniversalIntentBar();
    void persistGlassShellState();
  }
}

function onGlChromeRuntimeMessage(msg, _sender, sendResponse) {
  if (glNeuralRuntimeLost) {
    try {
      sendResponse({ ok: false, error: 'neural_severed' });
    } catch (_) {
      /* ignore */
    }
    return false;
  }
  if (!isContextValid()) {
    try {
      sendResponse({ ok: false, error: 'context_unready' });
    } catch (_) {
      /* ignore */
    }
    return false;
  }

  if (msg?.action === 'GL_WAKE_UP') {
    if (!isContextValid()) {
      sendResponse({ ok: false });
      return true;
    }
    void glGuard(async () => {
      await handleNeuralHandshakeWake(msg.key);
    })();
    sendResponse({ ok: true });
    return true;
  }

  if (msg?.type === 'GL_SHOW_UI' || msg?.type === 'GL_OPEN_CHAT') {
    if (!isContextValid()) {
      sendResponse({ ok: false });
      return true;
    }
    void glGuard(async () => {
      await slamOpenGlassUi();
    })();
    sendResponse({ ok: true });
    return true;
  }

  if (msg?.type === 'GL_DOMAIN_ATLAS_PUSH') {
    const rows = Array.isArray(msg.rows) ? msg.rows : [];
    const vk = String(msg.vaultKey || '').trim();
    if (vk && rows.length) {
      const workflows = rows.map(normalizeVaultGlassPathRow).filter(Boolean);
      if (workflows.length) {
        glDomainAtlas = {
          vaultKey: vk,
          workflows,
          loadedAt: Date.now(),
        };
        if (currentPageMatchesAtlasVaultKey(vk)) {
          glVaultLibraryWorkflows = workflows;
          if (vk === 'linkedin') vaultLinkedInSliceWriteSession(workflows);
        }
        try {
          logTelemetry('domain_atlas_push', { vaultKey: vk, n: workflows.length });
        } catch (_) {
          /* ignore */
        }
        refreshVaultIntentSuggestionChips();
      }
    }
    try {
      sendResponse({ ok: true });
    } catch (_) {
      /* ignore */
    }
    return true;
  }

  if (msg?.type === 'GL_HERO_ATLAS_PUSH') {
    const rows = Array.isArray(msg.rows) ? msg.rows : [];
    const vk = String(msg.vaultKey || '').trim();
    if (vk && rows.length) {
      const workflows = rows.map(normalizeVaultGlassPathRow).filter(Boolean);
      if (workflows.length) {
        glHeroAtlas = {
          vaultKey: vk,
          workflows,
          loadedAt: Date.now(),
        };
        if (isStudentAidHostname()) {
          glVaultLibraryWorkflows = workflows;
        }
        try {
          logTelemetry('hero_atlas_push', { vaultKey: vk, n: workflows.length });
        } catch (_) {
          /* ignore */
        }
      }
    }
    try {
      sendResponse({ ok: true });
    } catch (_) {
      /* ignore */
    }
    return true;
  }

  if (msg?.type === 'GL_BRAIN_PLAN') {
    if (isGhostMode()) {
      sendResponse({ ok: false, ghostBlocked: true });
      return true;
    }
    if (!getGlEl('gl-chatbox')) {
      sendResponse({ ok: false, error: 'no_panel' });
      return true;
    }
    const panel = getChatIsland();
    if (panel) setGlassSidebarActive(true);
    expandIndustrialMainUi();
    getGlEl('gl-ghost-anchor')?.classList.add('gl-hidden');
    const plan = (msg.planText || '').trim();
    setInstruction('');
    prependBrainChatMessage(
      plan || 'Neural plan received.',
      pickActionLink(msg),
      msg.intent,
      msg.intent
    );
    scrollBrainChatToTop();
    setHint('Ghost Rail from the Brain — follow on this page, then start the guide if needed.');
    void persistGlassShellState();
    sendResponse({ ok: true });
    return true;
  }

  if (msg?.type === 'GL_GLOBAL_INTENT') {
    if (isGhostMode()) {
      sendResponse({ ok: false, ghostBlocked: true });
      return true;
    }
    if (!getGlEl('gl-chatbox')) {
      sendResponse({ ok: false, error: 'no_panel' });
      return true;
    }
    const panel = getChatIsland();
    if (panel) setGlassSidebarActive(true);
    expandIndustrialMainUi();
    getGlEl('gl-ghost-anchor')?.classList.add('gl-hidden');
    setInstruction(`Global intent: "${msg.intent}". Start or continue the guide from this panel.`);
    setHint('Use "Start Glass Guide" if you have not begun.');
    void persistGlassShellState();
    sendResponse({ ok: true });
    return true;
  }

  return false;
}

chrome.runtime.onMessage.addListener(onGlChromeRuntimeMessage);

ghostPauseTickIntervalId = setInterval(maybeExpireGhostPauseTick, 3000);

// ── 3-Second Page Scan Timer ──

function cancelPageScanTimer() {
  if (pageScanTimer) { clearTimeout(pageScanTimer); pageScanTimer = null; }
}

// ── Goal Guard — Visual Filtering ────────────────────────────────────────────
// Rejects elements that live inside nav bars, sidebars, or page headers.
// The real goal (Private Mode toggle) is always in the main content area.

function isInMainContent(el) {
  return !el.closest(
    'nav, [role="navigation"], [role="banner"], header, ' +
    'aside, .settings-nav, .nav-menu, [class*="sidebar"], [class*="nav-bar"], ' +
    '[class*="global-nav"], [class*="feed-nav"]'
  );
}

// Confidence threshold: goal element must be an actual toggle/radio, not a text link.
// Prevents snapping to sidebar menu items that merely mention "Privacy".
function isConfidentGoalElement(el) {
  if (!isInMainContent(el)) return false;

  const tag  = (el.tagName  || '').toLowerCase();
  const type = (el.getAttribute('type')  || '').toLowerCase();
  const role = (el.getAttribute('role')  || '').toLowerCase();

  // Direct toggle types
  if (tag === 'input' && (type === 'radio' || type === 'checkbox')) return true;
  if (role === 'radio' || role === 'checkbox' || role === 'switch')  return true;

  // Closest interactive ancestor is a toggle container
  if (el.closest('[role="radio"], [role="switch"], [role="checkbox"]')) return true;

  return false;
}

// ── Session Element Blacklist ─────────────────────────────────────────────────
// Tracks elements the Janitor snapped to but were not confirmed by the user.
// Blacklisted elements are skipped in future scans for the rest of the session.

const sessionBlacklist = new Set();

function getElementFingerprint(el) {
  const tag  = el.tagName || 'X';
  const id   = el.id || '';
  const cls  = (typeof el.className === 'string' ? el.className : '').split(' ').slice(0, 3).join('.');
  const text = (el.textContent || '').trim().slice(0, 30);
  const type = el.getAttribute('type') || '';
  return `${tag}|${id}|${cls}|${type}|${text}`;
}

function isElementBlacklisted(el) {
  return sessionBlacklist.has(getElementFingerprint(el));
}

function blacklistElement(el) {
  const fp = getElementFingerprint(el);
  sessionBlacklist.add(fp);
  glLog('warn', `[Session blacklist] Element blacklisted — resuming relentless search`, { fingerprint: fp });
  logTelemetry('element_blacklisted', { fingerprint: fp });
}

function cancelJanitorSnapTimer() {
  if (janitorSnapTimer) { clearTimeout(janitorSnapTimer); janitorSnapTimer = null; }
}

// ── Outcome-First Hijack ──
// On any page load, immediately scan for the FINAL goal element.
// If 'Private Mode' (or any final-step keyword) is visible right now,
// skip all intermediate steps and snap directly to the goal.

function checkOutcomeFirst() {
  if (isGhostMode()) return false;
  if (!currentWorkflow) return false;

  const steps = currentWorkflow.steps;
  let finalStep = null;
  let finalIdx  = -1;

  for (let i = steps.length - 1; i >= 0; i--) {
    if (steps[i].actionType !== 'done') { finalStep = steps[i]; finalIdx = i; break; }
  }

  // Outcome-First only moves FORWARD — never teleports backwards
  if (!finalStep || finalIdx <= currentStepIndex) return false;

  const goalEl = findElement(finalStep);
  if (!goalEl) return false;

  // ── Confidence + Location Guards ──────────────────────────────────────────
  // Must be a real toggle in the main content — not a sidebar link mentioning "Privacy"
  if (!isConfidentGoalElement(goalEl))  { glLog('scan', 'Outcome-First: candidate rejected (not a toggle in main content)', goalEl); return false; }
  if (isElementBlacklisted(goalEl))     { glLog('scan', 'Outcome-First: candidate is session-blacklisted — skipping', goalEl); return false; }

  glLog('found', `Outcome-First Hijack: confirmed toggle at Step ${finalIdx + 1}`, goalEl);
  logTelemetry('outcome_first_hijack', { snappedToStep: finalIdx + 1, url: location.href });

  stopThinkingAnimation();
  currentStepIndex = finalIdx;
  saveState({ workflowId: currentWorkflow.id, stepIndex: finalIdx });

  renderStepPips(steps.length, finalIdx);
  positionSpotlight(goalEl, { education: isEducationReadStep(finalStep) });
  attachSpotlightTracking(goalEl);
  goalEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  attachClickDetection(goalEl, finalStep);

  // "Shortcut Found!" — forward teleportation message
  const shortcutName = finalStep.semanticHint || finalStep.textIntent || `Step ${finalIdx + 1}`;
  setInstruction(`Shortcut Found! Snapping to "${shortcutName}" in the main menu…`);
  setHint('Goal is visible. Click the ring to complete this step.');
  clearActions();
  if (finalIdx > 0) addButton('← Back', 'gl-btn-back', goBackStep);
  startJanitor();
  return true;
}

// ── Contextual Clipboard ──
// Detects high-value fields (API keys, emails, numeric IDs) near the
// spotlighted element and humbly asks if the user wants to remember them.

const sessionContext = {};

function checkForHighValueFields(el) {
  const container = el.closest('form, main, [class*="settings"], [class*="account"]')
    || el.parentElement;
  if (!container) return;

  const inputs = container.querySelectorAll(
    'input[type="text"], input[type="email"], input:not([type="radio"]):not([type="checkbox"]):not([type="submit"]):not([type="button"])'
  );

  for (const input of inputs) {
    const val = (input.value || '').trim();
    if (!val) continue;

    const isApiKey    = /[a-zA-Z0-9_-]{20,}/.test(val);
    const isEmail     = /[\w.+-]+@[\w-]+\.\w+/.test(val);
    const isNumericId = /^\d{8,}$/.test(val);

    if (isApiKey || isEmail || isNumericId) {
      const label = (
        input.getAttribute('aria-label') ||
        input.getAttribute('placeholder') ||
        input.previousElementSibling?.textContent?.trim() ||
        (isEmail ? 'email' : isApiKey ? 'API key' : 'ID')
      ).slice(0, 40);
      showContextualClipboardPrompt(label, val);
      return;
    }
  }
}

function showContextualClipboardPrompt(label, value) {
  if (getGlEl('gl-clipboard-btn')) return; // already shown

  const preview = value.length > 16 ? value.slice(0, 8) + '…' + value.slice(-4) : value;
  setHint(`I see a key here. Should I remember this for the next step?`);

  const btn = addButton(`Remember "${label}"`, 'gl-btn-secondary', () => {
    sessionContext[label] = value;
    if (btn) btn.remove();
    setHint(`Remembered! "${label}" stored for next steps.`);
    logTelemetry('contextual_clipboard', { label, valuePreview: preview });
  });
  if (btn) btn.id = 'gl-clipboard-btn';
}

// ─────────────────────────────────────────────
// 13. WORKFLOW RUNNER
// ─────────────────────────────────────────────

let currentWorkflow  = null;
let currentStepIndex = 0;
let isAdvancing      = false;

async function startWorkflow(workflow) {
  if (isGhostMode()) {
    setHint('Glass is paused — click Resume to start the guide.');
    return;
  }
  hideConnectBrainPanel();
  clearBrainChatMessages();
  const panel = getChatIsland();
  if (panel) setGlassSidebarActive(true);
  expandIndustrialMainUi();
  getGlEl('gl-ghost-anchor')?.classList.add('gl-hidden');
  idleWorkflow     = null;
  currentWorkflow  = workflow;
  currentStepIndex = 0;
  isAdvancing      = false;
  activateGreenRim();
  await saveState({ workflowId: workflow.id, stepIndex: 0 });

  const skipPreflight = isGovernmentVaultHost() && workflow._vaultSource;
  if (!skipPreflight) {
    const intent = workflow.description || workflow.name || 'Privacy Settings';
    const preOk = await fetchPreFlightIntel(intent);
    if (!preOk) return;
  } else {
    stopThinkingAnimation();
    getGlEl('gl-chatbox')?.classList.remove('gl-thinking', 'gl-searching');
    setupUniversalRoadmapFromVaultWorkflow(
      workflow,
      workflow.intent_name || workflow.intentName || workflow.name || '',
      { hideUniversalBar: true }
    );
  }

  glMiracleRunStartedAt = Date.now();
  runStep(0);
}

function runStep(stepIndex) {
  if (!currentWorkflow) return;
  if (isGhostMode()) return; // Scout is paused — Ghost Mode active
  const steps = currentWorkflow.steps;
  const step  = steps[stepIndex];
  if (!step) return;

  expandIndustrialMainUi();
  hideUniversalIntentUi();

  isAdvancing      = false;
  currentStepIndex = stepIndex;

  glLog('map', `Step ${stepIndex + 1}/${steps.length} — "${step.instruction}"`, {
    targetUrlPattern : step.targetUrlPattern  || 'any',
    completionPattern: step.completionUrlPattern || 'none',
    semanticKeywords : step.semanticKeywords  || [],
    currentUrl       : location.pathname,
  });

  clearRecalculating();
  showWarning(false);
  clearActions();
  setHint('');
  renderStepPips(steps.length, stepIndex);

  // ── Final confirmation step ──
  if (step.actionType === 'done') {
    detachClickDetection();
    hideSpotlight();
    detachSpotlightTracking();
    stopJanitor();
    deactivateGreenRim();
    sendVaultVerifiedSuccessForCompletedGuide(currentWorkflow);
    renderDoneState(step.instruction);
    clearState();
    return;
  }

  setInstruction(step.instruction);

  // ── Outcome-First Hijack: check if the final goal is already visible ──
  if (checkOutcomeFirst()) return;

  // ── STATUS SYNC: If off the target page, apply 3-second patience before
  //    declaring off-track. Show a scanning pulse while we read the DOM. ──
  if (step.targetUrlPattern && !location.href.includes(step.targetUrlPattern)) {
    startThinkingAnimation();
    setInstruction('Scanning new page…');
    setHint('Reading the DOM for known landmarks…');

    pageScanTimer = setTimeout(async () => {
      pageScanTimer = null;
      if (isGhostMode()) return;
      if (!currentWorkflow) return;

      // Last-chance outcome-first check after the DOM has settled
      if (checkOutcomeFirst()) return;

      // Scan all steps for any visible element on this page
      const match = scanAllSteps();
      if (match) {
        stopThinkingAnimation();
        await saveState({ workflowId: currentWorkflow.id, stepIndex: match.stepIndex });
        runStep(match.stepIndex);
        return;
      }

      const pivoted = await analyzeContextualPivot(step, 'url_mismatch');
      if (pivoted) {
        stopThinkingAnimation();
        return;
      }

      stopThinkingAnimation();
      // Intent over Path: early steps → Brain snapshot; later → silent re-center
      if (stepIndex <= 1) {
        glLog('warn', `Intent over Path: hard-coded Step ${stepIndex + 1} path failed — discarding map, entering Brain Discovery`);
        logTelemetry('intent_over_path_triggered', { stepIndex, url: location.href, selector: step.selector });
        triggerBrainDiscovery(step);
      } else {
        silentRecalculate();
      }
    }, 3000);
    return;
  }

  // ── Watch for the element (handles late-rendered content) ──
  watchForElement(step, (el) => {
    if (!el) return;

    // Lock in the last-known good position on the rail
    lastKnownRailUrl = location.href;

    // Humble mode — activate whenever any non-CSS cascade level wins
    if (_lastFindLevel >= 2) {
      const methods = { 2: 'semanticHint', 3: 'textIntent', 4: 'aria-label', 5: 'textSearch', 6: 'semantic keywords', 7: 'spatial proximity' };
      const method  = methods[_lastFindLevel] || 'semantic search';
      const label   = (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 50);
      glLog('fuzzy', `Humble mode: Level ${_lastFindLevel} (${method}) recovered "${label}"`);
      enterHumbleMode(label);
    }

    showWarning(false);
    positionSpotlight(el, { bounce: true, education: isEducationReadStep(step), notifyTakeMe: true });
    attachSpotlightTracking(el);
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });

    attachClickDetection(el, step);

    clearActions();
    if (stepIndex > 0) addButton('← Back', 'gl-btn-back', goBackStep);
    setHint(
      isEducationReadStep(step)
        ? 'Read the highlighted section — click the ring when you are done.'
        : 'Click the highlighted element to continue automatically.'
    );

    // Start the Janitor to watch for the final step in parallel
    startJanitor();

    // Contextual Clipboard: humbly prompt if a high-value field is nearby
    checkForHighValueFields(el);

    // Pre-fetch next step's page now, while the user reads the instruction
    scoutNextStep(currentWorkflow, stepIndex);
  });
}

async function advanceStep() {
  if (!currentWorkflow || isAdvancing) return;
  isAdvancing = true;
  cancelJanitorSnapTimer(); // user confirmed — no need to blacklist

  if (humbleMode) {
    // Best guess was confirmed by the user's click — snap back to confident state
    exitHumbleMode();
    setInstruction('Back on track. Moving to the next step…');
    glLog('found', `Humble mode resolved — user confirmed best-guess element`);
  }

  detachClickDetection();
  const next = currentStepIndex + 1;
  await saveState({ workflowId: currentWorkflow.id, stepIndex: next });
  runStep(next);
}

async function goBackStep() {
  if (!currentWorkflow || currentStepIndex <= 0) return;
  cancelJanitorSnapTimer();
  exitHumbleMode();
  detachClickDetection();
  hideSpotlight();
  detachSpotlightTracking();
  stopWatching();
  const prev = currentStepIndex - 1;
  await saveState({ workflowId: currentWorkflow.id, stepIndex: prev });
  runStep(prev);
}

async function resetWorkflow() {
  await clearState();
  await clearFailedPaths();
  logTelemetry('workflow_reset', { message: 'Failed paths cleared on manual reset' });
  isAdvancing     = false;
  isRecalculating = false;
  ghostPauseUntil = 0;
  void storageLocalSet({ [GL_GHOST_UNTIL_KEY]: 0 });
  exitHumbleMode();
  stopJanitor();
  cancelPageScanTimer();
  cancelJanitorSnapTimer();
  sessionBlacklist.clear();
  deactivateGreenRim();
  detachClickDetection();
  hideSpotlight();
  detachSpotlightTracking();
  stopWatching();
  currentStepIndex = 0;
  syncViewportRimPause();
  rebuildBody();
}

function renderDoneState(message) {
  const body = getGlEl('gl-body');
  if (!body) return;
  body.innerHTML = `
    <div id="gl-done-check">
      <div id="gl-done-icon">✓</div>
      <div id="gl-done-text"></div>
      <div id="gl-done-ticker" class="gl-done-ticker" role="status" aria-live="polite"></div>
    </div>
  `;
  const te = getGlEl('gl-done-text');
  const ti = getGlEl('gl-done-ticker');
  if (te) te.textContent = String(message || '').trim() || 'Path complete.';
  if (ti) ti.textContent = buildMiracleFrictionToastText();
  setTimeout(() => {
    const done = getGlEl('gl-done-check');
    if (!done) return;
    const btn = document.createElement('button');
    btn.className = 'gl-btn-secondary';
    btn.style.marginTop = '16px';
    btn.textContent = 'Run again';
    btn.addEventListener('click', rebuildBody);
    done.appendChild(btn);
  }, 1500);
}

function rebuildBody() {
  isRecalculating = false;
  const body = getGlEl('gl-body');
  if (!body) return;
  body.innerHTML = `
    <div id="gl-main-ui">
      <div id="gl-gated-vision-onboarding" class="gl-gated-vision-onboarding gl-hidden" role="region" aria-label="Glass Layer welcome">
        <p class="gl-gvo-lead">Glass Layer keeps page reading off until you choose.</p>
        <button type="button" id="gl-gvo-reveal" class="gl-btn-primary gl-gvo-reveal">Reveal the Glass Layer</button>
        <p class="gl-gvo-tos-wrap">
          <a id="gl-gvo-tos" class="gl-gvo-tos" href="#" target="_blank" rel="noopener noreferrer">Terms of Service</a>
        </p>
      </div>
      <div id="gl-step-counter"></div>
      <div id="gl-waze-recalc-status" class="gl-waze-recalc-status gl-hidden" role="status" aria-live="polite">Recalculating Path…</div>
      <div id="gl-roadmap-panel" class="gl-roadmap-panel gl-hidden" aria-label="Strategic roadmap"></div>
      <div id="gl-chat-history" class="gl-chat-history" aria-label="Chat history">
        <div id="gl-chat-messages" class="gl-chat-messages"></div>
      </div>
      <div id="gl-instruction"></div>
      <div id="gl-hint"></div>
      <div id="gl-warning">Could not find the target element. Try scrolling or wait a moment.</div>
      <div id="gl-actions"></div>
      <div id="gl-universal-bar" class="gl-hidden" aria-label="Universal intent">
        <label class="gl-uni-label" for="gl-universal-intent-input">Intent</label>
        <span id="gl-sentinel-match-badge" class="gl-sentinel-match-badge gl-hidden" role="status" aria-live="polite">◈ Sentinel Match</span>
        <input type="text" id="gl-universal-intent-input" class="gl-uni-input" placeholder="Ask a question or describe a task…" maxlength="2000" autocomplete="off" />
        <button type="button" id="gl-universal-send" class="gl-btn-primary gl-uni-send gl-solve-pill">${GL_PRIMARY_CTA_LABEL}</button>
        <div id="gl-vault-intent-chips" class="gl-vault-intent-chips gl-hidden" role="group" aria-label="Suggested tasks"></div>
      </div>
    </div>
    <div id="gl-connect-brain" class="gl-hidden" aria-hidden="true">
      <div class="gl-connect-card">
        <div class="gl-connect-glow" aria-hidden="true"></div>
        <div class="gl-connect-icon" aria-hidden="true">🧠</div>
        <h2 class="gl-connect-title">Connect Your Brain</h2>
        <p class="gl-connect-lead">Your Neural Link is not set. Add an OpenRouter API key to unlock Ghost Rail and recovery.</p>
        <p class="gl-connect-steps">Glass Layer toolbar icon → <strong>⚙ Settings</strong> → paste key → Save.</p>
        <button type="button" class="gl-connect-cta" id="gl-connect-dismiss">Continue without Brain</button>
      </div>
    </div>
    <div id="gl-version-pill" class="gl-version-pill" aria-hidden="true"></div>
  `;
  bindUniversalIntentBar();
  bindGatedVisionUi();
  void loadGatedVisionStateFromStorage();
  syncGlassVersionUi();
  refreshVaultIntentSuggestionChips();
  showIdleState(currentWorkflow || idleWorkflow);
  if (glActiveRoadmap?.steps?.length) {
    renderRoadmapChecklistDom();
    updateRoadmapChecklistUi();
  }
}

// ─────────────────────────────────────────────
// 13b. PREDICTIVE SCOUTING
//
//  When an element is found for the current step, immediately fetch the
//  next step's targetUrl in the background (with the user's session cookies)
//  and run the same 3-level selector cascade against the pre-fetched HTML.
//  The result is cached in chrome.storage.local and logged to the console
//  so the scouting activity is visible during a demo.
// ─────────────────────────────────────────────

async function scoutNextStep(workflow, currentIdx) {
  if (isGhostMode()) return;
  const nextIdx  = currentIdx + 1;
  const nextStep = workflow.steps[nextIdx];
  if (!nextStep || nextStep.actionType === 'done' || !nextStep.targetUrl) return;

  glLog('nav', `🔭 Scout — pre-fetching Step ${nextIdx + 1}: ${nextStep.targetUrl}`);

  try {
    const res = await fetch(nextStep.targetUrl, { credentials: 'include' });
    if (!res.ok) { glLog('warn', `Scout: HTTP ${res.status} on ${nextStep.targetUrl}`); return; }

    const html = await res.text();
    const doc  = new DOMParser().parseFromString(html, 'text/html');

    let scouted = { found: false, method: null };

    // Level 1: CSS selectors
    const selectors = [nextStep.selector, ...(nextStep.fallbackSelectors || [])].filter(Boolean);
    for (const sel of selectors) {
      try {
        if (doc.querySelector(sel)) { scouted = { found: true, method: `CSS: "${sel}"` }; break; }
      } catch (_) {}
    }

    // Level 2: aria-label
    if (!scouted.found && nextStep.ariaSearch) {
      const term = nextStep.ariaSearch.toLowerCase();
      const hit  = [...doc.querySelectorAll('[aria-label]')].find(
        el => (el.getAttribute('aria-label') || '').toLowerCase().includes(term)
      );
      if (hit) scouted = { found: true, method: `aria-label: "${nextStep.ariaSearch}"` };
    }

    // Level 3: text content
    if (!scouted.found && nextStep.textSearch) {
      const term = nextStep.textSearch.toLowerCase();
      const hit  = [...doc.querySelectorAll('a, button, label, span, li')].find(
        el => (el.textContent || '').toLowerCase().includes(term)
      );
      if (hit) scouted = { found: true, method: `text: "${nextStep.textSearch}"` };
    }

    await storageLocalSet({
      [`gl_scout_step${nextStep.id}`]: { ...scouted, scoutedAt: Date.now() },
    });

    glLog(
      scouted.found ? 'nav' : 'warn',
      scouted.found
        ? `🔭 Scout ✅ Step ${nextIdx + 1} pre-confirmed via ${scouted.method}`
        : `🔭 Scout ⚠️  Step ${nextIdx + 1} element not pre-found — may be dynamic`,
      { targetUrl: nextStep.targetUrl }
    );
  } catch (e) {
    glLog('warn', `Scout fetch error: ${e.message}`);
  }
}

// ─────────────────────────────────────────────
// 14. IDLE STATE
// ─────────────────────────────────────────────

function showIdleState(workflow) {
  if (!shadowRoot) return;
  hideConnectBrainPanel();
  if (!workflow) {
    if (isGhostMode()) {
      applyPausedChatUi();
      return;
    }
    showUniversalIntentUi();
    return;
  }
  hideUniversalIntentUi();
  if (isGhostMode()) {
    applyPausedChatUi();
    return;
  }
  expandIndustrialMainUi();
  const ctr = getGlEl('gl-step-counter');
  if (ctr) ctr.innerHTML = '';
  setInstruction(`Ready to guide you through: "${workflow.name}"`);
  setHint('');
  clearActions();
  addButton('Start Glass Guide ✦', 'gl-btn-primary', () => startWorkflow(workflow));
}

// ─────────────────────────────────────────────
// 15. BUTTON BINDINGS
// ─────────────────────────────────────────────

function bindChatShellResizePersistence() {
  const panel = getChatIsland();
  if (!panel || panel.dataset.glResizeObsBound === '1') return;
  panel.dataset.glResizeObsBound = '1';

  let debounceT = null;
  let allowPersist = false;
  setTimeout(() => {
    allowPersist = true;
  }, 200);

  const persist = () => {
    if (!allowPersist) return;
    const w = panel.offsetWidth;
    const h = panel.offsetHeight;
    if (w < 350 || h < 450) return;
    const theater = panel.classList.contains('gl-chat-island--theater');
    void storageLocalGet(GL_CHATBOX_LAYOUT_KEY).then((r) => {
      const prev = r[GL_CHATBOX_LAYOUT_KEY];
      const L = typeof prev === 'object' && prev ? { ...prev } : {};
      L.width = Math.round(w);
      L.height = Math.round(h);
      if (theater) L.theater = true;
      else delete L.theater;
      void storageLocalSet({ [GL_CHATBOX_LAYOUT_KEY]: L });
    });
  };

  const ro = new ResizeObserver(() => {
    clearTimeout(debounceT);
    debounceT = setTimeout(persist, 200);
  });
  ro.observe(panel);

  window.addEventListener(
    'pagehide',
    () => {
      persist();
    },
    { capture: true }
  );
}

function syncFontScaleButtons() {
  const large = getGlEl('gl-chatbox')?.classList.contains('gl-fontscale--large');
  getGlEl('gl-font-a')?.classList.toggle('gl-font-scale-btn--active', !large);
  getGlEl('gl-font-a-plus')?.classList.toggle('gl-font-scale-btn--active', !!large);
}

function setFontScale(px) {
  const box = getGlEl('gl-chatbox');
  if (!box) return;
  const large = Number(px) >= 18;
  box.classList.toggle('gl-fontscale--large', large);
  void storageLocalSet({ [GL_FONT_SCALE_KEY]: large ? '18' : '14' });
  syncFontScaleButtons();
}

function applyChatLayoutFromStorage() {
  return storageLocalGet([GL_CHATBOX_LAYOUT_KEY]).then((r) => {
    const L = r[GL_CHATBOX_LAYOUT_KEY];
    const panel = getChatIsland();
    const hist = getGlEl('gl-chat-history');
    if (!panel || !L || typeof L !== 'object') return;
    const theater = !!L.theater;
    panel.classList.toggle('gl-chat-island--theater', theater);
    getGlEl('gl-theater-btn')?.setAttribute('aria-pressed', theater ? 'true' : 'false');
    if (typeof L.width === 'number' && L.width >= 350) {
      panel.style.setProperty('width', `${L.width}px`, 'important');
    } else if (theater) {
      panel.style.setProperty('width', '850px', 'important');
    }
    if (typeof L.height === 'number' && L.height >= 450) {
      panel.style.setProperty('height', `${L.height}px`, 'important');
    }
    if (typeof L.chatMaxHeight === 'number' && typeof L.height !== 'number' && hist) {
      hist.style.maxHeight = `${L.chatMaxHeight}px`;
    }
  });
}

function toggleTheaterMode() {
  const panel = getChatIsland();
  if (!panel) return;
  const on = !panel.classList.contains('gl-chat-island--theater');
  panel.classList.toggle('gl-chat-island--theater', on);
  getGlEl('gl-theater-btn')?.setAttribute('aria-pressed', on ? 'true' : 'false');
  if (on) {
    const w = Math.max(850, panel.offsetWidth);
    panel.style.setProperty('width', `${w}px`, 'important');
  } else {
    panel.style.removeProperty('width');
  }
  void storageLocalGet(GL_CHATBOX_LAYOUT_KEY).then((r) => {
    const prev = r[GL_CHATBOX_LAYOUT_KEY];
    const L = typeof prev === 'object' && prev ? { ...prev } : {};
    L.width = Math.round(panel.offsetWidth);
    L.height = Math.round(panel.offsetHeight);
    if (on) L.theater = true;
    else delete L.theater;
    void storageLocalSet({ [GL_CHATBOX_LAYOUT_KEY]: L });
  });
  void persistGlassShellState();
}

function applyFontScaleFromStorage() {
  void storageLocalGet([GL_FONT_SCALE_KEY]).then((r) => {
    const v = r[GL_FONT_SCALE_KEY];
    const box = getGlEl('gl-chatbox');
    if (!box) return;
    box.classList.toggle('gl-fontscale--large', v === '18' || v === 18);
    syncFontScaleButtons();
  });
}

function bindFontScaleToggle() {
  if (!shadowRoot || shadowRoot._glFontScaleBound) return;
  shadowRoot._glFontScaleBound = true;
  shadowRoot.addEventListener('click', (e) => {
    if (e.target.closest('#gl-font-a')) {
      if (eventTargetIsInsideGlassLayerShadow(e)) e.stopPropagation();
      setFontScale(14);
      return;
    }
    if (e.target.closest('#gl-font-a-plus')) {
      if (eventTargetIsInsideGlassLayerShadow(e)) e.stopPropagation();
      setFontScale(18);
    }
  });
}

function bindButtons() {
  const traceBtn = getGlEl('gl-copy-trace-btn');
  if (traceBtn && traceBtn.dataset.glTraceBound !== '1') {
    traceBtn.dataset.glTraceBound = '1';
    traceBtn.addEventListener(
      'click',
      (e) => {
        if (eventTargetIsInsideGlassLayerShadow(e)) e.stopPropagation();
        e.preventDefault();
        void copyDebugTraceToClipboard();
      },
      true
    );
  }

  shadowRoot.addEventListener('click', (e) => {
    if (e.target.closest('#gl-theater-btn')) {
      if (eventTargetIsInsideGlassLayerShadow(e)) e.stopPropagation();
      toggleTheaterMode();
      return;
    }
    if (e.target.closest('#gl-neural-vision-btn')) {
      if (eventTargetIsInsideGlassLayerShadow(e)) e.stopPropagation();
      const btn = getGlEl('gl-neural-vision-btn');
      if (!btn) return;
      const domOnly = btn.getAttribute('aria-pressed') !== 'true';
      syncDomOnlyBrainSolveUi(domOnly);
      void persistGlassShellState();
      return;
    }
    if (e.target.closest('#gl-connect-dismiss')) {
      hideConnectBrainPanel();
      setHint('Add a key in ⚙ Settings anytime to enable the Neural socket.');
    }
  });

  const neuralEye = getGlEl('gl-neural-debug-toggle');
  if (neuralEye && neuralEye.dataset.glNeuralBound !== '1') {
    neuralEye.dataset.glNeuralBound = '1';
    neuralEye.addEventListener('click', (e) => {
      if (eventTargetIsInsideGlassLayerShadow(e)) e.stopPropagation();
      e.preventDefault();
      const panel = getGlEl('gl-neural-debug-panel');
      if (!panel) return;
      panel.classList.toggle('gl-hidden');
      neuralEye.setAttribute('aria-expanded', String(!panel.classList.contains('gl-hidden')));
    });
  }

  const closeBtn = getGlEl('gl-close-btn');
  if (closeBtn && closeBtn.dataset.glCloseBound !== '1') {
    closeBtn.dataset.glCloseBound = '1';
    closeBtn.addEventListener(
      'click',
      (e) => {
        if (eventTargetIsInsideGlassLayerShadow(e)) e.stopPropagation();
        e.preventDefault();
        enterHumbleMode();
      },
      true
    );
  }

  getGlEl('gl-reset-btn')?.addEventListener('click', () => {
    if (confirm('Reset Glass Layer and start over from Step 1?')) resetWorkflow();
  });

  const pauseBtn = getGlEl('gl-pause-btn');
  const pauseMenu = getGlEl('gl-pause-menu');
  pauseBtn?.addEventListener('click', (e) => {
    if (eventTargetIsInsideGlassLayerShadow(e)) e.stopPropagation();
    if (isGhostMode()) return;
    pauseMenu?.classList.toggle('gl-hidden');
  });
  pauseMenu?.addEventListener('click', (e) => {
    if (eventTargetIsInsideGlassLayerShadow(e)) e.stopPropagation();
    const opt = e.target.closest('[data-pause]');
    if (!opt) return;
    setGlassPause(opt.getAttribute('data-pause'));
  });
  window.addEventListener('click', () => closePauseMenu(), true);

  bindChatShellResizePersistence();
  bindFontScaleToggle();
}

// ─────────────────────────────────────────────
// 16. INIT
//    STATUS SYNC: Loads saved step index and validates against current URL.
//    If on wrong page for saved step, watchdog fires immediately.
// ─────────────────────────────────────────────

async function init() {
  if (!document.body) return;
  if (!isContextValid()) return;
  gl404SelfHealRan = false;
  wazeLandingScanRan = false;

  try {
    const originKey = 'gl_hclaw_origin';
    const origin = location.origin;
    const prev = sessionStorage.getItem(originKey);
    if (prev && prev !== origin) {
      await clearState();
      await clearFailedPaths();
      currentWorkflow = null;
      currentStepIndex = 0;
      idleWorkflow = null;
      logTelemetry('session_flush', { reason: 'origin_change', from: prev, to: origin });
    }
    sessionStorage.setItem(originKey, origin);
  } catch (_) {}

  const pageInjectable = /^https?:/i.test(location.href);

  if (!(await hasNeuralLinkKey())) {
    if (!pageInjectable) return;
    await buildConnectGateShadow();
    const gateStyle = shadowRoot?.querySelector('link[rel="stylesheet"]');
    await new Promise((resolve) => {
      if (!gateStyle) { resolve(); return; }
      if (gateStyle.sheet) { resolve(); return; }
      gateStyle.addEventListener('load', resolve, { once: true });
      gateStyle.addEventListener('error', resolve, { once: true });
    });
    releaseGlassSpaNavGate();
    return;
  }

  const workflows = await loadWorkflows();
  const workflow  = matchWorkflowForCurrentPage(workflows);
  if (!workflow) {
    await mountUniversalGlassLayer();
    return;
  }

  await buildShadowDOM();

  const styleLink = shadowRoot.querySelector('link[rel="stylesheet"]');
  await new Promise(resolve => {
    if (styleLink.sheet) { resolve(); return; }
    styleLink.addEventListener('load',  resolve, { once: true });
    styleLink.addEventListener('error', resolve, { once: true });
  });

  makeDraggable();
  bindGhostAnchorDrag();
  ensureGhostAnchorResizeClamp();
  bindButtons();
  bindUniversalIntentBar();

  activateGreenRim();

  const gx = await storageLocalGet(GL_GHOST_UNTIL_KEY);
  ghostPauseUntil = gx[GL_GHOST_UNTIL_KEY] ?? 0;
  syncViewportRimPause();
  updateGhostAnchorVisibility();
  await applyChatLayoutFromStorage();
  applyFontScaleFromStorage();

  const saved = await loadState();
  const pendingSnap = await storageLocalGet(GL_PENDING_TASK_KEY);
  const hadPendingTask = !!(
    pendingSnap[GL_PENDING_TASK_KEY] &&
    typeof pendingSnap[GL_PENDING_TASK_KEY] === 'object' &&
    String(pendingSnap[GL_PENDING_TASK_KEY].intent || '').trim()
  );

  const healed404 = await handleHttp404SelfHeal(workflow, saved);

  if (hadPendingTask && !isGhostMode() && !healed404) {
    expandIndustrialMainUi();
    setInstruction('Scanning this page to confirm next steps…');
    setHint('Open the ◈ when you want to see progress.');
    const isl = getChatIsland();
    if (isl) setGlassSidebarActive(false);
    updateGhostAnchorVisibility();
    slamGlassLayerHostToFront();
  }

  if (saved.workflowId === workflow.id && typeof saved.stepIndex === 'number') {
    currentWorkflow = workflow;
    idleWorkflow    = null;
    currentStepIndex = saved.stepIndex;
    if (isGhostMode()) applyPausedChatUi();
    else if (!healed404 && !hadPendingTask) runStep(saved.stepIndex);
    else if (healed404) {
      setHint(`When the correct page loads, the guide resumes — or tap ${GL_PRIMARY_CTA_LABEL}.`);
    }
  } else {
    idleWorkflow = workflow;
    if (isGhostMode()) applyPausedChatUi();
    else if (!healed404 && !hadPendingTask) {
      showIdleState(workflow);
    } else if (healed404) {
      clearActions();
      setHint(`When the correct page loads, tap Start Glass Guide or ${GL_PRIMARY_CTA_LABEL}.`);
      addButton('Start Glass Guide ✦', 'gl-btn-primary', () => startWorkflow(workflow));
    }
  }

  if (!healed404 && !hadPendingTask) void glGuard(maybePostNavigateContinuity)();
  else if (!healed404 && hadPendingTask) {
    void glGuard(runWazeLandingScanIfPending)({
      skipBecause404Heal: false,
      onDone: () => {
        if (isGhostMode()) return;
        if (currentWorkflow) runStep(currentStepIndex);
        else if (idleWorkflow) showIdleState(idleWorkflow);
      },
    });
  }

  releaseGlassSpaNavGate();
  pingBackgroundHandshake();
}

const safeInit = glGuard(init);
window.__glassLayerProgrammaticWake = () => {
  if (!document.body) return;
  if (!isContextValid()) return;
  if (hostEl) {
    activateGreenRim();
    syncViewportRimPause();
    updateGhostAnchorVisibility();
    pingBackgroundHandshake();
    return;
  }
  void glGuard(init)();
};

function probePersistedRoadmapTaskOnDomReady() {
  void (async () => {
    try {
      glPersistedRoadmapTaskActiveAtDomReady = await computePersistedUniversalRoadmapActive();
    } catch (_) {
      glPersistedRoadmapTaskActiveAtDomReady = false;
    }
  })();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', probePersistedRoadmapTaskOnDomReady, { once: true });
} else {
  probePersistedRoadmapTaskOnDomReady();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', safeInit);
} else {
  safeInit();
}

// ─────────────────────────────────────────────
// 17. SPA NAVIGATION OBSERVER  (Three-Path Autopilot)
//
//  Path A — completionUrlPattern match
//           → auto-advance, keep Shadow DOM alive
//  Path B — active workflow + off target URL
//           → silentRecalculate() — scan all steps, auto-nav if lost
//  Path C — everything else
//           → full teardown + re-init
//
//  lastUrl / glGlassSpaNavHold / releaseGlassSpaNavGate live near top (before safeInit).
// ─────────────────────────────────────────────

function ensureUniversalRoadmapPageLifecycleHooks() {
  if (glRoadmapPageLifecycleBound) return;
  glRoadmapPageLifecycleBound = true;
  window.addEventListener(
    'pagehide',
    () => {
      try {
        if (glActiveRoadmap?.steps?.length) {
          void persistUniversalRoadmapState();
          void persistGlassShellState();
        }
      } catch (_) {
        /* ignore */
      }
    },
    true
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      try {
        if (document.visibilityState === 'hidden' && glActiveRoadmap?.steps?.length) {
          void persistUniversalRoadmapState();
          void persistGlassShellState();
        }
      } catch (_) {
        /* ignore */
      }
    },
    true
  );
  window.addEventListener('pageshow', (ev) => {
    if (!ev.persisted) return;
    try {
      lastUrl = '';
    } catch (_) {
      /* ignore */
    }
    requestAnimationFrame(() => {
      try {
        processSpaUrlNavigation();
      } catch (_) {
        /* ignore */
      }
    });
  });
}

function processSpaUrlNavigation() {
  if (glNeuralRuntimeLost) return;
  if (glGlassSpaNavHold) return;
  if (location.href === lastUrl) return;
  const prevUrl = lastUrl;
  const newUrl = location.href;
  lastUrl = newUrl;

  // ── Path A: completionUrlPattern → auto-advance ──
  if (currentWorkflow && !isAdvancing) {
    const step = currentWorkflow.steps[currentStepIndex];
    if (step?.completionUrlPattern && newUrl.includes(step.completionUrlPattern)) {
      isAdvancing = true;
      detachClickDetection();
      hideSpotlight();
      detachSpotlightTracking();
      stopWatching();
      const next = currentStepIndex + 1;
      if (humbleMode) {
        exitHumbleMode();
        setInstruction('Back on track. Moving to the next step…');
        glLog('found', `Humble mode resolved via navigation — URL confirmed best-guess element`);
      } else {
        showCalculating();
      }
      glLog('nav', `URL matched completionPattern "${step.completionUrlPattern}" — auto-advancing to Step ${next + 1}`, { newUrl });
      saveState({ workflowId: currentWorkflow.id, stepIndex: next }).then(() => {
        setTimeout(() => runStep(next), 500);
      });
      return;
    }
  }

  // ── Path B: active workflow + URL doesn't match step's targetUrlPattern ──
  // Autopilot: scan all steps for a match, or auto-navigate back to the rail.
  if (currentWorkflow && currentStepIndex < currentWorkflow.steps.length) {
    const step = currentWorkflow.steps[currentStepIndex];
    if (step.targetUrlPattern && !newUrl.includes(step.targetUrlPattern)) {
      silentRecalculate();
      return;
    }
  }

  // ── Path B.5: Universal roadmap — advance only on real path changes; refresh on query-only churn ──
  if (!currentWorkflow && glActiveRoadmap?.active && glActiveRoadmap.steps?.length) {
    const n = glActiveRoadmap.steps.length;
    const i = glActiveRoadmap.currentIndex;
    if (i >= n) {
      glActiveRoadmap.active = false;
      disconnectUniversalRoadmapSpotlightObserver();
      return;
    }
    const pathChanged = glSpaPathKey(prevUrl) !== glSpaPathKey(newUrl);
    if (!pathChanged) {
      ensureUniversalRoadmapSpotlightObserver();
      if (glActiveRoadmap.currentIndex > 0) {
        ensureUniversalSolveIslandInteractive();
      }
      requestAnimationFrame(() => {
        glSafeObserverRun('roadmap same-path spotlight', refreshUniversalRoadmapSpotlightForCurrentStep);
      });
      void persistGlassShellState();
      return;
    }
    if (isLinkedInHostname()) {
      const prevIdx = glActiveRoadmap.currentIndex;
      syncLinkedInUniversalRoadmapIndexToCurrentUrl();
      if (glActiveRoadmap.currentIndex === prevIdx) {
        glActiveRoadmap.currentIndex = i + 1;
      }
    } else {
      glActiveRoadmap.currentIndex = i + 1;
    }
    updateRoadmapChecklistUi();
    clearActiveGlassState({ flushIntentNorm: false });
    if (glActiveRoadmap.currentIndex >= n) {
      const deferMiracle = shouldDeferLinkedInExportMiracleCelebration();
      glActiveRoadmap.active = false;
      disconnectUniversalRoadmapSpotlightObserver();
      const pid = glActiveRoadmap.vaultPathId;
      if (pid && !deferMiracle) {
        submitVaultSuccessSignal(pid, location.href, { source: 'implicit_roadmap_complete' });
      }
      if (!deferMiracle) {
        showSeaGlassMiracleToast(buildMiracleFrictionToastText());
      }
    } else {
      /* Sidebar closed → refreshUniversalRoadmapSpotlightForCurrentStep no-ops; keep guidance on new route. */
      ensureUniversalSolveIslandInteractive();
      requestAnimationFrame(() => {
        glSafeObserverRun('roadmap after path advance', refreshUniversalRoadmapSpotlightForCurrentStep);
      });
    }
    void persistUniversalRoadmapState();
    void persistGlassShellState();
    ensureUniversalRoadmapSpotlightObserver();
    scheduleUniversalRoadmapNavRetries();
    return;
  }

  // ── Path C: Full teardown + re-init (vault workflow and similar) ──
  //
  // Without an active universal roadmap, URL churn (tracking params, pending-task mount, etc.) must NOT
  // run Path C: it called clearUniversalRoadmapState() and wiped tab roadmap storage while memory was empty.
  if (
    !currentWorkflow &&
    (!glActiveRoadmap?.steps?.length || !glActiveRoadmap.active)
  ) {
    void persistGlassShellState();
    return;
  }

  glGlassSpaNavHold = true;
  try {
    clearUniversalRoadmapState();
  } catch (_) {
    /* ignore */
  }
  void clearState();
  void clearFailedPaths();
  detachClickDetection();
  hideSpotlight();
  detachSpotlightTracking();
  stopWatching();
  stopJanitor();
  exitHumbleMode();
  deactivateGreenRim();
  if (hostEl) {
    disconnectGlassHostStackingGuard();
    removeGlSpotlightTopLayerPopover();
    hostEl.remove();
    hostEl = null;
    shadowRoot = null;
  }
  currentWorkflow  = null;
  currentStepIndex = 0;
  isAdvancing      = false;
  isRecalculating  = false;
  idleWorkflow     = null;
  setTimeout(() => { void glGuard(init)(); }, 600);
}

function spaObserverMutationDelivery() {
  if (glNeuralRuntimeLost) return;
  if (spaNavRafId != null) return;
  spaNavRafId = requestAnimationFrame(() => {
    spaNavRafId = null;
    glSafeObserverRun('SPA navigation', processSpaUrlNavigation);
  });
}

function ensureSpaObserverRecreatedAndAttached() {
  try {
    spaObserver?.disconnect();
  } catch (_) {
    /* ignore */
  }
  spaBodyObserverAttached = false;
  if (!spaObserver) {
    spaObserver = new MutationObserver(() => spaObserverMutationDelivery());
  }
  ensureSpaObserverOnBody();
  ensureHistorySpaHook();
  ensureNavigationApiSpaHook();
}

function silentNeuralRelinkRecover() {
  glNeuralRuntimeLost = false;
  glNeuralSeveredMessageShown = false;
  try {
    shadowRoot?.getElementById('gl-chatbox')?.classList.remove('gl-neural-severed');
  } catch (_) {
    /* ignore */
  }
  try {
    const el = shadowRoot?.getElementById('gl-instruction');
    if (el && el.textContent === GL_NEURAL_SEVERED_MSG) el.textContent = '';
  } catch (_) {
    /* ignore */
  }
  try {
    chrome.storage?.onChanged?.removeListener(onGlChromeStorageChanged);
  } catch (_) {
    /* ignore */
  }
  try {
    chrome.storage?.onChanged?.addListener(onGlChromeStorageChanged);
  } catch (_) {
    /* ignore */
  }
  try {
    chrome.runtime.onMessage.removeListener(onGlChromeRuntimeMessage);
  } catch (_) {
    /* ignore */
  }
  try {
    chrome.runtime.onMessage.addListener(onGlChromeRuntimeMessage);
  } catch (_) {
    /* ignore */
  }
  if (ghostPauseTickIntervalId == null) {
    ghostPauseTickIntervalId = setInterval(maybeExpireGhostPauseTick, 3000);
  }
  ensureSpaObserverRecreatedAndAttached();
  glCachedGlassTabId = null;
  pingBackgroundHandshake();
  ingestNeuralReasoning('[Sentinel Heartbeat] Neural link restored silently.');
}

function sentinelHeartbeatTick() {
  if (!document.body) return;
  try {
    if (!chrome.runtime?.id) return;
  } catch (_) {
    return;
  }
  try {
    chrome.runtime.sendMessage({ type: 'GL_TAB_ID' }, (r) => {
      const err = chrome.runtime.lastError;
      if (!err && r != null && r.tabId != null) {
        glCachedGlassTabId = r.tabId;
        if (glNeuralRuntimeLost) silentNeuralRelinkRecover();
        return;
      }
      const m = (err && err.message) || '';
      if (/Extension context invalidated|extension context invalidated/i.test(m)) return;
      if (GL_CHROME_TRANSIENT_LAST_ERROR_RE.test(m)) {
        appendGlDebugTraceRecovery('Sentinel Heartbeat', m);
        pingBackgroundHandshake();
        setTimeout(() => {
          try {
            chrome.runtime.sendMessage({ type: 'GL_TAB_ID' }, (r2) => {
              const err2 = chrome.runtime.lastError;
              if (!err2 && r2 != null && r2.tabId != null) {
                glCachedGlassTabId = r2.tabId;
                if (glNeuralRuntimeLost) silentNeuralRelinkRecover();
              }
            });
          } catch (e2) {
            appendGlDebugTraceRecovery('Sentinel Heartbeat(retry)', e2);
          }
        }, 200);
        return;
      }
      if (m) appendGlDebugTraceRecovery('Sentinel Heartbeat', m);
    });
  } catch (e) {
    const msg = String(e?.message || '');
    if (/context invalidated|Cannot access a chrome/i.test(msg)) return;
    appendGlDebugTraceRecovery('Sentinel Heartbeat', e);
  }
}

function startSentinelHeartbeat() {
  if (glSentinelHeartbeatIntervalId != null) return;
  glSentinelHeartbeatIntervalId = setInterval(sentinelHeartbeatTick, GL_SENTINEL_HEARTBEAT_MS);
}

spaObserver = new MutationObserver(() => spaObserverMutationDelivery());

function tryAttachSpaObserverToBody() {
  if (glNeuralRuntimeLost) {
    if (spaBodyWaitIntervalId != null) {
      try {
        clearInterval(spaBodyWaitIntervalId);
      } catch (_) {
        /* ignore */
      }
      spaBodyWaitIntervalId = null;
    }
    return true;
  }
  if (!spaObserver) {
    if (spaBodyWaitIntervalId != null) {
      try {
        clearInterval(spaBodyWaitIntervalId);
      } catch (_) {
        /* ignore */
      }
      spaBodyWaitIntervalId = null;
    }
    return true;
  }
  if (spaBodyObserverAttached) return true;
  const body = document.body;
  if (!body) return false;
  try {
    spaObserver.observe(body, { childList: true, subtree: true });
    spaBodyObserverAttached = true;
    ensureHistorySpaHook();
  } catch (_) {
    return false;
  }
  if (spaBodyWaitIntervalId != null) {
    try {
      clearInterval(spaBodyWaitIntervalId);
    } catch (_) {
      /* ignore */
    }
    spaBodyWaitIntervalId = null;
  }
  return true;
}

function ensureSpaObserverOnBody() {
  if (tryAttachSpaObserverToBody()) return;

  if (!spaDomContentLoadedHandler && document.readyState === 'loading') {
    spaDomContentLoadedHandler = function onSpaBodyDomReady() {
      document.removeEventListener('DOMContentLoaded', onSpaBodyDomReady);
      spaDomContentLoadedHandler = null;
      void tryAttachSpaObserverToBody();
    };
    document.addEventListener('DOMContentLoaded', spaDomContentLoadedHandler);
  }

  if (spaBodyWaitIntervalId != null) return;
  spaBodyWaitIntervalId = setInterval(() => {
    void tryAttachSpaObserverToBody();
  }, 50);
}

/**
 * Sidebar / page bridge: same-origin postMessage → spotlight on selector.
 * Payload: { type: 'DRAW_SPOTLIGHT', cssSelector: '...' } (alias: command, selector).
 */
function handleDrawSpotlightWindowMessage(event) {
  if (glNeuralRuntimeLost || !isContextValid()) return;
  if (typeof event.origin === 'string' && event.origin !== window.location.origin) return;
  const d = event.data;
  if (!d || typeof d !== 'object') return;
  if (d.type !== 'DRAW_SPOTLIGHT' && d.command !== 'DRAW_SPOTLIGHT') return;
  const raw = d.cssSelector ?? d.selector;
  if (typeof raw !== 'string') return;
  const sel = raw.trim();
  if (!sel) return;
  clearActiveGlassState({ flushIntentNorm: false });
  let el = null;
  try {
    el = document.querySelector(sel);
  } catch (_) {
    el = null;
  }
  if (!el || isInsideGlassHost(el)) {
    try {
      el = deepQuerySelector(sel);
    } catch (_) {
      el = null;
    }
  }
  if (!el || !(el instanceof Element) || isInsideGlassHost(el)) return;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return;
  positionSpotlight(el, {
    bounce: true,
    education: !!d.education,
    notifyTakeMe: d.notifyTakeMe !== false,
  });
  attachSpotlightTracking(el);
}

window.addEventListener('message', handleDrawSpotlightWindowMessage, false);

armStudentAidOffsiteHeroHandshakeIfNeeded();

ensureSpaObserverOnBody();
ensureHistorySpaHook();
startSentinelHeartbeat();

})();

