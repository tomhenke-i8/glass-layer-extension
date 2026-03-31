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

function stripJsonFromAssistant(text) {
  if (!text || typeof text !== 'string') return null;
  let s = text.trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) s = fence[1].trim();
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(s.slice(start, end + 1));
  } catch (_) {
    return null;
  }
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

function normalizeRoadmapStepsFromParsed(p) {
  const raw = p?.roadmapSteps ?? p?.roadmap_steps;
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (let i = 0; i < raw.length && out.length < 5; i++) {
    const x = raw[i];
    const text = String(x?.text ?? x?.title ?? x?.label ?? x?.step ?? '').trim().slice(0, 280);
    const cssSelector =
      typeof x?.cssSelector === 'string'
        ? x.cssSelector.trim()
        : typeof x?.css_selector === 'string'
          ? x.css_selector.trim()
          : '';
    const education = !!(x?.education ?? x?.isEducation);
    if (text) out.push({ text, cssSelector, education });
  }
  return out;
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
  'You are a Directive Sherpa for Glass Layer. The user is in a live browser tab.\n' +
  'SELECTOR_MANDATE: Every response that involves the CURRENT page MUST include a non-empty top-level "cssSelector" for the next actionable control (and mirror it in roadmapSteps[0].cssSelector when step 1 is that action). Pure off-topic Q&A with no on-page action may use intentKind "general" and null selectors only when there is truly nothing to click.\n' +
  'IMMEDIATE_NEXT_STEP: For "How do I …?", "Where is …?", navigation, or tasks on this site, intentKind "page" and a concrete cssSelector for the very next click are mandatory when any matching UI exists in the text excerpt OR visible in an attached screenshot.\n' +
  'VISION: If a screenshot image is attached, use it for charts, diagrams, photos, math, handwriting, and controls missing from the text. Still output ONLY the JSON schema below — no markdown fences.\n' +
  'NO_EMPTY_SELECTOR: Prefer nav, tabs, [aria-label], a[href*="…"], button. roadmapSteps (1–5) should each include cssSelector when that step\'s control is inferable.\n' +
  'ROADMAP_RULE: Up to 5 steps with **Bold Headings** and **Goal:** / **Action:** lines; checklist text must align with roadmapSteps.\n' +
  'ORDER_RULE: Steps 1–5 first in "response"; external https CTAs last if needed.\n' +
  'RECOVERY_RULE: If a link might 404, add backup steps with selectors when possible.\n' +
  'EDUCATION: Read/learn: educationHighlightSelector when appropriate.\n' +
  'Reply with ONLY valid JSON (no markdown fences), exact shape:\n' +
  '{"intentKind":"general"|"page","response":"...","action_link":null,"cssSelector":null,"educationHighlightSelector":null,"roadmapSteps":[],"reasoning":"..."}\n' +
  '- reasoning: 1–4 short sentences for the developer log.\n' +
  '- action_link: Full https URL only when they must leave this page; else null.\n' +
  '- "general": ONLY for pure conceptual Q&A with no current-page action.\n' +
  '- "page": cssSelector required for the next click whenever the page (text or screenshot) shows a relevant control.';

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
      ? '\n\nSELECTOR_CONTRACT: With the excerpt above, "How do I …?" and "Where is …?" require intentKind "page" and a non-empty top-level "cssSelector" identical to roadmapSteps[0].cssSelector for the immediate next click. Do not return an empty string for cssSelector when any matching control exists in the excerpt.'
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
      roadmapSteps: [],
    };
  }

  const parsed = stripJsonFromAssistant(raw);
  const pickReasoning = (p) => String(p?.reasoning || p?.thought || '').trim();
  const pickSel = (p) => pickBrainCssSelectorFromParsed(p);
  const pickEdu = (p) => pickEducationHighlightSelectorFromParsed(p);
  const pickRoadmap = (p) => normalizeRoadmapStepsFromParsed(p);

  if (parsed && (parsed.intentKind === 'general' || parsed.intentKind === 'page')) {
    const responseText = String(parsed.response || '').trim();
    const link = pickActionLinkFromParsed(parsed);
    const reasoning = pickReasoning(parsed);
    const cssSelector = pickSel(parsed);
    const educationHighlightSelector = pickEdu(parsed);
    let roadmapSteps = pickRoadmap(parsed);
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
    const ghostRail = parseGhostRailFromStepText(responseText);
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

  const ghostRail = parseGhostRailFromStepText(raw);
  const link = pickActionLinkFromParsed(parsed) || '';
  return finalizeUniversalPageResult({
    planText: raw,
    ghostRail,
    intentKind: 'page',
    model: usedModel,
    action_link: link,
    action_url: link,
    reasoning: pickReasoning(parsed),
    cssSelector: pickSel(parsed),
    educationHighlightSelector: pickEdu(parsed),
    roadmapSteps: pickRoadmap(parsed),
  });
}

/**
 * Ghost Rail — concise plan for workflow preflight (same socket, model fallback).
 */
