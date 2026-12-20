/*
 * Focus Reader — Copyright © 2026 Behnam Azimi (byB8)
 *
 * Licensed under the Sustainable Use License 1.0 — see LICENSE.
 * The name "Focus Reader", the byB8 and B8hnam names, and the logo and icon
 * files are not covered by the license — see TRADEMARK.md.
 *
 * SPDX-License-Identifier: SUL-1.0
 */

/* Focus Reader — automatic page direction · byB8 · https://by.b8hnam.com/builds/focus-reader/
   Registered by the background page only for the sites the automatic mode
   covers; on every other site this file is never loaded. */

(() => {
  "use strict";
  if (!window.__b8Dir) return;
  try {
    chrome.storage.sync.get({ b8DirFont: true }, (values) => {
      if (chrome.runtime.lastError) return;
      window.__b8Dir.startAuto(!!values.b8DirFont);
    });
  } catch (e) { /* the extension was reloaded */ }
})();
