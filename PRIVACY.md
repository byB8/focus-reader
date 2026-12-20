# Privacy Policy — Focus Reader

Last updated: December 20, 2026

## Short version

Focus Reader collects and sells nothing, and the developer runs no server. Text leaves your browser only for features that need the network and that you use: online translation, the online voice, and AI requests with your own key.

## What the extension handles

- **Selected text.** When you trigger the panel, the extension reads the text you selected on the page and displays it. It is held in memory only and disappears when you close the panel.
- **Texts you save.** If you press the save button, the text (with its formatting), the page title, the page address, and the date are stored locally in your browser through `chrome.storage.local` — on disk in your own Chrome profile, never uploaded. You can delete any item, or all of them, from inside the panel.
- **Pinned windows and the side panel.** Their contents are held in `chrome.storage.session`, which Chrome clears when the browser closes, and are deleted as soon as the tab is closed. They never leave the device.
- **Read aloud.** Your system's voices are used by default and involve no network. If you switch on the online voice, the text can be sent to an online voice: a remote voice offered by Chrome, or Google's public text-to-speech endpoint, with the same caveat as online translation. If you turn on the offline Persian voice, its voice files are downloaded once from the Focus Reader release page on GitHub, only after you agree; no text is sent with that download, and from then on Persian is spoken on your computer with no network. The files are kept in the extension's own storage until you delete them from settings.
- **Right-aligning page text.** When you press the third button or its key, or on sites where you turned on the automatic mode, the extension looks at the text of the page's paragraphs only to tell whether they are Persian, and changes their direction and, if you chose it, their font. The text is not kept, stored or sent anywhere. The lists of automatic and never sites, and a small count of uses per site for the one-time suggestion, are stored locally through `chrome.storage.local` as site names only (for example `github.com`) — never full addresses — and are not synced.
- **Writing Persian (off until you switch it on).** To fix text typed on the wrong keyboard, the extension reads only the text you selected, or the line before the caret in the box you are typing in, converts it on your computer and puts it back in its place or shows it in the bubble. For the writing direction, it reads the start of the text box you are in only to tell whether it begins in Persian, and changes that box's direction. Password fields are never read or changed. No text is kept, stored or sent anywhere; only the three switches are saved, with your other settings.
- **Your settings.** Which triggers are enabled, the theme, the font, the text size, and the line spacing are stored through `chrome.storage.sync`, which means Chrome may sync them to your other signed-in devices. That syncing is handled by Chrome itself, not by the developer.
- **AI requests (optional, off until you set it up).** If you enter an API key, the text currently shown in the panel and your chosen instruction are sent directly from your browser to the provider you selected — OpenAI, Anthropic, Google, or a custom endpoint you typed in. The developer operates no server and never receives that text. Your API key is stored locally through `chrome.storage.local` and is sent only to that provider. What the provider does with the text is governed by that provider's own policy. Leave the key empty and no request is ever made.
- **Translation.** Chrome's built-in on-device engine is tried first; when it runs, the text never leaves your machine. If it is unavailable and the online-translation switch is on (it is on by default), the text of the panel is sent to Google's public translate endpoint to be translated. No account, no key, and no identifier of yours is attached — but the text does leave your browser in that case. Turn the switch off in settings if you would rather it never did.

## What the extension does not do

- No servers of ours, no analytics, no tracking, no advertising.
- No network requests except online translation, the online voice, the one-time download of the offline Persian voice, and the AI calls you trigger with your own key. The bundled font ships inside the extension.
- Page content is never read or logged unless you open the panel, press one of the extension's buttons or keys, or have turned on one of the automatic modes. Right-aligning the page and the writing helpers never store or send any text.
- Nothing is shared with the developer or with any third party.

## Permissions and why they are needed

- `<all_urls>` / host permissions — the panel must be able to read your selection on whatever site you are reading. Nothing is read until you use one of its buttons, keys or menu items, or turn on one of the automatic modes.
- `contextMenus` — adds the right-click entry.
- `storage` — saves your settings and your saved texts, locally.
- `scripting`, `activeTab` — lets the panel work on tabs that were already open when the extension was installed or updated, and registers the automatic right-align mode only for the sites it covers and the automatic writing direction only while it is on.
- `sidePanel` — shows the reader in Chrome's side panel.
- `tts` — reads text aloud with your system's voices.
- `offscreen` — plays the optional online voice and runs the offline Persian voice.

## Contact

Questions about this policy: open an issue at https://github.com/byB8/focus-reader/issues

Website: https://by.b8hnam.com/builds/focus-reader/
byB8 — https://by.b8hnam.com/
