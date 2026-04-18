/**
 * Glass Layer — Service worker v3.0.4 "Hero Path"
 * Ghost pause + Neural socket + wake inject + context menu + domain atlas pre-load.
 */

'use strict';

/* Load in order so a missing config.js does not block ghost-paths / brain-handlers. */
try {
  importScripts('config.js');
} catch (e) {
  console.warn('[Glass Layer] config.js importScripts failed — embedded Handshake REST base', e);
  globalThis.GL_VTB_SUPABASE_REST_BASE = 'https://ymfmhegglhbibszrnhug.supabase.co/rest/v1';
  globalThis.GL_VTB_GLASS_PATHS_TABLE = 'glass_paths';
  globalThis.GL_VTB_GHOST_PATH_URL =
    'https://ymfmhegglhbibszrnhug.supabase.co/functions/v1/get-ghost-path';
  globalThis.GL_VTB_SUPABASE_ANON_KEY = '';
}
try {
  importScripts('ghost-paths.js');
} catch (e) {
  console.warn('[Glass Layer] ghost-paths.js importScripts failed', e);
}
try {
  importScripts('brain-handlers.js');
} catch (e) {
  console.error('[Glass Layer] brain-handlers.js importScripts failed — using safe stubs', e);
  const glStubBrain = async () => ({ noApiKey: true });
  globalThis.fetchPreFlightIntel = glStubBrain;
  globalThis.fetchRecoverySelector = glStubBrain;
  globalThis.fetchContextualPivot = glStubBrain;
  globalThis.fetchUniversalNeuralConsult = glStubBrain;
  globalThis.fetchLandingScan = glStubBrain;
}

const GL_BUILD_VERSION = '3.0.6';
const GL_BUILD_CODENAME = 'Hero Path';

const GL_GHOST_UNTIL_KEY = 'glGhostPauseUntil';
const GL_GHOST_FOREVER = -1;
const CONTEXT_MENU_ID = 'gl-ask-glass-layer';
const GLASS_MIND_MENU_ID = 'gl-save-glass-mind';
const GL_VAULT_VERIFIED_KEY = 'gl_vault_verified_paths';

/** chrome.storage.session — off-site hero: popup → blank tab → StudentAid deferment handshake. */
const GL_SESSION_PENDING_HERO_DEFER = 'gl_pending_hero_deferment';
/** FSA hub — deferment / forbearance entry (Apply CTAs; works with SAVE / litigation alert layouts). */
const GL_STUDENTAID_DEFERMENT_LANDING_URL =
  'https://studentaid.gov/manage-loans/repayment/deferment-forbearance';

/** tabId → last atlas push signature (avoid duplicate Vault hits per navigation). */
const glAtlasPrefetchByTab = new Map();

function tabUrlVaultTargetKey(url) {
  try {
    const h = new URL(String(url || '')).hostname.toLowerCase();
    if (h === 'linkedin.com' || h.endsWith('.linkedin.com')) return 'linkedin';
    if (h === 'irs.gov' || h.endsWith('.irs.gov')) return 'irs.gov';
    if (h === 'uspto.gov' || h.endsWith('.uspto.gov')) return 'uspto.gov';
    if (h === 'studentaid.gov' || h.endsWith('.studentaid.gov')) return 'studentaid.gov';
    if (h === 'healthcare.gov' || h.endsWith('.healthcare.gov')) return 'healthcare.gov';
    if (h === 'healthsherpa.com' || h.endsWith('.healthsherpa.com')) return 'healthsherpa.com';
  } catch (_) {
    /* ignore */
  }
  return null;
}

/**
 * Pre-load Vault demo_ready paths for LinkedIn / IRS / USPTO (domain atlas) or StudentAid.gov (Hero Paths → glHeroAtlas).
 */
