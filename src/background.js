/*
 * Focus Reader — Copyright © 2026 Behnam Azimi (byB8)
 *
 * Licensed under the Sustainable Use License 1.0 — see LICENSE.
 * The name "Focus Reader", the byB8 and B8hnam names, and the logo and icon
 * files are not covered by the license — see TRADEMARK.md.
 *
 * SPDX-License-Identifier: SUL-1.0
 */

/* ============================================================
 *  Focus Reader — background service worker
 *  byB8 · https://by.b8hnam.com/builds/focus-reader/
 *  ============================================================ */

const MENU_OPEN = "b8-open";
const MENU_TRANSLATE = "b8-translate";
const TRIGGER_DEFAULTS = { trgButton: true, trgKey: true, trgMenu: true };

const AI_DEFAULTS = { aiProvider: "openai", aiKey: "", aiModel: "", aiBase: "" };
const AI_FALLBACK = {
  openai:    { base: "https://api.openai.com/v1", model: "gpt-6-luna" },
  anthropic: { base: "https://api.anthropic.com", model: "claude-sonnet-5-5" },
  gemini:    { base: "https://generativelanguage.googleapis.com/v1beta", model: "gemini-3.8-flash" },
  custom:    { base: "", model: "" }
};

const PROMPTS = {
  summarize:   "Summarize the text below clearly and concisely. Reply in the same language as the text. Return only the summary, with no preamble.",
  keyPoints:   "Pull out the key points of the text below as a short list, one point per line, each starting with •. Reply in the same language as the text. Return only the list.",
  simplify:    "Rewrite the text below in plain language that a newcomer to the topic can follow. Keep every fact intact. Reply in the same language as the text. Return only the rewritten text.",
  proofread:   "Correct the spelling, grammar, and punctuation of the text below without changing its meaning, tone, or structure. Reply in the same language as the text. Return only the corrected text."
};

/* ---------- menus ---------- */

let menuRefreshChain = Promise.resolve();

// contextMenus.create returns no promise; this waits for it and reads the
// error, so a duplicate id can never surface as an unchecked error
function b8CreateMenu(props) {
  return new Promise((resolve) => {
    chrome.contextMenus.create(props, () => {
      const err = chrome.runtime.lastError;
      if (err && !/duplicate id/i.test(err.message || "")) console.warn("Focus Reader: menu item failed", err.message);
      resolve();
    });
  });
}

function refreshMenu() {
  // Chained so overlapping calls (onInstalled + onStartup + a rapid
  // settings toggle) never run removeAll()/create() concurrently —
  // that race is what caused "Cannot create item with duplicate id".
  menuRefreshChain = menuRefreshChain.then(async () => {
    await chrome.contextMenus.removeAll();
    const settings = await chrome.storage.sync.get(TRIGGER_DEFAULTS);
    if (!settings.trgMenu) return;
    await b8CreateMenu({ id: MENU_OPEN, title: chrome.i18n.getMessage("menuShow"), contexts: ["selection"] });
    await b8CreateMenu({ id: MENU_TRANSLATE, title: chrome.i18n.getMessage("menuTranslate"), contexts: ["selection"] });
  }).catch((err) => console.warn("Focus Reader: menu refresh failed", err));
  return menuRefreshChain;
}

chrome.runtime.onInstalled.addListener(refreshMenu);
chrome.runtime.onStartup.addListener(refreshMenu);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes.trgMenu) refreshMenu();
});

// a tab id below 0 means no real tab (devtools, the PDF viewer, some browser pages)
const b8IsTab = (tab) => !!tab && typeof tab.id === "number" && tab.id >= 0;

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!b8IsTab(tab)) return;
  if (info.menuItemId === MENU_OPEN) {
    deliver(tab.id, { type: "B8_SHOW", fallbackText: info.selectionText || "" }, info.frameId);
  } else if (info.menuItemId === MENU_TRANSLATE) {
    deliver(tab.id, { type: "B8_SHOW", fallbackText: info.selectionText || "", translate: true }, info.frameId);
  }
});

/* ---------- shortcuts ---------- */

chrome.commands.onCommand.addListener(async (command) => {
  const settings = await chrome.storage.sync.get(TRIGGER_DEFAULTS);
  if (!settings.trgKey) return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!b8IsTab(tab)) return;
  if (command === "show-selection") deliver(tab.id, { type: "B8_SHOW", fallbackText: "" });
  if (command === "translate-selection") deliver(tab.id, { type: "B8_SHOW", fallbackText: "", translate: true });
});

