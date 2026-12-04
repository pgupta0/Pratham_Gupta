/* bb.js: BigBasket, the summer internship (2026). Four moments, not four numbers.
   Shot 1  morning  Day one on the floor: Pratham, in shirt sleeves, carries crates from the inward pallet to a stack
                    with a colleague; a GRN check at the van; a rider loads a bag and rides out through the gate.
   Shot 2  day      First to expire, first out: two expired items slide into the waste bin; Pratham walks the shelf
                    putting the nearest dates in front; the chute goes, the bin stops filling.
   Shot 3  day      The leak nobody tracked: a colleague tosses one more crate on the untracked returns pile;
                    Pratham scans each crate with a tablet, it gets a green tag and hops onto the tracked pallet.
   Shot 4  dusk     22 cities, every day: the yard screen lights city by city; the team watches, Pratham explains.
   Layout (world studs, plot centre 62, 0; x 38..86, z -24..24): store x 40..72 z -3..12 (open front), dark store
   x 40..72 z -23..-3 (open east side), yard x 72..86 (van dock, scooter bay, returns cage, screen), forecourt z 12..24. */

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

  /* ---------------------------------------------------------------- dark store / warehouse (open to the yard on the east) */
  const WH = [C.darkGray, C.lightGray, C.lightGray, C.lightGray, C.darkBlue, C.lightGray, C.lightGray, C.lightGray];
  b.wall(40, 0, -23, 32, 'x', 8, WH);
  b.wall(40, 0, -22, 19, 'z', 8, WH);
  // east side: three columns and a header beam; the roller shutters are rolled up (morning, doors open)
  for (const z of [-22, -13, -4]) for (let y = 0; y < 24; y += 3) b.brick(71, y, z, 1, 1, (y / 3) % 2 ? C.yellow : C.black, { studs: y === 21 });
  b.wall(71, 18, -21, 8, 'z', 2, C.darkBlue); b.wall(71, 18, -12, 8, 'z', 2, C.darkBlue);
  b.plates(70, 16, -21, 1, 8, C.silver, { studs: false }); b.plates(70, 16, -12, 1, 8, C.silver, { studs: false });
  sign(72, 19.2, -21, 6.6, 1.5, 'DARK STORE', { face: 'e', bg: C.darkBlue, size: .55 });
  sign(72, 19.2, -12, 5.2, 1.5, 'INWARD', { face: 'e', bg: GREEN_D, size: .55 });
  if (hi) for (const z of [-17.5, -8.5]) b.round(72, 15, z, C.tYellow, { h: 1, mat: 'glow', studs: false });
  // high racking: blue uprights, orange beams, bins in every bay (stops at x 61 to leave the inward floor clear)
  const rows = low ? [-20, -14] : [-21, -16, -11];
  for (const rz of rows) {
    for (let ux = 42; ux <= 60; ux += 6) for (let y = 0; y < 24; y += 3) b.brick(ux, y, rz, 1, 2, C.blue, { studs: y === 21 });
    for (const ly of [6, 12, 18]) for (let s = 42; s < 60; s += 6) b.plates(s + 1, ly, rz, 5, 2, C.orange);
    for (const ly of low ? [0, 7] : [0, 7, 13, 19]) for (let s = 42; s < 60; s += 6) for (let k = 0; k < 2; k++) {
      if (R() < .1) continue;
      const bx = s + 1 + k * 2.5;
      b.brick(bx, ly, rz, 2, 2, pick([C.blue, C.yellow, GREEN, C.red, C.azure, C.orange]), { h: ly === 0 ? 3 : 4, studs: false });
      if (hi) b.tile(bx, ly + (ly === 0 ? 3 : 4), rz, 2, 2, C.black);
    }
  }
  // floor lane, pallets, picking trolley, the daily checklist board at the end of the aisle
  b.tile(41, 1, -4, 30, 1, C.yellow);
  if (hi) {
    for (const [x, z] of [[44, -8], [50, -8]]) { b.plates(x, 1, z, 4, 3, C.tan); for (let i = 0; i < 2; i++) b.brick(x + i * 2, 2, z, 2, 2, pick([C.blue, C.yellow, GREEN]), { h: 4 }); }
    b.fill(56, 1, -8, 3, 1, 2, C.darkGray, { kind: 'plate' }); b.brick(56, 2, -8, 3, 2, GREEN, { h: 3 });
    b.print(41, 6, -9, 4.6, 3, (g, W, H) => {
      g.fillStyle = '#F4F6F2'; g.fillRect(0, 0, W, H); g.fillStyle = GREEN_D; g.fillRect(0, 0, W, H * .2);
      g.fillStyle = '#fff'; g.font = `800 ${H * .13}px Inter, Arial`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('TODAY ON THE FLOOR', W * .05, H * .1);
      const L = ['Stacking', 'GRN', 'PO', 'Bin audit'];
      L.forEach((t, i) => { const y = H * (.33 + i * .17); g.fillStyle = '#2A3036'; g.font = `700 ${H * .11}px Inter, Arial`; g.fillText(t, W * .2, y); g.strokeStyle = '#2E8B2E'; g.lineWidth = H * .025; g.beginPath(); g.moveTo(W * .06, y); g.lineTo(W * .09, y + H * .04); g.lineTo(W * .14, y - H * .05); g.stroke(); });
    }, { face: 'e', px: 72 });
  }
  // inward pallets: incoming crates (source) and the stack Pratham and a colleague build (dest)
  b.plates(67, 1, -13, 4, 2, C.tan); b.plates(67, 2, -13, 4, 2, C.nougat, { studs: false });
  b.plates(62, 1, -9, 4, 2, C.tan); b.plates(62, 2, -9, 4, 2, C.nougat, { studs: false });

  /* ---------------------------------------------------------------- yard ground details, fence and gate */
  for (let x = 74; x < 86; x += 3) b.tile(x, 1, -13.5, 2, 1, C.yellow);
  for (let z = -24; z < 12; z++) { if (z >= -14 && z < -3) continue; if (z % 3 === 0) b.round(85, 1, z, C.darkGray, { h: 5, studs: false }); }
  b.plates(85, 6, -24, 1, 10, C.yellow); b.plates(85, 6, -3, 1, 15, C.yellow);
  if (hi) for (const z of [-15]) { for (let y = 6; y < 24; y += 3) b.round(85, y, z, C.darkGray, { h: 3, studs: false }); b.plate(84, 24, z, 2, 1, C.darkGray); b.round(84, 23, z, C.tYellow, { h: 1, mat: 'glow', studs: false }); }
  // rider pick-up table by the dock
  // (the rider's bag comes out of the dark store in his hands)

  /* ---------------------------------------------------------------- the returns cage and the tracked RTV pallet */
  // cage x 77..84, z -1..7: silver posts, yellow top rail, open on the west where Pratham works
  const post = (x, z) => b.round(x, 1, z, C.silver, { h: 9, mat: 'metal', studs: false });
  for (let x = 77; x < 84; x += low ? 2 : 1) post(x, -1);
  post(77, 6); post(83, 6);
  for (let z = 0; z < 6; z += low ? 2 : 1) post(83, z);
  post(77, 1); post(77, 4);
  b.plates(77, 10, -1, 7, 1, C.yellow, { studs: false }); b.plates(83, 10, 0, 1, 6, C.yellow, { studs: false });
  sign(77.6, 11, -.98, 5.8, 1.3, 'RETURNS', { face: 's', bg: C.yellow, fg: C.black, size: .6 });
  b.tiles(78, 1, 0, 5, 6, C.lightGray);
  // tracked pallet (south-west of the cage) and its sign, which lights when the first crate is tagged
  b.plates(72, 1, 8, 4, 4, C.tan); b.plates(72, 2, 8, 4, 4, C.nougat, { studs: false });
  b.plates(72, 1, 12, 4, 1, C.darkGray, { studs: false });
  let palletOn = 0, palletDrawn = -1;
  const pSign = b.print(72.2, 2, 12.5, 3.6, 1.1, (g, W, H) => {
    g.fillStyle = palletOn ? '#1F7A2E' : '#3A4248'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; g.font = `800 ${H * .34}px Inter, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(palletOn ? 'RTV · TRACKED' : 'RTV', W / 2, H * .52);
  }, { face: 's', glow: true });

  /* ---------------------------------------------------------------- the live dashboard (22 cities) */
  let dots = 0, rtvOn = 0, dashDrawn = -1;
  const lon = v => (v - 67.5) / 29, lat = v => 1 - (v - 7.5) / 28.5;
  const drawDash = (g, W, H) => {
    g.fillStyle = '#0A1A26'; g.fillRect(0, 0, W, H);
    g.fillStyle = GREEN; g.fillRect(0, 0, W, H * .12);
    g.fillStyle = '#fff'; g.font = `800 ${H * .075}px Inter, Arial`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('WRITE-OFF  ·  22 CITIES', W * .025, H * .062);
    g.textAlign = 'right'; g.fillText(dots >= 22 ? '● LIVE, SAME DAY' : '● 2-DAY LAG', W * .975, H * .062);
    const mx = W * .03, my = H * .17, mw = H * .78 * .98, mh = H * .78;
    g.beginPath(); INDIA.forEach(([a, c], i) => { const px = mx + lon(a) * mw, py = my + lat(c) * mh; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath();
    g.fillStyle = '#163548'; g.fill(); g.strokeStyle = '#2E6A86'; g.lineWidth = 3; g.stroke();
    CITY.forEach(([a, c], i) => {
      const px = mx + lon(a) * mw, py = my + lat(c) * mh, on = i < dots;
      if (on) { g.fillStyle = 'rgba(140,240,90,.3)'; g.beginPath(); g.arc(px, py, H * .04, 0, 7); g.fill(); }
      g.fillStyle = on ? '#9BF05A' : '#4A5A64'; g.beginPath(); g.arc(px, py, H * .018, 0, 7); g.fill();
    });
    const rx = W * .5, rw = W * .46;
    g.fillStyle = '#C8DCE6'; g.textAlign = 'left'; g.font = `800 ${H * .085}px Inter, Arial`;
    g.fillText(`${dots} / 22 cities`, rx, H * .23);
    g.strokeStyle = '#2A4A5A'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(rx, H * (.34 + i * .09)); g.lineTo(rx + rw, H * (.34 + i * .09)); g.stroke(); }
    const n = Math.max(1, Math.round(dots / 2.2));
    g.strokeStyle = '#8EE35A'; g.lineWidth = 5; g.beginPath();
    for (let i = 0; i <= n; i++) { const v = 1.21 - (1.21 - .88) * (i / 10) + Math.sin(i * 2.1) * .025; const px = rx + rw * i / 10, py = H * .34 + (1.25 - v) / .45 * H * .27; i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke();
    g.fillStyle = rtvOn ? '#1F7A2E' : '#7A1F1F'; g.fillRect(rx, H * .72, rw, H * .18);
    g.fillStyle = '#fff'; g.font = `800 ${H * .07}px Inter, Arial`; g.textAlign = 'center';
    g.fillText(rtvOn ? 'RETURNS: TRACKED DAILY' : 'RETURNS: NOT TRACKED', rx + rw / 2, H * .81);
  };
  b.fill(73, 14, -24, 12, 15, 1, C.black);
  for (const x of [74, 83]) for (let y = 0; y < 14; y += 3) b.brick(x, y, -24, 1, 1, C.darkGray, { studs: false });
  const dash = b.print(73.2, 14.3, -23, 11.6, 5.75, drawDash, { face: 's', glow: true, px: 90 });

  /* ---------------------------------------------------------------- vehicles: van, scooters */
  const WHEEL_G = new THREE.CylinderGeometry(.75, .75, .6, low ? 10 : 18); WHEEL_G.rotateX(Math.PI / 2);
  const WHEEL_M = new THREE.MeshStandardMaterial({ color: '#1a1c1e', roughness: .8 });
  const HUB_G = new THREE.CylinderGeometry(.36, .36, .64, 10); HUB_G.rotateX(Math.PI / 2);
  const HUB_M = new THREE.MeshStandardMaterial({ color: '#c8ccd2', roughness: .3, metalness: .6 });
  const wheel = (a, x, y, z, r = 1) => { const w = new THREE.Mesh(WHEEL_G, WHEEL_M); w.scale.set(r, r, 1); w.position.set(x, y, z); w.castShadow = true; a.mesh(w); const h = new THREE.Mesh(HUB_G, HUB_M); h.scale.set(r, r, 1); h.position.set(x, y, z); a.mesh(h); };
  const vA = ctx.assembly();
  vA.fill(0, 2, 0, 10, 1, 5, C.darkGray, { kind: 'plate' });
  vA.fill(0, 3, 0, 7, 12, 5, C.white);
  vA.wall(0, 3, 0, 7, 'x', 1, GREEN); vA.wall(0, 3, 4, 7, 'x', 1, GREEN);
  vA.fill(7, 3, 0, 3, 6, 5, C.white); vA.plates(7, 9, 0, 2, 5, C.white);
  vA.slope(9, 9, 0, 5, 'e', C.tLightBlue, { mat: 'trans' });
  vA.brick(7, 9, 0, 1, 5, C.white, { h: 3, studs: false }); vA.brick(7, 12, 0, 1, 5, C.white, { h: 3 });
  vA.tiles(0, 15, 0, 7, 5, GREEN);
  vA.brick(9, 5, 0, 1, 1, C.tYellow, { h: 1, mat: 'trans', studs: false }); vA.brick(9, 5, 4, 1, 1, C.tYellow, { h: 1, mat: 'trans', studs: false });
  for (const f of ['s', 'n']) vA.print(.5, 7, f === 's' ? 5 : 0, 6, 1.4, (g, W, H) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#2F3640'; g.font = `800 ${H * .5}px Inter, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Fresh delivery', W / 2, H * .55); }, { face: f });
  for (const z of [-.3, 5.3]) { wheel(vA, 2, .75, z); wheel(vA, 8, .75, z); }
  const van = vA.finish(); van.position.set(73, 0, -20.1); group.add(van);
  // scooter: local +x is forward; delivery box at the back
  const sA = ctx.assembly();
  sA.plate(0, 2, 0, 4, 1, C.black); sA.brick(0, 3, 0, 1, 1, GREEN, { h: 2 }); sA.plate(0, 5, 0, 2, 1, C.black);
  sA.brick(3, 3, 0, 1, 1, GREEN, { h: 3, studs: false }); sA.brick(3, 6, 0, 1, 1, GREEN, { h: 3, studs: false });
  sA.plate(3, 9, -1, 1, 3, C.black, { studs: false });
  sA.brick(-1, 6, -.5, 2, 2, GREEN, { h: 6 }); sA.tile(-1, 12, -.5, 2, 2, C.white);
  sA.brick(3.6, 7, .25, .5, .5, C.tYellow, { h: 1, mat: 'trans', studs: false });
  wheel(sA, .4, .6, .5, .8); wheel(sA, 3.6, .6, .5, .8);
  const rider = sA.finish(); rider.position.set(74.5, .4, -12.6); group.add(rider);
  const parked = [];
  for (let i = 0; i < (low ? 1 : 2); i++) { const s = rider.clone(); s.position.set(79.6, .4, -12.8 + i * 2.4); group.add(s); parked.push(s); }
  if (false) for (let i = 0; i < 2; i++) { b.brick(76 + i * 4, 1, -3.4, 1, 1, C.white, { h: 9, studs: false }); b.tile(76 + i * 4, 10, -3.4, 1, 1, GREEN); b.print(76 + i * 4, 6, -2.4, 1, .5, (g, W, H) => { g.fillStyle = '#0a1a26'; g.fillRect(0, 0, W, H); g.fillStyle = '#8EE35A'; g.fillRect(W * .15, H * .3, W * .7 * (.5 + .3 * i), H * .4); }, { face: 's', glow: true }); }
  // the delivery bag the rider loads
  const bagA = ctx.assembly(); bagA.brick(0, 0, 0, 1, 1, C.tan, { h: 3, studs: false }); bagA.plate(0, 3, .3, 1, .4, GREEN_D, { studs: false });
  const bag = bagA.finish(); bag.traverse(o => { if (o.isMesh) o.geometry.translate(-.5, 0, -.5); }); group.add(bag);

  /* ---------------------------------------------------------------- crates (instanced): inward produce crates + return crates */
  const instOf = (a, N, ox, oz) => { const g = a.finish(), out = []; g.traverse(o => { if (o.isMesh) { o.geometry.translate(ox, 0, oz); const im = new THREE.InstancedMesh(o.geometry, o.material, N); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; group.add(im); out.push(im); } }); return out; };
  const dummy2 = new THREE.Object3D();
  const putI = (ims, i, x, y, z, s, ry, rz) => { dummy2.position.set(x, y, z); dummy2.rotation.set(0, ry, rz); dummy2.scale.setScalar(s); dummy2.updateMatrix(); for (const im of ims) im.setMatrixAt(i, dummy2.matrix); };
  const inA = ctx.assembly();
  inA.brick(0, 0, 0, 2, 2, GREEN, { h: 3, studs: false });
  inA.round(0, 3, 0, C.red, { h: 1 }); inA.round(1, 3, 0, C.orange, { h: 1 }); inA.round(0, 3, 1, C.lime, { h: 1 }); inA.round(1, 3, 1, C.red, { h: 1 });
  const NIN = 7, INC = instOf(inA, NIN, -1, -1);
  const rtA = ctx.assembly(); rtA.brick(0, 0, 0, 2, 2, C.white, { h: 3, studs: false }); rtA.tile(0, 3, 0, 2, 2, C.lightGray);
  const NRT = 12, RTC = instOf(rtA, NRT, -1, -1);
  const RTCOL = [C.azure, C.blue, C.yellow, C.white, C.azure, C.red, C.blue, C.orange, C.azure, C.yellow, C.white, C.blue];
  for (let i = 0; i < NRT; i++) { tc.set(RTCOL[i]); RTC.forEach(im => im.setColorAt(i, tc)); }
  const rtTag = new THREE.InstancedMesh(new THREE.BoxGeometry(.9, .12, .5), new THREE.MeshBasicMaterial({ color: '#40FF60', toneMapped: false }), NRT);
  rtTag.frustumCulled = false; group.add(rtTag);
  // the jumbled pile in the cage (11 crates; the 12th is carried in by a colleague) and the neat pallet slots
  const PILE = [[79.2, 0, 1.4, .2], [81.4, 0, 1.2, -.15], [79, 0, 3.6, -.25], [81.5, 0, 3.7, .3], [80.2, 0, 5.2, .1],
    [80.3, 1, 2.3, -.35], [81.6, 1, 4.2, .2], [79.3, 1, 4.5, .45], [80.6, 2, 3.2, -.1], [81.2, 2, 1.9, .55], [79.7, 3, 3.6, .3], [80.9, 3, 2.6, -.4]];
  const SLOT = i => [73 + (i % 2) * 2, Math.floor(i / 4), 9 + (Math.floor(i / 2) % 2) * 2];
  const pileY = l => PH * 2 + l * 1.18;
  // shot-3 scan beam from the tablet to the crate
  const beamM = new THREE.MeshBasicMaterial({ color: '#7CFF6A', toneMapped: false, transparent: true, opacity: .8 });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, 1), beamM); beam.visible = false; group.add(beam);
  const tablet = new THREE.Mesh(new THREE.BoxGeometry(.9, .6, .08), new THREE.MeshBasicMaterial({ color: '#9EF0FF', toneMapped: false })); tablet.visible = false; group.add(tablet);
  const BT = new THREE.Vector3();

  /* ---------------------------------------------------------------- forecourt: fruit crates, trolleys, lamps */
  for (const [x0, x1] of [[42, 50], [62, 70]]) for (let x = x0; x < x1; x += 2) {
    const tier = ((x - x0) / 2) % 2;
    b.fill(x, 1, 13, 2, 3, 3, C.reddishBrown); b.plates(x, 4, 13, 2, 3, C.brown);
    if (tier) b.fill(x, 5, 13, 2, 2, 1, C.reddishBrown, { kind: 'plate' });
    const k = [0, 3, 2, 1, 8, 0, 3, 2][(x - 42) / 2 % 8];
    for (let a = 0; a < 2; a++) for (let c = 0; c < 3; c++) { if (tier && c === 0) continue; (x % 6 === 4) ? greens(x + a, 5, 13 + c) : product(x + a, 5, 13 + c, k); }
    if (hi) sign(x + .1, 1, 16, 1.8, .55, ['₹', 'FRESH', 'DAILY', 'NEW'][(x / 2) % 4], { bg: C.white, fg: GREEN_D, size: .62 });
  }
  const tA = ctx.assembly();
  tA.plate(0, 1, 0, 3, 2, C.silver, { mat: 'metal' });
  for (const [x, z] of [[0, 0], [0, 1], [2, 0], [2, 1]]) tA.brick(x, 2, z, 1, 1, C.tClear, { h: 3, mat: 'trans', studs: false });
  tA.plate(0, 5, 0, 3, 2, GREEN, { studs: false }); tA.brick(-1, 3, 0, 1, 2, C.silver, { h: 4, mat: 'metal', studs: false });
  tA.round(0, 0, 0, C.black, { h: 1, studs: false }); tA.round(2, 0, 1, C.black, { h: 1, studs: false });
  const trolley = tA.finish(); trolley.traverse(o => { if (o.isMesh) o.geometry.translate(-1.5, 0, -1); });
  const pushT = trolley.clone(); group.add(pushT);
  if (hi) {
    for (const x of [39, 74, 47]) { for (let y = 1; y < 22; y += 3) b.round(x, y, 18, C.darkGray, { h: 3, studs: false }); b.plate(x - 1, 22, 17, 3, 3, C.darkGray, { studs: false }); b.round(x, 23, 18, C.tYellow, { h: 2, mat: 'glow', studs: false }); }
    for (const x of [52, 55, 58]) b.round(x, 1, 19, C.yellow, { h: 4 });
    b.brick(64, 1, 18.2, 1, 1, C.darkGray, { h: 2, studs: false }); b.brick(67, 1, 18.2, 1, 1, C.darkGray, { h: 2, studs: false }); b.plate(63.5, 3, 18, 5, 1, C.reddishBrown); b.brick(63.5, 4, 18.9, 5, .4, C.reddishBrown, { h: 3, studs: false });
  }

  /* ---------------------------------------------------------------- figures */
  const F = [];
  const fig = o => { const f = crowd.add(o); if (f) F.push(f); return f; };
  const FY = PH;
  const VEST = { shirt: C.white, vest: GREEN, pants: C.darkBlue };
  // Pratham in shirt sleeves: white shirt, orange tie, no jacket
  const hero = ctx.hero({ x: 70, y: FY, z: -9.6, ry: Math.PI, pose: 'idle', shirt: C.white, pants: '#2B2F36' }); if (hero) F.push(hero);
  const mate = fig(Object.assign({ x: 68, y: FY, z: -9.6, ry: Math.PI, pose: 'idle', hair: 'cap', hatColor: GREEN }, VEST));
  const docker = fig({ x: 72.3, y: FY, z: -13.6, ry: .9, pose: 'type', stand: true, shirt: C.darkGray, vest: C.orange, hair: 'helmet', hatColor: C.yellow });
  const riderF = fig({ x: 74, y: FY, z: -7.2, ry: Math.PI, pose: 'idle', shirt: GREEN, pants: C.darkGray, hair: 'helmet', hatColor: GREEN });
  const staff = fig(Object.assign({ x: 50.2, y: FY, z: 4.8, ry: Math.PI / 2, pose: 'idle', hair: 'bun' }, VEST));
  const picker = low ? null : fig(Object.assign({ x: 52, y: FY, z: -5, ry: Math.PI / 2, pose: 'carry', moving: true, hair: 'short' }, VEST));
  fig({ x: 66, y: FY, z: 7.5, ry: -Math.PI / 2, pose: 'type', stand: true, shirt: GREEN, hair: 'bun' });
  if (hi) fig({ x: 70, y: FY, z: 7.5, ry: -Math.PI / 2, pose: 'type', stand: true, shirt: GREEN, hair: 'short' });
  const shopIn = [
    fig({ x: 64, y: FY, z: 11, ry: Math.PI, pose: 'idle', hair: 'long', shirt: C.magenta }),
    fig({ x: 45.8, y: FY, z: 2.5, ry: -Math.PI / 2, pose: 'point', hair: 'short', shirt: C.yellow }),
    hi ? fig({ x: 46, y: FY, z: 10, ry: Math.PI, pose: 'carry', hair: 'long', shirt: C.azure }) : null,
  ];
  const walkers = low ? [] : [
    fig({ x: 44, y: FY, z: 17, pose: 'walk', shirt: C.red, hair: 'long', speed: 1 }),
    fig({ x: 56, y: FY, z: 15.5, pose: 'walk', shirt: C.blue, hair: 'short', speed: 1.1 }),
    fig({ x: 70, y: FY, z: 18.5, pose: 'walk', shirt: C.orange, hair: 'bun', speed: .9 }),
  ];
  const pusher = fig({ x: 54, y: FY, z: 15, ry: 0, pose: 'carry', moving: true, shirt: C.coral, hair: 'short' });
  // the team for the last shot (reuses floor people)
  const TEAM = [[mate, 75.4, -13.2, 2.75], [docker, 77.8, -12.4, 3.0], [staff, 80.4, -12.8, -3.0], [picker, 82, -13.2, -2.7]];

  const clickables = [{ object: van, onClick() { sfx && sfx.play('horn'); vanBump = 1; } }];
  let vanBump = 0;

  /* ---------------------------------------------------------------- shots */
  const beats = [
    { cam: { pos: [91, 7, -7.5], look: [67.2, 3, -7.4], fov: 30, aperture: .0012 }, mood: 'morning', hold: 7.5,
      title: { kicker: 'BigBasket · summer 2026', big: 'Day one on the floor.', small: 'Stacking, GRN and bin audits, firsthand' } },
    { cam: { pos: [60.5, 8.6, 20.5], look: [56, 4.6, 3.5], fov: 32, aperture: .0014 }, mood: 'day', hold: 8,
      title: { big: 'First to expire, first out.', small: 'Write-off 1.21% → 0.88% of sales' } },
    { cam: { pos: [86, 12.5, 28], look: [78, 3.4, 4.5], fov: 32, aperture: .0012 }, mood: 'day', hold: 8,
      title: { big: 'The leak nobody tracked.', small: 'Return-to-vendor loss down 60%' } },
    { cam: { pos: [75, 13.5, 3], look: [80, 6.2, -18], fov: 38, aperture: .0009 }, mood: 'dusk', hold: 8,
      title: { big: '22 cities, every day.', small: '~₹20 L of losses stopped' } },
  ];

  /* ---------------------------------------------------------------- shot timelines (pure functions of time since the shot began) */
  // shot 1: two carriers move crates from the inward pallet to the stack
  const SRC = s => [68 + (s % 2) * 2, PH * 3 + Math.floor(s / 2) * 1.2, -12];
  const DST = k => [63 + (k % 2) * 2, PH * 3 + Math.floor(k / 2) * 1.2, -8];
  const PICK = [[70, -9.6], [68, -9.6]], DROP = [[65, -5.4], [63, -5.4]];
  const TRIP = 3.9, T0 = .4, OFF = 1.95;
  const carrierAt = (f, c, S, stopWave) => {
    if (!f) return;
    const u = S - (T0 + c * OFF), P = PICK[c], D = DROP[c];
    f.y = FY;
    if (u < 0) { f.x = P[0]; f.z = P[1]; f.ry = Math.PI; f.pose = 'idle'; return; }
    const n = Math.min(2, Math.floor(u / TRIP)), v = u - n * TRIP;
    if (v < .3) { f.x = P[0]; f.z = P[1]; f.ry = Math.PI; f.pose = 'carry'; f.moving = false; }
    else if (v < 2.0) { const k = (v - .3) / 1.7; f.x = P[0] + (D[0] - P[0]) * k; f.z = P[1] + (D[1] - P[1]) * k; f.ry = Math.atan2(D[0] - P[0], D[1] - P[1]); f.pose = 'carry'; f.moving = true; }
    else if (v < 2.3) { f.x = D[0]; f.z = D[1]; f.ry = Math.PI; f.pose = 'carry'; f.moving = false; }
    else if (n === 2 || (stopWave && S > 6.6)) { f.x = D[0]; f.z = D[1]; f.ry = .9; f.pose = stopWave ? 'wave' : 'idle'; }
    else { const k = (v - 2.3) / 1.6; f.x = D[0] + (P[0] - D[0]) * k; f.z = D[1] + (P[1] - D[1]) * k; f.ry = Math.atan2(P[0] - D[0], P[1] - D[1]); f.pose = 'walk'; }
  };
  const handX = f => f.x + Math.sin(f.ry) * 1.25, handZ = f => f.z + Math.cos(f.ry) * 1.25;
  function shot1(S) {
    const heroStop = hero && S > 6.6;     // Pratham finishes his second trip and waves at the camera
    for (let j = 0; j < 6; j++) {
      const c = j % 2, n = j >> 1, u = S - (T0 + c * OFF + n * TRIP), f = c ? mate : hero;
      const s0 = SRC(5 - j), d0 = DST(j + 1);
      if (u < 0 || !f || (c === 0 && heroStop && n === 2)) { putI(INC, j, s0[0], s0[1], s0[2], 1, 0, 0); continue; }
      if (u < .3) { const k = u / .3, hx = PICK[c][0], hz = PICK[c][1] - 1.25; putI(INC, j, s0[0] + (hx - s0[0]) * k, s0[1] + (FY + 2.1 - s0[1]) * k + Math.sin(k * Math.PI) * .4, s0[2] + (hz - s0[2]) * k, 1, 0, 0); }
      else if (u < 2.0) putI(INC, j, handX(f), FY + 2.1, handZ(f), 1, f.ry, 0);
      else if (u < 2.3) { const k = (u - 2.0) / .3, hx = DROP[c][0], hz = DROP[c][1] - 1.25; putI(INC, j, hx + (d0[0] - hx) * k, FY + 2.1 + (d0[1] - FY - 2.1) * k + Math.sin(k * Math.PI) * .5, hz + (d0[2] - hz) * k, 1, 0, 0); }
      else putI(INC, j, d0[0], d0[1], d0[2], 1, 0, 0);
    }
    const dd = DST(0); putI(INC, 6, dd[0], dd[1], dd[2], 1, 0, 0);
    for (const im of INC) im.instanceMatrix.needsUpdate = true;
    carrierAt(hero, 0, heroStop ? Math.min(S, 6.6) : S, false);
    if (heroStop && hero) { hero.ry = .9; hero.pose = 'wave'; }
    carrierAt(mate, 1, S, false);
    // the rider picks up a bag, loads the box, rides out through the gate
    if (riderF) {
      const RX = 74.5, RZ = -12.6;
      bag.visible = true; rider.visible = true; rider.rotation.y = 0;
      if (S < 1.5) {
        riderF.parent = null; riderF.y = FY;
        if (S < .6) { const k = S / .6; riderF.x = 74.5; riderF.z = -14.4; riderF.ry = 0; riderF.pose = 'carry'; riderF.moving = false; bag.position.set(74.5, FY + 2.2 + Math.sin(k * Math.PI) * 2.2 + k * 2.4, -13.15 + k * .75); }
        else { const k = clamp01((S - .6) / .6); bag.position.set(78.5, -5, -5); riderF.x = 74.5 + 1.4 * k; riderF.z = -14.4 + 1.1 * k; riderF.ry = Math.PI / 2; riderF.pose = k < 1 ? 'walk' : 'idle'; }
        rider.position.set(RX, .4, RZ);
      } else {
        bag.position.set(78.5, -5, -5);
        const u = S - 1.5, x = RX + (u < 1.2 ? 2.2 * u * u : 3.168 + 5.28 * (u - 1.2));
        rider.position.set(x, .4, RZ); rider.visible = x < 99;
        riderF.parent = rider; riderF.x = 1.4; riderF.y = 2.2; riderF.z = .5; riderF.ry = Math.PI / 2; riderF.pose = 'sit'; riderF.visible = x < 99;
      }
    }
    if (docker) { docker.parent = null; docker.x = 72.3; docker.z = -16.2; docker.ry = Math.floor(S / 2.5) % 2 ? .4 : 1.2; docker.pose = 'type'; docker.stand = true; }
    if (staff) { staff.x = 50.2; staff.z = 4.8; staff.ry = Math.PI / 2; staff.pose = 'idle'; }
  }

  // shot 2: two expired items slide into the waste bin, then Pratham walks the shelf putting the nearest dates in front
  const REDI = [2, 5], DROPT = [.5, 1.9], SH0 = 3.7, SHJ = .42;
  function shot2(S) {
    let fill = .45;
    for (let r = 0; r < 2; r++) fill += .13 * sm((S - DROPT[r] - 1.55) / .3);
    const kc = sm((S - 3.4) / .8);
    chute.position.y = 4.0 - kc * 4.6;
    for (let i = 0; i < 8; i++) {
      const j = 7 - i, p = sm((S - SH0 - j * SHJ) / .45), r = REDI.indexOf(i);
      if (r >= 0) {
        const u = S - DROPT[r];
        if (u < 0) { setItem(i, slotX(i), SY, BZ, 1, 0); }
        else if (u < .5) { const k = u / .5; setItem(i, slotX(i), SY + Math.sin(k * Math.PI) * 1.0, BZ + k * 1.7, 1, 0); }
        else if (u < 1.4) { const k = (u - .5) / .9, d = .2 + k * 3.8; setItem(i, slotX(i), 4.45 - Math.sin(CH_A) * d, 3.0 + Math.cos(CH_A) * d, 1, k * 2.4); }
        else if (u < 1.7) { const k = (u - 1.4) / .3, top = -2.4 + fill * 4.3 + 1.6; setItem(i, slotX(i), 3.0 + (top - 3.0) * k, 6.6 + 1.2 * k, 1 - k * .5, 2.4 + k); }
        else setItem(i, slotX(i), SY, BZ, .001, 0);
        setTag(i, TAG.red);
        setItem(8 + i, slotX(i), SY, FZ, 1, 0); setTag(8 + i, TAG.green);
        continue;
      }
      setItem(i, slotX(i), SY + Math.sin(p * Math.PI) * 1.05, BZ + p, 1, 0); setTag(i, TAG.amber);
      setItem(8 + i, slotX(i), SY + Math.sin(p * Math.PI) * .25, FZ - p, 1, 0); setTag(8 + i, TAG.green);
    }
    pile.position.y = -2.4 + fill * 4.3;
    gaugeV = 1.21 - (1.21 - .88) * sm((S - 4.2) / 3.4);
    if (hero) {
      hero.parent = null; hero.y = FY;
      const w = clamp01((S - SH0 + .2) / (7 * SHJ + .5));
      if (S < SH0 - .5) { hero.x = 60.2; hero.z = 4.5; hero.ry = -1.9; hero.pose = S < 2.6 ? 'point' : 'idle'; }
      else if (w < 1) { hero.x = 60.2 - w * 7.2; hero.z = 4.5; hero.ry = -Math.PI / 2 - .35; hero.pose = 'carry'; hero.moving = true; }
      else { hero.x = 53; hero.z = 4.6; hero.ry = .55; hero.pose = S > 7 ? 'talk' : 'idle'; }
    }
    if (staff) { staff.x = 51.6; staff.z = 4.8; staff.ry = Math.PI / 2 - .3; staff.pose = S < 2.8 ? 'point' : S > 6.6 ? 'clap' : 'idle'; }
  }
  function shelfAfter() {
    for (let i = 0; i < 8; i++) {
      const red = REDI.indexOf(i) >= 0;
      setItem(i, slotX(i), SY, red ? BZ : FZ, red ? .001 : 1, 0); setTag(i, red ? TAG.red : TAG.amber);
      setItem(8 + i, slotX(i), SY, red ? FZ : BZ, 1, 0); setTag(8 + i, TAG.green);
    }
    chute.position.y = -.6; pile.position.y = -2.4 + .71 * 4.3; gaugeV = .88;
  }
  function shelfBefore() {
    for (let i = 0; i < 8; i++) { setItem(i, slotX(i), SY, BZ, 1, 0); setTag(i, REDI.indexOf(i) >= 0 ? TAG.red : TAG.amber); setItem(8 + i, slotX(i), SY, FZ, 1, 0); setTag(8 + i, TAG.green); }
    chute.position.y = 4.0; pile.position.y = -2.4 + .45 * 4.3; gaugeV = 1.21;
  }

  // shot 3: a colleague adds one more crate to the untracked pile; Pratham tags each crate and it moves to the tracked pallet
  const SC0 = 2.1, SCJ = .48, NPILE = 11;
  const pileAt = (i) => PILE[i];
  function shot3(S) {
    let lastScan = -1;
    for (let i = 0; i < NRT; i++) {
      const order = NRT - 1 - i, ts = SC0 + order * SCJ, u = S - ts, pp = pileAt(i), sl = SLOT(order);
      const px = pp[0], py = pileY(pp[1]), pz = pp[2], pr = pp[3];
      let x = px, y = py, z = pz, ry = pr, show = 1;
      if (i === NPILE) {        // the crate carried in by the colleague
        if (S < 1.3) { x = docker ? handX(docker) : px; y = FY + 2.1; z = docker ? handZ(docker) : pz; ry = docker ? docker.ry : 0; }
        else if (S < 1.75) { const k = (S - 1.3) / .45, hx = 80.9, hz = -1.95; x = hx + (px - hx) * k; y = FY + 2.1 + (py - FY - 2.1) * k + Math.sin(k * Math.PI) * 3.0; z = hz + (pz - hz) * k; ry = pr * k; }
      }
      let tagged = 0;
      if (u >= 0) {
        tagged = 1; lastScan = i;
        if (u >= .25) {
          const k = sm((u - .25) / .7);
          const tx = sl[0], ty = PH * 3 + sl[1] * 1.2, tz = sl[2];
          x = px + (tx - px) * k; y = py + (ty - py) * k + Math.sin(k * Math.PI) * 3.2; z = pz + (tz - pz) * k; ry = pr * (1 - k);
        }
      }
      putI(RTC, i, x, y, z, show, ry, 0);
      dummy2.position.set(x, y + 1.25, z + .55); dummy2.rotation.set(0, ry, 0); dummy2.scale.setScalar(tagged ? 1 : .001); dummy2.updateMatrix(); rtTag.setMatrixAt(i, dummy2.matrix);
    }
    for (const im of RTC) im.instanceMatrix.needsUpdate = true; rtTag.instanceMatrix.needsUpdate = true;
    // Pratham walks in and scans
    if (hero) {
      hero.parent = null; hero.y = FY;
      if (S < 1.4) { const k = S / 1.4; hero.x = 78 - 2.6 * k; hero.z = 11 - 6 * k; hero.ry = -2.73; hero.pose = 'walk'; hero.stand = false; tablet.visible = false; }
      else { hero.x = 75.4; hero.z = 5; hero.ry = 1.35; hero.pose = 'type'; hero.stand = true; tablet.visible = true; }
      if (tablet.visible) { tablet.position.set(hero.x + Math.sin(hero.ry) * 1.15, FY + 3.0, hero.z + Math.cos(hero.ry) * 1.15); tablet.rotation.set(-.5, hero.ry, 0, 'YXZ'); }
    }
    // the scan beam: on for the first quarter second of each tag
    const ui = lastScan >= 0 ? S - (SC0 + (NRT - 1 - lastScan) * SCJ) : 9;
    if (hero && ui < .25) {
      const pp = pileAt(lastScan); BT.set(pp[0], pileY(pp[1]) + 1.2, pp[2]);
      beam.visible = true; beam.position.copy(tablet.position).add(BT).multiplyScalar(.5); beam.lookAt(BT); beam.scale.set(1, 1, tablet.position.distanceTo(BT));
    } else beam.visible = false;
    if (docker) {
      docker.parent = null; docker.y = FY; docker.stand = false;
      if (S < 1.3) { const k = S / 1.3; docker.x = 80.9; docker.z = -6.4 + 3.2 * k; docker.ry = 0; docker.pose = 'carry'; docker.moving = true; }
      else { docker.x = 80.9; docker.z = -3.2; docker.ry = S < 2.4 ? 0 : -.5; docker.pose = S < 2.4 ? 'idle' : S > 6 ? 'clap' : 'idle'; }
    }
    const np = S > SC0 ? 1 : 0;
    if (np !== palletOn) { palletOn = np; pSign.userData.redraw(); }
  }
  function returnsState(done) {
    for (let i = 0; i < NRT; i++) {
      const order = NRT - 1 - i, pp = pileAt(i), sl = SLOT(order);
      if (done) putI(RTC, i, sl[0], PH * 3 + sl[1] * 1.2, sl[2], 1, 0, 0); else putI(RTC, i, pp[0], pileY(pp[1]), pp[2], i === NPILE ? .001 : 1, pp[3], 0);
      dummy2.position.set(sl[0], PH * 3 + sl[1] * 1.2 + 1.25, sl[2] + .55); dummy2.rotation.set(0, 0, 0); dummy2.scale.setScalar(done ? 1 : .001); dummy2.updateMatrix(); rtTag.setMatrixAt(i, dummy2.matrix);
    }
    for (const im of RTC) im.instanceMatrix.needsUpdate = true; rtTag.instanceMatrix.needsUpdate = true;
    beam.visible = false; tablet.visible = false;
    if ((done ? 1 : 0) !== palletOn) { palletOn = done ? 1 : 0; pSign.userData.redraw(); }
  }

  // shot 4: the dashboard lights city by city while the team watches and Pratham explains
  function shot4(S) {
    for (let q = 0; q < TEAM.length; q++) {
      const e = TEAM[q], f = e[0], ry = e[3];
      if (!f) continue;
      f.parent = null; f.x = e[1]; f.z = e[2]; f.y = FY; f.ry = ry; f.stand = false; f.moving = false;
      f.pose = S > 6.4 ? (f === docker || f === picker ? 'cheer' : 'clap') : 'idle';
    }
    if (hero) {
      hero.parent = null; hero.x = 84.2; hero.z = -19.6; hero.y = FY;
      const toScreen = Math.floor(S / 1.8) % 2 === 1 && S < 6.4;
      hero.ry = toScreen ? -2.3 : -.74; hero.pose = toScreen ? 'point' : S > 6.4 ? 'wave' : 'talk';
    }
  }

  /* ---------------------------------------------------------------- update */
  let mode = 0, chimed = -1;
  function update(dt, t, s) {
    if (!s.here) return;
    if (s.beat >= 0) mode = s.beat;
    const S = s.beat >= 0 ? s.since : 99;
    const T = Math.floor(t * 12) / 12, ST = Math.floor(S * 12) / 12;
    van.visible = mode !== 3;
    for (const p of parked) p.visible = mode === 1 || mode === 2;
    if (mode !== 0) { rider.visible = false; bag.visible = false; if (riderF) riderF.visible = false; }
    else if (riderF) riderF.visible = true;

    if (mode === 0) { shot1(ST); shelfBefore(); returnsState(false); }
    else if (mode === 1) { shot2(ST); returnsState(false); }
    else if (mode === 2) { shelfAfter(); shot3(ST); }
    else { shelfAfter(); returnsState(true); shot4(ST); }
    if (mode !== 0) { for (let j = 0; j < 7; j++) { const d = DST(j); putI(INC, j, d[0], d[1], d[2], 1, 0, 0); } for (const im of INC) im.instanceMatrix.needsUpdate = true; }
    if (mode === 1 || mode === 2) { if (docker && mode === 1) { docker.parent = null; docker.x = 72.4; docker.z = -13.4; docker.pose = 'type'; docker.stand = true; } if (mate) { mate.x = 63; mate.z = -5.4; mate.ry = .9; mate.pose = 'idle'; } if (staff && mode === 2) { staff.x = 50.2; staff.z = 4.8; staff.ry = Math.PI / 2; staff.pose = 'idle'; } }
    flush();
    if (Math.abs(gaugeV - gaugeDrawn) > .004) { gaugeDrawn = gaugeV; gauge.userData.redraw(); }

    // dashboard: dots light one by one in shot 4; returns go green once the cage is cleared
    const nd = mode === 3 ? Math.max(0, Math.min(22, Math.floor((ST - .8) / .25) + 1)) : 0;
    const nr = mode === 3 || (mode === 2 && ST > SC0 + NRT * SCJ) ? 1 : 0;
    if (nd !== dots || nr !== rtvOn || dashDrawn < 0) { dots = nd; rtvOn = nr; dashDrawn = 1; dash.userData.redraw(); }
    if (mode === 3 && nd === 22 && chimed !== 3) { chimed = 3; sfx && sfx.play('chime'); }
    if (mode === 2 && ST > SC0 && chimed !== 2) { chimed = 2; sfx && sfx.play('beep'); }
    if (mode !== 3 && mode !== 2) chimed = -1;

    /* --- life: shoppers, trolley, picker --- */
    walkers.forEach((f, i) => {
      if (!f) return; const L = 40, sp = 2.2 * f.speed, u = ((T * sp + i * 14) % (2 * L));
      const fw = u < L; f.x = 40 + (fw ? u : 2 * L - u); f.ry = fw ? Math.PI / 2 : -Math.PI / 2; f.z = [17, 15.8, 18.6][i];
    });
    if (pusher) {
      const L = 22, u = ((T * 1.6) % (2 * L)), fw = u < L, x = 50 + (fw ? u : 2 * L - u);
      pusher.x = x - (fw ? 2.4 : -2.4); pusher.z = 17.2; pusher.ry = fw ? Math.PI / 2 : -Math.PI / 2;
      pushT.position.set(x, .4, 17.2); pushT.rotation.y = fw ? 0 : Math.PI;
    }
    if (picker && mode !== 3) { const u = (T * 1.4) % 20, fw = u < 10; picker.parent = null; picker.x = 44 + (fw ? u : 20 - u) * 1.4; picker.z = -5.6; picker.ry = fw ? Math.PI / 2 : -Math.PI / 2; picker.pose = 'carry'; picker.moving = true; }
    shopIn.forEach((f, i) => { if (f && i === 2) { const u = (T * .8) % 12, fw = u < 6; f.z = 11 - (fw ? u : 12 - u) * .1; } });
    if (vanBump > 0) { vanBump = Math.max(0, vanBump - dt * 2.5); van.position.y = Math.abs(Math.sin(vanBump * 12)) * .15; }
  }

  // initial state so a still frame is right
  update(0, 0, { here: true, beat: 0, since: 3 });
  mode = 0;
  const pieces = b.stats().pieces - p0;
  console.log('[bb] pieces', pieces, 'figures', F.length);
  window.__bbStats = { pieces, figures: F.length };

  return { group, beats, update, clickables, onBeat(i) { sfx && sfx.play(i === 0 ? 'click' : 'snap'); } };
}
