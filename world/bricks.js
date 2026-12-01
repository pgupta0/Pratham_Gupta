/* bricks.js: a real brick system. Every piece is modelled: bevelled edges catch the light,
   seams show between bricks, and studs sit only where nothing covers them.

   UNITS: x and z in STUDS (1 unit = 1 stud pitch). y is counted in PLATES (1 plate = 0.4 units;
   a brick is 3 plates = 1.2 units). World position of plate level y is y * PH.
   A builder places pieces on an integer grid: (x, z) = the piece's minimum corner in studs,
   y = the plate level of its bottom. Pieces may also be given fractional x/z if needed.

   const b = new Builder({ quality });          // static world (instanced, chunked for culling)
   const a = b.assembly();                       // a movable model (merged into few meshes, a THREE.Group)
   ...place pieces on a or b...
   a.finish() -> THREE.Group (local coords; move/rotate it freely)
   b.finish(scene)                               // builds all instanced meshes

   Pieces (all return the builder for chaining unless noted):
     brick(x, y, z, l, w, c, o)   l along x, w along z; o: { h: plates (3), kind: 'brick'|'plate'|'tile',
                                   mat: 'plastic'|'trans'|'metal'|'rubber'|'glow'|'pearl', studs: true }
     plate(x,y,z,l,w,c,o)  tile(x,y,z,l,w,c,o)
     fill(x, y, z, sx, sPlates, sz, c, o)      solid volume, real bond pattern (o.kind 'brick'|'plate')
     wall(x, y, z, len, axis, courses, c, o)   1-stud thick wall along 'x' or 'z', running bond;
                                   o.holes: [{ at, len, from, to }] (stud offset along the wall, course range)
     tiles(x, y, z, sx, sz, c, o)  smooth surface (roads, floors, roof tops)
     plates(x, y, z, sx, sz, c, o)
     round(x, y, z, c, o)          o: { d: 1|2, h: plates, mat }   (x,z = min corner)
     cone(x, y, z, c, o)
     slope(x, y, z, l, dir, c, o)  45° slope, 2 studs deep, falling towards dir 'n'|'s'|'e'|'w' (n = -z)
     leaf(x, y, z, s, c)           organic leaf piece (trees, bushes); x,z,y = centre (studs, plates)
     print(x, y, z, w, h, draw, o) printed panel: draw(ctx, W, H) on a canvas; o: { face: 'n'|'s'|'e'|'w'|'top',
                                   px: pixels per stud (64), glow: bool } -> returns the mesh (texture in mesh.material.map)
     mesh(object3d)                add any custom THREE object
     baseplate(x, z, sx, sz, c)    ground plate, studded
   Helpers: C (colour palette), PH, BH, stats()
*/
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PH = 0.4, BH = 1.2, GAP = 0.025, CH = 0.045;   // plate height, brick height, seam gap, chamfer
export const C = {
  white: '#F2F3F2', lightGray: '#A0A5A9', darkGray: '#6C6E68', black: '#1E2226', red: '#C91A09', darkRed: '#720E0F',
  yellow: '#F2CD37', brightYellow: '#FFE033', orange: '#FE8A18', blue: '#0055BF', darkBlue: '#0A3463', azure: '#36AEBF',
  skyBlue: '#7DBFDD', green: '#237841', brightGreen: '#4B9F4A', lime: '#BBE90B', darkGreen: '#184632', sandGreen: '#A0BCAC',
  tan: '#E4CD9E', darkTan: '#958A73', brown: '#582A12', reddishBrown: '#7A3B1E', nougat: '#D09168', pink: '#FC97AC',
  magenta: '#C870A0', lavender: '#CDA4DE', purple: '#81007B', coral: '#FF698F', teal: '#069D9F', sand: '#D6C6A0',
  pearl: '#C9CACB', gold: '#DBAC34', silver: '#A5A9B4',
  tClear: '#F4F7FA', tBlue: '#AEEFEC', tLightBlue: '#C1DFF0', tRed: '#C91A09', tYellow: '#F5CD2F', tGreen: '#84B68D', tOrange: '#F08F1C',
};

