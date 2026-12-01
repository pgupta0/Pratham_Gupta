/* bb.js: BigBasket (2026 internship). A bright brick grocery store, open at the front like a dollhouse set,
   with a dark store / warehouse behind it and a loading dock with a van and green electric scooters.
   Beat 1  the leak: expiring stock (red tags) slides off a shelf into a waste bin that keeps filling.
   Beat 2  FEFO: the chute is removed, a staff member moves older stock to the front, the bin drains,
           the write-off gauge falls 1.21% -> 0.88%.
   Beat 3  the hidden leak: return crates slide out of a side door and off the lot; Pratham notices,
           a beacon lights, a checkpoint rises, crates go onto a tracked pallet; 22 city dots light up.
   Coordinates are world studs (plot centre 62, 0; x 38..86, z -24..24). */

const GREEN = '#7DB928', GREEN_D = '#4E8A1B';
const CITY = [ // rough lon/lat of 22 large Indian cities (dots only, unlabelled)
  [77.2, 28.6], [72.8, 19.1], [77.6, 13.0], [80.3, 13.1], [78.5, 17.4], [88.4, 22.6], [73.9, 18.5], [72.6, 23.0],
  [75.8, 26.9], [80.9, 26.8], [76.8, 30.7], [76.3, 10.0], [77.0, 11.0], [83.2, 17.7], [85.8, 20.3], [85.1, 25.6],
  [75.9, 22.7], [79.1, 21.1], [72.8, 21.2], [91.7, 26.1], [74.9, 12.9], [78.0, 27.2]];
const INDIA = [[68.2, 23.7], [70, 20.8], [72.6, 21.3], [73, 18], [74, 15], [75.5, 11.5], [77, 8.1], [78.2, 8.9], [79.9, 10.3], [80.3, 13.5],
  [80.2, 15.8], [82.3, 17], [84.8, 19.2], [87, 21.5], [88.6, 21.8], [89, 22.1], [88.7, 24.4], [88.1, 26.4], [89.8, 26.0], [92, 25], [92.5, 22.5],
  [93.3, 24], [94.6, 25.7], [95.3, 27], [96, 28.2], [94, 27.7], [91.6, 27.8], [88.8, 27.3], [88, 27.9], [85, 27.4], [84, 27.5], [81, 28.8],
  [80, 30.3], [78.8, 31.3], [79, 32.5], [78, 35], [77, 35.5], [75, 34.7], [74, 34], [74.6, 32.5], [75.2, 32.1], [73.9, 30.5], [72, 28],
  [70.3, 27.6], [69.5, 26.6], [70.6, 25.6], [68.7, 24.3]];

const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const sm = v => { v = clamp01(v); return v * v * (3 - 2 * v); };