/* ---------- messages ---------- */

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type || msg.target === "offscreen") return;
  const tabId = sender.tab && sender.tab.id;

  if (msg.type === "B8_RELAY") {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
      if (!b8IsTab(tab) || /^(chrome|edge|about|devtools)/.test(tab.url || "")) { sendResponse({ ok: false }); return; }
      deliver(tab.id, msg.payload);
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg.type === "B8_OPTIONS") { chrome.runtime.openOptionsPage(); sendResponse({ ok: true }); return true; }

  if (msg.type === "B8_TRANSLATE") {
    webTranslate(msg.texts || [], msg.source, msg.target)
      .then((texts) => sendResponse({ ok: true, texts }))
      .catch((err) => sendResponse({ ok: false, error: String(err.message || err) }));
    return true;
  }

  if (msg.type === "B8_TTS_SPEAK") {
    if (tabId == null) { sendResponse({ ok: false, error: "NO_TAB" }); return true; }
    b8Speak({ id: msg.id, tabId, frameId: sender.frameId || 0 }, msg.text || "", msg.lang || "en", !!msg.web)
      .then((engine) => sendResponse({ ok: true, engine }))
      .catch((err) => sendResponse({ ok: false, error: String(err.message || err) }));
    return true;
  }

  if (msg.type === "B8_TTS_STOP") {
    b8StopSpeech(msg.id).then(() => sendResponse({ ok: true }));
    return true;
  }

  if (msg.type === "B8_OFF_EVENT") {
    b8SpeechEvent(msg.id, msg.state, msg.error);
    return;
  }

  if (msg.type === "B8_AI") {
    runAI(msg.task, msg.text, msg.instruction)
      .then((text) => sendResponse({ ok: true, text }))
      .catch((err) => sendResponse({ ok: false, error: String(err.message || err) }));
    return true;
  }

  /* pinned windows survive navigation inside the same tab */
  if (msg.type === "B8_PIN_SAVE") {
    if (tabId != null) {
      if (msg.wins && msg.wins.length) chrome.storage.session.set({ [`pin:${tabId}`]: msg.wins });
      else chrome.storage.session.remove(`pin:${tabId}`);
    }
    sendResponse({ ok: true });
    return true;
  }

  if (msg.type === "B8_SIDE") {
    if (tabId == null) { sendResponse({ ok: false }); return true; }
    // open() must run while the click that asked for it still counts as a
    // user gesture, so it goes first; the panel picks the text up from storage
    chrome.sidePanel.open({ tabId })
      .then(() => chrome.storage.session.set({ [`side:${tabId}`]: msg.payload || null }))
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err.message || err) }));
    return true;
  }

  if (msg.type === "B8_SIDE_GET") {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
      if (!tab || tab.id == null) { sendResponse({ ok: true, payload: null }); return; }
      chrome.storage.session.get(`side:${tab.id}`, (data) => {
        sendResponse({ ok: true, payload: data[`side:${tab.id}`] || null });
      });
    });
    return true;
  }
});

/* restore pinned windows after the tab navigates */
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.status !== "complete") return;
  chrome.storage.session.get(`pin:${tabId}`, (data) => {
    const wins = data[`pin:${tabId}`];
    if (wins && wins.length) deliver(tabId, { type: "B8_RESTORE", wins });
  });
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  chrome.storage.session.remove([`pin:${tabId}`, `side:${tabId}`]);
  const owner = await b8SpeechOwner();
  if (owner && owner.tabId === tabId) b8StopSpeech(owner.id);
});

/* ---------- online translation (backup engine) ----------
 * Google's public translate endpoint. No key, no quota, but it is not a
 * documented API — it can change without notice, and it is the one piece
 * here a Web Store reviewer may question. Switchable off in settings;
 * Chrome's on-device engine is always tried first.
 */

async function webTranslate(texts, source, target) {
  const out = [];
  for (let i = 0; i < texts.length; i += 4) {
    const slice = texts.slice(i, i + 4);
    const done = await Promise.all(slice.map((text) => translateChunk(text, source, target)));
    out.push(...done);
  }
  return out;
}

