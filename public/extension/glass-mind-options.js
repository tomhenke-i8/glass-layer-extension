'use strict';

const KEYS = {
  glassMindRawSubpath: 'glass-mind/raw',
  glassMindDashboardUrl: '',
};

document.addEventListener('DOMContentLoaded', () => {
  const subEl = document.getElementById('subpath');
  const dashEl = document.getElementById('dashboard');
  const status = document.getElementById('status');

  chrome.storage.sync.get(KEYS, (r) => {
    if (chrome.runtime.lastError) return;
    subEl.value = r.glassMindRawSubpath ?? KEYS.glassMindRawSubpath;
    dashEl.value = r.glassMindDashboardUrl ?? '';
  });

  document.getElementById('save').addEventListener('click', () => {
    status.textContent = '';
    chrome.storage.sync.set(
      {
        glassMindRawSubpath: subEl.value.trim() || KEYS.glassMindRawSubpath,
        glassMindDashboardUrl: dashEl.value.trim(),
      },
      () => {
        if (chrome.runtime.lastError) {
          status.style.color = '#dc2626';
          status.textContent = chrome.runtime.lastError.message;
          return;
        }
        status.style.color = '#16a34a';
        status.textContent = 'Saved.';
      }
    );
  });
});