export async function build(ctx) {
  const { THREE, b, C, PH, tree, crowd, quality, rng, sfx } = ctx;
  const low = quality === 'low', hi = !low;
  const group = new THREE.Group();
  const p0 = b.stats().pieces;
  const R = rng, pick = a => a[Math.floor(R() * a.length)];

  /* ---------------------------------------------------------------- helpers */
  const checker = (x0, z0, x1, z1, y, c1, c2) => {
    for (let x = x0; x < x1; x += 2) for (let z = z0; z < z1; z += 2) b.tile(x, y, z, Math.min(2, x1 - x), Math.min(2, z1 - z), ((x - x0 + z - z0) / 2) % 2 ? c2 : c1);
  };
  const PROD = [
    (x, y, z) => b.round(x, y, z, C.red, { h: 2 }),                                                  // tomatoes
    (x, y, z) => b.round(x, y, z, C.orange, { h: 2 }),                                               // oranges
    (x, y, z) => b.round(x, y, z, C.lime, { h: 2 }),                                                 // apples
    (x, y, z) => b.cone(x, y, z, C.brightYellow, { h: 2 }),                                          // bananas
    (x, y, z) => { b.brick(x, y, z, 1, 1, C.white, { h: 3, studs: false }); b.tile(x, y + 3, z, 1, 1, C.blue); },   // milk carton
    (x, y, z) => { b.brick(x, y, z, 1, 1, C.orange, { h: 3, studs: false }); b.tile(x, y + 3, z, 1, 1, C.white); }, // juice
    (x, y, z) => b.brick(x, y, z, 1, 1, pick([C.red, C.blue, C.yellow, C.coral, C.azure]), { h: 4 }), // cereal box
    (x, y, z) => { b.round(x, y, z, C.tGreen, { h: 3, mat: 'trans', studs: false }); },              // bottle
    (x, y, z) => b.round(x, y, z, '#8E3A59', { h: 2 }),                                              // onions
    (x, y, z) => b.plate(x, y, z, 1, 1, C.tan),                                                      // eggs
  ];
  const product = (x, y, z, k = Math.floor(R() * PROD.length)) => PROD[k](x, y, z);
  const greens = (x, y, z) => b.leaf(x + .5, y + 1, z + .5, .55, pick([C.green, C.brightGreen]));
  const sign = (x, y, z, w, h, text, o = {}) => b.print(x, y, z, w, h, (g, W, H) => {
    g.fillStyle = o.bg || GREEN; g.fillRect(0, 0, W, H);
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = H * .08; g.strokeRect(H * .04, H * .04, W - H * .08, H * .08 > 0 ? H - H * .08 : H); }
    g.fillStyle = o.fg || '#fff'; g.font = `${o.weight || 800} ${H * (o.size || .6)}px Inter, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, W / 2, H * .53);
  }, { face: o.face || 's', glow: o.glow });

  /* ---------------------------------------------------------------- ground */
  // store floor: checker tiles, leaving the waste bin's pit (x 52..60, z 7..9) untiled
  checker(41, -2, 51, 12, 0, C.white, '#DDE3E2'); checker(61, -2, 71, 12, 0, C.white, '#DDE3E2');
  checker(51, -2, 61, 6, 0, C.white, '#DDE3E2'); checker(51, 10, 61, 12, 0, C.white, '#DDE3E2');
  // warehouse floor (concrete) with yellow safety lane
  b.tiles(41, 0, -22, 30, 19, C.lightGray);
  // dock yard asphalt
  b.tiles(72, 0, -24, 14, 36, C.darkGray);
  b.tiles(38, 0, -24, 34, 1, C.darkGray); b.tiles(38, 0, -23, 2, 35, C.darkGray);
  for (let z = -2; z < 12; z += 4) b.tile(84, 1, z, 1, 3, C.white);
  for (let x = 74; x < 86; x += 3) b.tile(x, 1, -13, 2, 1, C.yellow);
  // forecourt paving and the garden strip
  for (let x = 38; x < 86; x += 2) for (let z = 12; z < 20; z += 2) b.tile(x, 0, z, 2, 2, (x / 2 + z / 2) % 5 === 0 ? C.tan : C.lightGray);
  b.tiles(38, 0, 20, 48, 1, C.darkGray);
  if (hi) {
    for (let x = 38; x < 86; x += 1) if (R() < .7) b.plate(x, 0, 22 + Math.floor(R() * 2), 1, 1, pick([C.green, C.brightGreen, C.darkGreen]));
    for (let x = 39; x < 86; x += 2.3) b.leaf(x, 1, 21.8 + R() * .6, .9 + R() * .3, pick([C.green, C.darkGreen, C.brightGreen]));
    for (let i = 0; i < 26; i++) { const x = 38.5 + R() * 47, z = 22.4 + R() * 1.4; b.round(Math.floor(x), 1, Math.floor(z), pick([C.coral, C.yellow, C.white, C.magenta, C.orange]), { h: 1 }); }
    tree(b, 40, 22.5, 0, 'round', 1, R); tree(b, 84, 22.5, 0, 'round', 1, R); tree(b, 71, 22.5, 0, 'round', .8, R);
  }

  /* ---------------------------------------------------------------- the store (open front) */
  const WALL = [GREEN_D, C.white, C.white, C.white, C.white, C.white, C.white, GREEN, C.white];
  b.wall(40, 0, -3, 32, 'x', 9, WALL);                                      // back wall (shared with dark store)
  b.wall(40, 0, -2, 14, 'z', 9, WALL, { holes: [{ at: 4, len: 6, from: 3, to: 6 }] });   // west wall + window
  b.wall(71, 0, -2, 14, 'z', 9, WALL, { holes: [{ at: 4, len: 6, from: 3, to: 6 }] });   // east wall + window
  for (let r = 3; r < 6; r++) { b.brick(40, r * 3, 2, 1, 6, C.tLightBlue, { mat: 'trans', studs: false }); b.brick(71, r * 3, 2, 1, 6, C.tLightBlue, { mat: 'trans', studs: false }); }
  // front corner columns and the fascia sign beam
  for (const x of [40, 70]) for (let j = 0; j < 27; j += 3) b.round(x, j, 12, j % 6 ? C.white : GREEN, { d: 2, h: 3, studs: false });
  b.wall(40, 27, 12, 32, 'x', 1, GREEN_D); b.plates(39, 30, 11, 34, 3, C.white);
  b.wall(40, 24, 12, 32, 'x', 1, GREEN);
  sign(47, 24, 13, 18, 2.2, 'BigBasket', { bg: GREEN, size: .7 });
  b.plates(40, 27, -3, 32, 1, C.white);
  // striped awnings over the side bays (centre stays open so we can see in)
  for (let x = 42; x < 70; x += 2) { if (x >= 50 && x < 62) continue; b.slope(x, 18, 13, 2, 's', (x / 2) % 2 ? C.white : GREEN); }
  // interior hanging aisle signs
  sign(43, 21, -1.9, 6, 1, 'FRESH', { bg: C.red, size: .62 }); sign(62.5, 21, -1.9, 7, 1, 'DAIRY', { bg: C.blue, size: .62 });

  // back-wall shelving (west) and glass dairy fridge (east)
  for (let lv = 0; lv < 3; lv++) {
    const y = 1 + lv * 6;
    b.plates(41, y + 3, -2, 10, 2, C.white);
    if (lv === 0) b.fill(41, 1, -2, 10, 3, 2, C.white);
    for (let x = 41; x < 51; x++) if (lv > 0 || true) product(x, y + 4, -1);
    if (hi) for (let x = 41; x < 51; x += 2) product(x, y + 4, -2);
  }
  for (const x of [41, 50]) for (let y = 4; y < 19; y += 3) b.brick(x, y, -2, 1, 1, C.lightGray, { studs: false });
  b.plates(41, 19, -2, 10, 2, C.white);
  b.fill(61, 1, -2, 10, 3, 2, C.white);
  for (let lv = 0; lv < 3; lv++) { b.plates(61, 4 + lv * 5, -2, 10, 2, C.lightGray); for (let x = 61; x < 71; x++) product(x, 5 + lv * 5, -2, pick([4, 4, 5, 9, 7])); }
  b.plates(61, 19, -2, 10, 2, C.white);
  for (let x = 61; x < 71; x += 2) for (let y = 4; y < 19; y += 3) b.brick(x, y, -1, 2, 1, C.tClear, { mat: 'trans', studs: false });

  // gondola aisles (west), double sided
  for (const gx of [43, 47]) {
    b.fill(gx, 1, -0, 2, 3, 6, C.white);
    for (let lv = 0; lv < 3; lv++) {
      const y = 4 + lv * 5;
      if (lv) b.plates(gx, y - 1, 0, 2, 6, C.white);
      for (let z = 0; z < 6; z++) { product(gx, y, z); if (hi || z % 2) product(gx + 1, y, z); }
    }
    b.plates(gx, 18, 0, 2, 6, C.white);
    sign(gx, 18.2, 6, 2, 1.4, gx === 43 ? 'OFFERS' : 'NEW', { bg: gx === 43 ? C.red : C.orange, size: .45 });
  }
  // produce stand (west front): tiered crates of fruit and greens
  for (let i = 0; i < 4; i++) for (let row = 0; row < 2; row++) {
    const x = 42 + i * 2, z = 8 + row * 2, y = 1 + (1 - row) * 3;
    if (row === 0) b.fill(x, 1, z, 2, 3, 2, C.reddishBrown);
    b.plate(x, y, z, 2, 2, C.brown);
    const k = [0, 3, 2, 8, 1, 0, 2, 3][i + row * 4];
    for (let a = 0; a < 2; a++) for (let c = 0; c < 2; c++) (i + row) % 3 === 2 ? greens(x + a, y + 1, z + c) : product(x + a, y + 1, z + c, k);
  }
  // checkout counters (east)
  for (const cx of [63, 67]) {
    b.fill(cx, 1, 5, 2, 3, 5, C.white); b.brick(cx, 1, 5, 2, 5, GREEN_D, { h: 1, studs: false });
    b.tiles(cx, 4, 6, 1, 4, C.black); b.plate(cx + 1, 4, 5, 1, 5, C.lightGray);
    b.brick(cx + 1, 5, 5, 1, 1, C.darkGray, { h: 4, studs: false });
    b.print(cx + 1, 9, 5.5, .9, .7, (g, W, H) => { g.fillStyle = '#0E2A3A'; g.fillRect(0, 0, W, H); g.fillStyle = GREEN; g.fillRect(W * .1, H * .2, W * .8, H * .22); g.fillStyle = '#9fe'; g.fillRect(W * .1, H * .55, W * .5, H * .15); }, { face: 'w', glow: true, px: 80 });
    product(cx, 5, 7, 0); product(cx, 5, 8, 4); product(cx, 5, 9, 6);
    b.round(cx + 2, 1, 4, C.darkGray, { h: 9, studs: false }); b.round(cx + 2, 10, 4, GREEN, { h: 1 });
  }

  /* ---------------------------------------------------------------- the FEFO shelf, waste bin and gauge */
  b.wall(51, 1, 0, 10, 'x', 8, [C.white, C.white, GREEN, C.white, C.white, C.white, C.white, GREEN]);   // back panel
  b.fill(51, 1, 1, 10, 3, 2, C.white); b.brick(51, 1, 3, 10, 1, GREEN_D, { h: 1, kind: 'tile' });
  for (let x = 52; x < 60; x++) product(x, 4, 1, pick([4, 5, 9, 4])), product(x, 4, 2, pick([0, 1, 2, 4]));
  for (const x of [51, 60]) b.brick(x, 4, 1, 1, 2, C.lightGray, { h: 3 }), b.brick(x, 7, 1, 1, 2, C.lightGray, { h: 3 });
  b.plates(51, 10, 1, 10, 2, C.white, { studs: false });
  b.tile(51, 10, 1, 1, 2, C.white); b.tile(60, 10, 1, 1, 2, C.white);
  let gaugeV = 1.21, gaugeDrawn = -1;
  const drawGauge = (g, W, H) => {
    const v = gaugeV, k = clamp01((v - .88) / (1.21 - .88));
    g.fillStyle = '#0D2230'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#9FB7C4'; g.font = `700 ${H * .11}px Inter, Arial`; g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillText('STOCK WRITTEN OFF  ·  % OF SALES', W * .05, H * .07);
    const col = `rgb(${Math.round(60 + 175 * k)},${Math.round(200 - 140 * k)},${Math.round(70 - 30 * k)})`;
    g.fillStyle = col; g.font = `800 ${H * .42}px Inter, Arial`; g.fillText(v.toFixed(2) + '%', W * .05, H * .22);
    const bx = W * .05, by = H * .74, bw = W * .9, bh = H * .13;
    g.fillStyle = '#1E3A4A'; g.fillRect(bx, by, bw, bh);
    g.fillStyle = col; g.fillRect(bx, by, bw * (v / 1.4), bh);
    for (const [m, lab] of [[1.21, '1.21'], [.88, '0.88']]) { g.fillStyle = '#fff'; g.fillRect(bx + bw * m / 1.4 - 2, by - H * .05, 4, bh + H * .1); g.font = `700 ${H * .08}px Inter, Arial`; g.textAlign = 'center'; g.fillText(lab, bx + bw * m / 1.4, by + bh + H * .03); }
    g.textAlign = 'right'; g.font = `800 ${H * .1}px Inter, Arial`; g.fillStyle = k > .5 ? '#FF5A4A' : '#8EE35A';
    g.fillText(k > .5 ? '● EXPIRING' : '● FEFO ON', W * .95, H * .3);
  };
  const gauge = b.print(51.5, 13, 1, 9, 3.6, drawGauge, { face: 's', glow: true, px: 72 });
  // waste bin (pit is untiled so the pile can sink below the floor)
  b.wall(51, 0, 6, 10, 'x', 2, C.darkGray); b.wall(51, 0, 9, 10, 'x', 2, C.darkGray);
  b.wall(51, 0, 7, 2, 'z', 2, C.darkGray); b.wall(60, 0, 7, 2, 'z', 2, C.darkGray);
  b.plates(51, 6, 6, 10, 1, C.red, { studs: false }); b.plates(51, 6, 9, 10, 1, C.red, { studs: false });
  b.plate(51, 6, 7, 1, 2, C.red, { studs: false }); b.plate(60, 6, 7, 1, 2, C.red, { studs: false });
  sign(53, 1, 10, 6, 1.4, 'WASTE', { bg: C.darkGray, fg: '#FF4A3A', size: .66 });
  // the pile inside the bin (moves up/down)
  const pileA = ctx.assembly();
  for (let i = 0; i < 8; i++) for (let k = 0; k < 2; k++) {
    const hgt = 2 + Math.round(2.4 * Math.sin((i + .5) / 8 * Math.PI) + R() * 1.4);
    for (let j = 0; j < hgt; j++) pileA.brick(i, j, k, 1, 1, j === hgt - 1 ? pick([C.red, C.darkRed, C.red, C.nougat, C.lime, C.orange, C.white]) : pick([C.reddishBrown, C.darkRed, C.brown]), { h: 1 });
    if (R() < .45) pileA.round(i, hgt, k, pick([C.red, C.orange, C.darkRed, C.brightYellow]), { h: 2 });
  }
  const pile = pileA.finish(); pile.position.set(52, -2.2, 7); group.add(pile);
  // the chute from the shelf into the bin (sinks away in beat 2)
  const chA = ctx.assembly();
  chA.tiles(0, 0, 0, 8, 4, C.tClear, { mat: 'trans' });
  chA.plate(-.5, 0, 0, 1, 4, C.red); chA.plate(7.5, 0, 0, 1, 4, C.red);
  chA.tile(-.5, 1, 0, 1, 4, C.red); chA.tile(7.5, 1, 0, 1, 4, C.red);
  const chute = chA.finish(); const CH_A = .36; chute.position.set(52, 4.0, 3.0); chute.rotation.x = CH_A; group.add(chute);

  // animated stock on the top shelf: 8 back-row (older) + 8 front-row (newer) items, each with a coloured date tag
  const itA = ctx.assembly(); itA.round(0, 0, 0, '#ffffff', { h: 2 });
  const itG = itA.finish(); const itMeshes = [];
  itG.traverse(o => { if (o.isMesh) { o.geometry.translate(-.5, 0, -.5); itMeshes.push(o); } });
  const NI = 16, IT = itMeshes.map(m => { const im = new THREE.InstancedMesh(m.geometry, m.material, NI); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; group.add(im); return im; });
  const tagIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.47, .47, .14, 16), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NI);
  tagIM.frustumCulled = false; group.add(tagIM);
  const ITC = [C.red, C.white, C.orange, C.lime, C.white, C.red, C.brightYellow, C.orange];
  const tc = new THREE.Color();
  for (let i = 0; i < NI; i++) { tc.set(ITC[i % 8]); IT.forEach(im => im.setColorAt(i, tc)); tagIM.setColorAt(i, tc.set('#33DD55')); }
  const TAG = { green: new THREE.Color(.2, 1.1, .3), amber: new THREE.Color(1.4, .8, .05), red: new THREE.Color(1.8, .08, .04) };
  const dummy = new THREE.Object3D(), M4 = new THREE.Matrix4(), V3 = new THREE.Vector3();
  const setItem = (i, x, y, z, s, rx) => {
    dummy.position.set(x, y, z); dummy.rotation.set(rx, 0, 0); dummy.scale.setScalar(s); dummy.updateMatrix();
    for (const im of IT) im.setMatrixAt(i, dummy.matrix);
    V3.set(0, .9, 0).applyMatrix4(dummy.matrix); dummy.position.copy(V3); dummy.updateMatrix(); tagIM.setMatrixAt(i, dummy.matrix);
  };
  const setTag = (i, col) => tagIM.setColorAt(i, col);
  const flush = () => { for (const im of IT) im.instanceMatrix.needsUpdate = true; tagIM.instanceMatrix.needsUpdate = true; tagIM.instanceColor.needsUpdate = true; };
  const SY = 11 * PH, BZ = 1.5, FZ = 2.5, slotX = i => 52.5 + i;

  /* ---------------------------------------------------------------- dark store / warehouse */
  const WH = [C.darkGray, C.lightGray, C.lightGray, C.lightGray, C.darkBlue, C.lightGray, C.lightGray, C.lightGray];
  b.wall(40, 0, -23, 32, 'x', 8, WH);
  b.wall(40, 0, -22, 19, 'z', 8, WH);
  b.wall(71, 0, -22, 19, 'z', 4, WH, { holes: [{ at: 2, len: 6, from: 0, to: 4 }, { at: 14, len: 2, from: 0, to: 3 }] });   // dock door z -20..-14, side door z -8..-6
  b.plates(71, 12, -22, 1, 19, C.darkBlue);
  sign(72, 6, -14, 5.4, 1, 'DARK STORE', { face: 'e', bg: C.darkBlue, size: .55 });
  sign(72, 9.4, -8.6, 3.2, .9, 'RETURNS', { face: 'e', bg: C.yellow, fg: C.black, size: .55 });
  // high racking: blue uprights, orange beams, bins in every bay
  const rows = low ? [-20, -14] : [-21, -16, -11];
  for (const rz of rows) {
    for (let ux = 42; ux <= 68; ux += 6) for (let y = 0; y < 24; y += 3) b.brick(ux, y, rz, 1, 2, C.blue, { studs: y === 21 });
    for (const ly of [6, 12, 18]) for (let s = 42; s < 68; s += 6) b.plates(s + 1, ly, rz, 5, 2, C.orange);
    for (const ly of low ? [0, 7] : [0, 7, 13, 19]) for (let s = 42; s < 68; s += 6) for (let k = 0; k < 2; k++) {
      if (R() < .1) continue;
      const bx = s + 1 + k * 2.5;
      b.brick(bx, ly, rz, 2, 2, pick([C.blue, C.yellow, GREEN, C.red, C.azure, C.orange]), { h: ly === 0 ? 3 : 4, studs: false });
      if (hi) b.tile(bx, ly + (ly === 0 ? 3 : 4), rz, 2, 2, C.black);
    }
  }
  // floor lanes, pallets, a picking trolley
  b.tile(41, 1, -6, 30, 1, C.yellow);
  if (hi) {
    for (const [x, z] of [[44, -8], [50, -8], [62, -8]]) { b.plates(x, 1, z, 4, 3, C.tan); for (let i = 0; i < 2; i++) b.brick(x + i * 2, 2, z, 2, 2, pick([C.blue, C.yellow, GREEN]), { h: 4 }); }
    b.fill(56, 1, -8, 3, 1, 2, C.darkGray, { kind: 'plate' }); b.brick(56, 2, -8, 3, 2, GREEN, { h: 3 });
  }

  /* ---------------------------------------------------------------- returns line, checkpoint, tracked pallet */
  for (let x = 66; x < 85; x += 3) b.brick(x, 0, -8, 1, 2, C.darkGray, { h: 2, studs: false });
  b.plates(66, 2, -8, 19, 2, C.darkGray, { studs: false });
  for (let x = 66; x < 85; x++) b.tile(x, 3, -8, 1, 2, x % 2 ? C.silver : C.lightGray, { mat: 'metal' });
  // the gap in the fence at the end of the line, where crates vanished
  for (let z = -24; z < 12; z++) { if (z >= -9 && z < -5) continue; if (z % 3 === 0) b.round(85, 1, z, C.darkGray, { h: 5, studs: false }); }
  b.plates(85, 6, -24, 1, 15, C.yellow); b.plates(85, 6, -5, 1, 17, C.yellow);
    // tracked pallet (north of the line) with its sign
  b.plates(76, 0, -12, 6, 3, C.tan); b.plates(76, 1, -12, 6, 3, C.nougat);
  b.round(75, 0, -12, C.darkGray, { h: 16, studs: false });
  let palletOn = 0, palletDrawn = -1;
  const pSign = b.print(75.5, 16, -11, 2.8, 1.1, (g, W, H) => {
    g.fillStyle = palletOn ? '#1F7A2E' : '#3A4248'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; g.font = `800 ${H * .34}px Inter, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(palletOn ? 'RTV · TRACKED' : 'RTV', W / 2, H * .52);
  }, { face: 's', glow: true });
  pSign.position.x -= 1.4;
  // checkpoint arch + boom (rises out of the ground in beat 3)
  const cpA = ctx.assembly();
  for (const z of [0, 4]) for (let y = 0; y < 12; y += 3) cpA.brick(0, y, z, 1, 1, (y / 3) % 2 ? C.black : C.yellow, { studs: false });
  cpA.plates(0, 12, 0, 1, 5, C.yellow); cpA.tiles(0, 13, 0, 1, 5, C.black);
  cpA.print(-.01, 9.3, .6, 3.8, .7, (g, W, H) => { g.fillStyle = C.yellow; g.fillRect(0, 0, W, H); g.fillStyle = '#111'; g.font = `800 ${H * .62}px Inter, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RTV CHECK', W / 2, H * .55); }, { face: 'w' });
  const scanMat = new THREE.MeshBasicMaterial({ color: '#334', toneMapped: false });
  const scan = new THREE.Mesh(new THREE.BoxGeometry(.3, .18, 4), scanMat); scan.position.set(.5, 12 * PH - .1, 2.5); cpA.mesh(scan);
  const checkpoint = cpA.finish(); checkpoint.position.set(77, -6, -9); group.add(checkpoint);
  const beaconMat = new THREE.MeshBasicMaterial({ color: '#552', toneMapped: false });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .7, 14), beaconMat); beacon.position.set(72.5, 4.4 * 1.2 + .4, -8.9);
  group.add(beacon); b.brick(72, 12, -9.4, 1, 1, C.darkGray, { h: 1, studs: false });
  // return crates (instanced): 6 leaking + 6 tracked
  const crA = ctx.assembly();
  crA.brick(0, 0, 0, 2, 2, C.azure, { h: 3, studs: false }); crA.tile(0, 3, 0, 2, 2, C.darkBlue);
  const crG = crA.finish(), crMeshes = []; crG.traverse(o => { if (o.isMesh) { o.geometry.translate(-1, 0, -1); crMeshes.push(o); } });
  const NC = 12, CR = crMeshes.map(m => { const im = new THREE.InstancedMesh(m.geometry, m.material, NC); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; group.add(im); return im; });
  const setCrate = (i, x, y, z, s, rz) => {
    dummy.position.set(x, y, z); dummy.rotation.set(0, 0, rz); dummy.scale.setScalar(s); dummy.updateMatrix();
    for (const im of CR) im.setMatrixAt(i, dummy.matrix);
  };

  /* ---------------------------------------------------------------- the live dashboard (22 cities) */
  let dots = 0, rtvOn = 0, dashDrawn = -1;
  const lon = v => (v - 67.5) / 29, lat = v => 1 - (v - 7.5) / 28.5;
  const drawDash = (g, W, H) => {
    g.fillStyle = '#0A1A26'; g.fillRect(0, 0, W, H);
    g.fillStyle = GREEN; g.fillRect(0, 0, W, H * .12);
    g.fillStyle = '#fff'; g.font = `800 ${H * .075}px Inter, Arial`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('LIVE WRITE-OFF  ·  22 CITIES', W * .025, H * .062);
    g.textAlign = 'right'; g.fillText(dots >= 22 ? '● LIVE' : '● 2-DAY LAG', W * .975, H * .062);
    // map
    const mx = W * .03, my = H * .17, mw = H * .78 * .98, mh = H * .78;
    g.beginPath(); INDIA.forEach(([a, c], i) => { const px = mx + lon(a) * mw, py = my + lat(c) * mh; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath();
    g.fillStyle = '#163548'; g.fill(); g.strokeStyle = '#2E6A86'; g.lineWidth = 3; g.stroke();
    CITY.forEach(([a, c], i) => {
      const px = mx + lon(a) * mw, py = my + lat(c) * mh, on = i < dots;
      if (on) { g.fillStyle = 'rgba(140,240,90,.28)'; g.beginPath(); g.arc(px, py, H * .035, 0, 7); g.fill(); }
      g.fillStyle = on ? '#9BF05A' : '#4A5A64'; g.beginPath(); g.arc(px, py, H * .017, 0, 7); g.fill();
    });
    // right panel: write-off trend and RTV status
    const rx = W * .5, rw = W * .46;
    g.fillStyle = '#9FB7C4'; g.textAlign = 'left'; g.font = `700 ${H * .06}px Inter, Arial`;
    g.fillText(`${dots} / 22 cities reporting`, rx, H * .22);
    g.strokeStyle = '#2A4A5A'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(rx, H * (.32 + i * .09)); g.lineTo(rx + rw, H * (.32 + i * .09)); g.stroke(); }
    g.strokeStyle = '#8EE35A'; g.lineWidth = 5; g.beginPath();
    for (let i = 0; i <= 10; i++) { const v = 1.21 - (1.21 - .88) * (i / 10) + Math.sin(i * 2.1) * .025; const px = rx + rw * i / 10, py = H * .32 + (1.25 - v) / .45 * H * .27; i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke();
    g.fillStyle = rtvOn ? '#1F7A2E' : '#7A1F1F'; g.fillRect(rx, H * .7, rw, H * .2);
    g.fillStyle = '#fff'; g.font = `800 ${H * .07}px Inter, Arial`; g.textAlign = 'center';
    g.fillText(rtvOn ? 'RETURNS (RTV): TRACKED DAILY' : 'RETURNS (RTV): NOT TRACKED', rx + rw / 2, H * .8);
  };
  b.fill(73, 14, -24, 12, 15, 1, C.black);
  for (const x of [74, 83]) for (let y = 0; y < 14; y += 3) b.brick(x, y, -24, 1, 1, C.darkGray, { studs: false });
  const dash = b.print(73.2, 14.3, -23, 11.6, 5.75, drawDash, { face: 's', glow: true, px: 90 });

  /* ---------------------------------------------------------------- dock: van, scooters, chargers */
  const WHEEL_G = new THREE.CylinderGeometry(.75, .75, .6, low ? 10 : 18); WHEEL_G.rotateX(Math.PI / 2);
  const WHEEL_M = new THREE.MeshStandardMaterial({ color: '#1a1c1e', roughness: .8 });
  const HUB_G = new THREE.CylinderGeometry(.36, .36, .64, 10); HUB_G.rotateX(Math.PI / 2);
  const HUB_M = new THREE.MeshStandardMaterial({ color: '#c8ccd2', roughness: .3, metalness: .6 });
  const wheel = (a, x, y, z, r = 1) => { const w = new THREE.Mesh(WHEEL_G, WHEEL_M); w.scale.set(r, r, 1); w.position.set(x, y, z); w.castShadow = true; a.mesh(w); const h = new THREE.Mesh(HUB_G, HUB_M); h.scale.set(r, r, 1); h.position.set(x, y, z); a.mesh(h); };
  // van: rear doors face west (into the dock door), cab east
  const vA = ctx.assembly();
  vA.fill(0, 2, 0, 10, 1, 5, C.darkGray, { kind: 'plate' });
  vA.fill(0, 3, 0, 7, 12, 5, C.white);
  vA.wall(0, 3, 0, 7, 'x', 1, GREEN); vA.wall(0, 3, 4, 7, 'x', 1, GREEN);
  vA.fill(7, 3, 0, 3, 6, 5, C.white); vA.plates(7, 9, 0, 2, 5, C.white);
  vA.slope(9, 9, 0, 5, 'e', C.tLightBlue, { mat: 'trans' });
  vA.brick(7, 9, 0, 1, 5, C.white, { h: 3, studs: false }); vA.brick(7, 12, 0, 1, 5, C.white, { h: 3 });
  vA.tiles(0, 15, 0, 7, 5, GREEN);
  vA.brick(9, 5, 0, 1, 1, C.tYellow, { h: 1, mat: 'trans', studs: false }); vA.brick(9, 5, 4, 1, 1, C.tYellow, { h: 1, mat: 'trans', studs: false });
  vA.print(.5, 7, 5, 6, 1.4, (g, W, H) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#2F3640'; g.font = `800 ${H * .5}px Inter, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Fresh delivery', W / 2, H * .55); }, { face: 's' });
  vA.print(.5, 7, 0, 6, 1.4, (g, W, H) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#2F3640'; g.font = `800 ${H * .5}px Inter, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Fresh delivery', W / 2, H * .55); }, { face: 'n' });
  for (const z of [-.3, 5.3]) { wheel(vA, 2, .75, z); wheel(vA, 8, .75, z); }
  const van = vA.finish(); van.position.set(73, 0, -19.5); group.add(van);
  // scooter (built once, cloned)
  const sA = ctx.assembly();
  sA.plate(0, 2, 0, 4, 1, C.black); sA.brick(0, 3, 0, 1, 1, GREEN, { h: 2 }); sA.plate(0, 5, 0, 2, 1, C.black);
  sA.brick(3, 3, 0, 1, 1, GREEN, { h: 3, studs: false }); sA.brick(3, 6, 0, 1, 1, GREEN, { h: 3, studs: false });
  sA.plate(3, 9, -1, 1, 3, C.black, { studs: false });
  sA.brick(-1, 6, -.5, 2, 2, GREEN, { h: 6 }); sA.tile(-1, 12, -.5, 2, 2, C.white);
  sA.brick(3.6, 7, .25, .5, .5, C.tYellow, { h: 1, mat: 'trans', studs: false });
  wheel(sA, .4, .6, .5, .8); wheel(sA, 3.6, .6, .5, .8);
  const scooter = sA.finish();
  const parked = [];
  for (let i = 0; i < (low ? 2 : 3); i++) { const s = i ? scooter.clone() : scooter; s.position.set(75.5, .4, 0 + i * 3); s.rotation.y = 0; group.add(s); parked.push(s); }
  if (hi) for (let i = 0; i < 3; i++) { b.brick(73, 1, -.5 + i * 3, 1, 1, C.white, { h: 9, studs: false }); b.tile(73, 10, -.5 + i * 3, 1, 1, GREEN); b.print(73.99, 6, -.5 + i * 3, 1, .5, (g, W, H) => { g.fillStyle = '#0a1a26'; g.fillRect(0, 0, W, H); g.fillStyle = '#8EE35A'; g.fillRect(W * .15, H * .3, W * .7 * (.4 + .2 * i), H * .4); }, { face: 'e', glow: true }); }
  const rider = scooter.clone(); group.add(rider);

  /* ---------------------------------------------------------------- forecourt: fruit crates, trolleys, lamps */
  for (const [x0, x1] of [[42, 50], [62, 70]]) for (let x = x0; x < x1; x += 2) {
    const tier = ((x - x0) / 2) % 2;
    b.fill(x, 1, 13, 2, 3, 3, C.reddishBrown); b.plates(x, 4, 13, 2, 3, C.brown);
    if (tier) b.fill(x, 5, 13, 2, 2, 1, C.reddishBrown, { kind: 'plate' });
    const k = [0, 3, 2, 1, 8, 0, 3, 2][(x - 42) / 2 % 8];
    for (let a = 0; a < 2; a++) for (let c = 0; c < 3; c++) { if (tier && c === 0) continue; (x % 6 === 4) ? greens(x + a, 5, 13 + c) : product(x + a, 5, 13 + c, k); }
    if (hi) sign(x + .1, 1, 16, 1.8, .55, ['₹', 'FRESH', 'DAILY', 'NEW'][(x / 2) % 4], { bg: C.white, fg: GREEN_D, size: .62 });
  }
  // trolley model (cloned)
  const tA = ctx.assembly();
  tA.plate(0, 1, 0, 3, 2, C.silver, { mat: 'metal' });
  for (const [x, z] of [[0, 0], [0, 1], [2, 0], [2, 1]]) tA.brick(x, 2, z, 1, 1, C.tClear, { h: 3, mat: 'trans', studs: false });
  tA.plate(0, 5, 0, 3, 2, GREEN, { studs: false }); tA.brick(-1, 3, 0, 1, 2, C.silver, { h: 4, mat: 'metal', studs: false });
  tA.round(0, 0, 0, C.black, { h: 1, studs: false }); tA.round(2, 0, 1, C.black, { h: 1, studs: false });
  const trolley = tA.finish(); trolley.traverse(o => { if (o.isMesh) o.geometry.translate(-1.5, 0, -1); });
  if (hi) for (let i = 0; i < 3; i++) { const t = trolley.clone(); t.position.set(78 + i * .9, .4, 15); t.rotation.y = Math.PI / 2; group.add(t); }
  const pushT = trolley.clone(); group.add(pushT);
  // lamps, bollards, bench, bike rack, pylon sign
  if (hi) {
    for (const x of [39, 77, 84]) { for (let y = 1; y < 22; y += 3) b.round(x, y, 18, C.darkGray, { h: 3, studs: false }); b.plate(x - 1, 22, 17, 3, 3, C.darkGray, { studs: false }); b.round(x, 23, 18, C.tYellow, { h: 2, mat: 'glow', studs: false }); }
    for (const x of [52, 55, 58]) b.round(x, 1, 19, C.yellow, { h: 4 });
    b.brick(64, 1, 18.2, 1, 1, C.darkGray, { h: 2, studs: false }); b.brick(67, 1, 18.2, 1, 1, C.darkGray, { h: 2, studs: false }); b.plate(63.5, 3, 18, 5, 1, C.reddishBrown); b.brick(63.5, 4, 18.9, 5, .4, C.reddishBrown, { h: 3, studs: false });
    for (let y = 1; y < 33; y += 3) b.round(73, y, 13, C.white, { h: 3, studs: false });
  }

  /* ---------------------------------------------------------------- figures */
  const F = [];
  const fig = o => { const f = crowd.add(o); if (f) F.push(f); return f; };
  const FY = PH;           // standing on floor tiles
  const staff = fig({ x: 61.2, y: FY, z: 4.2, ry: -Math.PI / 2, pose: 'idle', shirt: C.white, vest: GREEN, pants: C.darkBlue, hair: 'cap', hatColor: GREEN });
  const hero = ctx.hero({ x: 49.5, y: FY, z: 5.5, ry: .9, pose: 'point' }); if (hero) F.push(hero);
  fig({ x: 66, y: FY, z: 7.5, ry: -Math.PI / 2, pose: 'type', stand: true, shirt: GREEN, hair: 'bun' });
  fig({ x: 70, y: FY, z: 7.5, ry: -Math.PI / 2, pose: 'type', stand: true, shirt: GREEN, hair: 'short' });
  const shopIn = [
    fig({ x: 64, y: FY, z: 11, ry: Math.PI, pose: 'idle', hair: 'long', shirt: C.magenta }),
    fig({ x: 45.8, y: FY, z: 2.5, ry: -Math.PI / 2, pose: 'point', hair: 'short', shirt: C.yellow }),
    fig({ x: 46, y: FY, z: 10, ry: Math.PI, pose: 'carry', hair: 'long', shirt: C.azure }),
  ];
  const walkers = low ? [] : [
    fig({ x: 44, y: FY, z: 17, pose: 'walk', shirt: C.red, hair: 'long', speed: 1 }),
    fig({ x: 56, y: FY, z: 15.5, pose: 'walk', shirt: C.blue, hair: 'short', speed: 1.1 }),
    fig({ x: 70, y: FY, z: 18.5, pose: 'walk', shirt: C.orange, hair: 'bun', speed: .9 }),
  ];
  const pusher = fig({ x: 54, y: FY, z: 15, ry: 0, pose: 'carry', moving: true, shirt: C.coral, hair: 'short' });
  const picker = low ? null : fig({ x: 52, y: FY, z: -5, ry: Math.PI / 2, pose: 'carry', moving: true, shirt: C.white, vest: GREEN, hair: 'cap', hatColor: GREEN });
  const docker = fig({ x: 70, y: FY, z: -10, ry: Math.PI / 2, pose: 'idle', shirt: C.darkGray, vest: C.orange, hair: 'helmet', hatColor: C.yellow });
  const riderF = fig({ x: 0, y: 0, z: 0, pose: 'sit', shirt: GREEN, pants: C.darkGray, hair: 'helmet', hatColor: GREEN, parent: rider });
  if (riderF) { riderF.x = 1.4; riderF.y = 2.2; riderF.z = .5; riderF.ry = Math.PI / 2; }

  // clickables: honk the van
  const clickables = [{ object: van, onClick() { sfx && sfx.play('horn'); vanBump = 1; } }];
  let vanBump = 0;

  /* ---------------------------------------------------------------- beats */
  const beats = [
    { cam: { pos: [60, 21, 48], look: [56, 4, 5], fov: 30, aperture: .0010 },
      title: { kicker: 'BigBasket · 2026', big: '~₹20 L', small: 'of losses stopped' }, hold: 9 },
    { cam: { pos: [61, 7.6, 18.5], look: [56, 5, 3], fov: 34, aperture: .0016 },
      title: { big: '1.21% → 0.88%', small: 'write-off, % of sales' }, hold: 9 },
    { cam: { pos: [100, 20, 12], look: [77.5, 4.5, -11], fov: 32, aperture: .0013 },
      title: { big: '−60%', small: 'hidden returns loss' }, hold: 10 },
  ];

  let mode = 0, lastFixSfx = -1, beepDone = false;
  const T_FIX = 3.6;
  function update(dt, t, s) {
    if (!s.here) return;
    if (s.beat >= 0) mode = s.beat;
    const S = s.beat >= 0 ? s.since : 99;
    const T = Math.floor(t * 12) / 12, ST = Math.floor(S * 12) / 12;

    /* --- shelf stock, chute, bin, gauge --- */
    let fill;
    if (mode === 0) {
      fill = Math.min(.96, .4 + S * .06);
      chute.position.y = 4.0; chute.rotation.x = CH_A;
      for (let i = 0; i < 8; i++) {
        const L = 7.2, u = (((T - i * .9) % L) + L) % L;
        const ci = i;               // back row item
        if (u < 3.2) { setItem(ci, slotX(i), SY, BZ, 1, 0); setTag(ci, u < 2 ? TAG.amber : TAG.red); }
        else if (u < 3.7) { const k = (u - 3.2) / .5; setItem(ci, slotX(i), SY + Math.sin(k * Math.PI) * 1.0, BZ + k * 1.7, 1, 0); setTag(ci, TAG.red); }
        else if (u < 4.6) {
          const k = (u - 3.7) / .9, d = .2 + k * 3.8;
          setItem(ci, 52.4 + i * .95 + .1, 4.0 + .4 - Math.sin(CH_A) * d + .05, 3.0 + Math.cos(CH_A) * d, 1, k * 2.4); setTag(ci, TAG.red);
        } else if (u < 4.9) { const k = (u - 4.6) / .3, top = -2.4 + fill * 4.3 + 1.5; setItem(ci, 52.6 + i * .95, 3.0 + (top - 3.0) * k, 6.8 + 1.2 * k, 1 - k * .6, 2.4 + k); setTag(ci, TAG.red); }
        else if (u < 5.6) setItem(ci, slotX(i), SY, BZ, 0.001, 0);
        else if (u < 6.0) { setItem(ci, slotX(i), SY, BZ, (u - 5.6) / .4, 0); setTag(ci, TAG.amber); }
        else { setItem(ci, slotX(i), SY, BZ, 1, 0); setTag(ci, TAG.amber); }
        setItem(8 + i, slotX(i), SY, FZ, 1, 0); setTag(8 + i, TAG.green);
      }
      gaugeV = 1.21;
      if (staff) { staff.x = 61.4; staff.z = 4.4; staff.ry = -Math.PI / 2; staff.pose = 'idle'; }
      if (hero) { hero.x = 49.4; hero.z = 5.6; hero.ry = 1.0; hero.pose = Math.floor(T / 3) % 2 ? 'point' : 'talk'; }
    } else {
      // FEFO: chute sinks away, staff walks the shelf moving older stock to the front, bin drains
      const S1 = mode === 1 ? ST : 99;
      const kc = sm((S1 - .3) / .8);
      chute.position.y = 4.0 - kc * 4.6; chute.rotation.x = CH_A;
      fill = mode === 1 ? Math.max(.04, .96 - Math.max(0, S1 - 1.8) * .23) : .04;
      for (let j = 0; j < 8; j++) {
        const i = 7 - j, p = sm((S1 - 1.4 - j * .42) / .5);
        setItem(i, slotX(i), SY + Math.sin(p * Math.PI) * 1.05, BZ + p, 1, 0); setTag(i, TAG.amber);
        setItem(8 + i, slotX(i), SY + Math.sin(p * Math.PI) * .25, FZ - p, 1, 0); setTag(8 + i, TAG.green);
      }
      const kg = sm((S1 - 1.6) / 4.2); gaugeV = 1.21 - (1.21 - .88) * kg;
      if (staff) {
        const w = clamp01((S1 - 1.0) / (8 * .42 + .4));
        staff.x = 60.2 - w * 7.6; staff.z = 4.5; staff.ry = Math.PI; staff.pose = S1 < 1 ? 'walk' : w < 1 ? 'carry' : 'wave';
        if (S1 < 1) { staff.x = 61.5 - S1 * 1.3; staff.ry = -Math.PI / 2; }
        if (w >= 1) { staff.ry = .6; }
      }
      if (hero && mode === 1) { hero.x = 61.8; hero.z = 3.6; hero.ry = -1.75; hero.pose = S1 > 5.5 ? 'clap' : 'point'; }
    }
    pile.position.y = -2.4 + fill * 4.3;
    flush();
    if (Math.abs(gaugeV - gaugeDrawn) > .004) { gaugeDrawn = gaugeV; gauge.userData.redraw(); }

    /* --- returns leak / checkpoint / dashboard --- */
    const S3 = mode === 2 ? ST : -1, fixed = S3 >= T_FIX;
    const fixT = mode === 2 ? S3 : -1e9, tl = mode === 2 ? S3 : T;
    // leaking crates (6 slots)
    for (let m = 0; m < 6; m++) {
      const P = 7.8, u = ((((tl - m * 1.3) % P) + P) % P), spawn = tl - u;
      if (mode === 2 && spawn >= T_FIX - .4) { setCrate(m, 0, -50, 0, .001, 0); continue; }
      const x = 68 + u * 2.4;
      if (x < 84.6) setCrate(m, x, 1.6, -7, 1, 0);
      else { const k = Math.min(1, (x - 84.6) / 2.4); setCrate(m, 84.6 + k * 1.2, 1.6 - k * k * 1.8, -7, 1 - k * .99, -k * 1.4); }
    }
    // tracked crates (6 slots) go to the pallet after the fix
    for (let k = 0; k < 6; k++) {
      const st = T_FIX + .4 + k * 1.35, u = fixT - st, i = 6 + k;
      if (u < 0) { setCrate(i, 0, -50, 0, .001, 0); continue; }
      const px = 77 + (k % 3) * 2, py = .8 + Math.floor(k / 3) * 1.6;
      const xa = 68 + u * 2.4;
      if (xa < 77.5) setCrate(i, xa, 1.6, -7, 1, 0);
      else {
        const v = clamp01((u - (77.5 - 68) / 2.4 - .5) / .7);
        setCrate(i, 77.5 + (px - 77.5) * v, 1.6 + (py - 1.6) * v + Math.sin(v * Math.PI) * 1.2, -7 - 3.5 * v, 1, 0);
      }
    }
    for (const im of CR) im.instanceMatrix.needsUpdate = true;
    const rise = mode === 2 ? sm((S3 - T_FIX) / .7) : 0;
    checkpoint.position.y = -6 + Math.floor(rise * 6) / 6 * 6;
    const on = mode === 2 && S3 >= T_FIX - .5;
    beaconMat.color.setRGB(on ? 2.4 : .35, on ? (Math.floor(T * 3) % 2 ? .25 : .9) : .12, on ? .05 : .1);
    beacon.scale.setScalar(on ? 1.15 : 1);
    scanMat.color.setRGB(fixed ? .2 : .2, fixed ? 1.6 : .2, fixed ? .4 : .26);
    if (mode === 2 && S3 >= T_FIX - .5 && !beepDone) { beepDone = true; sfx && sfx.play('beep'); }
    if (mode !== 2) beepDone = false;
    const nd = mode === 2 ? Math.max(0, Math.min(22, Math.floor((S3 - T_FIX - .3) / .28) + 1)) : (mode === 1 ? 0 : 0);
    const nr = fixed ? 1 : 0, np = mode === 2 && S3 > T_FIX + 1.5 ? 1 : 0;
    if (nd !== dots || nr !== rtvOn || dashDrawn < 0) { dots = nd; rtvOn = nr; dashDrawn = 1; dash.userData.redraw(); if (nd === 22 && mode === 2 && lastFixSfx !== 22) { lastFixSfx = 22; sfx && sfx.play('chime'); } }
    if (np !== palletOn || palletDrawn < 0) { palletOn = np; palletDrawn = 1; pSign.userData.redraw(); }
    if (hero && mode === 2) {
      hero.x = 80.6; hero.z = -13.2;
      if (S3 < 1.6) { hero.x = 83 - S3 * 1.5; hero.ry = -Math.PI / 2; hero.pose = 'walk'; }
      else if (S3 < T_FIX + .4) { hero.ry = Math.atan2(-3, 3); hero.pose = 'point'; }
      else { hero.ry = Math.atan2(1, 2); hero.pose = S3 > T_FIX + 7 ? 'clap' : 'talk'; }
    }
    if (docker) {
      if (mode === 2 && fixed) { docker.x = 75.3; docker.z = -4.4; docker.ry = Math.PI / 2 + .3; docker.pose = 'type'; docker.stand = true; }
      else { docker.x = 74 + Math.sin(T * .5) * 1.5; docker.z = -10.5; docker.ry = Math.cos(T * .5) > 0 ? Math.PI / 2 : -Math.PI / 2; docker.pose = 'walk'; }
    }

    /* --- life: shoppers, trolley, picker, rider, van --- */
    walkers.forEach((f, i) => {
      if (!f) return; const L = 40, sp = 2.2 * f.speed, u = ((T * sp + i * 14) % (2 * L));
      const fw = u < L; f.x = 40 + (fw ? u : 2 * L - u); f.ry = fw ? Math.PI / 2 : -Math.PI / 2; f.z = [17, 15.8, 18.6][i];
    });
    if (pusher) {
      const L = 22, u = ((T * 1.6) % (2 * L)), fw = u < L, x = 50 + (fw ? u : 2 * L - u);
      pusher.x = x - (fw ? 2.4 : -2.4); pusher.z = 17.2; pusher.ry = fw ? Math.PI / 2 : -Math.PI / 2;
      pushT.position.set(x, .4, 17.2); pushT.rotation.y = fw ? 0 : Math.PI;
    }
    if (picker) { const u = (T * 1.4) % 30, fw = u < 15; picker.x = 44 + (fw ? u : 30 - u) * 1.5; picker.z = -4.8; picker.ry = fw ? Math.PI / 2 : -Math.PI / 2; }
    shopIn.forEach((f, i) => { if (f && i === 2) { const u = (T * .8) % 12, fw = u < 6; f.z = 11 - (fw ? u : 12 - u) * .1; } });
    {
      const L = 16, u = mode === 2 ? 4.8 : T % L;      // rider loops out of the yard and back (parked out of shot in beat 3)
      let x, z, ry;
      if (u < 4) { x = 81; z = -1 + u * 3.2; ry = 0; }
      else if (u < 8) { x = 81 + (u - 4) * .75; z = 11.8; ry = Math.PI / 2; }
      else if (u < 12) { x = 84; z = 11.8 - (u - 8) * 3.2; ry = Math.PI; }
      else { x = 84 - (u - 12) * .75; z = -1; ry = -Math.PI / 2; }
      rider.position.set(x, .4, z); rider.rotation.y = ry - Math.PI / 2;
    }
    if (vanBump > 0) { vanBump = Math.max(0, vanBump - dt * 2.5); van.position.y = Math.abs(Math.sin(vanBump * 12)) * .15; }
  }

  // initial state so a still frame is right
  update(0, 0, { here: true, beat: 0, since: 3 });
  mode = 0;
  const pieces = b.stats().pieces - p0;
  console.log('[bb] pieces', pieces, 'figures', F.length);
  window.__bbStats = { pieces, figures: F.length };

  return { group, beats, update, clickables, onBeat(i) { if (i === 0) sfx && sfx.play('click'); } };
}