/* ------------------------------------------------------------------ geometry */
// chamfered box, centred at the origin. Flat-shaded bevels: crisp highlights on every edge.
function chamferBox(w, h, d, c = CH) {
  const hx = w / 2, hy = h / 2, hz = d / 2; c = Math.min(c, hx * .45, hy * .45, hz * .45);
  const tris = [];
  const poly = pts => { for (let i = 1; i < pts.length - 1; i++) tris.push(pts[0], pts[i], pts[i + 1]); };
  const P = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const s of [-1, 1]) {
    poly([P(s * hx, -(hy - c), -(hz - c)), P(s * hx, hy - c, -(hz - c)), P(s * hx, hy - c, hz - c), P(s * hx, -(hy - c), hz - c)]);
    poly([P(-(hx - c), s * hy, -(hz - c)), P(hx - c, s * hy, -(hz - c)), P(hx - c, s * hy, hz - c), P(-(hx - c), s * hy, hz - c)]);
    poly([P(-(hx - c), -(hy - c), s * hz), P(hx - c, -(hy - c), s * hz), P(hx - c, hy - c, s * hz), P(-(hx - c), hy - c, s * hz)]);
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    poly([P(a * hx, b * (hy - c), -(hz - c)), P(a * hx, b * (hy - c), hz - c), P(a * (hx - c), b * hy, hz - c), P(a * (hx - c), b * hy, -(hz - c))]);  // x-y edges
    poly([P(a * hx, -(hy - c), b * (hz - c)), P(a * hx, hy - c, b * (hz - c)), P(a * (hx - c), hy - c, b * hz), P(a * (hx - c), -(hy - c), b * hz)]);  // x-z edges
    poly([P(-(hx - c), a * hy, b * (hz - c)), P(hx - c, a * hy, b * (hz - c)), P(hx - c, a * (hy - c), b * hz), P(-(hx - c), a * (hy - c), b * hz)]);  // y-z edges
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const e of [-1, 1]) poly([P(a * hx, b * (hy - c), e * (hz - c)), P(a * (hx - c), b * hy, e * (hz - c)), P(a * (hx - c), b * (hy - c), e * hz)]);
  return fromTris(tris);
}
function fromTris(tris) {
  const pos = new Float32Array(tris.length * 3), nor = new Float32Array(tris.length * 3);
  const ab = new THREE.Vector3(), ac = new THREE.Vector3(), n = new THREE.Vector3(), ctr = new THREE.Vector3();
  for (let i = 0; i < tris.length; i += 3) {
    let [a, b, c] = [tris[i], tris[i + 1], tris[i + 2]];
    n.crossVectors(ab.subVectors(b, a), ac.subVectors(c, a)).normalize();
    ctr.copy(a).add(b).add(c).divideScalar(3);
    if (n.dot(ctr) < 0) { [b, c] = [c, b]; n.negate(); }
    [a, b, c].forEach((v, k) => { pos.set([v.x, v.y, v.z], (i + k) * 3); nor.set([n.x, n.y, n.z], (i + k) * 3); });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
}
const lathe = (pts, seg) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg); g.computeVertexNormals(); return g; };
const GEO = new Map();
function geo(key, make) { if (!GEO.has(key)) { const g = make(); g.deleteAttribute('uv'); g.computeBoundingSphere(); GEO.set(key, g); } return GEO.get(key); }
let SEG = 12;
const G = {
  box: (l, w, h) => geo(`box${l}x${w}x${h}`, () => chamferBox(l - GAP, h * PH - GAP * .6, w - GAP)),
  stud: () => geo('stud', () => lathe([[0, 0], [.3, 0], [.3, .135], [.285, .17], [.24, .185], [0, .185]], SEG)),
  round: (d, h) => geo(`round${d}x${h}`, () => { const r = d / 2 - GAP / 2, H = h * PH - GAP * .6; return lathe([[0, 0], [r - .03, 0], [r, .03], [r, H - .035], [r - .035, H], [0, H]], d > 1 ? SEG * 2 : SEG); }),
  cone: (d, h) => geo(`cone${d}x${h}`, () => { const r = d / 2 - GAP / 2, H = h * PH - GAP * .6; return lathe([[0, 0], [r, 0], [r, H * .22], [r * .48, H], [0, H]], SEG); }),
  slope: (l) => geo(`slope${l}`, () => {
    const s = new THREE.Shape([[0, 0], [2 - GAP, 0], [2 - GAP, .14], [1, BH - GAP * .6], [0, BH - GAP * .6]].map(([a, b]) => new THREE.Vector2(a, b)));
    const g = new THREE.ExtrudeGeometry(s, { depth: l - GAP, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 1 });
    g.rotateY(-Math.PI / 2); g.translate((l - GAP) / 2, 0, 0); g.computeVertexNormals();   // depth runs along +x; profile in (z, y)
    return g.toNonIndexed();
  }),
  leaf: () => geo('leaf', () => { const g = new THREE.IcosahedronGeometry(1, 0).toNonIndexed(); g.scale(1, .42, 1); g.computeVertexNormals(); return g; }),
};