async function pushDomainAtlasToTab(tabId, url) {
  const vk = tabUrlVaultTargetKey(url);
  if (vk == null || !urlIsInjectable(url)) return;
  const baseUrl = String(url).split('#')[0];
  const sig = `${vk}:${baseUrl}`;
  if (glAtlasPrefetchByTab.get(tabId) === sig) return;
  glAtlasPrefetchByTab.set(tabId, sig);

  const out =
    vk === 'linkedin'
      ? await fetchGlassPathsLinkedInDemoSlice()
      : await fetchGlassPathsByDomainDemoReady(vk);
  if (!out.ok || !Array.isArray(out.rows) || !out.rows.length) return;
  try {
    if (vk === 'studentaid.gov') {
      await chrome.tabs.sendMessage(tabId, {
        type: 'GL_HERO_ATLAS_PUSH',
        vaultKey: vk,
        rows: out.rows,
      });
    } else {
      await chrome.tabs.sendMessage(tabId, {
        type: 'GL_DOMAIN_ATLAS_PUSH',
        vaultKey: vk,
        rows: out.rows,
      });
    }
  } catch (_) {
    /* Content script may not be ready yet — user flow still has loadWorkflows fallback. */
  }
}

chrome.tabs.onRemoved.addListener((tabId) => {
  glAtlasPrefetchByTab.delete(tabId);
});

function normalizeVaultGhostPayload(data) {
  if (!data || typeof data !== 'object') return null;
  if (data.matched === false) return null;
  const raw = data.result && typeof data.result === 'object' ? data.result : data;
  if (!raw || typeof raw !== 'object') return null;
  const hasPlan = typeof raw.planText === 'string' && raw.planText.trim();
  const hasSel = typeof raw.cssSelector === 'string' && raw.cssSelector.trim();
  if (!hasPlan && !hasSel) return null;
  return {
    matched: true,
    result: {
      planText: String(raw.planText || ''),
      intentKind: raw.intentKind === 'general' ? 'general' : 'page',
      cssSelector: raw.cssSelector != null ? String(raw.cssSelector) : '',
      educationHighlightSelector:
        raw.educationHighlightSelector != null ? String(raw.educationHighlightSelector) : '',
      action_link: raw.action_link || raw.actionLink || '',
      action_url: raw.action_url || raw.action_link || raw.actionLink || '',
      roadmapSteps: Array.isArray(raw.roadmapSteps) ? raw.roadmapSteps : [],
      reasoning: String(raw.reasoning || '[VTB] Ghost path'),
    },
    pathId: data.pathId || 'vtb',
  };
}

/**
 * VTB Supabase Edge — get-ghost-path handshake (currentUrl + intent).
 * @param {string} url
 * @param {string} intent
 * @returns {Promise<{ matched: boolean, result?: object, pathId?: string } | null>}
 */
/**
 * Vault-Sync: LinkedIn domain slice — glass_paths WHERE target_app = 'LinkedIn'
 * AND verified_status = 'demo_ready' (PostgREST, up to ~129 rows).
 */
async function fetchGlassPathsLinkedInDemoSlice() {
  const baseRaw =
    typeof GL_VTB_SUPABASE_REST_BASE === 'string' ? GL_VTB_SUPABASE_REST_BASE.trim() : '';
  const base = baseRaw.replace(/\/$/, '');
  const table =
    typeof GL_VTB_GLASS_PATHS_TABLE === 'string'
      ? GL_VTB_GLASS_PATHS_TABLE.trim()
      : 'glass_paths';
  if (!base) return { ok: false, rows: [] };

  const key =
    typeof GL_VTB_SUPABASE_ANON_KEY === 'string' ? GL_VTB_SUPABASE_ANON_KEY.trim() : '';
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  };
  if (key) {
    headers.apikey = key;
    headers.Authorization = `Bearer ${key}`;
  }

  const q =
    `${base}/${table}` +
    '?target_app=eq.LinkedIn' +
    '&verified_status=eq.demo_ready' +
    '&select=*' +
    '&limit=150';
  try {
    const res = await fetch(q, { method: 'GET', headers });
    if (!res.ok) return { ok: false, rows: [], status: res.status };
    const rows = await res.json().catch(() => null);
    if (!Array.isArray(rows)) return { ok: false, rows: [] };
    return { ok: true, rows };
  } catch (_) {
    return { ok: false, rows: [] };
  }
}

