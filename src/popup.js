/*
 * Focus Reader — Copyright © 2026 Behnam Azimi (byB8)
 *
 * Licensed under the Sustainable Use License 1.0 — see LICENSE.
 * The name "Focus Reader", the byB8 and B8hnam names, and the logo and icon
 * files are not covered by the license — see TRADEMARK.md.
 *
 * SPDX-License-Identifier: SUL-1.0
 */

/* Focus Reader — settings · byB8 · https://by.b8hnam.com/builds/focus-reader/ */

const TRIGGERS = { trgButton: true, trgKey: true, trgMenu: true };
const SEGMENTS = { theme: "system", fontFamily: "vazir", lineHeight: 2 };
const SWITCHES = { dimPage: false, trWeb: true, ttsWeb: false };
const AI = { aiProvider: "openai", aiKey: "", aiModel: "", aiBase: "" };
const LANGS = ["fa", "en", "ar", "ku", "tr", "de", "fr", "es", "ru", "zh", "hi", "ja"];

const AI_HINTS = {
  openai:    { model: "gpt-6-luna", base: "https://api.openai.com/v1" },
  anthropic: { model: "claude-sonnet-5-5", base: "https://api.anthropic.com" },
  gemini:    { model: "gemini-3.8-flash", base: "https://generativelanguage.googleapis.com/v1beta" },
  custom:    { model: "model-name", base: "https://…/v1" }
};

const UI_LANG = chrome.i18n.getUILanguage();
document.documentElement.dir = chrome.i18n.getMessage("@@bidi_dir") || "ltr";
document.documentElement.lang = UI_LANG;

for (const node of document.querySelectorAll("[data-i18n]")) {
  node.textContent = chrome.i18n.getMessage(node.dataset.i18n);
}
document.getElementById("aiKey").placeholder = chrome.i18n.getMessage("aiKeyPlaceholder");

/* The same page serves the toolbar popup and the full options tab, but they
   are used differently. The popup sits on top of a page, so it leads with the
   three actions; the options tab has no page to act on, so it drops them and
   spreads the remaining sections over two columns of roughly equal height
   instead of one tall one. */
if (window.innerWidth > 460) {
  document.body.classList.add("wide");
  layoutOptions();
}

function layoutOptions() {
  // "Dim the page behind" belongs with the panel settings once the actions go
  document.getElementById("panelRows").prepend(document.getElementById("dimRow"));
  document.getElementById("secActions").hidden = true;

  const colA = document.getElementById("colA");
  const colB = document.getElementById("colB");
  // the reading settings and the ways in on the left, the Persian helpers and
  // the AI connection on the right: two columns of about the same height
  colA.append(document.getElementById("secLook"), document.getElementById("secPanel"),
    document.getElementById("secHow"), document.getElementById("secKeys"));
  colB.append(document.getElementById("secDir"), document.getElementById("secType"), document.getElementById("secAI"));
  // the site list belongs to the options tab; "this site" to the popup
  document.getElementById("b8DirSitesRow").hidden = false;
}

/* the version is read from the manifest so it never needs updating by hand */
document.getElementById("footVersion").textContent =
  `${chrome.i18n.getMessage("footVersion")} ${chrome.runtime.getManifest().version}`;

/* ---------- colours ---------- */

const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
let accentMode = "brand", themeMode = "system";

function repaint() {
  const dark = themeMode === "dark" || (themeMode === "system" && darkQuery.matches);
  self.B8Palette.paint(document.documentElement, accentMode, dark);
}
darkQuery.addEventListener("change", repaint);

/* ---------- triggers ---------- */

chrome.storage.sync.get(TRIGGERS, (settings) => {
  for (const key of Object.keys(TRIGGERS)) {
    const box = document.getElementById(key);
    box.checked = !!settings[key];
    box.addEventListener("change", () => chrome.storage.sync.set({ [key]: box.checked }));
  }
});

/* every shortcut in one list, as Chrome actually assigned them: a suggested
   key that another extension owns is dropped silently */
const B8_KEYS = [
  ["show-selection", "keyOpen"], ["translate-selection", "keyTranslate"], ["fix-direction", "dirShortcut"],
  ["fix-layout", "kbShortcut"], ["type-direction", "typeDirShortcut"]
];
chrome.commands.getAll((commands) => {
  const list = document.getElementById("b8Keys");
  for (const [name, textKey] of B8_KEYS) {
    const found = (commands || []).find((c) => c.name === name);
    const row = document.createElement("li");
    const label = document.createElement("span");
    label.textContent = chrome.i18n.getMessage(textKey);
    const key = document.createElement("kbd");
    key.textContent = found && found.shortcut ? found.shortcut : chrome.i18n.getMessage("keyUnset");
    if (!(found && found.shortcut)) key.className = "b8-unset";
    row.append(label, key);
    list.append(row);
  }
});