/* ------------------------------------------------------------------ materials */
// a touch of surface variation (fingerprints, moulding) so plastic doesn't look like a render
function plasticFX(m) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed,1.0)).xyz;\n#ifdef USE_INSTANCING\nvWP = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP;
      float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float smudge = vn(vWP * 2.3) * .6 + vn(vWP * 9.0) * .4;
      roughnessFactor = clamp(roughnessFactor * (0.72 + smudge * 0.6), 0.05, 1.0);`);
  };
  m.customProgramCacheKey = () => 'plasticFX';
  return m;
}
let MATS = null;
export function materials(quality) {
  if (MATS) return MATS;
  const hi = quality !== 'low';
  const P = (o) => hi ? new THREE.MeshPhysicalMaterial(o) : new THREE.MeshStandardMaterial(o);
  MATS = {
    plastic: plasticFX(P(hi ? { color: '#ffffff', roughness: .26, metalness: 0, clearcoat: .35, clearcoatRoughness: .18, specularIntensity: .7, envMapIntensity: 1 } : { color: '#ffffff', roughness: .3, metalness: 0, envMapIntensity: 1 })),
    trans: hi ? new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .04, metalness: 0, transmission: 1, thickness: .6, ior: 1.46, specularIntensity: 1, envMapIntensity: 1.1 })
      : new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .05, transparent: true, opacity: .45, envMapIntensity: 1.3 }),
    metal: P({ color: '#ffffff', roughness: .22, metalness: 1, envMapIntensity: 1.2 }),
    pearl: P({ color: '#ffffff', roughness: .35, metalness: .6, envMapIntensity: 1.1 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .82, metalness: 0 }),
    glow: new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
  };
  MATS.plasticVC = plasticFX(MATS.plastic.clone()); MATS.plasticVC.vertexColors = true;
  for (const k of ['trans', 'metal', 'pearl', 'rubber', 'glow']) { MATS[k + 'VC'] = MATS[k].clone(); MATS[k + 'VC'].vertexColors = true; }
  return MATS;
}

/* ------------------------------------------------------------------ builder */
const CHUNK = 96;
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(1, 1, 1), tmpP = new THREE.Vector3();
let seedN = 1;
const jitter = () => { seedN = (seedN * 16807) % 2147483647; return seedN / 2147483647; };

export class Builder {
  constructor({ quality = 'high', merge = false, parent = null, groundStuds = true } = {}) {
    this.q = quality; SEG = quality === 'low' ? 7 : 12; this.merge = merge; this.parent = parent;
    this.groundStuds = groundStuds;
    this.mats = materials(quality);
    this.items = new Map();      // key -> { g, mat, list: [{m: Matrix4, c: Color}] }
    this.occ = new Set();        // "x,y,z" cells filled (x,z studs, y plates)
    this.offers = [];            // [x, z, yTop] stud positions offered by tops
    this.extra = [];             // custom meshes
    this.group = new THREE.Group();
    this.nPieces = 0;
  }
  assembly() { return new Builder({ quality: this.q, merge: true, parent: this }); }
  key(x, y, z) { return `${x},${y},${z}`; }
  filled(x, y, z) { return this.occ.has(this.key(Math.floor(x), y, Math.floor(z))); }
  mark(x, y, z, l, w, h, offer) {
    const x0 = Math.floor(x + 1e-6), z0 = Math.floor(z + 1e-6);
    for (let i = 0; i < l; i++) for (let k = 0; k < w; k++) {
      for (let j = 0; j < h; j++) this.occ.add(this.key(x0 + i, y + j, z0 + k));
      if (offer) this.offers.push([x + i + .5, z + k + .5, y + h]);
    }
  }
  add(g, matName, x, y, z, color, ry = 0, sx = 1, sy = 1, sz = 1) {
    const col = new THREE.Color(color);
    if (matName === 'plastic' || matName === 'rubber') col.offsetHSL(0, 0, (jitter() - .5) * .018);   // no two bricks quite alike
    if (matName === 'glow') col.multiplyScalar(2.2);
    const k = g.uuid + '|' + matName + (this.merge ? '' : '|' + Math.floor(x / CHUNK) + ',' + Math.floor(z / CHUNK));
    if (!this.items.has(k)) this.items.set(k, { g, mat: matName, list: [] });
    tmpQ.setFromEuler(tmpE.set(0, ry, 0));
    const rec = { m: new THREE.Matrix4().compose(tmpP.set(x, y, z), tmpQ, tmpS.set(sx, sy, sz)), c: col };
    this.items.get(k).list.push(rec);
    this.nPieces++;
    return rec;
  }
  /* --- pieces --- */
  brick(x, y, z, l, w, c, o = {}) {
    const kind = o.kind || 'brick', h = o.h || (kind === 'brick' ? 3 : 1), mat = o.mat || 'plastic';
    this.add(G.box(l, w, h), mat, x + l / 2, y * PH + (h * PH) / 2, z + w / 2, c);
    const studs = o.studs ?? (kind !== 'tile');
    const n0 = this.offers.length;
    this.mark(x, y, z, l, w, h, studs ? mat : null);
    if (studs) this._lastOffer(this.offers.length - n0, c, mat);
    return this;
  }
  _lastOffer(n, c, mat) { for (let i = this.offers.length - n; i < this.offers.length; i++) { const o = this.offers[i]; o[3] = c; o[4] = mat; } }
  plate(x, y, z, l, w, c, o = {}) { return this.brick(x, y, z, l, w, c, Object.assign({ kind: 'plate' }, o)); }
  tile(x, y, z, l, w, c, o = {}) { return this.brick(x, y, z, l, w, c, Object.assign({ kind: 'tile' }, o)); }
  fill(x, y, z, sx, sp, sz, c, o = {}) {
    const kind = o.kind || (sp % 3 === 0 ? 'brick' : 'plate'), h = kind === 'brick' ? 3 : 1;
    for (let yy = 0, layer = 0; yy < sp; yy += h, layer++) {
      const top = yy + h >= sp, k = top && o.top === 'tile' ? 'tile' : kind;
      this._cover(x, y + yy, z, sx, sz, c, { kind: k, h, mat: o.mat, flip: layer % 2 });
    }
    return this;
  }
  // cover a rectangle with the largest pieces that fit, staggered by `flip`
  _cover(x, y, z, sx, sz, c, o) {
    if (sx < 1 || sz < 1) { this.brick(x, y, z, sx, sz, c, { kind: o.kind, h: o.h, mat: o.mat, studs: false }); return; }
    const used = new Set(), sizes = o.flip ? [[2, 4], [4, 2], [2, 2], [1, 4], [4, 1], [1, 2], [2, 1], [1, 1]] : [[4, 2], [2, 4], [2, 2], [4, 1], [1, 4], [2, 1], [1, 2], [1, 1]];
    const off = o.flip ? 1 : 0;
    for (let k = 0; k < sz; k++) for (let i = 0; i < sx; i++) {
      if (used.has(i + ',' + k)) continue;
      for (const [l, w] of sizes) {
        if (i + l > sx || k + w > sz) continue;
        if ((i + off) % l && l > 1 && i === 0) { /* allow partial at edges */ }
        let ok = true; for (let a = 0; a < l && ok; a++) for (let b = 0; b < w; b++) if (used.has((i + a) + ',' + (k + b))) { ok = false; break; }
        if (!ok) continue;
        for (let a = 0; a < l; a++) for (let b = 0; b < w; b++) used.add((i + a) + ',' + (k + b));
        this.brick(x + i, y, z + k, l, w, c, { kind: o.kind, h: o.h, mat: o.mat, studs: o.studs });
        break;
      }
    }
  }
  wall(x, y, z, len, axis, courses, c, o = {}) {
    const h = o.h || 3, holes = o.holes || [], lens = [4, 3, 2, 1];
    for (let r = 0; r < courses; r++) {
      let i = 0; const start = (r % 2) ? 2 : 0; let first = true;
      while (i < len) {
        const inHole = holes.find(H => i >= H.at && i < H.at + H.len && r >= H.from && r < H.to);
        if (inHole) { i = inHole.at + inHole.len; first = true; continue; }
        let L = lens.find(n => i + n <= len && !holes.some(H => r >= H.from && r < H.to && i + n > H.at && i < H.at + H.len)) || 1;
        if (first && start && L > start) L = start; first = false;
        const col = Array.isArray(c) ? c[r % c.length] : c;
        if (axis === 'x') this.brick(x + i, y + r * h, z, L, 1, col, { h, mat: o.mat, kind: h === 3 ? 'brick' : 'plate' });
        else this.brick(x, y + r * h, z + i, 1, L, col, { h, mat: o.mat, kind: h === 3 ? 'brick' : 'plate' });
        i += L;
      }
    }
    return this;
  }
  tiles(x, y, z, sx, sz, c, o = {}) { this._cover(x, y, z, sx, sz, c, { kind: 'tile', h: 1, mat: o.mat, flip: o.flip, studs: o.studs }); return this; }
  plates(x, y, z, sx, sz, c, o = {}) { this._cover(x, y, z, sx, sz, c, { kind: 'plate', h: 1, mat: o.mat, flip: o.flip, studs: o.studs }); return this; }
  round(x, y, z, c, o = {}) {
    const d = o.d || 1, h = o.h || 3, mat = o.mat || 'plastic';
    this.add(G.round(d, h), mat, x + d / 2, y * PH, z + d / 2, c);
    const n0 = this.offers.length; this.mark(x, y, z, d, d, h, o.studs === false ? null : mat); if (o.studs !== false) this._lastOffer(this.offers.length - n0, c, mat);
    return this;
  }
  cone(x, y, z, c, o = {}) { const d = o.d || 1, h = o.h || 3; this.add(G.cone(d, h), o.mat || 'plastic', x + d / 2, y * PH, z + d / 2, c); this.mark(x, y, z, d, d, h, null); return this; }
  slope(x, y, z, l, dir, c, o = {}) {
    // geometry: runs along x, 2 deep along +z, high side at z=0 (north), falls to the south
    const ry = { s: 0, n: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[dir];
    const along = dir === 'n' || dir === 's';
    const cx = along ? x + l / 2 : x + 1, cz = along ? z + 1 : z + l / 2;
    const last = this.add(G.slope(l), o.mat || 'plastic', cx, y * PH, cz, c, ry, 1, 1, 1);
    // geometry is built from z=0..2 relative; recentre
    const off = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
    last.m.premultiply(new THREE.Matrix4().makeTranslation(off.x, 0, off.z));
    const L = along ? l : 2, W = along ? 2 : l; this.mark(x, y, z, L, W, 3, null);
    // studs on the high back row only
    for (let i = 0; i < l; i++) {
      const sxp = along ? x + i + .5 : (dir === 'e' ? x + .5 : x + 1.5), szp = along ? (dir === 's' ? z + .5 : z + 1.5) : z + i + .5;
      this.offers.push([sxp, szp, y + 3, c, o.mat || 'plastic']);
    }
    return this;
  }
  leaf(x, y, z, s, c) { this.add(G.leaf(), 'plastic', x, y * PH, z, c, jitter() * 6.28, s, s, s); return this; }
  print(x, y, z, w, h, draw, o = {}) {
    const px = o.px || 64, W = Math.min(2048, Math.round(w * px)), H = Math.min(2048, Math.round(h * px));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; draw(cv.getContext('2d'), W, H);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mat = o.glow ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: !!o.transparent })
      : new THREE.MeshStandardMaterial({ map: tex, roughness: .3, transparent: !!o.transparent, polygonOffset: true, polygonOffsetFactor: -2 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    const face = o.face || 's', Y = y * PH;
    if (face === 'top') { m.rotation.x = -Math.PI / 2; m.position.set(x + w / 2, Y + .004, z + h / 2); }
    else if (face === 's') m.position.set(x + w / 2, Y + h / 2, z + .004);
    else if (face === 'n') { m.rotation.y = Math.PI; m.position.set(x + w / 2, Y + h / 2, z - .004); }
    else if (face === 'e') { m.rotation.y = Math.PI / 2; m.position.set(x + .004, Y + h / 2, z + w / 2); }
    else if (face === 'w') { m.rotation.y = -Math.PI / 2; m.position.set(x - .004, Y + h / 2, z + w / 2); }
    m.receiveShadow = true; m.userData.redraw = () => { draw(cv.getContext('2d'), W, H); tex.needsUpdate = true; };
    m.userData.canvas = cv;
    this.extra.push(m); return m;
  }
  mesh(obj) { this.extra.push(obj); return obj; }
  baseplate(x, z, sx, sz, c) {
    const m = new THREE.Mesh(chamferBox(sx - .02, .3, sz - .02, .06), this.mats.plastic.clone());
    m.material.color.set(c); m.position.set(x + sx / 2, -.15, z + sz / 2); m.receiveShadow = true;
    this.extra.push(m);
    if (this.groundStuds) for (let i = 0; i < sx; i++) for (let k = 0; k < sz; k++) this.offers.push([x + i + .5, z + k + .5, 0, c, 'plastic']);
    return m;
  }
  /* --- finish --- */
  _studs() {
    const sg = G.stud();
    for (const [sx, sz, yt, c, mat] of this.offers) {
      if (this.occ.has(this.key(Math.floor(sx), yt, Math.floor(sz)))) continue;
      this.add(sg, mat || 'plastic', sx, yt * PH, sz, c || '#ffffff');
    }
    this.offers.length = 0;
  }
  finish(scene) {
    this._studs();
    const root = this.group;
    if (this.merge) {
      // movable model: bake into one mesh per material, with vertex colours
      const byMat = new Map();
      for (const { g, mat, list } of this.items.values()) {
        for (const { m, c } of list) {
          const gg = g.index ? g.toNonIndexed() : g.clone(); gg.applyMatrix4(m);
          const n = gg.attributes.position.count, col = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
          gg.setAttribute('color', new THREE.BufferAttribute(col, 3));
          if (!byMat.has(mat)) byMat.set(mat, []); byMat.get(mat).push(gg);
        }
      }
      for (const [mat, gs] of byMat) {
        const merged = mergeGeometries(gs, false); gs.forEach(x => x.dispose());
        const mesh = new THREE.Mesh(merged, this.mats[mat + 'VC']); mesh.castShadow = mat !== 'trans' && mat !== 'glow'; mesh.receiveShadow = true; root.add(mesh);
      }
    } else {
      for (const { g, mat, list } of this.items.values()) {
        const im = new THREE.InstancedMesh(g, this.mats[mat], list.length);
        list.forEach(({ m, c }, i) => { im.setMatrixAt(i, m); im.setColorAt(i, c); });
        im.castShadow = mat !== 'trans' && mat !== 'glow'; im.receiveShadow = true;
        im.computeBoundingSphere(); root.add(im);
      }
    }
    this.extra.forEach(o => { o.traverse(x => { if (x.isMesh) { x.castShadow = x.castShadow || false; x.receiveShadow = true; } }); root.add(o); });
    this.items.clear(); this.extra = [];
    if (scene) scene.add(root);
    return root;
  }
  stats() { let n = 0; this.items.forEach(v => (n += v.list.length)); return { pieces: n }; }
}

// the shared stud geometry (main.js uses it to switch studs off far from the camera)
export const studGeometry = () => G.stud();

/* ------------------------------------------------------------------ handy models */
// a brick-built tree. kind: 'round' | 'pine' | 'palm' | 'bush'. (x, z) = trunk centre in studs, y = plate level.
export function tree(b, x, z, y = 0, kind = 'round', s = 1, rnd = Math.random) {
  const greens = [C.green, C.brightGreen, C.darkGreen, C.green];
  const pick = () => greens[Math.floor(rnd() * greens.length)];
  if (kind === 'bush') { for (let i = 0; i < 4; i++) b.leaf(x + (rnd() - .5) * 1.6 * s, y + 2 + rnd() * 2, z + (rnd() - .5) * 1.6 * s, (1.1 + rnd() * .5) * s, pick()); return; }
  const th = kind === 'palm' ? 18 : kind === 'pine' ? 6 : 9;
  for (let j = 0; j < th; j += 3) b.round(x - .5, y + j, z - .5, C.reddishBrown, { h: 3, studs: false });
  const top = y + th;
  if (kind === 'pine') { for (let l = 0; l < 4; l++) b.leaf(x, top + l * 3.4, z, (2.8 - l * .6) * s, l % 2 ? C.darkGreen : C.green); return; }
  if (kind === 'palm') { for (let l = 0; l < 6; l++) { const a = l / 6 * Math.PI * 2; b.leaf(x + Math.cos(a) * 1.6 * s, top + 1, z + Math.sin(a) * 1.6 * s, 1.5 * s, C.brightGreen); } return; }
  const n = 7; for (let l = 0; l < n; l++) { const a = rnd() * 6.28, r = rnd() * 1.6 * s; b.leaf(x + Math.cos(a) * r, top + 1 + rnd() * 5 * s, z + Math.sin(a) * r, (1.5 + rnd() * .8) * s, pick()); }
}
