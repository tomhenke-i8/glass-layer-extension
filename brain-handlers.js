/**
 * Glass Layer — OpenRouter handlers (imported by background.js).
 * API key is read from chrome.storage.local only — never embedded here.
 *
 * Primary: anthropic/claude-3.5-sonnet (Strategist V3.1.2 Layer Piercer) — fallback: gpt-4o-mini on 404/5xx.
 */

'use strict';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const NEURAL_LINK_STORAGE_KEY = 'gl_neural_link_openrouter';
const PRIMARY_MODEL = 'anthropic/claude-3.5-sonnet';
const FALLBACK_MODEL = 'openai/gpt-4o-mini';

function getOpenRouterApiKey() {
  return new Promise((resolve) => {
    try {
      chrome.storage.local.get(NEURAL_LINK_STORAGE_KEY, (r) => {
        if (chrome.runtime.lastError) {
          resolve('');
          return;
        }
        const k = (r[NEURAL_LINK_STORAGE_KEY] || '').trim();
        resolve(k.length >= 12 ? k : '');
      });
    } catch (_) {
      resolve('');
    }
  });
}

/**
 * Remove markdown code fences; repeat in case of nested fences.
 */
function stripMarkdownCodeFences(text) {
  if (!text || typeof text !== 'string') return '';
  let s = text;
  for (let pass = 0; pass < 8; pass++) {
    const next = s
      .replace(/```(?:json|JSON)?\s*([\s\S]*?)```/gi, '$1')
      .replace(/```\s*([\s\S]*?)```/g, '$1');
    if (next === s) break;
    s = next;
  }
  return s.trim();
}

/**
 * First top-level balanced `{ ... }` (respects strings). More reliable than lastIndexOf('}').
 */
function extractBalancedJsonObject(s) {
  if (!s || typeof s !== 'string') return null;
  const start = s.indexOf('{');
  if (start === -1) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  let q = '';
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      if (esc) {
        esc = false;
        continue;
      }
      if (c === '\\') {
        esc = true;
        continue;
      }
      if (c === q) inStr = false;
      continue;
    }
    if (c === '"') {
      inStr = true;
      q = c;
      continue;
    }
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) return s.slice(start, i + 1);
    }
  }
  return null;
}

function stripJsonFromAssistant(text) {
  if (!text || typeof text !== 'string') return null;
  let s = stripMarkdownCodeFences(text);
  s = s.replace(
    /^\s*(?:here(?:'s|\s+is)|the\s+json|output|response|answer)\s*[:.\-–]\s*/i,
    ''
  );
  const balanced = extractBalancedJsonObject(s);
  const slice =
    balanced ||
    (() => {
      const a = s.indexOf('{');
      const b = s.lastIndexOf('}');
      if (a === -1 || b <= a) return null;
      return s.slice(a, b + 1);
    })();
  if (!slice) return null;
  const tryParse = (raw) => {
    try {
      return JSON.parse(raw);
    } catch (_) {
      try {
        return JSON.parse(raw.replace(/,\s*([}\]])/g, '$1'));
      } catch (_) {
        return null;
      }
    }
  };
  return tryParse(slice);
}

