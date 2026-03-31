/**
 * Glass Layer — Neural socket (V3.1.2 Layer Piercer)
 *
 * Runtime entry: background.js → importScripts('brain-handlers.js')
 *
 * API keys live ONLY in chrome.storage.local under GL_NEURAL_LINK_STORAGE_KEY.
 * OpenRouter: primary anthropic/claude-3.5-sonnet in brain-handlers.js; fallback gpt-4o-mini.
 * Universal JSON uses action_link (alias action_url) for external tasks; bridge + deferral routing in brain-handlers.js.
 * If no key: content script shows Shadow DOM "Connect Your Brain" (not hard-coded secrets).
 */

'use strict';

/** @type {string} Must match brain-handlers.js and popup.js */
const GL_NEURAL_LINK_STORAGE_KEY = 'gl_neural_link_openrouter';