document.getElementById("shortcut").addEventListener("click", () => {
  chrome.tabs.create({ url: "chrome://extensions/shortcuts" });
});

/* ---------- segmented controls ---------- */

function segment(key, onPick) {
  const group = document.getElementById(key);
  const paint = (value) => {
    for (const btn of group.children) btn.classList.toggle("on", btn.dataset.value === String(value));
  };
  group.addEventListener("click", (event) => {
    const btn = event.target.closest("button");
    if (!btn) return;
    paint(btn.dataset.value);
    onPick(btn.dataset.value);
  });
  return paint;
}

chrome.storage.local.get({ ...SEGMENTS, accent: "brand" }, (values) => {
  themeMode = values.theme;
  accentMode = values.accent;
  repaint();

  for (const key of Object.keys(SEGMENTS)) {
    const paint = segment(key, (raw) => {
      const value = key === "lineHeight" ? Number(raw) : raw;
      chrome.storage.local.set({ [key]: value });
      if (key === "theme") { themeMode = value; repaint(); }
    });
    paint(values[key]);
  }

  const paintAccent = segment("accent", (raw) => {
    // a random accent only ever rolls the hue — lightness and saturation stay safe
    accentMode = raw === "random" ? self.B8Palette.rollHue() : raw;
    chrome.storage.local.set({ accent: accentMode });
    repaint();
  });
  paintAccent(typeof values.accent === "number" ? "random" : values.accent);
});

/* ---------- panel switches ---------- */

chrome.storage.local.get(SWITCHES, (values) => {
  for (const key of Object.keys(SWITCHES)) {
    const box = document.getElementById(key);
    box.checked = !!values[key];
    box.addEventListener("change", () => chrome.storage.local.set({ [key]: box.checked }));
  }
});

/* ---------- offline Persian voice ----------
   Switching it on asks before anything is downloaded; the download itself
   runs in the background, so closing this page does not stop it. */

const B8_VOICE_SWITCH = "ttsFaLocal";
const b8VoiceBox = document.getElementById(B8_VOICE_SWITCH);
const b8VoiceHint = document.getElementById("ttsFaHint");
const b8VoiceAsk = document.getElementById("ttsFaAsk");
const b8VoiceDelete = document.getElementById("ttsFaDelete");
let b8VoiceBytes = 0;
let b8VoiceStatus = { state: "none" };
let b8VoiceProgress = null;

function b8VoiceSize() {
  const number = new Intl.NumberFormat(UI_LANG, { maximumFractionDigits: 0 }).format(b8VoiceBytes / 1e6);
  return chrome.i18n.getMessage("ttsFaUnit", [number]);
}

function b8VoicePaint() {
  const asking = !b8VoiceAsk.hidden;
  let hint;
  if (asking) hint = chrome.i18n.getMessage("ttsFaAsk", [b8VoiceSize()]);
  else if (b8VoiceStatus.state === "downloading") {
    const share = b8VoiceProgress && b8VoiceProgress.total ? b8VoiceProgress.received / b8VoiceProgress.total : 0;
    hint = chrome.i18n.getMessage("ttsFaProgress", [new Intl.NumberFormat(UI_LANG).format(Math.floor(share * 100))]);
  } else if (b8VoiceStatus.state === "ready") hint = chrome.i18n.getMessage("ttsFaReady", [b8VoiceSize()]);
  else if (b8VoiceStatus.state === "error") hint = chrome.i18n.getMessage("ttsFaFailed");
  else hint = chrome.i18n.getMessage("ttsFaHint", [b8VoiceSize()]);
  b8VoiceHint.textContent = hint;
  b8VoiceDelete.hidden = asking || !["ready", "error"].includes(b8VoiceStatus.state);
}

function b8VoiceDownload() {
  chrome.runtime.sendMessage({ type: "B8_VOICE_FA_DOWNLOAD" }, () => void chrome.runtime.lastError);
}

chrome.runtime.sendMessage({ type: "B8_VOICE_FA_INFO" }, (res) => {
  if (chrome.runtime.lastError || !res || !res.ok) return;
  b8VoiceBytes = res.bytes;
  b8VoiceStatus = res.status;
  chrome.storage.session.get("b8VoiceFaProgress", (data) => {
    b8VoiceProgress = data.b8VoiceFaProgress || null;
    b8VoicePaint();
  });
});

