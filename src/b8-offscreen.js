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
 *  Focus Reader — offscreen audio
 *  byB8 · https://by.b8hnam.com/
 *
 *  Plays the online voice. Each piece is fetched while the one
 *  before it is playing, so reading starts after one short
 *  download instead of waiting for the whole text.
 *
 *  Also runs the offline Persian voice. Its engine and model are
 *  loaded here only when Persian is read with it, never in a web
 *  page; each piece is made while the one before it plays. Chrome
 *  closes this page about 30 seconds after the sound stops, which
 *  frees all of that memory again.
 *  ============================================================ */

const B8_PREFETCH = 2;

let b8Session = null;

function b8Report(id, state, error) {
  chrome.runtime.sendMessage({ type: "B8_OFF_EVENT", id, state, error: error || "" }, () => void chrome.runtime.lastError);
}

async function b8FetchClip(lang, text, signal) {
  const url = "https://translate.google.com/translate_tts"
    + `?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(text)}`;
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const blob = await response.blob();
  if (!blob.size) throw new Error("EMPTY_AUDIO");
  return URL.createObjectURL(blob);
}

function b8StopSession() {
  if (!b8Session) return;
  const session = b8Session;
  b8Session = null;
  session.controller.abort();
  session.audio.pause();
  session.audio.removeAttribute("src");
  for (const clip of session.clips) clip.then((url) => URL.revokeObjectURL(url), () => {});
}

async function b8Play(id, lang, chunks) {
  b8StopSession();
  if (!chunks.length) { b8Report(id, "end"); return; }

  const session = { id, controller: new AbortController(), audio: new Audio(), clips: [] };
  b8Session = session;
  const live = () => b8Session === session;
  const load = (index) => {
    if (index < chunks.length && !session.clips[index]) {
      session.clips[index] = b8FetchClip(lang, chunks[index], session.controller.signal);
      session.clips[index].catch(() => {});
    }
  };

  try {
    for (let index = 0; index < chunks.length; index++) {
      for (let ahead = 0; ahead <= B8_PREFETCH; ahead++) load(index + ahead);
      const url = await session.clips[index];
      if (!live()) return;
      session.audio.src = url;
      await session.audio.play();
      if (index === 0) b8Report(id, "start");
      await new Promise((resolve, reject) => {
        session.audio.onended = resolve;
        session.audio.onerror = () => reject(new Error("PLAYBACK_FAILED"));
      });
      URL.revokeObjectURL(url);
      if (!live()) return;
    }
    b8Session = null;
    b8Report(id, "end");
  } catch (err) {
    if (!live()) return;
    b8StopSession();
    b8Report(id, "error", String(err.message || err));
  }
}

/* ---------- offline Persian voice ---------- */

const B8_VOICE_DIR = "voice/";
const B8_LOCAL_MAX_CHARS = 20000;

let b8LocalEngine = null;
let b8LocalSession = null;

function b8LoadLocalEngine() {
  if (!b8LocalEngine) {
    b8LocalEngine = (async () => {
      const t0 = performance.now();
      const pack = await (await fetch(chrome.runtime.getURL(B8_VOICE_DIR + "b8-voice-fa.json"))).json();
      const cache = await caches.open(pack.cache);
      const models = {};
      // read the voice files and load the runtime at the same time
      const [ort] = await Promise.all([
        import(chrome.runtime.getURL(B8_VOICE_DIR + "ort/ort.wasm.bundle.min.mjs")),
        ...pack.files.map(async (file) => {
          const hit = await cache.match(pack.baseUrl + file.name);
          if (!hit) throw new Error("VOICE_NOT_READY");
          models[file.key] = new Uint8Array(await hit.arrayBuffer());
        })
      ]);
      ort.env.wasm.wasmPaths = { wasm: chrome.runtime.getURL(B8_VOICE_DIR + "ort/ort-wasm-simd-threaded.wasm") };
      ort.env.wasm.numThreads = 1;
      const engine = await import(chrome.runtime.getURL(B8_VOICE_DIR + "b8-voice-engine.mjs"));
      const voice = await engine.B8PersianVoice.b8Create(ort, models, pack);
      return { voice, split: engine.b8SplitPieces, loadMs: Math.round(performance.now() - t0) };
    })();
    b8LocalEngine.catch(() => { b8LocalEngine = null; });
  }
  return b8LocalEngine;
}

function b8StopLocal() {
  if (!b8LocalSession) return;
  const session = b8LocalSession;
  b8LocalSession = null;
  session.context.close().catch(() => {});
}

// The pause after a piece follows its ending mark; the voice already ends
// each piece with a short silence of its own.
function b8PauseAfter(piece) {
  return /[.!?؟…]$/.test(piece) ? 0.35 : 0.1;
}

async function b8PlayLocal(id, text) {
  b8StopSession();
  b8StopLocal();
  const session = { id, context: null };
  b8LocalSession = session;
  const live = () => b8LocalSession === session;
  const t0 = performance.now();

  try {
    const { voice, split, loadMs } = await b8LoadLocalEngine();
    if (!live()) return;
    const pieces = split(String(text).slice(0, B8_LOCAL_MAX_CHARS));
    if (!pieces.length) { b8LocalSession = null; b8Report(id, "end"); return; }

    const rate = voice.b8SampleRate;
    session.context = new AudioContext({ sampleRate: rate });
    const context = session.context;
    let at = 0;
    let lastEnd = null;
    let started = false;
    let next = voice.b8Speak(pieces[0]);

    for (let index = 0; index < pieces.length; index++) {
      const samples = await next;
      if (!live()) return;
      next = index + 1 < pieces.length ? voice.b8Speak(pieces[index + 1]) : null;
      if (next) next.catch(() => {});
      if (!samples.length) continue;

      const buffer = context.createBuffer(1, samples.length, rate);
      buffer.copyToChannel(samples, 0);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      at = Math.max(at, context.currentTime + 0.05);
      source.start(at);
      if (!started) {
        started = true;
        b8Report(id, "start");
        b8Measure("firstAudioMs", Math.round(performance.now() - t0), loadMs);
      }
      at += buffer.duration + b8PauseAfter(pieces[index]);
      lastEnd = new Promise((resolve) => { source.onended = resolve; });
      // keep at most about one piece queued ahead of what is heard
      while (live() && at - context.currentTime > buffer.duration + 2) {
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }
    if (lastEnd) await lastEnd;
    if (!live()) return;
    b8StopLocal();
    b8Report(id, "end");
  } catch (err) {
    if (!live()) return;
    b8StopLocal();
    b8Report(id, "error", String(err.message || err));
  }
}

// Timings for the developer console; no text and nothing leaves the device.
function b8Measure(name, value, loadMs) {
  console.debug("[Focus Reader] voice", name, value, "ms; engine load", loadMs, "ms");
}

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (!msg || msg.target !== "offscreen") return;
  // only the service worker drives this page; content scripts are ignored
  if (sender.tab || sender.id !== chrome.runtime.id) return;
  if (msg.type === "B8_OFF_PLAY") { b8StopLocal(); b8Play(msg.id, msg.lang || "en", msg.chunks || []); }
  if (msg.type === "B8_OFF_LOCAL") b8PlayLocal(msg.id, msg.text || "");
  if (msg.type === "B8_OFF_STOP") { b8StopSession(); b8StopLocal(); }
});
