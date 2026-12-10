/* narrator.js: speaks one line at a time.
   A recorded file (story.js VOICE_FILES, one per sentence) wins; otherwise the browser's own speech voice, choosing the most
   clear, warm male English voice the device has (Indian English first) (Edge and Chrome ship good ones). Tells the director when it
   is done, so a shot holds until its line has been said. */
import { VOICE_FILES, speakable } from './story.js';

// the most natural-sounding voices first (Edge's neural "Natural" voices, then Chrome's Google voices, then Apple's),
// a calm Indian English voice where the device has one; the robotic desktop voices come last
const PREFER = [
  /Prabhat.*(Natural|Online)/i, /en-IN.*(Natural|Online)/i,
  /(Andrew|Brian|Guy|Christopher|Eric|Davis|Roger|Steffan).*(Natural|Online)/i, /(Ryan|Thomas|William).*(Natural|Online)/i,
  /Google UK English Male/i, /Rishi/i, /Daniel/i, /Arthur/i, /Google US English/i, /Aaron/i,
  /Ravi/i, /David/i, /Mark/i,
];
const MALE = /\b(male|man|guy|ryan|andrew|brian|christopher|eric|thomas|prabhat|madhur|daniel|rishi|arthur|aaron|david|mark|george|james|alex|fred)\b/i;
export class Narrator {
  constructor(sfx) {
    // the voice is opt-in unless recordings exist (story.js VOICE_FILES)
    this.sfx = sfx; this.on = VOICE_FILES.length > 0; this.speaking = false; this.endedAt = 0; this.started = 0; this.est = 0;
    this.synth = window.speechSynthesis || null; this.voice = null; this.audio = null; this.files = new Set(VOICE_FILES);
    const pick = () => {
      if (!this.synth) return;
      const vs = this.synth.getVoices().filter(v => /^en/i.test(v.lang));
      for (const re of PREFER) { const v = vs.find(v => re.test(v.name + ' ' + v.lang)); if (v) { this.voice = v; return; } }
      // nothing on the list: any Indian English voice, then any male-looking English voice
      const fem = /female|neerja|heera|veena|aashi|kalpana|swara|lekha/i;
      this.voice = vs.find(v => /en-IN/i.test(v.lang) && !fem.test(v.name)) || vs.find(v => MALE.test(v.name)) || vs[0] || null;
    };
    pick(); if (this.synth) this.synth.addEventListener?.('voiceschanged', pick);
  }
  get available() { return !!this.synth || this.files.size > 0; }
  // seconds a line takes to say at our pace, for when the speech engine never reports the end
  estimate(text) { return speakable(text).split(/\s+/).length / 2.2 + .9 + (text.match(/[—–]/g) || []).length * .35; }
  stop() {
    clearTimeout(this._quiet);
    this._tok = (this._tok || 0) + 1;
    if (this.synth) this.synth.cancel();
    if (this.audio) { this.audio.pause(); this.audio = null; }
    if (this.speaking) { this.speaking = false; this.endedAt = performance.now(); }
    this.sfx.duck(false);
  }
  say(text, key, tone) {
    this.stop(); this._tone = tone || {}; if (!this.on || !text) return;
    this.est = this.estimate(text); this.started = performance.now(); this.speaking = true; this.sfx.duck(true);
    const done = () => { if (!this.speaking) return; this.speaking = false; this.endedAt = performance.now(); this.sfx.duck(false); };
    const file = key && this.files.has(key + '.mp3') ? `world/assets/voice/${key}.mp3` : null;
    if (file) {
      const a = new Audio(file); this.audio = a; a.onended = done; a.onerror = () => { this.audio = null; this._speak(text, done, this._tone); };
      a.play().catch(() => this._speak(text, done, this._tone));
      return;
    }
    // with recordings in place, lines without one stay silent rather than switching to a browser voice
    if (this.files.size) { this.sfx.duck(false); clearTimeout(this._quiet); this._quiet = setTimeout(done, this.est * 1000); return; }
    this._speak(text, done, this._tone);
  }
  // Spoken like a storyteller rather than read out: phrases split at dashes, with a real pause between them;
  // short lines land slower and lower; questions lift; the last line of a shot settles down.
  _speak(text, done, tone = {}) {
    if (!this.synth) { done(); return; }
    const token = this._tok = (this._tok || 0) + 1;
    const parts = speakable(text).split(/\s+[—–]\s+/).map(p => p.trim()).filter(Boolean);
    const natural = this.voice && /Natural|Online|Google/i.test(this.voice.name);
    const words = text.split(/\s+/).length, short = words <= 4, ask = /\?\s*$/.test(text);
    let rate = natural ? .97 : .94, pitch = natural ? .95 : .9;            // a little deeper than the voice's own
    if (short) { rate -= .09; pitch -= .03; }
    if (tone.last) { rate -= .05; pitch -= .03; }
    const next = i => {
      if (token !== this._tok) return;
      if (i >= parts.length) { done(); return; }
      const u = new SpeechSynthesisUtterance(parts[i]);
      if (this.voice) { u.voice = this.voice; u.lang = this.voice.lang; } else u.lang = 'en-IN';
      const lastPart = i === parts.length - 1;
      u.rate = Math.max(.7, rate - (parts.length > 1 && lastPart ? .04 : 0));
      u.pitch = Math.max(.6, pitch + (ask && lastPart ? .08 : 0));
      u.volume = 1;
      u.onend = () => setTimeout(() => next(i + 1), 320); u.onerror = () => next(parts.length);
      this.synth.speak(u);
    };
    next(0);
  }
  // true when the director may move on: the line is finished (plus a breath), or it is clearly stuck
  idle(breath = 1100) {
    if (!this.on) return true;
    const now = performance.now();
    if (this.speaking) return (now - this.started) / 1000 > this.est * 1.6 + 2;
    return now - this.endedAt > breath;
  }
}
