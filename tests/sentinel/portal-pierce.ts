import type { Frame, Page } from '@playwright/test';

export type PierceTarget = { frameUrl: string; selector: string };

/** Career / messaging chat — selectors commonly under LinkedIn-style portal layers. */
export const CAREER_CHAT_PORTAL_SELECTORS = [
  '.msg-form__contenteditable',
  '[data-view-name="message-compose-box"]',
  '[data-view-name="messaging-compose-input"]',
  '.msg-overlay-list-bubble__default-content',
  'div[data-test-id="messaging-thread-input"]',
];

/**
 * v3.1.1 portal piercing in-browser: high z-index layer roots + shadow walk + querySelector per root.
 * Mirrors content.js collectPortalScanRoots + portalScanQuerySelector.
 */
function evalPierceFirstMatch(selectors: string[]): { selector: string } | null {
  const GL_PORTAL_Z_MIN = 100;
  const GL_PORTAL_MAX_ROOTS = 24;
  const GL_PORTAL_MAX_DIVS_PER_ROOT = 400;

  function collectPortalLayerRootsFromTree(root: Document | ShadowRoot) {
    const out: { el: Element; z: number; area: number }[] = [];
    if (!root?.querySelectorAll) return out;
    const divs = root.querySelectorAll('div');
    const cap = Math.min(divs.length, GL_PORTAL_MAX_DIVS_PER_ROOT);
    for (let i = 0; i < cap; i++) {
      const div = divs[i];
      const st = getComputedStyle(div);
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

  function collectPortalScanRoots(doc: Document): Element[] {
    const merged = collectPortalLayerRootsFromTree(doc);
    function walkShadow(el: Element) {
      const sr = el.shadowRoot;
      if (sr) {
        merged.push(...collectPortalLayerRootsFromTree(sr));
        for (const c of sr.children) walkShadow(c as Element);
      }
      for (const c of el.children) walkShadow(c as Element);
    }
    if (doc.documentElement) walkShadow(doc.documentElement);
    merged.sort((a, b) => b.z - a.z || b.area - a.area);
    const uniq: Element[] = [];
    const seen = new Set<Element>();
    for (const x of merged) {
      if (seen.has(x.el)) continue;
      seen.add(x.el);
      uniq.push(x.el);
      if (uniq.length >= GL_PORTAL_MAX_ROOTS) break;
    }
    return uniq;
  }

  function portalScanQuerySelector(doc: Document, selector: string): Element | null {
    const s = selector.trim();
    if (!s || !doc.body) return null;
    try {
      const direct = doc.querySelector(s);
      if (direct) {
        const r = direct.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) return direct;
      }
    } catch {
      /* invalid */
    }
    const roots = collectPortalScanRoots(doc);
    for (const root of roots) {
      try {
        const hit = root.querySelector(s);
        if (hit) {
          const r = hit.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) return hit;
        }
      } catch {
        /* invalid in subtree */
      }
    }
    return null;
  }

  const doc = document;
  for (const sel of selectors) {
    const el = portalScanQuerySelector(doc, sel);
    if (el) return { selector: sel };
  }
  return null;
}

export async function findCareerChatViaPortalPierce(
  page: Page,
  selectors: string[],
  timeoutMs: number
): Promise<PierceTarget | null> {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const hitMain = await page.evaluate(evalPierceFirstMatch, selectors);
    if (hitMain) return { frameUrl: page.mainFrame().url(), selector: hitMain.selector };

    for (const frame of page.frames()) {
      if (frame === page.mainFrame()) continue;
      try {
        const hit = await frame.evaluate(evalPierceFirstMatch, selectors);
        if (hit) return { frameUrl: frame.url(), selector: hit.selector };
      } catch {
        /* cross-origin or detached */
      }
    }

    await page.waitForTimeout(200);
  }
  return null;
}

export function frameForUrl(page: Page, frameUrl: string): Frame | null {
  for (const f of page.frames()) {
    try {
      if (f.url() === frameUrl) return f;
    } catch {
      /* ignore */
    }
  }
  return null;
}