/**
 * glass_paths slice: domain + verified_status=demo_ready (IRS / USPTO Handshake pre-wire).
 */
async function fetchGlassPathsByDomainDemoReady(domainKey) {
  const dk = String(domainKey || '')
    .replace(/^www\./i, '')
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, '');
  if (!dk) return { ok: false, rows: [] };

  const baseRaw =
    typeof GL_VTB_SUPABASE_REST_BASE === 'string' ? GL_VTB_SUPABASE_REST_BASE.trim() : '';
  const base = baseRaw.replace(/\/$/, '');
  const table =
    typeof GL_VTB_GLASS_PATHS_TABLE === 'string'
      ? GL_VTB_GLASS_PATHS_TABLE.trim()
      : 'glass_paths';
  if (!base) return { ok: false, rows: [] };

  const key =
    typeof GL_VTB_SUPABASE_ANON_KEY === 'string' ? GL_VTB_SUPABASE_ANON_KEY.trim() : '';
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  };
  if (key) {
    headers.apikey = key;
    headers.Authorization = `Bearer ${key}`;
  }

  const q =
    `${base}/${table}` +
    `?domain=eq.${encodeURIComponent(dk)}` +
    '&verified_status=eq.demo_ready' +
    '&select=*' +
    '&limit=120';
  try {
    const res = await fetch(q, { method: 'GET', headers });
    if (!res.ok) return { ok: false, rows: [], status: res.status };
    const rows = await res.json().catch(() => null);
    if (!Array.isArray(rows)) return { ok: false, rows: [] };
    return { ok: true, rows };
  } catch (_) {
    return { ok: false, rows: [] };
  }
}

async function fetchGhostPathFromVault(url, intent) {
  const endpoint =
    typeof GL_VTB_GHOST_PATH_URL === 'string' ? GL_VTB_GHOST_PATH_URL.trim() : '';
  if (!endpoint) return null;
  const headers = { 'Content-Type': 'application/json' };
  const key =
    typeof GL_VTB_SUPABASE_ANON_KEY === 'string' ? GL_VTB_SUPABASE_ANON_KEY.trim() : '';
  if (key) {
    headers.apikey = key;
    headers.Authorization = `Bearer ${key}`;
  }
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        currentUrl: String(url || ''),
        intent: String(intent || '').slice(0, 500),
      }),
    });
    if (!res.ok) return null;
    let data = await res.json().catch(() => null);
    if (data && data.data && typeof data.data === 'object') data = data.data;
    return normalizeVaultGhostPayload(data);
  } catch (_) {
    return null;
  }
}

/**
 * Sentinel Ghost Path — VTB Vault first; local atlas empty (Vault-Sync data-driven).
 * @param {string} url
 * @param {string} [intent]
 * @returns {Promise<{ matched: boolean, result?: object, pathId?: string }>}
 */
async function fetchGhostPath(url, intent) {
  const remote = await fetchGhostPathFromVault(url, intent);
  if (remote && remote.matched && remote.result) return remote;

  const hit = typeof matchHardcodedGhostPath === 'function' ? matchHardcodedGhostPath(url || '') : null;
  if (!hit) return { matched: false };
  const { _ghostPathId, ...rest } = hit;
  return { matched: true, result: rest, pathId: _ghostPathId };
}

function isGhostPausedFromStorage(cb) {
  chrome.storage.local.get(GL_GHOST_UNTIL_KEY, (r) => {
    if (chrome.runtime.lastError) {
      cb(false);
      return;
    }
    const u = r[GL_GHOST_UNTIL_KEY] ?? 0;
    if (u === GL_GHOST_FOREVER) {
      cb(true);
      return;
    }
    cb(typeof u === 'number' && u > 0 && Date.now() < u);
  });
}

function urlIsInjectable(url) {
  return typeof url === 'string' && /^https?:/i.test(url);
}

function glassMindSanitizeSubpath(raw) {
  const s = String(raw || 'glass-mind/raw')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\/+$/, '');
  if (!s || s.includes('..')) return 'glass-mind/raw';
  return s;
}

