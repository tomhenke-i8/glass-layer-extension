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
  if (!steps.length && parsed && parsed.intentKind !== 'general') {
    steps = buildFallbackRoadmapSteps(intent);
  }
  return steps;
}

/** User clearly wants click-level help on the loaded page. */
function siteNavigationLikelyIntent(intent) {
  const s = String(intent || '').toLowerCase();
  return (
    /\b(this page|this site|this screen|this tab|on this page|from here|on uspto|on this portal)\b/.test(s) ||
    /\b(where is the|where's the|find the) (link|button|menu|tab|field)\b/.test(s) ||
    /\b(click |press |tap |take me to|highlight the|show me where to click|walk me through( the)? (clicks|ui|site))\b/.test(
      s
    ) ||
    /\bwhere do i (click|go)\b/.test(s)
  );
}

/** Substantive Q&A — answer like a normal chat assistant; do not default to menu clicking. */
function generalKnowledgeLikelyIntent(intent) {
  const s = String(intent || '').trim();
  const low = s.toLowerCase();
  if (siteNavigationLikelyIntent(s)) return false;
  if (
    /^(how do i|how can i|how should i|how to|what is|what are|what was|why |why'd|explain|describe|compare|list |outline|summarize|help me understand|tell me about)\b/i.test(
      low
    )
  ) {
    return true;
  }
  if (
    /\b(trademark|patent|copyright|llc|incorporate|visa|tax|contract|liability|insurance|hipaa|gdpr)\b/i.test(
      low
    ) &&
    /\b(how|what|why|explain|guide|overview|steps|process|requirements)\b/i.test(low)
  ) {
    return true;
  }
  return false;
}

function hostnameSkipsGeneralIntentOverride(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/^www\./, '');
  return (
    h === 'linkedin.com' ||
    h.endsWith('.linkedin.com') ||
    h === 'twitter.com' ||
    h.endsWith('.twitter.com') ||
    h === 'x.com' ||
    h.endsWith('.x.com') ||
    h === 'facebook.com' ||
    h.endsWith('.facebook.com') ||
    h === 'instagram.com' ||
    h.endsWith('.instagram.com')
  );
}

/**
 * If the model still chose "page" for a clearly encyclopedic question on a non-social host, flip before building steps.
 * Social apps keep "page" so LinkedIn/X-style "how do I …" flows still get click guidance.
 */
