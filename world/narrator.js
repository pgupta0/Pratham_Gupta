/* narrator.js: speaks one line at a time.
   A recorded file (story.js VOICE_FILES) wins; otherwise the browser's own speech voice, choosing the most
   natural female English voice the device has (Edge and Chrome ship good ones). Tells the director when it
   is done, so a shot holds until its line has been said. */
import { VOICE_FILES, speakable } from './story.js';

// a calm female voice; Indian English first, then the most natural female voices each browser ships
const PREFER = [
  /Neerja.*Natural/i, /Aashi|Ananya|Kavya/i, /en-IN.*Female/i, /Veena/i,                            // Indian English (Edge, Apple)
  /(Aria|Jenny|Sonia|Libby|Natasha|Clara|Emma|Ava|Michelle|Sara).*(Natural|Online)/i,             // natural female voices (Edge)
  /Google UK English Female/i, /Google US English/i, /Samantha/i, /Serena/i, /Karen/i, /Moira/i, /Tessa/i, /Zira/i,
];
const MALE = /\b(male|man|guy|ryan|andrew|brian|christopher|eric|thomas|prabhat|madhur|daniel|rishi|arthur|aaron|david|mark|george|james|alex|fred)\b/i;
export class Narrator {
  constructor(sfx) {
    this.sfx = sfx; this.on = true; this.speaking = false; this.endedAt = 0; this.started = 0; this.est = 0;
    this.synth = window.speechSynthesis || null; this.voice = null; this.audio = null; this.files = new Set(VOICE_FILES);
    const pick = () => {
      if (!this.synth) return;
      const vs = this.synth.getVoices().filter(v => /^en/i.test(v.lang));
      for (const re of PREFER) { const v = vs.find(v => re.test(v.name + ' ' + v.lang)); if (v) { this.voice = v; return; } }
      // nothing on the list: any English voice that doesn't look male, Indian or British first
      const fem = vs.filter(v => !MALE.test(v.name));
      this.voice = fem.find(v => /en-IN/i.test(v.lang)) || fem.find(v => /en-GB/i.test(v.lang)) || fem[0] || vs[0] || null;
    };
    pick(); if (this.synth) this.synth.addEventListener?.('voiceschanged', pick);
  }
  get available() { return !!this.synth || this.files.size > 0; }
  // seconds a line takes to say at our pace, for when the speech engine never reports the end
  estimate(text) { return speakable(text).split(/\s+/).length / 2.3 + .7; }
  stop() {
    if (this.synth) this.synth.cancel();
    if (this.audio) { this.audio.pause(); this.audio = null; }
    if (this.speaking) { this.speaking = false; this.endedAt = performance.now(); }
    this.sfx.duck(false);
  }
  say(text, key) {
    this.stop(); if (!this.on || !text) return;
    this.est = this.estimate(text); this.started = performance.now(); this.speaking = true; this.sfx.duck(true);
    const done = () => { if (!this.speaking) return; this.speaking = false; this.endedAt = performance.now(); this.sfx.duck(false); };
    const file = key && this.files.has(key + '.mp3') ? `world/assets/voice/${key}.mp3` : null;
    if (file) {
      const a = new Audio(file); this.audio = a; a.onended = done; a.onerror = () => { this.audio = null; this._speak(text, done); };
      a.play().catch(() => this._speak(text, done));
      return;
    }
    this._speak(text, done);
  }
  _speak(text, done) {
    if (!this.synth) { done(); return; }
    const u = new SpeechSynthesisUtterance(speakable(text));
    if (this.voice) { u.voice = this.voice; u.lang = this.voice.lang; } else u.lang = 'en-IN';
    u.rate = .9; u.pitch = 1.02; u.volume = .95;   // unhurried and soft
    u.onend = done; u.onerror = done;
    this.synth.speak(u);
  }
  // true when the director may move on: the line is finished (plus a breath), or it is clearly stuck
  idle() {
    if (!this.on) return true;
    const now = performance.now();
    if (this.speaking) return (now - this.started) / 1000 > this.est * 1.6 + 2;
    return now - this.endedAt > 1100;
  }
}
