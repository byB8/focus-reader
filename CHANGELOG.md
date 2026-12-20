# Changelog

All notable changes to Focus Reader are recorded here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html). The `version` field in `src/manifest.json` is the single source of truth; every release tag must match it.

Focus Reader is complete. New versions ship when a feature earns its place or a fix is needed; there is no release schedule.

## [Unreleased]

### Changed

- The privacy policy, the store listing and the security policy say when page content is read now that buttons, keys and the automatic modes can read it, matching the website.
- The settings screenshot in the readmes shows the 2.3.0 settings page.

## [2.3.0] — 2026-12-19

### Added

- **Fix text typed on the wrong keyboard** — Persian typed with the English layout ("sghl") becomes "سلام", and English typed with the Persian layout ("اثممخ") becomes "hello". The conversion follows the Persian Standard layout (ISIRI 9147), including the shift layer, the zero-width non-joiner key and Persian digits. In a text box or a rich editor the text is replaced where it is, through the browser's own insert command, so Ctrl+Z brings the old text back and a second press converts it back; on the page itself the converted text is shown in the bubble with a copy button. A keyboard button appears next to the selection only when the text looks mistyped.
- **Shortcut** `Alt + K` (macOS `Control + K`): converts the selection, or the line before the caret when nothing is selected.
- **Writing direction in text boxes** — a shortcut (no key is suggested, because Chrome allows only four; set it on the shortcuts page) turns the text box you are typing in right to left, so mixed Persian and English stays in order, and puts it back exactly on the second press. An automatic option turns a box right to left by itself as soon as its text starts in Persian. Password fields are never read or changed.
- A **Writing Persian** section in settings, with a separate switch for each helper and the automatic option under the direction switch. All three are off by default.
- **Right-click menu items** — *Right-align this text* on a selection, *Fix wrong keyboard* on a selection or inside a text box, and *Switch writing direction of this box* inside a text box. Each shows only while its own feature is on.
- Pressing `Alt + K` or the writing direction key while its switch is off says so in a small bubble and where to turn it on, instead of doing nothing; `Alt + K` with nothing selected explains how to use it.

### Changed

- With the switches off, pages get nothing new: `b8-typing.js` only defines functions until a button or a key is used. The automatic writing direction is registered with Chrome only while its switches are on, adds one passive input listener, and removes it and puts the boxes back when switched off.
- The privacy policy describes how selected text and text boxes are read for these helpers. No new permission is added.
- The settings page lists every shortcut in one **Keyboard shortcuts** section, with the keys Chrome actually assigned and one button to change them, in place of the two separate buttons and the key lines under each switch.
- The two columns of the settings page are balanced: reading style, panel, ways to open the window and shortcuts on the left; page text direction, writing Persian and the AI connection on the right.
- The store listing and the readmes describe the writing helpers and `Alt + K`.
- The *Keyboard shortcut* switch now covers only the reader's own keys (`Alt + R`, `Alt + T`); the other keys follow their own feature's switch.
- The help text of the keyboard fix says plainly what it is for and how to use it.

### Fixed

- In tabs that were open before the extension was updated or reloaded, the old cut-off copy of the page script no longer keeps the new one out, so the keys and menu items work there without reloading the tab, and the old copy's buttons are taken off the page.

## [2.2.0] — 2026-12-19

### Added

- **Right-align the page's own text** — a third button next to translate sets the selected Persian text of the page right to left, so dots, brackets and English words fall in place. Pressing it again on the same text puts the page back exactly as it was. Lists follow their items so the bullets move too; centred and justified text keep their alignment; fields, code, editors and pages that are already right to left are left alone. Persian is detected by counting words, not letters, so sentences that start or end with long English words are recognised.
- **Shortcut** `Alt + P` (macOS `Control + P`): right-aligns the selection, or the whole page when nothing is selected, and puts it back on the second press. It is shown on the settings page with the other keys.
- **Page text direction settings** — mode *Off*, *On click* (default), *Automatic* or *Chosen sites*; a switch for the button in the bubble; a separate switch for the Vazirmatn font on the fixed text, limited to Persian letters so English words keep the site's font; and a smart suggestion that, after three uses on one site, asks once whether to make it automatic.
- **Per-site choice** in the popup (*Default*, *Automatic*, *Never*) that takes effect on the open page at once, and a list of automatic sites with add and remove on the settings page. Sites are stored locally as names only.

### Changed

- In the default click mode pages get nothing new: `b8-direction.js` only defines functions until the button or the key is used. The automatic mode is registered with Chrome only for the sites it covers, watches new content in batches, and stops when the page is put back or the site is set to never.
- On the settings page the right column now reads: page text direction, ways to open the window, AI connection.
- The privacy policy describes how page text is read for right-aligning and what is stored for it. No new permission is added.

