/* dtu.js: Delhi Technological University (BA (Hons) Economics, graduated 2023). College life in five moments.
   The set: a red-brick academic block with a clock tower, a gateway arch on the road, a chai stall on the east lawn,
   a cricket pitch on the west lawn, the Rotaract club stage, and at the west end a brick mountain: Tungnath.
   Shot 1  morning  "First day."             An auto-rickshaw pulls up at the gate, Pratham (casual, orange backpack)
                                             climbs out, walks in and stops to look up at the clock tower; freshers
                                             with backpacks stream past, the clock strikes nine.
   Shot 2  day      "Chai between classes."  The friend group round a table at the chai stall, bikes parked beside them:
                                             a story told with big arms, laughter, steam off the kettle and the cups;
                                             a cricket ball rolls across from the lawn game with the bowler chasing it.
   Shot 3  morning  "First mountain."        The Tungnath trek: Pratham and four friends climb the winding stone trail
                                             in a line; he reaches the summit temple first and throws his arms up, the
                                             bell swings, prayer flags flutter, mist drifts; the friends arrive and cheer.
   Shot 4  night    "Our club, on stage."    Stage lights, a bouncing crowd, Pratham and the team lift the trophy, confetti.
   Shot 5  golden   "Class of 2023."         Graduates in gowns throw their caps in front of the tower; Pratham with family.
   One pool of figures is re-dressed and re-cast for each shot (the switch happens mid-flight, out of sight).
   Local coordinates: lx 0..48 (west → east), lz 0..48 (north → south); world = plot.x0 + lx, plot.z0 + lz. */

const BR = ['#9A3522', '#A63C27', '#8C2F1F'];          // red brick (three firings)
const CRAN = '#B8164F';                               // club cranberry
const ROOF = '#5A6670';                               // slate
const AUTO_G = '#2E8B3E', AUTO_Y = '#F2CD37';         // auto-rickshaw green and yellow
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const sm = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const FONT = 'Inter, Arial, sans-serif';
const DECK = 5;                                      // stage deck height in plates

