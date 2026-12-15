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

chrome.runtime.onMessage.addListener((msg) => {
  if (!msg || msg.target !== "offscreen") return;
  if (msg.type === "B8_OFF_PLAY") b8Play(msg.id, msg.lang || "en", msg.chunks || []);
  if (msg.type === "B8_OFF_STOP") b8StopSession();
});
