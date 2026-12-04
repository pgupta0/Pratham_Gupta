/* curious.js: Still Curious Park. What Pratham does off the clock: music & singing, pool, new food, new places.
   A joyful brick park: a lake with a rowing boat and a family of ducks, a jetty with a signpost to faraway
   cities and a suitcase, a wedding-cake bandstand where Pratham sings with a guitarist and a drummer,
   a pool pavilion with pendant lamps, a row of street-food stalls with steam, kids running on the lawn
   and a paper plane gliding over it all.
   Beat 1  establishing park life ("Off the clock / Still / curious.").
   Beat 2  close on the band: notes float up, the pool rack breaks next door, the paper plane passes the lens.
   Coordinates: everything is built in LOCAL studs (plot centre = 0,0; x -24..24, z -24..24) and offset
   to the plot (0, -62). */

const FONT = 'Inter, Arial, sans-serif';
const TEAL = '#14B8A6', TEAL_D = '#0E7C70', CORAL = '#FF6F59', SANDT = '#E6D3AE', CREAM = '#F6EBD8';
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const sm = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
function fitText(g, txt, x, y, maxW, size, weight = 800) {
  let s = size; g.font = `${weight} ${s}px ${FONT}`;
  const w = g.measureText(txt).width; if (w > maxW) { s = s * maxW / w; g.font = `${weight} ${s}px ${FONT}`; }
  g.fillText(txt, x, y); return s;
}

