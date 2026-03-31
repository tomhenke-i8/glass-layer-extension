'use strict';

const NEURAL_LINK_STORAGE_KEY = 'gl_neural_link_openrouter';

const statusEl = document.getElementById('status');
const intentEl = document.getElementById('intent');
const brainResultEl = document.getElementById('brain-result');
const settingsPanel = document.getElementById('settings-panel');
const btnSettings = document.getElementById('btn-settings');
const apiKeyInput = document.getElementById('api-key');
const saveKeyBtn = document.getElementById('save-key');

function setStatus(text, kind) {
  statusEl.textContent = text || '';
  statusEl.classList.toggle('ok', kind === 'ok');
  statusEl.classList.toggle('err', kind === 'err');
}

function showBrainResult(text) {
  if (!text) {
    brainResultEl.classList.remove('visible');
    brainResultEl.textContent = '';
    return;
  }
  brainResultEl.textContent = text;
  brainResultEl.classList.add('visible');
}

/** Mirrors content.js — pause / SAVE / deferment phrasing for off-site hero launch. */
function popupIntentMatchesStudentAidDeferHero(raw) {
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

function popupIsBlankOrNewTabUrl(url) {
  const u = String(url || '').trim().toLowerCase();
  if (!u) return true;
  if (u === 'about:blank' || u.startsWith('about:blank#')) return true;
  if (u.startsWith('chrome://new-tab-page')) return true;
  if (u === 'chrome://newtab/' || u.startsWith('chrome://newtab/')) return true;
  return false;
}

btnSettings.addEventListener('click', () => {
  const open = !settingsPanel.classList.contains('visible');
  settingsPanel.classList.toggle('visible', open);
  settingsPanel.setAttribute('aria-hidden', open ? 'false' : 'true');
});

async function wakeAllInjectableTabs(apiKey) {
  const tabs = await chrome.tabs.query({});
  const payload = { action: 'GL_WAKE_UP', key: apiKey };
  for (const tab of tabs) {
    if (tab.id == null || !/^https?:/i.test(tab.url || '')) continue;
    try {
      await chrome.tabs.sendMessage(tab.id, payload);
    } catch {
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['pruneDOM.js', 'content.js'],
        });
        await chrome.tabs.sendMessage(tab.id, payload);
      } catch {
        /* restricted page or no injection */
      }
    }
  }
}

saveKeyBtn.addEventListener('click', async () => {
  const key = apiKeyInput.value.trim();
  if (!key) {
    setStatus('Paste your OpenRouter key first.', 'err');
    return;
  }
  if (key.length < 12) {
    setStatus('Key looks too short.', 'err');
    return;
  }
  await chrome.storage.local.set({ [NEURAL_LINK_STORAGE_KEY]: key });
  apiKeyInput.value = '';
  setStatus('Neural Link saved.', 'ok');
  await wakeAllInjectableTabs(key);
});

async function loadKeyPlaceholder() {
  const r = await chrome.storage.local.get(NEURAL_LINK_STORAGE_KEY);
  if (r[NEURAL_LINK_STORAGE_KEY]) {
    apiKeyInput.placeholder = '•••••••• saved — enter new key to replace';
  }
}

async function runNeuralBrain() {
  const intent = intentEl.value.trim();
  if (!intent) {
    setStatus('Describe what you want to do first.', 'err');
    return;
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    setStatus('No active tab.', 'err');
    return;
  }

  if (popupIntentMatchesStudentAidDeferHero(intent) && popupIsBlankOrNewTabUrl(tab.url || '')) {
    setStatus('Launching StudentAid off-site hero…');
    showBrainResult('');
    try {
      const r = await chrome.runtime.sendMessage({
        type: 'GL_HERO_OFFSITE_DEFERMENT',
        intent,
        tabId: tab.id,
      });
      if (r?.ok) {
        setStatus('Navigating to StudentAid — watch the handshake on load.', 'ok');
        showBrainResult(
          'VC deck: record ~15s from this blank tab → StudentAid → sea-glass spotlight on Apply. Reasoning log shows DOMContentLoaded→spotlight ms (Tier 1 <100ms).'
        );
        return;
      }
      setStatus(r?.error || 'Hero launch failed.', 'err');
    } catch (e) {
      setStatus(String(e.message || e), 'err');
    }
    return;
  }

  const { [NEURAL_LINK_STORAGE_KEY]: stored } = await chrome.storage.local.get(NEURAL_LINK_STORAGE_KEY);
  if (!stored || String(stored).trim().length < 12) {
    setStatus('Open ⚙ Settings and save your OpenRouter API key.', 'err');
    settingsPanel.classList.add('visible');
    return;
  }

  if (!tab.url) {
    setStatus('No active tab.', 'err');
    return;
  }
  if (!/^https?:/i.test(tab.url)) {
    setStatus('Use a normal http(s) page so the Brain gets a real URL.', 'err');
    return;
  }

  setStatus('Consulting the Brain…');
  showBrainResult('');

  try {
    const bg = await chrome.runtime.sendMessage({
      type: 'GL_GLOBAL_BRAIN',
      intent,
      url: tab.url,
      bodyText: '',
      neuralVision: true,
    });

    if (bg?.ghostBlocked) {
      setStatus('Glass is paused on that page — click Resume in the panel.', 'err');
      return;
    }
    if (bg?.error === 'no_api_key') {
      setStatus('Save your Neural Link in ⚙ Settings.', 'err');
      return;
    }
    if (!bg?.ok) {
      setStatus('Something went wrong. Please try again.', 'err');
      return;
    }

    const plan = bg.result?.planText || '';
    showBrainResult(plan);
    setStatus(
      bg.result?.intentKind === 'general' ? 'Answer received.' : 'Ghost Rail received.',
      'ok'
    );

    if (/linkedin\.com/i.test(tab.url)) {
      try {
        await chrome.tabs.sendMessage(tab.id, {
          type: 'GL_BRAIN_PLAN',
          intent,
          planText: plan,
          action_link: bg.result?.action_link || bg.result?.actionLink,
          action_url: bg.result?.action_url || bg.result?.actionUrl,
        });
      } catch (_) {
        setStatus('Plan shown here — open LinkedIn and load Glass Layer to mirror in the page panel.', 'ok');
      }
    }
  } catch (e) {
    setStatus(String(e.message || e), 'err');
  }
}

intentEl.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  if (e.shiftKey) return;
  e.preventDefault();
  runNeuralBrain();
});

loadKeyPlaceholder();