export async function build(ctx) {
  const { THREE, b, C, PH, tree, crowd, quality, rng, sfx, plot } = ctx;
  const low = quality === 'low', hi = !low;
  const X0 = plot.x0, Z0 = plot.z0;
  const group = new THREE.Group();
  const p0 = b.stats().pieces;
  const R = rng, pick = a => a[Math.floor(R() * a.length)];

  // local-coordinate wrappers around the shared static builder
  const L = {};
  for (const k of ['brick', 'plate', 'tile', 'fill', 'wall', 'tiles', 'plates', 'round', 'cone', 'slope', 'leaf', 'print'])
    L[k] = (x, y, z, ...r) => b[k](X0 + x, y, Z0 + z, ...r);
  const W = (lx, lz) => [X0 + lx, Z0 + lz];
  const brickCourses = (n, trims = {}) => Array.from({ length: n }, (_, r) => trims[r] || BR[r % 3]);
  const text = (g, s, x, y, size, col, weight = 800, align = 'center') => { g.fillStyle = col; g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  const lamps = [];
  const lamp = (x, z, h = 12) => {
    for (let y = 0; y < h; y += 3) L.round(x, y, z, C.black, { h: 3, studs: false });
    L.plate(x - .5, h, z - .5, 2, 2, C.black, { studs: false }); L.round(x, h + 1, z, C.tYellow, { h: 2, mat: 'glow', studs: false }); L.cone(x, h + 3, z, C.black, { h: 1 });
    lamps.push([x + .5, z + .5]);
  };
  const flowers = (x0, z, len) => {
    L.plates(x0, 0, z, len, 1, C.darkGreen);
    for (let x = x0; x < x0 + len; x++) {
      if (R() < .55) L.leaf(x + .5, 1.6, z + .5, .62, pick([C.green, C.brightGreen]));
      else L.round(x, 1, z, pick([C.coral, C.yellow, C.white, C.magenta, C.orange, C.red]), { h: 1 });
    }
  };

  /* ---------------------------------------------------------------- night light: additive glow decals */
  // soft pools of lamp light on floors and walls. They fade in with the world's night value (render.js R.night).
  const glowTex = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const nightG = new THREE.Group(); group.add(nightG);
  const nightMats = [];   // [material, base opacity]
  const glowMat = (col, base) => { const m = new THREE.MeshBasicMaterial({ map: glowTex, color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); nightMats.push([m, base]); return m; };
  const planeG = new THREE.PlaneGeometry(1, 1);
  const MWARM = glowMat('#FFB45A', .75), MWARM2 = glowMat('#FFC878', .45), MLAMP = glowMat('#FFD08A', .6);
  // face: 'top' (on a floor) or 's'/'n'/'e'/'w' (on a wall); lx, ly (world units), lz local; sx, sy size
  const pool = (lx, ly, lz, sx, sy, mat, face = 'top', parent = nightG) => {
    const m = new THREE.Mesh(planeG, mat); m.scale.set(sx, sy, 1);
    if (face === 'top') m.rotation.x = -Math.PI / 2; else if (face === 'n') m.rotation.y = Math.PI; else if (face === 'e') m.rotation.y = Math.PI / 2; else if (face === 'w') m.rotation.y = -Math.PI / 2;
    m.position.set(X0 + lx, ly, Z0 + lz); m.renderOrder = 2; parent.add(m); return m;
  };

  /* ================================================================ ground: paths, plaza, pavement */
  L.tiles(0, 0, 44, 48, 4, C.lightGray);                                     // pavement outside the gate
  for (let x = 1; x < 48; x += 4) L.tile(x, 1, 47, 2, 1, C.white);           // kerb stripes
  L.tiles(21, 0, 18, 1, 26, C.darkTan); L.tiles(26, 0, 18, 1, 26, C.darkTan); // main path edging
  L.tiles(22, 0, 18, 4, 26, C.tan);                                          // main path (gate → steps)
  L.tiles(27, 0, 32, 8, 2, C.sand);                                          // cross path to the stage
  L.tiles(6, 0, 15, 13, 3, C.lightGray); L.tiles(29, 0, 15, 13, 3, C.lightGray);   // plaza
  if (hi) for (let x = 7; x < 42; x += 3) { if (x >= 18 && x < 30) continue; L.tile(x, 1, 16, 1, 1, C.white); }
  L.tiles(35, 0, 27, 12, 1, C.darkGray);                                     // the stage forecourt
  // where a figure stands (world y): tiles lift them one plate
  const groundY = (x, z) => {
    if (z >= 44) return PH;
    if (x >= 21 && x < 27 && z >= 18 && z < 44) return PH;
    if (z >= 15 && z < 18 && ((x >= 6 && x < 19) || (x >= 29 && x < 42))) return PH;
    if (z >= 32 && z < 34 && x >= 27 && x < 35) return PH;
    if (z >= 27 && z < 28 && x >= 35 && x < 47) return PH;
    if (x >= 41 && x < 47 && z >= 36 && z < 42) return PH;
    if (x >= 9 && x < 17 && z >= 38 && z < 39) return PH;
    return 0;
  };

  /* ================================================================ the academic block */
  const MAIN = brickCourses(8, { 0: C.tan, 4: C.white });
  const winHoles = [];
  for (let x = 2; x < 34; x += 4) { if (x >= 14 && x < 22) continue; winHoles.push({ at: x, len: 2, from: 1, to: 3 }, { at: x, len: 2, from: 5, to: 7 }); }
  winHoles.push({ at: 17, len: 2, from: 1, to: 5 });                           // behind the tower door
  L.wall(7, 0, 13, 34, 'x', 8, MAIN, { holes: winHoles.map(h => Object.assign({}, h, { at: h.at - 1 })) });
  for (const x of [6, 41]) for (let r = 0; r < 8; r++) L.brick(x, r * 3, 13, 1, 1, r % 2 ? C.white : BR[0], { studs: false });
  L.wall(6, 0, 3, 36, 'x', 8, MAIN);                                       // back
  L.wall(6, 0, 4, 9, 'z', 8, MAIN); L.wall(41, 0, 4, 9, 'z', 8, MAIN);    // sides
  const winG = [];
  for (const h of winHoles) {
    if (h.at === 17) continue;
    const x = 6 + h.at;
    for (let r = h.from; r < h.to; r++) L.brick(x, r * 3, 13.35, 2, .4, C.tLightBlue, { mat: 'trans', studs: false });
    L.brick(x, h.from * 3, 12.7, 2, .2, '#26323C', { h: (h.to - h.from) * 3, studs: false });   // dark interior behind the glass
    L.tile(x - .25, h.from * 3 - 1, 14, 2.5, .5, C.white);                  // sill
    if (hi) L.brick(x + .9, h.from * 3, 13.3, .2, .25, C.white, { h: 6, studs: false });   // mullion
    if (R() < .55) winG.push([x + 1, (h.from * 3 + 3) * PH, 12.93]);       // this room's lights are on at night
  }
  for (const [x, y, z] of winG) pool(x, y, z, 2.6, 3.0, MWARM, 's');
  L.plates(5, 24, 2, 38, 13, C.white, { studs: false });
  for (let x = 6; x < 42; x += 4) { if (x >= 18 && x < 30) continue; L.slope(x, 25, 12, 4, 's', ROOF); L.slope(x, 25, 3, 4, 'n', ROOF); }
  L.slope(18, 25, 3, 4, 'n', ROOF); L.slope(26, 25, 3, 4, 'n', ROOF);
  L.fill(6, 25, 5, 36, 3, 7, ROOF, { top: 'tile' });
  L.fill(18, 25, 12, 3, 3, 2, ROOF, { top: 'tile' }); L.fill(27, 25, 12, 3, 3, 2, ROOF, { top: 'tile' });
  if (hi) for (let x = 8; x < 41; x += 6) { if (x > 17 && x < 29) continue; L.round(x, 28, 8, C.white, { h: 1 }); }

  /* ================================================================ the clock tower */
  const TOWER = brickCourses(18, { 0: C.tan, 4: C.white, 9: C.white, 14: C.white, 17: C.white });
  L.wall(21, 0, 9, 6, 'x', 18, TOWER);
  L.wall(21, 0, 14, 6, 'x', 18, TOWER, { holes: [{ at: 2, len: 2, from: 1, to: 5 }, { at: 1, len: 4, from: 15, to: 17 }] });
  L.wall(21, 0, 10, 4, 'z', 18, TOWER, { holes: [{ at: 1, len: 2, from: 15, to: 17 }] });
  L.wall(26, 0, 10, 4, 'z', 18, TOWER, { holes: [{ at: 1, len: 2, from: 15, to: 17 }] });
  L.brick(23, 4, 14.55, 2, .3, C.reddishBrown, { h: 11, studs: false });   // double doors
  L.brick(22.6, 15, 15, 2.8, .4, C.white, { h: 1, studs: false });
  if (hi) for (const x of [21.6, 25.4]) L.round(x - .5, 4, 15, C.white, { h: 11, studs: false });
  L.plates(21, 29, 15, 6, 1, C.white, { studs: false }); L.plates(21, 41, 15, 6, 1, C.white, { studs: false });
  const CLK = { cx: 24, cy: 35 * PH, z: 15.06 };
  L.print(24 - 1.9, 35 - 1.9 / PH, 15.02, 3.8, 3.8, (g, w, h) => {
    g.clearRect(0, 0, w, h); const c = w / 2;
    g.fillStyle = '#C9A13A'; g.beginPath(); g.arc(c, c, c * .98, 0, 7); g.fill();
    g.fillStyle = '#FBF7EA'; g.beginPath(); g.arc(c, c, c * .88, 0, 7); g.fill();
    g.strokeStyle = '#1E2226';
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r0 = i % 5 ? c * .8 : c * .7; g.lineWidth = i % 5 ? w * .006 : w * .022; g.beginPath(); g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); g.lineTo(c + Math.sin(a) * c * .85, c - Math.cos(a) * c * .85); g.stroke(); }
    const RN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; text(g, RN[i], c + Math.sin(a) * c * .55, c - Math.cos(a) * c * .55, w * .075, '#1E2226', 700); }
  }, { face: 's', transparent: true, px: 96 });
  pool(24, CLK.cy, 15.1, 4.6, 4.6, MWARM2, 's');                             // the clock face is lit at night
  const handMat = new THREE.MeshStandardMaterial({ color: '#1E2226', roughness: .4 });
  const hourG = new THREE.BoxGeometry(.2, 1.0, .06); hourG.translate(0, .38, 0);
  const minG = new THREE.BoxGeometry(.13, 1.45, .06); minG.translate(0, .6, .04);
  const hourH = new THREE.Mesh(hourG, handMat), minH = new THREE.Mesh(minG, handMat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .16, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#C9A13A', metalness: .8, roughness: .3 }));
  for (const m of [hourH, minH, hub]) { m.position.set(X0 + CLK.cx, CLK.cy, Z0 + CLK.z + .05); m.castShadow = true; group.add(m); }
  const bellG = new THREE.LatheGeometry([[0, 0], [.95, 0], [.9, .15], [.62, .5], [.5, 1.1], [.42, 1.35], [0, 1.4]].map(([a, c]) => new THREE.Vector2(a, c)), 20);
  bellG.translate(0, -1.4, 0);
  const bell = new THREE.Mesh(bellG, new THREE.MeshStandardMaterial({ color: '#D8A93A', metalness: .9, roughness: .28, side: THREE.DoubleSide }));
  bell.position.set(X0 + 24, 17 * 3 * PH - .1, Z0 + 12); bell.castShadow = true; group.add(bell);
  L.plates(20, 54, 8, 8, 8, C.white, { studs: false });
  L.slope(21, 55, 13, 6, 's', C.sandGreen); L.slope(21, 55, 9, 6, 'n', C.sandGreen);
  L.slope(25, 55, 11, 2, 'e', C.sandGreen); L.slope(21, 55, 11, 2, 'w', C.sandGreen);
  L.brick(23, 55, 11, 2, 2, C.sandGreen, { studs: false });
  L.round(23, 58, 11, C.white, { d: 2, h: 3, studs: false }); L.cone(23, 61, 11, C.sandGreen, { d: 2, h: 7 });
  L.round(23.5, 68, 11.5, C.gold, { h: 2, mat: 'metal', studs: false });
  if (hi) for (const [x, z] of [[20, 8], [27, 8], [20, 15], [27, 15]]) L.round(x, 54, z, C.white, { h: 3 });

  // steps up to the tower door
  L.fill(19, 0, 17, 10, 2, 1, C.lightGray, { kind: 'plate' });
  L.fill(19, 0, 16, 10, 3, 1, C.lightGray, { top: 'tile' });
  L.fill(19, 0, 15, 10, 4, 1, C.lightGray, { kind: 'plate' });
  L.tiles(19, 4, 15, 10, 1, C.white);
  if (hi) { flowers(7, 14, 12); flowers(29, 14, 12); }
  else { L.plates(7, 0, 14, 12, 1, C.darkGreen); L.plates(29, 0, 14, 12, 1, C.darkGreen); }
  for (const x of [18, 29]) { L.round(x, 0, 17, C.white, { h: 3, studs: false }); if (hi) L.leaf(x + .5, 4.2, 17.5, .9, C.brightGreen); }

  // the convocation banner (shot 5): unrolls down the tower front
  const banA = ctx.assembly();
  banA.brick(-3.3, -1, -.2, 6.6, .4, C.gold, { h: 1, studs: false, mat: 'metal' });
  banA.print(-3, -1 - 4.6 / PH, .21, 6, 4.6, (g, w, h) => {
    g.fillStyle = '#7A2414'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#E8C25A'; g.lineWidth = w * .02; g.strokeRect(w * .04, w * .04, w - w * .08, h - w * .08);
    text(g, 'CONVOCATION', w / 2, h * .2, h * .1, '#E8C25A', 800);
    text(g, 'Class of', w / 2, h * .42, h * .15, '#FFF6E0', 700);
    text(g, '2023', w / 2, h * .66, h * .3, '#FFF6E0', 900);
    g.fillStyle = '#E8C25A'; g.beginPath(); g.moveTo(w * .35, h * .88); g.lineTo(w * .65, h * .88); g.lineTo(w * .5, h * .95); g.fill();
  }, { face: 's', px: 72 });
  const banner = banA.finish(); banner.position.set(X0 + 24, 28 * PH, Z0 + 15.3); banner.scale.y = .001; group.add(banner);

  /* ================================================================ the gateway arch and boundary wall */
  for (const x of [17, 29]) {
    for (let r = 0; r < 5; r++) { const c = r === 0 ? C.tan : r % 2 ? BR[2] : BR[0]; L.brick(x, r * 3, 42, 2, 2, c, { studs: false }); if (hi && r % 2) { L.tile(x - .15, r * 3 + 1, 42 - .15, 2.3, 2.3, C.white); } }
    L.plates(x - .5, 15, 41.5, 3, 3, C.white, { studs: false });
  }
  L.fill(16, 16, 42, 16, 6, 2, BR[1]);
  L.plates(15.5, 22, 41.5, 17, 3, C.white, { studs: false });
  for (const x of [16, 31]) { L.round(x, 23, 42.5, C.white, { h: 1, studs: false }); L.round(x, 24, 42.5, C.tYellow, { h: 2, mat: 'glow', studs: false }); }
  if (hi) for (let x = 18; x < 30; x += 2) L.round(x + .5, 23, 42.5, C.white, { h: 1 });
  for (const x of [19, 28]) { L.slope(x, 13, 42, 2, x < 24 ? 'e' : 'w', C.white); }
  const gateSign = (g, w, h) => {
    g.fillStyle = '#F6F1E4'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8E2A1A'; g.lineWidth = h * .06; g.strokeRect(h * .07, h * .07, w - h * .14, h - h * .14);
    text(g, 'Delhi Technological University', w / 2, h * .54, h * .5, '#7A2414', 800);
  };
  L.print(16.6, 16.6, 44.02, 14.8, 1.9, gateSign, { face: 's', px: 72 });
  L.print(16.6, 16.6, 41.98, 14.8, 1.9, gateSign, { face: 'n', px: 48 });
  pool(24, 17.6 * PH, 44.1, 17, 3.2, MWARM2, 's');                          // the gate sign is floodlit at night
  for (const [x0, len] of [[0, 17], [31, 17]]) {
    L.wall(x0, 0, 43, len, 'x', 2, [C.tan, BR[0]]);
    L.plates(x0, 6, 43, len, 1, C.white, { studs: false });
    if (hi) for (let x = x0 + 1; x < x0 + len; x += 2) L.brick(x + .35, 7, 43.35, .3, .3, C.black, { h: 5, studs: false, mat: 'metal' });
    if (hi) L.brick(x0, 12, 43.3, len, .4, C.black, { h: 1, studs: false, mat: 'metal' });
  }
  // a guard booth by the gate
  L.fill(13, 0, 40, 2, 6, 2, C.white); L.brick(13, 2, 41.6, 2, .5, C.tLightBlue, { mat: 'trans', h: 3, studs: false }); L.plates(12.8, 6, 39.8, 2.4, 2.4, C.red, { studs: false });

  /* ================================================================ lawns: trees, lamps, the cricket pitch */
  if (hi) {
    for (const [x, z] of [[45.5, 8], [45.5, 15], [32, 19.5]]) tree(b, X0 + x, Z0 + z, 0, 'round', .95 + R() * .2, R);
    tree(b, X0 + 19, Z0 + 41, 0, 'bush', 1, R);
    L.brick(29, 0, 34.2, 1, 1, C.darkGray, { h: 2, studs: false }); L.brick(32, 0, 34.2, 1, 1, C.darkGray, { h: 2, studs: false }); L.plate(29, 2, 34, 4, 1, C.reddishBrown); L.brick(29, 3, 34.8, 4, .3, C.reddishBrown, { h: 3, studs: false });
    L.round(20, 0, 33.5, C.darkGreen, { h: 4 }); L.round(27, 0, 31, C.darkGreen, { h: 4 });
    flowers(28, 41, 6);
  } else {
    tree(b, X0 + 45.5, Z0 + 8, 0, 'round', 1, R);
  }
  // the cricket pitch: a strip of tan with stumps at each end
  L.tiles(9, 0, 38, 8, 1, C.tan);
  for (const x of [9.1, 16.3]) for (let k = 0; k < 3; k++) L.brick(x + .05, 1, 38.12 + k * .28, .22, .22, C.white, { h: 5, studs: false });

  /* ================================================================ the chai stall (shot 2) */
  const STALL = ['#2F6FB0', '#2F6FB0', C.white, '#2F6FB0'];
  L.tiles(41, 0, 36, 6, 6, C.lightGray);
  L.wall(46, 1, 36, 6, 'z', 4, STALL);
  L.wall(42, 1, 36, 4, 'x', 4, STALL); L.wall(42, 1, 41, 4, 'x', 4, STALL);
  L.fill(41, 1, 37, 1, 6, 4, C.tan, { top: 'tile' });                       // the counter
  L.fill(43, 1, 37, 2, 6, 2, C.darkGray);                                   // the stove
  L.round(43.5, 7, 37.5, C.orange, { h: 1, mat: 'glow', studs: false });
  L.round(43, 8, 37, C.silver, { d: 2, h: 3, mat: 'metal', studs: false }); L.cone(43.5, 11, 37.5, C.silver, { h: 1, mat: 'metal' });   // the kettle
  if (hi) L.brick(42.2, 9.5, 37.85, 1, .3, C.silver, { h: 1, mat: 'metal', studs: false });          // its spout
  for (let z = 37.3; z < 38.9; z += .8) { L.round(41.15, 7, z, C.white, { d: .6, h: 2, studs: false }); }   // cups waiting on the counter
  if (hi) { for (const z of [39, 40]) { L.round(41.05, 7, z, C.tClear, { d: .9, h: 4, mat: 'trans', studs: false }); L.round(41.15, 7.2, z + .1, pick([C.orange, C.yellow, C.nougat]), { d: .7, h: 2, studs: false }); } }
  L.plates(40, 13, 35, 8, 8, C.white, { studs: false });
  for (let z = 35; z < 43; z++) L.slope(38, 12, z, 1, 'w', z % 2 ? C.red : C.white);   // the striped awning
  L.brick(40.6, 15, 35.5, .4, 7, C.white, { h: 7, studs: false });
  L.print(40.58, 15.3, 35.6, 6.8, 2.4, (g, w, h) => {
    g.fillStyle = '#F7F1DE'; g.fillRect(0, 0, w, h);
    text(g, 'CHAI', w * .25, h * .54, h * .45, '#B3261E', 900);
    text(g, 'samosa · bun maska', w * .73, h * .54, h * .15, '#2F6FB0', 800);
  }, { face: 'w', px: 64 });
  for (const z of [35.4, 42.1]) for (let y = 0; y < 12; y += 3) L.brick(38.4, y, z, .3, .3, C.darkGray, { h: 3, studs: false, mat: 'metal' });   // awning posts
  if (hi) { L.round(46.6, 1, 42, C.red, { h: 5, studs: false }); L.brick(45, 1, 42, 1, 1, C.tan, { h: 3 }); }   // gas cylinder, a crate
  // the standing table and its cups
  L.round(36, 0, 38, C.darkGray, { h: 6, studs: false });
  L.tiles(35, 6, 37, 3, 3, C.reddishBrown);
  const tCups = [[35.3, 37.3], [37.2, 37.4], [35.4, 39.2], [37.1, 39.1]];
  for (const [x, z] of tCups) { L.round(x, 7, z, C.white, { d: .6, h: 2, studs: false }); L.round(x + .1, 9, z + .1, '#B07040', { d: .4, h: .2, studs: false }); }
  if (hi) { L.brick(39.4, 0, 41, 1, 1, C.tan, { h: 3 }); }
  // two motorbikes the friends rode in on, parked by the table (one friend sits on his)
  const wheelGeo = new THREE.CylinderGeometry(.62, .62, .3, 14).rotateZ(Math.PI / 2), tyre = new THREE.MeshStandardMaterial({ color: '#1E2226', roughness: .8 });
  for (const [bx, col] of [[33.4, C.red], [31.6, C.blue]]) {
    L.brick(bx, 2, 34.6, .7, 2.2, col, { h: 2, studs: false }); L.brick(bx, 4, 35.2, .7, 1.4, C.black, { h: 1, studs: false });
    L.brick(bx + .05, 1.5, 34.2, .6, .4, C.silver, { h: 5, mat: 'metal', studs: false }); L.brick(bx - .5, 6.5, 34.2, 1.7, .25, C.black, { h: .6, studs: false });
    L.round(bx + .1, 5, 33.95, '#FFF6D0', { d: .5, h: 1, mat: 'glow', studs: false });
    for (const z of [34.3, 36.6]) { const w = new THREE.Mesh(wheelGeo, tyre); w.position.set(X0 + bx + .35, .62, Z0 + z); w.castShadow = true; group.add(w); }
  }

  /* ================================================================ Tungnath (shot 3): a Himalayan ridge at the west end */
  // massif(): courses of bricks that step in by 0-2 studs per side, each step capped by a 45° slope, so the faces read
  // as jagged diagonals. Only a 3-stud ring of each course is filled (the inside is never seen).
  const ringFill = (x0, z0, x1, z1, y, col) => {
    const w = x1 - x0, d = z1 - z0;
    if (w <= 6 || d <= 6) { L.fill(x0, y, z0, w, 3, d, col); return; }
    L.fill(x0, y, z0, w, 3, 3, col); L.fill(x0, y, z1 - 3, w, 3, 3, col);
    L.fill(x0, y, z0 + 3, 3, 3, d - 6, col); L.fill(x1 - 3, y, z0 + 3, 3, 3, d - 6, col);
  };
  const massif = (x0, z0, x1, z1, K, colOf, insetOf, minW = 2, minD = 2) => {
    const rects = [];
    for (let k = 0; k < K; k++) {
      if (x1 - x0 < 1 || z1 - z0 < 1) break;
      const col = colOf(k);
      ringFill(x0, z0, x1, z1, k * 3, col);
      rects.push([x0, z0, x1, z1]);
      if (k === K - 1) break;
      let [dw, de, dn, ds] = insetOf(k);
      if (x1 - x0 - dw - de < minW) dw = de = 0;
      if (z1 - z0 - dn - ds < minD) dn = ds = 0;
      const y = (k + 1) * 3, sc = colOf(k + 1);
      if (x1 - x0 >= 2 && z1 - z0 >= 2) {
        if (ds) L.slope(x0, y, z1 - 2, x1 - x0, 's', sc);
        if (dn) L.slope(x0, y, z0, x1 - x0, 'n', sc);
        if (de && z1 - z0 > 4) L.slope(x1 - 2, y, z0 + 2, z1 - z0 - 4, 'e', sc);
        if (dw && z1 - z0 > 4) L.slope(x0, y, z0 + 2, z1 - z0 - 4, 'w', sc);
      }
      x0 += dw; x1 -= de; z0 += dn; z1 -= ds;
      if (x1 - x0 < 1 || z1 - z0 < 1) break;
    }
    return rects;
  };
  const pickI = a => a[Math.floor(R() * a.length)];
  // the far range: three snow peaks in cool blue-grey, white above the snow line
  const FAR = ['#6F7F94', '#7D8CA3', '#66758A', '#8592A6'];
  const farCol = K => k => k >= K - 5 ? (k === K - 5 ? '#C8D2DE' : C.white) : k >= K - 7 ? '#A9B6C8' : FAR[k % 4];
  const farIn = () => [pickI([0, 1, 1, 0]), pickI([0, 1, 1, 0]), pickI([0, 1, 0]), pickI([0, 1, 0])];
  // a sheer base hidden behind the near ridge, then clean triangular faces with a jagged east edge
  massif(0, 2, 5, 43, 22, farCol(22), () => [0, 0, pickI([1, 1, 2, 0]), pickI([1, 1, 2, 0])], 1, 1);
  massif(5, 31, 9, 43, 9, farCol(9), () => [0, pickI([0, 1]), pickI([1, 1, 2]), 1], 1, 1);
  // the near ridge: broad, irregular base in warm greens and browns; the east face steps in exactly one stud per course (the trail)
  const MK = 8;
  const nearCol = k => k < 3 ? pickI([C.darkGreen, C.green]) : k < 7 ? pickI([C.green, C.darkTan, C.sandGreen, '#7A5C3A']) : pickI([C.brightGreen, C.sandGreen, C.green]);
  const NR = massif(5, 19, 21, 38, MK, nearCol, k => [pickI([0, 1]), 1, pickI([1, 1, 0, 2]), pickI([1, 1, 0, 2])], 9, 9);
  const SUM = NR[NR.length - 1], TOPK = NR.length;               // summit plateau rect and its course count
  const STONE = '#8C8A80';
  // stone steps up the east face, zig-zagging
  const stepZ = k => { const [, z0, , z1] = NR[k]; return Math.max(z0 + 1, Math.min(z1 - 4, 28 + Math.round(Math.sin(k * 1.1) * 3))); };
  const TRAIL = [[NR[0][2] + 2.5, stepZ(0) + 1.5, 0]];
  for (let k = 0; k < TOPK; k++) {
    const xe = NR[k][2], z = stepZ(k);
    L.fill(xe, k * 3, z, 2, 3, 3, STONE);
    if (hi) { L.brick(xe + 1.7, k * 3 + 3, z + 3.05, .25, .25, C.black, { h: 5, studs: false }); L.brick(xe, k * 3 + 7, z + 3.05, 2, .2, C.reddishBrown, { h: .6, studs: false }); }
    TRAIL.push([xe + 1, z + 1.5, (k + 1) * 3 * PH]);
  }
  // the summit: temple at the plateau's north-west, Pratham's spot beside it to the south
  const TY = TOPK * 3, TX = SUM[0] + 1, TZ = SUM[1] + 1, TSTONE = '#9A958A', TDARK = '#7E7A70';
  TRAIL.push([SUM[2] - 1.2, TZ + 6.2, TY * PH]);
  const trailAt = (u, out) => {
    u = Math.max(0, Math.min(TRAIL.length - 1, u)); const i = Math.min(TRAIL.length - 2, Math.floor(u)), f = u - i, A = TRAIL[i], B = TRAIL[i + 1];
    out[0] = A[0] + (B[0] - A[0]) * f; out[1] = A[1] + (B[1] - A[1]) * f; out[2] = (f < .5 ? A : B)[2]; return out;
  };
  L.fill(TX - .5, TY, TZ - .5, 4, 3, 4, C.darkGray);
  L.fill(TX, TY + 3, TZ, 3, 9, 3, TSTONE);
  L.print(TX + 3.02, TY + 3.2, TZ + .8, 1.4, 2.6, (g, w, h) => { g.fillStyle = '#2A2118'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFB45A'; g.beginPath(); g.arc(w / 2, h * .62, w * .16, 0, 7); g.fill(); g.strokeStyle = '#C9A13A'; g.lineWidth = w * .08; g.strokeRect(0, 0, w, h); }, { face: 'e', px: 64 });
  [[-.2, 12, 3.4, TDARK], [.1, 14, 2.8, TSTONE], [.3, 16, 2.4, TDARK], [.6, 18, 1.8, TSTONE], [.9, 20, 1.2, TDARK]].forEach(([o, y, w, c]) => L.brick(TX + o, TY + y, TZ + o, w, w, c, { h: 2, studs: false }));
  L.cone(TX + 1, TY + 22, TZ + 1, C.gold, { h: 3, mat: 'metal' });
  L.brick(TX + 1.45, TY + 25, TZ + 1.45, .1, .1, C.black, { h: 6, studs: false }); L.brick(TX + 1.55, TY + 28, TZ + 1.5, .9, .05, C.orange, { h: 2, studs: false });
  L.brick(TX + 3.6, TY + 3, TZ - .2, .3, .3, C.reddishBrown, { h: 8, studs: false }); L.brick(TX + 3.6, TY + 3, TZ + 3, .3, .3, C.reddishBrown, { h: 8, studs: false });
  L.brick(TX + 3.6, TY + 11, TZ - .2, .3, 3.5, C.reddishBrown, { h: 1, studs: false });
  const templeBell = new THREE.Mesh(bellG, bell.material); templeBell.scale.setScalar(.32);
  templeBell.position.set(X0 + TX + 3.75, (TY + 11) * PH, Z0 + TZ + 1.6); templeBell.castShadow = true; group.add(templeBell);
  if (hi) for (const [k, z] of [[0, 22], [0, 35.5], [1, 23]]) tree(b, X0 + NR[k][0] + 1.5, Z0 + z, (k + 1) * 3, 'pine', .7, R);
  for (const [x, z, sc] of [[20.2, 19.6, 1.5], [17.5, 18.6, 1.3], [15.5, 17.2, 1.2]]) tree(b, X0 + x, Z0 + z, 0, 'pine', sc, R);   // pines below the ridge, screening the campus
  // prayer flags strung from the spire to two poles on the summit edge (they flutter)
  const poleA = [SUM[2] - .6, SUM[1] + .3], poleB = [SUM[2] - .6, SUM[3] - .7];
  for (const [x, z] of [poleA, poleB]) L.brick(x, TY, z, .25, .25, C.reddishBrown, { h: 20, studs: false });
  const FLAGC = ['#1F5FBF', '#F4F4F4', '#C91A09', '#237841', '#F2CD37'].map(c => new THREE.Color(c));
  const flagPts = [];
  const string = (ax, ay, az, bx, by, bz, n) => { for (let i = 1; i < n; i++) { const u = i / n; flagPts.push([ax + (bx - ax) * u, ay + (by - ay) * u - Math.sin(u * Math.PI) * .7, az + (bz - az) * u, Math.atan2(bx - ax, bz - az)]); } };
  const top = (TY + 26) * PH, poleTop = (TY + 20) * PH;
  string(TX + 1.5, top, TZ + 1.5, poleA[0], poleTop, poleA[1], 7); string(TX + 1.5, top, TZ + 1.5, poleB[0], poleTop, poleB[1], 9);
  const flags = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, .55, .45).translate(0, -.3, 0), new THREE.MeshStandardMaterial({ color: '#fff', roughness: .6, side: THREE.DoubleSide }), flagPts.length);
  flagPts.forEach((_, i) => flags.setColorAt(i, FLAGC[i % 5])); flags.castShadow = true; flags.frustumCulled = false; group.add(flags);
  // dawn: a soft sun rising behind the peaks, and mist drifting below the summit
  const sunM = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#FFC07A', transparent: true, opacity: .95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  sunM.scale.set(22, 22, 1); sunM.position.set(X0 + .3, 25, Z0 + 31); group.add(sunM);
  const mistMat = new THREE.SpriteMaterial({ map: glowTex, color: '#FFFFFF', transparent: true, opacity: .6, depthWrite: false });
  const mist = [[16, 3.2, 24, 11], [13, 5.6, 34, 9], [19, 1.8, 31, 8], [9, 7.2, 22, 10], [4, 10, 36, 12]].map(([x, y, z, w]) => { const sp = new THREE.Sprite(mistMat); sp.scale.set(w, w * .32, 1); sp.userData.base = [X0 + x, y, Z0 + z]; group.add(sp); return sp; });

  /* ================================================================ the Rotaract stage (shot 4) */
  L.fill(35, 0, 19, 12, 4, 8, C.darkGray, { kind: 'plate' });
  L.tiles(35, 4, 19, 12, 7, C.reddishBrown);
  L.tiles(35, 4, 26, 12, 1, C.yellow);
  for (let x = 35; x < 47; x += 2) L.print(x + .1, .2, 27.02, 1.8, .55, (g, w, h) => { g.fillStyle = CRAN; g.fillRect(0, 0, w, h); g.fillStyle = '#F2CD37'; g.beginPath(); g.arc(w / 2, h / 2, h * .3, 0, 7); g.fill(); }, { face: 's', px: 48 });
  L.fill(32, 0, 23, 1, 1, 3, C.lightGray, { kind: 'plate' }); L.fill(33, 0, 23, 1, 2, 3, C.lightGray, { kind: 'plate' }); L.fill(34, 0, 23, 1, 3, 3, C.lightGray, { kind: 'plate' });
  L.wall(35, 0, 18, 12, 'x', 11, [C.darkBlue, C.darkBlue, C.darkBlue, CRAN, C.darkBlue, C.darkBlue, C.darkBlue, C.darkBlue, C.darkBlue, C.darkBlue, CRAN]);
  L.wall(34, 0, 18, 1, 'x', 12, C.lightGray); L.wall(47, 0, 18, 1, 'x', 12, C.lightGray);
  const stageBanner = L.print(36, 24.5, 19.02, 10, 2.1, (g, w, h) => {
    g.fillStyle = CRAN; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#F2CD37'; g.lineWidth = h * .05; g.strokeRect(h * .06, h * .06, w - h * .12, h - h * .12);
    text(g, 'Rotaract Club of USME', w / 2, h * .52, h * .42, '#fff', 800);
  }, { face: 's', glow: true, px: 80 });
  const plaques = [];
  for (const x of [35.5, 43.3]) {
    L.brick(x - .1, 8.8, 19, 3.4, .3, C.gold, { h: 6.2, studs: false, mat: 'metal' });
    const pl = L.print(x, 9, 19.32, 3.2, 2.3, (g, w, h) => {
      g.fillStyle = '#1B2B3C'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#E8C25A'; g.lineWidth = h * .05; g.strokeRect(h * .06, h * .06, w - h * .12, h - h * .12);
      text(g, '★', w / 2, h * .25, h * .22, '#F2CD37', 800);
      text(g, 'BEST INSTITUTIONAL', w / 2, h * .5, h * .12, '#fff', 800);
      text(g, 'CLUB AWARD', w / 2, h * .66, h * .12, '#fff', 800);
      text(g, 'Rotaract District 3012', w / 2, h * .82, h * .085, '#E8C25A', 600);
    }, { face: 's', glow: true, px: 96 });
    pl.material.color.setScalar(.18); plaques.push(pl);
  }
  for (const x of [35, 46]) for (let y = 0; y < 33; y += 3) L.round(x, y, 26, C.black, { h: 3, studs: false, mat: 'metal' });
  L.plates(35, 33, 26, 12, 1, C.black, { studs: false }); L.plates(35, 34, 26, 12, 1, C.darkGray);
  for (const x of [37, 40, 43]) L.brick(x, 31, 26, 1, 1, C.black, { h: 2, studs: false });
  if (hi) for (let x = 35.2; x < 47; x += 1.2) L.round(x, 32.2, 26.6, [C.tYellow, C.coral, '#FFFFFF', C.azure][Math.round(x * 5) % 4], { d: .45, h: .8, mat: 'glow', studs: false });   // string lights
  for (const x of [36, 46]) { L.fill(x - .5, 5, 24.4, 1, 6, 2, C.black); if (hi) L.round(x - .5, 7, 25.4, C.darkGray, { h: 1, studs: false }); }
  L.fill(40, 5, 24.2, 2, 4, 2, C.white, { kind: 'plate' }); L.tile(40, 9, 24.2, 2, 2, C.gold, { mat: 'metal' });
  if (hi) { L.round(38.2, 5, 24.8, C.black, { h: 9, studs: false, mat: 'metal' }); L.round(38.2, 14, 24.8, C.darkGray, { h: 1 }); }
  const spotMat = new THREE.MeshBasicMaterial({ color: '#FFE7A0', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const spotG = new THREE.ConeGeometry(1.9, 10.4, 20, 1, true); spotG.translate(0, -5.2, 0);
  const spots = [];
  for (const x of [37.5, 40.5, 43.5]) { const m = new THREE.Mesh(spotG, spotMat); const [wx, wz] = W(x, 26.5); m.position.set(wx, 31 * PH, wz); m.rotation.x = -.3; group.add(m); spots.push(m); }
  // stage washes: a warm pool on the deck, two coloured ones that sweep, a glow over the crowd
  pool(41, DECK * PH + .03, 23, 11, 6, MWARM);
  const MMAG = glowMat('#FF4FA0', .6), MCY = glowMat('#4FC8FF', .5);
  const wash1 = pool(38, DECK * PH + .04, 23.5, 5, 4, MMAG), wash2 = pool(44, DECK * PH + .04, 23.5, 5, 4, MCY);
  pool(41, .45, 31, 14, 7, MWARM2); pool(41, 4.2, 19.1, 12, 7, MWARM2, 's');
  const trA = ctx.assembly();
  trA.brick(-.75, 0, -.75, 1.5, 1.5, C.black, { h: 2, studs: false });
  trA.round(-.5, 2, -.5, C.gold, { h: 3, mat: 'metal', studs: false });
  trA.round(-1, 5, -1, C.gold, { d: 2, h: 5, mat: 'metal', studs: false });
  trA.brick(-1.45, 6, -.15, .5, .3, C.gold, { h: 3, mat: 'metal', studs: false }); trA.brick(.95, 6, -.15, .5, .3, C.gold, { h: 3, mat: 'metal', studs: false });
  trA.round(-.5, 10, -.5, C.gold, { h: 1, mat: 'metal' });
  const trophy = trA.finish(); group.add(trophy);
  const [trX, trZ] = W(41, 25.2);
  const oneA = ctx.assembly();
  oneA.brick(-2.2, 0, -.2, 4.4, .4, C.gold, { h: 8, studs: false, mat: 'metal' });
  oneA.print(-2, .5, .21, 4.0, 2.4, (g, w, h) => {
    g.fillStyle = CRAN; g.fillRect(0, 0, w, h);
    text(g, '#1', w * .3, h * .5, h * .78, '#F2CD37', 900);
    text(g, 'OF 60+', w * .72, h * .36, h * .2, '#fff', 800); text(g, 'CLUBS', w * .72, h * .62, h * .2, '#fff', 800);
  }, { face: 's', glow: true, px: 96 });
  const one = oneA.finish(); const [oneX, oneZ] = W(41, 26.5); one.position.set(oneX, 35 * PH, oneZ); one.scale.set(1, .001, 1); group.add(one);
  // lamp pools for every street lamp
  for (const [x, z] of lamps) pool(x, .42, z, 6, 6, MLAMP);

  /* ================================================================ the auto-rickshaw (shot 1) */
  const ra = ctx.assembly();
  ra.plate(-2.6, 1, -1.5, 5.4, 3, C.black, { studs: false });
  ra.fill(-2.6, 2, -1.5, 1, 6, 3, AUTO_G);                                     // nose
  ra.slope(-2.6, 8, -1.5, 3, 'w', AUTO_G);
  ra.brick(-1.7, 9, -1.4, .3, 2.8, C.tLightBlue, { mat: 'trans', h: 6, studs: false });   // windscreen
  ra.brick(-1.6, 2, -1.5, 3.9, .3, AUTO_G, { h: 4, studs: false }); ra.brick(-1.6, 2, 1.2, 3.9, .3, AUTO_G, { h: 4, studs: false });
  ra.brick(2.4, 2, -1.5, .4, 3, AUTO_G, { h: 10, studs: false });             // rear panel
  ra.fill(.6, 2, -1.2, 1.8, 3, 2.4, C.black);                                 // back seat
  ra.brick(2.1, 5, -1.2, .3, 2.4, C.black, { h: 5, studs: false });
  ra.brick(-1.5, 2, -.5, 1.2, 1, C.black, { h: 4, studs: false });            // driver's seat
  for (const [x, z] of [[-1.75, -1.5], [-1.75, 1.2], [2.4, -1.5], [2.4, 1.2]]) ra.brick(x, 6, z, .3, .3, C.black, { h: 8, studs: false });
  ra.plates(-2.0, 14, -1.65, 4.9, 3.3, C.black, { studs: false });
  ra.tiles(-2.0, 15, -1.65, 4.9, 3.3, AUTO_Y);
  ra.slope(-2.2, 12, -1.65, 3.3, 'w', AUTO_Y);
  ra.round(-2.75, 5, -.25, '#FFF6D0', { d: .5, h: 1.2, mat: 'glow', studs: false });   // headlight
  ra.brick(2.8, 3, -1.3, .1, .5, C.red, { h: 1, mat: 'glow', studs: false }); ra.brick(2.8, 3, .8, .1, .5, C.red, { h: 1, mat: 'glow', studs: false });
  const auto = ra.finish();
  const wheelG = new THREE.CylinderGeometry(.62, .62, .45, 14).rotateX(Math.PI / 2), wheelM = new THREE.MeshStandardMaterial({ color: '#1E2226', roughness: .8 });
  for (const [x, z] of [[-2.1, 0], [1.7, -1.55], [1.7, 1.55]]) { const w = new THREE.Mesh(wheelG, wheelM); w.position.set(x, .62, z); w.castShadow = true; auto.add(w); }
  group.add(auto);
  const AUTO_STOP = 28.5, AUTO_Z = 46;

  /* ================================================================ props that move */
  const dummy = new THREE.Object3D();
  const hideM = new THREE.Matrix4().makeScale(0, 0, 0);
  // confetti
  const NCF = low ? 32 : 64;
  const cf = new THREE.InstancedMesh(new THREE.BoxGeometry(.42, .1, .3), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .45, side: THREE.DoubleSide }), NCF);
  cf.frustumCulled = false; group.add(cf);
  const CFC = [C.red, C.yellow, C.blue, C.green, C.orange, C.magenta, C.azure, C.white, CRAN, C.lime].map(c => new THREE.Color(c));
  const cfP = new Float32Array(NCF * 8);
  for (let i = 0; i < NCF; i++) {
    const side = i % 2 ? 1 : -1;
    cfP.set([side, (side > 0 ? -1 : 1) * (1.5 + R() * 4), 9 + R() * 5, 1 + R() * 3.5, R() * .8, R() * 6.28, 2 + R() * 6, R() * 6.28], i * 8);
    cf.setColorAt(i, CFC[i % CFC.length]);
  }
  // chai steam: puffs rise from the kettle and the cups
  const NST = low ? 6 : 12;
  const steam = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.32, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: .55, depthWrite: false }), NST);
  steam.frustumCulled = false; group.add(steam);
  const STSRC = [[44, 11 * PH + .3, 38, 1.4], [42.6, 10 * PH, 38, 1], ...tCups.map(([x, z]) => [x + .3, 9 * PH + .1, z + .3, .7])];
  // cricket ball
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.34, 14, 10), new THREE.MeshStandardMaterial({ color: '#B3261E', roughness: .35 }));
  ball.castShadow = true; group.add(ball);
  // mortarboards: board + skull + tassel
  const NG = low ? 6 : 12;                              // graduates besides Pratham
  const NCAP = NG + 1;
  const capMat = new THREE.MeshStandardMaterial({ color: '#1E2226', roughness: .5 });
  const capB = new THREE.InstancedMesh(new THREE.BoxGeometry(1.55, .1, 1.55), capMat, NCAP);
  const capS = new THREE.InstancedMesh(new THREE.CylinderGeometry(.6, .62, .38, 14).translate(0, -.22, 0), capMat, NCAP);
  const capT = new THREE.InstancedMesh(new THREE.BoxGeometry(.09, .5, .09).translate(.66, -.25, .66), new THREE.MeshStandardMaterial({ color: '#E8B830', roughness: .4, metalness: .3 }), NCAP);
  for (const m of [capB, capS, capT]) { m.frustumCulled = false; m.castShadow = true; group.add(m); }
  // freshers' backpacks
  const NW = low ? 4 : 7;
  const packIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 1.5, .55), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .5 }), NW);
  packIM.castShadow = true; packIM.frustumCulled = false; group.add(packIM);
  for (let i = 0; i < NW; i++) packIM.setColorAt(i, new THREE.Color([C.red, C.blue, C.yellow, C.green, C.darkBlue, C.magenta, C.black][i % 7]));

  /* ================================================================ figures: Pratham and one re-cast pool */
  const F = [];
  const hero = ctx.hero({ suit: null, shirt: '#2F6FB0', pants: C.tan, shoes: C.white, pose: 'walk' }); if (hero) F.push(hero);
  const bpA = ctx.assembly();
  bpA.brick(-.7, 0, -1.08, 1.4, .58, C.orange, { h: 4, studs: false }); bpA.brick(-.55, 1, -1.28, 1.1, .25, C.orange, { h: 2, studs: false });
  bpA.brick(-.72, 3.2, -1.1, 1.44, .64, C.darkRed, { h: 1, studs: false });
  const pack = bpA.finish(); group.add(pack);
  const NP = low ? 11 : 18;
  const pool_ = [];
  const SHIRTS = [C.red, C.yellow, C.white, C.green, C.orange, C.azure, C.magenta, C.coral, C.lavender, C.teal, C.lime, C.pink];
  for (let i = 0; i < NP; i++) {
    const f = crowd.add({ x: X0 + 24, y: 0, z: Z0 + 30, visible: false });
    if (!f) break;
    F.push(f);
    pool_.push({ f, shirt: pick(SHIRTS), pants: pick([C.darkBlue, C.black, C.darkTan, C.blue, C.darkGray]), hair: pick(['short', 'long', 'bun', 'short', 'long']), hairColor: f.hairColor, ph: R() * 10 });
  }
  const PARTS = { shirt: ['torso', 'armL', 'armR'], pants: ['legL', 'legR', 'hips'], hairColor: ['hairShort', 'hairLong', 'hairBun'], hatColor: ['cap', 'helmet'] };
  const _c = new THREE.Color();
  const dirty = new Set();
  const dress = (f, o) => {
    for (const k in o) {
      if (k === 'vest') { f.vest = o[k] || null; if (o[k]) { _c.set(o[k]); crowd.im.vest.setColorAt(f.i, _c); dirty.add('vest'); } }
      else if (PARTS[k]) { _c.set(o[k]); for (const p of PARTS[k]) { crowd.im[p].setColorAt(f.i, _c); dirty.add(p); } }
      else f[k] = o[k];
    }
  };
  const flushDress = () => { for (const p of dirty) if (crowd.im[p].instanceColor) crowd.im[p].instanceColor.needsUpdate = true; dirty.clear(); };
  const casual = (P) => dress(P.f, { shirt: P.shirt, pants: P.pants, hair: P.hair, hairColor: P.hairColor, vest: null, suit: null });
  const put = (f, lx, lz, ry, pose, y) => { f.x = X0 + lx; f.z = Z0 + lz; if (ry !== undefined) f.ry = ry; if (pose) f.pose = pose; f.y = y !== undefined ? y : groundY(lx, lz); };

  // roles per shot, filled by cast(mode)
  let walkers = [], driver = null, gateGuard = null, cricket = [], sitters = [];
  let friends = [], chaiwala = null, customer = null, passers = [];
  let hikers = [];
  let team = [], fans = [];
  let grads = [], family = [];
  const SLOTS = [];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) SLOTS.push([35.8 + i * 1.75 + (row % 2) * .85 + (R() - .5) * .3, 27.7 + row * 1.6 + (R() - .5) * .3]);
  const GPOS = [];
  for (let i = 0; i < 14; i++) { const row = Math.floor(i / 5), col = i % 5; GPOS.push([16.4 + col * 2.3 + (row % 2) * 1.1 + (R() - .5) * .5, 19.6 + row * 2.4 + (R() - .5) * .5, (R() - .5) * .6]); }

  function cast(mode) {
    for (const P of pool_) { P.f.visible = false; P.f.parent = null; P.f.speed = 1; P.f.moving = false; }
    walkers = []; driver = gateGuard = chaiwala = customer = null; hikers = []; cricket = []; sitters = []; friends = []; passers = []; team = []; fans = []; grads = []; family = [];
    let k = 0; const take = n => { const a = pool_.slice(k, Math.min(pool_.length, k + n)); k += a.length; return a; };
    if (hero) dress(hero, mode === 3 || mode === 4 ? { shirt: '#1E2226', pants: '#1E2226', suit: '#F4F4F4', tie: false, vest: null } : mode === 2 ? { shirt: '#F2F3F2', pants: C.darkBlue, suit: null, vest: '#1F3A5F' } : { shirt: '#2F6FB0', pants: C.tan, suit: null, vest: null });
    if (mode === 0) {
      walkers = take(NW); walkers.forEach((P, i) => { casual(P); P.f.visible = true; P.lane = [22.6, 25.4, 23.2, 24.8][i % 4]; P.off = i / NW; P.sp = 1.9 + (i % 3) * .2; });
      [driver] = take(1); if (driver) { dress(driver.f, { shirt: '#8A7A5A', pants: C.darkTan, hair: 'short' }); driver.f.visible = true; driver.f.parent = auto; }
      [gateGuard] = take(1); if (gateGuard) { dress(gateGuard.f, { shirt: C.darkTan, pants: C.darkBlue, hair: 'cap', hatColor: C.darkBlue }); gateGuard.f.visible = true; put(gateGuard.f, 16.2, 41.2, -.5, 'idle'); }
      cricket = take(2); cricket.forEach((P, i) => { dress(P.f, { shirt: C.white, pants: C.white, hair: 'short' }); P.f.visible = true; });
      if (hi) { sitters = take(3); sitters.forEach((P, i) => { casual(P); P.f.visible = true; put(P.f, [12.5, 14.6, 31.5][i], [40.2, 40.7, 37.6][i], [-.6, -1.2, -1.9][i], 'sit', 0); }); }
    } else if (mode === 1) {
      friends = take(5); friends.forEach(P => { casual(P); P.f.visible = true; });
      if (friends[0]) put(friends[0].f, 39.2, 38.3, -Math.PI / 2, 'cheer'); // the storyteller, facing the camera
      if (friends[1]) put(friends[1].f, 35.0, 36.6, -1.2, 'clap');           // laughing
      if (friends[2]) put(friends[2].f, 38.8, 40.8, -2.3, 'idle');          // sipping
      if (friends[3]) put(friends[3].f, 33.75, 35.4, -1.7, 'sit', 1.65);     // sitting on his bike
      if (friends[4]) put(friends[4].f, 37.7, 35.9, -.5, 'clap');           // doubled up laughing
      [chaiwala] = take(1); if (chaiwala) { dress(chaiwala.f, { shirt: C.white, pants: '#6C5A3E', hair: 'short', hairColor: '#3B2A20' }); chaiwala.f.visible = true; put(chaiwala.f, 43.6, 40.2, -Math.PI / 2, 'talk'); }
      [customer] = take(1); if (customer) { casual(customer); customer.f.visible = true; put(customer.f, 39.9, 38.0, Math.PI / 2, 'idle'); }
      cricket = take(2); cricket.forEach(P => { dress(P.f, { shirt: C.white, pants: C.white, hair: 'short' }); P.f.visible = true; });
      if (hi) { passers = take(2); passers.forEach((P, i) => { casual(P); P.f.visible = true; P.off = i * .5; }); }
    } else if (mode === 2) {
      hikers = take(4);
      const JK = ['#C0392B', '#2B4C7E', '#D98E04', '#3A5A40'];
      hikers.forEach((P, i) => { dress(P.f, { shirt: P.shirt, pants: pick([C.darkBlue, C.black, C.darkGray]), hair: i === 2 ? 'cap' : P.hair, hatColor: C.red, hairColor: P.hairColor, vest: JK[i] }); P.f.visible = true; P.f.moving = true; });
    } else if (mode === 3) {
      team = take(low ? 2 : 3); team.forEach((P, i) => { dress(P.f, { shirt: CRAN, pants: C.black, hair: P.hair, hairColor: P.hairColor }); P.f.visible = true; put(P.f, [38.2, 43.8, 45.6][i], [23.4, 23.4, 22.6][i], [.3, -.3, -.5][i], 'cheer', DECK * PH); });
      fans = take(NP); fans.forEach((P, i) => { casual(P); P.f.visible = true; const [x, z] = SLOTS[i % SLOTS.length]; put(P.f, x, z, Math.PI + (R() - .5) * .5, i % 4 === 3 ? 'clap' : 'cheer'); P.f.speed = .8 + (i % 3) * .15; });
    } else if (mode === 4) {
      grads = take(NG); grads.forEach((P, i) => { dress(P.f, { shirt: '#1E2226', pants: '#1E2226', hair: P.hair === 'long' ? 'long' : 'short', hairColor: P.hairColor }); P.f.visible = true; const [x, z, ry] = GPOS[i]; put(P.f, x, z, ry, 'idle'); });
      family = take(3);
      const FAM = [{ shirt: C.magenta, pants: '#7A3B1E', hair: 'long', hairColor: '#1E2226' }, { shirt: '#E8E0C8', pants: C.darkGray, hair: 'short', hairColor: '#6C6E68' }, { shirt: C.yellow, pants: C.darkBlue, hair: 'bun', hairColor: '#2B1B12' }];
      family.forEach((P, i) => { dress(P.f, FAM[i]); P.f.visible = true; put(P.f, [30.2, 31.7, 30.9][i], [24.4, 23.6, 26.2][i], [-.6, -.8, -.5][i], ['clap', 'wave', 'cheer'][i]); });
    }
    flushDress();
  }

  /* ================================================================ shots */
  const beats = [
    { cam: { pos: [X0 + 12, 11.5, Z0 + 69], look: [X0 + 25.5, 9.5, Z0 + 33], fov: 38, aperture: .0006 }, mood: 'morning', hold: 7.5,
      title: { kicker: 'Delhi Technological University', big: 'First day.', small: 'BA (Hons) Economics' } },
    { cam: { pos: [X0 + 27.6, 4.9, Z0 + 36.0], look: [X0 + 37.6, 4.1, Z0 + 38.4], fov: 40, aperture: .0013 }, mood: 'day', hold: 7.5,
      title: { big: 'Chai between classes.', small: 'Where every argument started.' } },
    { cam: { pos: [X0 + 38, 10, Z0 + 33.5], look: [X0 + 10, 14.5, Z0 + 29], fov: 47, aperture: .0005, wide: false, dolly: false }, mood: 'golden', hold: 8,
      title: { big: 'First mountain.', small: 'Tungnath, with friends' } },
    { cam: { pos: [X0 + 40, 11, Z0 + 35.5], look: [X0 + 40.2, 6.6, Z0 + 23], fov: 46, aperture: .0013 }, mood: 'night', hold: 7.5,
      title: { big: 'Our club, on stage.', small: 'Vice President, Rotaract · #1 of 60+ clubs' } },
    { cam: { pos: [X0 + 33.5, 4.6, Z0 + 33.5], look: [X0 + 24.8, 6.8, Z0 + 21.5], fov: 42, aperture: .0008 }, mood: 'golden', hold: 7.5,
      title: { big: 'Class of 2023.', small: 'Graduated with 84.6%' } },
  ];

  let bellKick = 0, cfKick = 0;
  const clickables = [
    { object: bell, onClick() { sfx && sfx.play('chime'); bellKick = 1; } },
    { object: trophy, onClick() { sfx && sfx.play('cheer'); cfKick = 1; } },
    { object: auto, onClick() { sfx && sfx.play('horn'); } },
  ];

  /* ================================================================ update */
  const _tp = [0, 0, 0]; let bellRung = false;
  let mode = -1, chimed = false, cheerSnd = false, plSnd = [false, false], oneSnd = false, hornSnd = false, capSnd = 0;
  const pathY = lz => lz < 15.9 ? 5 * PH : lz < 16.9 ? 3 * PH : lz < 17.9 ? 2 * PH : PH;

  function update(dt, t, s) {
    if (!s.here) return;
    // re-cast mid-flight (camera lifted between shots), immediately on a jump
    if (s.beat >= 0 && s.beat !== mode && (s.near >= .5 || mode < 0)) { mode = s.beat; cast(mode); }
    if (mode < 0) { mode = 0; cast(0); }
    const S = s.beat === mode ? s.since : 99;
    const T = Math.floor(t * 12) / 12, ST = Math.floor(S * 12) / 12;
    const night = (window.__film && window.__film.R) ? window.__film.R.night : (mode === 3 ? 1 : 0);

    /* --- night light --- */
    nightG.visible = night > .02;
    for (let i = 0; i < nightMats.length; i++) nightMats[i][0].opacity = nightMats[i][1] * night;
    stageBanner.material.color.setScalar(.55 + .45 * night);
    wash1.position.x = X0 + 41 + Math.sin(t * .9) * 4; wash2.position.x = X0 + 41 - Math.sin(t * .9 + .6) * 4;

    /* --- clock: in shot 1 it ticks from 8:58 to 9:00 and strikes --- */
    let minutes;
    if (mode === 0 && S < 99) minutes = 8 * 60 + 58 + Math.min(2, Math.floor(S / .9)) + Math.max(0, Math.floor((S - 2.7) / 1.0)) * .25;
    else minutes = [9 * 60 + 5, 11 * 60 + 40, 23 * 60 + 15, 20 * 60 + 30, 17 * 60 + 10][mode] + Math.floor(T) * .1;
    minH.rotation.z = -(minutes % 60) / 60 * Math.PI * 2;
    hourH.rotation.z = -((minutes / 60) % 12) / 12 * Math.PI * 2;
    if (mode === 0 && S >= 1.8 && S < 99 && !chimed) { chimed = true; sfx && sfx.play('chime'); bellKick = 1; }
    if (mode !== 0) chimed = false;
    if (bellKick > 0) { bellKick = Math.max(0, bellKick - dt * .28); bell.rotation.z = Math.sin(T * 9) * .55 * bellKick; } else bell.rotation.z = 0;

    /* --- shot 1: the auto pulls up, Pratham climbs out and walks in; freshers stream past --- */
    const SA = mode === 0 ? S : 99;
    {
      let ax;
      if (SA < 2.2) ax = AUTO_STOP + 30 * Math.pow(1 - SA / 2.2, 2);
      else if (SA < 3.6) ax = AUTO_STOP;
      else ax = AUTO_STOP - 4 * Math.pow(SA - 3.6, 2) - 2 * (SA - 3.6);
      auto.visible = mode === 0 && ax > -14;
      auto.position.set(X0 + ax, SA < 2.2 || SA > 3.6 ? Math.abs(Math.sin(T * 18)) * .04 : 0, Z0 + AUTO_Z);
      auto.rotation.y = 0;
      if (mode === 0 && SA > 3.4 && !hornSnd && SA < 99) { hornSnd = true; sfx && sfx.play('horn'); }
      if (mode !== 0) hornSnd = false;
      if (driver) { const f = driver.f; f.x = -1.0; f.y = 1.65; f.z = 0; f.ry = -Math.PI / 2; f.pose = 'sit'; f.visible = auto.visible; }
    }
    walkers.forEach((P, i) => {
      const f = P.f, Lp = 46, u = ((T * P.sp * .5 + P.off * Lp) % Lp);
      const lz = 60 - u, conv = clamp01((19 - lz) / 3.5), lx = P.lane + (24 - P.lane) * conv;
      f.visible = lz > 15.2; put(f, lx, lz, Math.PI, 'walk', pathY(lz)); f.moving = true;
    });
    { let k = 0;
      for (let i = 0; i < NW; i++) {
        const P = walkers[i];
        if (!P || !P.f.visible) { packIM.setMatrixAt(i, hideM); continue; }
        const f = P.f; dummy.position.set(f.x - Math.sin(f.ry) * .82, f.y + 2.85, f.z - Math.cos(f.ry) * .82); dummy.rotation.set(0, f.ry, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); packIM.setMatrixAt(i, dummy.matrix); k++;
      }
      packIM.instanceMatrix.needsUpdate = true; }
    if (gateGuard) gateGuard.f.pose = SA > 2.4 && SA < 4.2 ? 'wave' : 'idle';

    /* --- cricket on the west lawn; in shot 2 the ball gets away and rolls to the chai stall --- */
    const SB = mode === 1 ? S : -1;
    if (cricket.length) {
      const bat = cricket[0].f; put(bat, 10.2, 38.5, Math.PI / 2, mode === 1 && SB > .3 && SB < 1.6 ? 'cheer' : 'idle');
      const bow = cricket[1] && cricket[1].f;
      if (mode === 1 && bow) {
        // the ball: hit at 0.2 s, rolls east along the wall line and stops by the sipping friend's feet
        const bk = clamp01((SB - .2) / 3.4), e = 1 - Math.pow(1 - bk, 2.2);
        let bx = 11 + (37.6 - 11) * e, bz = 39 + (42.1 - 39) * clamp01(bk * 3);
        const chase = clamp01((SB - .6) / 3.6), cx = 14 + (36.4 - 14) * (1 - Math.pow(1 - chase, 1.6)), cz = 38.5 + (41.6 - 38.5) * clamp01(chase * 2.5);
        if (SB < 4.4) { put(bow, cx, cz, Math.atan2(bx - cx, bz - cz), chase < 1 ? 'run' : 'idle'); }
        else if (SB < 5.0) { put(bow, 36.4, 41.6, Math.PI / 2, 'carry'); bx = 37.3; bz = 41.7; }
        else { const back = clamp01((SB - 5.0) / 3.2); put(bow, 36.4 - 24 * back, 41.6 - 2 * back, -Math.PI / 2, 'run'); bx = bow.x - X0 - .3; bz = bow.z - Z0; }
        const lift = SB >= 4.4 ? 2.6 : .34;
        ball.position.set(X0 + bx, lift, Z0 + bz); ball.rotation.z = -bx * 2.6; ball.visible = true;
      } else if (bow) { put(bow, 14.5, 38.5, -Math.PI / 2, Math.sin(t * .8) > .3 ? 'carry' : 'idle'); ball.position.set(X0 + 13.8, 2.6, Z0 + 39.4); ball.visible = mode === 0; }
    } else ball.visible = false;

    /* --- shot 2: chai --- */
    if (mode === 1) {
      const beat = Math.floor(ST / 1.25) % 4;
      if (friends[0]) friends[0].f.pose = beat === 3 ? 'talk' : beat % 2 ? 'wave' : 'cheer';
      if (friends[1]) friends[1].f.pose = beat === 0 ? 'talk' : 'clap';
      if (friends[2]) friends[2].f.pose = SB > 3.8 && SB < 4.6 ? 'point' : beat === 2 ? 'clap' : 'idle';
      if (friends[3]) friends[3].f.pose = 'sit';
      if (friends[4]) friends[4].f.pose = beat === 1 ? 'cheer' : 'clap';
      if (chaiwala) chaiwala.f.pose = beat % 2 ? 'carry' : 'talk';
      passers.forEach((P, i) => { const u = ((T * .9 + P.off * 20) % 20); const lz = i ? 44 - u * 1.3 : 20 + u * 1.3; put(P.f, i ? 23 : 25, lz, i ? Math.PI : 0, 'walk'); P.f.visible = lz > 18 && lz < 44; });
    }
    // steam (always gently curling while the scene is on screen)
    for (let i = 0; i < NST; i++) {
      const src = STSRC[i % STSRC.length], life = 2.4, tau = ((t * (.8 + (i % 3) * .1) + i * .37) % life) / life;
      const y = src[1] + tau * 2.6 * src[3], sc = (.35 + tau * .9) * (tau < .85 ? 1 : (1 - tau) / .15) * (src[3] > .9 ? 1 : .7);
      dummy.position.set(X0 + src[0] + Math.sin(tau * 5 + i) * .35 * tau, y, Z0 + src[2] + Math.cos(tau * 4 + i) * .25 * tau);
      dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(Math.max(.001, sc)); dummy.updateMatrix(); steam.setMatrixAt(i, dummy.matrix);
    }
    steam.instanceMatrix.needsUpdate = true;
    steam.visible = mode === 0 || mode === 1 || mode === 4;

    /* --- shot 3: Tungnath. The line climbs, Pratham tops out first; flags flutter, mist drifts --- */
    const SM = mode === 2 ? S : -1;
    for (let i = 0; i < flagPts.length; i++) {
      const [x, y, z, yaw] = flagPts[i];
      dummy.position.set(X0 + x, y, Z0 + z); dummy.rotation.set(0, yaw + Math.PI / 2 + Math.sin(t * 4 + i * .9) * .35, Math.sin(t * 3 + i) * .12); dummy.scale.setScalar(1); dummy.updateMatrix(); flags.setMatrixAt(i, dummy.matrix);
    }
    flags.instanceMatrix.needsUpdate = true;
    sunM.visible = mode === 2;
    for (let i = 0; i < mist.length; i++) { const m = mist[i], bs = m.userData.base; m.visible = mode === 2; m.position.set(bs[0] + Math.sin(t * .15 + i) * 1.5, bs[1] + Math.sin(t * .2 + i * 2) * .3, bs[2] + Math.sin(t * .11 + i * 3) * 2.5); }
    const topped = mode === 2 && SM >= 3.7;
    if (topped && !bellRung) { bellRung = true; sfx && sfx.play('chime'); }
    if (mode !== 2) bellRung = false;
    templeBell.rotation.z = topped ? Math.sin(T * 8) * .5 * Math.max(0, 1 - (SM - 3.7) / 4) : 0;
    hikers.forEach((P, i) => {
      // the friends climb slower: still on the trail when Pratham tops out, the first one arrives near the end
      const f = P.f, endU = TRAIL.length - 1, u = Math.min(endU, 1.5 + Math.max(0, SM) * .8 - i * 1.2);
      trailAt(u, _tp); const at = u >= endU;
      put(f, _tp[0], _tp[1] + (at ? 2.2 : 0), at ? Math.PI / 2 : -Math.PI / 2, at ? 'cheer' : 'walk', _tp[2]); f.moving = !at;
    });

    /* --- shot 4: the stage --- */
    const SS = mode === 3 ? ST : -1;
    plaques.forEach((pl, i) => { const on = mode === 3 && SS >= 3.8 + i * .7; pl.material.color.setScalar(on ? 1 + .15 * Math.max(0, Math.sin(T * 4 + i)) : .2); if (on && !plSnd[i]) { plSnd[i] = true; sfx && sfx.play('snap'); } });
    if (mode !== 3) plSnd[0] = plSnd[1] = false;
    const oneK = mode === 3 ? sm((SS - 3.0) / .9) : 0;
    one.scale.y = Math.max(.001, Math.floor(oneK * 8) / 8); if (oneK > 0 && !oneSnd) { oneSnd = true; sfx && sfx.play('whoosh'); } if (mode !== 3) oneSnd = false;
    spotMat.opacity = mode === 3 ? (.05 + .025 * Math.sin(t * 3)) * (.5 + night) : 0; for (const m of spots) m.visible = mode === 3;
    if (mode === 3 && SS >= 1.6 && !cheerSnd) { cheerSnd = true; sfx && sfx.play('cheer'); }
    if (mode !== 3) cheerSnd = false;
    const cfOn = mode === 3 && SS >= 1.9;
    if (cfKick > 0) cfKick = Math.max(0, cfKick - dt * .25);
    for (let i = 0; i < NCF; i++) {
      if (!cfOn && cfKick <= 0) { cf.setMatrixAt(i, hideM); continue; }
      const o = i * 8, side = cfP[o], vx = cfP[o + 1], vy = cfP[o + 2], vz = cfP[o + 3], off = cfP[o + 4], sp = cfP[o + 5], spin = cfP[o + 6], ph = cfP[o + 7];
      const life = 5.5, tau = (((cfOn ? SS - 1.9 : (1 - cfKick) * 4) - off) % life + life) % life;
      const ts = (vy + 1.3) / 9.8;
      let y = tau < ts ? vy * tau - 4.9 * tau * tau : (vy * ts - 4.9 * ts * ts) - 1.3 * (tau - ts);
      const drag = (1 - Math.exp(-tau * 1.4)) / 1.4;
      const ox = side > 0 ? 46.3 : 35.7;
      const x = ox + vx * drag + Math.sin(tau * 3 + ph) * .35 * Math.min(1, tau), z = 26.4 + vz * drag + Math.cos(tau * 2.6 + ph) * .3 * Math.min(1, tau);
      y += 2.6;
      const ground = (x > 35 && x < 47 && z > 19 && z < 27) ? DECK * PH : 0;
      if (y < ground + .06) y = ground + .06;
      dummy.position.set(X0 + x, y, Z0 + z);
      const still = y <= ground + .06;
      dummy.rotation.set(still ? 0 : tau * spin + sp, tau * spin * .7, still ? 0 : tau * spin * .4); dummy.scale.setScalar(1); dummy.updateMatrix();
      cf.setMatrixAt(i, dummy.matrix);
    }
    cf.instanceMatrix.needsUpdate = true;
    if (mode === 3) team.forEach((P, i) => { P.f.pose = SS > 1.6 ? 'cheer' : 'clap'; });

    /* --- shot 5: convocation; caps go up together, come down, go up again --- */
    const SG = mode === 4 ? S : -1;
    banner.scale.y = mode === 4 ? Math.max(.001, Math.floor(sm(SG / 1.2) * 10) / 10) : .001;
    banner.visible = mode === 4;
    const CYC = 4.2, cyc = SG < .5 ? -1 : (SG - .5) % CYC, FL = 1.9;
    if (mode === 4 && cyc >= 0 && cyc < .05 && capSnd !== Math.floor((SG - .5) / CYC) + 1) { capSnd = Math.floor((SG - .5) / CYC) + 1; sfx && sfx.play('cheer'); }
    if (mode !== 4) capSnd = 0;
    for (let i = 0; i < NCAP; i++) {
      const f = i < NG ? (grads[i] && grads[i].f) : hero;
      if (mode !== 4 || !f || !f.visible) { capB.setMatrixAt(i, hideM); capS.setMatrixAt(i, hideM); capT.setMatrixAt(i, hideM); continue; }
      const d = (i % 4) * .06, u = cyc - d, flying = u > 0 && u < FL;
      f.pose = flying || (u > -.25 && u < FL + .35) ? 'cheer' : (f === hero ? 'idle' : 'idle');
      let x = f.x, z = f.z, y = f.y + 4.62, rx = 0, rz = 0, ry = f.ry;
      if (flying) {
        const v = 6.4 + (i % 3) * .7, g = 2 * v / FL;
        y += 1.2 + v * u - .5 * g * u * u - 1.2 * (u / FL);
        x += Math.sin(i * 2.1) * 1.4 * Math.sin(u / FL * Math.PI); z += Math.cos(i * 1.7) * 1.0 * Math.sin(u / FL * Math.PI);
        rx = u * (3 + i % 3); rz = u * (2 + (i % 2) * 2); ry += u * 4;
      } else if (f.pose === 'cheer') y += Math.max(0, Math.sin(((Math.floor(t * 12) / 12) * f.speed + f.phase) * 8)) * .45;
      dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.setScalar(1); dummy.updateMatrix();
      capB.setMatrixAt(i, dummy.matrix); capS.setMatrixAt(i, dummy.matrix); capT.setMatrixAt(i, dummy.matrix);
    }
    capB.instanceMatrix.needsUpdate = capS.instanceMatrix.needsUpdate = capT.instanceMatrix.needsUpdate = true;
    if (mode === 4 && family.length) { family[0].f.pose = 'clap'; if (family[1]) family[1].f.pose = cyc >= 0 && cyc < 2.2 ? 'cheer' : 'wave'; }

    /* --- Pratham --- */
    if (hero) {
      hero.parent = null; pack.visible = mode <= 2;
      if (mode === 0) {
        if (SA < 2.4) {           // riding in the back of the auto
          hero.parent = auto; hero.x = 1.3; hero.y = 1.65; hero.z = 0; hero.ry = -Math.PI / 2; hero.pose = 'sit'; hero.visible = auto.visible; pack.visible = false;
        } else {
          hero.visible = true;
          // out on the north side, round to the gate, up the path; stops and looks up at the tower
          const w = Math.max(0, ST - 2.4) * 2.3;
          let lx, lz, ry;
          if (w < 4.6) { const k = w / 4.6; lx = 29.8 - 5.6 * k; lz = 44.6 - 1.6 * k; ry = Math.atan2(-5.6, -1.6); }
          else { lx = 24.2; lz = Math.max(36.5, 43 - (w - 4.6)); ry = Math.PI; }
          const stopped = lz <= 36.5;
          put(hero, lx, lz, ry, stopped ? 'idle' : 'walk');
          if (stopped) hero.ry = Math.PI + Math.sin(t * .4) * .12;
        }
      } else if (mode === 1) {
        const beat = Math.floor(ST / 1.25) % 4;
        put(hero, 35.9, 40.9, Math.PI + .75, beat === 1 || beat === 3 ? 'clap' : 'talk');
      } else if (mode === 2) {
        const u = Math.min(TRAIL.length - 1, .3 + Math.max(0, S) * 2.6), up = u >= TRAIL.length - 1;
        trailAt(u, _tp); put(hero, _tp[0], _tp[1], up ? Math.PI / 2 : -Math.PI / 2, up ? 'cheer' : 'walk', _tp[2]);
      } else if (mode === 3) {
        const lift = sm((ST - 1.0) / .8);
        put(hero, 41, 22.8, 0, S < 1.0 ? 'wave' : lift < 1 ? 'carry' : 'cheer', DECK * PH);
      } else if (mode === 4) {
        put(hero, 28.6, 23.6, -.45, undefined);
      }
      hero.speed = 1;
      const bob = hero.pose === 'cheer' ? Math.max(0, Math.sin((T * hero.speed + hero.phase) * 8)) * .45 : hero.pose === 'walk' ? Math.abs(Math.cos((T * hero.speed + hero.phase) * 7)) * .08 : 0;
      pack.position.set(hero.x, hero.y + bob + 2.05 - (hero.pose === 'sit' ? 1.25 : 0), hero.z); pack.rotation.y = hero.ry;
      if (mode === 1) { pack.position.set(X0 + 33.0, 0, Z0 + 36.8); pack.rotation.y = 2.2; }   // dropped on the grass
      if (mode === 3) {
        const lift = sm((ST - 1.0) / .8);
        const hx = hero.x, hz = hero.z + .15, hy = hero.y + bob + 4.7;
        trophy.position.set(trX + (hx - trX) * lift, 10 * PH + (hy - 10 * PH) * lift + Math.sin(lift * Math.PI) * 1.2, trZ + (hz - trZ) * lift);
        trophy.rotation.y = lift * Math.PI * 2; trophy.scale.setScalar(.55);
      } else { trophy.position.set(trX, 10 * PH, trZ); trophy.rotation.y = .3; trophy.scale.setScalar(.55); }
    }
  }

  // initial state so a still frame is right
  update(0, 0, { here: true, beat: 0, since: 6, near: 1 });
  const pieces = b.stats().pieces - p0;
  console.log('[dtu] pieces', pieces, 'figures', F.length);
  window.__dtuStats = { pieces, figures: F.length };

  return { group, beats, update, clickables, onBeat(i) {} };
}