async function translateChunk(text, source, target) {
  if (!text.trim()) return text;
  const pieces = text.length > 4000 ? text.match(/[\s\S]{1,4000}/g) : [text];
  const parts = [];
  for (const piece of pieces) {
    const url = "https://translate.googleapis.com/translate_a/single"
      + `?client=gtx&sl=${encodeURIComponent(source || "auto")}&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(piece)}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    parts.push((data[0] || []).map((row) => row[0] || "").join(""));
  }
  return parts.join("");
}

/* ---------- speech ----------
 * One voice plays at a time, for the whole browser. A system voice is
 * spoken with chrome.tts, in short pieces, so long texts neither cut off
 * nor stall. When the system has no voice for the language and the online
 * voice is allowed, the audio is fetched and played in an offscreen
 * document: pages cannot block it with their own media policy, and the
 * first sentence starts while the rest is still downloading.
 * The online voice uses Google's public endpoint (same caveat as the
 * translation above). It has no Persian voice.
 */

const B8_SPEECH_KEY = "b8Speech";
const B8_WEB_VOICE_SKIP = ["fa"];
const B8_OFFSCREEN_PATH = "b8-offscreen.html";

let b8SpeechNow = null;

function b8SpeechChunks(text, max) {
  const flat = String(text).replace(/\s+/g, " ").trim();
  const sentences = flat.match(/[^.!?؟،;؛…]+[.!?؟،;؛…]*\s*/g) || [];
  const chunks = [];
  let current = "";
  const push = () => { if (current.trim()) chunks.push(current.trim()); current = ""; };
  for (const sentence of sentences) {
    if ((current + sentence).length <= max) { current += sentence; continue; }
    push();
    if (sentence.length <= max) { current = sentence; continue; }
    let rest = sentence;
    while (rest.length > max) {
      let cut = rest.lastIndexOf(" ", max);
      if (cut < max / 2) cut = max;
      chunks.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut);
    }
    current = rest;
  }
  push();
  return chunks;
}

async function b8SpeechOwner() {
  if (b8SpeechNow) return b8SpeechNow;
  const data = await chrome.storage.session.get(B8_SPEECH_KEY);
  return data[B8_SPEECH_KEY] || null;
}

function b8SetSpeechOwner(owner) {
  b8SpeechNow = owner;
  if (owner) chrome.storage.session.set({ [B8_SPEECH_KEY]: owner });
  else chrome.storage.session.remove(B8_SPEECH_KEY);
}

function b8TellOwner(owner, state, error) {
  if (!owner) return;
  chrome.tabs.sendMessage(owner.tabId, { type: "B8_TTS_EVENT", id: owner.id, state, error: error || "" },
    { frameId: owner.frameId }, () => void chrome.runtime.lastError);
}

async function b8SpeechEvent(id, state, error) {
  const owner = await b8SpeechOwner();
  if (!owner || owner.id !== id) return;
  if (state !== "start") b8SetSpeechOwner(null);
  b8TellOwner(owner, state, error);
}

function b8SystemVoices() {
  return new Promise((resolve) => chrome.tts.getVoices((voices) => resolve(voices || [])));
}

// A remote voice sends the text off the device, so it follows the same
// switch as the online voice: local voices only, unless the user allowed it.
async function b8PickVoice(lang, allowRemote) {
  const code = String(lang || "en").toLowerCase().split("-")[0];
  const voices = (await b8SystemVoices()).filter((v) => String(v.lang || "").toLowerCase().split("-")[0] === code);
  return voices.find((v) => !v.remote) || (allowRemote ? voices.find((v) => v.remote) : null) || null;
}

async function b8EnsureOffscreen() {
  const url = chrome.runtime.getURL(B8_OFFSCREEN_PATH);
  const open = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"], documentUrls: [url] });
  if (open.length) return;
  try {
    await chrome.offscreen.createDocument({
      url: B8_OFFSCREEN_PATH,
      reasons: ["AUDIO_PLAYBACK"],
      justification: "Plays the online voice for the text a reader window reads aloud."
    });
  } catch (err) {
    // a second request can arrive while the first document is being created
    if (!/single offscreen/i.test(String(err.message || err))) throw err;
  }
}

async function b8StopEngines() {
  chrome.tts.stop();
  const url = chrome.runtime.getURL(B8_OFFSCREEN_PATH);
  const open = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"], documentUrls: [url] });
  if (open.length) chrome.runtime.sendMessage({ type: "B8_OFF_STOP", target: "offscreen" }, () => void chrome.runtime.lastError);
}

async function b8StopSpeech(id) {
  const owner = await b8SpeechOwner();
  if (!owner || (id && owner.id !== id)) return;
  b8SetSpeechOwner(null);
  await b8StopEngines();
  b8TellOwner(owner, "stopped");
}

async function b8Speak(owner, text, lang, allowWeb) {
  if (!String(text).trim()) throw new Error("EMPTY");

  const previous = await b8SpeechOwner();
  if (previous) {
    b8SetSpeechOwner(null);
    await b8StopEngines();
    if (previous.id !== owner.id) b8TellOwner(previous, "stopped");
  }

  const voice = await b8PickVoice(lang, allowWeb);
  if (voice) {
    const chunks = b8SpeechChunks(text, voice.remote ? 180 : 400);
    b8SetSpeechOwner({ ...owner, engine: "system" });
    chunks.forEach((chunk, index) => {
      const last = index === chunks.length - 1;
      chrome.tts.speak(chunk, {
        voiceName: voice.voiceName,
        lang: voice.lang,
        enqueue: index > 0,
        onEvent: (event) => {
          if (event.type === "start" && index === 0) b8SpeechEvent(owner.id, "start");
          else if (event.type === "end" && last) b8SpeechEvent(owner.id, "end");
          else if (event.type === "error") {
            chrome.tts.stop();
            b8SpeechEvent(owner.id, "error", event.errorMessage || "VOICE_FAILED");
          }
        }
      }, () => {
        if (chrome.runtime.lastError) b8SpeechEvent(owner.id, "error", chrome.runtime.lastError.message);
      });
    });
    return "system";
  }

  const code = String(lang || "en").toLowerCase().split("-")[0];
  if (!allowWeb || B8_WEB_VOICE_SKIP.includes(code)) throw new Error("NO_VOICE");

  await b8EnsureOffscreen();
  b8SetSpeechOwner({ ...owner, engine: "web" });
  chrome.runtime.sendMessage({
    type: "B8_OFF_PLAY", target: "offscreen", id: owner.id, lang: code,
    chunks: b8SpeechChunks(text, 180).slice(0, 60)
  }, () => void chrome.runtime.lastError);
  return "web";
}

/* ---------- AI ---------- */

// The API key travels with every request, so plain http is refused except
// for this computer and the local network, where self-hosted models live.
function b8IsSafeBase(base) {
  let url;
  try { url = new URL(base); } catch (e) { return false; }
  if (url.protocol === "https:") return true;
  if (url.protocol !== "http:") return false;
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host === "::1") return true;
  const ip = host.split(".").map(Number);
  if (ip.length !== 4 || ip.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  return ip[0] === 127 || ip[0] === 10
    || (ip[0] === 192 && ip[1] === 168)
    || (ip[0] === 172 && ip[1] >= 16 && ip[1] <= 31);
}

async function runAI(task, text, instruction) {
  const cfg = await chrome.storage.local.get(AI_DEFAULTS);
  const provider = cfg.aiProvider || "openai";
  const key = (cfg.aiKey || "").trim();
  if (!key) throw new Error("NO_KEY");

  const fallback = AI_FALLBACK[provider] || AI_FALLBACK.openai;
  const base = ((cfg.aiBase || "").trim() || fallback.base).replace(/\/+$/, "");
  const model = (cfg.aiModel || "").trim() || fallback.model;
  if (!base) throw new Error("NO_BASE");
  if (!b8IsSafeBase(base)) throw new Error("INSECURE_BASE");
  if (!model) throw new Error("NO_MODEL");

  const system = task === "ask"
    ? `${(instruction || "").trim()}\n\nAnswer in the same language the user wrote their question in. Return only the answer.`
    : (PROMPTS[task] || PROMPTS.summarize);

  const body = String(text || "").slice(0, 24000);
  let url, headers = { "Content-Type": "application/json" }, payload;

  if (provider === "anthropic") {
    url = `${base}/v1/messages`;
    headers["x-api-key"] = key;
    headers["anthropic-version"] = "2023-06-01";
    headers["anthropic-dangerous-direct-browser-access"] = "true";
    payload = { model, max_tokens: 4000, system, messages: [{ role: "user", content: body }] };
  } else if (provider === "gemini") {
    url = `${base}/models/${encodeURIComponent(model)}:generateContent`;
    headers["x-goog-api-key"] = key;
    payload = { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: body }] }] };
  } else {
    url = `${base}/chat/completions`;
    headers["Authorization"] = "Bearer " + key;
    // no temperature: current reasoning models reject anything but the default
    payload = { model, messages: [{ role: "system", content: system }, { role: "user", content: body }] };
  }

  const response = await fetch(url, { method: "POST", headers, body: JSON.stringify(payload) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error?.message || data?.message || `HTTP ${response.status}`);

  let out = "";
  if (provider === "anthropic") out = (data.content || []).map((b) => b.text || "").join("");
  else if (provider === "gemini") out = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
  else out = data.choices?.[0]?.message?.content || "";

  out = String(out).trim();
  if (!out) throw new Error("EMPTY");
  return out;
}

/* ---------- delivery ---------- */

function deliver(tabId, message, frameId) {
  if (typeof tabId !== "number" || tabId < 0) return;
  const options = typeof frameId === "number" ? { frameId } : {};
  chrome.tabs.sendMessage(tabId, message, options, () => {
    if (!chrome.runtime.lastError) return;
    const target = typeof frameId === "number" ? { tabId, frameIds: [frameId] } : { tabId, allFrames: true };
    chrome.scripting.executeScript({ target, files: ["palette.js", "content.js"] }, () => {
      if (chrome.runtime.lastError) return;
      chrome.tabs.sendMessage(tabId, message, options, () => void chrome.runtime.lastError);
    });
  });
}
