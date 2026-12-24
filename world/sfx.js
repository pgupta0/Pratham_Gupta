/* sfx.js: tiny procedural sound (WebAudio, no files). Quiet by design.
   sfx.play('horn'|'chime'|'coin'|'snap'|'cheer'|'whoosh'|'click'|'beep'|'crowd'), sfx.ambience(on), sfx.duck(on), sfx.night(v), sfx.muted */
let ac = null, master = null, amb = null;
const S = { muted: false };
function ctx() {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .5; master.connect(ac.destination); } catch (_) { return null; }
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function noise(dur) { const a = ctx(), b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(); s.buffer = b; return s; }
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function tone(type, f, t, a, peak, d, f2) { const A = ctx(), o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d); env(g, t, a, peak, d); o.connect(g); g.connect(master); o.start(t); o.stop(t + a + d + .05); }
const SOUNDS = {
  click(t) { tone('square', 1800, t, .001, .05, .03); },
  snap(t) { const A = ctx(), n = noise(.05), f = A.createBiquadFilter(), g = A.createGain(); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 3; env(g, t, .001, .35, .05); n.connect(f); f.connect(g); g.connect(master); n.start(t); tone('triangle', 900, t, .001, .08, .04); },
  coin(t) { tone('square', 988, t, .002, .06, .08); tone('square', 1319, t + .07, .002, .06, .25); },
  chime(t) { [784, 988, 1175].forEach((f, i) => tone('sine', f, t + i * .09, .01, .12, .6)); },
  beep(t) { tone('sine', 1320, t, .005, .08, .12); },
  horn(t) { tone('sawtooth', 311, t, .02, .07, .35); tone('sawtooth', 392, t, .02, .06, .35); },
  whoosh(t) { const A = ctx(), n = noise(1.1), f = A.createBiquadFilter(), g = A.createGain(); f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1800, t + .5); f.frequency.exponentialRampToValueAtTime(400, t + 1); env(g, t, .35, .16, .7); n.connect(f); f.connect(g); g.connect(master); n.start(t); },
  cheer(t) { const A = ctx(), n = noise(1.6), f = A.createBiquadFilter(), g = A.createGain(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = .6; env(g, t, .15, .22, 1.3); n.connect(f); f.connect(g); g.connect(master); n.start(t); for (let i = 0; i < 6; i++) tone('triangle', 500 + Math.random() * 500, t + Math.random() * .6, .01, .02, .2); },
  crowd(t) { SOUNDS.cheer(t); },
};
export const sfx = {
  get muted() { return S.muted; },
  set muted(v) { S.muted = v; if (master) master.gain.value = v ? 0 : .5; },
  unlock() { ctx(); },
  get context() { return ac; },
  play(name) { if (S.muted || !SOUNDS[name]) return; const A = ctx(); if (!A) return; try { SOUNDS[name](A.currentTime + .01); } catch (_) {} },
  // the soundscape: a slow warm pad with reverb, a breath of wind, birdsong by day and crickets at night.
  // It dips under the narration (duck) and follows the shot's light (night 0..1).
  ambience(on) {
    const A = ctx(); if (!A) return;
    if (on && !amb) amb = startBed(A);
    else if (!on && amb) { amb.stop(); amb = null; }
  },
  duck(on) { if (amb) amb.duck(on); },
  night(v) { if (amb) amb.night = v; },
};

