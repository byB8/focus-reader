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
 *  Focus Reader — page text direction
 *  byB8 · https://by.b8hnam.com/builds/focus-reader/
 *
 *  Sets Persian blocks of the page itself right to left.
 *  Loading this file only defines functions: nothing runs, no
 *  listener, observer, timer or storage read is added, until a
 *  button, a shortcut or the automatic mode calls into it.
 *
 *  Every change is recorded on the element itself in data-b8-dir,
 *  so pressing again puts back exactly what the page had.
 *  Text is only read here to tell its direction; nothing is kept,
 *  stored or sent anywhere.
 *  ============================================================ */

(() => {
  "use strict";
  if (window.__b8Dir) return;

  const B8_MARK = "data-b8-dir";
  const B8_FONT_NAME = "B8 Vazirmatn Fa";
  // Arabic-script letters, Persian marks and the zero-width joiners Persian needs
  const B8_FONT_RANGE = "U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF, U+200C-200F";

  const B8_RTL_CHAR = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
  const B8_LATIN_CHAR = /[A-Za-z\u00C0-\u024F]/;

  const B8_BLOCKS = new Set([
    "P", "LI", "H1", "H2", "H3", "H4", "H5", "H6", "TD", "TH",
    "BLOCKQUOTE", "DD", "DT", "FIGCAPTION", "CAPTION", "SUMMARY"
  ]);
  const B8_LISTS = new Set(["UL", "OL"]);
  // text inside these never makes a block Persian or right to left
  const B8_SKIP_TAGS = new Set([
    "INPUT", "TEXTAREA", "SELECT", "OPTION", "BUTTON", "PRE", "CODE", "KBD", "SAMP",
    "SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "SVG", "MATH"
  ]);
  // never touched: fields, code, editors, and the reader's own windows
  const B8_SKIP = "input, textarea, select, option, button, pre, code, kbd, samp, " +
    "script, style, noscript, svg, math, [contenteditable]:not([contenteditable='false']), " +
    "#b8-focus-reader";

  const B8_MAX_BLOCKS = 4000;
  const B8_SAMPLE_CHARS = 4000;

  /* ---------- reading the direction ---------- */

  // Words, not characters, decide: a Persian sentence that starts and ends
  // with long English names still has more Persian words than English ones.
  function b8IsPersian(el) {
    const text = (el.textContent || "").slice(0, B8_SAMPLE_CHARS);
    if (!B8_RTL_CHAR.test(text)) return false;
    let rtl = 0, latin = 0;
    for (const word of text.split(/\s+/)) {
      if (!word) continue;
      if (B8_RTL_CHAR.test(word)) rtl++;
      else if (B8_LATIN_CHAR.test(word)) latin++;
    }
    return rtl > 0 && rtl >= latin;
  }

  function b8Skipped(el) {
    return !el || !el.isConnected || el.isContentEditable || !!el.closest(B8_SKIP);
  }

  function b8HasOwnText(el) {
    for (let n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && n.nodeValue.trim()) return true;
    }
    return false;
  }

  // the nearest block that holds this text: a paragraph-like element, or a
  // div that carries text directly (chat and mail apps often have no <p>)
  function b8BlockOf(node) {
    let el = node.nodeType === 1 ? node : node.parentElement;
    const body = document.body;
    while (el && el !== body && el !== document.documentElement) {
      if (B8_SKIP_TAGS.has(el.tagName.toUpperCase())) return null;
      if (B8_BLOCKS.has(el.tagName)) return el;
      if (el.tagName === "DIV" && b8HasOwnText(el)) return el;
      el = el.parentElement;
    }
    return null;
  }

  function b8PageIsRtl() {
    const root = document.documentElement;
    if ((root.getAttribute("dir") || "").toLowerCase() === "rtl") return true;
    const body = document.body;
    return !!body && getComputedStyle(body).direction === "rtl";
  }

  /* ---------- the font ---------- */

  // Loaded from bytes, like the reader's own font: a stylesheet url() would be
  // blocked by strict site policies. The unicode-range keeps Latin letters in
  // the site's own font.
  let b8FontState = 0;
  function b8EnsureFont() {
    if (b8FontState || !window.FontFace || !document.fonts) return;
    b8FontState = 1;
    for (const [weight, file] of [["400", "Vazirmatn-Regular.woff2"], ["700", "Vazirmatn-Bold.woff2"]]) {
      let url = "";
      try { url = chrome.runtime.getURL("fonts/" + file); } catch (e) { return; }
      fetch(url)
        .then((r) => r.arrayBuffer())
        .then((buffer) => {
          const face = new FontFace(B8_FONT_NAME, buffer, {
            weight, style: "normal", display: "swap", unicodeRange: B8_FONT_RANGE
          });
          return face.load().then((loaded) => document.fonts.add(loaded));
        })
        .catch(() => { /* the site's own font stays */ });
    }
  }

  /* ---------- marking and restoring ---------- */

  function b8Mark(el, font) {
    if (el.hasAttribute(B8_MARK)) return false;
    const cs = getComputedStyle(el);
    if (cs.direction === "rtl") return false;
    const style = el.style;
    const prev = {
      d: el.getAttribute("dir"),
      a: style.getPropertyValue("text-align"), ap: style.getPropertyPriority("text-align"),
      f: style.getPropertyValue("font-family"), fp: style.getPropertyPriority("font-family"),
      s: el.hasAttribute("style") ? 1 : 0, af: 0, ff: 0
    };
    el.setAttribute("dir", "rtl");
    // centred and justified text keep their own alignment
    if (cs.textAlign !== "center" && cs.textAlign !== "justify" && cs.textAlign !== "-webkit-center") {
      style.setProperty("text-align", "start", "important");
      prev.af = 1;
    }
    if (font) {
      b8EnsureFont();
      style.setProperty("font-family", `"${B8_FONT_NAME}", ${cs.fontFamily || "sans-serif"}`, "important");
      prev.ff = 1;
    }
    el.setAttribute(B8_MARK, JSON.stringify(prev));
    return true;
  }

  function b8Restore(el) {
    const raw = el.getAttribute(B8_MARK);
    el.removeAttribute(B8_MARK);
    let prev = null;
    try { prev = JSON.parse(raw); } catch (e) { prev = null; }
    if (!prev || typeof prev !== "object") { el.removeAttribute("dir"); return; }
    if (typeof prev.d === "string") el.setAttribute("dir", prev.d);
    else el.removeAttribute("dir");
    const style = el.style;
    if (prev.af) {
      if (typeof prev.a === "string" && prev.a) style.setProperty("text-align", prev.a, prev.ap === "important" ? "important" : "");
      else style.removeProperty("text-align");
    }
    if (prev.ff) {
      if (typeof prev.f === "string" && prev.f) style.setProperty("font-family", prev.f, prev.fp === "important" ? "important" : "");
      else style.removeProperty("font-family");
    }
    // an element that had no style attribute is left without one
    // reading the attribute first makes Chrome write back the emptied inline
    // style now, so it cannot reappear later as style=""
    if (!prev.s && !style.length) { el.getAttribute("style"); el.removeAttribute("style"); }
  }

  // a list follows its items once at least half of them are Persian, so the
  // bullets move to the right as well
  function b8SyncList(list, font) {
    if (!list || !B8_LISTS.has(list.tagName) || b8Skipped(list)) return;
    let items = 0, marked = 0;
    for (const child of list.children) {
      if (child.tagName !== "LI") continue;
      items++;
      if (child.hasAttribute(B8_MARK)) marked++;
    }
    const want = items > 0 && marked * 2 >= items;
    const has = list.hasAttribute(B8_MARK);
    if (want && !has) b8Mark(list, font);
    else if (!want && has) b8Restore(list);
  }

  function b8Apply(blocks, font) {
    let fixed = 0;
    const lists = new Set();
    for (const el of blocks) {
      if (b8Skipped(el) || !b8IsPersian(el)) continue;
      if (b8Mark(el, font)) fixed++;
      if (el.tagName === "LI") lists.add(el.parentElement);
    }
    for (const list of lists) b8SyncList(list, font);
    return fixed;
  }

  function b8Undo(blocks) {
    let restored = 0;
    const lists = new Set();
    for (const el of blocks) {
      if (!el.hasAttribute(B8_MARK)) continue;
      b8Restore(el);
      b8UserUndone.add(el);
      restored++;
      if (el.tagName === "LI") lists.add(el.parentElement);
    }
    for (const list of lists) b8SyncList(list, false);
    return restored;
  }

  /* ---------- collecting blocks ---------- */

  // only text that holds a right-to-left letter can make its block Persian,
  // so everything else is passed over without a style lookup
  function b8Collect(root, into, inRange) {
    if (!root) return into;
    if (root.nodeType === 3) {
      const block = b8BlockOf(root);
      if (block) into.add(block);
      return into;
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n && into.size < B8_MAX_BLOCKS; n = walker.nextNode()) {
      if (!B8_RTL_CHAR.test(n.nodeValue)) continue;
      if (inRange && !inRange.intersectsNode(n)) continue;
      const block = b8BlockOf(n);
      if (block) into.add(block);
    }
    return into;
  }

  function b8SelectionBlocks() {
    const sel = window.getSelection();
    const blocks = new Set();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return blocks;
    for (let i = 0; i < sel.rangeCount; i++) {
      const range = sel.getRangeAt(i);
      const common = range.commonAncestorContainer;
      if (common.nodeType === 3) b8Collect(common, blocks, null);
      else b8Collect(common, blocks, range);
      // a selection inside one block may hold no right-to-left letter at all
      const start = b8BlockOf(range.startContainer);
      if (start) blocks.add(start);
    }
    return blocks;
  }

  /* ---------- public calls ---------- */

  const b8UserUndone = new WeakSet();

  // the selected text: fixes its blocks, or, when all of them are already
  // fixed, puts them back
  function fixSelection(font) {
    const blocks = [...b8SelectionBlocks()].filter((el) => !b8Skipped(el));
    if (!blocks.length) return { fixed: 0, restored: 0, empty: true };
    const marked = blocks.filter((el) => el.hasAttribute(B8_MARK));
    if (marked.length && marked.length === blocks.filter(b8IsPersian).length) {
      return { fixed: 0, restored: b8Undo(marked) };
    }
    for (const el of blocks) b8UserUndone.delete(el);
    return { fixed: b8Apply(blocks, font), restored: 0 };
  }

  function b8MarkedAll() {
    return [...document.querySelectorAll(`[${B8_MARK}]`)];
  }

  // the whole page: fixes every Persian block, or puts everything back
  function togglePage(font) {
    const marked = b8MarkedAll();
    if (marked.length) {
      b8StopAuto();
      return { fixed: 0, restored: b8Undo(marked) };
    }
    if (!document.body) return { fixed: 0, restored: 0 };
    return { fixed: b8Apply(b8Collect(document.body, new Set(), null), font), restored: 0 };
  }

  function restoreAll() {
    b8StopAuto();
    return b8Undo(b8MarkedAll());
  }

  /* ---------- automatic mode ---------- */

  let b8Auto = null;

  function b8StopAuto() {
    if (!b8Auto) return;
    b8Auto.observer.disconnect();
    clearTimeout(b8Auto.timer);
    b8Auto = null;
  }

  // Runs only where the automatic mode was registered for this site. Pages
  // that are already right to left are left alone. New content is gathered
  // and handled in one batch after the page settles, never node by node.
  function startAuto(font) {
    if (b8Auto || !document.body || b8PageIsRtl()) return;
    const state = { font: !!font, pending: new Set(), full: false, timer: 0, observer: null };
    b8Auto = state;

    const scan = (root) => {
      const blocks = [...b8Collect(root, new Set(), null)].filter((el) => !b8UserUndone.has(el));
      b8Apply(blocks, state.font);
    };

    const flush = () => {
      state.timer = 0;
      if (b8Auto !== state) return;
      if (state.full) { state.full = false; state.pending.clear(); scan(document.body); return; }
      const nodes = [...state.pending];
      state.pending.clear();
      const blocks = new Set();
      for (const node of nodes) {
        if (!node.isConnected) continue;
        if (node.nodeType === 3) { if (B8_RTL_CHAR.test(node.nodeValue)) b8Collect(node, blocks, null); }
        else b8Collect(node, blocks, null);
      }
      b8Apply([...blocks].filter((el) => !b8UserUndone.has(el)), state.font);
    };

    state.observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "characterData") state.pending.add(record.target);
        else for (const node of record.addedNodes) if (node.nodeType === 1 || node.nodeType === 3) state.pending.add(node);
      }
      if (state.pending.size > 600) state.full = true;
      if (!state.timer) state.timer = setTimeout(flush, 350);
    });
    // attributes are not watched, so the marks set here never wake it
    state.observer.observe(document.body, { childList: true, subtree: true, characterData: true });

    scan(document.body);
  }

  Object.defineProperty(window, "__b8Dir", {
    value: Object.freeze({ fixSelection, togglePage, restoreAll, startAuto }),
    configurable: false, writable: false
  });
})();
