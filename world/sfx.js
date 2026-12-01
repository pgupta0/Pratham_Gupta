/* sfx.js: tiny procedural sound (WebAudio, no files). Quiet by design.
   sfx.play('horn'|'chime'|'coin'|'snap'|'cheer'|'whoosh'|'click'|'beep'|'crowd'), sfx.ambience(on), sfx.muted */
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
  play(name) { if (S.muted || !SOUNDS[name]) return; const A = ctx(); if (!A) return; try { SOUNDS[name](A.currentTime + .01); } catch (_) {} },
  // soft outdoor bed: filtered wind + occasional bird chirps
  ambience(on) {
    const A = ctx(); if (!A) return;
    if (on && !amb) {
      const n = noise(4); n.loop = true; const f = A.createBiquadFilter(), g = A.createGain(); f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = .035;
      n.connect(f); f.connect(g); g.connect(master); n.start();
      const birds = setInterval(() => { if (S.muted) return; const t = A.currentTime; const b = 2400 + Math.random() * 1400; for (let i = 0; i < 2 + Math.random() * 3; i++) tone('sine', b, t + i * .11, .01, .025, .07, b * 1.3); }, 3200);
      amb = { n, birds };
    } else if (!on && amb) { amb.n.stop(); clearInterval(amb.birds); amb = null; }
  },
};
