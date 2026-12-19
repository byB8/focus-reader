/*
 * Focus Reader — Copyright © 2026 Behnam Azimi (byB8)
 *
 * Licensed under the Sustainable Use License 1.0 — see LICENSE.
 * The name "Focus Reader", the byB8 and B8hnam names, and the logo and icon
 * files are not covered by the license — see TRADEMARK.md.
 *
 * SPDX-License-Identifier: SUL-1.0
 */

/* Focus Reader — automatic writing direction · byB8 · https://by.b8hnam.com/builds/focus-reader/
   Registered by the background page only while the writing direction switch
   and its automatic option are both on; otherwise this file is never loaded.
   One passive input listener: a text box whose text starts in Persian turns
   right to left by itself. Turning either switch off removes the listener
   and puts back the boxes it turned. */

(() => {
  "use strict";
  const api = window.__b8Type;
  if (!api || window.__b8TypeAuto) return;
  window.__b8TypeAuto = true;

  function b8OnInput(event) {
    const target = event.composedPath ? event.composedPath()[0] : event.target;
    if (!target || target.nodeType !== 1) return;
    let field = null;
    if (api.isTextInput(target)) field = { kind: "field", el: target };
    else if (target.tagName !== "INPUT") {
      const host = api.editingHost(target);
      if (host) field = { kind: "rich", el: host };
    }
    if (field) api.autoDirection(field);
  }

  document.addEventListener("input", b8OnInput, { capture: true, passive: true });

  function b8Stop() {
    document.removeEventListener("input", b8OnInput, { capture: true });
    window.__b8TypeAuto = false;
    api.restoreAll("auto");
  }

  try {
    chrome.storage.onChanged.addListener(function b8Watch(changes, area) {
      if (area !== "sync") return;
      const off = (changes.b8TypeDir && !changes.b8TypeDir.newValue) ||
        (changes.b8TypeDirAuto && !changes.b8TypeDirAuto.newValue);
      if (!off) return;
      chrome.storage.onChanged.removeListener(b8Watch);
      b8Stop();
    });
  } catch (e) { /* the extension was reloaded */ }
})();
