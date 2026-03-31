/**
 * Glass Layer — Semantic Sniper (V3.0.0 Sentinel Foundation)
 *
 * Builds a compact interactive-only text snapshot for the AI socket (cuts DOM noise / latency).
 * Exposes: window.__glassLayerPruneDOMToSniperText(maxLen)
 */
(function initGlassPruneDOM(global) {
  'use strict';

  const SNIPER_SELECTOR =
    'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="link"], [role="tab"], [role="menuitem"], [role="searchbox"], summary';

  function inGlassHost(el) {
    try {
      return !!(el && el.closest && el.closest('#glass-layer-host'));
    } catch (_) {
      return false;
    }
  }

  function compactLine(el) {
    if (!(el instanceof Element)) return '';
    const tag = el.tagName.toLowerCase();
    const parts = [tag];
    if (tag === 'a') {
      const h = el.getAttribute('href');
      if (h) parts.push(`href=${h.slice(0, 160)}`);
    }
    const al = el.getAttribute('aria-label');
    if (al) parts.push(`aria="${al.slice(0, 120)}"`);
    const ph = el.getAttribute('placeholder');
    if (ph) parts.push(`ph="${ph.slice(0, 80)}"`);
    const nm = el.getAttribute('name');
    if (nm) parts.push(`name=${nm}`);
    const id = el.getAttribute('id');
    if (id) parts.push(`#${id.slice(0, 64)}`);
    const clsRaw =
      typeof el.className === 'string' ? el.className : el.getAttribute?.('class') || '';
    const cls = clsRaw && String(clsRaw).trim();
    if (cls) parts.push(`.${cls.split(/\s+/).slice(0, 3).join('.').slice(0, 100)}`);
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
      const v = (el.value || '').trim().slice(0, 48);
      if (v) parts.push(`val="${v}"`);
    }
    const tx = (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 160);
    if (tx) parts.push(tx);
    return parts.join(' | ');
  }

  function pullFromRoot(root, lines, seen) {
    if (!root || !root.querySelectorAll) return;
    let nodes;
    try {
      nodes = root.querySelectorAll(SNIPER_SELECTOR);
    } catch (_) {
      return;
    }
    for (const el of nodes) {
      if (!(el instanceof Element) || seen.has(el) || inGlassHost(el)) continue;
      seen.add(el);
      const line = compactLine(el);
      if (line) lines.push(line);
    }
  }

  function walkShadow(el, lines, seen) {
    if (!(el instanceof Element) || inGlassHost(el)) return;
    const sr = el.shadowRoot;
    if (sr) {
      pullFromRoot(sr, lines, seen);
      for (const c of sr.children) walkShadow(c, lines, seen);
    }
    for (const c of el.children) walkShadow(c, lines, seen);
  }

  function pruneDOMToSniperText(maxLen) {
    if (global.__glassLayerIsVisionActive !== true) return '';
    const cap = typeof maxLen === 'number' && maxLen > 0 ? maxLen : 12000;
    if (!global.document || !global.document.body) return '';
    const seen = new Set();
    const lines = [];
    pullFromRoot(global.document, lines, seen);
    if (global.document.documentElement) walkShadow(global.document.documentElement, lines, seen);
    let text = lines.join('\n');
    if (text.length > cap) text = text.slice(0, cap);
    return text;
  }

  global.__glassLayerPruneDOMToSniperText = pruneDOMToSniperText;
})(typeof window !== 'undefined' ? window : self);