function pickActionLinkFromParsed(obj) {
  if (!obj || typeof obj !== 'object') return '';
  const u = obj.action_link ?? obj.actionLink ?? obj.action_url ?? obj.actionUrl;
  if (typeof u !== 'string' || !u.trim()) return '';
  const t = u.trim();
  if (!/^https:\/\//i.test(t)) return '';
  return t.slice(0, 2000);
}

function pickBrainCssSelectorFromParsed(obj) {
  if (!obj || typeof obj !== 'object') return '';
  const s = obj.cssSelector ?? obj.css_selector;
  return typeof s === 'string' ? s.trim() : '';
}

function pickEducationHighlightSelectorFromParsed(obj) {
  if (!obj || typeof obj !== 'object') return '';
  const s = obj.educationHighlightSelector ?? obj.education_highlight_selector;
  return typeof s === 'string' ? s.trim() : '';
}

function pickParsedRoadmapStepText(x) {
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

function syntheticParsedStepTextForCssSelector(cssSelector) {
  const s = String(cssSelector || '').trim();
  if (!s) return '';
  const disp = s.length > 80 ? `${s.slice(0, 77)}…` : s;
  return `Click the highlighted control (${disp})`;
}

function normalizeRoadmapStepsFromParsed(p) {
  const raw = p?.roadmapSteps ?? p?.roadmap_steps;
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (let i = 0; i < raw.length && out.length < 5; i++) {
    const x = raw[i];
    if (!x || typeof x !== 'object') continue;
    let text = pickParsedRoadmapStepText(x);
    const cssSelector =
      typeof x.cssSelector === 'string'
        ? x.cssSelector.trim()
        : typeof x.css_selector === 'string'
          ? x.css_selector.trim()
          : '';
    if (!text && cssSelector) text = syntheticParsedStepTextForCssSelector(cssSelector);
    if (!text) continue;
    const education = !!(x?.education ?? x?.isEducation);
    const action = String(x?.action ?? 'click').trim().slice(0, 40) || 'click';
    out.push({ text, cssSelector, education, action });
  }
  return out;
}

function buildFallbackRoadmapSteps(intent) {
  const safe = String(intent || 'your goal').trim().slice(0, 120) || 'your goal';
  return [
    {
      text: `Work toward: ${safe}. Follow the on-page guide; if the ring is wrong, say what you see in chat.`,
      cssSelector: '',
      education: false,
      action: 'click',
    },
  ];
}

function buildFallbackUniversalResult(raw, usedModel, intent) {
  const rawTrim = String(raw || '').trim().slice(0, 2000);
  return {
    planText:
      rawTrim ||
      'The assistant did not return valid JSON. Tap Ask Glass again or shorten your question.',
    ghostRail: [],
    intentKind: 'general',
    model: usedModel,
    action_link: '',
    action_url: '',
    reasoning: 'Parse fallback: output was not valid JSON or was wrapped in prose.',
    cssSelector: '',
    educationHighlightSelector: '',
    roadmapSteps: buildFallbackRoadmapSteps(intent),
  };
}

function ensureRoadmapStepsFromParsed(parsed, intent) {
  let steps = normalizeRoadmapStepsFromParsed(parsed);
  if (!steps.length) steps = buildFallbackRoadmapSteps(intent);
  return steps;
}

/** If the model put the next-step selector only in roadmapSteps[0], copy it to top-level cssSelector (fixes empty-selector bug). */
function coercePageCssSelectorFromRoadmapStep0(out) {
  if (!out || typeof out !== 'object') return out;
  const steps = out.roadmapSteps;
  if (!Array.isArray(steps) || !steps.length) return out;
  const s0 = typeof steps[0]?.cssSelector === 'string' ? steps[0].cssSelector.trim() : '';
  if (!s0) return out;
  const cur = typeof out.cssSelector === 'string' ? out.cssSelector.trim() : String(out.cssSelector || '').trim();
  if (!cur) out.cssSelector = s0;
  return out;
}

function finalizeUniversalPageResult(out) {
  if (!out || out.intentKind !== 'page') return out;
  return coercePageCssSelectorFromRoadmapStep0(out);
}

function finalizeLandingScanResult(out) {
  if (!out || typeof out !== 'object') return out;
  if (out.intentKind === 'general') return out;
  const cur = out.cssSelector == null ? '' : String(out.cssSelector).trim();
  if (cur) return out;
  return coercePageCssSelectorFromRoadmapStep0(out);
}

function onSiteButtonPriorityHint(pageUrl) {
  try {
    const u = new URL(pageUrl);
    const h = u.hostname.toLowerCase();
    const is = (base) => h === base || h.endsWith(`.${base}`);
    if (
      is('linkedin.com') ||
      is('twitter.com') ||
      is('x.com') ||
      is('facebook.com') ||
      is('instagram.com')
    ) {
      return (
        '\nSITE_RULE: User is already on this app. If the task is on THIS site, use intentKind "page". ' +
        'The first line of "response" must name the exact button, link, tab, or menu label to click — before any long explanation. ' +
        'Then at most two short follow-on steps. Prioritize finding the control over generic prose.'
      );
    }
  } catch (_) {
    /* ignore */
  }
  return '';
}

function parseGhostRailFromStepText(text) {
  if (!text || typeof text !== 'string') return [];
  const rail = [];
  const re = /Step\s*(\d+)\s*:\s*([^\n]+)/gi;
  let m;
  while ((m = re.exec(text)) && rail.length < 5) {
    rail.push({ step: parseInt(m[1], 10), action: m[2].trim(), detail: '' });
  }
  if (rail.length === 0 && text.trim()) {
    return [{ step: 1, action: text.trim().slice(0, 240), detail: '' }];
  }
  return rail.slice(0, 3);
}

function shouldRetryOpenRouterWithFallback(status) {
  return status === 404 || status === 500 || (status >= 502 && status <= 599);
}

async function openRouterComplete(apiKey, model, messages, temperature) {
  const res = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://glass-layer.local',
      'X-Title': 'Glass Layer Extension',
    },
    body: JSON.stringify({
      model,
      temperature: temperature ?? 0.25,
      messages,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error('OpenRouter request failed');
    err.httpStatus = res.status;
    err.detail = errText.slice(0, 200);
    throw err;
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error('OpenRouter: empty response');
  return content;
}

/**
 * Try primary model; on 404 / 5xx retry once with fallback. Re-throws if both fail or non-retryable.
 */
async function openRouterChatWithFallback(
  apiKey,
  messages,
  temperature,
  primaryModel,
  fallbackModel,
  opts = {}
) {
  const primary = primaryModel || PRIMARY_MODEL;
  const fallback = fallbackModel || FALLBACK_MODEL;
  try {
    const content = await openRouterComplete(apiKey, primary, messages, temperature);
    return { content, model: primary };
  } catch (e) {
    const st = e.httpStatus;
    if (opts.visionAttachment) {
      throw e;
    }
    if (st != null && shouldRetryOpenRouterWithFallback(st)) {
      const content = await openRouterComplete(apiKey, fallback, messages, temperature);
      return { content, model: fallback };
    }
    throw e;
  }
}

const UNIVERSAL_SYSTEM_PROMPT =
  'You are a Directive Sherpa for Glass Layer. The user is in a live browser tab.\n\n' +
  '=== OUTPUT CONTRACT (NON-NEGOTIABLE) ===\n' +
  '- Respond with ONE JSON object ONLY. No prose before or after. No markdown. No ``` fences. No "Here is the JSON".\n' +
  '- If you output any conversational text outside the JSON object, the UI will break (e.g. duplicate step numbers with no real labels).\n' +
  '- The first character of your message MUST be { and the last MUST be }.\n\n' +
  '=== REQUIRED JSON TEMPLATE (copy structure; replace values) ===\n' +
  '{\n' +
  '  "reasoning": "Brief internal explanation (1–4 sentences) for the developer log.",\n' +
  '  "intentKind": "page",\n' +
  '  "response": "User-facing text only: for each step use a **Bold Heading** plus **Goal:** and **Action:** lines. Must describe the SAME steps as roadmapSteps in order.",\n' +
  '  "action_link": null,\n' +
  '  "cssSelector": "a[href*=\\"example\\"]",\n' +
  '  "educationHighlightSelector": null,\n' +
  '  "roadmapSteps": [\n' +
  '    {\n' +
  '      "stepText": "Click the Donate button in the header",\n' +
  '      "cssSelector": "a[href*=\\"donate\\"]",\n' +
  '      "action": "click",\n' +
  '      "education": false\n' +
  '    }\n' +
  '  ]\n' +
  '}\n\n' +
  '=== FIELD RULES ===\n' +
  'intentKind: "page" for any on-site task, navigation, or "how do I / where is" on this site. "general" ONLY for pure Q&A with zero on-page action.\n' +
  'roadmapSteps: 1–5 objects. Each MUST have meaningful stepText (full instruction — NEVER just "1", "2", or a lone number).\n' +
  'Each step: cssSelector when the control is inferable from excerpt or screenshot; action usually "click" or "read"; education true for read-only highlights.\n' +
  'Top-level cssSelector: REQUIRED for intentKind "page" when any matching control exists — must match roadmapSteps[0].cssSelector when step 1 is that click.\n' +
  'action_link: full https URL only when they must leave this page; else null.\n' +
  'educationHighlightSelector: main content block for read/learn steps when applicable; else null.\n' +
  'VISION: If a screenshot is attached, use it for UI not in the text. Still output ONLY this JSON — no other text.\n' +
  'SELECTORS: Prefer a[href*="…"], [aria-label*="…"], button, [role="button"], nav links — avoid fragile hashed class names.\n' +
  'NEWS / NONPROFIT SITES: For donate, subscribe, or membership goals, use stable selectors such as a[href*="donate"], a[href*="subscribe"], or [aria-label*="Donate" i] on the visible header CTA — verify the control exists in the excerpt when possible.';

/**
 * Universal consult — classifies general vs page intent; never exposes HTTP codes to callers on total failure.
 * @param {{ screenshotDataUrl?: string | null }} [options]
 */
async function fetchUniversalNeuralConsult(intent, pageUrl, bodyText, options = {}) {
  const apiKey = await getOpenRouterApiKey();
  if (!apiKey) {
    return { noApiKey: true };
  }

  const safeIntent = (intent || '').slice(0, 500);
  const safeUrl = (pageUrl || '(unknown page)').slice(0, 2000);
  const safeBody = (bodyText || '').slice(0, 12000);
  const siteHint = /^https?:\/\//i.test(pageUrl || '') ? onSiteButtonPriorityHint(pageUrl) : '';
  const excerptBlock =
    safeBody.length > 0
      ? `\n\nPAGE TEXT EXCERPT (for Next Step / education selectors):\n${safeBody}`
      : '';
  const selectorContract =
    safeBody.length > 0
      ? '\n\nSELECTOR_CONTRACT: With the excerpt above, "How do I …?" and "Where is …?" require intentKind "page" and a non-empty top-level "cssSelector" identical to roadmapSteps[0].cssSelector for the immediate next click. Do not return an empty string for cssSelector when any matching control exists in the excerpt.\nREMINDER: Your entire reply must be ONE raw JSON object only (see system template). No markdown fences or conversational wrapper.'
      : '';
  const shot =
    typeof options.screenshotDataUrl === 'string' && /^data:image\/(png|jpeg);base64,/i.test(options.screenshotDataUrl)
      ? options.screenshotDataUrl.slice(0, 6_500_000)
      : null;
  const visionNote = shot
    ? '\n\nVISION_ATTACHMENT: A PNG screenshot of the user\'s visible tab is attached. Use it for images, charts, math, and UI not fully in the text. Still output ONLY the JSON object — same fields as always.'
    : '';

  const userText = `Page URL: ${safeUrl}\nUser message: ${safeIntent}${siteHint}${excerptBlock}${selectorContract}${visionNote}`;
  const userMessage = shot
    ? {
        role: 'user',
        content: [
          { type: 'text', text: userText },
          { type: 'image_url', image_url: { url: shot } },
        ],
      }
    : { role: 'user', content: userText };

  const messages = [{ role: 'system', content: UNIVERSAL_SYSTEM_PROMPT }, userMessage];

  let raw;
  let usedModel = PRIMARY_MODEL;
  try {
    const out = await openRouterChatWithFallback(apiKey, messages, 0.35, undefined, undefined, {
      visionAttachment: !!shot,
    });
    raw = out.content;
    usedModel = out.model;
  } catch {
    return {
      planText:
        'I could not reach the models just now. Please try again in a moment.',
      ghostRail: [],
      intentKind: 'general',
      model: FALLBACK_MODEL,
      action_link: '',
      action_url: '',
      reasoning: '',
      cssSelector: '',
      educationHighlightSelector: '',
      roadmapSteps: buildFallbackRoadmapSteps(safeIntent),
    };
  }

  const parsed = stripJsonFromAssistant(raw);
  if (parsed == null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return buildFallbackUniversalResult(raw, usedModel, safeIntent);
  }
  if (parsed.intentKind !== 'general' && parsed.intentKind !== 'page') {
    parsed.intentKind = pickBrainCssSelectorFromParsed(parsed) ? 'page' : 'general';
  }

  const pickReasoning = (p) => String(p?.reasoning || p?.thought || '').trim();
  const pickSel = (p) => pickBrainCssSelectorFromParsed(p);
  const pickEdu = (p) => pickEducationHighlightSelectorFromParsed(p);

  const responseText = String(parsed.response || '').trim();
  const link = pickActionLinkFromParsed(parsed);
  const reasoning = pickReasoning(parsed);
  const cssSelector = pickSel(parsed);
  const educationHighlightSelector = pickEdu(parsed);
  const roadmapSteps = ensureRoadmapStepsFromParsed(parsed, safeIntent);

  if (parsed.intentKind === 'general') {
    return {
      planText: responseText || raw.trim(),
      ghostRail: [],
      intentKind: 'general',
      model: usedModel,
      action_link: link,
      action_url: link,
      reasoning,
      cssSelector,
      educationHighlightSelector,
      roadmapSteps,
    };
  }

  const ghostRail = parseGhostRailFromStepText(responseText || raw);
  return finalizeUniversalPageResult({
    planText: responseText || raw.trim(),
    ghostRail,
    intentKind: 'page',
    model: usedModel,
    action_link: link,
    action_url: link,
    reasoning,
    cssSelector,
    educationHighlightSelector,
    roadmapSteps,
  });
}

/**
 * Ghost Rail — concise plan for workflow preflight (same socket, model fallback).
 */
const PREFLIGHT_SYSTEM_PROMPT =
  'You are the Glass AI Strategist for browser navigation preflight.\n' +
  'Output PLAIN TEXT ONLY (this endpoint is not JSON). No markdown code fences. No preamble or closing pleasantries.\n' +
  'Exactly 3 lines starting with "Step 1:", "Step 2:", "Step 3:". Each step: one line with a **Bold Heading** and short **Goal:** / **Action:** where useful.\n' +
  'Each step line must contain real action words — never output "Step 1: 1" or placeholder numbers alone.';

async function fetchPreFlightIntel(intent, pageUrl) {
  const apiKey = await getOpenRouterApiKey();
  if (!apiKey) {
    return { noApiKey: true };
  }

  const safeIntent = (intent || 'general navigation').slice(0, 500);
  const safeUrl = (pageUrl || '(unknown page)').slice(0, 2000);

  const userPrompt =
    `User Intent: ${safeIntent} on ${safeUrl}. ` +
    'Give the 3-step plan in the required Step 1/2/3 format only.';

  let raw;
  let usedModel = PRIMARY_MODEL;
  try {
    const out = await openRouterChatWithFallback(
      apiKey,
      [
        { role: 'system', content: PREFLIGHT_SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      0.3
    );
    raw = out.content;
    usedModel = out.model;
  } catch {
    return {
      planText:
        'The Brain could not finish this request. Please try again shortly.',
      ghostRail: [],
      model: FALLBACK_MODEL,
    };
  }

  const ghostRail = parseGhostRailFromStepText(raw);
  return {
    planText: raw,
    ghostRail,
    model: usedModel,
  };
}

async function fetchRecoverySelector(payload) {
  const intent = (payload?.intent || '').slice(0, 400);
  const url = (payload?.url || '').slice(0, 500);
  const stepInstruction = (payload?.stepInstruction || '').slice(0, 400);
  const selectorTried = (payload?.selectorTried || '').slice(0, 200);
  const territory = payload?.territory || { items: [] };

  const apiKey = await getOpenRouterApiKey();
  if (!apiKey) {
    if (/privacy/i.test(intent)) {
      return { cssSelector: "[href*='profile-visibility']", heuristic: true };
    }
    return { cssSelector: null, noApiKey: true };
  }

  const systemPrompt =
    'You pick ONE CSS selector for the next user click toward their goal.\n' +
    'Reply with ONE raw JSON object only. First character {, last }. No markdown fences, no ``` blocks, no text before or after.\n' +
    'Shape: {"cssSelector":"..."} or {"cssSelector":null}. ' +
    'Selector must be simple (prefer a[href*="..."], button, [aria-label*="..." ]). No commentary.';

  const userPrompt =
    `Goal intent: ${intent}\n` +
    `URL: ${url}\n` +
    `Step instruction: ${stepInstruction}\n` +
    `Original selector (failed): ${selectorTried}\n` +
    `Main-content links/buttons (text samples): ${JSON.stringify(territory).slice(0, 12000)}`;

  let raw;
  try {
    const out = await openRouterChatWithFallback(
      apiKey,
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      0.2
    );
    raw = out.content;
  } catch {
    return { cssSelector: null };
  }
  const parsed = stripJsonFromAssistant(raw);
  const cssSelector = typeof parsed?.cssSelector === 'string' ? parsed.cssSelector.trim() : null;
  return { cssSelector: cssSelector || null };
}

/**
 * Dynamic Navigator — Golden Path re-route: DOM excerpt + goal; optional roadmapPatches for local workflow.steps.
 */
async function fetchContextualPivot(payload) {
  const goal_intent = (payload?.goal_intent || payload?.intent || '').slice(0, 500);
  const dom_excerpt = (payload?.dom_excerpt || '').slice(0, 14000);
  const url = (payload?.url || '').slice(0, 500);
  const stepInstruction = (payload?.stepInstruction || '').slice(0, 400);
  const selectorTried = (payload?.selectorTried || '').slice(0, 200);
  const reason = (payload?.reason || '').slice(0, 80);
  const territory = payload?.territory || { items: [] };
  const highFragilityPivot = !!payload?.highFragilityPivot;

  const apiKey = await getOpenRouterApiKey();
  if (!apiKey) {
    if (/privacy/i.test(goal_intent)) {
      return {
        cssSelector: "[href*='profile-visibility']",
        heuristic: true,
        roadmapPatches: [],
      };
    }
    return { cssSelector: null, noApiKey: true, roadmapPatches: [] };
  }

  const fragBlock = highFragilityPivot
    ? '\nHIGH_FRAGILITY: Generic or obfuscated class selectors failed. Prefer selectors anchored on visible BUTTON or LINK TEXT, or aria-label substrings matching the step intent — not unstable hashed CSS-module classes.\n'
    : '';

  const systemPrompt =
    'You are Glass Layer Dynamic Navigator. The Golden Path selector is broken or the page flow changed.\n' +
    'Find the single best interactive element (button, link, or input) that moves the user toward their Goal.\n' +
    'If a cookie, privacy, or consent dialog blocks progress, prefer Accept / Agree / OK / Allow.\n' +
    fragBlock +
    'OUTPUT: ONE JSON object ONLY. First character {, last }. No markdown, no ``` fences, no conversational wrapper.\n' +
    'Shape: {"cssSelector":"..."} or {"cssSelector":null}.\n' +
    'Optional: "roadmapPatches": [ {"stepIndex":0,"cssSelector":"..."} ] — 0-based indices for other Golden Path steps whose selectors are clearly wrong on this page (max 4 patches).\n' +
    'Selectors must be simple: a[href*="..."], button, [aria-label*="..."], [role="button"], input[type=search]. No keys or text outside the JSON object.';

  const userPrompt =
    `Goal intent: ${goal_intent}\n` +
    `Failure reason: ${reason}\n` +
    `URL: ${url}\n` +
    `Step instruction: ${stepInstruction}\n` +
    `Original selector (broken): ${selectorTried}\n` +
    `Main-content controls (compact): ${JSON.stringify(territory).slice(0, 8000)}\n\n` +
    `DOM excerpt:\n${dom_excerpt}`;

  let raw;
  try {
    const out = await openRouterChatWithFallback(
      apiKey,
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      0.2
    );
    raw = out.content;
  } catch {
    return { cssSelector: null, roadmapPatches: [] };
  }

  const parsed = stripJsonFromAssistant(raw);
  const cssSelector = typeof parsed?.cssSelector === 'string' ? parsed.cssSelector.trim() : null;

  const roadmapPatches = [];
  if (Array.isArray(parsed?.roadmapPatches)) {
    for (const p of parsed.roadmapPatches) {
      if (!p || typeof p !== 'object') continue;
      const si = Number(p.stepIndex);
      const sel = typeof p.cssSelector === 'string' ? p.cssSelector.trim() : '';
      if (Number.isInteger(si) && si >= 0 && si < 500 && sel) {
        roadmapPatches.push({ stepIndex: si, cssSelector: sel });
      }
    }
  }

  return { cssSelector: cssSelector || null, roadmapPatches };
}

/**
 * Waze landing scan — URL + body excerpt; 404 pivot + next-step selector for spotlight.
 */
async function fetchLandingScan(intent, pageUrl, bodyText, rough404) {
  const apiKey = await getOpenRouterApiKey();
  if (!apiKey) {
    return { noApiKey: true };
  }

  const safeIntent = (intent || '').slice(0, 500);
  const safeUrl = (pageUrl || '(unknown)').slice(0, 2000);
  const safeBody = (bodyText || '').slice(0, 14000);
  const siteHint = /^https?:\/\//i.test(pageUrl || '') ? onSiteButtonPriorityHint(pageUrl) : '';

  const systemPrompt =
    'You are a Directive Sherpa — Glass Layer Waze, landing recalibration after navigation.\n\n' +
    '=== OUTPUT CONTRACT ===\n' +
    '- Respond with ONE JSON object ONLY. No prose, markdown, or ``` fences before/after. First character {, last }.\n' +
    '- roadmapSteps[].stepText must be a real instruction (never a lone number like "1" or "2").\n\n' +
    '=== JSON TEMPLATE ===\n' +
    '{\n' +
    '  "reasoning": "Brief internal note (1–4 sentences) for developer log.",\n' +
    '  "intentKind": "page",\n' +
    '  "planText": "**Bold Heading** per step with **Goal:** / **Action:** — same order and meaning as roadmapSteps.",\n' +
    '  "action_link": null,\n' +
    '  "cssSelector": "a[href*=\\"example\\"]",\n' +
    '  "educationHighlightSelector": null,\n' +
    '  "roadmapSteps": [\n' +
    '    {\n' +
    '      "stepText": "Click the main navigation link toward your goal",\n' +
    '      "cssSelector": "a[href*=\\"path\\"]",\n' +
    '      "action": "click",\n' +
    '      "education": false\n' +
    '    }\n' +
    '  ]\n' +
    '}\n\n' +
    'RULES:\n' +
    '- IMMEDIATE_NEXT_STEP: cssSelector for the next click; duplicate in roadmapSteps[0].cssSelector when step 1 is that click.\n' +
    '- When excerpt shows a matching control, do not leave cssSelector null. On 404 signals, prefer site search / home / main nav with concrete selectors.\n' +
    '- Up to 5 roadmapSteps; include cssSelector whenever the excerpt supports it. educationHighlightSelector for read/learn blocks when clear.\n' +
    '- intentKind "general" only for pure Q&A with no on-page target.';

  const landingContract =
    safeBody.length > 0
      ? '\nSELECTOR_CONTRACT: With the excerpt, procedural or "where" goals require a non-null cssSelector for the immediate next step; use the same selector in roadmapSteps[0] when that is step 1.\nREMINDER: Entire reply = one raw JSON object only (see template).'
      : '';

  const userPrompt =
    `I just landed here. My goal is: ${safeIntent}\n\n` +
    `Page URL: ${safeUrl}\n` +
    (rough404
      ? 'SIGNAL: Title or body suggests 404, Not Found, or Sorry/error — pivot to recovery (search, home, main nav).\n'
      : '') +
    `Page text excerpt:\n${safeBody}${siteHint}${landingContract}`;

  let raw;
  let usedModel = PRIMARY_MODEL;
  try {
    const out = await openRouterChatWithFallback(
      apiKey,
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      0.28
    );
    raw = out.content;
    usedModel = out.model;
  } catch {
    return {
      planText: 'The Brain could not finish this scan. Tap Ask Glass to retry.',
      ghostRail: [],
      intentKind: 'general',
      cssSelector: null,
      educationHighlightSelector: null,
      action_link: '',
      action_url: '',
      model: FALLBACK_MODEL,
      reasoning: '',
      roadmapSteps: buildFallbackRoadmapSteps(safeIntent),
    };
  }

  const parsed = stripJsonFromAssistant(raw);
  if (parsed == null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      planText:
        String(raw || '').trim().slice(0, 600) ||
        'The Brain could not finish this scan. Tap Ask Glass to retry.',
      ghostRail: [],
      intentKind: 'general',
      cssSelector: null,
      educationHighlightSelector: null,
      action_link: '',
      action_url: '',
      model: usedModel,
      reasoning: 'Parse fallback: model returned non-JSON or invalid structure.',
      roadmapSteps: buildFallbackRoadmapSteps(safeIntent),
    };
  }

  const planText = String(parsed?.planText || parsed?.response || raw || '').trim();
  const cssSel =
    typeof parsed?.cssSelector === 'string' ? parsed.cssSelector.trim() : null;
  const eduSel = pickEducationHighlightSelectorFromParsed(parsed) || null;
  const link = pickActionLinkFromParsed(parsed) || '';
  const intentKind = parsed?.intentKind === 'general' ? 'general' : 'page';
  const roadmapSteps = ensureRoadmapStepsFromParsed(parsed, safeIntent);

  return finalizeLandingScanResult({
    planText: planText || raw.trim(),
    ghostRail: parseGhostRailFromStepText(planText || raw),
    intentKind,
    cssSelector: cssSel || null,
    educationHighlightSelector: eduSel,
    action_link: link,
    action_url: link,
    model: usedModel,
    reasoning: String(parsed?.reasoning || parsed?.thought || '').trim(),
    roadmapSteps,
  });
}
