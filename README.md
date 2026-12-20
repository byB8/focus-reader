# Focus Reader

Open any selected text in a clean reading panel — right-to-left and left-to-right, dark mode, editing, translation, AI actions, and saved snippets.

A Chrome extension in plain JavaScript. No build step, no framework, no bundler, no server.

Built byB8 · [by.b8hnam.com](https://by.b8hnam.com/) · [فارسی](README.fa.md)

[![Stars](https://img.shields.io/github/stars/byB8/focus-reader?style=flat&color=2174B0&labelColor=411530)](https://github.com/byB8/focus-reader/stargazers)
[![Latest release](https://img.shields.io/github/v/release/byB8/focus-reader?style=flat&color=2174B0&labelColor=411530)](https://github.com/byB8/focus-reader/releases/latest)
[![License](https://img.shields.io/badge/license-SUL--1.0-2174B0?style=flat&labelColor=411530)](LICENSE)

![Focus Reader settings](docs/media/settings.png)

https://github.com/user-attachments/assets/797e61bd-945e-49c3-a3f2-b2ff4a473d1b

**In the video:** three ways to open the panel · multiple windows and the dock · translation in place · bring-your-own-key AI actions · saved texts · side panel · reading style

---

## About this project

Focus Reader is complete. New versions ship when a feature earns its place or a fix is needed; there is no release schedule.

- Bugs and ideas go to [Issues](../../issues). [CONTRIBUTING.md](CONTRIBUTING.md) explains what makes a useful report. Pull requests are not accepted.
- Security reports go through private vulnerability reporting. See [SECURITY.md](SECURITY.md).

---

## Install

### From source (unpacked)

1. Download the source, or the `.zip` from the [latest release](../../releases/latest).
2. Unzip it somewhere permanent — for example `C:\Users\<you>\ChromeExtensions\focus-reader`. Chrome reads the extension from that path every time; if the folder moves, the extension stops working.
3. Open `chrome://extensions`.
4. Turn on **Developer mode**.
5. Click **Load unpacked** and pick the folder containing `manifest.json` (that is `src/` if you cloned the repository, or the unzipped folder if you took a release).
6. Pin the icon to the toolbar.

Requires Chrome 116 or newer. Chrome 138+ additionally enables the on-device translation engine.

### From the Chrome Web Store

Not in the Chrome Web Store yet. Install from source as above.

---

## Three ways to open the panel

Each one can be switched off independently from the settings popup:

| Trigger | Behaviour |
| --- | --- |
| Button near selection | A small icon button appears under the selection. |
| Keyboard shortcut | `Alt + R` opens the reader, `Alt + T` opens it already translated, `Alt + P` right-aligns the Persian text of the page, `Alt + K` fixes text typed on the wrong keyboard (on macOS, `Control + R`, `Control + T`, `Control + P` and `Control + K`). The writing direction of text boxes has no suggested key, because Chrome allows only four. Chrome also silently drops a suggested key when another extension owns it, so the settings page lists every key Chrome actually assigned under **Keyboard shortcuts** — click **Set shortcut** there to change any of them or to give the writing direction its key. |
| Right-click menu | Adds *Open in Focus Reader* and *Translate with Focus Reader* to the selection menu, plus *Right-align this text*, and, while their switches are on, *Fix wrong keyboard* (on a selection or inside a text box) and *Switch writing direction of this box* (inside a text box). |

## Inside the panel

**Windows, plural.** Every time you open the reader you get a new window — up to eight at once. Minimize, maximize, close, drag by the title bar, resize by dragging any edge or corner, double-click the title bar to maximize, `Esc` to close the front one. Every state change is animated with an iOS-style spring curve.

**The dock.** Minimized windows stack on each other in a corner, like taskbar buttons. Drag any one of them and the whole stack moves. Click a stacked window's restore button (or double-click it) to bring it back to the size and position it had.

**The page stays readable.** The window floats over the page without dimming or blurring it, so you can read both at once and keep clicking around the site. If you prefer the page dimmed, there is a switch for it in settings.

**Formatting is preserved.** Headings, bold, italics, lists, quotes, links, tables, and code blocks come across from the page. The markup is rebuilt from a strict allowlist — scripts, styles, images, iframes, and every attribute except link targets are dropped — so nothing from the source page can style or script the panel.

**Tools.** Copy · Save (with page title, address, and date) · Download as `.txt` · Read aloud · Clean up Persian text (Arabic ya/kaf, tatweel, diacritics, invisible characters, Arabic-Indic digits, hyphen-split words) · Direction · Text size · Theme · Edit (off by default) · Saved texts.

**Translation.** Three engines, tried in order, formatting preserved throughout because each text node is translated in place:

1. **Chrome's on-device engine** (Chrome 138+) — free, private, offline after the first language-pack download. Chrome's language list is limited and it needs room for the models, so it is not always available.
2. **Online translation** — free and keyless, through Google's public translate endpoint. That endpoint is *not* a documented API: it can change or stop working without notice. There is a switch for it in settings.
3. **Your own AI key**, if you configured one.

Once a text has been translated, switching between the original and any translation you already made is instant and costs no request.

**AI actions.** Connect your own API key (OpenAI, Anthropic, Google, or any OpenAI-compatible endpoint) in the settings, and the sparkle button gives you: summarize, key points, translate to Persian, translate to English, explain simply, fix grammar, and a free-form question box. Requests go from the extension's own service worker straight to the provider you chose. There is no server in the middle, because there is no server at all.

**Pin and side panel.** Pin a window and it follows you to the next page in that tab, or push it to Chrome's side panel where it stays put no matter where you browse.

**Whole-page reading.** *Read this page* pulls the main article out of the page and opens it in the panel, without ads or sidebars.

**Right-align the page's own text.** A third button next to translate sets the selected Persian text of the page itself right to left, so dots, brackets and English words fall in the right place. `Alt + P` does the same for the selection, or for the whole page when nothing is selected; pressing again puts the page back exactly as it was. Persian is told apart by counting words, not letters, so a sentence that starts and ends in English is still recognised. Fields, code, editors and pages that are already right to left are left alone. A separate switch shows the fixed text in Vazirmatn — only the Persian letters; English words keep the site's font.

Modes: *Off*, *On click* (the default: nothing runs on a page until you press the button or the key), *Automatic* (every site, except sites set to *Never*) and *Chosen sites* (only the sites on your list). The popup sets the open site to *Default*, *Automatic* or *Never*; the settings page keeps the list of automatic sites. With the smart suggestion on, the third use on one site asks once whether to make it automatic.

**Writing Persian.** Two helpers, each with its own switch and both off by default:

- *Fix text typed on the wrong keyboard.* "sghl" becomes "سلام" and "اثممخ" becomes "hello", following the Persian Standard layout (ISIRI 9147) with its shift layer and zero-width non-joiner key. A keyboard button shows next to the selection only when the text looks mistyped; `Alt + K` converts the selection, or the line before the caret. Inside text boxes and rich editors the text is replaced in place and Ctrl+Z brings it back; on the page itself the converted text is shown in the bubble with a copy button.
- *Writing direction in text boxes.* Its shortcut turns the box you are typing in (mail, chat, comments) right to left and puts it back exactly on the second press. The automatic option does it by itself when a box's text starts in Persian. Password fields are never touched.

---

## Performance

The content script is deliberately inert until you use it. On page load it attaches four passive listeners and nothing else: no DOM is created, no settings are read from storage, no font is fetched, no timers run. The panel's markup, stylesheet, and font are built on the first selection and reused afterwards. Frames smaller than 260×200 (ad slots, tracking pixels) are skipped entirely, and the scroll listener is registered only while the selection button is on screen — passively, so it can never block scrolling.

Right-aligning the page follows the same rule. `b8-direction.js` only defines functions when it loads; it runs when you press the button or the key. The automatic mode is not part of the page script at all: it is registered with Chrome only for the sites it covers, so in the default click mode no page gets an observer, a timer or a storage read. Where it does run, it skips pages that are already right to left and handles new content in one batch after the page settles.

The writing helpers do the same. `b8-typing.js` only defines functions when it loads; with their switches off nothing of them runs. The automatic writing direction is registered with Chrome only while it is switched on, and then adds one passive input listener.

## Privacy

No servers, no analytics, no tracking, no accounts. The only network requests are translation, the online voice, the one-time download of the offline Persian voice if you turn it on, and the AI calls you explicitly configure and trigger. Full details in [PRIVACY.md](PRIVACY.md).

## Language

The interface follows Chrome's UI language; English and Persian are bundled in `src/_locales/`. Text direction inside the panel is detected per text, so mixed Persian/English browsing works without switching anything.

---

## Repository layout

```
src/                  the extension itself — this folder is what Chrome loads
  manifest.json       Manifest V3
  background.js       service worker: menus, shortcuts, AI and translation requests
  content.js          the panel, windows, dock, tools — everything on the page
  b8-direction.js     right-aligning the page's own Persian text, and putting it back
  b8-dir-auto.js      starts the automatic mode on the sites it is registered for
  b8-typing.js        fixing text typed on the wrong keyboard; writing direction of text boxes
  b8-type-auto.js     the automatic writing direction, registered only while it is on
  palette.js          accent colour generation
  popup.*             settings page (also used as the options page)
  sidepanel.*         Chrome side-panel view
  _locales/           en, fa
  fonts/              Vazirmatn (OFL 1.1)
  voice/              offline Persian voice: engine, voice settings, ONNX Runtime Web, licenses
  icons/              16 / 32 / 48 / 128
docs/store-listing.md Chrome Web Store copy
PRIVACY.md            privacy policy
CHANGELOG.md          version history
TRADEMARK.md          what the license does not cover
```

There is no build step. Edit a file in `src/`, reload the extension on `chrome://extensions`, done.

## License

[Sustainable Use License 1.0](LICENSE). Use and modify Focus Reader for personal use or inside your own organization, and share it free of charge for non-commercial purposes. Selling it, or offering it as a paid service, is not permitted. Versions 1.8.0 to 1.9.3 remain under the GPL-3.0-or-later as released.

The name "Focus Reader", the byB8 and B8hnam names, and the logo and icon files are not licensed — see [TRADEMARK.md](TRADEMARK.md).

Copyright © 2026 Behnam Azimi (byB8)

Vazirmatn by Saber Rastikerdar, SIL Open Font License 1.1 — see `src/fonts/VAZIRMATN-OFL.txt`. It is bundled unmodified and stays under its own license.

The offline Persian voice uses third-party parts, each under its own license — see `src/voice/NOTICE.txt`:

- **ONNX Runtime Web 1.31.1** by Microsoft, MIT — `src/voice/ort/LICENSE.txt` and `src/voice/ort/ThirdPartyNotices.txt`. Bundled unmodified.
- **Mana Persian Piper** voice model, MIT — `src/voice/MANA-PIPER-MIT.txt`. Converted to half-precision weight storage. Trained on Mana-TTS (CC0-1.0) from a base checkpoint whose voice data source is not declared.
- **Negara v7.1** pronunciation model and its exception rules, Apache-2.0 — `src/voice/G2P-APACHE-2.0.txt`. Exported to ONNX and quantized to 8-bit.

The two models are not in the package. They are downloaded once, only after you agree, from this repository's release page, and checked against the SHA-256 values in `src/voice/b8-voice-fa.json`.

---

## Support

If Focus Reader is part of your day, a [star on GitHub](https://github.com/byB8/focus-reader) is the way to say so. With no analytics, it is the only signal that reaches byB8.