function reverb(A, secs = 3.2) {
  const len = Math.floor(A.sampleRate * secs), b = A.createBuffer(2, len, A.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  const cv = A.createConvolver(); cv.buffer = b; return cv;
}
function startBed(A) {
  const bed = A.createGain(); bed.gain.value = 0; bed.connect(master);
  bed.gain.linearRampToValueAtTime(1, A.currentTime + 4);
  const wet = A.createGain(); wet.gain.value = .55; const rv = reverb(A); rv.connect(wet); wet.connect(bed);
  // pad: Cmaj9 · Am9 · Fmaj7#11 · G6/9, each voice two detuned sines through a soft low-pass
  const padBus = A.createGain(); padBus.gain.value = .05; const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = .3;
  padBus.connect(lp); lp.connect(bed); lp.connect(rv);
  const lfo = A.createOscillator(), lfoG = A.createGain(); lfo.frequency.value = .05; lfoG.gain.value = 320; lfo.connect(lfoG); lfoG.connect(lp.frequency); lfo.start();
  const CH = [[130.81, 196, 246.94, 293.66, 329.63], [110, 164.81, 196, 246.94, 261.63], [87.31, 130.81, 164.81, 220, 246.94], [98, 146.83, 196, 220, 246.94]];
  const voices = [];
  for (let v = 0; v < 5; v++) {
    const g = A.createGain(); g.gain.value = 0; g.connect(padBus);
    const o1 = A.createOscillator(), o2 = A.createOscillator(); o1.type = 'sine'; o2.type = 'triangle'; o2.detune.value = 7 + v; o1.detune.value = -4;
    const g2 = A.createGain(); g2.gain.value = .35; o1.connect(g); o2.connect(g2); g2.connect(g); o1.start(); o2.start();
    voices.push({ o1, o2, g });
  }
  let ci = 0;
  const chord = () => {
    const t = A.currentTime, c = CH[ci++ % CH.length];
    voices.forEach((v, i) => {
      v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(.0001, t + 2.2);
      v.o1.frequency.setValueAtTime(c[i], t + 2.2); v.o2.frequency.setValueAtTime(c[i] * (i === 0 ? 2 : 1), t + 2.2);
      v.g.gain.linearRampToValueAtTime(i === 0 ? .9 : .55, t + 5.5);
    });
  };
  chord(); const chordT = setInterval(chord, 9000);
  // wind
  const n = noise(5); n.loop = true; const wf = A.createBiquadFilter(), wg = A.createGain(); wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = .4; wg.gain.value = .018;
  n.connect(wf); wf.connect(wg); wg.connect(bed); n.start();
  // birds (day) and crickets (night)
  const self = { night: 0 };
  const bird = () => {
    if (S.muted || !amb) return;
    const t = A.currentTime + .05, base = 2300 + Math.random() * 1900, notes = 3 + Math.floor(Math.random() * 5), pan = A.createStereoPanner ? A.createStereoPanner() : null;
    const out = A.createGain(); out.gain.value = .03 * (1 - self.night); if (pan) { pan.pan.value = Math.random() * 1.6 - .8; out.connect(pan); pan.connect(bed); pan.connect(rv); } else { out.connect(bed); out.connect(rv); }
    let tt = t;
    for (let i = 0; i < notes; i++) {
      const o = A.createOscillator(), g = A.createGain(), fm = A.createOscillator(), fmg = A.createGain();
      const f0 = base * (1 + (Math.random() - .5) * .25), dur = .05 + Math.random() * .09, up = Math.random() < .5;
      o.frequency.setValueAtTime(f0 * (up ? .8 : 1.2), tt); o.frequency.exponentialRampToValueAtTime(f0 * (up ? 1.25 : .85), tt + dur);
      fm.frequency.value = 35 + Math.random() * 40; fmg.gain.value = f0 * .03; fm.connect(fmg); fmg.connect(o.frequency);
      g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(1, tt + .012); g.gain.exponentialRampToValueAtTime(.001, tt + dur);
      o.connect(g); g.connect(out); o.start(tt); fm.start(tt); o.stop(tt + dur + .02); fm.stop(tt + dur + .02);
      tt += dur + .03 + Math.random() * .09;
    }
  };
  const cricket = () => {
    if (S.muted || !amb || self.night < .3) return;
    const t = A.currentTime + .05, f = 4300 + Math.random() * 500, out = A.createGain(); out.gain.value = .012 * self.night; out.connect(bed);
    for (let k = 0; k < 3; k++) for (let p = 0; p < 4; p++) { const tt = t + k * .32 + p * .045; const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(1, tt + .006); g.gain.exponentialRampToValueAtTime(.001, tt + .035); o.connect(g); g.connect(out); o.start(tt); o.stop(tt + .05); }
  };
  let bt = 0; const tick = setInterval(() => { if (Math.random() < (1 - self.night) * .55) bird(); if (self.night > .3 && Math.random() < .8) cricket(); }, 1300);
  self.duck = on => { const t = A.currentTime; bed.gain.cancelScheduledValues(t); bed.gain.setValueAtTime(bed.gain.value, t); bed.gain.linearRampToValueAtTime(on ? .45 : 1, t + (on ? .4 : 1.6)); };
  self.stop = () => { const t = A.currentTime; bed.gain.linearRampToValueAtTime(0, t + 1.2); clearInterval(chordT); clearInterval(tick); setTimeout(() => { try { n.stop(); lfo.stop(); voices.forEach(v => { v.o1.stop(); v.o2.stop(); }); } catch (_) {} bed.disconnect(); }, 1500); };
  return self;
}
