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
 *  Focus Reader — offline Persian voice engine
 *  byB8 · https://by.b8hnam.com/
 *
 *  Persian text -> sound, entirely on this computer:
 *    1. numbers are written out as words;
 *    2. a small pronunciation model (Negara G2P) turns each word into
 *       phones, corrected by a short list of exact exceptions;
 *    3. the phones are mapped to the symbols the voice was trained on;
 *    4. the voice model (Piper / VITS) turns them into sound.
 *  Both models run in ONNX Runtime Web. The page that imports this file
 *  hands in the runtime and the model bytes; nothing here touches the
 *  network or the browser storage.
 *  ============================================================ */

const B8_DIGITS = {
  "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4", "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9",
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9"
};
const B8_ONES = ["صفر", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه"];
const B8_TEENS = { 10: "ده", 11: "یازده", 12: "دوازده", 13: "سیزده", 14: "چهارده", 15: "پانزده", 16: "شانزده", 17: "هفده", 18: "هجده", 19: "نوزده" };
const B8_TENS = { 20: "بیست", 30: "سی", 40: "چهل", 50: "پنجاه", 60: "شصت", 70: "هفتاد", 80: "هشتاد", 90: "نود" };
const B8_HUNDREDS = { 100: "صد", 200: "دویست", 300: "سیصد", 400: "چهارصد", 500: "پانصد", 600: "ششصد", 700: "هفتصد", 800: "هشتصد", 900: "نهصد" };
const B8_SCALE_WORDS = [[10n ** 12n, "تریلیون"], [10n ** 9n, "میلیارد"], [10n ** 6n, "میلیون"], [10n ** 3n, "هزار"]];
const B8_NUMBER = /(?<![\p{L}\p{N}_])([+\-−]?)([0-9]+(?:[٬,][0-9]{3})*)(?:([٫.])([0-9]+))?([٪%])?(?![\p{L}\p{N}_])/gu;
const B8_MAX_NUMBER = 10n ** 15n;

// Negara phones -> the symbols of the voice. Letters not listed are the same.
const B8_PHONE_MAP = {
  A: "ɑ", a: "a", e: "e", o: "o", i: "i", u: "uː", x: "x", S: "ʃ", Z: "ʒ", C: "tʃ",
  j: "dʒ", y: "j", q: "q1", Q: "ʔ", c: "ʔ"
};
const B8_VOWELS = new Set("Aaeoiu");

// Longest piece, in characters, sent to the pronunciation model at once.
const B8_PIECE_MAX = 100;

/*
 * Voice styles, as noise / length / noiseW for the voice model.
 * B8_VOICE_STYLE picks the one in use; change only that line to switch.
 */
export const B8_VOICE_STYLES = {
  default: { noise: 0.667, length: 1.0, noiseW: 0.8 },
  calm: { noise: 0.5, length: 1.12, noiseW: 0.6 },
  steady: { noise: 0.33, length: 1.05, noiseW: 0.4 }
};
export const B8_VOICE_STYLE = "default";

function b8IntToPersian(n) {
  if (n < 0n) return "منفی " + b8IntToPersian(-n);
  const v = Number(n);
  if (n < 10n) return B8_ONES[v];
  if (n < 20n) return B8_TEENS[v];
  if (n < 100n) { const t = v - (v % 10), r = v % 10; return r ? `${B8_TENS[t]} و ${B8_ONES[r]}` : B8_TENS[t]; }
  if (n < 1000n) { const h = v - (v % 100), r = v % 100; return r ? `${B8_HUNDREDS[h]} و ${b8IntToPersian(BigInt(r))}` : B8_HUNDREDS[h]; }
  for (const [scale, label] of B8_SCALE_WORDS) {
    if (n >= scale) {
      const head = `${b8IntToPersian(n / scale)} ${label}`, rest = n % scale;
      return rest ? `${head} و ${b8IntToPersian(rest)}` : head;
    }
  }
  return String(n);
}

export function b8Normalize(text) {
  const plain = [...String(text)].map((c) => B8_DIGITS[c] ?? c).join("");
  return plain.replace(B8_NUMBER, (match, sign, int, dot, frac, pct) => {
    const whole = BigInt(int.replace(/[٬,]/g, ""));
    if (whole >= B8_MAX_NUMBER) return [...int].map((d) => B8_ONES[+d] ?? d).join(" ");
    const parts = [];
    if (sign === "-" || sign === "−") parts.push("منفی"); else if (sign === "+") parts.push("مثبت");
    parts.push(b8IntToPersian(whole));
    if (frac !== undefined) { parts.push("ممیز"); parts.push([...frac].map((d) => B8_ONES[+d]).join(" ")); }
    if (pct) parts.push("درصد");
    return parts.join(" ");
  });
}

export function b8SurfaceWords(text) {
  return text.match(/[\u200c\p{L}\p{M}\p{N}]+/gu) ?? [];
}

/*
 * Splits text into pieces that are each spoken in one go: sentences and
 * clauses, with long ones cut at a space. The ending mark of each piece
 * decides the pause after it.
 */
export function b8SplitPieces(text) {
  const flat = String(text).replace(/\s+/g, " ").trim();
  const raw = flat.match(/[^.!?؟،,;؛…:\n]+[.!?؟،,;؛…:]*/g) ?? [];
  const pieces = [];
  for (let piece of raw) {
    piece = piece.trim();
    while (piece.length > B8_PIECE_MAX) {
      let cut = piece.lastIndexOf(" ", B8_PIECE_MAX);
      if (cut < B8_PIECE_MAX / 2) cut = B8_PIECE_MAX;
      pieces.push(piece.slice(0, cut).trim() + "،");
      piece = piece.slice(cut).trim();
    }
    if (b8SurfaceWords(piece).length) pieces.push(piece);
  }
  return pieces;
}

function b8WordSymbols(phones) {
  let last = -1;
  for (let i = 0; i < phones.length; i++) if (B8_VOWELS.has(phones[i])) last = i;
  let out = "";
  for (let i = 0; i < phones.length; i++) {
    if (i === last) out += "ˈ";
    out += B8_PHONE_MAP[phones[i]] ?? phones[i];
  }
  return out;
}

export class B8PersianVoice {
  /*
   * ort: the ONNX Runtime Web module. models: { g2pEncoder, g2pDecoder,
   * voice } as ArrayBuffer or Uint8Array. pack: the voice description
   * (phoneme ids, exceptions, sample rate).
   */
  static async b8Create(ort, models, pack) {
    const voice = new B8PersianVoice();
    const options = { executionProviders: ["wasm"], graphOptimizationLevel: "all" };
    // The voice keeps its weights in half precision in memory; full graph
    // optimisation would unfold them to full precision and cost about 75 MB
    // more for no measurable gain in speed.
    const voiceOptions = { executionProviders: ["wasm"], graphOptimizationLevel: "disabled",
      enableCpuMemArena: false, enableMemPattern: false };
    voice.b8Ort = ort;
    voice.b8Pack = pack;
    voice.b8Overlay = new Map(Object.entries(pack.overlay || {}));
    voice.b8Ids = pack.phonemeIds;
    voice.b8Encoder = await ort.InferenceSession.create(models.g2pEncoder, options);
    voice.b8Decoder = await ort.InferenceSession.create(models.g2pDecoder, options);
    voice.b8Voice = await ort.InferenceSession.create(models.voice, voiceOptions);
    return voice;
  }

  get b8SampleRate() { return this.b8Pack.sampleRate; }

  // Greedy decoding: same phones as a wide search for this model, much faster.
  async b8G2p(text) {
    const { Tensor } = this.b8Ort;
    const bytes = new TextEncoder().encode(text);
    const ids = BigInt64Array.from(bytes, (b) => BigInt(b + 3));
    const mask = new BigInt64Array(ids.length).fill(1n);
    const maskTensor = new Tensor("int64", mask, [1, ids.length]);
    const hidden = (await this.b8Encoder.run({
      input_ids: new Tensor("int64", ids, [1, ids.length]), attention_mask: maskTensor
    })).hidden;
    const seq = [0n];
    const limit = Math.min(512, bytes.length * 3 + 16);
    for (let step = 0; step < limit; step++) {
      const logits = (await this.b8Decoder.run({
        decoder_input_ids: new Tensor("int64", BigInt64Array.from(seq), [1, seq.length]),
        encoder_hidden_states: hidden, attention_mask: maskTensor
      })).logits;
      const size = logits.dims[2], off = (seq.length - 1) * size, data = logits.data;
      let best = 0;
      for (let k = 1; k < size; k++) if (data[off + k] > data[off + best]) best = k;
      seq.push(BigInt(best));
      if (best === 1) break;
    }
    const out = Uint8Array.from(seq.map(Number).filter((t) => t > 2 && t < 259).map((t) => t - 3));
    return new TextDecoder().decode(out).trim().replaceAll("?", "Q");
  }

  // One piece of text -> the symbol string the voice reads.
  async b8Symbols(piece) {
    const norm = b8Normalize(piece);
    const words = b8SurfaceWords(norm);
    if (!words.length) return "";
    let phones = (await this.b8G2p(norm.trim())).split(/\s+/).filter(Boolean);
    if (phones.length === words.length) phones = phones.map((p, i) => this.b8Overlay.get(`${words[i]}|${p}`) ?? p);
    const end = piece.trim().slice(-1);
    const mark = "؟?".includes(end) ? "?" : "،,;؛:".includes(end) ? "," : ".";
    return phones.map(b8WordSymbols).join(" ") + mark;
  }

  /*
   * One piece of text -> mono samples at b8SampleRate. scales may override
   * { noise, length, noiseW } from the pack.
   */
  async b8Speak(piece, scales) {
    const symbols = await this.b8Symbols(piece);
    if (!symbols) return new Float32Array(0);
    const ids = this.b8Ids;
    const list = [ids["^"], ids["_"]];
    for (const ch of symbols) if (ids[ch] !== undefined) list.push(ids[ch], ids["_"]);
    list.push(ids["$"]);
    const s = { ...B8_VOICE_STYLES[B8_VOICE_STYLE], ...(scales || {}) };
    const { Tensor } = this.b8Ort;
    const result = await this.b8Voice.run({
      input: new Tensor("int64", BigInt64Array.from(list, BigInt), [1, list.length]),
      input_lengths: new Tensor("int64", BigInt64Array.from([BigInt(list.length)]), [1]),
      scales: new Tensor("float32", Float32Array.from([s.noise, s.length, s.noiseW]), [3])
    });
    return result.output.data;
  }

  async b8Release() {
    for (const key of ["b8Encoder", "b8Decoder", "b8Voice"]) {
      const session = this[key];
      this[key] = null;
      if (session) await session.release();
    }
  }
}