function glassMindSlugify(title) {
  const base = String(title || 'page')
    .toLowerCase()
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);
  return base || 'page';
}

function glassMindFileStamp(d) {
  const dt = d || new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}-${p(dt.getHours())}${p(dt.getMinutes())}`;
}

function glassMindYamlEscape(s) {
  return String(s ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, ' ')
    .trim();
}

function glassMindBuildMarkdown(payload) {
  const savedIso = payload.savedIso || new Date().toISOString();
  const title = glassMindYamlEscape(payload.title);
  const url = glassMindYamlEscape(payload.url);
  let md = '---\n';
  md += `title: "${title}"\n`;
  md += `url: "${url}"\n`;
  md += `saved: "${savedIso}"\n`;
  md += 'tags: []\n';
  md += '---\n\n';
  md += '[Intent Summary]: Web save — topic to come back to\n\n';
  if (payload.selectionText) {
    md += '## Selected text\n\n';
    md += String(payload.selectionText).trim();
    md += '\n\n';
  }
  if (payload.linkUrl) {
    md += '## Context link\n\n';
    md += String(payload.linkUrl).trim();
    md += '\n\n';
  }
  md += '## Page content\n\n';
  md += (payload.mainMarkdown || '_No extractable content._').trim();
  md += '\n';
  return md;
}

function glassMindNotifySaved(ok, detail) {
  const manifest = chrome.runtime.getManifest();
  const icon48 =
    manifest.icons && manifest.icons['48'] ? chrome.runtime.getURL(manifest.icons['48']) : undefined;
  const note = {
    type: 'basic',
    title: 'Glass Mind',
    message: ok
      ? 'Saved to Glass Mind raw/ — processed automatically by dashboard'
      : `Save failed: ${detail || 'unknown error'}`,
  };
  if (icon48) note.iconUrl = icon48;
  try {
    chrome.notifications.create(`glass-mind-${Date.now()}`, note, () => {
      if (chrome.runtime.lastError) {
        /* ignore */
      }
    });
  } catch (_) {
    /* ignore */
  }
}

async function glassMindCaptureFromTab(tabId, info, tabHint) {
  const msg = {
    type: 'GL_GLASS_MIND_CAPTURE',
    selectionText: String(info.selectionText || '').trim(),
    linkUrl: String(info.linkUrl || '').trim(),
  };
  try {
    const res = await chrome.tabs.sendMessage(tabId, msg);
    if (res && res.ok) return res;
  } catch (_) {
    /* fall through inject */
  }
  const tabMeta =
    tabHint && tabHint.url
      ? tabHint
      : await new Promise((resolve) => {
          chrome.tabs.get(tabId, (t) => resolve(t || null));
        });
  if (!tabMeta || !urlIsInjectable(tabMeta.url)) {
    return { ok: false, error: 'Page cannot be scripted (restricted URL).' };
  }
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['glass-mind-capture.js'],
    });
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
  try {
    const res = await chrome.tabs.sendMessage(tabId, msg);
    if (res && res.ok) return res;
    return { ok: false, error: (res && res.error) || 'No capture response.' };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}

async function glassMindPingDashboard(dashboardUrl, meta) {
  const u = String(dashboardUrl || '').trim();
  if (!u) return;
  try {
    await fetch(u, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'glass_mind_raw_saved',
        source: 'glass-layer-extension',
        ...meta,
      }),
      mode: 'cors',
    });
  } catch (_) {
    /* optional — watcher may still see the file */
  }
}

async function handleGlassMindSave(info, tab) {
  const tabId = tab.id;
  if (tabId == null || tabId < 0) return;

  const settings = await new Promise((resolve) => {
    chrome.storage.sync.get(
      { glassMindRawSubpath: 'glass-mind/raw', glassMindDashboardUrl: '' },
      resolve
    );
  });
  const sub = glassMindSanitizeSubpath(settings.glassMindRawSubpath);
  const dashboardUrl = settings.glassMindDashboardUrl;

  const cap = await glassMindCaptureFromTab(tabId, info, tab);
  if (!cap.ok) {
    glassMindNotifySaved(false, cap.error);
    return;
  }

  const pageTitle = cap.title || tab.title || 'Untitled';
  const pageUrl = cap.url || tab.url || '';
  const savedIso = new Date().toISOString();
  const fname = `${glassMindFileStamp()}-${glassMindSlugify(pageTitle)}.md`;
  const relPath = `${sub}/${fname}`.replace(/\/+/g, '/');

  const md = glassMindBuildMarkdown({
    title: pageTitle,
    url: pageUrl,
    savedIso,
    selectionText: cap.selectionText,
    linkUrl: cap.linkUrl,
    mainMarkdown: cap.mainMarkdown,
  });

  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);

  chrome.downloads.download(
    {
      url: blobUrl,
      filename: relPath,
      saveAs: false,
    },
    () => {
      URL.revokeObjectURL(blobUrl);
      if (chrome.runtime.lastError) {
        glassMindNotifySaved(false, chrome.runtime.lastError.message);
        return;
      }
      glassMindNotifySaved(true);
      void glassMindPingDashboard(dashboardUrl, {
        filename: fname,
        relativePath: relPath,
        title: pageTitle,
        url: pageUrl,
        saved: savedIso,
      });
    }
  );
}

/** PNG data URL of the tab's window visible area (Brain multimodal — default on unless DOM-only). */
function captureVisibleTabAsDataUrl(tabId) {
  return new Promise((resolve) => {
    if (tabId == null || tabId < 0) {
      resolve(null);
      return;
    }
    chrome.tabs.get(tabId, (tab) => {
      if (chrome.runtime.lastError || tab?.windowId == null) {
        resolve(null);
        return;
      }
      chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' }, (dataUrl) => {
        if (chrome.runtime.lastError || !dataUrl) {
          resolve(null);
          return;
        }
        resolve(dataUrl);
      });
    });
  });
}

function ensureContextMenus() {
  chrome.contextMenus.removeAll(() => {
    if (chrome.runtime.lastError) {
      /* ignore */
    }
    chrome.contextMenus.create(
      {
        id: CONTEXT_MENU_ID,
        title: 'Ask the Glass Layer',
        contexts: ['page', 'frame', 'selection', 'link', 'editable'],
      },
      () => {
        if (chrome.runtime.lastError) {
          console.warn('[Glass Layer] contextMenus.create:', chrome.runtime.lastError.message);
        }
      }
    );
    chrome.contextMenus.create(
      {
        id: GLASS_MIND_MENU_ID,
        title: 'Save to Glass Mind (raw/)',
        contexts: ['page', 'selection', 'link'],
      },
      () => {
        if (chrome.runtime.lastError) {
          console.warn('[Glass Layer] glass mind contextMenus.create:', chrome.runtime.lastError.message);
        }
      }
    );
  });
}

chrome.runtime.onInstalled.addListener(() => {
  ensureContextMenus();
});

chrome.runtime.onStartup.addListener(() => {
  ensureContextMenus();
});

ensureContextMenus();

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (tab?.id == null) return;
  if (info.menuItemId === GLASS_MIND_MENU_ID) {
    void handleGlassMindSave(info, tab);
    return;
  }
  if (info.menuItemId !== CONTEXT_MENU_ID) return;
  const tabId = tab.id;
  chrome.tabs.sendMessage(tabId, { type: 'GL_SHOW_UI' }, () => {
    if (!chrome.runtime.lastError) return;
    if (!urlIsInjectable(tab.url)) return;
    chrome.scripting
      .executeScript({ target: { tabId }, files: ['content.js'] })
      .then(() => {
        chrome.tabs.sendMessage(tabId, { type: 'GL_SHOW_UI' }).catch(() => {});
      })
      .catch(() => {});
  });
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  const url = String(changeInfo.url || tab?.url || '').trim();
  if (url && urlIsInjectable(url)) {
    const vk = tabUrlVaultTargetKey(url);
    if (vk != null && (changeInfo.url != null || changeInfo.status === 'complete')) {
      void pushDomainAtlasToTab(tabId, url);
    }
  }

  if (changeInfo.status !== 'complete' || !tab?.url || !urlIsInjectable(tab.url)) return;
  chrome.scripting
    .executeScript({
      target: { tabId },
      files: ['pruneDOM.js', 'content.js'],
    })
    .catch(() => {});
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'GL_TAB_ID') {
    sendResponse({ tabId: sender.tab?.id ?? null });
    return true;
  }

  if (message?.type === 'GL_HERO_OFFSITE_DEFERMENT') {
    const tabId = message.tabId;
    const intent = String(message.intent || '').slice(0, 2000);
    if (tabId == null || tabId < 0) {
      sendResponse({ ok: false, error: 'No target tab.' });
      return true;
    }
    (async () => {
      try {
        await chrome.storage.session.set({
          [GL_SESSION_PENDING_HERO_DEFER]: {
            intent,
            launchedAt: Date.now(),
            v: 1,
          },
        });
        await chrome.tabs.update(tabId, { url: GL_STUDENTAID_DEFERMENT_LANDING_URL });
        sendResponse({ ok: true });
      } catch (e) {
        sendResponse({ ok: false, error: String(e?.message || e) });
      }
    })();
    return true;
  }

  if (message?.type === 'GL_GHOST_PATH') {
    fetchGhostPath(message.url || '', message.intent || '')
      .then((out) => sendResponse(out))
      .catch(() => sendResponse({ matched: false }));
    return true;
  }

  if (message?.type === 'GL_VAULT_GLASS_PATHS') {
    const raw = String(message.domain || '').trim().toLowerCase().replace(/^www\./, '');
    let p;
    if (raw === 'irs.gov' || raw.endsWith('.irs.gov')) {
      p = fetchGlassPathsByDomainDemoReady('irs.gov');
    } else if (raw === 'uspto.gov' || raw.endsWith('.uspto.gov')) {
      p = fetchGlassPathsByDomainDemoReady('uspto.gov');
    } else if (raw === 'studentaid.gov' || raw.endsWith('.studentaid.gov')) {
      p = fetchGlassPathsByDomainDemoReady('studentaid.gov');
    } else if (raw === 'healthcare.gov' || raw.endsWith('.healthcare.gov')) {
      p = fetchGlassPathsByDomainDemoReady('healthcare.gov');
    } else if (raw === 'healthsherpa.com' || raw.endsWith('.healthsherpa.com')) {
      p = fetchGlassPathsByDomainDemoReady('healthsherpa.com');
    } else {
      p = fetchGlassPathsLinkedInDemoSlice();
    }
    p.then((out) => sendResponse(out)).catch(() => sendResponse({ ok: false, rows: [] }));
    return true;
  }

  if (message?.type === 'GL_VAULT_VERIFY') {
    const payload = message.payload && typeof message.payload === 'object' ? message.payload : {};
    chrome.storage.local.get(GL_VAULT_VERIFIED_KEY, (r) => {
      if (chrome.runtime.lastError) {
        sendResponse({ ok: false });
        return;
      }
      const prev = Array.isArray(r[GL_VAULT_VERIFIED_KEY]) ? r[GL_VAULT_VERIFIED_KEY] : [];
      const src =
        typeof payload.source === 'string' && payload.source.trim()
          ? payload.source.trim()
          : 'vault_verify';
      const entry = {
        ...payload,
        v: 1,
        receivedAt: Date.now(),
        source: src,
      };
      prev.unshift(entry);
      chrome.storage.local.set({ [GL_VAULT_VERIFIED_KEY]: prev.slice(0, 500) }, () => {
        if (chrome.runtime.lastError) sendResponse({ ok: false });
        else sendResponse({ ok: true });
      });
    });
    return true;
  }

  if (message?.type === 'GL_PREFLIGHT') {
    isGhostPausedFromStorage((paused) => {
      if (paused) {
        sendResponse({ ok: false, error: 'ghost_mode', ghostBlocked: true });
        return;
      }
      fetchPreFlightIntel(message.intent, message.url || '')
        .then((result) => {
          if (result?.noApiKey) {
            sendResponse({ ok: false, error: 'no_api_key' });
            return;
          }
          sendResponse({ ok: true, result });
        })
        .catch(() =>
          sendResponse({
            ok: false,
            error: 'Neural consultation did not complete. Please try again.',
          })
        );
    });
    return true;
  }

  if (message?.type === 'GL_RECOVERY') {
    isGhostPausedFromStorage((paused) => {
      if (paused) {
        sendResponse({ ok: false, error: 'ghost_mode', ghostBlocked: true });
        return;
      }
      fetchRecoverySelector(message.payload)
        .then((result) => {
          if (result?.noApiKey) {
            sendResponse({ ok: false, error: 'no_api_key' });
            return;
          }
          sendResponse({ ok: true, result });
        })
        .catch(() =>
          sendResponse({ ok: false, error: 'Recovery lookup did not complete. Please try again.' })
        );
    });
    return true;
  }

  if (message?.type === 'GL_CONTEXTUAL_PIVOT') {
    isGhostPausedFromStorage((paused) => {
      if (paused) {
        sendResponse({ ok: false, error: 'ghost_mode', ghostBlocked: true });
        return;
      }
      fetchContextualPivot(message.payload)
        .then((result) => {
          if (result?.noApiKey) {
            sendResponse({ ok: false, error: 'no_api_key' });
            return;
          }
          sendResponse({ ok: true, result });
        })
        .catch(() =>
          sendResponse({
            ok: false,
            error: 'Contextual pivot did not complete. Please try again.',
          })
        );
    });
    return true;
  }

  if (message?.type === 'GL_GLOBAL_BRAIN') {
    const tabId = sender.tab?.id;
    let brainResponded = false;
    const safeBrainResponse = (payload) => {
      if (brainResponded) return;
      brainResponded = true;
      try {
        sendResponse(payload);
      } catch (_) {
        /* MV3: port may already be closed (Solve timeout on tab, or worker slept). */
      }
    };
    isGhostPausedFromStorage((paused) => {
      if (paused) {
        safeBrainResponse({ ok: false, ghostBlocked: true });
        return;
      }
      void (async () => {
        try {
          let screenshotDataUrl = null;
          const attachShot =
            message.neuralVision !== false && message.skipPageScreenshot !== true;
          if (attachShot && tabId != null) {
            screenshotDataUrl = await captureVisibleTabAsDataUrl(tabId);
          }
          const result = await fetchUniversalNeuralConsult(
            message.intent,
            message.url || '',
            message.bodyText || '',
            { screenshotDataUrl }
          );
          if (result?.noApiKey) {
            safeBrainResponse({ ok: false, error: 'no_api_key' });
            return;
          }
          safeBrainResponse({ ok: true, result });
        } catch {
          safeBrainResponse({
            ok: true,
            result: {
              planText:
                'Something interrupted the Brain. Please try again in a moment.',
              ghostRail: [],
              intentKind: 'general',
              action_link: '',
              action_url: '',
              cssSelector: '',
              educationHighlightSelector: '',
            },
          });
        }
      })();
    });
    return true;
  }

  if (message?.type === 'GL_LANDING_SCAN') {
    isGhostPausedFromStorage((paused) => {
      if (paused) {
        sendResponse({ ok: false, ghostBlocked: true });
        return;
      }
      fetchLandingScan(
        message.intent,
        message.url || '',
        message.bodyText || '',
        !!message.rough404
      )
        .then((result) => {
          if (result?.noApiKey) {
            sendResponse({ ok: false, error: 'no_api_key' });
            return;
          }
          sendResponse({ ok: true, result });
        })
        .catch(() => {
          sendResponse({
            ok: true,
            result: {
              planText: 'Landing scan failed. Tap Ask Glass when you are ready.',
              ghostRail: [],
              intentKind: 'general',
              cssSelector: null,
              educationHighlightSelector: null,
              action_link: '',
              action_url: '',
            },
          });
        });
    });
    return true;
  }

  return false;
});
