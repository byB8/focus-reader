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
 *  Focus Reader — writing Persian
 *  byB8 · https://by.b8hnam.com/builds/focus-reader/
 *
 *  1. Text typed on the wrong keyboard layout ("sghl" for "سلام",
 *     "اثممخ" for "hello") is converted with the Persian Standard
 *     layout (ISIRI 9147), shift layer and zero-width non-joiner
 *     included.
 *  2. The text box being typed in is switched right to left, and
 *     put back exactly on the second press.
 *
 *  Loading this file only defines functions: nothing runs, no
 *  listener, observer, timer or storage read is added, until a
 *  button, a shortcut or the automatic writing direction calls
 *  into it. Password fields are never read or changed. Text is
 *  only read to convert it or to tell its direction; nothing is
 *  kept, stored or sent anywhere.
 *  ============================================================ */

(() => {
  "use strict";
  const B8_ROOT = typeof window !== "undefined" ? window : globalThis;
  if (B8_ROOT.__b8Type) return;

  /* ---------- the layout ----------
     Each pair is: key on a US keyboard -> what Persian Standard types there. */

  const B8_KEYS = [
    // number row
    ["`", "\u200D"], ["1", "۱"], ["2", "۲"], ["3", "۳"], ["4", "۴"], ["5", "۵"],
    ["6", "۶"], ["7", "۷"], ["8", "۸"], ["9", "۹"], ["0", "۰"],
    ["~", "÷"], ["@", "\u066C"], ["#", "\u066B"], ["$", "\uFDFC"], ["%", "\u066A"],
    ["^", "×"], ["&", "\u060C"], ["(", ")"], [")", "("], ["_", "\u0640"],
    // top row
    ["q", "ض"], ["w", "ص"], ["e", "ث"], ["r", "ق"], ["t", "ف"], ["y", "غ"],
    ["u", "ع"], ["i", "ه"], ["o", "خ"], ["p", "ح"], ["[", "ج"], ["]", "چ"],
    ["Q", "\u0652"], ["W", "\u064C"], ["E", "\u064D"], ["R", "\u064B"], ["T", "\u064F"],
    ["Y", "\u0650"], ["U", "\u064E"], ["I", "\u0651"], ["O", "]"], ["P", "["],
    ["{", "}"], ["}", "{"],
    // home row
    ["a", "ش"], ["s", "س"], ["d", "\u06CC"], ["f", "ب"], ["g", "ل"], ["h", "ا"],
    ["j", "ت"], ["k", "ن"], ["l", "م"], [";", "\u06A9"], ["'", "گ"],
    ["A", "\u0624"], ["S", "\u0626"], ["D", "\u064A"], ["F", "\u0625"], ["G", "\u0623"],
    ["H", "\u0622"], ["J", "\u0629"], ["K", "»"], ["L", "«"], ["\"", "\u061B"],
    // bottom row
    ["z", "ظ"], ["x", "ط"], ["c", "ز"], ["v", "ر"], ["b", "ذ"], ["n", "د"],
    ["m", "پ"], [",", "و"],
    ["Z", "\u0643"], ["X", "\u0653"], ["C", "\u0698"], ["V", "\u0670"], ["B", "\u200C"],
    ["N", "\u0654"], ["M", "\u0621"], ["<", ">"], [">", "<"], ["?", "\u061F"]
  ];

  const B8_TO_FA = new Map(B8_KEYS);
  const B8_TO_EN = new Map(B8_KEYS.map(([en, fa]) => [fa, en]));
  // Arabic-Indic digits from older layouts read as the same keys
  "٠١٢٣٤٥٦٧٨٩".split("").forEach((digit, i) => B8_TO_EN.set(digit, String(i)));

  const B8_FA_LETTER = /[\u0621-\u063A\u0641-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC]/;
  const B8_EN_LETTER = /[A-Za-z]/;

  function b8Convert(text, to) {
    const map = to === "fa" ? B8_TO_FA : B8_TO_EN;
    let out = "";
    for (const ch of String(text || "")) out += map.has(ch) ? map.get(ch) : ch;
    return out;
  }

  function b8Letters(text) {
    let fa = 0, en = 0;
    for (const ch of String(text || "")) {
      if (B8_EN_LETTER.test(ch)) en++;
      else if (B8_FA_LETTER.test(ch)) fa++;
    }
    return { fa, en };
  }

  // the script that should come out: the opposite of the one the text is in
  function b8TargetOf(text) {
    const { fa, en } = b8Letters(text);
    if (!fa && !en) return "";
    return en >= fa ? "fa" : "en";
  }

  /* ---------- telling a mistyped text from a real one ----------
     Each word is scored by how many of its letter pairs are common in its
     language, and by a short list of very common words. A text is offered
     for converting only when the converted text reads clearly better than
     the text as it is. */

  const B8_EN_PAIRS = new Set((
    "th he in er an re on at en nd ti es or te of ed is it al ar st to nt ng se ha as ou io le ve co me " +
    "de hi ri ro ic ne ea ra ce li ch ll be ma si om ur el lo wh wa wo ho no ld ac ad ay ow ot ee us ly " +
    "ss rs ut ct fo ge pe ca ta la so il ke ag am ap ec em et ew id ig im ir iv mo na ni ns oo op pl " +
    "pr ry sh sp su tr tt ul un up wi yo ck ia ie ra ru ab ex ue gh"
  ).split(" "));
  const B8_FA_PAIRS = new Set((
    "ان ای ار ین می ست ده ها در یا ند اس ری ره را ات تر به من ون ود وا ما نی دا شد یم کن مه ال لا ام " +
    "اد از زا یک که ته نه سا رد دی یر تا با بر خو اه هم دن رو یت یی تی شت اب ید مو وب سل لم بی کا گر " +
    "ور نم مر یس سی خت قا اق بو دو کر رف فت اش شم تو مت هر یه کی ول لی فر نو جه چه گی زی شه شن دس " +
    "کت عه وم ئی آن آم آو خا خی ده رس رت سر صد ظر عا عل فا قی گا لب مل مع مب نش نظ وض ول هد هن یز"
  ).split(" "));
  const B8_EN_WORDS = new Set((
    "a i the be to of and in that have it for not on with he as you do at this but his by from they we " +
    "say her she or an will my one all would there their what so up out if about who get which go me " +
    "when make can like time no just him know take people into year your good some could them see other " +
    "than then now look only come its over think also back after use two how our work first well way " +
    "even new want because any these give day most us is are was were has had ok yes hi hello thanks " +
    "please sorry email link file page test"
  ).split(" "));
  const B8_FA_WORDS = new Set((
    "و که از به در با این را است می من تو او ما شما آن هم یک برای تا بر شد هر خود کرد شده کند بود نه " +
    "چه اما اگر یا همه سلام خوب خوبی ممنون مرسی باشد دارد کار هست نیست چی چرا کجا کی الان بله آره " +
    "خیلی هست دیگر وقتی چون پس اینجا آنجا امروز فردا لطفا باشه"
  ).split(" "));

  // how much a text reads like its language, from 0 to 1
  function b8Score(text, lang) {
    const pairs = lang === "fa" ? B8_FA_PAIRS : B8_EN_PAIRS;
    const words = lang === "fa" ? B8_FA_WORDS : B8_EN_WORDS;
    const isLetter = lang === "fa" ? B8_FA_LETTER : B8_EN_LETTER;
    let hit = 0, all = 0;
    for (const raw of String(text || "").split(/[\s\u200C]+/)) {
      if (!raw) continue;
      const word = lang === "fa" ? raw : raw.toLowerCase();
      const clean = [...word].filter((ch) => isLetter.test(ch)).join("");
      if (!clean) continue;
      // punctuation between English letters is a Persian letter typed on English
      const broken = lang === "en" && /[a-z][;',\[\]`][a-z]/.test(word);
      const weight = Math.max(1, clean.length - 1);
      all += weight;
      if (broken) continue;
      if (words.has(clean)) { hit += weight; continue; }
      const letters = [...clean];
      for (let i = 0; i + 1 < letters.length; i++) if (pairs.has(letters[i] + letters[i + 1])) hit++;
    }
    return all ? hit / all : 0;
  }

  const B8_MAX_GUESS = 2000;

  // "fa" or "en" when the text looks typed on the wrong layout, "" otherwise
  function b8Guess(text) {
    const sample = String(text || "").slice(0, B8_MAX_GUESS);
    const { fa, en } = b8Letters(sample);
    if (fa + en < 2) return "";
    if (en >= (fa + en) * 0.75) {
      const now = b8Score(sample, "en");
      const then = b8Score(b8Convert(sample, "fa"), "fa");
      return then >= 0.45 && then - now >= 0.2 ? "fa" : "";
    }
    if (fa >= (fa + en) * 0.75) {
      const now = b8Score(sample, "fa");
      const then = b8Score(b8Convert(sample, "en"), "en");
      return then >= 0.45 && then - now >= 0.2 ? "en" : "";
    }
    return "";
  }

  /* ---------- the box being typed in ---------- */

  const B8_TEXT_TYPES = new Set(["", "text", "search"]);
  const B8_MARK = "data-b8-tdir";
  const B8_SELF = "#b8-focus-reader";

  // focus can sit inside open shadow roots; follow it down
  function b8DeepActive() {
    let el = typeof document !== "undefined" ? document.activeElement : null;
    while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
    return el;
  }

  function b8IsTextInput(el) {
    if (!el || el.disabled || el.readOnly) return false;
    if (el.tagName === "TEXTAREA") return true;
    return el.tagName === "INPUT" && B8_TEXT_TYPES.has(String(el.type || "").toLowerCase()) &&
      String(el.getAttribute("type") || "").toLowerCase() !== "password";
  }

  // the outermost element of a rich editor: where its contenteditable is set
  function b8EditingHost(node) {
    let el = node && node.nodeType === 1 ? node : node && node.parentElement;
    if (!el || !el.isContentEditable) return null;
    while (el.parentElement && el.parentElement.isContentEditable) el = el.parentElement;
    return el;
  }

  // the box the person is typing in: { kind: "field" | "rich", el } or null
  function b8ActiveField() {
    const active = b8DeepActive();
    if (active && active.closest && active.closest(B8_SELF)) return null;
    if (b8IsTextInput(active)) return { kind: "field", el: active };
    if (active && active.tagName === "INPUT") return null; // password and other kinds
    const sel = typeof window !== "undefined" && window.getSelection ? window.getSelection() : null;
    const host = b8EditingHost(sel && sel.anchorNode) || b8EditingHost(active);
    return host ? { kind: "rich", el: host } : null;
  }

  function b8FieldSelection(field) {
    if (field.kind === "field") {
      const el = field.el;
      return String(el.value || "").slice(el.selectionStart || 0, el.selectionEnd || 0);
    }
    const sel = window.getSelection();
    return sel ? sel.toString() : "";
  }

  /* ---------- converting inside a box ----------
     The text goes in through the browser's own insert command, so the
     site sees normal typing and Ctrl+Z brings the old text back. With
     nothing selected, the line before the caret is converted. */

  function b8InsertInField(el, start, end, text) {
    el.focus();
    el.setSelectionRange(start, end);
    let ok = false;
    try { ok = document.execCommand("insertText", false, text); } catch (e) { ok = false; }
    if (!ok || el.value.slice(start, start + text.length) !== text) {
      el.setRangeText(text, start, end, "end");
      el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertReplacementText", data: text }));
    }
    // the new text stays selected, so a second press converts it back
    el.setSelectionRange(start, start + text.length);
  }

  function b8ConvertField(field, forced) {
    const rect = field.el.getBoundingClientRect();
    if (field.kind === "field") {
      const el = field.el;
      const value = String(el.value || "");
      let start = el.selectionStart || 0;
      let end = el.selectionEnd || 0;
      if (start === end) start = value.lastIndexOf("\n", end - 1) + 1;
      const part = value.slice(start, end);
      const to = forced || b8TargetOf(part);
      if (!to) return { done: false, rect };
      const out = b8Convert(part, to);
      if (out === part) return { done: false, rect };
      b8InsertInField(el, start, end, out);
      return { done: true, rect, to };
    }

    const sel = window.getSelection();
    if (!sel) return { done: false, rect };
    if (sel.isCollapsed && sel.modify) sel.modify("extend", "backward", "lineboundary");
    const part = sel.toString();
    const to = forced || b8TargetOf(part);
    if (!to) return { done: false, rect };
    const out = b8Convert(part, to);
    if (out === part) return { done: false, rect };
    let ok = false;
    try { ok = document.execCommand("insertText", false, out); } catch (e) { ok = false; }
    if (!ok && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(document.createTextNode(out));
      sel.collapseToEnd();
      field.el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertReplacementText", data: out }));
    }
    return { done: true, rect, to };
  }

  /* ---------- writing direction of a box ----------
     What the box had is written on it in data-b8-tdir, and put back
     exactly: the dir attribute, the inline text-align and whether a
     style attribute existed at all. */

  const B8_FA_STRONG = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
  const B8_LTR_STRONG = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF]/;
  // boxes the person put back by hand; the automatic mode leaves them alone
  const b8Released = new WeakSet();
  const b8Touched = new Set();

  function b8FirstStrong(text) {
    for (const ch of String(text || "").slice(0, 400)) {
      if (B8_FA_STRONG.test(ch)) return "rtl";
      if (B8_LTR_STRONG.test(ch)) return "ltr";
    }
    return "";
  }

  function b8FieldText(field) {
    return field.kind === "field" ? String(field.el.value || "") : String(field.el.textContent || "");
  }

  function b8SetDir(el, dir, how) {
    const saved = {
      d: el.hasAttribute("dir") ? el.getAttribute("dir") : null,
      a: el.style.getPropertyValue("text-align"),
      p: el.style.getPropertyPriority("text-align"),
      s: el.hasAttribute("style"),
      r: el.getAttribute("style"),
      m: how
    };
    el.setAttribute("dir", dir);
    el.style.setProperty("text-align", "start");
    // what the style read right after the change: if it still reads so on
    // restore, the original attribute goes back character for character
    saved.n = el.getAttribute("style");
    el.setAttribute(B8_MARK, JSON.stringify(saved));
    b8Touched.add(el);
  }

  function b8RestoreDir(el) {
    let saved = null;
    try { saved = JSON.parse(el.getAttribute(B8_MARK) || "null"); } catch (e) { saved = null; }
    el.removeAttribute(B8_MARK);
    b8Touched.delete(el);
    if (!saved) return;
    if (saved.d === null) el.removeAttribute("dir"); else el.setAttribute("dir", saved.d);
    if (el.getAttribute("style") === saved.n) {
      if (saved.r === null) el.removeAttribute("style"); else el.setAttribute("style", saved.r);
      return;
    }
    if (saved.a) el.style.setProperty("text-align", saved.a, saved.p || "");
    else el.style.removeProperty("text-align");
    if (!saved.s && !el.getAttribute("style")) el.removeAttribute("style");
  }

  // the shortcut: flip the box to the other direction, or put it back
  function b8FlipDirection(field) {
    const el = field.el;
    if (el.hasAttribute(B8_MARK)) { b8RestoreDir(el); b8Released.add(el); return "restored"; }
    const now = getComputedStyle(el).direction === "rtl" ? "rtl" : "ltr";
    b8SetDir(el, now === "rtl" ? "ltr" : "rtl", "key");
    b8Released.delete(el);
    return "set";
  }

  // the automatic mode: a box whose text starts in Persian follows its text
  function b8AutoDirection(field) {
    const el = field.el;
    if (el.hasAttribute(B8_MARK) || b8Released.has(el)) return false;
    if (b8FirstStrong(b8FieldText(field)) !== "rtl") return false;
    if (getComputedStyle(el).direction === "rtl") return false;
    b8SetDir(el, "auto", "auto");
    return true;
  }

  // all boxes, or only those set one way ("auto" or "key")
  function b8RestoreAll(how) {
    const all = new Set(b8Touched);
    if (typeof document !== "undefined") for (const el of document.querySelectorAll(`[${B8_MARK}]`)) all.add(el);
    for (const el of all) {
      let saved = null;
      try { saved = JSON.parse(el.getAttribute(B8_MARK) || "null"); } catch (e) { saved = null; }
      if (!how || !saved || saved.m === how) b8RestoreDir(el);
    }
  }

  B8_ROOT.__b8Type = Object.freeze({
    convert: b8Convert,
    targetOf: b8TargetOf,
    guess: b8Guess,
    score: b8Score,
    activeField: b8ActiveField,
    fieldSelection: b8FieldSelection,
    convertField: b8ConvertField,
    isTextInput: b8IsTextInput,
    editingHost: b8EditingHost,
    firstStrong: b8FirstStrong,
    flipDirection: b8FlipDirection,
    autoDirection: b8AutoDirection,
    restoreAll: b8RestoreAll
  });
})();
