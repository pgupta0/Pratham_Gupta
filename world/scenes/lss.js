/* lss.js: Six Sigma Green Belt (certified 2026). A bright brick workshop with a sawtooth roof, open at the
   front like a film set. Raw clay bricks leave a press, snake along a conveyor and pass five stations,
   D·M·A·I·C, then a QC gate that sorts them: red (defect) down a chute into the reject bin, green on to the
   shipping crate. Out front: a forklift yard and a low certificate wall with a green belt hung over it.
   Beat 1  before: most bricks come out red, the reject bin overflows, the stack light flashes red,
           a QC worker scratches his head.
   Beat 2  DMAIC: the camera dollies along the line; each station lights in turn (the scanner measures,
           the Pareto chart draws itself, a worker swaps the worn die, the control chart settles);
           bricks now come out green, the bin stops filling, the stack light turns green.
   Beat 3  the certificate wall: three framed certificates, the green belt banner, Pratham beside them,
           the line still humming behind.
   Coordinates: world studs, plot centre (62, 62), x 38..86, z 38..86. y in plates for bricks. */

const GREEN = '#2FA84F', GREEN_D = '#1F7A3A';
const STN = [
  { L: 'D', word: 'DEFINE', col: '#1E6FD9', x: 48 },
  { L: 'M', word: 'MEASURE', col: '#F07D12', x: 54 },
  { L: 'A', word: 'ANALYSE', col: '#9B3FCF', x: 60 },
  { L: 'I', word: 'IMPROVE', col: '#E8B10C', x: 66 },
  { L: 'C', word: 'CONTROL', col: '#2FA84F', x: 72 },
];
// conveyor centre line (belt 2 wide): press -> east -> south -> west -> south -> the main run east
const PATH = [[44, 47], [76, 47], [76, 55], [44, 55], [44, 63], [82, 63]];
const GATE_X = 78.5;                 // QC gate: rejects leave the belt here
const T_ST = [0.6, 2.3, 4.0, 5.7, 7.4], T_GATE = 9.0, T_FIX = 6.6;   // beat 2 timeline (s)

const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const sm = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

