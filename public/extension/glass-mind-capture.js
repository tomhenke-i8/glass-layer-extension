/**
 * Glass Mind — lightweight page capture for context-menu save (MV3).
 * Readability-style: prefer article/main, strip chrome, emit simple Markdown.
 */
(function glassMindCaptureBootstrap() {
  'use strict';

  if (window.__glGlassMindCaptureInstalled) return;
  window.__glGlassMindCaptureInstalled = true;

  function stripNoise(root) {
    root.querySelectorAll('script, style, noscript, iframe, svg, canvas, video').forEach((n) => n.remove());
    root.querySelectorAll('[aria-hidden="true"]').forEach((n) => {
      if (n.closest('article, main, [role="main"]') == null) n.remove();
    });
  }

  function pickRoot() {
    const hints = [
      'article',
      'main',
      '[role="main"]',
      '#content',
      '.post-content',
      '.article-body',
      '.markdown-body',
      '.entry-content',
    ];
    for (const sel of hints) {
      try {
        const el = document.querySelector(sel);
        if (el && (el.innerText || '').trim().length > 120) return el;
      } catch (_) {
        /* ignore */
      }
    }
    return document.body;
  }

  function textToMd(el) {
    const out = [];
    function walk(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const t = node.textContent.replace(/\s+/g, ' ').trim();
        if (t) out.push(t);
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const tag = node.tagName.toLowerCase();
      if (tag === 'script' || tag === 'style' || tag === 'noscript') return;
      if (/^h[1-6]$/.test(tag)) {
        const n = parseInt(tag[1], 10);
        const inner = (node.innerText || '').replace(/\s+/g, ' ').trim();
        if (inner) out.push(`\n\n${'#'.repeat(n)} ${inner}\n\n`);
        return;
      }
      if (tag === 'p' || tag === 'blockquote') {
        node.childNodes.forEach(walk);
        out.push('\n\n');
        return;
      }
      if (tag === 'br') {
        out.push('\n');
        return;
      }
      if (tag === 'li') {
        out.push('- ');
        node.childNodes.forEach(walk);
        out.push('\n');
        return;
      }
      if (tag === 'a' && node.getAttribute('href')) {
        const label = (node.innerText || '').replace(/\s+/g, ' ').trim();
        const href = node.getAttribute('href') || '';
        if (label && href) {
          try {
            const abs = new URL(href, location.href).href;
            out.push(`[${label}](${abs})`);
          } catch (_) {
            out.push(label);
          }
        } else node.childNodes.forEach(walk);
        return;
      }
      node.childNodes.forEach(walk);
    }
    walk(el);
    return out
      .join('')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/[ \t]+\n/g, '\n')
      .trim();
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type !== 'GL_GLASS_MIND_CAPTURE') return;

    try {
      const root = pickRoot();
      const clone = root.cloneNode(true);
      stripNoise(clone);
      let mainMarkdown = textToMd(clone);
      if (!mainMarkdown || mainMarkdown.length < 40) {
        mainMarkdown = (root.innerText || document.body.innerText || '')
          .replace(/\s+\n/g, '\n')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
      }

      sendResponse({
        ok: true,
        title: document.title || '',
        url: location.href,
        mainMarkdown: mainMarkdown || '_No extractable content._',
        selectionText: String(msg.selectionText || '').trim(),
        linkUrl: String(msg.linkUrl || '').trim(),
      });
    } catch (e) {
      sendResponse({ ok: false, error: String(e?.message || e) });
    }
    return true;
  });
})();
