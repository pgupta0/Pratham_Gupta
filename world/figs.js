/* figs.js: original toy figures (our own design: rounded block head, tapered torso, round hands).
   Every body part is one shared InstancedMesh, so a crowd of 150 figures costs ~16 draw calls.
   Figures animate in stop-motion steps (12 poses a second) like a brick film; the camera stays smooth.

   const crowd = new Crowd({ quality, max: 160 }); scene.add(crowd.group);
   const f = crowd.add({ x, y, z, ry, pose: 'idle'|'walk'|'run'|'wave'|'cheer'|'point'|'sit'|'type'|'talk'|'carry'|'clap',
                         skin, shirt, pants, hair: 'short'|'quiff'|'long'|'bun'|'cap'|'helmet'|'none', hairColor, hatColor,
                         suit: tieColor (adds white shirt front + tie), tie: false (open collar, no tie), beard: stubble colour,
                         vest: hi-vis colour, s: scale, parent: Object3D });
   f.x/f.y/f.z/f.ry/f.pose/f.visible can be changed any time; crowd.update(t) each frame.
   Units: studs (a figure stands ~4.4 tall; y is in world units here, not plates). Faces +z when ry = 0. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materials } from './bricks.js';

export const SKIN = ['#C68642', '#8D5524', '#E0AC69', '#A0522D', '#F1C27D', '#6B3E26'];
export const SHIRT = ['#C91A09', '#0055BF', '#F2CD37', '#237841', '#FE8A18', '#F2F3F2', '#36AEBF', '#C870A0', '#1E2226', '#A0BCAC'];
export const PANTS = ['#1E2226', '#0A3463', '#6C6E68', '#958A73', '#582A12', '#0055BF'];
const HAIRC = ['#1E2226', '#2B1B12', '#582A12', '#1E2226', '#3B2A20'];

function taper(w, h, d, k) {
  const g = new RoundedBoxGeometry(w, h, d, 2, .12); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + h / 2) / h; p.setX(i, p.getX(i) * (1 - (1 - k) * t)); }
  g.computeVertexNormals(); return g;
}
const mv = (g, x, y, z) => { g.translate(x, y, z); return g; };
function partGeos(low) {
  const s = low ? 8 : 16;
  const capsule = (r, l) => new THREE.CapsuleGeometry(r, l, 3, s);
  return {
    leg: mv(new RoundedBoxGeometry(.82, 1.45, 1.0, 2, .1), 0, -.72, 0),
    foot: mv(new RoundedBoxGeometry(.82, .3, 1.15, 2, .1), 0, -1.3, .1),
    hips: mv(new RoundedBoxGeometry(1.78, .32, 1.0, 2, .1), 0, .16, 0),
    torso: mv(taper(1.8, 1.5, .95, .76), 0, .75, 0),
    neck: mv(new THREE.CylinderGeometry(.3, .3, .2, s), 0, .1, 0),
    head: mv(new RoundedBoxGeometry(1.15, 1.02, 1.02, 3, .3), 0, .51, 0),
    eye: (() => { const g = capsule(.07, .1); g.translate(0, 0, 0); return g; })(),
    brow: new RoundedBoxGeometry(.24, .05, .04, 1, .02),
    mouth: (() => { const g = new THREE.TorusGeometry(.17, .035, 6, 12, Math.PI * .85); g.rotateZ(Math.PI + Math.PI * .075); return g; })(),
    arm: (() => { const g = capsule(.21, .78); g.translate(0, -.55, 0); return g; })(),
    hand: new THREE.SphereGeometry(.22, s, s / 2),
    shirtFront: (() => { const g = new THREE.BufferGeometry(); const v = [-.28, 1.5, 0, .28, 1.5, 0, 0, .55, 0]; g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; })(),
    tie: (() => { const g = new THREE.BufferGeometry(); const v = [-.07, 1.42, 0, .07, 1.42, 0, -.1, .7, 0, .1, .7, 0, 0, .58, 0]; g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3]); g.computeVertexNormals(); return g; })(),
    vest: mv(taper(1.86, 1.1, 1.0, .8), 0, .62, 0),
    hairShort: (() => { const a = new RoundedBoxGeometry(1.22, .45, 1.1, 3, .22); a.translate(0, 1.0, -.03); const b = new RoundedBoxGeometry(1.22, .55, .3, 2, .12); b.translate(0, .72, -.44); return mergeGeometries([a.toNonIndexed(), b.toNonIndexed()]); })(),
    // swept-up quiff: short back and sides with a lifted front, like Pratham's own hair
    hairQuiff: (() => {
      // one smooth block whose top rises toward the front, plus short back and sides
      const a = new RoundedBoxGeometry(1.22, .44, 1.1, 4, .2), p = a.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); if (y > -.05) { const k = (z + .55) / 1.1; p.setY(i, y + k * k * .34 * (y + .05) / .27); p.setZ(i, z + Math.max(0, y) * k * .12); } }
      a.computeVertexNormals(); a.translate(0, 1.0, -.03);
      const b = new RoundedBoxGeometry(1.21, .5, .3, 2, .12); b.translate(0, .74, -.45);
      return mergeGeometries([a.toNonIndexed(), b.toNonIndexed()]); })(),
    // light stubble: a thin shell flush with the jaw
    beard: (() => { const a = new RoundedBoxGeometry(1.168, .3, 1.036, 3, .14); a.translate(0, .16, 0); return a; })(),
    hairLong: (() => { const a = new RoundedBoxGeometry(1.24, .45, 1.12, 3, .22); a.translate(0, 1.0, -.02); const b = new RoundedBoxGeometry(1.3, 1.25, .36, 2, .15); b.translate(0, .45, -.45); return mergeGeometries([a.toNonIndexed(), b.toNonIndexed()]); })(),
    hairBun: (() => { const a = new RoundedBoxGeometry(1.22, .42, 1.1, 3, .2); a.translate(0, 1.0, -.03); const b = new THREE.SphereGeometry(.32, s, s / 2); b.translate(0, 1.25, -.45); return mergeGeometries([a.toNonIndexed(), b.toNonIndexed()]); })(),
    cap: (() => { const a = new THREE.SphereGeometry(.64, s, s / 2, 0, Math.PI * 2, 0, Math.PI / 2); a.scale(1, .7, 1); a.translate(0, .98, 0); const b = new THREE.CylinderGeometry(.55, .55, .06, s, 1, false, -Math.PI / 2, Math.PI); b.scale(1, 1, 1.2); b.translate(0, .98, .3); return mergeGeometries([a.toNonIndexed(), b.toNonIndexed()]); })(),
    helmet: (() => { const a = new THREE.SphereGeometry(.7, s, s / 2, 0, Math.PI * 2, 0, Math.PI / 2); a.scale(1, .75, 1); a.translate(0, .95, 0); const b = new THREE.CylinderGeometry(.78, .78, .06, s); b.translate(0, .95, 0); return mergeGeometries([a.toNonIndexed(), b.toNonIndexed()]); })(),
  };
}

const POSES = ['idle', 'walk', 'run', 'wave', 'cheer', 'point', 'sit', 'type', 'talk', 'carry', 'clap'];
export class Crowd {
  constructor({ quality = 'high', max = 160 } = {}) {
    this.max = max; this.figs = []; this.group = new THREE.Group(); this.group.name = 'crowd';
    const M = materials(quality), G = partGeos(quality === 'low');
    const black = new THREE.MeshStandardMaterial({ color: '#141414', roughness: .35 });
    const parts = ['legL', 'legR', 'footL', 'footR', 'hips', 'torso', 'neck', 'head', 'armL', 'armR', 'handL', 'handR', 'eyeL', 'eyeR', 'browL', 'browR', 'mouth', 'shirtFront', 'tie', 'vest', 'hairShort', 'hairQuiff', 'beard', 'hairLong', 'hairBun', 'cap', 'helmet'];
    const geoOf = { legL: G.leg, legR: G.leg, footL: G.foot, footR: G.foot, armL: G.arm, armR: G.arm, handL: G.hand, handR: G.hand, eyeL: G.eye, eyeR: G.eye, browL: G.brow, browR: G.brow };
    this.im = {};
    for (const p of parts) {
      const g = geoOf[p] || G[p];
      const mat = ['eyeL', 'eyeR', 'browL', 'browR', 'mouth'].includes(p) ? black : ['shirtFront', 'tie'].includes(p) ? new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .35, side: THREE.DoubleSide }) : M.plastic;
      const m = new THREE.InstancedMesh(g, mat, max); m.count = 0; m.castShadow = !['eyeL', 'eyeR', 'browL', 'browR', 'mouth', 'shirtFront', 'tie'].includes(p); m.receiveShadow = true;
      m.frustumCulled = false; this.im[p] = m; this.group.add(m);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    }
    this.zero = new THREE.Matrix4().makeScale(0, 0, 0);
  }
  add(o = {}) {
    if (this.figs.length >= this.max) return null;
    const R = Math.random;
    const f = Object.assign({
      x: 0, y: 0, z: 0, ry: 0, pose: 'idle', visible: true, s: 1, phase: R() * 10, speed: 1,
      skin: SKIN[Math.floor(R() * SKIN.length)], shirt: SHIRT[Math.floor(R() * SHIRT.length)], pants: PANTS[Math.floor(R() * PANTS.length)],
      hair: R() < .55 ? 'short' : R() < .6 ? 'long' : 'bun', hairColor: HAIRC[Math.floor(R() * HAIRC.length)], hatColor: '#F2CD37',
      suit: null, vest: null, parent: null, blink: R() * 4,
    }, o);
    f.i = this.figs.length; this.figs.push(f);
    const set = (p, c) => this.im[p].setColorAt(f.i, new THREE.Color(c));
    ['legL', 'legR', 'hips'].forEach(p => set(p, f.pants)); ['footL', 'footR'].forEach(p => set(p, f.shoes || '#1E2226'));
    ['torso', 'armL', 'armR'].forEach(p => set(p, f.shirt)); ['neck', 'head', 'handL', 'handR'].forEach(p => set(p, f.skin));
    ['hairShort', 'hairQuiff', 'hairLong', 'hairBun'].forEach(p => set(p, f.hairColor)); set('beard', f.beard || '#3A2A22'); set('cap', f.hatColor); set('helmet', f.hatColor);
    set('shirtFront', '#F4F4F4'); set('tie', f.suit || '#C91A09'); set('vest', f.vest || '#B8E62E');
    ['eyeL', 'eyeR', 'browL', 'browR', 'mouth'].forEach(p => set(p, '#141414'));
    for (const m of Object.values(this.im)) { m.count = this.figs.length; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    return f;
  }
  update(t) {
    // setMatrixAt copies each transform, so the whole crowd can share this scratch space.
    const torso = new THREE.Matrix4(), neck = new THREE.Matrix4(), head = new THREE.Matrix4();
    const openEyes = new THREE.Matrix4(), closedEyes = new THREE.Matrix4().makeScale(1, .15, 1);
    const base = new THREE.Matrix4(), M = new THREE.Matrix4(), J = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    const put = (p, i, m) => this.im[p].setMatrixAt(i, m);
    const joint = (px, py, pz, rx = 0, ry = 0, rz = 0) => J.compose(v.set(px, py, pz), q.setFromEuler(e.set(rx, ry, rz)), one);
    for (const f of this.figs) {
      const i = f.i;
      if (!f.visible) { for (const p in this.im) put(p, i, this.zero); continue; }
      const ph = t * f.speed + f.phase;
      let legL = 0, legR = 0, armL = 0, armR = 0, armLz = .08, armRz = -.08, bob = 0, headY = 0, headX = 0, torsoX = 0, sit = 0;
      switch (f.pose) {
        case 'walk': legL = Math.sin(ph * 7) * .55; legR = -legL; armL = -legL * .8; armR = legL * .8; bob = Math.abs(Math.cos(ph * 7)) * .08; break;
        case 'run': legL = Math.sin(ph * 11) * .9; legR = -legL; armL = -legL; armR = legL; bob = Math.abs(Math.cos(ph * 11)) * .2; torsoX = .12; break;
        case 'wave': armR = -2.6; armRz = -.3 + Math.sin(ph * 9) * .35; headY = .15; break;
        case 'cheer': armL = armR = -2.8; armLz = .35; armRz = -.35; bob = Math.max(0, Math.sin(ph * 8)) * .45; break;
        case 'clap': armL = armR = -1.2; armLz = -.35 - Math.abs(Math.sin(ph * 10)) * .25; armRz = -armLz; break;
        case 'point': armR = -1.55; headY = -.15; break;
        case 'sit': sit = 1; legL = legR = -1.57; armL = armR = -.45; break;
        case 'type': sit = f.stand ? 0 : 1; legL = legR = sit ? -1.57 : 0; armL = -1.15 + Math.sin(ph * 14) * .08; armR = -1.15 - Math.sin(ph * 14) * .08; headX = .18; break;
        case 'talk': armR = -.6 - Math.max(0, Math.sin(ph * 3)) * .6; headY = Math.sin(ph * 2) * .2; headX = Math.sin(ph * 5) * .05; break;
        case 'carry': armL = armR = -1.4; armLz = .02; armRz = -.02; legL = Math.sin(ph * 7) * (f.moving ? .45 : 0); legR = -legL; break;
        default: headY = Math.sin(ph * .7) * .25 * (Math.sin(ph * .23) > .6 ? 1 : 0); armL = Math.sin(ph * 1.3) * .03;
      }
      base.compose(v.set(f.x, f.y + bob - sit * 1.25, f.z), q.setFromEuler(e.set(0, f.ry, 0)), one.set(f.s, f.s, f.s)); one.set(1, 1, 1);
      if (f.parent) { f.parent.updateWorldMatrix(true, false); base.premultiply(f.parent.matrixWorld); }
      put('legL', i, M.multiplyMatrices(base, joint(-.43, 1.6, 0, legL))); put('footL', i, M);
      put('legR', i, M.multiplyMatrices(base, joint(.43, 1.6, 0, legR))); put('footR', i, M);
      put('hips', i, M.multiplyMatrices(base, joint(0, 1.6, 0)));
      torso.multiplyMatrices(base, joint(0, 1.92, 0, torsoX));
      put('torso', i, torso);
      const showSuit = !!f.suit, showVest = !!f.vest;
      put('shirtFront', i, showSuit ? M.multiplyMatrices(torso, joint(0, 0, .48)) : this.zero);
      put('tie', i, showSuit && f.tie !== false ? M.multiplyMatrices(torso, joint(0, 0, .485)) : this.zero);
      put('vest', i, showVest ? torso : this.zero);
      put('armL', i, M.multiplyMatrices(torso, joint(-.86, 1.3, 0, armL, 0, armLz)));
      put('handL', i, M.multiply(joint(0, -1.12, .04)));
      put('armR', i, M.multiplyMatrices(torso, joint(.86, 1.3, 0, armR, 0, armRz)));
      put('handR', i, M.multiply(joint(0, -1.12, .04)));
      neck.multiplyMatrices(torso, joint(0, 1.5, 0)); put('neck', i, neck);
      head.multiplyMatrices(neck, joint(0, .18, 0, headX, headY)); put('head', i, head);
      const blink = ((t + f.blink) % 4) < .1;
      const eyeS = blink ? closedEyes : openEyes;
      put('eyeL', i, M.multiplyMatrices(head, joint(-.22, .58, .5)).multiply(eyeS));
      put('eyeR', i, M.multiplyMatrices(head, joint(.22, .58, .5)).multiply(eyeS));
      put('browL', i, M.multiplyMatrices(head, joint(-.22, .78, .51, 0, 0, .12)));
      put('browR', i, M.multiplyMatrices(head, joint(.22, .78, .51, 0, 0, -.12)));
      put('mouth', i, M.multiplyMatrices(head, joint(0, .33, f.beard ? .535 : .5)));
      put('beard', i, f.beard ? head : this.zero);
      const hairs = { short: 'hairShort', quiff: 'hairQuiff', long: 'hairLong', bun: 'hairBun', cap: 'cap', helmet: 'helmet' };
      for (const [k, p] of Object.entries(hairs)) put(p, i, f.hair === k ? head : this.zero);
    }
    for (const m of Object.values(this.im)) m.instanceMatrix.needsUpdate = true;
  }
}
