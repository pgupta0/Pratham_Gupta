/* director.js: the cinema camera. A list of beats (camera stops). Between beats the camera flies
   a lifted arc like a drone; at a beat it breathes (slow push-in and drift). Input: scroll/wheel,
   swipe, arrow keys/space, the progress rail, or autoplay. Shows the title card for each beat. */
import * as THREE from 'three';
import { OPENING, OPENING_TITLE, chapterById, sentences } from './story.js';
import { Narrator } from './narrator.js';

const V = (a, out = new THREE.Vector3()) => out.set(a[0], a[1], a[2]);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const $ = s => document.querySelector(s);
// scenes that frame their own portrait shots; every other beat gets a wider lens on tall screens
const SELF_PORTRAIT = new Set(['ailab', 'team']);
const WIDE = 1.18;
// every scene shot is pulled back along its line of sight by this much, so signs and people sit inside the frame
// (a shot can set cam.zoom to its own factor, 1 = as composed)
const PULL = 1.42;

export class Director {
  constructor({ R, scenes, order, content, sfx, quality }) {
    this.R = R; this.sfx = sfx; this.scenes = scenes; this.content = content;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // the beat list: an aerial opening, then every scene's beats in story order
    this.beats = [{ scene: null, i: 0, key: 'opening', say: OPENING, cam: { pos: [26, 175, 215], look: [0, 0, 6], fov: 34, aperture: .0002 }, title: Object.assign({ opening: true }, OPENING_TITLE) }];
    // every shot gets its line of the story (story.js); a scene with more shots than lines stays quiet on the extras
    // a chapter in story.js may pick which of its scene's shots play, in what order (shots), retitle them (titles)
    // and attach a link button (link); the scene still sees each shot by its own index i
    for (const id of order) {
      const ch = chapterById(id), own = scenes[id].beats || [], shots = ch && ch.shots ? ch.shots : own.map((_, i) => i);
      shots.forEach((ref, n) => {
        // a shot is an index into this chapter's scene, or 'scene:index' to borrow a shot from another block
        const [sid, i] = typeof ref === 'string' ? [ref.split(':')[0], +ref.split(':')[1]] : [id, ref];
        const bt = (scenes[sid] && scenes[sid].beats || [])[i]; if (!bt) return;
        const title = ch && ch.titles && ch.titles[n] ? Object.assign({}, bt.title, ch.titles[n]) : bt.title;
        const cam = ch && ch.cams && ch.cams[n] ? Object.assign({}, bt.cam, ch.cams[n]) : bt.cam;
        this.beats.push(Object.assign({}, bt, { scene: sid, chapter: id, i, key: `${id}-${n}`, say: ch && ch.lines[n], title, cam, link: ch && ch.link }));
      });
    }
    this.narr = new Narrator(sfx);
    this.cur = 0; this.from = 0; this.to = 0; this.k = 1; this.dur = 1; this.since = 0; this.autoplay = false;
    this.hold = 7.5; this.idle = 0; this.cam = R.camera; this._st = {}; this._cta = false;
    this.pos = new THREE.Vector3(), this.look = new THREE.Vector3();
    this._place(this.beats[0], 0);
    this._ui();
    this._input();
    this._title(0, true);
  }
  _place(bt, t) {
    const p = this._pos(bt, _a), l = V(bt.cam.look, _b);
    // breathe: slow push-in and a small drift around the subject while holding a shot
    const drift = this.reduced ? 0 : Math.sin(t * .18) * .035, push = this.reduced ? 0 : Math.min(t, 14) * .0025;
    const off = p.sub(l); off.applyAxisAngle(UP, drift).multiplyScalar(1 - push);
    this.pos.copy(l).add(off); this.look.copy(l);
    this.cam.fov = this._fov(bt);
  }
  // tall screens: dolly back along the view line so the subject keeps its width
  _pos(bt, out) {
    const c = bt.cam, a = this.cam.aspect, p = V(c.pos, out);
    if (bt.scene && !SELF_PORTRAIT.has(bt.scene)) { const k = c.zoom ?? (c.dolly === false ? 1.12 : PULL), l = V(c.look, _e); p.sub(l).multiplyScalar(k).add(l); }
    if (a >= .95 || SELF_PORTRAIT.has(bt.scene) || !bt.scene || c.dolly === false) return p;   // dolly:false = the space behind is built up
    const k = Math.min(1.1, 1 + (.95 / a - 1) * .12), l = V(c.look, _e);   // small: every shot is already pulled back (PULL)
    return p.sub(l).multiplyScalar(k).add(l);
  }
  _fov(bt) {
    // every scene shot gets a wider lens than it was composed with, so the framing breathes
    let f = bt.cam.fov || 30; if (bt.scene && bt.cam.wide !== false) f = Math.min(60, f * WIDE);   // wide:false keeps a shot's own lens
    const a = this.cam.aspect;
    if (a >= .95 || SELF_PORTRAIT.has(bt.scene)) return f;
    const k = Math.min(1.45, Math.pow(.95 / a, .5));
    return Math.min(62, 2 * Math.atan(Math.tan(f * Math.PI / 360) * k) * 180 / Math.PI);
  }
  get beat() { return this.beats[this.to]; }
  stateFor(id) {
    const bt = this.beats[this.to], fr = this.beats[this.from];
    const here = bt.scene === id || (this.k < 1 && fr.scene === id);
    const st = this._st[id] || (this._st[id] = {}), on = bt.scene === id;
    st.here = here; st.beat = on ? bt.i : -1; st.since = on ? this.since : 0; st.near = on ? this.k : 0; st.moving = this.k < 1;
    return st;
  }
  go(n, user = true) {
    n = Math.max(0, Math.min(this.beats.length - 1, n));
    if (n === this.to && this.k >= 1) return;
    if (user) { this.autoplay = false; this._syncPlay(); }
    this.from = this.to; this.to = n; this.k = this.reduced ? 1 : 0;
    const a = V(this.beats[this.from].cam.pos, _a), b = V(this.beats[n].cam.pos, _b);
    this.dur = Math.max(1.5, Math.min(3.4, 1.2 + a.distanceTo(b) / 90));
    this.since = 0; this.idle = 0; this._fired = false;
    this.sfx.play('whoosh'); this.narr.stop(); this._sub(null); this._ch = []; this._said = false;
    // entering a new chapter: a chapter card plays over the flight
    const B = this.beats[n], A = this.beats[this.from];
    if (B.chapter && B.chapter !== A.chapter) this._chapter(B.chapter); else this._chapter(null);
    this._title(n);
  }
  next(user = true) { if (this.to < this.beats.length - 1) this.go(this.to + 1, user); else if (!user) { this.autoplay = false; this._syncPlay(); } }
  prev() { this.go(this.to - 1); }
  jump(id, beat = 0) { const n = this.beats.findIndex(b => b.scene === id && b.i === beat); if (n >= 0) { this.from = this.to = n; this.k = 1; this.since = 0; this._title(n, true); this._fire(); } }
  _fire() {
    const bt = this.beats[this.to]; const sc = bt.scene && this.scenes[bt.scene]; if (sc && sc.onBeat) try { sc.onBeat(bt.i); } catch (e) { console.warn(e); } this._fired = true;
    this._chapter(null);
    this._line(bt);
  }
  // a shot's line is told one sentence at a time: each one is captioned, and spoken if the voice is on
  _line(bt) {
    this._ch = this.started && bt.say ? sentences(bt.say) : []; this._ci = -1; this._said = !this._ch.length; this._saidAt = performance.now();
    if (this._ch.length) this._chunk();
  }
  _chunk() {
    const bt = this.beats[this.to];
    if (++this._ci >= this._ch.length) { this._said = true; this._saidAt = performance.now(); return; }
    const t = this._ch[this._ci], letter = String.fromCharCode(97 + this._ci);
    this._sub(t); this._chAt = performance.now();
    this._chRead = Math.max(1.7, t.split(/\s+/).length / 3.3 + .8);   // seconds to read it, when nothing is spoken
    this.narr.say(t, `${bt.key}-${letter}`, { last: this._ci === this._ch.length - 1 });
  }
  _tick() {
    if (this._said || !this._ch || !this._ch.length) return;
    const now = performance.now();
    const done = this.narr.on ? (now - this._chAt > 600 && this.narr.idle(this._ci === this._ch.length - 1 ? 260 : 420)) : (now - this._chAt) / 1000 > this._chRead;
    if (done) this._chunk();
  }
  // begin: called when the visitor presses play (speech needs a user gesture); says the current shot's line
  begin() { this.started = true; const bt = this.beats[this.to]; if (this.k >= 1 && bt.say) { this.since = 0; this.narr.stop(); this._line(bt); } }
  _sub(text) {
    const el = $('#sub'); if (!el) return;
    clearTimeout(this._subT);
    if (!text) { el.classList.remove('in'); return; }
    el.classList.remove('in');
    this._subT = setTimeout(() => { el.textContent = text; el.classList.add('in'); }, 250);
  }
  _chapter(id) {
    const el = $('#chapcard'); if (!el) return;
    document.body.classList.toggle('inchap', !!id);
    if (!id) { el.classList.remove('in'); return; }
    const ci = this.chapters ? this.chapters.findIndex(c => c.id === id) : -1, ch = chapterById(id), pl = this.content.placeById(id);
    el.style.setProperty('--c', pl ? pl.color : '#FF6A2B');
    el.querySelector('.cn').textContent = 'Chapter ' + String(ci + 1).padStart(2, '0');
    el.querySelector('.ct').textContent = ch ? ch.title : (pl ? pl.name : '');
    el.querySelector('.cw').textContent = ch ? ch.when : '';
    el.classList.add('in');
  }
  update(dt, t) {
    const B = this.beats[this.to];
    if (this.k < 1) {
      this.k = Math.min(1, this.k + dt / this.dur);
      const e = ease(this.k), A = this.beats[this.from];
      const pa = this._pos(A, _a), pb = this._pos(B, _b), la = V(A.cam.look, _c), lb = V(B.cam.look, _d);
      const lift = Math.min(70, pa.distanceTo(pb) * .28) * Math.sin(Math.PI * e);
      this.pos.lerpVectors(pa, pb, e); this.pos.y += lift;
      // look ahead a little during the flight, then settle on the subject
      this.look.lerpVectors(la, lb, Math.min(1, e * 1.15));
      { const fa = this._fov(A), fb = this._fov(B); this.cam.fov = fa + (fb - fa) * e; }
      if (this.k >= 1) this._fire();
    } else {
      if (!this._fired) this._fire();
      this.since += dt; this._place(B, this.since);
      // hold until the shot's own time has passed and its line has been said
      this._tick();
      if (this.autoplay && this.since > (B.hold || this.hold) && this._said && performance.now() - this._saidAt > 1000) this.next(false);
    }
    this.cam.position.copy(this.pos); this.cam.lookAt(this.look); this.cam.updateProjectionMatrix();
    if (this.k < 1) this.R.mood(this.beats[this.from].mood || 'day', B.mood || 'day', ease(this.k)); else this.R.mood(B.mood || 'day');
    this.sfx.night(this.R.night);
    if (this.narr.speaking !== this._spk) { this._spk = this.narr.speaking; document.body.classList.toggle('speaking', !!this._spk); }
    this.R.focus(this.pos.distanceTo(this.look), (B.cam.aperture ?? .001) * (this.k < 1 ? .3 : 1));
    // aerial shots see the whole town; street shots stop at ~560 units so far blocks aren't drawn
    { const fa = this.beats[this.from].scene ? 400 : 1150, fb = B.scene ? 400 : 1150, e = this.k < 1 ? ease(this.k) : 1; this.R.range(fa + (fb - fa) * e); }
    this.R.aim(this.look.x, this.look.z);
    const link = this.k >= 1 && B.link ? B.link : null;
    if (link !== this._link) { this._link = link; const el = $('#beatlink'); if (el) { if (link) { el.href = link[0]; el.querySelector('span').textContent = link[1]; } el.classList.toggle('in', !!link); el.tabIndex = link ? 0 : -1; } }
    const cta = !!(this.k >= 1 && B.title && B.title.cta);
    if (cta !== this._cta) { this._cta = cta; document.body.classList.toggle('cta', cta); if (cta) dispatchEvent(new CustomEvent('film:cta')); }
  }
  /* ---------- UI ---------- */
  _ui() {
    // chapters: one per scene, in story order
    this.chapters = [];
    this.beats.forEach((bt, n) => { if (bt.chapter && !this.chapters.find(c => c.id === bt.chapter)) this.chapters.push({ id: bt.chapter, n, place: this.content.placeById(bt.scene) }); });
    const list = $('#chaplist'), menu = $('#chapmenu');
    if (list) {
      list.innerHTML = this.chapters.map((c, i) => `<li><button type="button" data-n="${c.n}" style="--c:${c.place ? c.place.color : '#FF6A2B'}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${(chapterById(c.id) || {}).title || (c.place ? c.place.name : c.id)}</span><span class="y">${(chapterById(c.id) || {}).when || ''}</span></button></li>`).join('');
      list.addEventListener('click', e => { const b = e.target.closest('button[data-n]'); if (b) { this._menu(false); this.go(+b.dataset.n); } });
    }
    $('#chapters') && $('#chapters').addEventListener('click', () => this._menu(true));
    $('#chapclose') && $('#chapclose').addEventListener('click', () => this._menu(false));
    menu && menu.addEventListener('click', e => { if (e.target === menu) this._menu(false); });
    menu && menu.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.stopPropagation(); this._menu(false); }
      else if (e.key === 'Tab') { const f = [...menu.querySelectorAll('button')]; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
    });
    $('#prev') && $('#prev').addEventListener('click', () => this.prev());
    $('#next') && $('#next').addEventListener('click', () => this.next());
    $('#play') && $('#play').addEventListener('click', () => { this.autoplay = !this.autoplay; if (this.autoplay && this.k >= 1 && this.since > 2) this.since = this.hold - 1.5; this._syncPlay(); });
    this._syncPlay();
  }
  _menu(on) {
    const menu = $('#chapmenu'); if (!menu) return;
    if (on) {
      this._opener = document.activeElement; menu.classList.add('on'); document.body.classList.add('modal');
      const cur = this.beats[this.to].chapter;
      menu.querySelectorAll('#chaplist button').forEach(b => { const c = this.chapters.find(c => c.n === +b.dataset.n); if (c && c.id === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      ['header.top', '.hud', '#film'].forEach(s => { const el = $(s); if (el) el.inert = true; });
      setTimeout(() => (menu.querySelector('#chaplist button[aria-current]') || menu.querySelector('#chaplist button')).focus({ preventScroll: true }), 40);
    } else if (menu.classList.contains('on')) {
      menu.classList.remove('on'); document.body.classList.remove('modal');
      ['header.top', '.hud', '#film'].forEach(s => { const el = $(s); if (el) el.inert = false; });
      if (this._opener && this._opener.focus) this._opener.focus({ preventScroll: true });
    }
  }
  _syncPlay() { const b = $('#play'); if (b) { b.classList.toggle('on', this.autoplay); b.setAttribute('aria-label', this.autoplay ? 'Pause' : 'Play'); b.setAttribute('aria-pressed', String(this.autoplay)); } }
  _title(n, instant) {
    const bt = this.beats[n], t = bt.title || {}, card = $('#title');
    const pl = bt.chapter ? this.content.placeById(bt.chapter) : null, col = pl ? pl.color : '#FF6A2B';
    // chapter label and the hairline progress in the bottom band
    const ci = this.chapters ? this.chapters.findIndex(c => c.id === bt.chapter) : -1, hud = $('.hud');
    if (hud) hud.style.setProperty('--c', col);
    if ($('#chapn')) $('#chapn').textContent = ci >= 0 ? String(ci + 1).padStart(2, '0') : '';
    if ($('#chapt')) $('#chapt').textContent = bt.chapter ? ((chapterById(bt.chapter) || {}).title || (pl && pl.name)) : 'Pratham Gupta';
    if ($('#progbar')) $('#progbar').style.width = (n / Math.max(1, this.beats.length - 1) * 100).toFixed(2) + '%';
    if (n > 0) document.body.classList.add('moved');
    if (!card) return;
    card.style.setProperty('--c', col);
    card.classList.remove('in'); card.classList.toggle('opening', !!t.opening);
    clearTimeout(this._tt);
    const show = () => {
      card.querySelector('.k').textContent = t.kicker || (pl && bt.i > 0 ? pl.name : '') || '';
      card.querySelector('.b').textContent = t.big || '';
      card.querySelector('.s').textContent = t.small || '';
      card.classList.toggle('empty', !t.big && !t.small);
      card.classList.add('in');
      const live = $('#live'); if (live) live.textContent = [t.kicker, t.big, t.small].filter(Boolean).join('. ');
    };
    if (instant) show(); else this._tt = setTimeout(show, Math.min(1400, this.dur * 650));
  }
  _input() {
    let acc = 0, lock = 0;
    const blocked = () => document.body.classList.contains('modal') || !document.body.classList.contains('playing');
    addEventListener('wheel', e => {
      if (blocked()) return;
      e.preventDefault(); const now = performance.now(); if (now < lock) { acc = 0; return; }
      acc += e.deltaY + e.deltaX; if (Math.abs(acc) > 70) { acc > 0 ? this.next() : this.prev(); acc = 0; lock = now + 900; }
    }, { passive: false });
    addEventListener('keydown', e => {
      if (blocked() || (e.target.closest && e.target.closest('input,textarea'))) return;
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key) && !(e.key === ' ' && e.target.tagName === 'BUTTON')) { e.preventDefault(); this.next(); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); this.prev(); }
      else if (e.key === 'Home') this.go(0); else if (e.key === 'End') this.go(this.beats.length - 1);
    });
    let sx = 0, sy = 0, st = 0;
    const cv = document.getElementById('film');
    cv.addEventListener('touchstart', e => { const p = e.touches[0]; sx = p.clientX; sy = p.clientY; st = performance.now(); }, { passive: true });
    cv.addEventListener('touchend', e => { const p = e.changedTouches[0], dx = p.clientX - sx, dy = p.clientY - sy; if (performance.now() - st > 800) return; if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return; (Math.abs(dy) > Math.abs(dx) ? dy < 0 : dx < 0) ? this.next() : this.prev(); }, { passive: true });
    // click things in the scene
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const hit = (x, y) => {
      ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, this.cam);
      const list = []; for (const s of Object.values(this.scenes)) if (s.clickables && this.stateFor(s.id).here) for (const c of s.clickables) list.push(c);
      let best = null, bd = Infinity;
      for (const c of list) { const h = ray.intersectObject(c.object, true)[0]; if (h && h.distance < bd) { bd = h.distance; best = c; } }
      return best;
    };
    cv.addEventListener('click', e => {
      const c = hit(e.clientX, e.clientY);
      if (c) { this.sfx.play('click'); c.onClick(); return; }
      if (document.body.classList.contains('cta')) return;
      e.clientX < innerWidth * .25 ? this.prev() : this.next();
    });
    let hv = 0; cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const now = performance.now(); if (now - hv < 120) return; hv = now; cv.style.cursor = hit(e.clientX, e.clientY) ? 'pointer' : ''; });
  }
}