chrome.storage.local.get({ [B8_VOICE_SWITCH]: false }, (values) => {
  b8VoiceBox.checked = !!values[B8_VOICE_SWITCH];
});

b8VoiceBox.addEventListener("change", () => {
  if (!b8VoiceBox.checked) {
    b8VoiceAsk.hidden = true;
    chrome.storage.local.set({ [B8_VOICE_SWITCH]: false });
    b8VoicePaint();
    return;
  }
  if (b8VoiceStatus.state === "ready") { chrome.storage.local.set({ [B8_VOICE_SWITCH]: true }); return; }
  if (b8VoiceStatus.state === "downloading") { chrome.storage.local.set({ [B8_VOICE_SWITCH]: true }); return; }
  b8VoiceAsk.hidden = false;
  b8VoicePaint();
});

document.getElementById("ttsFaYes").addEventListener("click", () => {
  b8VoiceAsk.hidden = true;
  chrome.storage.local.set({ [B8_VOICE_SWITCH]: true });
  b8VoiceDownload();
  b8VoicePaint();
});

document.getElementById("ttsFaNo").addEventListener("click", () => {
  b8VoiceAsk.hidden = true;
  b8VoiceBox.checked = false;
  b8VoicePaint();
});

b8VoiceDelete.addEventListener("click", () => {
  chrome.storage.local.set({ [B8_VOICE_SWITCH]: false });
  b8VoiceBox.checked = false;
  chrome.runtime.sendMessage({ type: "B8_VOICE_FA_DELETE" }, () => void chrome.runtime.lastError);
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.b8VoiceFa) b8VoiceStatus = changes.b8VoiceFa.newValue || { state: "none" };
  else if (area === "session" && changes.b8VoiceFaProgress) b8VoiceProgress = changes.b8VoiceFaProgress.newValue || null;
  else if (area === "local" && changes[B8_VOICE_SWITCH]) b8VoiceBox.checked = !!changes[B8_VOICE_SWITCH].newValue;
  else return;
  b8VoicePaint();
});

/* ---------- default translation language ---------- */

const target = document.getElementById("trTarget");
let names;
try { names = new Intl.DisplayNames([UI_LANG], { type: "language" }); } catch (e) { names = { of: (c) => c }; }
for (const code of LANGS) {
  const option = document.createElement("option");
  option.value = code;
  option.textContent = names.of(code) || code;
  target.appendChild(option);
}
chrome.storage.local.get({ trTarget: "fa" }, (values) => {
  target.value = values.trTarget;
  target.addEventListener("change", () => chrome.storage.local.set({ trTarget: target.value }));
});

/* ---------- AI connection ---------- */

const aiKey = document.getElementById("aiKey");
const aiModel = document.getElementById("aiModel");
const aiBase = document.getElementById("aiBase");
const aiNote = document.getElementById("aiNote");

function applyHints(provider) {
  const hint = AI_HINTS[provider] || AI_HINTS.openai;
  aiModel.placeholder = hint.model;
  aiBase.placeholder = hint.base;
}

chrome.storage.local.get(AI, (cfg) => {
  const paint = segment("aiProvider", (raw) => {
    chrome.storage.local.set({ aiProvider: raw });
    applyHints(raw);
  });
  paint(cfg.aiProvider);
  applyHints(cfg.aiProvider);
  aiKey.value = cfg.aiKey || "";
  aiModel.value = cfg.aiModel || "";
  aiBase.value = cfg.aiBase || "";
});

let saveTimer;
for (const [field, key] of [[aiKey, "aiKey"], [aiModel, "aiModel"], [aiBase, "aiBase"]]) {
  field.addEventListener("input", () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => chrome.storage.local.set({ [key]: field.value.trim() }), 250);
  });
}

document.getElementById("aiTest").addEventListener("click", (event) => {
  const button = event.currentTarget;
  chrome.storage.local.set({ aiKey: aiKey.value.trim(), aiModel: aiModel.value.trim(), aiBase: aiBase.value.trim() }, () => {
    button.textContent = chrome.i18n.getMessage("aiWorking");
    chrome.runtime.sendMessage(
      { type: "B8_AI", task: "ask", text: "ping", instruction: "Reply with the single word OK." },
      (res) => {
        button.textContent = chrome.i18n.getMessage("aiTest");
        aiNote.classList.remove("ok");
        if (chrome.runtime.lastError || !res) { aiNote.textContent = chrome.i18n.getMessage("aiFailed"); return; }
        if (res.ok) { aiNote.textContent = chrome.i18n.getMessage("aiTestOk"); aiNote.classList.add("ok"); }
        else {
          aiNote.textContent = res.error === "NO_KEY"
            ? chrome.i18n.getMessage("aiNotSet")
            : res.error === "INSECURE_BASE"
              ? chrome.i18n.getMessage("msgInsecureBase")
              : `${chrome.i18n.getMessage("aiFailed")}: ${res.error}`;
        }
      }
    );
  });
});

