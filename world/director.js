/* director.js: the cinema camera. A list of beats (camera stops). Between beats the camera flies
   a lifted arc like a drone; at a beat it breathes (slow push-in and drift). Input: scroll/wheel,
   swipe, arrow keys/space, the progress rail, or autoplay. Shows the title card for each beat. */
import * as THREE from 'three';

const V = (a, out = new THREE.Vector3()) => out.set(a[0], a[1], a[2]);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const $ = s => document.querySelector(s);
// scenes that frame their own portrait shots; every other beat gets a wider lens on tall screens
const SELF_PORTRAIT = new Set(['ailab', 'team']);

export class Director {
  constructor({ R, scenes, order, content, sfx, quality }) {
    this.R = R; this.sfx = sfx; this.scenes = scenes; this.content = content;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // the beat list: an aerial opening, then every scene's beats in story order
    this.beats = [{ scene: null, i: 0, cam: { pos: [26, 175, 215], look: [0, 0, 6], fov: 34, aperture: .0002 }, title: { kicker: 'Pratham Gupta · MBA 2027', big: 'I find the friction.', small: 'Then I fix it.', opening: true } }];
    for (const id of order) (scenes[id].beats || []).forEach((bt, i) => this.beats.push(Object.assign({ scene: id, i }, bt)));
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
    const drift = this.reduced ? 0 : Math.sin(t * .18) * .035, push = this.reduced ? 0 : Math.min(t, 12) * .006;
    const off = p.sub(l); off.applyAxisAngle(UP, drift).multiplyScalar(1 - push);
    this.pos.copy(l).add(off); this.look.copy(l);
    this.cam.fov = this._fov(bt);
  }
  // tall screens: dolly back along the view line so the subject keeps its width
  _pos(bt, out) {
    const c = bt.cam, a = this.cam.aspect, p = V(c.pos, out);
    if (a >= .95 || SELF_PORTRAIT.has(bt.scene) || !bt.scene) return p;
    const k = Math.min(1.3, 1 + (.95 / a - 1) * .28), l = V(c.look, _e);
    return p.sub(l).multiplyScalar(k).add(l);
  }
  _fov(bt) {
    const f = bt.cam.fov || 30, a = this.cam.aspect;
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
    this.sfx.play('whoosh');
    this._title(n);
  }
  next(user = true) { if (this.to < this.beats.length - 1) this.go(this.to + 1, user); else if (!user) { this.autoplay = false; this._syncPlay(); } }
  prev() { this.go(this.to - 1); }
  jump(id, beat = 0) { const n = this.beats.findIndex(b => b.scene === id && b.i === beat); if (n >= 0) { this.from = this.to = n; this.k = 1; this.since = 0; this._title(n, true); this._fire(); } }
  _fire() { const bt = this.beats[this.to]; const sc = bt.scene && this.scenes[bt.scene]; if (sc && sc.onBeat) try { sc.onBeat(bt.i); } catch (e) { console.warn(e); } this._fired = true; }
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
      if (this.autoplay && this.since > (B.hold || this.hold)) this.next(false);
    }
    this.cam.position.copy(this.pos); this.cam.lookAt(this.look); this.cam.updateProjectionMatrix();
    this.R.focus(this.pos.distanceTo(this.look), (B.cam.aperture ?? .001) * (this.k < 1 ? .3 : 1));
    // aerial shots see the whole town; street shots stop at ~560 units so far blocks aren't drawn
    { const fa = this.beats[this.from].scene ? 560 : 1150, fb = B.scene ? 560 : 1150, e = this.k < 1 ? ease(this.k) : 1; this.R.range(fa + (fb - fa) * e); }
    this.R.aim(this.look.x, this.look.z);
    const cta = !!(this.k >= 1 && B.title && B.title.cta);
    if (cta !== this._cta) { this._cta = cta; document.body.classList.toggle('cta', cta); if (cta) dispatchEvent(new CustomEvent('film:cta')); }
  }
  /* ---------- UI ---------- */
  _ui() {
    const rail = $('#rail'); if (!rail) return;
    // one dot per beat, grouped by scene
    let html = '', prev = undefined;
    this.beats.forEach((bt, n) => {
      if (bt.scene !== prev) { if (prev !== undefined) html += '</span>'; const pl = bt.scene ? this.content.placeById(bt.scene) : null; html += `<span class="grp" style="--c:${pl ? pl.color : '#FF6A2B'}" title="${pl ? pl.name : 'Start'}">`; prev = bt.scene; }
      const t = bt.title || {}, pn = bt.scene ? this.content.placeById(bt.scene) : null, lab = [pn ? pn.name : 'Opening', [t.big, t.small].filter(Boolean).join(' ')].filter(Boolean).join(': ').replace(/"/g, '&quot;');
      html += `<button type="button" class="dot" data-n="${n}" aria-label="${lab}"></button>`;
    });
    rail.innerHTML = html + '</span>';
    rail.addEventListener('click', e => { const d = e.target.closest('.dot'); if (d) this.go(+d.dataset.n); });
    $('#prev') && $('#prev').addEventListener('click', () => this.prev());
    $('#next') && $('#next').addEventListener('click', () => this.next());
    $('#play') && $('#play').addEventListener('click', () => { this.autoplay = !this.autoplay; if (this.autoplay && this.k >= 1 && this.since > 2) this.since = this.hold - 1.5; this._syncPlay(); });
    this._syncPlay();
  }
  _syncPlay() { const b = $('#play'); if (b) { b.classList.toggle('on', this.autoplay); b.setAttribute('aria-label', this.autoplay ? 'Pause' : 'Play'); b.setAttribute('aria-pressed', String(this.autoplay)); } }
  _title(n, instant) {
    const bt = this.beats[n], t = bt.title || {}, card = $('#title');
    document.querySelectorAll('#rail .dot').forEach((d, i) => { d.classList.toggle('on', i === n); d.classList.toggle('past', i < n); if (i === n) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
    if (!card) return;
    const pl = bt.scene ? this.content.placeById(bt.scene) : null;
    card.style.setProperty('--c', pl ? pl.color : '#FF6A2B');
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
    cv.addEventListener('click', e => { const c = hit(e.clientX, e.clientY); if (c) { this.sfx.play('click'); c.onClick(); } });
    let hv = 0; cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const now = performance.now(); if (now - hv < 120) return; hv = now; cv.style.cursor = hit(e.clientX, e.clientY) ? 'pointer' : ''; });
  }
}