### Fixed

- In the popup, the four direction modes no longer squeeze into the space beside their label: in this section the label sits above and the buttons take the full width, so *Chosen sites* stays on one line.
- The store listing names `Alt + P` and describes the right-align feature.

## [2.1.0] — 2026-12-18

### Added

- **Offline Persian voice** — Read aloud can speak Persian on your own computer, with no internet and no system voice. Turn it on in settings; the voice (about 41 MB) downloads once, only after you agree, and every file is checked against a fixed SHA-256 before it is kept. It can be deleted from the same row.
- The voice runs only in the extension's background audio page and only while Persian is being read. Nothing is added to web pages, and the page script does not grow. Each sentence is spoken in one breath, with commas read as natural pauses instead of separate pieces; the first words are prepared on their own so speech starts sooner; the next sentence is prepared while the current one plays, and the memory is released when reading stops. The voice uses a calm, steady style by default.
- **Third-party notices** for the voice: ONNX Runtime Web 1.31.1 (MIT), Mana Persian Piper (MIT) and Negara v7.1 (Apache-2.0), in `src/voice/`.

### Changed

- Extension pages allow WebAssembly (`'wasm-unsafe-eval'`), which the offline voice needs. Remote code stays blocked.
- The privacy policy describes the one-time voice download.
- Messages that start or delete the voice download are accepted only from the extension's own pages, and the background audio page ignores messages from web-page scripts.

## [2.0.2] — 2026-12-15

### Fixed

- **Light theme surfaces** — buttons, option rows and fields use a soft tinted background with a fine edge, matching how the dark theme sets them apart; the darker field edge from 2.0.1 is gone.

## [2.0.1] — 2026-12-15

### Fixed

- **Settings fields in the light theme** — text fields, menus and option groups now have a visible edge and a solid background, so they stand out from the page.

### Changed

- **Persian interface text** uses the plain style: no linking ی after a word ending in ه, and «تاکیدی» instead of «تأکیدی».

## [2.0.0] — 2026-12-15

### Changed