/* ---------- panel actions ---------- */

const note = document.getElementById("note");

function relay(type) {
  chrome.runtime.sendMessage({ type: "B8_RELAY", payload: { type } }, (response) => {
    if (chrome.runtime.lastError || !response || !response.ok) {
      note.textContent = chrome.i18n.getMessage("pageUnavailable");
      note.hidden = false;
      return;
    }
    window.close();
  });
}

document.getElementById("readPage").addEventListener("click", () => relay("B8_READ_PAGE"));
document.getElementById("openLibrary").addEventListener("click", () => relay("B8_LIBRARY"));

document.getElementById("openSide").addEventListener("click", () => {
  chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
    if (!tab || tab.id == null) return;
    try { chrome.sidePanel.open({ tabId: tab.id }); window.close(); }
    catch (e) { note.textContent = chrome.i18n.getMessage("pageUnavailable"); note.hidden = false; }
  });
});

/* ---------- page text direction ----------
   The mode and the switches sync like the triggers; the site lists are
   hostnames only and stay in this browser. The background page turns the
   lists into the automatic mode's registration. */

const B8_DIR_SYNC = { b8DirMode: "click", b8DirButton: true, b8DirFont: true, b8DirSuggest: true };
const B8_DIR_LOCAL = { b8DirSites: [], b8DirNever: [] };
const B8_DIR_NOTES = { off: "dirNoteOff", click: "dirNoteClick", auto: "dirNoteAuto", selective: "dirNoteSelective" };
const b8DirLists = { b8DirSites: [], b8DirNever: [] };
let b8DirMode = "click";
let b8DirHost = "";

const b8DirModeNote = document.getElementById("b8DirModeNote");
const b8DirSiteRow = document.getElementById("b8DirSiteRow");
const b8DirChips = document.getElementById("b8DirSites");
const b8DirAdd = document.getElementById("b8DirAdd");
const b8DirAddRow = document.getElementById("b8DirAddRow");
const b8DirAddInput = document.getElementById("b8DirAddInput");
const b8DirSitesNote = document.getElementById("b8DirSitesNote");