function postRouteFixUniversalIntentKind(parsed, intent, pageUrl) {
  if (!parsed || typeof parsed !== 'object') return;
  if (parsed.intentKind !== 'page') return;
  if (siteNavigationLikelyIntent(intent)) return;
  let host = '';
  try {
    host = new URL(pageUrl || '').hostname;
  } catch (_) {
    host = '';
  }
  if (hostnameSkipsGeneralIntentOverride(host)) return;
  if (generalKnowledgeLikelyIntent(intent)) {
    parsed.intentKind = 'general';
  }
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

/** Generic “export contacts” on LinkedIn — default account archive, not Connections CSV. */
function intentIsLinkedInDataArchiveExportDefault(intent) {
  const s = String(intent || '').toLowerCase();
  if (!/\bexport\b/.test(s)) return false;
  if (!/\b(contact|contacts|connections?|network|data)\b/.test(s)) return false;
  if (
    /\bcsv\b/.test(s) ||
    /\bconnections?\s+list\b/.test(s) ||
    /\bmy\s+network\b/.test(s) ||
    /\bsynced\b/.test(s) ||
    /\bfrom\s+connections?\b/.test(s) ||
    /\bconnections?\s+only\b/.test(s)
  ) {
    return false;
  }
  return true;
}

function linkedInExportArchivalRuleBlock(pageUrl, intent) {
  if (!/^https?:\/\//i.test(pageUrl || '')) return '';
  try {
    const h = new URL(pageUrl).hostname.toLowerCase();
    if (h !== 'linkedin.com' && !h.endsWith('.linkedin.com')) return '';
  } catch (_) {
    return '';
  }
  if (!intentIsLinkedInDataArchiveExportDefault(intent)) return '';
  return (
    '\n\nLINKEDIN_EXPORT_RULE: Two valid flows exist. (1) ACCOUNT DATA ARCHIVE (default for generic “export contacts”): ' +
    'Me → Settings & privacy → Data privacy → Get a copy of your data / Download my data → choose the full data archive → Request archive. ' +
    '(2) CONNECTIONS LIST: My Network → Connections → More → Export connections / manage synced contacts. ' +
    'For this user message use flow (1) in roadmapSteps unless they clearly asked for flow (2). ' +
    'Do not end the plan at “Manage synced contacts” for flow (1). Prefer selectors touching /mypreferences, data-privacy, download-my-data when inferable; ' +
    'if the excerpt is mostly Connections UI, still start from Me / Settings — do not anchor the whole plan on that page.'
  );
}

function onSiteButtonPriorityHint(pageUrl, intent) {
  try {
    const u = new URL(pageUrl);
    const h = u.hostname.toLowerCase();
    const is = (base) => h === base || h.endsWith(`.${base}`);
    if (is('linkedin.com') && intentIsLinkedInDataArchiveExportDefault(intent)) {
      return (
        '\nSITE_RULE_LINKEDIN_EXPORT: The user wants a copy of contacts/data. Default to the ACCOUNT DATA path: ' +
        'Me → Settings & privacy → Data privacy → Download my data (full archive), not My Network → Connections → Manage synced contacts, ' +
        'unless they explicitly asked for a connections list, CSV from the network tab, or synced contacts. ' +
        'If the excerpt shows Connections UI, do not let it override the route — step 1 is often Me or Settings. ' +
        'Use up to 5 roadmapSteps; name the real control for step 1 (e.g. Me / profile menu in the header).'
      );
    }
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
  return (
    status === 404 ||
    status === 429 ||
    status === 500 ||
    status === 503 ||
    (status >= 502 && status <= 599)
  );
}

function isOpenRouterAuthOrBillingError(status) {
  return status === 401 || status === 402 || status === 403;
}

/** Drop image_url parts so a text-only model can run after vision failures. */
function stripVisionFromMessages(messages) {
  if (!Array.isArray(messages)) return messages;
  return messages.map((m) => {
    if (!m || typeof m !== 'object' || m.role !== 'user') return m;
    const c = m.content;
    if (!Array.isArray(c)) return m;
    const textParts = c.filter((p) => p && p.type === 'text' && typeof p.text === 'string');
    const combined = textParts.map((p) => p.text).join('\n').trim();
    return { role: 'user', content: combined || '(page context)' };
  });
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
 * Try primary; on retryable HTTP errors or vision payloads, retry fallback; if vision still fails, strip images and retry (degraded text-only).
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
  const hadVision = !!opts.visionAttachment;

  const tryOnce = async (model, msgs) => {
    const content = await openRouterComplete(apiKey, model, msgs, temperature);
    return { content, model };
  };

  let lastErr;
  try {
    return await tryOnce(primary, messages);
  } catch (e) {
    lastErr = e;
    const st = e.httpStatus;
    if (isOpenRouterAuthOrBillingError(st)) throw e;

    const tryFallbackSamePayload =
      st == null ||
      shouldRetryOpenRouterWithFallback(st) ||
      (hadVision && !isOpenRouterAuthOrBillingError(st));

    if (tryFallbackSamePayload && fallback !== primary) {
      try {
        return await tryOnce(fallback, messages);
      } catch (e2) {
        lastErr = e2;
        if (isOpenRouterAuthOrBillingError(e2.httpStatus)) throw e2;
      }
    }

    if (hadVision) {
      const textOnly = stripVisionFromMessages(messages);
      try {
        return await tryOnce(fallback, textOnly);
      } catch (e3) {
        lastErr = e3;
        if (isOpenRouterAuthOrBillingError(e3.httpStatus)) throw e3;
      }
      return await tryOnce(primary, textOnly);
    }

    throw lastErr;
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
  '  "intentKind": "general",\n' +
  '  "response": "User-facing text. For intentKind general: thorough plain-language answer (sections with **Bold Heading** allowed). For intentKind page: **Bold Heading** + **Goal:** / **Action:** lines aligned with roadmapSteps.",\n' +
  '  "action_link": null,\n' +
  '  "cssSelector": null,\n' +
  '  "educationHighlightSelector": null,\n' +
  '  "roadmapSteps": []\n' +
  '}\n\n' +
  '=== FIELD RULES ===\n' +
  'intentKind — choose carefully:\n' +
  '- "general": Default for legal, policy, business, technical, or life questions where the user mainly needs a substantive explanation (like a top-tier chat assistant): steps in the real world, fees, risks, definitions, timelines, official links in prose. Use EVEN IF the open tab is related (e.g. USPTO open while they ask how trademarks work). Include disclaimers when giving legal-ish guidance. End "response" with one short optional paragraph offering on-site click guidance if they want it next.\n' +
  '- "page": ONLY when the user needs concrete UI help on THIS loaded page: finding a control, clicking through THIS site\'s menus, filling THIS form, or they explicitly anchor to "this page", "this button", "where is the … link on here", "take me there in this site".\n' +
  '- Do NOT pick "page" just because the URL matches the topic. Broad "how do I …?" without on-page anchoring is usually "general".\n' +
  'roadmapSteps: For "page", 1–5 objects with meaningful stepText (NEVER just "1" or "2"). For "general", usually [] — optional 1–2 high-level steps only if you also gave a full answer in "response".\n' +
  'Each page step: cssSelector when inferable from excerpt or screenshot; action usually "click" or "read"; education true for read-only highlights.\n' +
  'Top-level cssSelector: REQUIRED for intentKind "page" when step 1 is a click — must match roadmapSteps[0].cssSelector when that step is the click.\n' +
  'action_link: full https URL when a specific official deep link helps; else null.\n' +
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
  const siteHint = /^https?:\/\//i.test(pageUrl || '')
    ? onSiteButtonPriorityHint(pageUrl, safeIntent)
    : '';
  const linkedInExportBlock = linkedInExportArchivalRuleBlock(pageUrl, safeIntent);
  const excerptBlock =
    safeBody.length > 0
      ? `\n\nPAGE TEXT EXCERPT (context only — do not force navigation unless intentKind is "page"):\n${safeBody}`
      : '';
  const routingContract =
    '\n\nROUTING_CONTRACT:\n' +
    '- "How do I …?" / "Where …?" are NOT automatically "page". If the user wants conceptual, legal, procedural, or industry guidance (even on-topic for the current hostname), use intentKind "general" and write a complete standalone answer in "response".\n' +
    '- Use intentKind "page" only when they need or asked for concrete UI guidance on THIS loaded page (menus, buttons, this form, phrases like "on this page", "this screen", "where is the … button here").\n' +
    '- For "page" with excerpt: top-level cssSelector must match roadmapSteps[0].cssSelector when step 1 is that click; do not leave cssSelector empty if a clear matching control exists.\n' +
    '- Your entire reply must be ONE raw JSON object only. No markdown fences or conversational wrapper.';
  const routingBias = generalKnowledgeLikelyIntent(safeIntent)
    ? '\n\nROUTING_BIAS: This user message reads as a broad how-to / Q&A. You MUST use intentKind "general" and prioritize a rich explanatory answer (official resources, fees, timelines, pitfalls). Do not replace that with a thin click path unless they clearly asked for on-page UI steps only.'
    : '';
  const shot =
    typeof options.screenshotDataUrl === 'string' && /^data:image\/(png|jpeg);base64,/i.test(options.screenshotDataUrl)
      ? options.screenshotDataUrl.slice(0, 6_500_000)
      : null;
  const visionNote = shot
    ? '\n\nVISION_ATTACHMENT: A PNG screenshot of the user\'s visible tab is attached. Use it for images, charts, math, and UI not fully in the text. Still output ONLY the JSON object — same fields as always.'
    : '';

  const userText = `Page URL: ${safeUrl}\nUser message: ${safeIntent}${routingBias}${siteHint}${linkedInExportBlock}${excerptBlock}${routingContract}${visionNote}`;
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
  } catch (err) {
    const st = err?.httpStatus;
    let planText =
      'I could not reach the models just now. Please try again in a moment.';
    if (st === 401 || st === 403) {
      planText =
        'OpenRouter rejected your API key (401/403). Open Glass Layer → Settings and verify your Neural Link key.';
    } else if (st === 402) {
      planText =
        'OpenRouter reported insufficient credits (402). Add credits at openrouter.ai or update the key in Settings.';
    } else if (st === 429) {
      planText =
        'OpenRouter rate-limited this request (429). Wait a minute and try again.';
    }
    return {
      planText,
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
  postRouteFixUniversalIntentKind(parsed, safeIntent, safeUrl);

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
  const siteHint = /^https?:\/\//i.test(pageUrl || '')
    ? onSiteButtonPriorityHint(pageUrl, safeIntent)
    : '';
  const linkedInExportBlock = linkedInExportArchivalRuleBlock(pageUrl, safeIntent);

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
    '- intentKind "general" when the user\'s goal is mainly conceptual / educational / legal-process explanation for this topic — put the full answer in planText/response even on landing; leave cssSelector null unless you also need a recovery click.\n' +
    '- intentKind "page" when they need the immediate next click on THIS URL to continue a UI task.';

  const landingRouting =
    '\nLANDING_ROUTING: If the goal is broad Q&A (e.g. how a trademark filing works) rather than "where do I click next on this page", use intentKind "general" and a substantive planText; use "page" only for concrete next-step UI on this load.';

  const landingBias = generalKnowledgeLikelyIntent(safeIntent)
    ? '\nLANDING_BIAS: Prefer intentKind "general" with a rich answer; do not output only a thin nav checklist unless the user clearly needs on-page clicks.'
    : '';

  const userPrompt =
    `I just landed here. My goal is: ${safeIntent}\n\n` +
    `Page URL: ${safeUrl}\n` +
    (rough404
      ? 'SIGNAL: Title or body suggests 404, Not Found, or Sorry/error — pivot to recovery (search, home, main nav).\n'
      : '') +
    `${landingBias}${landingRouting}\n` +
    `Page text excerpt:\n${safeBody}${siteHint}${linkedInExportBlock}`;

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

  postRouteFixUniversalIntentKind(parsed, safeIntent, safeUrl);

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