export async function build(ctx) {
  const { THREE, b, C, PH, tree, crowd, quality, rng, sfx } = ctx;
  const low = quality === 'low', hi = !low;
  const group = new THREE.Group();
  const p0 = b.stats().pieces;
  const R = rng, pick = a => a[Math.floor(R() * a.length)];
  const FONT = 'Inter, Arial, sans-serif';

  /* ---------------------------------------------------------------- helpers */
  const sign = (x, y, z, w, h, text, o = {}) => b.print(x, y, z, w, h, (g, W, H) => {
    g.fillStyle = o.bg || GREEN; g.fillRect(0, 0, W, H);
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = H * .07; g.strokeRect(H * .06, H * .06, W - H * .12, H - H * .12); }
    g.fillStyle = o.fg || '#fff'; g.font = `${o.weight || 800} ${H * (o.size || .6)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, W / 2, H * .54);
  }, { face: o.face || 's', glow: o.glow, px: o.px });
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const glowMat = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  const tc = new THREE.Color();

  /* ---------------------------------------------------------------- ground */
  // workshop floor: pale grey with yellow walk lanes
  b.tiles(40, 0, 43, 45, 27, '#C9CED1');
  for (let x = 40; x < 85; x += 2) { b.tile(x, 1, 67, 2, 1, x % 4 ? C.yellow : C.black); }
  // forecourt: dark asphalt, a lighter pedestrian strip, parking lines
  b.tiles(38, 0, 70, 48, 14, C.darkGray);
  b.tiles(38, 0, 42, 1, 28, C.darkGray); b.tiles(85, 0, 42, 1, 28, C.darkGray); b.tiles(38, 0, 38, 48, 4, C.darkGray);
  for (let x = 40; x < 60; x += 4) b.tile(x, 1, 82, 1, 2, C.white);
  for (let x = 62; x < 84; x += 2) b.tile(x, 1, 81, 2, 1, (x / 2) % 2 ? C.tan : C.lightGray);
  // garden strip along the south edge
  b.plates(38, 0, 84, 48, 2, C.green);
  if (hi) {
    for (let x = 38.6; x < 86; x += 1.9) b.leaf(x, 1.5, 84.8 + R() * .5, .85 + R() * .35, pick([C.green, C.darkGreen, C.brightGreen]));
    for (let i = 0; i < 30; i++) b.round(38 + Math.floor(R() * 48), 1, 84 + Math.floor(R() * 2), pick([C.yellow, C.white, C.coral, C.orange, C.lavender]), { h: 1 });
    tree(b, 39.5, 85, 1, 'round', .9, R); tree(b, 84.5, 85, 1, 'round', .9, R); tree(b, 61, 85, 1, 'bush', 1, R);
  }

  /* ---------------------------------------------------------------- the building */
  const WALL = [GREEN_D, C.white, C.white, C.white, C.white, C.white, C.white, GREEN, C.white];
  b.wall(39, 0, 42, 47, 'x', 9, WALL);                                                       // back wall
  const winH = [{ at: 3, len: 6, from: 3, to: 7 }, { at: 15, len: 6, from: 3, to: 7 }];
  b.wall(39, 0, 43, 27, 'z', 9, WALL, { holes: winH });                                      // west wall
  b.wall(85, 0, 43, 27, 'z', 9, WALL, { holes: winH });                                      // east wall
  for (const h of winH) for (let r = 3; r < 7; r++) for (const x of [39, 85]) b.brick(x, r * 3, 43 + h.at, 1, h.len, C.tLightBlue, { mat: 'trans', studs: false });
  // front corner piers (round, banded) and the front header beam with the name board
  for (const x of [38, 85]) for (let j = 0; j < 27; j += 3) b.brick(x, j, 69, 1, 1, j % 6 ? C.white : GREEN_D, { studs: false });
  b.wall(39, 24, 69, 46, 'x', 1, GREEN);
  b.plates(38, 27, 68, 48, 2, C.white);
  const board = (g, W, H) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.fillStyle = GREEN; g.fillRect(0, H * .86, W, H * .14);
    g.fillStyle = GREEN_D; g.font = `900 ${H * .56}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('SIX SIGMA WORKSHOP', W / 2, H * .46);
  };
  b.fill(48, 28, 68, 30, 6, 1, C.white); b.print(48, 28, 69, 30, 2.4, board, { face: 's', px: 48 });
  // sawtooth roof over the back half: slopes rising south, glazed faces catching the sun
  for (let k = 0; k < 5; k++) {
    const z0 = 42 + k * 3;
    for (let x = 39; x < 86; x += 4) { const l = Math.min(4, 86 - x); b.slope(x, 27, z0, l, 'n', k % 2 ? C.lightGray : '#D9DDE0'); b.brick(x, 27, z0 + 2, l, 1, C.tLightBlue, { mat: 'trans', studs: false }); }
    b.plates(39, 30, z0 + 2, 47, 1, GREEN_D);
  }
  // open trusses over the front half
  for (const z of [60, 64]) { b.brick(39, 25, z, 47, 1, C.yellow, { h: 2, studs: false }); }
  for (let x = 43; x < 85; x += 6) b.brick(x, 25, 57, 1, 12, C.yellow, { h: 2, studs: false });
  if (hi) {
    // overhead crane: beam across the hall, trolley and hook over station I
    b.brick(39, 23, 66, 47, 1, C.orange, { h: 2, studs: false });
    b.brick(55.5, 21, 65.5, 3, 2, C.darkGray, { h: 2, studs: false });
    for (let y = 13; y < 21; y += 1) b.round(56.5, y, 66, C.silver, { h: 1, mat: 'metal', studs: false });
    b.cone(56.5, 12, 66, C.yellow, { h: 1 });
    // hanging lamps under the sawtooth
    for (const x of [46, 56, 66, 76]) for (const z of [47, 53]) { b.round(x, 24, z, C.darkGray, { h: 3, studs: false }); b.cone(x - .5, 22, z - .5, C.darkGray, { d: 2, h: 2 }); b.round(x, 21.6, z, '#FFF3C4', { h: 1, mat: 'glow', studs: false }); }
  }

  /* ---------------------------------------------------------------- the conveyor */
  const SEG = []; let L = 0;
  for (let i = 0; i < PATH.length - 1; i++) {
    const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1];
    const dx = Math.sign(bx - ax), dz = Math.sign(bz - az), len = Math.abs(bx - ax) + Math.abs(bz - az);
    SEG.push({ ax, az, dx, dz, len, s0: L }); L += len;
  }
  const L_TOT = L + 4.5;
  const beltGeo = [];
  SEG.forEach((s, i) => {
    const last = i === SEG.length - 1, first = i === 0;
    const ex = s.ax + s.dx * s.len, ez = s.az + s.dz * s.len;
    // belt cells (along-axis range) - each segment owns its end corner; the first owns its start too
    let a0 = Math.min(s.dx ? s.ax : s.az, s.dx ? ex : ez) - 1, a1 = Math.max(s.dx ? s.ax : s.az, s.dx ? ex : ez) + 1;
    const pos = (s.dx || s.dz) > 0;
    if (!first) { if (pos) a0 += 2; else a1 -= 2; }
    const c = s.dx ? s.az : s.ax;
    // bed (4 wide incl. rails) and legs
    if (s.dx) b.tiles(a0, 7, c - 2, a1 - a0, 4, C.darkGray); else b.tiles(c - 2, 7, a0, 4, a1 - a0, C.darkGray);
    for (let a = a0; a < a1; a += 4) for (const o of [-2, 1]) { if (s.dx) b.round(a, 1, c + o, C.silver, { h: 6, mat: 'metal', studs: false }); else b.round(c + o, 1, a, C.silver, { h: 6, mat: 'metal', studs: false }); }
    // yellow side rails, open at the corners (and at the reject diverter)
    let r0 = a0, r1 = a1; if (!first) { if (pos) r0 += 2; else r1 -= 2; } if (!last) { if (pos) r1 -= 2; else r0 += 2; }
    for (const o of [-2, 1]) for (let a = r0; a < r1; a++) {
      if (last && o === 1 && a >= 78 && a < 80) continue;
      if (s.dx) b.tile(a, 8, c + o, 1, 1, (a % 4 < 2) ? C.yellow : '#E9BC1E'); else b.tile(c + o, 8, a, 1, 1, (a % 4 < 2) ? C.yellow : '#E9BC1E');
    }
    if (last) for (const o of [-2, -1, 0, 1]) b.tile(a1, 8, c + o, 1, 1, C.yellow), b.tile(a1, 7, c + o, 1, 1, C.darkGray);
    // the moving belt surface: u runs with the travel direction
    const y = 8 * PH + .006, dir = new THREE.Vector3(s.dx, 0, s.dz), perp = new THREE.Vector3(-s.dz, 0, s.dx);
    const start = pos ? a0 : a1, end = pos ? a1 : a0;
    const P = (a, side) => { const v = s.dx ? new THREE.Vector3(a, y, c) : new THREE.Vector3(c, y, a); return v.addScaledVector(perp, side); };
    const q = [P(start, -1), P(start, 1), P(end, -1), P(end, 1)], uv = [0, 0, 0, 1, Math.abs(end - start), 0, Math.abs(end - start), 1];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap(v => [v.x, v.y, v.z]), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    // winding: make the quad face up
    const n = new THREE.Vector3().crossVectors(q[1].clone().sub(q[0]), q[2].clone().sub(q[0]));
    g.setIndex(n.y > 0 ? [0, 1, 2, 2, 1, 3] : [0, 2, 1, 1, 2, 3]);
    beltGeo.push(g.toNonIndexed());
    void dir;
  });
  const beltCv = document.createElement('canvas'); beltCv.width = 64; beltCv.height = 32;
  { const g = beltCv.getContext('2d'); g.fillStyle = '#26292c'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#3d4247'; g.fillRect(0, 0, 14, 32); g.fillStyle = '#1b1d20'; g.fillRect(14, 0, 3, 32); g.fillStyle = '#30343a'; g.fillRect(0, 0, 64, 3); g.fillRect(0, 29, 64, 3); }
  const beltTex = new THREE.CanvasTexture(beltCv); beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping; beltTex.colorSpace = THREE.SRGBColorSpace; beltTex.anisotropy = 8;
  const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
  const beltMesh = new THREE.Mesh(mergeGeometries(beltGeo), new THREE.MeshStandardMaterial({ map: beltTex, roughness: .75, metalness: 0 }));
  beltMesh.receiveShadow = true; group.add(beltMesh);

  // the brick press at the start of the line (orange, hopper on top)
  b.fill(39, 1, 44, 5, 15, 6, C.orange);
  b.brick(39, 16, 44, 5, 6, C.darkGray, { h: 1 });
  for (const [x, z] of [[40, 45], [42, 45], [40, 47], [42, 47]]) b.brick(x, 17, z, 2, 2, C.tan, { h: 2 });
  b.slope(39, 17, 44, 5, 'n', C.orange); b.slope(39, 17, 48, 5, 's', C.orange);
  sign(39.3, 9, 50, 4.4, 1.1, 'PRESS', { bg: C.darkGray, fg: C.orange, size: .62 });
  b.print(44.01, 4, 45.6, 2.8, 1.6, (g, W, H) => { g.fillStyle = '#111'; g.fillRect(0, 0, W, H); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#F2CD37' : '#111'; g.beginPath(); g.moveTo(i * W / 6, 0); g.lineTo(i * W / 6 + W / 12, 0); g.lineTo(i * W / 6 - W / 12, H); g.lineTo(i * W / 6 - W / 6, H); g.fill(); } g.fillStyle = '#2a2a2a'; g.fillRect(W * .12, H * .22, W * .76, H * .56); }, { face: 'e' });

  /* ---------------------------------------------------------------- the five stations + QC gate */
  const signs = [], lamps = [], screens = [];
  const drawLetter = (st) => (g, W, H) => {
    g.fillStyle = '#F4F6F7'; g.fillRect(0, 0, W, H);
    g.fillStyle = st.col; rr(g, W * .04, H * .06, W * .92, H * .88, H * .12); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = H * .035; rr(g, W * .09, H * .13, W * .82, H * .74, H * .08); g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${H * .62}px ${FONT}`; g.fillText(st.L, W / 2, H * .45);
    g.font = `800 ${H * .13}px ${FONT}`; g.fillText(st.word, W / 2, H * .79);
  };
  const scr = { lit: [0, 0, 0, 0, 0], prog: [0, 0, 0, 0, 0], good: 0 };
  const PARETO = [['die', .52], ['heat', .2], ['feed', .14], ['clay', .09], ['other', .05]];
  const drawScreen = (i) => (g, W, H) => {
    const on = scr.lit[i], p = scr.prog[i], st = STN[i];
    g.fillStyle = '#0C1A24'; g.fillRect(0, 0, W, H);
    g.fillStyle = on ? st.col : '#2A3A46'; g.fillRect(0, 0, W, H * .2);
    g.fillStyle = '#fff'; g.font = `800 ${H * .13}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(st.word, W * .05, H * .1);
    const x0 = W * .08, y0 = H * .88, w = W * .84, h = H * .58;
    g.strokeStyle = '#3B5566'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0 - h); g.lineTo(x0, y0); g.lineTo(x0 + w, y0); g.stroke();
    if (i === 0) {          // define: problem -> goal
      g.font = `700 ${H * .12}px ${FONT}`; g.fillStyle = '#FF6A5A'; g.fillText('PROBLEM: red bricks', W * .07, H * .4);
      g.fillStyle = on ? '#8EE35A' : '#6F8796'; g.fillText('GOAL: all green', W * .07, H * .62);
      g.fillStyle = '#9FB7C4'; g.fillText('SCOPE: line 1', W * .07, H * .82);
    } else if (i === 1) {   // measure: histogram (wide spread -> tight)
      const n = 11; for (let k = 0; k < n; k++) {
        const d = (k - 5) / 5, wide = Math.exp(-d * d * 1.2), tight = Math.exp(-d * d * 9);
        const v = scr.good ? tight : wide, bh = h * .92 * v * (on ? Math.min(1, p * 1.4) : .8);
        g.fillStyle = Math.abs(d) > .55 ? '#FF6A5A' : (on ? '#FFB054' : '#6F8796'); g.fillRect(x0 + w * k / n + 2, y0 - bh, w / n - 4, bh);
      }
      g.strokeStyle = '#fff'; g.setLineDash([6, 5]); for (const d of [-.55, .55]) { const xx = x0 + w * (d * 5 + 5.5) / n; g.beginPath(); g.moveTo(xx, y0 - h); g.lineTo(xx, y0); g.stroke(); } g.setLineDash([]);
    } else if (i === 2) {   // analyse: Pareto draws itself; the worn die is the root cause
      const k = on ? p : 0; let cum = 0; g.beginPath();
      PARETO.forEach(([lab, v], j) => {
        const bw = w / 5, bh = h * v / .55 * clamp01(k * 5 - j);
        g.fillStyle = j === 0 ? '#C77DFF' : '#6C5A86'; g.fillRect(x0 + j * bw + 3, y0 - bh, bw - 6, bh);
        g.fillStyle = '#C9D6DE'; g.font = `700 ${H * .085}px ${FONT}`; g.textAlign = 'center'; g.fillText(lab, x0 + j * bw + bw / 2, y0 + H * .06);
        cum += v; const px = x0 + j * bw + bw / 2, py = y0 - h * cum * clamp01(k * 5 - j);
        j ? g.lineTo(px, py) : g.moveTo(px, py);
      });
      g.strokeStyle = '#FFE066'; g.lineWidth = 3; if (k > .2) g.stroke();
      if (k > .9) { g.fillStyle = '#FFE066'; g.font = `800 ${H * .1}px ${FONT}`; g.textAlign = 'right'; g.fillText('ROOT CAUSE: DIE', W * .95, H * .3); }
    } else if (i === 3) {   // improve: old die -> new die
      g.textAlign = 'center'; g.font = `800 ${H * .15}px ${FONT}`;
      g.fillStyle = scr.good ? '#8EE35A' : '#FF6A5A'; g.fillText(scr.good ? 'NEW DIE  ✓' : 'DIE WORN', W / 2, H * .5);
      g.fillStyle = '#9FB7C4'; g.font = `700 ${H * .1}px ${FONT}`; g.fillText(scr.good ? 'tested on 10 bricks' : 'replace + test small', W / 2, H * .74);
    } else {                // control: mini control chart
      const k = on ? p : 0;
      g.strokeStyle = '#FF6A5A'; g.setLineDash([5, 5]); for (const yy of [.25, .75]) { g.beginPath(); g.moveTo(x0, y0 - h * yy); g.lineTo(x0 + w, y0 - h * yy); g.stroke(); } g.setLineDash([]);
      g.strokeStyle = '#8EE35A'; g.lineWidth = 3; g.beginPath();
      const np = 1 + Math.floor(k * 13);
      for (let j = 0; j < np; j++) { const v = .5 + Math.sin(j * 2.3) * .12 + Math.cos(j * 1.1) * .06, px = x0 + w * j / 13, py = y0 - h * v; j ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.stroke(); g.fillStyle = on && k > .9 ? '#8EE35A' : '#6F8796'; g.font = `800 ${H * .1}px ${FONT}`; g.textAlign = 'right'; g.fillText(on && k > .9 ? 'IN CONTROL ✓' : 'MONITOR', W * .95, H * .1);
    }
    if (!on) { g.fillStyle = 'rgba(8,16,22,.35)'; g.fillRect(0, 0, W, H); }
  };
  const hoodCols = [C.lightGray, '#C3C8CC'];
  STN.forEach((st, i) => {
    const cx = st.x;
    // pillars (two bricks of station colour at the top), hood, top tile in station colour
    for (const px of [cx - 2, cx + 1]) for (const pz of [60, 65]) for (let y = 1; y < 16; y += 3) b.brick(px, y, pz, 1, 1, y >= 13 ? st.col : C.darkGray, { studs: false });
    b.fill(cx - 2, 16, 60, 4, 6, 6, hoodCols[i % 2]);
    b.plates(cx - 2, 22, 60, 4, 6, st.col);
    b.brick(cx - 2, 15, 61, 4, 4, C.darkGray, { h: 1, studs: false });
    const s = b.print(cx - 2, 16, 66, 4, 2.4, drawLetter(st), { face: 's', glow: true, px: 110 });
    s.material.color.setScalar(.72); signs.push(s);
    // beacon on top
    const lm = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .75, 16), glowMat('#333'));
    lm.position.set(cx, 23 * PH + .38, 62.5); group.add(lm); lamps.push(lm);
    // console + screen on the south side (faces the camera)
    b.fill(cx - 1, 1, 66, 2, 3, 1, C.darkGray);
    b.brick(cx - 1.1, 4, 66, 2.2, 1, C.black, { h: 3, studs: false });
    const sc = b.print(cx - 1, 4.15, 67.01, 2, 1.12, drawScreen(i), { face: 's', glow: true, px: 120 });
    screens.push(sc);
    if (hi) { b.brick(cx + 1.2, 1, 66, 1, 1, C.red, { h: 2, studs: false }); b.round(cx + 1.2, 3, 66, C.white, { h: 1 }); }   // e-stop post
  });
  // measure station: laser curtain under the hood
  const laserMat = new THREE.MeshBasicMaterial({ color: '#ff3020', toneMapped: false, transparent: true, opacity: .0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const laser = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 15 * PH - 8 * PH - .1), laserMat);
  laser.rotation.y = Math.PI / 2; laser.position.set(54, (15 + 8) / 2 * PH, 63); group.add(laser);
  const laserLine = new THREE.Mesh(new THREE.BoxGeometry(.08, .04, 2.4), glowMat('#ff3020')); laserLine.position.set(54, 6.0 - .45, 63); group.add(laserLine);
  // improve station: the press die (worn red -> new green), swapped by the operator
  const mkDie = (c, c2) => { const a = ctx.assembly(); a.brick(0, 0, 0, 2, 2, c, { h: 2, studs: false }); a.plate(.5, 2, .5, 1, 1, c2); const g = a.finish(); g.traverse(o => { if (o.isMesh) o.geometry.translate(-1, 0, -1); }); group.add(g); return g; };
  const dieOld = mkDie(C.red, C.darkRed), dieNew = mkDie(GREEN, C.white);
  const DIE_HOME = new THREE.Vector3(66, 5.55, 63);
  dieOld.position.copy(DIE_HOME); dieNew.position.set(66, -5, 63);
  b.brick(65, 13, 62, 2, 2, C.darkGray, { h: 1, studs: false }); b.round(65.5, 12, 62.5, C.silver, { h: 2, mat: 'metal', studs: false });
  // parts rack + scrap tub behind the improve station (north side)
  if (hi) {
    b.fill(63, 1, 57, 2, 6, 1, C.blue); b.plate(63, 7, 57, 2, 1, C.blue);
    b.brick(63, 7, 57, 1, 1, GREEN, { h: 2 }); b.brick(64, 7, 57, 1, 1, GREEN, { h: 2 });
    b.wall(68, 1, 57, 2, 'x', 1, C.darkGray); b.plate(68, 4, 57, 2, 1, C.red);
  }

  // QC gate: yellow/black hood, scanner bar, stack light tower
  for (const px of [76, 80]) for (const pz of [60, 65]) for (let y = 1; y < 16; y += 3) b.brick(px, y, pz, 1, 1, (y / 3) % 2 ? C.black : C.yellow, { studs: false });
  b.fill(76, 16, 60, 5, 6, 6, C.yellow);
  b.print(76, 16, 66, 5, 2.4, (g, W, H) => {
    g.fillStyle = '#F2CD37'; g.fillRect(0, 0, W, H);
    for (let i = -2; i < 14; i++) { g.fillStyle = '#1E2226'; g.beginPath(); g.moveTo(i * W / 10, H); g.lineTo(i * W / 10 + W / 20, H); g.lineTo(i * W / 10 + W / 20 + H * .25, H * .75); g.lineTo(i * W / 10 + H * .25, H * .75); g.fill(); g.beginPath(); g.moveTo(i * W / 10, H * .25); g.lineTo(i * W / 10 + W / 20, H * .25); g.lineTo(i * W / 10 + W / 20 + H * .25, 0); g.lineTo(i * W / 10 + H * .25, 0); g.fill(); }
    g.fillStyle = '#1E2226'; g.font = `900 ${H * .4}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('QC GATE', W / 2, H * .52);
  }, { face: 's', px: 90 });
  const scanMat = glowMat('#333'); const scanBar = new THREE.Mesh(new THREE.BoxGeometry(.25, .12, 3), scanMat); scanBar.position.set(GATE_X, 15 * PH - .08, 63); group.add(scanBar);
  // stack light: dark base, red / amber / green segments
  for (let y = 1; y < 16; y += 3) b.round(82, y, 66, C.darkGray, { h: 3, studs: false });
  const stackM = [glowMat('#300'), glowMat('#320'), glowMat('#030')], stackC = [[2.8, .14, .06], [2.4, 1.3, .05], [.3, 3.4, .7]];
  stackM.forEach((m, k) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .7, 18), m); c.position.set(82.5, 16 * PH + .37 + (2 - k) * .72, 66.5); group.add(c); });
  { const cap = new THREE.Mesh(new THREE.CylinderGeometry(.5, .55, .16, 18), new THREE.MeshStandardMaterial({ color: '#222', roughness: .4 })); cap.position.set(82.5, 16 * PH + .37 + 2.5 * .72 + .1, 66.5); group.add(cap); }
  // reject chute + bin (south of the belt), ship crate (east end)
  const chA = ctx.assembly(); chA.tiles(0, 0, 0, 2, 4, C.red); chA.plate(-.4, 0, 0, .4, 4, C.darkRed, { studs: false }); chA.plate(2, 0, 0, .4, 4, C.darkRed, { studs: false });
  const chute = chA.finish(); chute.position.set(GATE_X - 1, 3.25, 64.15); chute.rotation.x = .42; group.add(chute);
  b.wall(75, 1, 66, 7, 'x', 1, C.red); b.plate(75, 4, 66, 7, 1, C.darkRed);           // low north lip under the chute
  b.wall(75, 1, 69, 7, 'x', 1, C.red); b.plate(75, 4, 69, 7, 1, C.darkRed);
  b.wall(75, 1, 67, 2, 'z', 2, C.red); b.wall(81, 1, 67, 2, 'z', 2, C.red);
  b.print(76.1, 1.2, 70.01, 4.8, .95, (g, W, H) => { g.fillStyle = '#7A0E0F'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = `900 ${H * .62}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('REJECTS', W / 2, H * .55); }, { face: 's', px: 80 });
  const pileA = ctx.assembly();
  for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) {
    const hgt = 3 + Math.round(2.2 * Math.sin((i + .5) / 5 * Math.PI) + R() * 1.5);
    for (let j = 0; j < hgt; j++) pileA.brick(i, j, k, 1, 1, j === hgt - 1 ? pick([C.red, C.red, '#E0301E']) : pick([C.red, C.darkRed]), { h: 1 });
    if (R() < .6) pileA.brick(i, hgt, k, 1, 1, pick([C.red, '#E0301E']), { h: 3 });
  }
  const pile = pileA.finish(); pile.position.set(76, -2, 67); group.add(pile);
  // ship crate (blue) at the end of the line, shrink-wrapped pallets beside
  b.wall(82, 1, 60, 3, 'x', 2, C.blue); b.wall(82, 1, 65, 3, 'x', 2, C.blue); b.wall(82, 1, 61, 4, 'z', 1, C.blue);
  b.brick(82, 4, 61, 1, 4, C.blue, { h: 1 });
  b.plates(83, 1, 61, 2, 4, GREEN);
  sign(82.1, 1.4, 66.01, 2.8, .8, 'SHIP', { bg: C.blue, size: .6 });

  /* ---------------------------------------------------------------- products on the belt (instanced) */
  const prA = ctx.assembly(); prA.brick(0, 0, 0, 2, 1, '#ffffff');
  const prG = prA.finish(), prMeshes = []; prG.traverse(o => { if (o.isMesh) { o.geometry.translate(-1, 0, -.5); prMeshes.push(o); } });
  const NP = low ? 26 : 34, SPC = L_TOT / NP;
  const PR = prMeshes.map(m => { const im = new THREE.InstancedMesh(m.geometry, m.material, NP); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; group.add(im); return im; });
  const RAW = new THREE.Color(C.tan), RED = new THREE.Color('#D21E10'), GRN = new THREE.Color('#3DBE55');
  const pState = new Int8Array(NP), pCycle = new Int32Array(NP).fill(-1);
  for (let i = 0; i < NP; i++) PR.forEach(im => im.setColorAt(i, RAW));
  const dummy = new THREE.Object3D(), out = { x: 0, z: 0, ry: 0 };
  const posAt = (s) => {
    for (let k = SEG.length - 1; k >= 0; k--) { const g = SEG[k]; if (s >= g.s0) { const d = Math.min(s - g.s0, g.len); out.x = g.ax + g.dx * d; out.z = g.az + g.dz * d; out.ry = g.dx ? 0 : Math.PI / 2; return out; } }
    out.x = PATH[0][0]; out.z = PATH[0][1]; out.ry = 0; return out;
  };
  const BELT_Y = 8 * PH + .01, S_GATE = L - (82 - GATE_X);

  /* ---------------------------------------------------------------- big control chart on the back wall */
  const HIST = []; for (let j = 0; j < 14; j++) HIST.push(.5 + (hash(j, 3) - .5) * .9 + (j % 3 === 1 ? .32 : 0));
  const GOODP = []; for (let j = 0; j < 16; j++) GOODP.push(.5 + (hash(j, 9) - .5) * .22);
  const chart = { n: 0, good: 0, blink: 0 };
  const drawChart = (g, W, H) => {
    g.fillStyle = '#0B1822'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#13293A'; g.fillRect(0, 0, W, H * .17);
    g.fillStyle = '#fff'; g.font = `800 ${H * .1}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('LINE 1  ·  DEFECTS PER BATCH  ·  CONTROL CHART', W * .02, H * .085);
    g.textAlign = 'right'; g.fillStyle = chart.good ? '#8EE35A' : '#FF5A4A';
    g.fillText(chart.good ? '● IN CONTROL' : '● OUT OF CONTROL', W * .98, H * .085);
    const x0 = W * .06, x1 = W * .97, yT = H * .24, yB = H * .94, Y = v => yB - (yB - yT) * clamp01(v);
    const UCL = .72, LCL = .28;
    g.lineWidth = 3; g.setLineDash([14, 10]);
    g.strokeStyle = '#FF5A4A'; for (const v of [UCL, LCL]) { g.beginPath(); g.moveTo(x0, Y(v)); g.lineTo(x1, Y(v)); g.stroke(); }
    g.strokeStyle = '#9FB7C4'; g.beginPath(); g.moveTo(x0, Y(.5)); g.lineTo(x1, Y(.5)); g.stroke(); g.setLineDash([]);
    g.font = `700 ${H * .07}px ${FONT}`; g.textAlign = 'right'; g.fillStyle = '#FF8A7A'; g.fillText('UCL', x0 - 8, Y(UCL)); g.fillText('LCL', x0 - 8, Y(LCL)); g.fillStyle = '#9FB7C4'; g.fillText('CL', x0 - 8, Y(.5));
    const step = (x1 - x0) / 30, pts = [];
    HIST.forEach((v, j) => pts.push([x0 + step * (j + .5), v, v > UCL || v < LCL ? 2 : 1]));
    const nG = chart.good ? chart.n : 0;
    if (chart.good) { const fx = x0 + step * 14.5; g.strokeStyle = '#8EE35A'; g.lineWidth = 4; g.beginPath(); g.moveTo(fx, yT); g.lineTo(fx, yB); g.stroke(); g.fillStyle = '#8EE35A'; g.font = `800 ${H * .075}px ${FONT}`; g.textAlign = 'left'; g.fillText('FIX', fx + 8, yT + H * .05); }
    for (let j = 0; j < nG; j++) pts.push([x0 + step * (15.5 + j), GOODP[j], 0]);
    g.lineWidth = 4; g.strokeStyle = '#D7E3EA'; g.beginPath(); pts.forEach(([x, v], j) => j ? g.lineTo(x, Y(v)) : g.moveTo(x, Y(v))); g.stroke();
    pts.forEach(([x, v, k], j) => {
      const last = j === pts.length - 1;
      g.fillStyle = k === 2 ? '#FF4A3A' : k === 0 ? '#7DE04A' : '#E8EEF2';
      g.beginPath(); g.arc(x, Y(v), H * (last && chart.blink ? .045 : .03), 0, 7); g.fill();
    });
  };
  b.brick(46, 11, 43, 26, .4, C.black, { h: 15, studs: false });
  const bigChart = b.print(46.4, 11.4, 43.42, 25.2, 5.5, drawChart, { face: 's', glow: true, px: 52 });
  bigChart.material.color.setScalar(.9);

  /* ---------------------------------------------------------------- interior dressing */
  if (hi) {
    // racking with crates along the east wall (behind the U-turn)
    for (const rz of [43, 50]) {
      for (const ux of [79, 84]) for (let y = 1; y < 22; y += 3) b.brick(ux, y, rz, 1, 2, C.blue, { studs: y === 19 });
      for (const ly of [8, 15, 22]) b.plates(80, ly, rz, 4, 2, C.orange);
      for (const ly of [1, 9, 16]) for (let k = 0; k < 2; k++) b.brick(80 + k * 2, ly, rz, 2, 2, pick([C.tan, GREEN, C.azure, C.yellow]), { h: 4, studs: false });
    }
    // lockers + tool board + fire point on the west wall
    for (let z = 57; z < 66; z += 2) { b.brick(40, 1, z, 1, 2, z % 4 === 1 ? GREEN : C.azure, { h: 12 }); }
    b.print(40.01, 15, 57, 9, 2.4, (g, W, H) => {
      g.fillStyle = '#E8E2D0'; g.fillRect(0, 0, W, H); g.strokeStyle = '#5a4a3a'; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
      g.fillStyle = '#1E6FD9'; g.font = `900 ${H * .2}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('5S · SORT  SET  SHINE  STANDARDISE  SUSTAIN', W * .03, H * .08);
      const tools = ['#C91A09', '#F2CD37', '#0055BF', '#2FA84F', '#FE8A18', '#6C6E68'];
      for (let i = 0; i < 12; i++) { g.strokeStyle = '#999'; g.lineWidth = 3; g.strokeRect(W * (.03 + i * .08), H * .45, W * .06, H * .45); g.fillStyle = tools[i % 6]; g.fillRect(W * (.045 + i * .08), H * (.5 + (i % 3) * .05), W * .03, H * .3); }
    }, { face: 'e', px: 64 });
    b.round(40, 1, 67, C.red, { h: 4, studs: false }); b.cone(40, 5, 67, C.black, { h: 1 });
    // floor marking under the stations and pallets of raw clay by the press
    for (const [x, z] of [[40, 51], [40, 54]]) { b.plates(x, 1, z, 3, 2, C.tan); b.brick(x, 2, z, 2, 2, '#C9A36B', { h: 3 }); b.brick(x + 2, 2, z, 1, 2, '#C9A36B', { h: 3 }); }
    // yellow bollards at the front corners of the line
    for (const x of [42, 84]) b.round(x, 1, 68, C.yellow, { h: 5 });
  }

  /* ---------------------------------------------------------------- forecourt: certificate wall + banner */
  // low display wall (white, green cap) with three framed certificates facing the sun
  b.wall(62, 0, 80, 16, 'x', 4, [C.white, C.white, C.white, GREEN]);
  b.plates(61, 12, 79, 18, 2, GREEN_D);
  b.wall(61, 0, 79, 1, 'z', 4, C.white); b.wall(78, 0, 79, 1, 'z', 4, C.white);
  const CERTS = [
    { title: 'Six Sigma', sub: 'Green Belt', body: 'DMAIC · root-cause analysis', foot: 'Certified · 2026', seal: GREEN, accent: GREEN_D },
    { title: 'Google', sub: 'Advanced Data Analytics', body: 'Professional Certificate', foot: 'Data analytics', seal: '#5B6470', accent: '#2F3640' },
    { title: 'Wharton (UPenn)', sub: 'Marketing', body: 'Business Foundations', foot: 'Marketing', seal: '#7A5C2E', accent: '#3D4450' },
  ];
  const drawCert = (cd) => (g, W, H) => {
    g.fillStyle = '#B98A2E'; g.fillRect(0, 0, W, H);                         // gold frame
    g.fillStyle = '#E9C76A'; g.fillRect(W * .025, H * .03, W * .95, H * .94);
    g.fillStyle = '#FFFDF4'; g.fillRect(W * .055, H * .075, W * .89, H * .85);   // paper
    g.strokeStyle = cd.accent; g.lineWidth = H * .012; g.strokeRect(W * .08, H * .11, W * .84, H * .78);
    g.fillStyle = cd.accent; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${H * .055}px Georgia, serif`; g.fillText('CERTIFICATE', W / 2, H * .19);
    g.font = `800 ${H * .1}px Georgia, serif`; g.fillText(cd.title, W / 2, H * .33);
    g.font = `800 ${H * (cd.sub.length > 14 ? .085 : .11)}px ${FONT}`; g.fillStyle = '#222'; g.fillText(cd.sub, W / 2, H * .47);
    g.font = `600 ${H * .06}px ${FONT}`; g.fillStyle = '#555'; g.fillText(cd.body, W / 2, H * .58);
    g.font = `italic 700 ${H * .085}px Georgia, serif`; g.fillStyle = '#222'; g.fillText('Pratham Gupta', W * .42, H * .74);
    g.strokeStyle = '#888'; g.lineWidth = 2; g.beginPath(); g.moveTo(W * .17, H * .8); g.lineTo(W * .66, H * .8); g.stroke();
    g.font = `600 ${H * .05}px ${FONT}`; g.fillStyle = '#666'; g.fillText(cd.foot, W * .42, H * .85);
    g.fillStyle = cd.seal; g.beginPath(); for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, r = (k % 2 ? .085 : .1) * H; g.lineTo(W * .8 + Math.cos(a) * r, H * .76 + Math.sin(a) * r); } g.fill();
    g.fillStyle = '#E9C76A'; g.beginPath(); g.arc(W * .8, H * .76, H * .055, 0, 7); g.fill();
  };
  CERTS.forEach((cd, i) => {
    const x = 63.3 + i * 4.7;
    b.brick(x - .15, 3, 81, 4.3, .3, '#7A5A1E', { h: 9, studs: false });
    b.print(x, 3.4, 81.31, 4.0, 3.0, drawCert(cd), { face: 's', px: 140 });
    if (hi) { b.round(x + 1.7, 12.5, 80.6, C.darkGray, { h: 1, studs: false }); }
  });
  // poles at the ends and the green belt hung between them like a banner
  for (const x of [61, 78]) { for (let y = 12; y < 27; y += 3) b.round(x, y, 79.5, C.silver, { h: 3, mat: 'metal', studs: false }); b.cone(x, 27, 79.5, GREEN, { h: 2 }); }
  const drawBelt = (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const sag = (u) => H * .14 + Math.sin(u * Math.PI) * H * .2;
    // the belt strip, sagging between the poles
    g.lineCap = 'round';
    g.strokeStyle = '#1C6E33'; g.lineWidth = H * .17; g.beginPath(); for (let k = 0; k <= 40; k++) { const u = k / 40; k ? g.lineTo(W * (.01 + .98 * u), sag(u) + H * .01) : g.moveTo(W * .01, sag(0)); } g.stroke();
    g.strokeStyle = '#33B24F'; g.lineWidth = H * .14; g.beginPath(); for (let k = 0; k <= 40; k++) { const u = k / 40; k ? g.lineTo(W * (.01 + .98 * u), sag(u)) : g.moveTo(W * .01, sag(0)); } g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = H * .008; g.setLineDash([H * .03, H * .025]);
    for (const off of [-.045, .045]) { g.beginPath(); for (let k = 0; k <= 40; k++) { const u = k / 40; k ? g.lineTo(W * (.01 + .98 * u), sag(u) + H * off) : g.moveTo(W * .01, sag(0) + H * off); } g.stroke(); }
    g.setLineDash([]);
    // the knot at the centre and two tails hanging down
    const kx = W * .5, ky = sag(.5);
    const tail = (dir) => { g.fillStyle = '#2A9C46'; g.beginPath(); g.moveTo(kx - W * .012, ky); g.lineTo(kx + W * .012, ky); g.lineTo(kx + dir * W * .05 + W * .02, H * .96); g.lineTo(kx + dir * W * .05 - W * .02, H * .96); g.closePath(); g.fill(); g.fillStyle = '#1C6E33'; g.fillRect(kx + dir * W * .05 - W * .02, H * .9, W * .04, H * .06); };
    tail(-1); tail(1);
    g.fillStyle = '#2FA84F'; rr(g, kx - W * .04, ky - H * .11, W * .08, H * .22, H * .05); g.fill();
    g.strokeStyle = '#1C6E33'; g.lineWidth = H * .015; rr(g, kx - W * .04, ky - H * .11, W * .08, H * .22, H * .05); g.stroke();
    // embroidered lettering along the belt
    g.fillStyle = '#fff'; g.font = `900 ${H * .085}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(W * .26, sag(.25)); g.rotate(Math.atan2(sag(.27) - sag(.23), W * .04)); g.fillText('GREEN BELT', 0, 0); g.restore();
    g.save(); g.translate(W * .74, sag(.75)); g.rotate(Math.atan2(sag(.77) - sag(.73), W * .04)); g.fillText('SIX SIGMA', 0, 0); g.restore();
  };
  const banner = b.print(61.6, 13.2, 80.2, 16.9, 4.4, drawBelt, { face: 's', px: 90, transparent: true });
  banner.material.alphaTest = .02; banner.material.side = THREE.DoubleSide; banner.castShadow = true;
  // a reading bench and planters in front of the wall
  b.brick(65, 1, 82.6, 1, 1, C.darkGray, { h: 2, studs: false }); b.brick(71, 1, 82.6, 1, 1, C.darkGray, { h: 2, studs: false });
  b.plate(64.5, 3, 82.4, 8, 1.4, C.reddishBrown, { studs: false }); b.tile(64.5, 4, 82.4, 8, 1.4, C.reddishBrown, { studs: false });
  for (const x of [58.5, 81]) { b.brick(x, 1, 81, 2, 2, C.white, { h: 3 }); b.tile(x, 4, 81, 2, 2, C.brown); if (hi) for (let k = 0; k < 3; k++) b.leaf(x + 1 + (R() - .5) * .8, 5 + k * 1.2, 82 + (R() - .5) * .8, 1 - k * .2, pick([C.green, C.brightGreen])); }
  if (hi) {
    // lamp posts, bike rack, bin, cones along the yard
    for (const [x, z] of [[56, 83], [39.5, 83.5]]) { for (let y = 1; y < 22; y += 3) b.round(x, y, z, C.darkGray, { h: 3, studs: false }); b.plate(x - 1, 22, z - 1, 3, 3, C.darkGray, { studs: false }); b.round(x, 23, z, C.tYellow, { h: 2, mat: 'glow', studs: false }); }
    
    
    for (const [x, z] of [[58, 72.5], [60.5, 72.5], [73, 72]]) b.cone(x, 1, z, C.orange, { h: 3 });
  }

  /* ---------------------------------------------------------------- forklift yard (west forecourt) */
  // pallets of finished green bricks (shrink-wrapped) and empty pallet stacks
  const pallet = (x, z, load) => {
    b.plate(x, 1, z, 4, 3, C.tan, { studs: false }); b.brick(x, 2, z, 1, 3, C.reddishBrown, { h: 1, studs: false }); b.brick(x + 3, 2, z, 1, 3, C.reddishBrown, { h: 1, studs: false }); b.plate(x, 3, z, 4, 3, C.tan);
    if (load) { b.fill(x, 4, z, 4, 6, 3, load); if (hi) b.brick(x - .05, 4, z - .05, 4.1, 3.1, C.tClear, { h: 7, mat: 'trans', studs: false }); }
  };
  pallet(39, 72, GREEN); pallet(39, 76, '#3DBE55'); pallet(39, 80, null); pallet(82, 72, GREEN);
  if (hi) { pallet(44, 72, null); b.plate(44, 4, 72, 4, 3, C.tan); b.plate(44, 5, 72, 4, 3, C.tan); pallet(82, 76, null); }
  // forklift (assembly): forward = +x
  const WHEEL_G = new THREE.CylinderGeometry(.7, .7, .55, low ? 10 : 18); WHEEL_G.rotateX(Math.PI / 2);
  const WHEEL_M = new THREE.MeshStandardMaterial({ color: '#1a1c1e', roughness: .8 });
  const fkA = ctx.assembly();
  fkA.fill(0, 1, 0, 4, 3, 3, C.yellow);
  fkA.fill(-1, 1, 0, 1, 6, 3, C.darkGray); fkA.plates(-1, 7, 0, 1, 3, C.black);
  fkA.plate(1, 4, 1, 2, 1, C.black); fkA.brick(1, 5, 1, 1, 1, C.black, { h: 4, studs: false });
  for (const [x, z] of [[0, 0], [0, 2], [3, 0], [3, 2]]) fkA.round(x, 4, z, C.black, { h: 9, studs: false });
  fkA.plates(0, 13, 0, 4, 3, C.black); fkA.tiles(0, 14, 0, 4, 3, C.yellow);
  fkA.round(.2, 14, .2, C.orange, { h: 1, mat: 'glow', studs: false });
  for (const z of [0, 2]) for (let y = 1; y < 16; y += 3) fkA.brick(4, y, z, 1, 1, C.darkGray, { studs: false });
  fkA.brick(4, 16, 0, 1, 3, C.darkGray, { h: 1 });
  fkA.brick(5, 1, 0, 3, 1, C.silver, { h: 1, mat: 'metal', studs: false }); fkA.brick(5, 1, 2, 3, 1, C.silver, { h: 1, mat: 'metal', studs: false });
  fkA.plate(5, 2, 0, 3, 3, C.tan, { studs: false }); fkA.brick(5, 3, 0, 3, 3, GREEN, { h: 3 }); fkA.brick(5.5, 6, .5, 2, 2, '#3DBE55', { h: 3 });
  const fkG = fkA.finish();
  for (const [x, z] of [[.6, -.25], [3.2, -.25], [.6, 3.25], [3.2, 3.25]]) { const w = new THREE.Mesh(WHEEL_G, WHEEL_M); w.position.set(x, .7, z); w.castShadow = true; fkG.add(w); }
  fkG.traverse(o => { if (o.isMesh && o.geometry !== WHEEL_G) o.geometry.translate(-2.5, 0, -1.5); });
  fkG.children.forEach(o => { if (o.geometry === WHEEL_G) { o.position.x -= 2.5; o.position.z -= 1.5; } });
  const forklift = new THREE.Group(); forklift.add(fkG); group.add(forklift);
  forklift.position.set(52, .4, 78);

  /* ---------------------------------------------------------------- figures */
  const F = [];
  const fig = o => { const f = crowd.add(o); if (f) F.push(f); return f; };
  const FY = PH;
  const work = (o) => fig(Object.assign({ y: FY, vest: C.orange, hair: 'helmet', hatColor: C.yellow, pants: C.darkBlue, shirt: C.darkGray }, o));
  const ops = STN.map((st, i) => work({ x: st.x + (i === 3 ? 0 : -.2), z: 59, ry: 0, pose: i === 3 ? 'idle' : 'type', stand: true, vest: i % 2 ? '#C8F02A' : C.orange, hatColor: i % 2 ? C.white : C.yellow, skin: pick(['#C68642', '#8D5524', '#E0AC69', '#A0522D']) }));
  const qc = work({ x: 83.4, z: 68.6, ry: -1.1, pose: 'wave', vest: '#C8F02A', hatColor: C.white, speed: .45, skin: '#8D5524' });
  const backW = [
    work({ x: 58, z: 51, ry: Math.PI, pose: 'type', stand: true }),
    hi ? work({ x: 68, z: 51, ry: 0, pose: 'carry', moving: true, vest: '#C8F02A' }) : null,
  ];
  const sup = hi ? work({ x: 72, z: 44.4, ry: .3, pose: 'point', shirt: C.white, vest: GREEN, hatColor: GREEN }) : null;
  const driver = fig({ x: 0, y: 0, z: 0, pose: 'sit', shirt: C.darkGray, vest: C.orange, hair: 'helmet', hatColor: C.yellow, parent: forklift });
  if (driver) { driver.x = -.3; driver.y = 1.85; driver.z = 0; driver.ry = Math.PI / 2; }
  const walkers = hi ? [
    fig({ x: 60, y: FY, z: 73, pose: 'walk', shirt: C.azure, hair: 'long', speed: 1 }),
    fig({ x: 70, y: FY, z: 74, pose: 'walk', shirt: C.coral, hair: 'bun', speed: .9 }),
  ] : [];
  const visitor = hi ? fig({ x: 59.8, y: FY, z: 83.4, ry: 2.5, pose: 'point', shirt: C.yellow, hair: 'long' }) : null;
  const hero = ctx.hero({ x: 50, y: FY, z: 68, ry: Math.PI / 2, pose: 'idle' }); if (hero) F.push(hero);

  const clickables = [{ object: forklift, onClick() { sfx && sfx.play('horn'); honk = 1; } }];
  let honk = 0;

  /* ---------------------------------------------------------------- beats */
  const B2 = { pos: [46, 9.0, 78.8], look: [48, 4.2, 63.5], fov: 48, aperture: .0012 };
  const beats = [
    { cam: { pos: [93, 17, 101], look: [76.5, 3.8, 64.5], fov: 32, aperture: .0010 },
      title: { kicker: 'Six Sigma · 2026', big: 'Learning the method.', small: 'Lean Six Sigma Green Belt' }, mood: 'day', hold: 7.5 },
    { cam: B2, title: { big: 'Measure, then fix.', small: 'Define · Measure · Analyse · Improve · Control' }, mood: 'day', hold: 10 },
    { cam: { pos: [62.5, 7.2, 100], look: [71, 4.6, 81.5], fov: 30, aperture: .0016 },
      title: { big: 'Still learning.', small: 'Google data analytics · Wharton marketing and business foundations' }, mood: 'golden', hold: 7.5 },
  ];
  // the tracking dolly of beat 2: move between stations, hold while each lights
  const STOPS = [48, 54, 60, 66, 72, 78.5], STOP_T = [...T_ST, T_GATE];
  const dollyX = (S) => {
    let x = STOPS[0];
    for (let k = 1; k < STOPS.length; k++) x += (STOPS[k] - STOPS[k - 1]) * sm((S - (STOP_T[k] - 1.15)) / 1.05);
    return x;
  };

  let mode = 0, lastLit = -1, chartKey = '', scrKey = '', stackKey = -1;
  function update(dt, t, s) {
    if (!s.here) return;
    if (s.beat >= 0) mode = s.beat;
    const S = s.beat >= 0 ? s.since : 99;
    const T = Math.floor(t * 12) / 12;
    const S2 = mode === 1 ? S : (mode === 2 ? 99 : -1);       // beat 2 clock (99 = all done)
    const fixed = S2 >= T_FIX;

    /* --- camera dolly (beat 2) --- */
    if (s.beat === 1) {
      const x = dollyX(S);
      B2.look[0] = x; B2.pos[0] = x - 2;
      const up = sm((S - 7.9) / 1.2); B2.pos[1] = 9 + up * 5; B2.pos[2] = 78.8 + up * 2; B2.look[1] = 4.2 - up * .6;
    }

    /* --- belt + products --- */
    beltTex.offset.x -= dt * 2.2 * (1 / 1);
    const v = 2.2, base = t * v;
    for (let i = 0; i < NP; i++) {
      const sAll = base + i * SPC, cyc = Math.floor(sAll / L_TOT), sp = sAll - cyc * L_TOT;
      if (cyc !== pCycle[i]) { pCycle[i] = cyc; pState[i] = 0; PR.forEach(im => im.setColorAt(i, RAW)); }
      if (sp >= S_GATE - .6 && pState[i] === 0) {
        const bad = !fixed && hash(i, cyc) < .58;
        pState[i] = bad ? 1 : 2; PR.forEach(im => im.setColorAt(i, bad ? RED : GRN));
      }
      let x, y = BELT_Y, z, ry, sc = 1, rx = 0;
      if (pState[i] === 1 && sp > S_GATE) {
        const u = sp - S_GATE, k1 = clamp01(u / .9), k2 = clamp01((u - .9) / 1.3);
        x = GATE_X; ry = 0;
        z = 63 + k1 * 1.3 + k2 * 3.2; y = BELT_Y + Math.sin(k1 * Math.PI) * .25 - k2 * (1.5 + k2 * .6); rx = k2 * .9;
        if (u > 2.4) sc = 0.001;
      } else if (sp > L) {
        const u = sp - L; x = 82 + u * .9; z = 63; ry = 0; y = BELT_Y - u * u * 1.6; if (u > 1.3) sc = .001;
      } else { posAt(sp); x = out.x; z = out.z; ry = out.ry; }
      dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, 0); dummy.scale.setScalar(sc); dummy.updateMatrix();
      for (const im of PR) im.setMatrixAt(i, dummy.matrix);
    }
    for (const im of PR) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }

    /* --- QC scanner + stack light --- */
    let near = 0; for (let i = 0; i < NP; i++) { const sp = (base + i * SPC) % L_TOT; if (Math.abs(sp - (S_GATE - .4)) < .45) near = pState[i] || 0; }
    scanMat.color.setRGB(near === 1 ? 2.4 : near === 2 ? .2 : .25, near === 2 ? 2.2 : near === 1 ? .2 : .3, near ? .2 : .35);
    const greenLight = mode === 2 || (mode === 1 && S2 >= T_ST[4] + .4);
    const flash = Math.floor(t * 2.5) % 2;
    const sk = greenLight ? 2 : (flash ? 0 : 3);
    if (sk !== stackKey) {
      stackKey = sk;
      stackM.forEach((m, k) => { const on = k === sk; const c = stackC[k]; m.color.setRGB(on ? c[0] : c[0] * .09, on ? c[1] : c[1] * .09, on ? c[2] : c[2] * .09); });
      if (sk === 2 && mode === 1) sfx && sfx.play('chime');
    }

    /* --- reject pile: fills in beat 1, holds after the fix --- */
    const fill = mode === 0 ? Math.min(1, .45 + S * .055) : .62;
    pile.position.y = -2.6 + Math.floor(fill * 24) / 24 * 2.2;

    /* --- stations light in turn (beat 2) --- */
    let lit = -1; for (let k = 0; k < 5; k++) if (S2 >= T_ST[k]) lit = k;
    if (mode === 2) lit = 4;
    for (let k = 0; k < 5; k++) {
      const on = k <= lit, fresh = on && S2 - T_ST[k] < 1.6 && mode === 1;
      const pulse = fresh ? 1.9 + Math.sin(t * 12) * .25 : on ? 1.15 : .72;
      signs[k].material.color.setScalar(pulse);
      const c = tc.set(STN[k].col); if (!on) c.multiplyScalar(.18); else c.multiplyScalar(fresh ? 2.6 : 1.7);
      lamps[k].material.color.copy(c);
      scr.lit[k] = on ? 1 : 0;
      scr.prog[k] = on ? clamp01((S2 - T_ST[k]) / 1.4) : 0;
    }
    if (mode === 0) for (let k = 0; k < 5; k++) { scr.lit[k] = k === 1 ? 1 : 0; scr.prog[k] = 1; }
    scr.good = fixed ? 1 : 0;
    if (lit !== lastLit) { if (lit >= 0 && mode === 1) sfx && sfx.play('click'); lastLit = lit; }
    const key = scr.lit.join('') + scr.prog.map(p => Math.round(p * 12)).join(',') + scr.good;
    if (key !== scrKey) { scrKey = key; screens.forEach(m => m.userData.redraw()); }
    // measure: the laser curtain sweeps while M is fresh, glows softly after
    const mOn = lit >= 1 || mode === 0;
    const sweep = (mode === 1 && S2 >= T_ST[1] && S2 < T_ST[1] + 2.2) || mode === 0;
    laserMat.opacity = mOn ? (sweep ? .32 : .12) : 0;
    laser.position.x = 54 + (sweep ? Math.sin(t * 5) * 1.3 : 0); laserLine.position.x = laser.position.x;
    laserLine.visible = mOn;

    /* --- the big control chart --- */
    chart.good = fixed ? 1 : 0;
    chart.n = mode === 2 ? 16 : fixed ? Math.min(16, Math.floor((S2 - T_FIX) / .18)) : 0;
    chart.blink = Math.floor(t * 2) % 2;
    const ck = chart.good + ':' + chart.n + ':' + chart.blink;
    if (ck !== chartKey) { chartKey = ck; bigChart.userData.redraw(); }

    /* --- the die swap at station I (beat 2) --- */
    const opI = ops[3];
    {
      const u = mode === 1 ? S2 - (T_ST[3] - .1) : (mode === 2 ? 99 : -1);
      const hand = (f, out) => out.set(f.x + Math.sin(f.ry) * 1.2, 2.75, f.z + Math.cos(f.ry) * 1.2);
      if (u < 0) { dieOld.position.copy(DIE_HOME); dieNew.position.set(66, -5, 63); if (opI) { opI.x = 66; opI.z = 59; opI.ry = 0; opI.pose = mode === 0 ? 'talk' : 'idle'; } }
      else if (u >= 2.4) { dieOld.position.set(68.8, -5, 57.5); dieNew.position.copy(DIE_HOME); if (opI) { opI.x = 66; opI.z = 59; opI.ry = 0; opI.pose = mode === 1 && u < 4 ? 'cheer' : 'type'; opI.stand = true; } }
      else if (opI) {
        opI.x = 66; opI.z = 59;
        if (u < .6) { opI.ry = 0; opI.pose = 'carry'; const k = sm(u / .6); hand(opI, dieOld.position); dieOld.position.lerpVectors(DIE_HOME, dieOld.position, k); dieNew.position.set(66, -5, 63); }
        else if (u < 1.1) { const k = sm((u - .6) / .5); opI.ry = k * Math.PI * .8; opI.x = 66 + k * 1.2; opI.pose = 'carry'; hand(opI, dieOld.position); if (k > .9) dieOld.position.set(68.8, 1.2, 57.5); }
        else if (u < 1.5) { const k = sm((u - 1.1) / .4); opI.ry = Math.PI * .8 + k * Math.PI * .4; opI.x = 67.2 - k * 1.8; opI.pose = 'carry'; dieOld.position.set(68.8, -5, 57.5); hand(opI, dieNew.position); }
        else if (u < 1.9) { const k = sm((u - 1.5) / .4); opI.ry = Math.PI * 1.2 + k * Math.PI * .8; opI.x = 65.4 + k * .6; opI.pose = 'carry'; hand(opI, dieNew.position); }
        else { const k = sm((u - 1.9) / .5); opI.ry = 0; opI.pose = 'carry'; hand(opI, tmpV); dieNew.position.lerpVectors(tmpV, DIE_HOME, k); }
      }
      dieOld.rotation.y = 0; dieNew.rotation.y = 0;
    }

    /* --- people --- */
    ops.forEach((f, i) => { if (!f || i === 3) return; f.pose = mode === 1 && i <= lit && S2 - T_ST[i] < 1.4 ? (i === 0 ? 'point' : 'talk') : 'type'; });
    if (qc) {
      if (fixed || mode === 2) { qc.pose = mode === 1 && S2 < T_ST[4] + 3 ? 'cheer' : 'idle'; qc.ry = -.6; qc.speed = 1; }
      else { qc.pose = Math.floor(T / 2.5) % 3 === 2 ? 'idle' : 'wave'; qc.ry = -1.1 + Math.sin(T * .7) * .15; qc.speed = .45; }
    }
    if (backW[0]) backW[0].pose = 'type';
    if (backW[1]) { const u = (T * .9) % 16, fw = u < 8; backW[1].x = 50 + (fw ? u : 16 - u) * 2.5; backW[1].ry = fw ? Math.PI / 2 : -Math.PI / 2; }
    if (sup) sup.pose = Math.floor(T / 3) % 2 ? 'point' : 'talk';
    walkers.forEach((f, i) => { if (!f) return; const Lw = 20, u = (T * 1.8 * f.speed + i * 9) % (2 * Lw), fw = u < Lw; f.x = 58 + (fw ? u : 2 * Lw - u); f.ry = fw ? Math.PI / 2 : -Math.PI / 2; f.z = i ? 73.8 : 72.6; });
    if (visitor) { visitor.pose = Math.floor(T / 4) % 2 ? 'point' : 'idle'; }
    if (hero) {
      if (mode === 0) { hero.x = 69.5; hero.z = 68.6; hero.ry = Math.PI * .6; hero.pose = Math.floor(T / 3) % 2 ? 'point' : 'idle'; }
      else if (mode === 1) {
        // Pratham walks the line alongside the camera and points at each station as it lights
        const x = Math.min(73.6, dollyX(S) - 2.2), prev = hero.x; hero.x = x; hero.z = 71.4;
        const moving = Math.abs(x - prev) > .004;
        hero.ry = moving ? Math.PI / 2 : -.35 + Math.PI;
        hero.pose = moving ? 'walk' : (S2 > T_GATE + .6 ? 'clap' : 'point');
        if (!moving) hero.ry = Math.PI - .5;
      } else { hero.x = 79.9; hero.z = 83.0; hero.ry = -.2; hero.pose = Math.floor(T / 3.2) % 3 === 1 ? 'point' : (Math.floor(T / 3.2) % 3 === 2 ? 'wave' : 'idle'); if (hero.pose === 'point') hero.ry = -1.25; }
    }

    /* --- forklift: shuttles pallets between the yard and the line --- */
    {
      const P = 16, u = T % P; let x, ry;
      if (u < 6) { x = 47 + sm(u / 6) * 10; ry = 0; }
      else if (u < 8) { x = 57; ry = sm((u - 6) / 2) * Math.PI; }
      else if (u < 14) { x = 57 - sm((u - 8) / 6) * 10; ry = Math.PI; }
      else { x = 47; ry = Math.PI + sm((u - 14) / 2) * Math.PI; }
      forklift.position.set(x, .4 + (honk > 0 ? Math.abs(Math.sin(honk * 14)) * .12 : 0), 81.5); forklift.rotation.y = -ry;
      if (honk > 0) honk = Math.max(0, honk - dt * 2.5);
    }
  }
  const tmpV = new THREE.Vector3();

  update(0, 3, { here: true, beat: 0, since: 4 });
  mode = 0;
  const pieces = b.stats().pieces - p0;
  console.log('[lss] pieces', pieces, 'figures', F.length);
  window.__lssStats = { pieces, figures: F.length };

  return { group, beats, update, clickables, onBeat(i) { if (i === 1) { B2.look[0] = STOPS[0]; B2.pos[0] = STOPS[0] - 2; B2.pos[1] = 9; B2.pos[2] = 78.8; B2.look[1] = 4.2; } } };
}