// a typed address or a bare name becomes a lower-case hostname, without www.
function b8DirHostOf(raw) {
  const text = String(raw || "").trim().toLowerCase();
  if (!text) return "";
  let host = "";
  try { host = new URL(/^[a-z][a-z0-9+.-]*:\/\//.test(text) ? text : `https://${text}`).hostname; } catch (e) { return ""; }
  host = host.replace(/^www\./, "").replace(/\.$/, "");
  const valid = /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/;
  return valid.test(host) ? host : "";
}

const b8DirClean = (list) => [...new Set((Array.isArray(list) ? list : []).map(b8DirHostOf).filter(Boolean))];

function b8DirSave(patch) {
  Object.assign(b8DirLists, patch);
  chrome.storage.local.set(patch);
}

function b8DirPaintNote() {
  b8DirModeNote.textContent = chrome.i18n.getMessage(B8_DIR_NOTES[b8DirMode] || "dirNoteClick");
}

function b8DirPaintChips() {
  for (const chip of [...b8DirChips.querySelectorAll(".b8-chip:not(.b8-chip-add)")]) chip.remove();
  for (const host of b8DirLists.b8DirSites) {
    const chip = document.createElement("span");
    chip.className = "b8-chip";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";
    remove.title = chrome.i18n.getMessage("dirSiteRemove");
    remove.setAttribute("aria-label", `${chrome.i18n.getMessage("dirSiteRemove")} ${host}`);
    remove.addEventListener("click", () => {
      b8DirSave({ b8DirSites: b8DirLists.b8DirSites.filter((h) => h !== host) });
      b8DirPaintChips();
      b8DirPaintSite();
    });
    const name = document.createElement("span");
    name.textContent = host;
    chip.append(remove, name);
    b8DirChips.insertBefore(chip, b8DirAdd);
  }
}

let b8DirPaintSiteSeg = () => {};
function b8DirSiteState() {
  if (!b8DirHost) return "default";
  if (b8DirLists.b8DirNever.includes(b8DirHost)) return "never";
  if (b8DirLists.b8DirSites.includes(b8DirHost)) return "auto";
  return "default";
}
function b8DirPaintSite() { b8DirPaintSiteSeg(b8DirSiteState()); }

function b8DirTellTab(type) {
  chrome.runtime.sendMessage({ type: "B8_RELAY", payload: { type } }, () => void chrome.runtime.lastError);
}

chrome.storage.sync.get(B8_DIR_SYNC, (values) => {
  b8DirMode = values.b8DirMode;
  const paintMode = segment("b8DirMode", (raw) => {
    b8DirMode = raw;
    chrome.storage.sync.set({ b8DirMode: raw });
    b8DirPaintNote();
  });
  paintMode(b8DirMode);
  b8DirPaintNote();

  for (const key of ["b8DirButton", "b8DirFont", "b8DirSuggest"]) {
    const box = document.getElementById(key);
    box.checked = !!values[key];
    box.addEventListener("change", () => chrome.storage.sync.set({ [key]: box.checked }));
  }
});

chrome.storage.local.get(B8_DIR_LOCAL, (values) => {
  b8DirLists.b8DirSites = b8DirClean(values.b8DirSites);
  b8DirLists.b8DirNever = b8DirClean(values.b8DirNever);
  b8DirPaintChips();

  b8DirPaintSiteSeg = segment("b8DirSite", (raw) => {
    if (!b8DirHost) return;
    const sites = b8DirLists.b8DirSites.filter((h) => h !== b8DirHost);
    const never = b8DirLists.b8DirNever.filter((h) => h !== b8DirHost);
    if (raw === "auto") sites.push(b8DirHost);
    if (raw === "never") never.push(b8DirHost);
    b8DirSave({ b8DirSites: sites, b8DirNever: never });
    b8DirPaintChips();
    // the open page follows at once; other tabs follow on their next load
    if (raw === "auto") b8DirTellTab("B8_DIR_AUTO");
    if (raw === "never") b8DirTellTab("B8_DIR_OFF");
  });

  // "this site" is offered in the popup, for ordinary web pages only
  if (!document.body.classList.contains("wide")) {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
      const url = tab && tab.url ? tab.url : "";
      if (!/^https?:\/\//i.test(url)) return;
      b8DirHost = b8DirHostOf(url);
      if (!b8DirHost) return;
      b8DirSiteRow.hidden = false;
      b8DirPaintSite();
    });
  }
});

b8DirAdd.addEventListener("click", () => {
  b8DirAddRow.hidden = !b8DirAddRow.hidden;
  b8DirSitesNote.hidden = true;
  if (!b8DirAddRow.hidden) b8DirAddInput.focus();
});

function b8DirAddSite() {
  const host = b8DirHostOf(b8DirAddInput.value);
  if (!host) {
    b8DirSitesNote.textContent = chrome.i18n.getMessage("dirSiteInvalid");
    b8DirSitesNote.hidden = false;
    return;
  }
  b8DirSitesNote.hidden = true;
  b8DirAddInput.value = "";
  b8DirAddRow.hidden = true;
  if (!b8DirLists.b8DirSites.includes(host)) {
    b8DirSave({
      b8DirSites: [...b8DirLists.b8DirSites, host],
      b8DirNever: b8DirLists.b8DirNever.filter((h) => h !== host)
    });
  }
  b8DirPaintChips();
}

document.getElementById("b8DirAddSave").addEventListener("click", b8DirAddSite);
b8DirAddInput.addEventListener("keydown", (event) => { if (event.key === "Enter") b8DirAddSite(); });

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !(changes.b8DirSites || changes.b8DirNever)) return;
  if (changes.b8DirSites) b8DirLists.b8DirSites = b8DirClean(changes.b8DirSites.newValue);
  if (changes.b8DirNever) b8DirLists.b8DirNever = b8DirClean(changes.b8DirNever.newValue);
  b8DirPaintChips();
  b8DirPaintSite();
});

/* ---------- writing Persian ----------
   Two switches, both off by default, and an automatic option under the
   writing direction switch. The background page registers the automatic
   option only while both of its switches are on. */

const B8_TYPE_SYNC = { b8KbFix: false, b8TypeDir: false, b8TypeDirAuto: false };

chrome.storage.sync.get(B8_TYPE_SYNC, (values) => {
  const dir = document.getElementById("b8TypeDir");
  const auto = document.getElementById("b8TypeDirAuto");
  const paintSub = () => {
    auto.disabled = !dir.checked;
    auto.closest("li").classList.toggle("b8-off", !dir.checked);
  };
  for (const key of Object.keys(B8_TYPE_SYNC)) {
    const box = document.getElementById(key);
    box.checked = !!values[key];
    box.addEventListener("change", () => {
      chrome.storage.sync.set({ [key]: box.checked });
      if (key === "b8TypeDir") paintSub();
    });
  }
  paintSub();
});
