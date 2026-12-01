/* dtu.js: Delhi Technological University (BA (Hons) Economics, graduated 2023). The first scene after the
   aerial opening. A handsome red-brick campus: academic block with white trim and a clock tower, steps, a lawn
   quad with paths, a gateway arch, a library with a big picture window, and an outdoor club stage.
   Beat 1  morning: students stream through the gate, the clock strikes nine (chime, bell swings), Pratham
           (a student here: blue shirt, chinos, orange backpack) walks to class; the results board counts to 84.6%.
   Beat 2  through the library window: a supply-and-demand chart chalks itself line by line, Pratham at the board;
           the ranking board shows Top 5% of 120 (econometrics), then flips to Top 10% of 52 (finance electives).
   Beat 3  the Rotaract stage: the crowd gathers and cheers, Pratham lifts the trophy, confetti flies, a "#1" sign
           rises over the stage and two award plaques light up.
   Local coordinates: lx 0..48 (west → east), lz 0..48 (north → south); world = plot.x0 + lx, plot.z0 + lz. */

const BR = ['#9A3522', '#A63C27', '#8C2F1F'];          // red brick (three firings)
const CRAN = '#B8164F';                               // club cranberry
const ROOF = '#5A6670';                               // slate
const COPPER = C_ => C_.sandGreen;                    // patina spire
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
  const lamp = (x, z, h = 12) => {
    for (let y = 0; y < h; y += 3) L.round(x, y, z, C.black, { h: 3, studs: false });
    L.plate(x - .5, h, z - .5, 2, 2, C.black, { studs: false }); L.round(x, h + 1, z, C.tYellow, { h: 2, mat: 'glow', studs: false }); L.cone(x, h + 3, z, C.black, { h: 1 });
  };
  const flowers = (x0, z, len) => {
    L.plates(x0, 0, z, len, 1, C.darkGreen);
    for (let x = x0; x < x0 + len; x++) {
      if (R() < .55) L.leaf(x + .5, 1.6, z + .5, .62, pick([C.green, C.brightGreen]));
      else L.round(x, 1, z, pick([C.coral, C.yellow, C.white, C.magenta, C.orange, C.red]), { h: 1 });
    }
  };

  /* ================================================================ ground: paths, plaza, pavement */
  L.tiles(0, 0, 44, 48, 4, C.lightGray);                                     // pavement outside the gate
  for (let x = 1; x < 48; x += 4) L.tile(x, 1, 47, 2, 1, C.white);           // kerb stripes
  L.tiles(21, 0, 18, 1, 26, C.darkTan); L.tiles(26, 0, 18, 1, 26, C.darkTan); // main path edging
  L.tiles(22, 0, 18, 4, 26, C.tan);                                          // main path (gate → steps)
  L.tiles(14, 0, 32, 7, 2, C.sand); L.tiles(27, 0, 32, 8, 2, C.sand);        // cross path (library ↔ stage)
  L.tiles(6, 0, 15, 13, 3, C.lightGray); L.tiles(29, 0, 15, 13, 3, C.lightGray);   // plaza
  if (hi) for (let x = 7; x < 42; x += 3) { if (x >= 18 && x < 30) continue; L.tile(x, 1, 16, 1, 1, C.white); }
  // the library apron and the stage forecourt
  L.tiles(1, 0, 31, 13, 3, C.lightGray);
  L.tiles(35, 0, 27, 12, 1, C.darkGray);

  /* ================================================================ the academic block */
  // walls: stone plinth, red brick, white bands under each floor of windows, white cornice
  const MAIN = brickCourses(8, { 0: C.tan, 4: C.white });
  const winHoles = [];
  for (let x = 2; x < 34; x += 4) { if (x >= 14 && x < 22) continue; winHoles.push({ at: x, len: 2, from: 1, to: 3 }, { at: x, len: 2, from: 5, to: 7 }); }
  winHoles.push({ at: 17, len: 2, from: 1, to: 5 });                           // behind the tower door
  // façade (lz 13) with quoined corners: the corner columns are laid separately, alternating red/white
  L.wall(7, 0, 13, 34, 'x', 8, MAIN, { holes: winHoles.map(h => Object.assign({}, h, { at: h.at - 1 })) });
  for (const x of [6, 41]) for (let r = 0; r < 8; r++) L.brick(x, r * 3, 13, 1, 1, r % 2 ? C.white : BR[0], { studs: false });
  L.wall(6, 0, 3, 36, 'x', 8, MAIN);                                       // back
  L.wall(6, 0, 4, 9, 'z', 8, MAIN); L.wall(41, 0, 4, 9, 'z', 8, MAIN);    // sides
  // window panes (recessed), white sills and heads
  for (const h of winHoles) {
    if (h.at === 17) continue;
    const x = 6 + h.at;
    for (let r = h.from; r < h.to; r++) L.brick(x, r * 3, 13.35, 2, .4, C.tLightBlue, { mat: 'trans', studs: false });
    L.brick(x, h.from * 3, 12.7, 2, .2, '#26323C', { h: (h.to - h.from) * 3, studs: false });   // dark interior behind the glass
    L.tile(x - .25, h.from * 3 - 1, 14, 2.5, .5, C.white);                  // sill
    if (hi) L.brick(x + .9, h.from * 3, 13.3, .2, .25, C.white, { h: 6, studs: false });   // mullion
  }
  // cornice and roof
  L.plates(5, 24, 2, 38, 13, C.white, { studs: false });
  for (let x = 6; x < 42; x += 4) { if (x >= 18 && x < 30) continue; L.slope(x, 25, 12, 4, 's', ROOF); L.slope(x, 25, 3, 4, 'n', ROOF); }
  L.slope(18, 25, 3, 4, 'n', ROOF); L.slope(26, 25, 3, 4, 'n', ROOF);
  L.fill(6, 25, 5, 36, 3, 7, ROOF, { top: 'tile' });
  L.fill(18, 25, 12, 3, 3, 2, ROOF, { top: 'tile' }); L.fill(27, 25, 12, 3, 3, 2, ROOF, { top: 'tile' });
  // dormers with round windows
  if (hi) for (let x = 8; x < 41; x += 6) { if (x > 17 && x < 29) continue; L.round(x, 28, 8, C.white, { h: 1 }); }   // roof vents

  /* ================================================================ the clock tower */
  const TOWER = brickCourses(18, { 0: C.tan, 4: C.white, 9: C.white, 14: C.white, 17: C.white });
  L.wall(21, 0, 9, 6, 'x', 18, TOWER);
  L.wall(21, 0, 14, 6, 'x', 18, TOWER, { holes: [{ at: 2, len: 2, from: 1, to: 5 }, { at: 1, len: 4, from: 15, to: 17 }] });
  L.wall(21, 0, 10, 4, 'z', 18, TOWER, { holes: [{ at: 1, len: 2, from: 15, to: 17 }] });
  L.wall(26, 0, 10, 4, 'z', 18, TOWER, { holes: [{ at: 1, len: 2, from: 15, to: 17 }] });
  L.brick(23, 4, 14.55, 2, .3, C.reddishBrown, { h: 11, studs: false });   // double doors
  L.brick(22.6, 15, 15, 2.8, .4, C.white, { h: 1, studs: false });          // door head
  if (hi) for (const x of [21.6, 25.4]) L.round(x - .5, 4, 15, C.white, { h: 11, studs: false });   // portico columns
  // the clock (print + animated hands), framed by white plates
  L.plates(21, 29, 15, 6, 1, C.white, { studs: false }); L.plates(21, 41, 15, 6, 1, C.white, { studs: false });
  const CLK = { cx: 24, cy: 35 * PH, z: 15.06, r: 1.75 };
  L.print(24 - 1.9, 35 - 1.9 / PH, 15.02, 3.8, 3.8, (g, w, h) => {
    g.clearRect(0, 0, w, h); const c = w / 2;
    g.fillStyle = '#C9A13A'; g.beginPath(); g.arc(c, c, c * .98, 0, 7); g.fill();
    g.fillStyle = '#FBF7EA'; g.beginPath(); g.arc(c, c, c * .88, 0, 7); g.fill();
    g.strokeStyle = '#1E2226';
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r0 = i % 5 ? c * .8 : c * .7; g.lineWidth = i % 5 ? w * .006 : w * .022; g.beginPath(); g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); g.lineTo(c + Math.sin(a) * c * .85, c - Math.cos(a) * c * .85); g.stroke(); }
    const RN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; text(g, RN[i], c + Math.sin(a) * c * .55, c - Math.cos(a) * c * .55, w * .075, '#1E2226', 700); }
  }, { face: 's', transparent: true, px: 96 });
  const handMat = new THREE.MeshStandardMaterial({ color: '#1E2226', roughness: .4 });
  const hourG = new THREE.BoxGeometry(.2, 1.0, .06); hourG.translate(0, .38, 0);
  const minG = new THREE.BoxGeometry(.13, 1.45, .06); minG.translate(0, .6, .04);
  const hourH = new THREE.Mesh(hourG, handMat), minH = new THREE.Mesh(minG, handMat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .16, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#C9A13A', metalness: .8, roughness: .3 }));
  for (const m of [hourH, minH, hub]) { m.position.set(X0 + CLK.cx, CLK.cy, Z0 + CLK.z + .05); m.castShadow = true; group.add(m); }
  // belfry bell
  const bellG = new THREE.LatheGeometry([[0, 0], [.95, 0], [.9, .15], [.62, .5], [.5, 1.1], [.42, 1.35], [0, 1.4]].map(([a, c]) => new THREE.Vector2(a, c)), 20);
  bellG.translate(0, -1.4, 0);
  const bell = new THREE.Mesh(bellG, new THREE.MeshStandardMaterial({ color: '#D8A93A', metalness: .9, roughness: .28, side: THREE.DoubleSide }));
  bell.position.set(X0 + 24, 17 * 3 * PH - .1, Z0 + 12); bell.castShadow = true; group.add(bell);
  // tower roof: white cornice, hipped slate, copper spire, gold finial
  L.plates(20, 54, 8, 8, 8, C.white, { studs: false });
  L.slope(21, 55, 13, 6, 's', COPPER(C)); L.slope(21, 55, 9, 6, 'n', COPPER(C));
  L.slope(25, 55, 11, 2, 'e', COPPER(C)); L.slope(21, 55, 11, 2, 'w', COPPER(C));
  L.brick(23, 55, 11, 2, 2, COPPER(C), { studs: false });
  L.round(23, 58, 11, C.white, { d: 2, h: 3, studs: false }); L.cone(23, 61, 11, COPPER(C), { d: 2, h: 7 });
  L.round(23.5, 68, 11.5, C.gold, { h: 2, mat: 'metal', studs: false });
  if (hi) for (const [x, z] of [[20, 8], [27, 8], [20, 15], [27, 15]]) L.round(x, 54, z, C.white, { h: 3 });

  // steps up to the tower door
  L.fill(19, 0, 17, 10, 2, 1, C.lightGray, { kind: 'plate' });
  L.fill(19, 0, 16, 10, 3, 1, C.lightGray, { top: 'tile' });
  L.fill(19, 0, 15, 10, 4, 1, C.lightGray, { kind: 'plate' });
  L.tiles(19, 4, 15, 10, 1, C.white);
  if (hi) { flowers(7, 14, 12); flowers(29, 14, 12); }
  else { L.plates(7, 0, 14, 12, 1, C.darkGreen); L.plates(29, 0, 14, 12, 1, C.darkGreen); }
  // urns either side of the steps
  for (const x of [18, 29]) { L.round(x, 0, 17, C.white, { h: 3, studs: false }); if (hi) L.leaf(x + .5, 4.2, 17.5, .9, C.brightGreen); }

  /* ================================================================ the gateway arch and boundary wall */
  const GATE = brickCourses(8, { 0: C.tan, 7: C.white });
  for (const x of [17, 29]) {
    for (let r = 0; r < 5; r++) { const c = r === 0 ? C.tan : r % 2 ? BR[2] : BR[0]; L.brick(x, r * 3, 42, 2, 2, c, { studs: false }); if (hi && r % 2) { L.tile(x - .15, r * 3 + 1, 42 - .15, 2.3, 2.3, C.white); } }
    L.plates(x - .5, 15, 41.5, 3, 3, C.white, { studs: false });
  }
  // the arch beam with its sign (both faces) and corbels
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
  // boundary wall with railings and pots
  for (const [x0, len] of [[0, 17], [31, 17]]) {
    L.wall(x0, 0, 43, len, 'x', 2, [C.tan, BR[0]]);
    L.plates(x0, 6, 43, len, 1, C.white, { studs: false });
    if (hi) for (let x = x0 + 1; x < x0 + len; x += 2) L.brick(x + .35, 7, 43.35, .3, .3, C.black, { h: 5, studs: false, mat: 'metal' });
    if (hi) L.brick(x0, 12, 43.3, len, .4, C.black, { h: 1, studs: false, mat: 'metal' });
  }

  /* ================================================================ lawn furniture, trees, lamps */
  if (hi) {
    for (const z of [22, 30, 38]) { lamp(20, z); lamp(27, z); }
    for (const [x, z] of [[2.5, 8], [45.5, 8], [3, 16], [45.5, 15], [15, 38], [40.5, 39.5], [16, 20], [32, 19.5]]) tree(b, X0 + x, Z0 + z, 0, 'round', .95 + R() * .2, R);
    tree(b, X0 + 46, Z0 + 40, 0, 'pine', 1, R); tree(b, X0 + 1.5, Z0 + 40, 0, 'pine', 1, R);
    for (const [x, z] of [[46, 31], [2, 36], [46, 36]]) tree(b, X0 + x, Z0 + z, 0, 'bush', 1, R);
    // benches along the cross path
    for (const x of [15, 29]) { L.brick(x, 0, 34.2, 1, 1, C.darkGray, { h: 2, studs: false }); L.brick(x + 3, 0, 34.2, 1, 1, C.darkGray, { h: 2, studs: false }); L.plate(x, 2, 34, 4, 1, C.reddishBrown); L.brick(x, 3, 34.8, 4, .3, C.reddishBrown, { h: 3, studs: false }); }
    // bins, a bike rack, a notice pillar
    L.round(20, 0, 33.5, C.darkGreen, { h: 4 }); L.round(27, 0, 31, C.darkGreen, { h: 4 });
    for (let i = 0; i < 4; i++) { L.round(8 + i * 1.5, 0, 35.2, C.black, { h: 3, studs: false, mat: 'rubber' }); L.plate(7.8 + i * 1.5, 3, 35, 1.4, 1, pick([C.red, C.blue, C.yellow, C.green]), { studs: false }); }
    L.plate(7.5, 0, 35, 6, 1, C.darkGray);
    // flower beds round the lawn corners
    flowers(14, 41, 6); flowers(28, 41, 6); flowers(1, 41, 12);
  } else {
    for (const [x, z] of [[2.5, 8], [45.5, 8], [15, 38], [40.5, 39.5]]) tree(b, X0 + x, Z0 + z, 0, 'round', 1, R);
    lamp(20, 30); lamp(27, 30);
  }

  /* ================================================================ the results board (beat 1) */
  let resV = 84.6, resDrawn = -1;
  for (const x of [32.2, 36.4]) L.round(x, 0, 39.2, C.darkGray, { h: 12, studs: false });
  L.brick(31.9, 5, 39.0, 5.2, .5, C.darkGray, { h: 8, studs: false });
  const resBoard = L.print(32.0, 5.3, 39.53, 5.0, 2.8, (g, w, h) => {
    g.fillStyle = '#16324A'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#E07A2E'; g.fillRect(0, 0, w, h * .2);
    text(g, 'RESULTS · CLASS OF 2023', w / 2, h * .105, h * .12, '#fff');
    text(g, 'BA (Hons) Economics', w / 2, h * .32, h * .12, '#BFD6E6', 700);
    text(g, resV.toFixed(1) + '%', w / 2, h * .62, h * .36, resV > 84.5 ? '#FFD166' : '#fff');
    g.fillStyle = '#2A4A64'; g.fillRect(w * .1, h * .85, w * .8, h * .06);
    g.fillStyle = '#FFD166'; g.fillRect(w * .1, h * .85, w * .8 * resV / 100, h * .06);
  }, { face: 's', glow: true, px: 80 });

  /* ================================================================ the library (beat 2) */
  const LIB = brickCourses(8, { 0: C.tan, 6: C.white });
  L.wall(0, 0, 19, 14, 'x', 8, LIB);
  L.wall(0, 0, 20, 10, 'z', 8, LIB); L.wall(13, 0, 20, 10, 'z', 8, LIB, { holes: [{ at: 6, len: 2, from: 0, to: 3 }] });
  L.wall(0, 0, 30, 14, 'x', 8, LIB, { holes: [{ at: 2, len: 10, from: 1, to: 6 }] });
  // picture window: white frame, a transom, clerestory glass above it
  L.brick(1.5, 2, 30.6, 11, .8, C.white, { h: 1, studs: false });                   // sill
  L.brick(1.6, 3, 30.2, .4, .6, C.white, { h: 15, studs: false }); L.brick(12, 3, 30.2, .4, .6, C.white, { h: 15, studs: false });
  L.brick(2, 15, 30.2, 10, .6, C.white, { h: 1, studs: false });                // transom
  for (let x = 2; x < 12; x += 2) { L.brick(x, 16, 30.3, 2, .4, C.tLightBlue, { mat: 'trans', studs: false, h: 2 }); if (hi) L.brick(x + 1.9, 16, 30.25, .2, .5, C.white, { h: 2, studs: false }); }
  L.tiles(0, 24, 19, 14, 1, C.white); L.tiles(0, 24, 30, 14, 1, C.white); L.tiles(0, 24, 20, 1, 10, C.white); L.tiles(13, 24, 20, 1, 10, C.white);
  L.tiles(1, 24, 20, 12, 10, C.tLightBlue, { mat: 'trans' });                  // glass roof: the reading room is full of light
  for (const x of [4, 7, 10]) L.plate(x, 24, 20, .4, 10, C.white, { studs: false });
  L.print(4, 19.6, 31.02, 6, 1.1, (g, w, h) => { g.fillStyle = '#F6F1E4'; g.fillRect(0, 0, w, h); text(g, 'LIBRARY', w / 2, h * .55, h * .6, '#7A2414', 800); }, { face: 's', px: 64 });
  // floor and bookshelves
  for (let z = 20; z < 30; z++) L.tiles(1, 0, z, 12, 1, z % 2 ? C.nougat : C.tan);
  const BOOK = [C.red, C.blue, C.yellow, C.green, C.orange, C.darkBlue, C.white, C.magenta, C.teal, C.darkRed];
  for (const x of [1]) for (let lv = 0; lv < 4; lv++) {
    L.plate(x, lv * 5, 21, 1, 9, C.reddishBrown);
    for (let z = 21; z < 30; z += 1) if (R() < .85) L.brick(x + .1, lv * 5 + 1, z + .05, .8, .9, pick(BOOK), { h: 3 + Math.floor(R() * 2), studs: false });
  }
  // the chalkboard: wooden frame, chalk tray, the board itself (redrawn as the chart chalks itself)
  L.brick(4.6, 4.2, 20, 6.8, .35, C.reddishBrown, { h: 10.6, studs: false });
  L.brick(4.6, 4.2, 20, 6.8, .9, C.reddishBrown, { h: 1, studs: false });
  if (hi) for (let i = 0; i < 4; i++) L.brick(5 + i * .5, 5.2, 20.5, .35, .15, i ? C.white : C.yellow, { h: .4, studs: false });
  let chalkP = 1, chalkDrawn = -1;
  const lineTo = (g, x0, y0, x1, y1, k) => { if (k <= 0) return; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); g.stroke(); };
  const curve = (g, f, k, n = 40) => { if (k <= 0) return; g.beginPath(); for (let i = 0; i <= n * k; i++) { const [x, y] = f(i / n); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); };
  const seg = (p, a, c) => clamp01((p - a) / (c - a));
  const drawChalk = (g, w, h) => {
    const p = chalkP;
    g.fillStyle = '#26443A'; g.fillRect(0, 0, w, h);
    // old smudges
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = 'rgba(220,235,225,.05)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, w * (.05 + r() * .1), h * (.03 + r() * .06), r() * 3, 0, 7); g.fill(); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    // title, written left to right
    const tk = seg(p, 0, .1);
    if (tk > 0) { g.save(); g.beginPath(); g.rect(0, 0, w * .06 + w * .6 * tk, h * .2); g.clip(); text(g, 'Supply & Demand', w * .06, h * .1, h * .1, '#EEEDE4', 700, 'left'); g.restore(); }
    const ox = w * .2, oy = h * .86, ax = w * .64, ay = h * .64;     // axes origin and lengths
    g.strokeStyle = '#EEEDE4'; g.lineWidth = h * .014;
    lineTo(g, ox, oy, ox, oy - ay, seg(p, .06, .14)); lineTo(g, ox, oy, ox + ax, oy, seg(p, .1, .18));
    if (p > .18) { text(g, 'P', ox - w * .04, oy - ay + h * .04, h * .085, '#EEEDE4', 700); text(g, 'Q', ox + ax - w * .01, oy + h * .07, h * .085, '#EEEDE4', 700); }
    // demand (falls), supply (rises)
    g.lineWidth = h * .02;
    g.strokeStyle = '#F2EFE4'; curve(g, u => [ox + ax * (.06 + u * .82), oy - ay * (.92 - u * .78) - Math.sin(u * 3.14) * h * .02], seg(p, .18, .36));
    if (p > .36) text(g, 'D', ox + ax * .92, oy - ay * .12, h * .09, '#F2EFE4', 800);
    g.strokeStyle = '#F7D66B'; curve(g, u => [ox + ax * (.06 + u * .82), oy - ay * (.1 + u * .78) + Math.sin(u * 3.14) * h * .02], seg(p, .36, .54));
    if (p > .54) text(g, 'S', ox + ax * .92, oy - ay * .92, h * .09, '#F7D66B', 800);
    // equilibrium: dashed guides and a dot
    const ex = ox + ax * .47, ey = oy - ay * .51;
    const ek = seg(p, .54, .66);
    if (ek > 0) {
      g.setLineDash([h * .03, h * .025]); g.lineWidth = h * .01; g.strokeStyle = '#9FE0FF';
      lineTo(g, ex, ey, ox, ey, ek); lineTo(g, ex, ey, ex, oy, ek); g.setLineDash([]);
      g.fillStyle = '#9FE0FF'; g.beginPath(); g.arc(ex, ey, h * .022 * ek, 0, 7); g.fill();
    }
    if (p > .7) { text(g, 'P*', ox - w * .045, ey, h * .075, '#9FE0FF', 700); text(g, 'Q*', ex, oy + h * .07, h * .075, '#9FE0FF', 700); }
    // demand shifts right: D', an arrow and a new equilibrium
    const dk = seg(p, .74, .9);
    if (dk > 0) {
      g.strokeStyle = '#FF9E7A'; g.lineWidth = h * .018;
      curve(g, u => [ox + ax * (.2 + u * .76), oy - ay * (.98 - u * .7) - Math.sin(u * 3.14) * h * .02], dk);
      g.lineWidth = h * .012; lineTo(g, ox + ax * .3, oy - ay * .72, ox + ax * .46, oy - ay * .72, dk);
      if (dk >= 1) { g.beginPath(); g.moveTo(ox + ax * .46, oy - ay * .72); g.lineTo(ox + ax * .42, oy - ay * .76); g.moveTo(ox + ax * .46, oy - ay * .72); g.lineTo(ox + ax * .42, oy - ay * .68); g.stroke(); }
    }
    if (p > .9) { text(g, "D'", ox + ax * 1.0, oy - ay * .3, h * .09, '#FF9E7A', 800); const k = seg(p, .9, 1); g.fillStyle = '#FF9E7A'; g.beginPath(); g.arc(ox + ax * .6, oy - ay * .63, h * .024 * k, 0, 7); g.fill(); }
    // a little note in the corner
  };
  const chalk = L.print(5, 5.4, 20.38, 6.0, 3.5, drawChalk, { face: 's', glow: true, px: 110 });
  chalk.material.color.setScalar(.92);
  // desks and stools for the students
  for (const dz of [25, 27.5]) for (const dx of [2, 9]) {
    L.brick(dx, 0, dz, 1, 1, C.reddishBrown, { h: 6, studs: false }); L.brick(dx + 2, 0, dz, 1, 1, C.reddishBrown, { h: 6, studs: false });
    L.tile(dx - .2, 6, dz - .2, 3.4, 1.4, C.tan);
    if (hi) { L.tile(dx + .4, 7, dz, 1, 1, C.white); L.tile(dx + 1.6, 7, dz + .2, .8, 1, C.red); }
  }
  // the ranking board (flips on its vertical axis: Top 5% → Top 10%)
  const rankA = ctx.assembly();
  rankA.brick(-1.5, -6, -.12, 3.0, .24, C.reddishBrown, { h: 12, studs: false });
  const drawRank = (front) => (g, w, h) => {
    g.fillStyle = '#16324A'; g.fillRect(0, 0, w, h);
    g.fillStyle = front ? '#E07A2E' : '#2E9E6B'; g.fillRect(0, 0, w, h * .2);
    text(g, front ? 'APPLIED ECONOMETRICS' : 'FINANCE ELECTIVES', w / 2, h * .105, h * .09, '#fff');
    text(g, front ? 'TOP 5%' : 'TOP 10%', w / 2, h * .42, h * .25, '#FFD166', 900);
    text(g, front ? 'of 120' : 'of 52 · distinction', w / 2, h * .62, h * .1, '#DCE8F0', 700);
    const n = front ? 20 : 10, cw = w * .8 / n;
    for (let i = 0; i < n; i++) { g.fillStyle = i === 0 ? '#FFD166' : '#2E506E'; g.fillRect(w * .1 + i * cw + cw * .12, h * .76, cw * .76, h * .13); }
  };
  rankA.print(-1.4, -5.5, .125, 2.8, 2.2, drawRank(true), { face: 's', glow: true, px: 110 });
  rankA.print(-1.4, -5.5, -.125, 2.8, 2.2, drawRank(false), { face: 'n', glow: true, px: 110 });
  const rank = rankA.finish(); const [rkx, rkz] = W(2.9, 20.9); rank.position.set(rkx, 5.3, rkz); group.add(rank);

  /* ================================================================ the Rotaract stage (beat 3) */
  L.fill(35, 0, 19, 12, 4, 8, C.darkGray, { kind: 'plate' });
  L.tiles(35, 4, 19, 12, 7, C.reddishBrown);
  L.tiles(35, 4, 26, 12, 1, C.yellow);                                        // stage lip
  for (let x = 35; x < 47; x += 2) L.print(x + .1, .2, 27.02, 1.8, .55, (g, w, h) => { g.fillStyle = CRAN; g.fillRect(0, 0, w, h); g.fillStyle = '#F2CD37'; g.beginPath(); g.arc(w / 2, h / 2, h * .3, 0, 7); g.fill(); }, { face: 's', px: 48 });
  L.fill(32, 0, 23, 1, 1, 3, C.lightGray, { kind: 'plate' }); L.fill(33, 0, 23, 1, 2, 3, C.lightGray, { kind: 'plate' }); L.fill(34, 0, 23, 1, 3, 3, C.lightGray, { kind: 'plate' });   // side steps
  L.wall(35, 0, 18, 12, 'x', 11, [C.darkBlue, C.darkBlue, C.darkBlue, CRAN, C.darkBlue, C.darkBlue, C.darkBlue, C.darkBlue, C.darkBlue, C.darkBlue, CRAN]);
  L.wall(34, 0, 18, 1, 'x', 12, C.lightGray); L.wall(47, 0, 18, 1, 'x', 12, C.lightGray);
  L.print(36, 24.5, 19.02, 10, 2.1, (g, w, h) => {
    g.fillStyle = CRAN; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#F2CD37'; g.lineWidth = h * .05; g.strokeRect(h * .06, h * .06, w - h * .12, h - h * .12);
    g.fillStyle = '#F2CD37'; g.beginPath(); g.arc(h * .55, h * .5, h * .28, 0, 7); g.fill(); g.fillStyle = CRAN; g.beginPath(); g.arc(h * .55, h * .5, h * .12, 0, 7); g.fill();
    text(g, 'Rotaract Club of USME', w * .53, h * .43, h * .34, '#fff', 800);
    text(g, 'DISTRICT 3012', w * .53, h * .78, h * .15, '#F2CD37', 700);
  }, { face: 's', px: 80 });
  // the two award plaques (light up)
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
  // truss, spotlights, speakers, mic stand, the trophy pedestal
  for (const x of [35, 46]) for (let y = 0; y < 33; y += 3) L.round(x, y, 26, C.black, { h: 3, studs: false, mat: 'metal' });
  L.plates(35, 33, 26, 12, 1, C.black, { studs: false }); L.plates(35, 34, 26, 12, 1, C.darkGray);
  const spots = [];
  for (const x of [37, 40, 43]) { L.brick(x, 31, 26, 1, 1, C.black, { h: 2, studs: false }); }
  for (const x of [36, 46]) { L.fill(x - .5, 5, 24.4, 1, 6, 2, C.black); if (hi) L.round(x - .5, 7, 25.4, C.darkGray, { h: 1, studs: false }); }
  L.fill(40, 5, 24.2, 2, 4, 2, C.white, { kind: 'plate' }); L.tile(40, 9, 24.2, 2, 2, C.gold, { mat: 'metal' });
  if (hi) { L.round(38.2, 5, 24.8, C.black, { h: 9, studs: false, mat: 'metal' }); L.round(38.2, 14, 24.8, C.darkGray, { h: 1 }); }
  // spot beams (glow cones hanging from the truss, brighten in beat 3)
  const spotMat = new THREE.MeshBasicMaterial({ color: '#FFE7A0', transparent: true, opacity: .0, depthWrite: false, toneMapped: false });
  const spotG = new THREE.ConeGeometry(1.7, 10.4, 20, 1, true); spotG.translate(0, -5.2, 0);
  for (const x of [37.5, 40.5, 43.5]) { const m = new THREE.Mesh(spotG, spotMat); const [wx, wz] = W(x, 26.5); m.position.set(wx, 31 * PH, wz); m.rotation.x = -.3; group.add(m); spots.push(m); }
  // trophy
  const trA = ctx.assembly();
  trA.brick(-.75, 0, -.75, 1.5, 1.5, C.black, { h: 2, studs: false });
  trA.round(-.5, 2, -.5, C.gold, { h: 3, mat: 'metal', studs: false });
  trA.round(-1, 5, -1, C.gold, { d: 2, h: 5, mat: 'metal', studs: false });
  trA.brick(-1.45, 6, -.15, .5, .3, C.gold, { h: 3, mat: 'metal', studs: false }); trA.brick(.95, 6, -.15, .5, .3, C.gold, { h: 3, mat: 'metal', studs: false });
  trA.round(-.5, 10, -.5, C.gold, { h: 1, mat: 'metal' });
  const trophy = trA.finish(); group.add(trophy);
  const [trX, trZ] = W(41, 25.2);
  // the "#1" sign that rises over the backdrop
  const oneA = ctx.assembly();
  oneA.brick(-2.2, 0, -.2, 4.4, .4, C.gold, { h: 8, studs: false, mat: 'metal' });
  oneA.print(-2, .5, .21, 4.0, 2.4, (g, w, h) => {
    g.fillStyle = CRAN; g.fillRect(0, 0, w, h);
    text(g, '#1', w * .3, h * .5, h * .78, '#F2CD37', 900);
    text(g, 'OF 60+', w * .72, h * .36, h * .2, '#fff', 800); text(g, 'CLUBS', w * .72, h * .62, h * .2, '#fff', 800);
  }, { face: 's', glow: true, px: 96 });
  const one = oneA.finish(); const [oneX, oneZ] = W(41, 26.5); one.position.set(oneX, 35 * PH, oneZ); one.scale.set(1, .001, 1); group.add(one);

  // confetti (instanced tiny plates)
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
  const hideM = new THREE.Matrix4().makeScale(0, 0, 0);

  /* ================================================================ figures */
  const F = [];
  const fig = o => { const f = crowd.add(o); if (f) F.push(f); return f; };
  const hero = ctx.hero({ suit: null, shirt: '#2E7BC4', pants: C.tan, shoes: C.white, pose: 'walk' }); if (hero) F.push(hero);
  // the hero's backpack
  const bpA = ctx.assembly();
  bpA.brick(-.7, 0, -1.08, 1.4, .58, C.orange, { h: 4, studs: false }); bpA.brick(-.55, 1, -1.28, 1.1, .25, C.orange, { h: 2, studs: false });
  bpA.brick(-.72, 3.2, -1.1, 1.44, .64, C.darkRed, { h: 1, studs: false });
  const pack = bpA.finish(); group.add(pack);
  // students walking to class (some carrying books)
  const NW = low ? 4 : 7;
  const walkers = [];
  for (let i = 0; i < NW; i++) {
    const books = i % 2 === 0;
    const f = fig({ x: 0, y: PH, z: 0, pose: books ? 'carry' : 'walk', moving: true, speed: .9 + R() * .25, shirt: pick([C.red, C.yellow, C.white, C.green, C.orange, C.azure, C.magenta, C.coral]), pants: pick([C.darkBlue, C.black, C.darkTan, C.blue]), hair: pick(['short', 'long', 'bun', 'short', 'cap']), hatColor: pick([C.red, C.blue, C.yellow]) });
    if (f) walkers.push({ f, books, off: i / NW, lane: [22.8, 25.2, 24][i % 3], sp: 1.9 + R() * .5 });
  }
  const NB = walkers.filter(w => w.books).length * 2;
  const bookIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, .26, .8), new THREE.MeshStandardMaterial({ color: '#fff', roughness: .5 }), Math.max(1, NB));
  bookIM.castShadow = true; bookIM.frustumCulled = false; group.add(bookIM);
  { let k = 0; for (const w of walkers) if (w.books) { bookIM.setColorAt(k++, new THREE.Color(pick([C.red, C.blue, C.green]))); bookIM.setColorAt(k++, new THREE.Color(pick([C.yellow, C.white, C.orange]))); } }
  // students on the grass
  const sitters = [];
  for (const [x, z, ry] of (low ? [[17, 36.4, 1.9]] : [[16.6, 35.8, 1.4], [18.9, 37.2, -2.2], [16.4, 38.4, 2.4]])) {
    const f = fig({ x: X0 + x, y: 0, z: Z0 + z, ry, pose: 'sit', shirt: pick([C.yellow, C.lavender, C.teal, C.coral]), pants: pick([C.darkBlue, C.blue]), hair: pick(['long', 'bun', 'short']) }); if (f) sitters.push(f);
  }
  if (hi) { L.tile(17.4, 0, 37, 1, 1, C.white); L.tile(17.6, 1, 37.1, .8, .8, C.blue); }
  // students in the library
  const readers = [];
  for (const [x, z] of (low ? [[2.2, 26.7]] : [[2.2, 26.7], [2.6, 29.2]])) {
    const f = fig({ x: X0 + x, y: PH + .95, z: Z0 + z, ry: Math.PI, pose: 'type', shirt: pick([C.green, C.orange, C.white, C.red]), hair: pick(['short', 'long', 'bun']) }); if (f) readers.push(f);
  }
  if (readers.length) for (const f of readers) L.brick(f.x - X0 - .7, 0, f.z - Z0 - .2, 1.4, 1.2, C.reddishBrown, { h: 3, studs: false });
  // club members on stage
  const members = low ? [] : [
    fig({ x: X0 + 34.2, y: 0, z: Z0 + 28.0, ry: 2.6, pose: 'clap', shirt: CRAN, pants: C.black, hair: 'bun' }),
    fig({ x: X0 + 47.2, y: 0, z: Z0 + 27.6, ry: -2.6, pose: 'clap', shirt: CRAN, pants: C.black, hair: 'short' }),
  ].filter(Boolean);
  // the crowd: loiters round the quad, then gathers at the stage for beat 3
  const SCATTER = [[30, 24, 'talk', .6], [31.6, 25.2, 'idle', -2.3], [33, 36, 'talk', -1.2], [31.5, 36.6, 'idle', 1.6], [17.5, 29.5, 'wave', 1.2], [40.5, 37, 'talk', 3.4], [42, 37.2, 'idle', -2.6], [29.5, 30, 'idle', 0], [44, 30, 'talk', -.9]];
  const NCR = low ? 5 : 9;
  const crowdF = [];
  for (let i = 0; i < NCR; i++) {
    const [x, z, pose, ry] = SCATTER[i];
    const f = fig({ x: X0 + x, y: x > 12 && z > 31 && z < 35 ? PH : 0, z: Z0 + z, ry, pose, shirt: pick([C.red, C.blue, C.yellow, C.green, C.orange, C.white, C.lavender, C.azure, C.coral, CRAN]), pants: pick([C.darkBlue, C.black, C.darkTan, C.blue]), hair: pick(['short', 'long', 'bun', 'cap']), hatColor: pick([C.red, C.white, C.yellow]) });
    if (f) crowdF.push({ f, sx: x, sz: z, spose: pose, sry: ry });
  }
  // gathering slots in front of the stage (crowd first, then the walkers join behind)
  const SLOTS = [];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) SLOTS.push([35.6 + i * 1.75 + (row % 2) * .85 + (R() - .5) * .3, 28.9 + row * 1.9 + (R() - .5) * .3]);
  const gatherers = [...crowdF.map(c => ({ f: c.f, sx: c.sx, sz: c.sz })), ...walkers.map((w, i) => ({ f: w.f, sx: 24 + (i % 2) * 1.4, sz: 35 + i * 1.2 }))];
  gatherers.forEach((g, i) => { g.slot = SLOTS[i % SLOTS.length]; g.d = .2 + (i % 5) * .25; });

  /* ================================================================ beats */
  const beats = [
    { cam: { pos: [X0 + 42, 11, Z0 + 72], look: [X0 + 25, 8.2, Z0 + 37], fov: 34, aperture: .0004 },
      title: { kicker: 'Delhi Technological University · 2023', big: 'Economics', small: 'BA (Hons), 84.6%' }, hold: 8.5 },
    { cam: { pos: [X0 + 8.0, 5.0, Z0 + 42.4], look: [X0 + 8.4, 3.9, Z0 + 21], fov: 30, aperture: .0016 },
      title: { big: 'Top 5%', small: 'of 120 in econometrics' }, hold: 10 },
    { cam: { pos: [X0 + 42.5, 13.5, Z0 + 52], look: [X0 + 41, 8.8, Z0 + 23], fov: 36, aperture: .0013 },
      title: { big: '#1', small: 'of 60+ Rotaract clubs' }, hold: 10 },
  ];

  const clickables = [
    { object: bell, onClick() { sfx && sfx.play('chime'); bellKick = 1; } },
    { object: trophy, onClick() { sfx && sfx.play('cheer'); cfKick = 1; } },
  ];
  let bellKick = 0, cfKick = 0;

  /* ================================================================ update */
  const dummy = new THREE.Object3D();
  let mode = 0, chimed = false, flipSnd = false, cheerSnd = false, plSnd = [false, false], oneSnd = false;
  let rankRot = 0;
  const place = (f, lx, lz, ry, pose, y) => { f.x = X0 + lx; f.z = Z0 + lz; if (ry !== undefined) f.ry = ry; if (pose) f.pose = pose; if (y !== undefined) f.y = y; };
  const pathY = lz => lz < 15.9 ? 5 * PH : lz < 16.9 ? 3 * PH : lz < 17.9 ? 2 * PH : PH;

  function update(dt, t, s) {
    if (!s.here) return;
    if (s.beat >= 0) mode = s.beat;
    const S = s.beat >= 0 ? s.since : 99;
    const T = Math.floor(t * 12) / 12, ST = Math.floor(S * 12) / 12;

    /* --- clock: in beat 1 it ticks from 8:58 to 9:00 and strikes --- */
    let minutes;
    if (mode === 0 && S < 99) minutes = 8 * 60 + 58 + Math.min(2, Math.floor(S / .7)) + Math.max(0, Math.floor((S - 2.1) / 1.0)) * .25;
    else minutes = 9 * 60 + 5 + Math.floor(T) * .25;
    minH.rotation.z = -(minutes % 60) / 60 * Math.PI * 2;
    hourH.rotation.z = -((minutes / 60) % 12) / 12 * Math.PI * 2;
    if (mode === 0 && S >= 1.4 && S < 99 && !chimed) { chimed = true; sfx && sfx.play('chime'); bellKick = 1; }
    if (mode !== 0) chimed = false;
    if (bellKick > 0) { bellKick = Math.max(0, bellKick - dt * .28); bell.rotation.z = Math.sin(T * 9) * .55 * bellKick; } else bell.rotation.z = 0;

    /* --- results board counts up in beat 1 --- */
    const rv = mode === 0 ? Math.round(84.6 * sm((S - .6) / 2.6) * 10) / 10 : 84.6;
    if (rv !== resV || resDrawn < 0) { resV = rv; resDrawn = 1; resBoard.userData.redraw(); }

    /* --- walkers stream through the gate and up the steps (beats 1, 2) --- */
    if (mode !== 2) {
      walkers.forEach((w, i) => {
        const f = w.f, Lp = 44, u = ((T * w.sp * .5 + w.off * Lp) % Lp);
        const lz = 58 - u; const conv = clamp01((19 - lz) / 3.5);
        const lx = w.lane + (24 - w.lane) * conv;
        f.visible = lz > 15.2; place(f, lx, lz, Math.PI, w.books ? 'carry' : 'walk', pathY(lz)); f.moving = true;
      });
    } else {
      gatherers.forEach(g => gather(g, ST));
    }
    // books ride in the carriers' hands
    { let k = 0; for (const w of walkers) if (w.books) {
      const f = w.f, sn = Math.sin(f.ry), cs = Math.cos(f.ry);
      for (let j = 0; j < 2; j++) {
        if (!f.visible || f.pose !== 'carry') { bookIM.setMatrixAt(k++, hideM); continue; }
        dummy.position.set(f.x + sn * 1.0, f.y + 2.85 + j * .27, f.z + cs * 1.0); dummy.rotation.set(0, f.ry + j * .2, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); bookIM.setMatrixAt(k++, dummy.matrix);
      }
    } bookIM.instanceMatrix.needsUpdate = true; }

    /* --- crowd: loiter (beats 1, 2) --- */
    if (mode !== 2) for (const c of crowdF) { c.f.visible = true; place(c.f, c.sx, c.sz, c.sry, c.spose, c.sx > 12 && c.sz > 31 && c.sz < 35 ? PH : 0); }

    /* --- hero --- */
    if (hero) {
      if (mode === 0) {
        const lz = Math.max(16.2, 45 - Math.max(0, ST) * 1.7);
        place(hero, 24, lz, Math.PI, lz > 16.3 ? 'walk' : 'idle', pathY(lz));
        if (S > 3.2 && S < 4.6) { hero.pose = 'wave'; hero.ry = Math.PI - 1.1; }
        if (S > 3.2 && S < 4.6) { const lz2 = 45 - 3.2 * 1.7; place(hero, 24, lz2, undefined, undefined, pathY(lz2)); }
        else if (S >= 4.6) { const lz3 = Math.max(16.2, 45 - (ST - 1.4) * 1.7); place(hero, 24, lz3, Math.PI, lz3 > 16.3 ? 'walk' : 'idle', pathY(lz3)); }
      } else if (mode === 1) {
        place(hero, 11.4, 23.7, -1.6, S < 6 ? (Math.floor(ST * 1.5) % 3 === 2 ? 'talk' : 'point') : 'talk', PH);
        if (S >= 6.2) hero.ry = -.7;
      } else {
        const lift = sm((ST - 2.6) / .8);
        place(hero, 41, 22.6, 0, S < 2.6 ? 'wave' : lift < 1 ? 'carry' : 'cheer', DECK * PH);
      }
      // backpack follows the hero
      const bob = hero.pose === 'cheer' ? Math.max(0, Math.sin((T * hero.speed + hero.phase) * 8)) * .45 : hero.pose === 'walk' ? Math.abs(Math.cos((T * hero.speed + hero.phase) * 7)) * .08 : 0;
      pack.position.set(hero.x, hero.y + bob + 2.05, hero.z); pack.rotation.y = hero.ry;
      // trophy on the pedestal, then in his hands, then overhead
      if (mode === 2) {
        const lift = sm((ST - 2.6) / .8);
        const hx = hero.x, hz = hero.z + .15, hy = hero.y + bob + 4.7;
        trophy.position.set(trX + (hx - trX) * lift, 10 * PH + (hy - 10 * PH) * lift + Math.sin(lift * Math.PI) * 1.2, trZ + (hz - trZ) * lift);
        trophy.rotation.y = lift * Math.PI * 2; trophy.scale.setScalar(.55);
      } else { trophy.position.set(trX, 10 * PH, trZ); trophy.rotation.y = .3; trophy.scale.setScalar(.55); }
    }

    /* --- library: chalk draws itself, ranking board flips --- */
    const cp = mode === 1 ? Math.round(clamp01((S - .4) / 5.4) * 60) / 60 : 1;
    if (cp !== chalkP || chalkDrawn < 0) { chalkP = cp; chalkDrawn = 1; chalk.userData.redraw(); }
    const fk = mode === 1 ? sm((ST - 6.2) / .7) : mode === 2 ? 1 : 0;
    if (fk > 0 && fk < 1 && !flipSnd) { flipSnd = true; sfx && sfx.play('click'); }
    if (mode !== 1) flipSnd = false;
    rankRot = fk * Math.PI; rank.rotation.y = rankRot;
    for (const f of readers) f.pose = 'type';

    /* --- stage: plaques, #1 sign, spots, confetti --- */
    const SS = mode === 2 ? ST : -1;
    plaques.forEach((pl, i) => { const on = mode === 2 && SS >= 4.2 + i * .8; pl.material.color.setScalar(on ? 1 + .15 * Math.max(0, Math.sin(T * 4 + i)) : .2); if (on && !plSnd[i]) { plSnd[i] = true; sfx && sfx.play('snap'); } });
    if (mode !== 2) plSnd[0] = plSnd[1] = false;
    const oneK = mode === 2 ? sm((SS - 3.3) / .9) : 0;
    one.scale.y = Math.max(.001, Math.floor(oneK * 8) / 8); if (oneK > 0 && !oneSnd) { oneSnd = true; sfx && sfx.play('whoosh'); } if (mode !== 2) oneSnd = false;
    spotMat.opacity = mode === 2 ? .06 + .03 * Math.sin(t * 3) : 0; for (const m of spots) m.visible = mode === 2;
    if (mode === 2 && SS >= 2.6 && !cheerSnd) { cheerSnd = true; sfx && sfx.play('cheer'); }
    if (mode !== 2) cheerSnd = false;
    const cfOn = mode === 2 && SS >= 3.4;
    if (cfKick > 0) cfKick = Math.max(0, cfKick - dt * .25);
    for (let i = 0; i < NCF; i++) {
      if (!cfOn && cfKick <= 0) { cf.setMatrixAt(i, hideM); continue; }
      const o = i * 8, side = cfP[o], vx = cfP[o + 1], vy = cfP[o + 2], vz = cfP[o + 3], off = cfP[o + 4], sp = cfP[o + 5], spin = cfP[o + 6], ph = cfP[o + 7];
      const life = 5.5, tau = (((cfOn ? SS - 3.4 : (1 - cfKick) * 4) - off) % life + life) % life;
      const ts = (vy + 1.3) / 9.8;
      let y = tau < ts ? vy * tau - 4.9 * tau * tau : (vy * ts - 4.9 * ts * ts) - 1.3 * (tau - ts);
      const drag = (1 - Math.exp(-tau * 1.4)) / 1.4;
      const ox = side > 0 ? 46.3 : 35.7;
      let x = ox + vx * drag + Math.sin(tau * 3 + ph) * .35 * Math.min(1, tau), z = 26.4 + vz * drag + Math.cos(tau * 2.6 + ph) * .3 * Math.min(1, tau);
      y += 2.6;
      const ground = (x > 35 && x < 47 && z > 19 && z < 27) ? DECK * PH : 0;
      if (y < ground + .06) y = ground + .06;
      dummy.position.set(X0 + x, y, Z0 + z);
      const still = y <= ground + .06;
      dummy.rotation.set(still ? 0 : tau * spin + sp, tau * spin * .7, still ? 0 : tau * spin * .4); dummy.scale.setScalar(1); dummy.updateMatrix();
      cf.setMatrixAt(i, dummy.matrix);
    }
    cf.instanceMatrix.needsUpdate = true;
    if (members.length) for (const m of members) m.pose = mode === 2 && SS > 2.6 ? 'cheer' : 'clap';
  }
  function gather(g, ST) {
    const f = g.f; f.visible = true;
    const k = clamp01((ST - g.d) / 2.4), [tx, tz] = g.slot;
    const x = g.sx + (tx - g.sx) * sm(k), z = g.sz + (tz - g.sz) * sm(k);
    const moving = k > 0 && k < 1;
    const ry = moving ? Math.atan2(tx - g.sx, tz - g.sz) : Math.PI;
    const onPath = (z > 31.9 && z < 34.1) || (x > 20.9 && x < 27.1);
    place(f, x, z, ry, moving ? 'walk' : (ST > 2.8 ? ((f.i % 3) ? 'cheer' : 'clap') : 'idle'), onPath ? PH : 0);
  }

  // initial state so a still frame is right
  update(0, 0, { here: true, beat: 0, since: 4.9 });
  mode = 0; chimed = false;
  const pieces = b.stats().pieces - p0;
  console.log('[dtu] pieces', pieces, 'figures', F.length);
  window.__dtuStats = { pieces, figures: F.length };

  return { group, beats, update, clickables, onBeat(i) { if (i === 1) chalkDrawn = -1; } };
}