async function fetchPreFlightIntel(intent, pageUrl) {
  const apiKey = await getOpenRouterApiKey();
  if (!apiKey) {
    return { noApiKey: true };
  }

  const safeIntent = (intent || 'general navigation').slice(0, 500);
  const safeUrl = (pageUrl || '(unknown page)').slice(0, 2000);

  const userPrompt =
    `User Intent: ${safeIntent} on ${safeUrl}. ` +
    'You are the Glass AI Strategist: give a concise 3-step navigation plan with **Bold Headings** per step and **Goal:** / **Action:** lines where useful. ' +
    'Format: Step 1: [Action], Step 2: [Action], etc.';

  let raw;
  let usedModel = PRIMARY_MODEL;
  try {
    const out = await openRouterChatWithFallback(
      apiKey,
      [{ role: 'user', content: userPrompt }],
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
    'You pick ONE CSS selector for the next user click toward their goal. ' +
    'Reply with JSON only: {"cssSelector":"..."} or {"cssSelector":null}. ' +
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
    'Reply with ONLY valid JSON (no markdown): {"cssSelector":"..."} or {"cssSelector":null}.\n' +
    'Optional: "roadmapPatches": [ {"stepIndex":0,"cssSelector":"..."} ] — use 0-based indices for other Golden Path steps whose selectors are clearly wrong on this page (max 4 patches).\n' +
    'Selectors must be simple: a[href*="..."], button, [aria-label*="..."], [role="button"], input[type=search]. No commentary outside JSON.';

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
    'You are a Directive Sherpa — Glass Layer Waze, landing recalibration after navigation.\n' +
    'IMMEDIATE_NEXT_STEP: For "How do I …?", "Where is …?", or any on-site navigation goal, you MUST output cssSelector for the immediate next click and duplicate it in roadmapSteps[0].cssSelector when step 1 is that click.\n' +
    'NO_EMPTY_SELECTOR: You MUST find a physical CSS selector on this page for the user\'s current goal when the excerpt contains a matching control or nav label. ' +
    'Roadmap-only answers without a highlightable selector when the target is visible in the excerpt are a failure. ' +
    'For goals like "Patents", "Chat", "Trademarks", or "take me to X", prioritize the nav/menu/tab link in the excerpt and set cssSelector (and roadmapSteps[0].cssSelector) to that element.\n' +
    'Always scan the excerpt for the Next Step control; put its selector in cssSelector. If read/learn, use educationHighlightSelector for the main text block when clear.\n' +
    'planText must use **Bold Headings** and **Goal:** / **Action:** where helpful (up to 5 steps).\n' +
    'Include "roadmapSteps": up to 5 of { "text", "cssSelector", "education" }; fill cssSelector whenever the excerpt supports it.\n' +
    'Reply with ONLY valid JSON (no markdown fences), exact shape:\n' +
    '{"planText":"string","intentKind":"page"|"general","action_link":null,"cssSelector":null,"educationHighlightSelector":null,"roadmapSteps":[],"reasoning":"..."}\n' +
    '- reasoning: brief internal thought (1–4 sentences) for a developer log.\n' +
    '- planText: On 404/wrong page, prioritize **Site search**, **Home**, **Main navigation** with selectors from the excerpt. Otherwise roadmap the next click with selectors.\n' +
    '- cssSelector: ONE simple selector (nav a, a[href*="…"], [aria-label*="…"], button, input[type=search]). On 404, prefer site search. Null only if excerpt is empty or truly no match.\n' +
    '- educationHighlightSelector: main article/paragraph for read-only steps when applicable; else null.\n' +
    '- action_link: full https URL if they must open another page; else null.\n' +
    '- intentKind: "page" whenever the user wants a place or action on this site and the excerpt supports it; "general" only for pure Q&A with no on-page target.';

  const landingContract =
    safeBody.length > 0
      ? '\nSELECTOR_CONTRACT: With the excerpt, procedural or "where" goals require a non-null cssSelector for the immediate next step; use the same selector in roadmapSteps[0] when that is step 1.'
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
      planText: 'The Brain could not finish this scan. Tap Solve to retry.',
      ghostRail: [],
      intentKind: 'general',
      cssSelector: null,
      educationHighlightSelector: null,
      action_link: '',
      action_url: '',
      model: FALLBACK_MODEL,
      reasoning: '',
      roadmapSteps: [],
    };
  }

  const parsed = stripJsonFromAssistant(raw);
  const planText = String(parsed?.planText || parsed?.response || raw || '').trim();
  const cssSel =
    typeof parsed?.cssSelector === 'string' ? parsed.cssSelector.trim() : null;
  const eduSel = pickEducationHighlightSelectorFromParsed(parsed) || null;
  const link = pickActionLinkFromParsed(parsed) || '';
  const intentKind = parsed?.intentKind === 'general' ? 'general' : 'page';
  const roadmapSteps = normalizeRoadmapStepsFromParsed(parsed);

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