export async function build(ctx) {
  const { THREE, b, C, PH, tree, crowd, quality, rng, sfx, plot } = ctx;
  const low = quality === 'low', hi = !low;
  const OX = plot.cx, OZ = plot.cz;
  const group = new THREE.Group(); group.position.set(OX, 0, OZ);   // movable things live in local coords
  const p0 = b.stats().pieces;
  const R = rng, pick = a => a[Math.floor(R() * a.length)];
  // local-coordinate wrappers around the static builder
  const L = {};
  for (const k of ['brick', 'plate', 'tile', 'tiles', 'plates', 'fill', 'wall', 'round', 'cone', 'slope', 'leaf', 'print']) L[k] = (x, y, z, ...r) => b[k](x + OX, y, z + OZ, ...r);
  const T3 = (x, z, k = 'round', s = 1, y = 0) => tree(b, x + OX, z + OZ, y, k, s, R);
  const dummy = new THREE.Object3D(), tmpC = new THREE.Color();

  /* ================================================================ layout (local studs)
     lake        ellipse centre (-14,-14), radii 9.5 x 8.5  (x -23.5..-4.5, z -22.5..-5.5), stone rim
     jetty       x -14..-12, z -11..-3; signpost + suitcase at (-9,-2)
     bandstand   disc centre (6,-13), r 7 (x -1..13, z -20..-6), steps at z -7..-5
     pavilion    x 14..24, z -18..0 (pool table x 16..22, z -16..-4)
     promenade   z -4..-1, x -24..14
     food stalls x -23..-3, z 4..8 (facing south), seating z 8..14
     path        x 4..8 from the promenade to the south edge; entrance arch at z 19..21
     lawns       the rest (kids, flowers, benches, trees) */
  const LAKE = (x, z) => ((x + .5 + 14) / 9.5) ** 2 + ((z + .5 + 14) / 8.5) ** 2;
  const BS = [6, -13], BR = 7;
  const inStage = (x, z) => Math.hypot(x + .5 - BS[0], z + .5 - BS[1]) < BR;
  const ground = (x, z) => {
    const e = LAKE(x, z);
    if (e < 1) return 'W';
    if (inStage(x, z)) return null;
    if (x >= 3 && x < 9 && (z === -7 || z === -6)) return null;                // bandstand steps
    if (x >= 14 && z >= -18 && z < 0) return ((Math.floor(x / 2) + Math.floor(z / 2)) % 2) ? C.white : '#CDBB9C';   // pavilion floor
    if (e < 1.3 && z < -4) return ((x * 7 + z * 13) % 5 === 0) ? C.darkTan : ((x + z) % 3 ? C.lightGray : '#B9B4A8');   // stone rim
    if (z >= -4 && z < -1) return (z === -3) ? SANDT : C.darkTan;              // promenade
    if (x >= 4 && x < 8 && z >= -1) return (x === 4 || x === 7) ? C.darkTan : SANDT;   // main path
    if (x >= -23 && x < 3 && z >= 4 && z < 14) return ((x + z) % 2 === 0) ? CREAM : '#F2C7A5';   // food court
    if (x >= -23 && x < 3 && z >= -1 && z < 4) return SANDT;                  // walk in front of the court
    return null;
  };
  // greedy paving: largest tiles of one colour
  const pave = (x0, z0, x1, z1, colFn, y, o = {}) => {
    const sizes = o.sizes || (low ? [[4, 4], [4, 2], [2, 4], [2, 2], [2, 1], [1, 2], [1, 1]] : [[4, 2], [2, 4], [2, 2], [2, 1], [1, 2], [1, 1]]);
    const used = new Set();
    const ok = (x, z, c) => x < x1 && z < z1 && !used.has(x + ',' + z) && colFn(x, z) === c;
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
      if (used.has(x + ',' + z)) continue;
      const c = colFn(x, z); if (c == null) continue;
      let best = [1, 1];
      for (const [l, w] of sizes) { let g = true; for (let i = 0; i < l && g; i++) for (let k = 0; k < w; k++) if (!ok(x + i, z + k, c)) { g = false; break; } if (g) { best = [l, w]; break; } }
      for (let i = 0; i < best[0]; i++) for (let k = 0; k < best[1]; k++) used.add((x + i) + ',' + (z + k));
      L.brick(x, y, z, best[0], best[1], o.color ? o.color(c) : c, { kind: o.kind || 'tile', h: o.h || 1, mat: o.mat, studs: o.studs });
    }
  };
  // ground pass (y 0): everything but water
  pave(-24, -24, 24, 24, (x, z) => { const c = ground(x, z); return c === 'W' ? null : c; }, 0);
  // the rim stones sit a plate higher so the lake reads as sunk into its bank
  pave(-24, -24, 0, -4, (x, z) => { const c = ground(x, z); return (c && c !== 'W' && LAKE(x, z) < 1.3 && z < -4) ? c : null; }, 1);
  // water: a deep blue bed and a transparent blue surface on top
  pave(-24, -24, 0, -4, (x, z) => ground(x, z) === 'W' ? (LAKE(x, z) < .45 ? 'D' : 'S') : null, 0, { color: c => c === 'D' ? '#1D5EA8' : '#2E86C8' });
  pave(-24, -24, 0, -4, (x, z) => ground(x, z) === 'W' ? 'T' : null, 1, { color: () => C.tBlue, mat: 'trans' });
  // lily pads and reeds
  for (const [x, z] of [[-20, -11], [-19, -10], [-8, -18], [-21, -16], [-7, -9]]) L.round(x, 2, z, pick([C.green, C.brightGreen]), { d: 1, h: 1, studs: false });
  if (hi) { L.round(-18.5, 2, -10.5, C.pink, { h: 1, studs: false }); for (const [x, z] of [[-23, -13], [-23, -15], [-5, -7], [-22, -9]]) for (let i = 0; i < 3; i++) L.round(x + (i % 2) * .4, 2, z + i * .3, i ? C.green : C.darkGreen, { h: 3 + i * 2, studs: false }); }

  /* ================================================================ jetty, signpost, suitcase */
  L.tiles(-14, 2, -11, 2, 8, C.nougat);
  for (const [x, z] of [[-15, -11], [-12, -11], [-15, -7], [-12, -7]]) L.round(x, 0, z, C.reddishBrown, { h: 5 });
  L.tile(-14, 3, -11, 2, 1, C.reddishBrown);
  // signpost
  for (let y = 1; y < 22; y += 3) L.round(-9, y, -3, C.white, { h: 3, studs: false });
  L.cone(-9, 22, -3, C.red, { h: 2 });
  L.plate(-10, 1, -4, 3, 3, C.darkGray);
  const CITIES = [['Tokyo', C.red, .6, 7.4], ['Paris', C.blue, -2.3, 6.4], ['Cape Town', C.orange, 2.3, 5.4], ['New York', TEAL_D, -.7, 4.4], ['Istanbul', '#8E3A59', 1.6, 3.5]];
  const arrowTex = (name, col, flip) => {
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 72; const g = cv.getContext('2d');
    g.save(); if (flip) { g.translate(320, 0); g.scale(-1, 1); }
    g.fillStyle = col; g.beginPath(); g.moveTo(0, 6); g.lineTo(262, 6); g.lineTo(316, 36); g.lineTo(262, 66); g.lineTo(0, 66); g.closePath(); g.fill();
    g.restore();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, name, flip ? 180 : 140, 38, 230, 40, 800);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  for (const [name, col, ang, y] of CITIES) {
    const g = new THREE.Group(); g.position.set(-8.5, y, -2.5); g.rotation.y = ang;
    const mk = (flip, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, .76), new THREE.MeshStandardMaterial({ map: arrowTex(name, col, flip), transparent: true, alphaTest: .4, roughness: .35 })); m.position.set(1.95, 0, z); if (flip) m.rotation.y = Math.PI; m.castShadow = true; return m; };
    g.add(mk(false, .06), mk(true, -.06)); group.add(g);
  }
  // suitcase with stickers and a little backpack
  L.brick(-7, 1, -3, 3, 1, C.orange, { h: 6, studs: false });
  L.brick(-6, 7, -3, 1, 1, C.black, { kind: 'plate', h: 1, studs: false });
  L.print(-6.9, 1.6, -2, 2.8, 1.8, (g, W, H) => {
    g.fillStyle = C.orange; g.fillRect(0, 0, W, H); g.fillStyle = '#C8640A'; g.fillRect(0, H * .47, W, H * .06);
    const st = [['#fff', TEAL, 'Tokyo'], ['#fff', C.red, 'Paris'], [C.yellow, C.blue, 'NYC']];
    st.forEach(([bg, fg, t], i) => { g.save(); g.translate(W * (.2 + i * .3), H * (i % 2 ? .72 : .28)); g.rotate((i - 1) * .2); g.fillStyle = bg; g.beginPath(); g.ellipse(0, 0, W * .14, H * .2, 0, 0, 7); g.fill(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, t, 0, 2, W * .22, H * .16, 800); g.restore(); });
  }, { face: 's', px: 80 });
  for (const x of [-7, -5]) L.tile(x, 0, -3, 1, 1, C.black);
  if (hi) { L.brick(-4, 1, -3, 1, 1, C.red, { h: 4 }); L.tile(-4, 5, -3, 1, 1, C.darkRed); }

  /* ================================================================ bandstand */
  const disc = (y, r, colFn, h, kind) => {
    for (let z = Math.floor(BS[1] - r); z < BS[1] + r; z++) {
      let x = Math.floor(BS[0] - r);
      while (x < BS[0] + r) {
        const c = colFn(x, z); if (c == null) { x++; continue; }
        let n = 0; while (x + n < BS[0] + r && colFn(x + n, z) === c && n < 4) n++;
        L.brick(x, y, z, n, 1, c, { kind, h, studs: kind !== 'tile' });
        x += n;
      }
    }
  };
  const dist = (x, z) => Math.hypot(x + .5 - BS[0], z + .5 - BS[1]);
  disc(0, BR, (x, z) => dist(x, z) < BR ? (dist(x, z) > 6.1 ? C.white : TEAL) : null, 3, 'brick');
  disc(3, BR, (x, z) => dist(x, z) < BR ? (dist(x, z) > 6.1 ? CORAL : ((x + z) % 2 ? C.nougat : '#E0A578')) : null, 1, 'tile');
  L.brick(3, 0, -7, 6, 1, C.white, { kind: 'tile', h: 2 }); L.brick(3, 0, -6, 6, 1, C.lightGray, { kind: 'tile', h: 1 });
  // columns
  const COLS = [];
  for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; COLS.push([BS[0] + Math.cos(a) * 5.6 - .5, BS[1] + Math.sin(a) * 5.6 - .5]); }
  for (const [x, z] of COLS) { for (let y = 4; y < 19; y += 3) L.round(x, y, z, y === 4 ? C.gold : C.white, { h: 3, studs: false }); }
  // wedding-cake roof
  const RR = [7.6, 6.6, 5.6, 4.5, 3.4, 2.3];
  RR.forEach((r, k) => disc(19 + k, r, (x, z) => dist(x, z) < r ? (k % 2 ? C.white : CORAL) : null, 1, 'plate'));
  L.round(5, 25, -14, C.gold, { d: 2, h: 2 }); L.cone(5.5, 27, -13.5, C.gold, { h: 3 });
  // speakers
  for (const sx of [0.5, 9.5]) {
    L.brick(sx, 4, -15, 2, 2, C.black, { h: 6 });
    L.print(sx + .1, 4.4, -13, 1.8, 2.0, (g, W, H) => {
      g.fillStyle = '#25282c'; g.fillRect(0, 0, W, H);
      for (const [cy, r] of [[.3, .2], [.72, .3]]) { g.fillStyle = '#0d0e10'; g.beginPath(); g.arc(W / 2, H * cy, W * r * 1.08, 0, 7); g.fill(); g.fillStyle = '#4a4f57'; g.beginPath(); g.arc(W / 2, H * cy, W * r * .45, 0, 7); g.fill(); }
    }, { face: 's', px: 48 });
  }
  // drum kit and stool (back of stage)
  L.round(5.5, 4, -18.4, C.black, { h: 3, studs: false });
  const drumMat = new THREE.MeshStandardMaterial({ color: C.red, roughness: .25, metalness: .1 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#F4F1EA', roughness: .5 });
  const goldMat = new THREE.MeshStandardMaterial({ color: C.gold, roughness: .25, metalness: 1 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#aab0b8', roughness: .3, metalness: 1 });
  const blackMat = new THREE.MeshStandardMaterial({ color: '#16181b', roughness: .4 });
  const SY = 4 * PH;
  { // bass drum on its side, facing the audience
    const bd = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.1, 24), drumMat); bd.rotation.x = Math.PI / 2; bd.position.set(6, SY + 1.05, -15.9); bd.castShadow = true; group.add(bd);
    const face = new THREE.Mesh(new THREE.CircleGeometry(.95, 24), headMat); face.position.set(6, SY + 1.05, -15.33); group.add(face);
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
    g.fillStyle = TEAL; g.beginPath(); g.arc(64, 64, 40, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '800 54px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♪', 64, 68);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const logo = new THREE.Mesh(new THREE.CircleGeometry(.6, 24), new THREE.MeshStandardMaterial({ map: tx, roughness: .5 })); logo.position.set(6, SY + 1.05, -15.32); group.add(logo);
    for (const [x, z, r, h, y] of [[4.6, -16.2, .48, .5, 2.2], [7.4, -16.4, .55, .9, 1.7], [5.2, -16.6, .42, .45, 2.75], [6.8, -16.7, .42, .45, 2.75]]) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 18), drumMat); d.position.set(x, SY + y, z); d.castShadow = true; group.add(d);
      const hd = new THREE.Mesh(new THREE.CylinderGeometry(r * .96, r * .96, .03, 18), headMat); hd.position.set(x, SY + y + h / 2, z); group.add(hd);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, y - h / 2, 6), metalMat); st.position.set(x, SY + (y - h / 2) / 2, z); group.add(st);
    }
    for (const [x, z, y] of [[3.8, -17.2, 3.4], [8.3, -17.4, 3.6]]) {
      const cy = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, .05, 20), goldMat); cy.position.set(x, SY + y, z); cy.rotation.x = .2; cy.castShadow = true; group.add(cy);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, y, 6), metalMat); st.position.set(x, SY + y / 2, z); group.add(st);
    }
  }
  // mic stand in front of the singer, guitar for the guitarist
  const SING = { x: 6, z: -9.6, ry: -.55 };
  const fx = Math.sin(SING.ry + .45), fz = Math.cos(SING.ry + .45);
  {
    const mx = SING.x + fx * .95, mz = SING.z + fz * .95;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.42, .5, .1, 16), blackMat); base.position.set(mx, SY + .05, mz); group.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 3.2, 8), metalMat); pole.position.set(mx, SY + 1.6, mz); pole.castShadow = true; group.add(pole);
    const mic = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), new THREE.MeshStandardMaterial({ color: '#6b7078', roughness: .5, metalness: .8 })); mic.position.set(mx - fx * .2, SY + 3.3, mz - fz * .2); group.add(mic);
  }
  const GUIT = { x: 2.4, z: -11.8, ry: -.2 };
  {
    const gt = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .22, 20), new THREE.MeshStandardMaterial({ color: C.orange, roughness: .2 })); body.rotation.x = Math.PI / 2; body.position.set(0, -.2, 0);
    const body2 = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .22, 20), body.material); body2.rotation.x = Math.PI / 2; body2.position.set(0, .38, 0);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(.14, 14), blackMat); hole.position.set(0, .1, .12);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(.16, 1.5, .08), new THREE.MeshStandardMaterial({ color: '#3B2A20', roughness: .4 })); neck.position.set(0, 1.2, .02);
    const head = new THREE.Mesh(new THREE.BoxGeometry(.24, .34, .08), neck.material); head.position.set(0, 2.05, .02);
    gt.add(body, body2, hole, neck, head); gt.traverse(o => { if (o.isMesh) o.castShadow = true; });
    gt.rotation.set(0, 0, -1.05); const holder = new THREE.Group(); holder.add(gt);
    gt.position.set(-.05, 0, 0);
    holder.position.set(GUIT.x + Math.sin(GUIT.ry) * .72, SY + 2.55, GUIT.z + Math.cos(GUIT.ry) * .72); holder.rotation.y = GUIT.ry; group.add(holder);
  }
  // string lights under the roof rim
  const NSL = hi ? 20 : 10, SLC = ['#FFD36B', '#FF8FB1', '#7EF0E0', '#FFE9A8'];
  const slIM = new THREE.InstancedMesh(new THREE.SphereGeometry(.2, 10, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NSL);
  for (let i = 0; i < NSL; i++) { const a = i / NSL * Math.PI * 2; dummy.position.set(BS[0] + Math.cos(a) * 7.25, 18.4 * PH + (i % 2 ? -.25 : 0), BS[1] + Math.sin(a) * 7.25); dummy.updateMatrix(); slIM.setMatrixAt(i, dummy.matrix); slIM.setColorAt(i, tmpC.set(SLC[i % 4]).multiplyScalar(1.8)); }
  group.add(slIM);

  /* ================================================================ pool pavilion */
  for (const [x, z] of [[14, -18], [23, -18], [14, -1], [23, -1], [14, -10], [23, -10]]) {
    L.brick(x, 1, z, 1, 1, C.white, { kind: 'plate', h: 1 });
    for (let y = 2; y < 16; y += 3) L.round(x, y, z, C.white, { h: Math.min(3, 16 - y), studs: false });
  }
  L.plates(14, 16, -18, 10, 18, C.white);
  for (const [x, d] of [[14, 'w'], [22, 'e']]) L.slope(x, 17, -18, 18, d, TEAL);
  for (const [x, d] of [[16, 'w'], [20, 'e']]) L.slope(x, 20, -18, 18, d, C.white);
  L.brick(18, 23, -18, 2, 18, TEAL, { h: 3 });
  for (const z of [-18, -1]) { L.brick(16, 17, z, 6, 1, C.white, { h: 3, studs: false }); L.brick(18, 20, z, 2, 1, C.white, { h: 3, studs: false }); }
  L.print(16.1, 17.3, 0, 5.8, 1.0, (g, W, H) => { g.fillStyle = TEAL_D; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'POOL HALL', W / 2, H * .55, W * .9, H * .66, 800); }, { face: 's', px: 72 });
  // the table: legs, frame, felt, rails, pockets
  for (const [x, z] of [[16, -16], [21, -16], [16, -5], [21, -5], [16, -11], [21, -11]]) L.brick(x, 1, z, 1, 1, '#3B2A20', { h: 3, studs: false });
  L.plates(16, 4, -16, 6, 12, C.reddishBrown);
  L.tiles(17, 5, -15, 4, 10, '#1F7A4A');
  L.brick(16, 5, -16, 6, 1, C.reddishBrown, { kind: 'plate', h: 2, studs: false }); L.brick(16, 5, -5, 6, 1, C.reddishBrown, { kind: 'plate', h: 2, studs: false });
  L.brick(16, 5, -15, 1, 10, C.reddishBrown, { kind: 'plate', h: 2, studs: false }); L.brick(21, 5, -15, 1, 10, C.reddishBrown, { kind: 'plate', h: 2, studs: false });
  for (const [x, z] of [[16, -16], [21, -16], [16, -5], [21, -5], [16, -10.5], [21, -10.5]]) L.brick(x + .15, 7, z + .15, .7, .7, C.black, { kind: 'tile', h: 1, studs: false });
  if (hi) for (const [x, z] of [[16.4, -13], [21.4, -8]]) L.brick(x, 7, z, .25, .25, C.white, { kind: 'tile', h: 1, studs: false });
  // pendant lamps
  for (const z of [-13, -8]) {
    L.brick(18.9, 12, z + .4, .2, .2, C.black, { h: 4, studs: false });
    L.cone(18, 10, z - .5, TEAL_D, { d: 2, h: 2 });
    L.round(18.5, 9.4, z, '#FFE7B0', { h: 1, mat: 'glow', studs: false });
  }
  // cue rack and chalk stand
  L.brick(23, 1, -6, 1, 2, '#3B2A20', { h: 9, studs: false });
  const cueGeo = new THREE.CylinderGeometry(.045, .085, 5.6, 8), cueMat = new THREE.MeshStandardMaterial({ color: '#C79A5B', roughness: .35 });
  for (let i = 0; i < 2; i++) { const c = new THREE.Mesh(cueGeo, cueMat); c.position.set(22.85, 2.9, -5.6 + i * .7); c.rotation.z = .12; group.add(c); }

  // pool balls (felt x 17..21, z -15..-5; top at y 6 plates)
  const BALLR = .27, FELT_Y = 6 * PH + BALLR, FX0 = 17 + BALLR, FX1 = 21 - BALLR, FZ0 = -15 + BALLR, FZ1 = -5 - BALLR;
  const BC = ['#F8F6EE', '#F2C230', '#1E4FC2', '#D0201A', '#6A2A8E', '#F07A16', '#1E8A3A', '#7A1418', '#111111', '#F2C230', '#1E4FC2', '#D0201A', '#6A2A8E', '#F07A16', '#1E8A3A', '#7A1418'];
  const NB = 16, balls = [];
  const ballIM = new THREE.InstancedMesh(new THREE.SphereGeometry(BALLR, 16, 10), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .12, clearcoat: 1, clearcoatRoughness: .05 }), NB);
  ballIM.castShadow = true; ballIM.frustumCulled = false;
  for (let i = 0; i < NB; i++) { ballIM.setColorAt(i, tmpC.set(BC[i])); balls.push({ x: 0, z: 0, vx: 0, vz: 0, on: 1, rot: 0 }); }
  group.add(ballIM);
  const POCK = [[17.1, -14.9], [20.9, -14.9], [17.1, -5.1], [20.9, -5.1], [17, -10], [21, -10]];
  const rack = () => {
    balls[0].x = 19; balls[0].z = -7.2;
    let n = 1; const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
    for (let r = 0; r < 5; r++) for (let j = 0; j <= r; j++) { const B = balls[order[n - 1]]; B.x = 19 + (j - r / 2) * BALLR * 2.04; B.z = -11.2 - r * BALLR * 1.78; n++; }
    for (const B of balls) { B.vx = B.vz = 0; B.on = 1; }
  };
  rack();
  const simulate = (dt) => {
    const steps = 4, h = dt / steps;
    for (let s = 0; s < steps; s++) {
      for (const B of balls) {
        if (!B.on) continue;
        B.x += B.vx * h; B.z += B.vz * h;
        const sp = Math.hypot(B.vx, B.vz);
        if (sp > 0) { const k = Math.max(0, sp - (1.6 + sp * .9) * h) / sp; B.vx *= k; B.vz *= k; }
        if (B.x < FX0) { B.x = FX0; B.vx = Math.abs(B.vx) * .75; } else if (B.x > FX1) { B.x = FX1; B.vx = -Math.abs(B.vx) * .75; }
        if (B.z < FZ0) { B.z = FZ0; B.vz = Math.abs(B.vz) * .75; } else if (B.z > FZ1) { B.z = FZ1; B.vz = -Math.abs(B.vz) * .75; }
        B.rot += sp * h / BALLR;
      }
      for (let i = 0; i < NB; i++) {
        const A = balls[i]; if (!A.on) continue;
        for (let j = i + 1; j < NB; j++) {
          const B = balls[j]; if (!B.on) continue;
          const dx = B.x - A.x, dz = B.z - A.z, d2 = dx * dx + dz * dz, m = BALLR * 2;
          if (d2 < m * m && d2 > 1e-8) {
            const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, ov = (m - d) / 2;
            A.x -= nx * ov; A.z -= nz * ov; B.x += nx * ov; B.z += nz * ov;
            const rel = (A.vx - B.vx) * nx + (A.vz - B.vz) * nz;
            if (rel > 0) { const imp = rel * .96; A.vx -= imp * nx; A.vz -= imp * nz; B.vx += imp * nx; B.vz += imp * nz; }
          }
        }
      }
      for (let i = 1; i < NB; i++) { const B = balls[i]; if (!B.on) continue; for (const [px, pz] of POCK) if ((B.x - px) ** 2 + (B.z - pz) ** 2 < .16) { B.on = 0; } }
    }
  };
  const drawBalls = () => {
    for (let i = 0; i < NB; i++) {
      const B = balls[i];
      if (!B.on) { dummy.scale.setScalar(0.0001); } else dummy.scale.setScalar(1);
      dummy.position.set(B.x, FELT_Y, B.z); dummy.rotation.set(B.rot, i, 0); dummy.updateMatrix(); ballIM.setMatrixAt(i, dummy.matrix);
    }
    ballIM.instanceMatrix.needsUpdate = true;
  };
  drawBalls();
  // the shooter's cue
  const cue = new THREE.Mesh(new THREE.CylinderGeometry(.04, .085, 5.6, 8), cueMat); cue.castShadow = true; group.add(cue);
  const cueTilt = .16;
  const placeCue = (gap) => {
    const tipZ = balls[0].z + BALLR + gap, tipY = FELT_Y + .05, dirY = Math.sin(cueTilt), dirZ = Math.cos(cueTilt);
    cue.position.set(balls[0].x, tipY + dirY * 2.8, tipZ + dirZ * 2.8); cue.rotation.set(-Math.PI / 2 + cueTilt, 0, 0);
  };
  placeCue(.4);

  /* ================================================================ food stalls */
  const STALLS = [
    { x: -23, c: C.red, name: 'Ramen', food: 'bowl' },
    { x: -18, c: C.blue, name: 'Tacos', food: 'taco' },
    { x: -13, c: '#E0A800', name: 'Dim Sum', food: 'steamer' },
    { x: -8, c: C.magenta, name: 'Gelato', food: 'cone' },
  ];
  const STEAM_SRC = [];
  for (const S of STALLS) {
    const x0 = S.x;
    L.wall(x0, 0, 4, 4, 'x', 4, [S.c, C.white, S.c, C.white]);
    L.fill(x0, 0, 6, 4, 3, 1, S.c); L.plate(x0, 3, 6, 4, 1, C.white);
    for (const dx of [0, 3]) L.round(x0 + dx, 4, 6, C.white, { h: 8, studs: false });
    L.plates(x0, 12, 4, 4, 3, S.c);
    for (let i = 0; i < 4; i++) L.slope(x0 + i, 9, 7, 1, 's', i % 2 ? C.white : S.c);
    L.brick(x0, 13, 5, 4, 1, C.white, { h: 4, studs: false });
    L.print(x0 + .1, 13.2, 6, 3.8, 1.25, (g, W, H) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = S.c; g.fillRect(W * .04, H * .1, W * .92, H * .8);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, S.name, W / 2, H * .54, W * .82, H * .56, 800);
    }, { face: 's', px: 72 });
    if (hi) { L.plate(x0, 7, 5, 4, 1, C.white, { studs: true }); for (let i = 0; i < 4; i++) L.round(x0 + i, 8, 5, pick([C.red, C.yellow, C.lime, C.orange, C.tClear]), { h: 2, mat: i === 3 ? 'trans' : 'plastic' }); }
    // food on the counter
    if (S.food === 'bowl') { L.round(x0 + .5, 4, 6, C.silver, { h: 3, mat: 'metal' }); L.round(x0 + 2, 4, 6, C.white, { h: 1 }); L.round(x0 + 3, 4, 6, C.red, { h: 1 }); STEAM_SRC.push([x0 + 1, 7 * PH, 6.5]); }
    if (S.food === 'taco') { for (let i = 1; i < 4; i++) { L.slope(x0 + i, 4, 6, 1, 's', C.yellow); } L.round(x0, 4, 6, C.silver, { h: 2, mat: 'metal' }); STEAM_SRC.push([x0 + .5, 6 * PH, 6.5]); }
    if (S.food === 'steamer') { for (let i = 0; i < 2; i++) { L.round(x0 + i * 2, 4, 6, C.tan, { d: 1, h: 2 }); L.round(x0 + i * 2, 6, 6, C.darkTan, { d: 1, h: 2 }); STEAM_SRC.push([x0 + i * 2 + .5, 8 * PH, 6.5]); } L.round(x0 + 3, 4, 6, C.white, { h: 1 }); }
    if (S.food === 'cone') { for (let i = 0; i < 4; i++) { L.cone(x0 + i, 4, 6, C.tan, { h: 2 }); L.round(x0 + i, 6, 6, [C.pink, C.lime, C.white, '#7A3B1E'][i], { h: 1, studs: false }); } STEAM_SRC.push([x0 + 1.5, 6 * PH, 6.5]); }
  }
  // café tables with umbrellas
  const TABLES = low ? [[-17, 11]] : [[-20, 11], [-14, 10], [-8, 11.5], [-1, 9]];
  const UMB = [C.red, TEAL, C.yellow, CORAL];
  TABLES.forEach(([x, z], i) => {
    L.round(x, 0, z, C.white, { h: 3, studs: false });
    L.round(x - .5, 3, z - .5, C.white, { d: 2, h: 1 });
    L.round(x + .3, 4, z + .1, pick([C.red, C.orange, C.lime]), { h: 1, studs: false });
    L.round(x, 4, z, C.white, { h: 7, studs: false });
    L.cone(x - 1.5, 11, z - 1.5, UMB[i % 4], { d: 4, h: 2 });
    L.round(x, 13, z, C.white, { h: 1 });
    if (hi) for (const dx of [-2, 2]) L.round(x + dx, 0, z, C.reddishBrown, { h: 3 });
  });

  /* ================================================================ entrance arch, lawns, trees, flowers, lamps */
  for (const ax of [1, 9]) { for (let y = 0; y < 15; y += 3) L.brick(ax, y, 19, 2, 2, (y / 3) % 2 ? C.white : TEAL, { h: 3 }); L.round(ax, 15, 19, C.gold, { d: 2, h: 1 }); }
  L.brick(1, 16, 19, 10, 2, TEAL, { h: 5, studs: false }); L.tiles(1, 21, 19, 10, 2, C.white);
  L.print(1.4, 16.25, 21, 9.2, 1.6, (g, W, H) => {
    g.fillStyle = TEAL; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, 'Still Curious Park', W / 2, H * .5, W * .9, H * .55, 800);
  }, { face: 's', px: 72 });
  if (hi) for (const [x, c] of [[2, C.yellow], [5, C.red], [8, C.yellow]]) L.round(x, 22, 19.5, c, { h: 2 });
  const TREES = [[-1, -22, 'round', 1.1], [21.5, -21.5, 'round', 1], [12, -22, 'pine', 1], [-22, 21, 'round', 1.1], [21, 21, 'round', 1.15], [-11, 21, 'round', .9], [15, 16, 'round', 1],
    [-22.5, -2, 'bush', 1], [11, 2, 'bush', 1], [-3, 19, 'bush', 1], [13, 21, 'bush', 1]];
  for (const [x, z, k, s] of (low ? TREES.slice(0, 6) : TREES)) T3(x, z, k, s);
  // flower beds along the path and the arch
  if (hi) {
    const FLC = [C.red, C.yellow, C.pink, C.white, C.magenta, C.orange];
    for (let z = 1; z < 18; z++) for (const x of [3, 8]) { if (R() < .75) L.round(x, 0, z, pick(FLC), { h: 1, studs: false }); else L.plate(x, 0, z, 1, 1, C.green); }
    for (let i = 0; i < 26; i++) { const x = 10 + Math.floor(R() * 13), z = 3 + Math.floor(R() * 14); if (x > 13 && z < 1) continue; L.plate(x, 0, z, 1, 1, C.green); L.round(x, 1, z, pick(FLC), { h: 1, studs: false }); }
    // benches facing the path
    for (const z of [3, 12]) { L.brick(9, 0, z, 1, 2, C.darkGray, { h: 2, studs: false }); L.tiles(9, 2, z - .5 + .5, 2, 2, C.reddishBrown); L.brick(10, 3, z, 1, 2, C.reddishBrown, { h: 4, studs: false }); }
    // picnic blanket with a basket on the east lawn
    L.tiles(14, 0, 5, 4, 3, C.red); L.tiles(15, 1, 6, 2, 1, C.white);
    L.brick(17, 1, 5, 1, 1, C.nougat, { h: 2 });
  }
  const LAMPS = low ? [[-14, -1], [8, 15]] : [[-14, -1], [12, 0], [3, 15], [8, 10], [-23, -1], [-12, 3]];
  for (const [x, z] of LAMPS) { L.round(x, 0, z, C.black, { h: 12, studs: false }); L.round(x, 12, z, '#FFF2C8', { h: 2, mat: 'glow', studs: false }); L.cone(x, 14, z, C.black, { h: 1 }); }

  /* ================================================================ movable things */
  // rowing boat with a rower
  const boatA = ctx.assembly();
  boatA.brick(-2, 0, -.75, 4, 1.5, C.reddishBrown, { kind: 'plate', h: 1, studs: false });
  boatA.brick(-2.5, 1, -1, 5, .25, C.white, { h: 2, studs: false }); boatA.brick(-2.5, 1, .75, 5, .25, C.white, { h: 2, studs: false });
  boatA.brick(-2.5, 1, -.75, .25, 1.5, C.white, { h: 2, studs: false }); boatA.brick(2.25, 1, -.75, .25, 1.5, C.white, { h: 2, studs: false });
  boatA.brick(-2.5, 3, -1, 5, .25, TEAL, { kind: 'plate', h: 1, studs: false }); boatA.brick(-2.5, 3, .75, 5, .25, TEAL, { kind: 'plate', h: 1, studs: false });
  boatA.brick(-.4, 1, -.75, .8, 1.5, C.nougat, { kind: 'plate', h: 1, studs: false });
  boatA.cone(2.3, 0, -.5, C.white, { h: 2 });
  const boat = boatA.finish(); group.add(boat);
  const oarGeo = new THREE.BoxGeometry(.12, .1, 3.2), oarMat = new THREE.MeshStandardMaterial({ color: '#C79A5B', roughness: .4 });
  const oars = [new THREE.Mesh(oarGeo, oarMat), new THREE.Mesh(oarGeo, oarMat)];
  oars.forEach((o, i) => { const piv = new THREE.Group(); piv.position.set(.1, 3 * PH, i ? .9 : -.9); o.position.z = i ? 1.4 : -1.4; piv.add(o); boat.add(piv); o.castShadow = true; });
  // ducks
  const duck = (body, beak) => {
    const a = ctx.assembly();
    a.brick(-.7, 0, -.45, 1.4, .9, body, { kind: 'plate', h: 2, studs: false });
    a.brick(-.9, 1, -.3, .4, .6, body, { kind: 'plate', h: 1, studs: false });
    a.brick(.25, 2, -.3, .6, .6, body, { kind: 'plate', h: 2, studs: false });
    a.brick(.85, 2.6, -.15, .35, .3, beak, { kind: 'plate', h: .6, studs: false });
    a.brick(.55, 3.1, -.32, .12, .64, C.black, { kind: 'plate', h: .3, studs: false });
    return a.finish();
  };
  const ducks = [duck(C.white, C.orange), duck(C.yellow, C.orange), duck(C.yellow, C.orange)];
  if (low) ducks.splice(2, 1);
  ducks.forEach((d, i) => { if (i) d.scale.setScalar(.7); group.add(d); });
  // paper plane
  const planeGeo = new THREE.BufferGeometry();
  planeGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 1.1, -.75, .05, -.7, 0, 0, -.55,   0, 0, 1.1, 0, 0, -.55, .75, .05, -.7,
    0, 0, 1.1, 0, 0, -.55, 0, -.28, -.6,
  ], 3)); planeGeo.computeVertexNormals();
  const plane = new THREE.Mesh(planeGeo, new THREE.MeshStandardMaterial({ color: '#FBFBF7', roughness: .6, side: THREE.DoubleSide }));
  plane.castShadow = true; plane.scale.setScalar(.8); group.add(plane);

  // music notes (glowing printed notes that float up)
  const noteTex = (() => {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.strokeStyle = '#fff';
    g.save(); g.translate(44, 98); g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, 20, 14, 0, 0, 7); g.fill(); g.restore();
    g.fillRect(58, 22, 9, 76);
    g.beginPath(); g.moveTo(62, 22); g.quadraticCurveTo(104, 34, 96, 74); g.quadraticCurveTo(92, 50, 62, 46); g.closePath(); g.fill();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const NN = hi ? 24 : 12, NCOL = ['#FFD84D', '#FF7FB0', '#6FF2E1', '#FFFFFF', '#B79CFF'];
  const notes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.25, 1.25), new THREE.MeshBasicMaterial({ map: noteTex, transparent: true, depthWrite: false, toneMapped: false, alphaTest: .05, side: THREE.DoubleSide }), NN);
  notes.frustumCulled = false; group.add(notes);
  const NP = [];
  for (let i = 0; i < NN; i++) { notes.setColorAt(i, tmpC.set(NCOL[i % NCOL.length]).multiplyScalar(1.5)); NP.push({ src: i % 3, ph: R(), sp: .5 + R() * .4, sw: R() * 6, dx: (R() - .5) * 1.5 }); }
  const NOTE_SRC = [[SING.x + fx * .4, SY + 4.4, SING.z + fz * .4], [GUIT.x + .4, SY + 3.2, GUIT.z + .6], [6, SY + 3.5, -16]];

  // steam puffs
  const NS = STEAM_SRC.length * (hi ? 5 : 3);
  const steamGeo = new THREE.IcosahedronGeometry(1, 0); steamGeo.scale(1, .42, 1);
  const steam = new THREE.InstancedMesh(steamGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .9, transparent: true, opacity: .8, depthWrite: false }), NS);
  steam.frustumCulled = false; group.add(steam);
  const SP = []; for (let i = 0; i < NS; i++) SP.push({ s: i % STEAM_SRC.length, ph: R(), r: R() * 6 });

  /* ================================================================ figures */
  const F = [];
  const fig = o => { if (!o) return null; o.x += OX; o.z += OZ; const f = crowd.add(o); if (f) F.push(f); return f; };
  const heroF = ctx.hero({ x: SING.x + OX, y: SY, z: SING.z + OZ, ry: SING.ry, pose: 'talk', suit: null, shirt: C.orange, pants: C.darkBlue }); if (heroF) F.push(heroF);
  const guitarist = fig({ x: GUIT.x, y: SY, z: GUIT.z, ry: GUIT.ry, pose: 'type', stand: true, shirt: C.white, pants: C.black, hair: 'long', hairColor: '#582A12' });
  const drummer = fig({ x: 6, y: 7 * PH + .1, z: -17.9, ry: 0, pose: 'type', shirt: C.red, pants: C.darkGray, hair: 'cap', hatColor: C.black });
  const shooter = fig({ x: 19, y: PH, z: -2.6, ry: Math.PI, pose: 'point', shirt: C.azure, pants: C.darkBlue, hair: 'short' });
  const partner = fig({ x: 22.6, y: PH, z: -8.3, ry: -Math.PI / 2, pose: 'idle', shirt: C.yellow, pants: C.black, hair: 'bun' });
  const rower = fig({ x: 0, y: 0, z: 0, ry: 0, pose: 'type', shirt: C.coral, pants: C.darkBlue, hair: 'cap', hatColor: C.white });
  if (rower) { rower.parent = boat; rower.x = -.6; rower.y = 1 * PH + .1; rower.z = 0; rower.ry = -Math.PI / 2; }
  const vendors = STALLS.map((S, i) => (low && i % 2) ? null : fig({ x: S.x + 2, y: 0, z: 5.2, ry: 0, pose: i % 2 ? 'talk' : 'carry', shirt: C.white, pants: C.darkGray, hair: 'cap', hatColor: C.white }));
  const diners = low ? [] : [
    fig({ x: -22, y: 3 * PH + .1, z: 11.5, ry: Math.PI / 2, pose: 'type', shirt: C.green, hair: 'long' }),
    fig({ x: -12, y: 3 * PH + .1, z: 10.5, ry: -Math.PI / 2, pose: 'sit', shirt: C.purple, hair: 'short' }),
    fig({ x: -10, y: 3 * PH + .1, z: 12, ry: Math.PI / 2, pose: 'type', shirt: C.yellow, hair: 'bun' }),
  ];
  const fans = low ? [] : [
    fig({ x: -1.6, y: PH, z: -3.4, ry: Math.PI - .5, pose: 'clap', shirt: C.blue, hair: 'short' }),
    fig({ x: 9.4, y: PH, z: -2.2, ry: Math.PI + .2, pose: 'cheer', shirt: C.magenta, hair: 'long' }),
    fig({ x: 11.6, y: PH, z: -3.2, ry: Math.PI + .3, pose: 'clap', shirt: C.lime, pants: C.darkBlue, hair: 'bun' }),
  ];
  const kids = [
    fig({ x: -12, y: 0, z: 18, pose: 'run', s: .72, shirt: C.yellow, pants: C.blue, hair: 'short' }),
    fig({ x: -12, y: 0, z: 18, pose: 'run', s: .72, shirt: C.red, pants: C.darkBlue, hair: 'bun' }),
    low ? null : fig({ x: 16, y: 0, z: 12, pose: 'run', s: .72, shirt: C.lime, pants: C.darkGray, hair: 'cap', hatColor: C.blue }),
  ];
  const strollers = [
    fig({ x: -18, y: PH, z: -2.5, pose: 'walk', shirt: C.teal, pants: C.darkTan, hair: 'long' }),
    low ? null : fig({ x: 0, y: PH, z: -1.5, pose: 'walk', shirt: C.orange, pants: C.darkBlue, hair: 'short' }),
  ];

  /* ================================================================ beats */
  const beats = [
    { cam: { pos: [OX + 13, 24, OZ + 45], look: [OX + 1, 3, OZ - 6], fov: 36, aperture: .0008 },
      title: { kicker: 'Off the clock', big: 'Still curious.', small: 'Music, pool, new food, new places' }, mood: 'golden', hold: 8 },
    { cam: { pos: [OX - 5, 8.2, OZ + 9], look: [OX + 7.5, 4.4, OZ - 10.5], fov: 34, aperture: .0014 },
      title: { big: 'Off duty.', small: 'A song, a game of pool, a cuisine I haven’t tried' }, mood: 'dusk', hold: 8 },
  ];

  /* ================================================================ update */
  let mode = 0, lastMode = -1, broke = false, breakAt = 0, cycle = 0, lastS = 0;
  const KID = [[-12, 18, 3.6, 0], [-12, 18, 3.6, 1.1], [16, 12, 3, 2]];
  function update(dt, t, s) {
    if (!s.here) return;
    if (s.beat >= 0) mode = s.beat;
    const S = s.beat >= 0 ? s.since : t; lastS = S;
    const T = Math.floor(t * 12) / 12;
    if (mode !== lastMode) { lastMode = mode; rack(); broke = false; breakAt = mode === 1 ? 1.6 : 2.5; cycle = 0; }

    /* --- band --- */
    if (heroF) { heroF.pose = Math.floor(T * .5) % 4 === 3 ? 'wave' : 'talk'; }
    if (guitarist) guitarist.ry = GUIT.ry + Math.sin(T * 2) * .05;
    for (let i = 0; i < NN; i++) {
      const P = NP[i], src = NOTE_SRC[P.src], life = 3.2, a = ((t * P.sp) / life * 3 + P.ph) % 1;
      const k = a * life, sc = a < .12 ? a / .12 : a > .8 ? (1 - a) / .2 : 1;
      dummy.position.set(src[0] + P.dx * a * 2 + Math.sin(k * 2.2 + P.sw) * .5, src[1] + k * 1.7, src[2] + Math.cos(k * 1.6 + P.sw) * .3);
      dummy.quaternion.copy(ctx.camera.quaternion);
      const parentRy = 0; dummy.rotateZ(Math.sin(k * 3 + P.sw) * .3 + parentRy);
      dummy.scale.setScalar(Math.max(.001, sc) * (mode === 1 ? 1 : .85)); dummy.updateMatrix(); notes.setMatrixAt(i, dummy.matrix);
    }
    notes.instanceMatrix.needsUpdate = true;
    const tw = Math.floor(t * 3);
    for (let i = 0; i < NSL; i++) { slIM.setColorAt(i, tmpC.set(SLC[(i + tw) % 4]).multiplyScalar((i + tw) % 3 ? 1.9 : .9)); }
    slIM.instanceColor.needsUpdate = true;
    fans.forEach((f, i) => { if (f) f.pose = (Math.floor(T * .7) + i) % 3 ? 'clap' : 'cheer'; });

    /* --- pool: line up, stroke, break, roll; re-rack every cycle --- */
    const PER = 8;
    const local = S - breakAt - cycle * PER;
    if (local > PER - 1.2) { cycle++; rack(); broke = false; }
    const lc = S - breakAt - cycle * PER;
    if (lc < 0) {   // aiming: small back-and-forth strokes
      placeCue(.35 + (Math.sin(lc * 5) * .5 + .5) * .5);
    } else {
      if (!broke) { broke = true; balls[0].vx = (R() - .5) * .25; balls[0].vz = -17; sfx && mode === 1 && sfx.play('snap'); }
      placeCue(Math.min(.9, .05 + lc * 2));
      simulate(Math.min(dt, 1 / 30));
    }
    drawBalls();
    if (shooter) shooter.pose = lc < .6 ? 'point' : 'idle';
    if (partner) partner.pose = lc > .4 && lc < 3 ? 'clap' : 'idle';

    /* --- lake: boat and ducks --- */
    {
      const a = t * .16, cx = -14, cz = -14.5, rx = 6, rz = 4.2;
      boat.position.set(cx + Math.cos(a) * rx, 2 * PH + Math.sin(t * 2) * .03, cz + Math.sin(a) * rz);
      const tx = -Math.sin(a) * rx, tz = Math.cos(a) * rz; boat.rotation.y = Math.atan2(tx, tz) - Math.PI / 2;
      boat.rotation.z = Math.sin(t * 1.7) * .02;
      const row = Math.sin(T * 3.2);
      oars[0].parent.rotation.set(0, row * .5, -.25); oars[1].parent.rotation.set(0, -row * .5, .25);
      ducks.forEach((d, i) => {
        const b2 = -t * .22 - i * .28, dx = -13 + Math.cos(b2) * 4.5, dz = -12 + Math.sin(b2) * 2.8;
        d.position.set(dx, 2 * PH + Math.abs(Math.sin(t * 2 + i)) * .04, dz);
        d.rotation.y = Math.atan2(Math.sin(b2) * 4.5, -Math.cos(b2) * 2.8) - Math.PI / 2;
      });
    }

    /* --- steam --- */
    for (let i = 0; i < NS; i++) {
      const P = SP[i], src = STEAM_SRC[P.s], a = (t * .45 + P.ph) % 1;
      dummy.position.set(src[0] + Math.sin(a * 5 + P.r) * .35, src[1] + a * 3.2, src[2] + Math.cos(a * 4 + P.r) * .2);
      dummy.rotation.set(0, P.r + a * 2, 0); dummy.scale.setScalar(.15 + a * .35 * (1 - a) * 3.2 * (a < .85 ? 1 : (1 - a) / .15)); dummy.updateMatrix(); steam.setMatrixAt(i, dummy.matrix);
    }
    steam.instanceMatrix.needsUpdate = true;

    /* --- people --- */
    kids.forEach((f, i) => {
      if (!f) return; const [cx, cz, r, ph] = KID[i]; const a = T * 1.2 + ph;
      f.x = OX + cx + Math.cos(a) * r; f.z = OZ + cz + Math.sin(a) * r * .7; f.ry = Math.atan2(-Math.sin(a) * r, Math.cos(a) * r * .7);
    });
    strollers.forEach((f, i) => {
      if (!f) return; const Lh = 30, u = (T * 1.4 + i * 17) % (2 * Lh), fw = u < Lh, p = fw ? u : 2 * Lh - u;
      f.x = OX - 21 + p; f.z = OZ + (i ? -1.6 : -2.6); f.ry = fw ? Math.PI / 2 : -Math.PI / 2;
    });
    vendors.forEach((f, i) => { if (f) f.ry = Math.sin(T * .6 + i * 2) * .4; });

    /* --- paper plane --- */
    if (mode === 1) {
      const u = ((S - 1.5) % 7 + 7) % 7 / 4.2;
      if (u <= 1) {
        const x = -14 + u * 30, y = 9.4 - u * 2.6 + Math.sin(u * 6) * .35, z = 1 + u * 8;
        plane.position.set(x, y, z); plane.rotation.set(.08 - Math.cos(u * 6) * .12, Math.atan2(30, 8), Math.sin(u * 5) * .35);
        plane.visible = true;
      } else plane.visible = false;
    } else {
      plane.visible = true;
      const a = t * .28, x = Math.cos(a) * 16, z = 2 + Math.sin(a) * 12;
      plane.position.set(x, 13 + Math.sin(t * .9) * 1.5, z); plane.rotation.set(Math.sin(t * .9) * .15, Math.atan2(-Math.sin(a) * 16, Math.cos(a) * 12), -.4);
    }
  }

  // clicking the pool table racks up and breaks again; clicking the bandstand makes the crowd cheer
  const clickables = [{ object: ballIM, onClick() { cycle = 0; breakAt = lastS + .5; rack(); broke = false; } }];

  update(0, 0, { here: true, beat: 0, since: 3 });
  lastMode = -1;
  const pieces = b.stats().pieces - p0;
  console.log('[curious] pieces', pieces, 'figures', F.length);
  window.__curiousStats = { pieces, figures: F.length };
  return { group, beats, update, clickables };
}
