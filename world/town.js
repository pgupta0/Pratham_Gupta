/* town.js: the brick city that joins the nine scene plots.
   Streets (roads, kerbs, zebras, signals, lamps), traffic and pedestrians, an outer band of city blocks
   with a canal, a seafront, a bay of water out to the horizon with a far skyline, and sky life.
   Static bricks go into a local Builder subclass (bigger culling chunks = far fewer draw calls, and a
   fix for slope() picking the wrong piece). Vehicles are assemblies, cloned for repeats. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export async function build(ctx) {
  const { b, C, tree, crowd, quality, rng, PH } = ctx;
  const low = quality === 'low', hi = !low;
  const R = rng;
  const ri = (a, b2) => Math.floor(R.range(a, b2 + 1));
  const group = new THREE.Group(); group.name = 'town';

  /* ---------------- local builder ---------------- */
  const TCH = low ? 160 : 128;
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  class TB extends b.constructor {
    assembly() { return new TB({ quality: this.q, merge: true, parent: this, groundStuds: false }); }
    add(g, matName, x, y, z, color, ry = 0, sx = 1, sy = 1, sz = 1) {
      const col = new THREE.Color(color);
      if (matName === 'plastic' || matName === 'rubber') col.offsetHSL(0, 0, (R() - .5) * .022);
      if (matName === 'glow') col.multiplyScalar(2.2);
      const k = g.uuid + '|' + matName + (this.merge ? '' : '|' + Math.floor(x / TCH) + ',' + Math.floor(z / TCH));
      let it = this.items.get(k);
      if (!it) it = { g, mat: matName, list: [] }; else this.items.delete(k);
      this.items.set(k, it);              // last-touched key last: slope() recentres the last item's last piece
      _q.setFromEuler(_e.set(0, ry, 0));
      const rec = { m: new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)), c: col };
      it.list.push(rec);
      this.nPieces++;
      return rec;   // core slope() recentres the record add() returns
    }
  }
  const tb = new TB({ quality, groundStuds: false });
  const asm = () => tb.assembly();

  /* ---------------- materials / plain meshes ---------------- */
  const matCache = {};
  const smat = (c, r = .6) => matCache[c + r] || (matCache[c + r] = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 }));
  function slab(x0, z0, x1, z1, top, c, th = .3) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, th, z1 - z0), smat(c));
    m.position.set((x0 + x1) / 2, top - th / 2, (z0 + z1) / 2); m.receiveShadow = true; group.add(m); return m;
  }
  const tyreMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: .8 });
  const hubMat = new THREE.MeshStandardMaterial({ color: '#c4c8cc', roughness: .3, metalness: .6 });

  /* ---------------- ground, sea, far shore ---------------- */
  const PAVE = '#c2b8a6';
  slab(-151, -119, 151, 151, -.08, PAVE);
  slab(-151, -151, 151, -127, -.08, PAVE);
  slab(-151, -127, 151, -119, -1.6, '#1d4e6e');                         // canal bed
  slab(110, -24, 146, 24, 0, C.green);                                  // park lawn
  slab(-146, -24, -110, 24, 0, C.brightGreen);                          // monument lawn
  {
    // water normal map: a few crossing sine swells
    const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d'), img = g.createImageData(S, S);
    const H = (x, y) => Math.sin((x * 3 + y) / S * Math.PI * 2 * 2) + .6 * Math.sin((x - y * 2) / S * Math.PI * 2 * 3) + .35 * Math.sin((x * 5 + y * 4) / S * Math.PI * 2);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = H(x + 1, y) - H(x - 1, y), dy = H(x, y + 1) - H(x, y - 1), n = new THREE.Vector3(-dx * .9, -dy * .9, 1).normalize(), i = (x + y * S) * 4;
      img.data[i] = (n.x * .5 + .5) * 255; img.data[i + 1] = (n.y * .5 + .5) * 255; img.data[i + 2] = (n.z * .5 + .5) * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    var waterTex = new THREE.CanvasTexture(cv); waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping; waterTex.repeat.set(90, 90);
    const wm = hi ? new THREE.MeshPhysicalMaterial({ color: '#2f86b8', roughness: .14, metalness: 0, transparent: true, opacity: .84, clearcoat: .8, clearcoatRoughness: .1, normalMap: waterTex, normalScale: new THREE.Vector2(.35, .35), envMapIntensity: 1.1 })
      : new THREE.MeshStandardMaterial({ color: '#2f86b8', roughness: .15, transparent: true, opacity: .86, normalMap: waterTex, normalScale: new THREE.Vector2(.3, .3) });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), wm); water.rotation.x = -Math.PI / 2; water.position.y = -.9; water.receiveShadow = true; group.add(water);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), smat('#0d3a55', 1)); floor.rotation.x = -Math.PI / 2; floor.position.y = -6; group.add(floor);
    // the far shore all round the bay, a skyline on it and hills behind
    const shore = new THREE.Mesh(new THREE.RingGeometry(370, 1500, 72, 1), smat('#8c9c78', 1)); shore.rotation.x = -Math.PI / 2; shore.position.y = -.5; group.add(shore);
    const boxes = [], cols = ['#d9cdb8', '#c9b79c', '#e8e2d6', '#b7c4cc', '#a9b8c4', '#d8b49a', '#c7cfd6', '#e0d0b0', '#9fb0bf'];
    const nB = hi ? 190 : 110;
    for (let i = 0; i < nB; i++) {
      const a = R() * Math.PI * 2, r = R.range(385, 640), w = R.range(16, 46), d = R.range(16, 46), h = R() < .18 ? R.range(60, 100) : R.range(14, 55);
      const geo = new THREE.BoxGeometry(w, h, d); geo.translate(Math.cos(a) * r, h / 2 - .5, Math.sin(a) * r);
      const c = new THREE.Color(cols[i % cols.length]), n = geo.attributes.position.count, ca = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) { const sh = geo.attributes.normal.getY(k) > .5 ? .85 : 1; ca[k * 3] = c.r * sh; ca[k * 3 + 1] = c.g * sh; ca[k * 3 + 2] = c.b * sh; }
      geo.setAttribute('color', new THREE.BufferAttribute(ca, 3)); geo.deleteAttribute('uv'); boxes.push(geo);
    }
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2 + R() * .2, r = R.range(720, 860), h = R.range(50, 130);
      const geo = new THREE.ConeGeometry(R.range(90, 170), h, 7, 1); geo.translate(Math.cos(a) * r, h / 2 - .5, Math.sin(a) * r);
      const c = new THREE.Color(R() < .5 ? '#7d9474' : '#8ea283'), n = geo.attributes.position.count, ca = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) { ca[k * 3] = c.r; ca[k * 3 + 1] = c.g; ca[k * 3 + 2] = c.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(ca, 3)); geo.deleteAttribute('uv'); boxes.push(geo.index ? geo.toNonIndexed() : geo);
    }
    const sky = new THREE.Mesh(mergeGeometries(boxes.map(g2 => g2.index ? g2.toNonIndexed() : g2)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, flatShading: true }));
    group.add(sky);
  }

  /* ---------------- street grid ---------------- */
  const N0 = -152, N = 304, G = new Uint8Array(N * N), used = new Uint8Array(N * N);
  const gi = (x, z) => (x - N0) + (z - N0) * N;
  const get = (x, z) => (x < N0 || z < N0 || x >= N0 + N || z >= N0 + N) ? 0 : G[gi(x, z)];
  const NODES = [-93, -31, 31, 93];
  const STREETS = [];
  for (const c of [-93, 93]) { STREETS.push({ ax: 'v', c, a0: -100, a1: 100, r0: -98, r1: 98 }, { ax: 'h', c, a0: -100, a1: 100, r0: -98, r1: 98 }); }
  for (const c of [-31, 31]) { STREETS.push({ ax: 'v', c, a0: -146, a1: 146, r0: -146, r1: 146 }, { ax: 'h', c, a0: -146, a1: 146, r0: -146, r1: 146 }); }
  const ROADV = 1, ROADH = 2, ROADX = 3, KERB = 4, WALK = 5, WHITE = 7;
  for (let z = N0; z < N0 + N; z++) for (let x = N0; x < N0 + N; x++) {
    let rv = false, rh = false, sw = false;
    for (const s of STREETS) {
      const u = s.ax === 'v' ? x : z, a = s.ax === 'v' ? z : x, d = Math.abs(u + .5 - s.c);
      if (d < 7 && a >= s.a0 && a < s.a1) { if (d < 5 && a >= s.r0 && a < s.r1) { if (s.ax === 'v') rv = true; else rh = true; } else sw = true; }
    }
    const ax = Math.abs(x + .5), az = Math.abs(z + .5);
    if (ax < 151 && az < 151 && (ax > 146 || az > 146)) sw = true;                       // seafront promenade
    if ((z >= -119 && z < -116) || (z >= -130 && z < -127)) sw = true;                  // canal walks
    G[gi(x, z)] = rv && rh ? ROADX : rv ? ROADV : rh ? ROADH : sw ? WALK : 0;
  }
  // signalled crossings: 4-arm nodes
  const SIG = [];
  for (const sx of NODES) for (const sz of NODES) if (!(Math.abs(sx) === 93 && Math.abs(sz) === 93)) SIG.push({ x: sx, z: sz, off: (SIG.length * 5) % 16 });
  const isRoad = c => c >= 1 && c <= 3;
  for (const n of SIG) {
    for (const d of [-1, 1]) {
      // vertical arms (along z)
      if (isRoad(get(n.x - 3, n.z + d * 9))) {
        for (let k = 8; k < 11; k++) { const z = d > 0 ? n.z + k : n.z - k - 1; for (let x = n.x - 5; x < n.x + 5; x += 2) G[gi(x, z)] = WHITE; }
        const z = d > 0 ? n.z + 12 : n.z - 13, xs = d > 0 ? n.x - 5 : n.x;
        for (let x = xs; x < xs + 5; x++) G[gi(x, z)] = WHITE;
      }
      if (isRoad(get(n.x + d * 9, n.z - 3))) {
        for (let k = 8; k < 11; k++) { const x = d > 0 ? n.x + k : n.x - k - 1; for (let z = n.z - 5; z < n.z + 5; z += 2) G[gi(x, z)] = WHITE; }
        const x = d > 0 ? n.x + 12 : n.x - 13, zs = d > 0 ? n.z : n.z - 5;
        for (let z = zs; z < zs + 5; z++) G[gi(x, z)] = WHITE;
      }
    }
  }
  if (hi) for (let z = N0; z < N0 + N; z++) for (let x = N0; x < N0 + N; x++) {
    if (G[gi(x, z)] !== WALK) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => { const c = get(x + dx, z + dz); return isRoad(c) || c === WHITE; })) G[gi(x, z)] = KERB;
  }
  function cover(cls, sizes, fn) {
    for (let z = N0; z < N0 + N; z++) for (let x = N0; x < N0 + N; x++) {
      const i = gi(x, z); if (G[i] !== cls || used[i]) continue;
      for (const [l, w] of sizes) {
        let ok = x + l <= N0 + N && z + w <= N0 + N;
        for (let a = 0; a < l && ok; a++) for (let c = 0; c < w; c++) { const j = gi(x + a, z + c); if (G[j] !== cls || used[j]) { ok = false; break; } }
        if (!ok) continue;
        for (let a = 0; a < l; a++) for (let c = 0; c < w; c++) used[gi(x + a, z + c)] = 1;
        fn(x, z, l, w); break;
      }
    }
  }
  const T = s => s.map(([a, c]) => [c, a]);
  const SZV = [...(low ? [[10, 8], [10, 4]] : []), [5, 8], [5, 4], [5, 3], [5, 2], [5, 1], [4, 4], [1, 3], [3, 1], [2, 4], [1, 4], [2, 2], [1, 2], [2, 1], [1, 1]];
  const p0 = tb.stats().pieces;
  cover(ROADV, SZV, (x, z, l, w) => tb.tile(x, 0, z, l, w, C.darkGray));
  cover(ROADH, T(SZV), (x, z, l, w) => tb.tile(x, 0, z, l, w, C.darkGray));
  cover(ROADX, [...(low ? [[10, 10]] : []), [5, 5], [5, 2], [2, 5], [2, 2], [1, 2], [2, 1], [1, 1]], (x, z, l, w) => tb.tile(x, 0, z, l, w, C.darkGray));
  cover(WHITE, [[1, 3], [3, 1], [5, 1], [1, 5], [1, 1]], (x, z, l, w) => tb.tile(x, 0, z, l, w, C.white));
  const SZW = [[4, 8], [8, 4], [2, 8], [8, 2], [1, 8], [8, 1], [4, 4], [2, 4], [4, 2], [1, 4], [4, 1], [2, 2], [1, 2], [2, 1], [1, 1]];
  cover(WALK, SZW, (x, z, l, w) => tb.brick(x, 0, z, l, w, (x * 7 + z * 3) % 11 === 0 ? C.pearl : C.lightGray, { kind: 'tile', h: 2 }));
  cover(KERB, [[1, 2], [2, 1], [1, 1]], (x, z, l, w) => tb.brick(x, 0, z, l, w, ((x + z) >> 1) & 1 ? C.yellow : C.black, { kind: 'tile', h: 2 }));
  // lane dashes (raised tiles on the centre line, clear of crossings)
  for (const s of STREETS) {
    const step = low ? 9 : 6;
    for (let a = s.r0 + 2; a + 3 <= s.r1 - 1; a += step) {
      if (NODES.some(n => Math.abs(a + 1.5 - n) < 15)) continue;
      if (s.ax === 'v') tb.tile(s.c - .5, 1, a, 1, 3, C.white); else tb.tile(a, 1, s.c - .5, 3, 1, C.white);
    }
  }
  const pStreets = tb.stats().pieces - p0;

  /* ---------------- street furniture ---------------- */
  // a post standing between a shot's camera and its subject would fill the frame: skip it.
  // Street cells are in studs; cameras in world units (1 stud = 1 unit), cell centre = +.5
  const CAMS = ctx.cams || [];
  const inShot = (x, z) => {
    const px = x + .5, pz = z + .5;
    for (const c of CAMS) {
      const ax = c.pos[0], az = c.pos[2], bx = c.look[0], bz = c.look[2];
      const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1;
      const t = Math.max(0, Math.min(.85, ((px - ax) * vx + (pz - az) * vz) / L2));
      const dx = px - (ax + vx * t), dz = pz - (az + vz * t);
      if (dx * dx + dz * dz < 3.2 * 3.2 + t * 9) return true;   // a corridor that widens toward the subject
    }
    return false;
  };
  function lamp(x, z, dx, dz) {               // post on a kerb cell, arm towards the road
    if (inShot(x, z)) return;
    tb.round(x, 2, z, C.darkGray, { h: 18, studs: false });
    const ax = dx ? (dx > 0 ? x : x - 2) : x, az = dz ? (dz > 0 ? z : z - 2) : z;
    tb.plate(ax, 20, az, dx ? 3 : 1, dz ? 3 : 1, C.darkGray);
    if (hi) tb.round(x + dx * 2, 19, z + dz * 2, C.tYellow, { h: 1, mat: 'trans', studs: false });
  }
  for (const s of STREETS) {
    const step = low ? 32 : 16;
    for (let a = s.a0 + 6, k = 0; a < s.a1 - 4; a += step / 2, k++) {
      if (NODES.some(n => Math.abs(a - n) < 10)) continue;
      const side = k & 1 ? 1 : -1;
      if (s.ax === 'v') { const x = side < 0 ? s.c - 6 : s.c + 5; if (get(x, a) === KERB || get(x, a) === WALK) lamp(x, a, side < 0 ? 1 : -1, 0); }
      else { const z = side < 0 ? s.c - 6 : s.c + 5; if (get(a, z) === KERB || get(a, z) === WALK) lamp(a, z, 0, side < 0 ? 1 : -1); }
      if (hi && k % 4 === 2) {                 // bins between lamps
        const bx = s.ax === 'v' ? (side < 0 ? s.c + 5 : s.c - 6) : a + 3, bz = s.ax === 'v' ? a + 3 : (side < 0 ? s.c + 5 : s.c - 6);
        if (get(bx, bz) === KERB && !inShot(bx, bz)) { tb.round(bx, 2, bz, (k & 2) ? C.green : C.blue, { h: 3, studs: false }); tb.round(bx, 5, bz, C.darkGray, { h: 1 }); }
      }
    }
  }
  // traffic lights: two diagonal posts per node; lenses are instanced glow spheres recoloured by phase
  const lensGeo = new THREE.SphereGeometry(.26, 10, 6);
  const LENS = [0, 1, 2].map(() => { const m = new THREE.InstancedMesh(lensGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), SIG.length * 2 * 4); m.count = 0; group.add(m); return m; });
  const lensInfo = [];                       // { node, axis }
  const _m = new THREE.Matrix4();
  SIG.forEach((n, ni) => {
    for (const [px, pz] of [[n.x - 6, n.z - 6], [n.x + 5, n.z + 5]]) {
      tb.round(px, 2, pz, C.darkGray, { h: 12, studs: false });
      tb.brick(px, 14, pz, 1, 1, C.black, { h: 8 });
      tb.round(px, 22, pz, C.black, { h: 1, studs: false });
      for (const [fx, fz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const axis = fz ? 'z' : 'x';
        [2.75, 1.7, .65].forEach((dy, li) => {
          const m = LENS[li], i = m.count++;
          m.setMatrixAt(i, _m.makeTranslation(px + .5 + fx * .5, 14 * PH + dy, pz + .5 + fz * .5));
          if (li === 0) lensInfo.push({ node: ni, axis });
        });
      }
    }
  });
  LENS.forEach(m => { m.instanceMatrix.needsUpdate = true; m.setColorAt(0, new THREE.Color()); });
  const CYC = 16;
  const light = (ni, axis, t) => { const p = (t + SIG[ni].off) % CYC; return axis === 'x' ? (p < 6.5 ? 0 : p < 8 ? 1 : 2) : (p >= 8 && p < 14.5 ? 0 : p >= 14.5 ? 1 : 2); };
  const LCOL = [[new THREE.Color(3, .25, .15), new THREE.Color(.22, .04, .03)], [new THREE.Color(3, 2, .2), new THREE.Color(.2, .15, .02)], [new THREE.Color(.3, 3, .8), new THREE.Color(.03, .2, .06)]];
  let lastSig = '';
  function paintLights(t) {
    let key = ''; for (let i = 0; i < SIG.length; i++) key += light(i, 'x', t) + '' + light(i, 'z', t);
    if (key === lastSig) return; lastSig = key;
    lensInfo.forEach((li, i) => {
      const st = light(li.node, li.axis, t);   // 0 green, 1 yellow, 2 red
      LENS[0].setColorAt(i, LCOL[0][st === 2 ? 0 : 1]); LENS[1].setColorAt(i, LCOL[1][st === 1 ? 0 : 1]); LENS[2].setColorAt(i, LCOL[2][st === 0 ? 0 : 1]);
    });
    LENS.forEach(m => (m.instanceColor.needsUpdate = true));
  }

  /* ---------------- vehicles (assemblies) ---------------- */
  function wheels(g, list, r, w) {
    const ty = [], hb = [];
    for (const [x, z] of list) {
      const a = new THREE.CylinderGeometry(r, r, w, 14); a.rotateZ(Math.PI / 2); a.translate(x, r, z); ty.push(a);
      const h = new THREE.CylinderGeometry(r * .5, r * .5, w + .05, 10); h.rotateZ(Math.PI / 2); h.translate(x, r, z); hb.push(h);
    }
    const m1 = new THREE.Mesh(mergeGeometries(ty), tyreMat), m2 = new THREE.Mesh(mergeGeometries(hb), hubMat); m1.castShadow = true; g.add(m1, m2);
  }
  const label = (txt, bg, fg = '#fff') => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `800 ${h * .6}px Inter, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 1); };
  const lights = (a, hw, zf, zr, y = 3) => { for (const x of [-hw, hw - 1]) { a.brick(x + .1, y, zf, .8, .3, C.tClear, { h: 2, mat: 'trans', studs: false }); a.brick(x + .1, y, zr - .3, .8, .3, C.tRed, { h: 2, mat: 'trans', studs: false }); } };
  function mkCar(body, top, taxi) {
    const a = asm();
    a.plate(-2, 1, -4, 4, 8, C.darkGray); a.brick(-2, 2, -4, 4, 8, body);
    a.tile(-2, 5, 2, 4, 2, top);
    a.slope(-2, 5, 0, 4, 's', C.tClear, { mat: 'trans' });
    a.brick(-2, 5, -2, 4, 2, C.tClear, { mat: 'trans', studs: false });
    a.slope(-2, 5, -4, 4, 'n', C.tClear, { mat: 'trans' });
    a.plate(-2, 8, -3, 4, 4, top); a.tile(-2, 9, -3, 4, 4, top);
    if (taxi) a.brick(-1, 10, -2, 2, 1, C.yellow, { kind: 'tile', h: 2 });
    a.tile(-2, 2, 4, 4, .3, C.lightGray);
    lights(a, 2, 4.3, -4);
    const g = a.finish(); wheels(g, [[-1.95, 2.6], [1.95, 2.6], [-1.95, -2.6], [1.95, -2.6]], .62, .5); return { g, L: 9 };
  }
  function mkAuto() {
    const a = asm();
    a.plate(-1.5, 1, -3, 3, 6, C.darkGray); a.brick(-1.5, 2, -3, 3, 6, C.brightGreen);
    a.brick(-1.5, 5, 2, 3, 1, C.tClear, { h: 6, mat: 'trans', studs: false });
    a.brick(-1.5, 5, -3, 1, 1, C.black, { h: 6 }); a.brick(.5, 5, -3, 1, 1, C.black, { h: 6 });
    a.brick(-1.5, 5, -3, 3, 1, C.black, { h: 3 });
    a.plate(-1.5, 11, -3, 3, 6, C.yellow); a.tile(-1.5, 12, -3, 3, 5, C.yellow);
    a.brick(-.5, 3, 3, 1, .3, C.tClear, { h: 2, mat: 'trans', studs: false });
    const g = a.finish(); wheels(g, [[0, 2.2], [-1.45, -1.9], [1.45, -1.9]], .5, .4); return { g, L: 7 };
  }
  function mkVan(col, txt, bg, ice) {
    const a = asm();
    a.plate(-2, 1, -5, 4, 10, C.darkGray); a.brick(-2, 2, -5, 4, 10, col);
    a.brick(-2, 5, -5, 4, 7, col, { h: 6 }); a.tile(-2, 11, -5, 4, 7, C.white);
    a.brick(-2, 5, 2, 4, 1, C.tClear, { mat: 'trans', studs: false });
    a.slope(-2, 5, 3, 4, 's', C.tClear, { mat: 'trans' });
    a.plate(-2, 8, 2, 4, 2, col); a.tile(-2, 9, 2, 4, 2, col);
    lights(a, 2, 5.3, -5);
    if (ice) { a.round(-.5, 12, -2, C.tan, { h: 3, studs: false }); a.round(-1, 15, -2.5, C.pink, { d: 2, h: 2, studs: false }); a.round(-.5, 17, -2, C.white, { h: 1 }); }
    for (const f of ['e', 'w']) a.print(f === 'e' ? 2 : -2, 6, -4.6, 6.2, 1.6, label(txt, bg), { face: f, px: 40 });
    const g = a.finish(); wheels(g, [[-1.95, 3.2], [1.95, 3.2], [-1.95, -3], [1.95, -3]], .62, .5); return { g, L: 11 };
  }
  function mkBus() {
    const a = asm();
    a.plate(-2, 1, -9, 4, 18, C.darkGray); a.brick(-2, 2, -9, 4, 18, C.red);
    a.plate(-2, 5, -9, 4, 18, C.white);
    a.brick(-2, 6, -9, 4, 18, C.tClear, { h: 5, mat: 'trans', studs: false });
    a.plate(-2, 11, -9, 4, 18, C.red); a.tile(-2, 12, -9, 4, 18, C.white);
    a.print(-1.6, 9.6, 9, 3.2, .7, label('CITY 42', '#141414', '#FFB020'), { face: 's', px: 48 });
    lights(a, 2, 9.3, -9);
    const g = a.finish(); wheels(g, [[-1.95, 6], [1.95, 6], [-1.95, -5.8], [1.95, -5.8]], .7, .55); return { g, L: 19 };
  }
  function mkScooter(col) {
    const a = asm();
    a.plate(-.5, 1, -2, 1, 4, C.darkGray);
    a.brick(-.5, 2, 1, 1, 1, col, { h: 6 }); a.brick(-1, 8, 1, 2, 1, C.black, { kind: 'plate', h: 1 });
    a.brick(-.5, 2, -2, 1, 2, col, { h: 4 }); a.tile(-.5, 6, -2, 1, 2, C.black);
    a.brick(-.4, 6, 2, .8, .3, C.tClear, { h: 1, mat: 'trans', studs: false });
    const g = a.finish(); wheels(g, [[0, 1.6], [0, -1.7]], .45, .35); return { g, L: 5 };
  }
  const VT = {
    bus: mkBus(), taxi: mkCar(C.black, C.yellow, true), auto: mkAuto(),
    carR: mkCar(C.red, C.red), carB: mkCar(C.blue, C.blue), carW: mkCar(C.white, C.white),
    van: mkVan(C.white, 'PARCELS', '#0055BF'), ice: mkVan(C.pink, 'ICE CREAM', '#C870A0', true),
    sc1: mkScooter(C.azure), sc2: mkScooter(C.orange),
  };
  const VMAX = { bus: 6.5, taxi: 8.5, auto: 6, carR: 8.5, carB: 8, carW: 8.5, van: 7, ice: 5, sc1: 9, sc2: 9.5 };
  const clone = (k) => { const g = VT[k].g.clone(); group.add(g); return g; };

  // loops on the street grid (centre-line nodes); lane offset to the LEFT (India drives on the left)
  function mkPath(pts) {
    const n = pts.length, cum = new Float32Array(n + 1);
    for (let i = 0; i < n; i++) { const a = pts[i], c = pts[(i + 1) % n]; cum[i + 1] = cum[i] + Math.hypot(c[0] - a[0], c[1] - a[1]); }
    return { pts, cum, L: cum[n], n };
  }
  function at(P, s, out) {
    s = ((s % P.L) + P.L) % P.L;
    let lo = 0, hi2 = P.n - 1; while (lo < hi2) { const m = (lo + hi2 + 1) >> 1; if (P.cum[m] <= s) lo = m; else hi2 = m - 1; }
    const a = P.pts[lo], c = P.pts[(lo + 1) % P.n], seg = P.cum[lo + 1] - P.cum[lo] || 1, k = (s - P.cum[lo]) / seg;
    out.x = a[0] + (c[0] - a[0]) * k; out.z = a[1] + (c[1] - a[1]) * k; return out;
  }
  function loopPath(nodes, o = 2.5, r = 4) {
    const n = nodes.length, pts = [];
    for (let k = 0; k < n; k++) {
      const pv = nodes[(k - 1 + n) % n], cu = nodes[k], nx = nodes[(k + 1) % n];
      let fx = cu[0] - pv[0], fz = cu[1] - pv[1], l = Math.hypot(fx, fz); fx /= l; fz /= l;
      let gx = nx[0] - cu[0], gz = nx[1] - cu[1]; l = Math.hypot(gx, gz); gx /= l; gz /= l;
      const Px = cu[0] + o * (fz + gz), Pz = cu[1] + o * (-fx - gx);
      const Ax = Px - fx * r, Az = Pz - fz * r, Bx = Px + gx * r, Bz = Pz + gz * r;
      for (let j = 0; j <= 8; j++) { const t = j / 8, u = 1 - t; pts.push([u * u * Ax + 2 * u * t * Px + t * t * Bx, u * u * Az + 2 * u * t * Pz + t * t * Bz]); }
    }
    const P = mkPath(pts);
    // signal events: closest passes to each signalled node
    P.ev = []; const tmp = { x: 0, z: 0 }, tmp2 = { x: 0, z: 0 };
    SIG.forEach((nd, ni) => {
      let prev = 1e9, prevS = 0, falling = false;
      for (let s = 0; s <= P.L + 1; s += .5) {
        at(P, s, tmp); const d = Math.hypot(tmp.x - nd.x, tmp.z - nd.z);
        if (d > prev && falling && prev < 5) {
          at(P, prevS - 14, tmp); at(P, prevS - 12, tmp2);
          P.ev.push({ s: prevS - 13.5, node: ni, axis: Math.abs(tmp2.x - tmp.x) > Math.abs(tmp2.z - tmp.z) ? 'x' : 'z' });
        }
        falling = d < prev; prev = d; prevS = s;
      }
    });
    return P;
  }
  const RECT = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const LOOPS = [RECT(-93, -93, 93, 93), RECT(-31, -31, 31, 31), RECT(-31, -93, 31, 93), RECT(-93, -31, 93, 31), RECT(-93, -93, -31, 93), RECT(31, -93, 93, 93)];
  const pathCache = {};
  const loopFor = (i, dir) => pathCache[i + ':' + dir] || (pathCache[i + ':' + dir] = loopPath(dir > 0 ? LOOPS[i] : LOOPS[i].slice().reverse()));
  const FLEET = hi ? [
    ['bus', 0, 1, 0], ['taxi', 1, 1, .3], ['taxi', 3, -1, .5], ['auto', 2, 1, .1], ['auto', 4, -1, .6], ['auto', 0, -1, .4],
    ['carR', 0, 1, .5], ['carB', 5, 1, .2], ['carW', 1, -1, .7], ['van', 3, 1, .1], ['ice', 2, -1, .8],
    ['sc1', 0, -1, .8], ['sc2', 4, 1, .3], ['sc1', 5, -1, .55],
  ] : [['bus', 0, 1, 0], ['taxi', 1, 1, .3], ['auto', 2, 1, .1], ['carR', 3, -1, .5], ['sc1', 0, -1, .7]];
  const cars = FLEET.map(([k, li, dir, f]) => {
    const P = loopFor(li, dir), g = clone(k);
    const v = { k, P, g, s: f * P.L, v: 0, vmax: VMAX[k] * R.range(.9, 1.1), L: VT[k].L, x: 0, z: 0, hx: 0, hz: 1, stuck: 0 };
    if (k.startsWith('sc')) {
      const f2 = crowd.add({ x: 0, y: 2.05, z: -.9, ry: 0, pose: 'sit', hair: 'helmet', hatColor: R.pick([C.red, C.white, C.black, C.yellow]), parent: g });
      v.rider = f2;
    }
    return v;
  });

  /* ---------------- pedestrians ---------------- */
  function sqLoop(cx, cz, h, r = 1.2) {
    const pts = [];
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
      // corner arc (clockwise around the plot)
      const ccx = cx + sx * (h - r), ccz = cz + sz * (h - r), a0 = Math.atan2(sz, sx) - Math.PI / 4;
      for (let j = 0; j <= 3; j++) { const a = a0 + j / 3 * Math.PI / 2; pts.push([ccx + Math.cos(a) * r, ccz + Math.sin(a) * r]); }
    }
    return mkPath(pts);
  }
  const line = (x0, z0, x1, z1) => { const P = mkPath([[x0, z0], [x1, z1]]); P.L = Math.hypot(x1 - x0, z1 - z0); P.pp = true; return P; };
  const PEDP = [];
  for (const [cx, cz] of Object.values(ctx.CENTRES)) PEDP.push(sqLoop(cx, cz, 24.5));
  const ob = [[-97, -39], [-23, 23], [39, 97]];
  for (const [a, c] of ob) { PEDP.push(line(a, 99.5, c, 99.5), line(a, -99.5, c, -99.5), line(99.5, a, 99.5, c), line(-99.5, a, -99.5, c)); }
  PEDP.push(line(-140, -147.6, 140, -147.6), line(-140, -117.5, -40, -117.5), line(40, -117.5, 140, -117.5), line(147.6, -140, 147.6, 140), line(-147.6, -140, -147.6, 140));
  const peds = [];
  const nPed = hi ? 22 : 10;
  for (let i = 0; i < nPed; i++) {
    const P = i < 9 ? PEDP[hi ? i : i * 2 % 9] : i < 13 && hi ? PEDP[i - 9] : PEDP[9 + ((i * 7) % (PEDP.length - 9))];
    const f = crowd.add({ x: 0, y: .8, z: 0, pose: 'walk' }); if (!f) break;
    peds.push({ f, P, s: R() * P.L * (P.pp ? 2 : 1), sp: R.range(1.4, 2.1) * (R() < .5 ? -1 : 1) });
  }

  /* ---------------- outer town ---------------- */
  const WALLS = [C.tan, C.sand, C.white, C.nougat, C.sandGreen, C.azure, C.lavender, C.yellow, C.orange, C.pink, C.lightGray, C.coral, C.tan, C.white];
  const TRIMS = [C.white, C.darkTan, C.reddishBrown, C.lightGray, C.white];
  const ROOFS = [C.red, C.darkRed, C.reddishBrown, C.darkGray, C.red];
  const AWN = [[C.red, C.white], [C.blue, C.white], [C.green, C.white], [C.orange, C.yellow], [C.magenta, C.white], [C.teal, C.white], [C.yellow, C.red]];
  const SHOPS = ['CHAI', 'MITHAI', 'CHEMIST', 'BOOKS', 'TAILOR', 'BAKERY', 'MOBILES', 'DHABA', 'KIRANA', 'OPTICAL', 'SAREES', 'CAFE', 'PHOTO', 'HARDWARE', 'JUICE', 'FLOWERS', 'SWEETS', 'TIFFIN', 'DOSA', 'GROCERY', 'BARBER', 'TOYS', 'SPICES', 'SHOES', 'LASSI', 'BIRYANI', 'XEROX', 'TEA HOUSE'];
  const SIGNBG = ['#C91A09', '#0A3463', '#237841', '#FE8A18', '#81007B', '#069D9F', '#1E2226', '#D6336C'];
  let shopN = 0;
  const OPP = { s: 'n', n: 's', e: 'w', w: 'e' };
  function sides(x0, z0, W, D) {
    return {
      s: { x: x0, z: z0 + D - 1, len: W, ax: 'x', nx: 0, nz: 1 }, n: { x: x0, z: z0, len: W, ax: 'x', nx: 0, nz: -1 },
      w: { x: x0, z: z0 + 1, len: D - 2, ax: 'z', nx: -1, nz: 0 }, e: { x: x0 + W - 1, z: z0 + 1, len: D - 2, ax: 'z', nx: 1, nz: 0 },
    };
  }
  const put = (sd, i, y, l, c, o) => sd.ax === 'x' ? tb.brick(sd.x + i, y, sd.z, l, 1, c, o) : tb.brick(sd.x, y, sd.z + i, 1, l, c, o);
  function solid(sd, y, h, c, maxL, flip) {
    let i = 0, first = true;
    while (i < sd.len) { let L = Math.min(maxL, sd.len - i); if (first && flip && sd.len > maxL) L = Math.min(L, maxL >> 1); first = false; put(sd, i, y, L, c, { h }); i += L; }
  }
  function glazed(sd, y, h, wall, glass, pw, door) {
    const L = sd.len, bays = [];
    if (L < pw + 2) { solid(sd, y, h, wall, 12); return bays; }
    const n = Math.floor((L - 1) / (pw + 1)), left = L - 1 - n * (pw + 1), m1 = 1 + (left >> 1), m2 = 1 + left - (left >> 1);
    let i = 0; put(sd, i, y, m1, wall, { h }); i += m1;
    for (let k = 0; k < n; k++) {
      if (door && k === (n >> 1)) put(sd, i, y, pw, door, { h });
      else put(sd, i, y, pw, glass, { h, mat: 'trans', studs: false });
      bays.push(i); i += pw; const pl = k === n - 1 ? m2 : 1; put(sd, i, y, pl, wall, { h }); i += pl;
    }
    return bays;
  }
  // rectangle just outside a side: offset i along, length l, from dist out, depth dd
  function out(sd, i, l, dist, dd) {
    if (sd.ax === 'x') return { x: sd.x + i, z: sd.nz > 0 ? sd.z + 1 + dist : sd.z - dist - dd, lx: l, lz: dd };
    return { z: sd.z + i, x: sd.nx > 0 ? sd.x + 1 + dist : sd.x - dist - dd, lz: l, lx: dd };
  }
  function bigTiles(x, y, z, sx, sz, c) {
    for (let k = 0; k < sz; k += 8) for (let i = 0; i < sx; i += 8) tb.tile(x + i, y, z + k, Math.min(8, sx - i), Math.min(8, sz - k), c);
  }
  function gable(x0, y, z0, W, D, rc, wc) {
    if (W >= D) {
      const n = Math.floor(D / 4);
      for (let r = 0; r < n; r++) {
        tb.slope(x0 - 1, y + 3 * r, z0 + D - 2 - 2 * r, W + 2, 's', rc); tb.slope(x0 - 1, y + 3 * r, z0 + 2 * r, W + 2, 'n', rc);
        const gl = D - 4 * r - 4; if (gl > 0) { tb.brick(x0, y + 3 * r, z0 + 2 * r + 2, 1, gl, wc); tb.brick(x0 + W - 1, y + 3 * r, z0 + 2 * r + 2, 1, gl, wc); }
      }
      const m = D - 4 * n; if (m > 0) tb.brick(x0 - 1, y + 3 * n, z0 + 2 * n, W + 2, m, rc);
    } else {
      const n = Math.floor(W / 4);
      for (let r = 0; r < n; r++) {
        tb.slope(x0 + W - 2 - 2 * r, y + 3 * r, z0 - 1, D + 2, 'e', rc); tb.slope(x0 + 2 * r, y + 3 * r, z0 - 1, D + 2, 'w', rc);
        const gl = W - 4 * r - 4; if (gl > 0) { tb.brick(x0 + 2 * r + 2, y + 3 * r, z0, gl, 1, wc); tb.brick(x0 + 2 * r + 2, y + 3 * r, z0 + D - 1, gl, 1, wc); }
      }
      const m = W - 4 * n; if (m > 0) tb.brick(x0 + 2 * n, y + 3 * n, z0 - 1, m, D + 2, rc);
    }
  }
  function building(x0, z0, W, D, face, st, nb) {
    const S = sides(x0, z0, W, D), back = OPP[face];
    let y = 0, prevShop = false;
    for (let f = 0; f < st.floors; f++) {
      const shopF = f === 0 && st.shop, hasBand = !shopF && !prevShop, winH = 9;
      for (const k of ['s', 'n', 'w', 'e']) {
        const sd = S[k]; if (sd.len <= 0) continue;
        const vis = k === face || (k !== back && f >= (nb[k] ?? 0) && hi);
        if (low && k !== face) { solid(sd, y, (hasBand ? 3 : 0) + winH + (shopF ? 6 : 0), st.wall, 16, f & 1); continue; }
        if (hasBand) solid(sd, y, 3, f === 0 ? st.plinth : st.trim, 8, f & 1);
        const yw = y + (hasBand ? 3 : 0);
        if (vis) {
          const bays = glazed(sd, yw, winH, st.wall, shopF && k === face ? C.tClear : st.glass, shopF && k === face ? 3 : (k === face ? st.pw : 3), k === face && f === 0 && !shopF ? C.reddishBrown : null);
          if (k === face && st.balc && f > 0 && hi) bays.forEach((bi, j) => {
            if ((j + f) % 2) return; const r = out(sd, bi, st.pw, 0, 2), rr = out(sd, bi, st.pw, 1, 1);
            tb.plate(r.x, yw, r.z, r.lx, r.lz, st.trim); tb.brick(rr.x, yw + 1, rr.z, rr.lx, rr.lz, st.balcC, { h: 3 });
          });
        } else solid(sd, yw, winH, st.wall, 12, f & 1);
        if (shopF) solid(sd, yw + winH, 6, k === face ? st.trim : st.wall, 8, 1);
      }
      if (shopF) {
        const sd = S[face], [c1, c2] = st.awn;
        for (let i = 1; i + 2 <= sd.len - 1; i += 2) { const r = out(sd, i, 2, 0, 2); tb.slope(r.x, 9, r.z, 2, face, (i >> 1) & 1 ? c2 : c1); }
        const name = SHOPS[shopN++ % SHOPS.length], bg = SIGNBG[shopN % SIGNBG.length];
        if (hi || shopN % 2) {
          const w = sd.len - 2, off = 1, draw = label(name, bg);
          if (face === 's') tb.print(x0 + off, 12, z0 + D, w, 1.1, draw, { face: 's', px: 40 });
          else if (face === 'n') tb.print(x0 + off, 12, z0, w, 1.1, draw, { face: 'n', px: 40 });
          else if (face === 'e') tb.print(x0 + W, 12, z0 + 1 + off, w - 2, 1.1, draw, { face: 'e', px: 40 });
          else tb.print(x0, 12, z0 + 1 + off, w - 2, 1.1, draw, { face: 'w', px: 40 });
        }
      }
      y += (hasBand ? 3 : 0) + winH + (shopF ? 6 : 0); prevShop = shopF;
    }
    if (st.roof === 'gable') { gable(x0, y, z0, W, D, st.roofC, st.wall); return; }
    if (low) { bigTiles(x0, y, z0, W, D, st.trim); return; }
    for (const k of ['s', 'n', 'w', 'e']) solid(S[k], y, 3, st.trim, 8, st.floors & 1);
    bigTiles(x0 + 1, y, z0 + 1, W - 2, D - 2, st.roofTop);
    const nX = st.floors > 6 ? 2 : ri(1, 3);
    for (let j = 0; j < nX; j++) {
      const rx = x0 + ri(2, W - 4), rz = z0 + ri(2, D - 4), kind = R();
      if (kind < .45) tb.round(rx, y + 1, rz, C.black, { d: 2, h: 5 });
      else if (kind < .7) { tb.brick(rx, y + 1, rz, 2, 2, C.lightGray, { h: 3 }); tb.tile(rx, y + 4, rz, 2, 2, C.darkGray); }
      else if (kind < .85) tb.tile(rx, y + 1, rz, 2, 2, C.darkBlue);
      else { tb.leaf(rx + 1, y + 2, rz + 1, 1.3, C.brightGreen); tb.leaf(rx + .2, y + 2, rz + .4, 1, C.green); }
    }
    if (st.tower) { tb.round(x0 + (W >> 1), y + 1, z0 + (D >> 1), C.lightGray, { h: 18, studs: false }); tb.round(x0 + (W >> 1), y + 19, z0 + (D >> 1), C.tRed, { h: 1, mat: 'trans' }); }
  }
  function style(kind, w) {
    const wall = R.pick(WALLS), trim = R.pick(TRIMS.filter(t => t !== wall));
    const st = { wall, trim, plinth: R() < .5 ? C.darkTan : C.reddishBrown, glass: R.pick([C.tClear, C.tLightBlue, C.tClear]), pw: 2, floors: 3, shop: false, roof: 'flat', roofTop: R.pick([C.lightGray, C.darkGray, C.tan]), awn: R.pick(AWN), balc: false, balcC: R.pick([C.white, C.reddishBrown, C.darkGray]), roofC: R.pick(ROOFS) };
    const r = R();
    if (kind === 'mixed') { st.floors = ri(2, 5); st.shop = r < .7; st.balc = r > .5; }
    else if (kind === 'tall') {
      if (w >= 12 && r < .3) Object.assign(st, { floors: ri(9, 13), wall: R.pick([C.white, C.lightGray, C.darkBlue, C.silver]), trim: R.pick([C.white, C.lightGray]), glass: R.pick([C.tLightBlue, C.tBlue]), pw: 3, tower: true });
      else { st.floors = ri(5, 8); st.balc = true; st.shop = r < .5; }
    } else if (kind === 'house') { st.floors = ri(1, 2); st.roof = r < .75 ? 'gable' : 'flat'; st.shop = r > .85 || (st.roof === 'flat' && r < .9); if (st.shop) st.floors = Math.max(st.floors, 2); }
    else if (kind === 'low') { st.floors = ri(2, 4); st.balc = r < .5; st.shop = r > .7; st.roof = r < .3 ? 'gable' : 'flat'; }
    if (low) st.floors = Math.min(st.floors, kind === 'tall' ? 5 : kind === 'mixed' ? 3 : 4);
    return st;
  }
  // a row of buildings along `axis` from a0..a1, footprint depth f0..f1, front facing `face`
  function row(a0, a1, f0, f1, axis, face, kind) {
    const ws = []; let a = a0;
    while (a < a1) { const rem = a1 - a; const w = rem <= 18 ? rem : ri(10, 15); ws.push(w); a += w; }
    const sts = ws.map(w => style(kind, w));
    let u = a0;
    ws.forEach((w, i) => {
      const st = sts[i], depth = f1 - f0, D = Math.max(8, depth - (hi ? ri(0, 2) : 0)), set = R() < .25 ? 1 : 0;
      const pf = i ? sts[i - 1].floors : 0, nf = i < ws.length - 1 ? sts[i + 1].floors : 0;
      let x0, z0, W, DD, nb;
      if (axis === 'x') { x0 = u; W = w; DD = D - set; z0 = face === 's' ? f1 - set - DD : f0 + set; nb = { w: pf, e: nf }; }
      else { z0 = u; W = D - set; DD = w; x0 = face === 'e' ? f1 - set - W : f0 + set; nb = { n: pf, s: nf }; }
      if (st.roof === 'gable' && st.floors > 0) {}
      building(x0, z0, W, DD, face, st, nb);
      u += w;
    });
  }
  const pT0 = tb.stats().pieces;
  const XSEG = [[-146, -38], [-24, 24], [38, 146]], ZSEG = [[-100, -38], [-24, 24], [38, 100]];
  // north: shops by the ring, canal, tall backdrop, seafront
  for (const [a, c] of XSEG) { row(a, c, -116, -102, 'x', 's', 'mixed'); row(a, c, -146, -132, 'x', 's', 'tall'); }
  // east / west (middle blocks: park and monument)
  for (const [a, c] of ZSEG) {
    const mid = a === -24;
    if (!mid) { row(a, c, 110, 126, 'z', 'w', 'mixed'); row(a, c, 128, 146, 'z', 'w', 'tall'); row(a, c, -126, -110, 'z', 'e', 'mixed'); row(a, c, -146, -128, 'z', 'e', 'tall'); }
  }
  // south: houses and low apartments
  for (const [a, c] of XSEG) { row(a, c, 114, 128, 'x', 'n', 'house'); if (hi) row(a, c, 130, 146, 'x', 'n', 'low'); }
  const pTown = tb.stats().pieces - pT0;

  /* ---------------- canal, bridges, sea wall ---------------- */
  for (let x = -151; x < 151; x += 8) {
    const l = Math.min(8, 151 - x);
    tb.brick(x, -4, -120, l, 1, C.darkTan, { h: 4 }); tb.brick(x, -4, -127, l, 1, C.darkTan, { h: 4 });
    tb.tile(x, -3, -126, l, 6, C.tBlue, { mat: 'trans' });
  }
  for (const bx of [-31, 31]) {
    for (const px of [bx - 7, bx + 6]) { tb.brick(px, 2, -127, 1, 8, C.white, { h: 3 }); if (hi) tb.brick(px, -2, -126, 1, 6, C.sand, { h: 2 }); }
  }
  for (const fx of [-88, 88]) {                         // footbridges
    tb.brick(fx - 1, 2, -119, 3, 1, C.lightGray, { h: 2 }); tb.brick(fx - 1, 2, -128, 3, 1, C.lightGray, { h: 2 });
    tb.plate(fx - 1, 4, -128, 3, 10, C.white);
    tb.brick(fx - 1, 5, -127, 1, 8, C.red, { h: 3 }); tb.brick(fx + 1, 5, -127, 1, 8, C.red, { h: 3 });
  }
  // sea wall + railing + palms along the waterfront
  const edge = (fn) => { for (let a = -151; a < 151; a += 8) fn(a, Math.min(8, 151 - a)); };
  edge((a, l) => {
    tb.brick(a, -3, -151, l, 1, C.darkTan); tb.brick(a, -3, 150, l, 1, C.darkTan);
    if (!(a + l > -127 && a < -119)) { tb.brick(-151, -3, a, 1, l, C.darkTan); tb.brick(150, -3, a, 1, l, C.darkTan); }
  });
  if (hi) {
    for (let a = -148; a < 148; a += 4) {
      tb.round(a, 2, -151, C.white, { h: 4, studs: false }); tb.plate(a, 6, -151, 4, 1, C.white);
      if (a < -128 || a > -118) { tb.round(150, 2, a, C.white, { h: 4, studs: false }); tb.plate(150, 6, a, 1, 4, C.white); tb.round(-151, 2, a, C.white, { h: 4, studs: false }); tb.plate(-151, 6, a, 1, 4, C.white); }
    }
    for (let a = -136; a <= 136; a += 24) { tree(tb, a + .5, -149.5, 2, 'palm', 1, R); if (Math.abs(a + 123) > 8) { tree(tb, 149.5, a + .5, 2, 'palm', 1, R); tree(tb, -149.5, a + .5, 2, 'palm', 1, R); } }
  }

  /* ---------------- low zones: trees, stalls, parked vehicles, bus stops ---------------- */
  const statics = [];
  function planterTree(x, z, kind = 'round') { tb.brick(x, 0, z, 3, 3, C.darkTan, { h: 2 }); tb.tile(x, 2, z, 3, 3, C.reddishBrown); tree(tb, x + 1.5, z + 1.5, 3, kind, .9, R); }
  function flowerBed(x, z, lx, lz) { tb.brick(x, 0, z, lx, lz, C.darkTan, { h: 2 }); tb.tile(x, 2, z, lx, lz, C.reddishBrown); const n = Math.max(2, (lx * lz) >> 2); for (let i = 0; i < n; i++) tb.leaf(x + .6 + R() * (lx - 1.2), 3.2, z + .6 + R() * (lz - 1.2), .7, R.pick([C.orange, C.yellow, C.magenta, C.brightGreen, C.orange])); }
  function stall(x, z) {
    const c = R.pick([C.blue, C.red, C.green, C.orange]);
    tb.brick(x, 0, z, 3, 2, C.reddishBrown); tb.plate(x, 3, z, 3, 2, C.tan);
    if (hi) { tb.round(x + R() * 2, 4, z + .5, R.pick([C.orange, C.red, C.lime, C.yellow]), { h: 1 }); tb.round(x + 1.5, 4, z, C.silver, { h: 2, mat: 'metal' }); }
    tb.round(x + 1, 3, z + 1, C.darkGray, { h: 12, studs: false }); tb.plate(x - .5, 15, z - .5, 4, 3, c); tb.tile(x - .5, 16, z - .5, 4, 3, c === C.red ? C.white : C.yellow);
    return [x + 1.5, z + 3.2];
  }
  function bench(x, z, along) { if (along === 'z') { tb.brick(x, 0, z, 1, 1, C.darkGray, { h: 2 }); tb.brick(x, 0, z + 2, 1, 1, C.darkGray, { h: 2 }); tb.plate(x, 2, z, 1, 3, C.reddishBrown); } else { tb.brick(x, 0, z, 1, 1, C.darkGray, { h: 2 }); tb.brick(x + 2, 0, z, 1, 1, C.darkGray, { h: 2 }); tb.plate(x, 2, z, 3, 1, C.reddishBrown); } }
  function busStop(x, z, along) {
    if (along === 'z') { tb.round(x, 0, z, C.darkGray, { h: 13, studs: false }); tb.round(x, 0, z + 5, C.darkGray, { h: 13, studs: false }); tb.brick(x + 1, 0, z, 1, 6, C.tLightBlue, { h: 9, mat: 'trans', studs: false }); tb.plate(x - 1, 13, z - .5, 3, 7, C.red); tb.tile(x - 1, 14, z - .5, 3, 7, C.white); tb.plate(x, 2, z + 1, 1, 4, C.darkGray); }
    else { tb.round(x, 0, z, C.darkGray, { h: 13, studs: false }); tb.round(x + 5, 0, z, C.darkGray, { h: 13, studs: false }); tb.brick(x, 0, z + 1, 6, 1, C.tLightBlue, { h: 9, mat: 'trans', studs: false }); tb.plate(x - .5, 13, z - 1, 7, 3, C.red); tb.tile(x - .5, 14, z - 1, 7, 3, C.white); tb.plate(x + 1, 2, z, 4, 1, C.darkGray); }
  }
  function park(k, x, z, ry) { const g = clone(k); g.position.set(x, 0, z); g.rotation.y = ry; statics.push(g); }
  let busStops = 0, vendors = 0;
  // east/west strips (along z, 8 deep), south strip (along x, 12 deep)
  const strips = [];
  for (const [a, c] of ZSEG) { strips.push({ ax: 'z', a: a + 2, c: c - 2, d0: 100, side: 1 }, { ax: 'z', a: a + 2, c: c - 2, d0: -108, side: -1 }); }
  for (const [a, c] of XSEG) strips.push({ ax: 'x', a: a + 2, c: c - 2, d0: 100, side: 1 });
  for (const sp of strips) {
    let u = sp.a; let k = 0;
    while (u < sp.c - 8) {
      const m = (k++ + Math.floor(R() * 3)) % 7, X = (du, dd) => sp.ax === 'z' ? sp.d0 + dd : u + du, Z = (du, dd) => sp.ax === 'z' ? u + du : sp.d0 + dd;
      const deep = sp.ax === 'x' ? 12 : 8;
      if (m === 0 || (low && m % 2)) { planterTree(X(0, 1), Z(0, 1)); u += 6; }
      else if (m === 1) { if (sp.ax === 'z') park('auto', X(0, 5), Z(4, 0), 0); else park('auto', X(4, 0), Z(0, 6), Math.PI / 2); u += 9; }
      else if (m === 2) { const p = stall(X(0, sp.ax === 'z' ? 3 : 5), Z(0, sp.ax === 'z' ? 3 : 5)); if (hi && vendors < 4) { const f = crowd.add({ x: p[0], y: 0, z: p[1], ry: sp.ax === 'z' ? (sp.side > 0 ? -Math.PI / 2 : Math.PI / 2) : Math.PI, pose: 'talk' }); if (f) vendors++; } u += 7; }
      else if (m === 3) { flowerBed(X(0, 1), Z(0, 1), sp.ax === 'z' ? 2 : 6, sp.ax === 'z' ? 6 : 2); if (hi) bench(X(sp.ax === 'z' ? 0 : 0, sp.ax === 'z' ? 3 : 3), Z(sp.ax === 'z' ? 1 : 0, sp.ax === 'z' ? 0 : 0), sp.ax); u += 8; }
      else if (m === 4 && busStops < (hi ? 4 : 2)) { busStop(X(0, sp.ax === 'z' ? (sp.side > 0 ? 1 : 6) : 1), Z(0, 1), sp.ax); busStops++; if (hi) for (let j = 0; j < 2; j++) crowd.add({ x: X(1.5 + j * 2.5, 2.6), z: Z(1.5 + j * 2.5, 2.6), y: 0, ry: sp.ax === 'z' ? -sp.side * Math.PI / 2 : Math.PI, pose: j ? 'talk' : 'idle' }); u += 9; }
      else if (m === 5) { const kk = R.pick(['carR', 'carB', 'carW', 'taxi']); if (sp.ax === 'z') park(kk, X(0, sp.side > 0 ? 5 : 3), Z(5, 0), 0); else park(kk, X(5, 0), Z(0, 7), Math.PI / 2); u += 11; }
      else { if (hi) for (let j = 0; j < 3; j++) { if (sp.ax === 'z') park(j & 1 ? 'sc1' : 'sc2', X(0, 4), Z(1.5 + j * 2, 0), Math.PI / 2 + .3); else park(j & 1 ? 'sc1' : 'sc2', X(1.5 + j * 2, 0), Z(0, 6), .3); } else planterTree(X(0, 1), Z(0, 1)); u += 7; }
      if (low) u += 7;
      void deep;
    }
  }
  // the park (east middle block): pond, paths, trees, a cricket pitch
  {
    const x0 = 110, z0 = -24;
    tb.tiles(x0 + 16, 0, z0, 4, 48, C.tan); tb.tiles(x0, 0, z0 + 22, 36, 4, C.tan);
    tb.brick(x0 + 3, 0, z0 + 4, 10, 1, C.lightGray, { h: 2 }); tb.brick(x0 + 3, 0, z0 + 13, 10, 1, C.lightGray, { h: 2 });
    tb.brick(x0 + 3, 0, z0 + 5, 1, 8, C.lightGray, { h: 2 }); tb.brick(x0 + 12, 0, z0 + 5, 1, 8, C.lightGray, { h: 2 });
    tb.tiles(x0 + 4, 0, z0 + 5, 8, 8, C.tBlue, { mat: 'trans' });
    tb.round(x0 + 7, 1, z0 + 8, C.white, { d: 2, h: 3 }); tb.round(x0 + 7.5, 4, z0 + 8.5, C.tLightBlue, { h: 4, mat: 'trans', studs: false });
    tb.tile(x0 + 24, 0, z0 + 30, 2, 12, C.tan);
    for (const zz of [z0 + 30, z0 + 41]) tb.round(x0 + 24.5, 1, zz, C.white, { h: 3, studs: false });
    const spots = [[x0 + 3, z0 + 18], [x0 + 30, z0 + 4], [x0 + 32, z0 + 15], [x0 + 6, z0 + 34], [x0 + 12, z0 + 44], [x0 + 32, z0 + 44], [x0 + 22, z0 + 8], [x0 + 3, z0 + 28]];
    spots.forEach(([x, z], i) => tree(tb, x, z, 0, i % 3 === 2 ? 'pine' : 'round', 1.1, R));
    for (let i = 0; i < (hi ? 14 : 6); i++) tree(tb, x0 + 1 + (i % 7) * 5, i < 7 ? z0 + 1 : z0 + 47, 0, 'bush', .8, R);
    if (hi) { bench(x0 + 14, z0 + 6, 'z'); bench(x0 + 21, z0 + 14, 'z');
      crowd.add({ x: x0 + 25, y: 0, z: z0 + 29, ry: 0, pose: 'idle', shirt: C.white, pants: C.white });
      crowd.add({ x: x0 + 25, y: 0, z: z0 + 43.5, ry: Math.PI, pose: 'point', shirt: C.white, pants: C.white });
      crowd.add({ x: x0 + 29, y: 0, z: z0 + 36, ry: -Math.PI / 2, pose: 'cheer', shirt: C.blue }); }
  }
  // monument gardens (west middle block): a sandstone gate, fountain, lawns
  {
    const gx = -132, gz = 0;
    tb.tiles(-146, 0, -2, 36, 4, C.tan);
    for (const pz of [-8, 4]) { tb.fill(gx, 0, gz + pz, 4, 33, 4, C.sand, { kind: 'brick' }); tb.brick(gx - 1, 0, gz + pz - 1, 6, 6, C.darkTan, { h: 3 }); }
    tb.fill(gx, 33, gz - 8, 4, 6, 16, C.sand, { kind: 'brick' });
    tb.brick(gx - 1, 39, gz - 9, 6, 18, C.tan, { kind: 'plate', h: 1 });
    tb.fill(gx, 40, gz - 5, 4, 6, 10, C.sand, { kind: 'brick' });
    tb.round(gx + 1, 46, gz - 1, C.darkTan, { d: 2, h: 3 });
    tb.print(gx + 4, 34, gz - 4, 8, 1.6, label('CITY GATE', '#958A73', '#F2F3F2'), { face: 'e', px: 40 });
    tb.round(-120, 0, -1, C.white, { d: 2, h: 2 }); tb.round(-119.5, 2, -.5, C.tLightBlue, { h: 5, mat: 'trans', studs: false });
    for (const [x, z] of [[-142, -18], [-142, 18], [-116, -18], [-116, 18], [-138, -12], [-138, 12]]) tree(tb, x, z, 0, 'pine', 1, R);
    if (hi) { flowerBed(-126, -18, 6, 2); flowerBed(-126, 16, 6, 2); }
  }

  /* ---------------- sky: clouds, helicopter, birds; boats ---------------- */
  function mkCloud(n) { const a = asm(); for (let i = 0; i < n; i++) a.leaf((R() - .5) * 14, R() * 5, (R() - .5) * 7, R.range(2, 3.6), C.white); const g = a.finish(); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); return g; }
  const CL = [mkCloud(9), mkCloud(12)];
  const clouds = [];
  const cloudSpots = hi ? [[-260, 82, -175], [-40, 70, -230], [160, 88, -190], [300, 64, -140], [-300, 74, 60], [260, 78, 120], [60, 90, -320]] : [[-200, 78, -190], [120, 84, -210], [280, 70, -60]];
  cloudSpots.forEach(([x, y, z], i) => { const g = CL[i % 2].clone(); g.position.set(x, y, z); g.scale.setScalar(R.range(1.8, 2.8)); g.rotation.y = R() * 6; group.add(g); clouds.push({ g, v: R.range(.6, 1.2) }); });
  let heli = null;
  {
    const a = asm();
    a.brick(-1.5, 0, -2, 3, 4, C.red); a.brick(-1.5, 3, -2, 3, 2, C.red); a.brick(-1.5, 3, 0, 3, 2, C.tClear, { mat: 'trans', studs: false });
    a.slope(-1.5, 0, 2, 3, 's', C.tClear, { mat: 'trans' }); a.plate(-1.5, 6, -2, 3, 4, C.white);
    a.brick(-.5, 3, -9, 1, 7, C.red, { kind: 'plate', h: 2 }); a.brick(-.5, 5, -9, 1, 2, C.white);
    a.plate(-1.5, -1, -2, 1, 5, C.darkGray); a.plate(.5, -1, -2, 1, 5, C.darkGray);
    a.round(-.5, 7, -.5, C.darkGray, { h: 2, studs: false });
    const g = a.finish();
    const rotor = new THREE.Mesh(mergeGeometries([new THREE.BoxGeometry(15, .1, .7), new THREE.BoxGeometry(.7, .1, 15)]), smat('#2a2c30', .4)); rotor.position.y = 9 * PH + .05; g.add(rotor);
    group.add(g); heli = { g, rotor };
  }
  const birdGeo = new THREE.BufferGeometry(); birdGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .4, -1.4, .5, -.2, 0, 0, -.4, 0, 0, .4, 0, 0, -.4, 1.4, .5, -.2], 3)); birdGeo.computeVertexNormals();
  const NB = hi ? 14 : 7, birds = new THREE.InstancedMesh(birdGeo, new THREE.MeshStandardMaterial({ color: '#2b2f36', side: THREE.DoubleSide, roughness: .8 }), NB); birds.frustumCulled = false; group.add(birds);
  const birdP = Array.from({ length: NB }, () => ({ r: R.range(-6, 6), y: R.range(-3, 3), ph: R() * 6, a: R() * .6 }));
  const boats = [];
  {
    const a = asm(); a.brick(-2, 0, -5, 4, 9, C.blue); a.brick(-1, 0, 4, 2, 2, C.blue); a.plate(-2, 3, -5, 4, 9, C.white); a.brick(-1.5, 4, -4, 3, 3, C.white, { h: 6 }); a.plate(-2, 10, -4.5, 4, 4, C.red); a.round(-.5, 4, 2, C.reddishBrown, { h: 15, studs: false });
    const bg = a.finish();
    const spots = hi ? [[-120, -185, .2], [90, -200, 2.4], [205, 40, 1.2], [-200, 110, 4]] : [[-120, -185, .2], [90, -200, 2.4]];
    for (const [x, z, ry] of spots) { const g = bg.clone(); g.position.set(x, -1.4, z); g.rotation.y = ry; group.add(g); boats.push({ g, x, z, ph: R() * 6, ry }); }
  }
  statics.forEach(g => g.updateMatrixWorld());

  /* ---------------- finish ---------------- */
  const pAll = tb.stats().pieces;
  const root = tb.finish(); group.add(root);
  console.info(`[town] pieces: streets ${pStreets}, buildings ${pTown}, total ${pAll} (+studs ${tb.stats().pieces}); vehicles ${cars.length}, peds ${peds.length}`);
  window.__town = { cars, peds };
  window.__townStats = { streets: pStreets, buildings: pTown, total: pAll, vehicles: cars.length, peds: peds.length };

  /* ---------------- update ---------------- */
  const pa = { x: 0, z: 0 }, pb = { x: 0, z: 0 };
  function update(dt, t) {
    dt = Math.min(dt, .05);
    paintLights(t);
    // vehicles: place from s, then work out how far each may go
    for (const v of cars) {
      at(v.P, v.s, pa); v.x = pa.x; v.z = pa.z;
      at(v.P, v.s + 1.5, pa); at(v.P, v.s - 1.5, pb); let hx = pa.x - pb.x, hz = pa.z - pb.z; const l = Math.hypot(hx, hz) || 1; v.hx = hx / l; v.hz = hz / l;
      v.g.position.set(v.x, .4, v.z); v.g.rotation.y = Math.atan2(v.hx, v.hz);
    }
    const A = 6;
    for (const v of cars) {
      let lim = 1e9; const front = v.s + v.L / 2, PL = v.P.L;
      for (const e of v.P.ev) {
        let D = e.s - front; D = ((D % PL) + PL) % PL; if (D > 45) continue;
        const st = light(e.node, e.axis, t); if (st === 0) continue;
        const brake = v.v * v.v / (2 * A);
        if ((st === 2 && D > brake * .5) || (st === 1 && D > brake)) lim = Math.min(lim, D);
      }
      for (const w of cars) {
        if (w === v) continue;
        const dx = w.x - v.x, dz = w.z - v.z, ahead = dx * v.hx + dz * v.hz; if (ahead <= 0 || ahead > 26) continue;
        const lat = Math.abs(dx * v.hz - dz * v.hx); if (lat > 2.4) continue;
        if (v.hx * w.hx + v.hz * w.hz > .4 || (v.stuck < 5 && ahead < 9 && cars.indexOf(w) < cars.indexOf(v))) lim = Math.min(lim, ahead - (v.L + w.L) / 2 - 1.2);
      }
      const vt = Math.min(v.vmax, Math.sqrt(2 * A * Math.max(0, lim - .3)));
      v.v += Math.max(-2.5 * A * dt, Math.min(A * dt, vt - v.v)); if (v.v < 0) v.v = 0;
      v.stuck = v.v < .1 ? v.stuck + dt : 0; if (v.stuck > 8) v.stuck = 0;
      v.s += v.v * dt;
    }
    for (const p of peds) {
      p.s += p.sp * dt; const P = p.P;
      let s = p.s, dir = Math.sign(p.sp);
      if (P.pp) { const L2 = P.L * 2; s = ((s % L2) + L2) % L2; if (s > P.L) { s = L2 - s; dir = -dir; } }
      at(P, s, pa); at(P, s + .5 * dir, pb);
      p.f.x = pa.x; p.f.z = pa.z; p.f.ry = Math.atan2(pb.x - pa.x, pb.z - pa.z);
    }
    for (const c of clouds) { c.g.position.x += c.v * dt; if (c.g.position.x > 420) c.g.position.x = -420; }
    if (heli) { const a = t * .07, r = 165; heli.g.position.set(Math.cos(a) * r, 46 + Math.sin(t * .4) * 1.5, -30 + Math.sin(a) * r * .8); heli.g.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a) * .8); heli.g.rotation.z = .12; heli.rotor.rotation.y = t * 22; }
    for (let i = 0; i < NB; i++) {
      const q = birdP[i], a = t * .22 + q.a, cx = -20 + Math.cos(a) * (70 + q.r), cz = -10 + Math.sin(a) * (55 + q.r), flap = Math.sin(t * 9 + q.ph);
      _q.setFromEuler(_e.set(0, -a, 0)); _m.compose(_p.set(cx, 38 + q.y + Math.sin(t * .5 + q.ph), cz), _q, _s.set(1, flap, 1)); birds.setMatrixAt(i, _m);
    }
    birds.instanceMatrix.needsUpdate = true;
    for (const bo of boats) { bo.g.position.y = -1.4 + Math.sin(t * 1.1 + bo.ph) * .12; bo.g.rotation.z = Math.sin(t * .8 + bo.ph) * .03; bo.g.position.x = bo.x + Math.sin(t * .03 + bo.ph) * 20; }
    if (waterTex) { waterTex.offset.x = t * .004; waterTex.offset.y = t * .0025; }
  }
  return { group, update };
}