- **License** — Focus Reader is now under the [Sustainable Use License 1.0](LICENSE): free to use and modify for personal use or inside your own organization, and to share free of charge for non-commercial purposes; selling it or offering it as a paid service is not permitted. Versions 1.8.0 to 1.9.3 remain under the GPL-3.0-or-later as released. The name, the byB8 and B8hnam names, and the icons stay outside the license ([TRADEMARK.md](TRADEMARK.md)).
- **Contributions** — ideas and bug reports are welcome as issues; pull requests are not accepted.
- **Reading aloud** — the voice now plays in the extension instead of the page. System voices are spoken in short pieces through Chrome's speech engine, so long texts no longer cut off or stall, and only one voice plays at a time. The online voice plays in a hidden extension page, where a site's media rules cannot block it, and starts after the first sentence instead of after the whole text has downloaded. Two permissions are added for this: `tts` and `offscreen`.
- **Default AI models** — `gpt-6-luna`, `claude-sonnet-5-5` and `gemini-3.8-flash`. A model typed in the settings still takes priority. OpenAI-compatible requests no longer send a temperature.
- **Signature** — the byB8 signature in the popup and the side panel links to [by.b8hnam.com](https://by.b8hnam.com/); the console badge uses the byB8 blue.
- **Website** — moved to [by.b8hnam.com/builds/focus-reader](https://by.b8hnam.com/builds/focus-reader/); `homepage_url` in the manifest follows it.
- **Documentation** — the README, CONTRIBUTING, privacy policy and store copy now match the new license, the issues-only contribution model and the current permissions.
- **Voices that leave the device** — a remote system voice, which sends the text to its provider, is now used only when the online voice is switched on. By default, reading aloud stays on the device.
- **Custom AI addresses** must use https. Plain http is accepted only for this computer and the local network, so the API key never crosses the internet unencrypted.
- **Reader windows** use a closed shadow root, so page scripts cannot reach into them.
- **Keyboard shortcuts** — the reader opens with `Alt + R` instead of `Ctrl + B`, which took bold away from Gmail, Google Docs and other editors; translation stays on `Alt + T`. On macOS both use Control (`Control + R`, `Control + T`) instead of Command and Option. Chrome keeps the keys an existing installation already has, so after updating, check them on the settings page or at `chrome://extensions/shortcuts`.

### Fixed

- **Reading aloud started twice** when the voice list loaded late.
- **Arabic and Hebrew text were read as Persian.** Each now gets its own language, and Persian is no longer sent to the online voice, which has none.
- **Failed reading stopped without a word.** It now says why.
- **The side panel wiped a translation** by reloading every 4 seconds. It now reloads only when new text arrives, the tab changes, or the browser window gains focus.
- **The side panel sometimes did not open**, because it was asked to open after the click no longer counted as a user action.
- **Clean-up damaged Arabic text** — the Persian-only fixes (Arabic yeh and kaf, Arabic-Indic digits, diacritics) now run only on Persian text.
- **Pinned windows opened twice on single-page sites.**
- **Languages were out of step after an AI result** — an AI translation now joins the other languages, and any other AI result becomes the text that later translations start from. Reset clears the stored languages too.
- **Escape closed a window while you were typing on the page.** It now closes only the window that has the keyboard focus.
- **The window limit could close a pinned window.** Pinned windows are never closed to make room.
- **Errors in the extension's error list** — the shortcuts and the right-click menu no longer fail when the active window has no real tab (developer tools, the PDF viewer), and rebuilding the right-click menu no longer reports a duplicate item.

## [1.9.3] — 2026-08-08

### Added

- **A quiet footer on the settings page** — source code, problem reports, privacy policy, and the version number, in caption-sized muted type as the last thing on the page. The version is read from the manifest, so it never needs updating by hand. Nothing here interrupts anyone: the reader window, which is where people are actually working, gains nothing at all.

### Changed

- **The byB8 signature points at the site root again** — in the reader window's footer and in the console badge. That signature is the author's mark, not a link to this product, so it belongs on the studio's front page. `homepage_url` in the manifest, the privacy notice and the store listing still point at `by.b8hnam.com/focus-reader/`, which is the extension's own page.

## [1.9.2] — 2026-08-08

### Fixed

- **Download did nothing after the extension was updated** — a page that stayed open across an extension reload keeps a copy of the content script that Chrome has already detached. The temporary link used for downloads belongs to that detached world, so Chrome dropped the download without a word while the panel still reported success. Downloads now check for this and say the page needs reloading, and a window opened on such a page says so as soon as it appears, rather than failing quietly one tool at a time.
- **Download did nothing at all** — the *Download* tool and the library's plain-text export reported success while Chrome started no download and logged no error. The temporary link they build pointed at a blob address, and a blob minted inside a content script can come back owned by the extension's origin rather than the page's; Chrome ignores the `download` attribute on a cross-origin address and treats the click as a navigation instead, which a page is not permitted to make to an extension URL, so the click quietly went nowhere. The address is now checked, and a `data:` URL — which `download` always honours — is used when the blob comes back cross-origin. The link is also created inside the extension's shadow root now, and the click is checked: sites that capture every anchor click for their own router and call `preventDefault()` on it — techcrunch.com among them — cancelled the download silently, so the click is retried with an event that cannot leave the shadow root, where no page listener is offered the chance to cancel it. If a download is still refused, the panel says so instead of reporting a file that was never written.

## [1.9.1] — 2026-08-08

### Changed

- **Brand name capitalisation** — the author name is written `B8hnam` everywhere it appears as a name: the copyright lines in the READMEs and in every source file header, and the trademark clause. Domain names and the GitHub handle stay lowercase, as they must.

- **Toolbar popup order** — the three actions (*Read this page*, *Saved texts*, *Open side panel*) now sit at the top of the popup instead of the bottom, with *Dim the page behind* directly beneath them, and the three "how to open the panel" switches — set once and rarely touched again — moved to the end. The controls themselves are unchanged.
- **Extension website** — the `byB8` signature in the popup, the side panel and the reader window, along with `homepage_url` in the manifest and the address in the privacy notice and store listing, now point at `https://by.b8hnam.com/focus-reader/` rather than the site root. The author and brand links in the README and `TRADEMARK.md` still point at the root, which is where they belong.
- **Options page** — the three actions are hidden here. They act on the page underneath the popup, and the options tab has no page underneath it, so they had nothing to do; *Dim the page behind* returns to the panel settings where it started. The remaining four sections are split across the two columns by height (reading style and panel on one side, AI connection and how-to-open on the other) rather than one short column beside one very long one, which roughly halves the height of the page.

### Fixed

- Options page: the accent wash stopped where the content stopped, leaving a hard horizontal edge across the lower half of the window. The wash moved from `<body>` to `<html>` with fixed attachment, so it covers the whole window as one even gradient at any height, and the sheet is now centred on both axes instead of sitting against the top.
- Content script: `Uncaught (in promise) Error: Extension context invalidated`. Reloading, updating or removing the extension detaches its context from pages that are already open, while the content script keeps running in them; every later `chrome.*` call then throws. `chrome.i18n` is reached from async paths, so the throw surfaced as an unhandled rejection. All `chrome.i18n` and `chrome.runtime.getURL` calls are now guarded, labels already fetched are cached so open windows keep their wording, and a settings read that can't reach storage falls back to the defaults instead of leaving the panel waiting.

## [1.9.0] — 2026-08-07

### Added

- **Resizable windows** — every edge and corner of a normal (non-maximized, non-minimized) window can now be dragged to resize it, the same as any native OS window. Works together with the existing drag-to-move, maximize, and minimize; resized dimensions are what "restore" returns to after maximizing, and what a pinned window remembers across pages.
- **Themed scrollbars** — scrollbars in the settings popup, the side panel, and the reader window now follow the current accent colour and theme instead of the browser's default grey, matching the site.

### Fixed

- Dark mode: the "Translate into" language list (and other `<select>` dropdowns) showed unreadable light-grey-on-white options because only the closed box was themed, not the open list. Options are now explicitly themed to match dark/light mode.
- Background worker: `Unchecked runtime.lastError: Cannot create item with duplicate id b8-open`. `onInstalled`, `onStartup`, and the settings-change listener could each trigger a menu rebuild; if two rebuilds overlapped, a `create()` from one call landed before the other's `removeAll()` finished, producing the duplicate-id error. Rebuilds are now chained so only one runs at a time.

## [1.8.0] — 2026-08-07

First public release. Earlier versions were private builds used by the author and were never distributed; there is no changelog for them.

### Added

- **Reading panel** — opens the selected text in a floating window, with automatic right-to-left / left-to-right detection per text.
- **Three independent triggers** — a button beside the selection, the `Ctrl+B` / `Alt+T` shortcuts, and a right-click menu entry. Each can be switched off separately.
- **Multiple windows** — up to eight at once, with minimize, maximize, close, drag, double-click-to-maximize and `Esc`, all animated with an iOS-style spring curve.
- **Dock** — minimized windows stack in a corner like taskbar buttons; dragging one moves the whole stack.
- **Formatting preserved** — headings, bold, italics, lists, quotes, links, tables and code blocks are rebuilt from the page through a strict allowlist that drops scripts, styles, images, iframes and all attributes except link targets.
- **Translation** — Chrome's on-device engine (Chrome 138+) first, then a keyless online fallback, then your own AI key. Each text node is translated in place so formatting survives. Translations are cached per text, so switching between original and translation costs no request.
- **Inline translation bubble** — a globe in the selection bar translates in place without opening a window; one click turns the bubble into a full window.
- **AI actions** — bring your own key (OpenAI, Anthropic, Google, or any OpenAI-compatible endpoint) for summarize, key points, translate to Persian, translate to English, explain simply, fix grammar, and free-form questions. Requests go straight from the service worker to the chosen provider.
- **Tools** — copy, save, download as `.txt`, read aloud, Persian text clean-up, manual direction flip, text size, and theme.
- **Saved texts** — items keep their formatting along with the page title, address and date, in `chrome.storage.local`, with a bulk plain-text export.
- **Edit mode** — off by default; enables bold, italic, underline, undo and restore-original.
- **Pin and side panel** — a pinned window follows the tab to the next page; the side panel keeps the text regardless of navigation.
- **Whole-page reading** — extracts the main article from the page and opens it without ads or sidebars.
- **Accent colours** — the brand pair (`#411530` / `#FF3000`), Moss, and a random accent that stays inside a readable lightness and saturation band.
- **Themes** — light, dark, and follow-system.
- **Bilingual interface** — English and Persian via `_locales/`, following Chrome's UI language.
- **Bundled Vazirmatn font**, shipped with its OFL 1.1 licence; no network fetch.

### Notes

- Requires Chrome 116 or newer; the on-device translation engine needs Chrome 138 or newer.
- The content script stays inert until first use — four passive listeners on page load and nothing else.
- No servers, no analytics, no accounts. See `PRIVACY.md`.

[Unreleased]: https://github.com/byB8/focus-reader/compare/v2.3.0...HEAD
[2.3.0]: https://github.com/byB8/focus-reader/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/byB8/focus-reader/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/byB8/focus-reader/compare/v2.0.2...v2.1.0
[2.0.2]: https://github.com/byB8/focus-reader/compare/v2.0.1...v2.0.2
[2.0.1]: https://github.com/byB8/focus-reader/compare/v2.0.0...v2.0.1
[2.0.0]: https://github.com/byB8/focus-reader/compare/v1.9.3...v2.0.0
[1.9.3]: https://github.com/byB8/focus-reader/compare/v1.9.2...v1.9.3
[1.9.2]: https://github.com/byB8/focus-reader/compare/v1.9.1...v1.9.2
[1.9.1]: https://github.com/byB8/focus-reader/compare/v1.9.0...v1.9.1
[1.9.0]: https://github.com/byB8/focus-reader/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/byB8/focus-reader/releases/tag/v1.8.0
