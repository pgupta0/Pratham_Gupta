/* team.js: THE FINALE. "Your team?"
   The tallest building in town: a slim, elegant glass office tower (white columns, clear and light-blue glass,
   a lit glass crown and a spire), standing over a welcoming plaza with planters, a fountain and people
   arriving for work. On the top floor an open office glows warmly: the team at their desks, and ONE empty
   desk with a laptop and a nameplate printed "Your team?". Pratham stands beside it, ready.
   Beat 1  from the plaza looking up the tower, low and dramatic; people walk in ("Next stop / Your team?").
   Beat 2  the camera has risen to the top floor: Pratham turns to camera and waves, a soft sparkle;
           title { cta: true } brings up the contact card (right on desktop, bottom on phones), so the desk
           and Pratham sit in the left half / upper part of the frame.
   Coordinates: built in LOCAL studs (plot centre = 0,0; x -24..24, z -24..24), offset to the plot (62, -62). */

const FONT = 'Inter, Arial, sans-serif';
const ORANGE = '#FF5A1F', GLASS = '#AFD6EC', GRANITE = '#D9D6CF', GRANITE_D = '#9A968D', WOOD = '#C8946A', WARM = '#FFC97E';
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
  const group = new THREE.Group(); group.position.set(OX, 0, OZ);
  const p0 = b.stats().pieces;
  const R = rng, pick = a => a[Math.floor(R() * a.length)];
  const L = {};
  for (const k of ['brick', 'plate', 'tile', 'tiles', 'plates', 'fill', 'wall', 'round', 'cone', 'slope', 'leaf', 'print']) L[k] = (x, y, z, ...r) => b[k](x + OX, y, z + OZ, ...r);
  const T3 = (x, z, k = 'round', s = 1, y = 0) => tree(b, x + OX, z + OZ, y, k, s, R);
  const dummy = new THREE.Object3D(), tmpC = new THREE.Color();
  const NS = { studs: false };

  /* ================================================================ layout (local studs)
     tower      x -8..8, z -22..-8; lobby y 0..16 plates, 15 office floors (10 plates each) y 16..166,
                top office y 166..184 (floor at 67.2 world), glass crown 184..200, spire to ~92 studs
     canopy     x -5..5, z -8..-4 over the doors
     plaza      z -8..24: granite paving, an orange welcome line to the doors, fountain at (0, 9),
                planters with trees, benches, lamps, a coffee cart */
  const TX0 = -8, TX1 = 8, TZ0 = -22, TZ1 = -8;
  const inTower = (x, z) => x >= TX0 && x < TX1 && z >= TZ0 && z < TZ1;
  const FC = [0, 9], FR = 5;
  const inFountain = (x, z) => Math.hypot(x + .5 - FC[0], z + .5 - FC[1]) < FR + .2;
  const PLANTERS = [[-17, -4], [14, -4], [-17, 12], [14, 12], [-17, 20], [14, 20]];
  const inPlanter = (x, z) => PLANTERS.some(([px, pz]) => x >= px && x < px + 3 && z >= pz && z < pz + 3);

  /* ---------------------------------------------------------------- paving */
  const ground = (x, z) => {
    if (inTower(x, z) || inFountain(x, z) || inPlanter(x, z)) return null;
    if (x >= -1 && x < 1 && z >= -8) return ORANGE;                                 // welcome line to the doors
    if (z >= -8 && z < -4 && x >= -5 && x < 5) return C.darkGray;                   // entrance mat
    if (z < -8) return (x + z) % 2 ? GRANITE : C.white;                              // around the tower
    if ((z + 24) % 8 === 0 || x === -12 || x === 11) return GRANITE_D;              // banding
    return ((Math.floor(x / 2) + Math.floor(z / 2)) % 2) ? GRANITE : C.white;
  };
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
      L.brick(x, y, z, best[0], best[1], c, { kind: o.kind || 'tile', h: o.h || 1, mat: o.mat, studs: o.studs });
    }
  };
  pave(-24, -24, 24, 24, ground, 0);

  /* ================================================================ the tower */
  const floorY = [];
  L.brick(TX0, 0, TZ0, 16, 14, C.white, { kind: 'plate', h: 1, studs: false });
  const glassSide = (y, h, col, front) => {
    // corner columns are 2x2; glass fills the perimeter ring between them
    const mat = 'trans';
    L.brick(TX0 + 2, y, TZ1 - 1, 12, 1, front || col, { h, mat, studs: false });          // south
    L.brick(TX0 + 2, y, TZ0, 12, 1, col, { h, mat, studs: false });                       // north
    L.brick(TX0, y, TZ0 + 2, 1, 10, col, { h, mat, studs: false });                       // west
    L.brick(TX1 - 1, y, TZ0 + 2, 1, 10, col, { h, mat, studs: false });                   // east
  };
  const mullions = (y, h) => {
    for (const x of [-4, 0, 4]) { L.brick(x - .15, y, TZ1, .3, .3, C.white, { h, studs: false }); if (hi) L.brick(x - .15, y, TZ0 - .3, .3, .3, C.white, { h, studs: false }); }
    for (const z of [-17, -13]) { L.brick(TX0 - .3, y, z - .15, .3, .3, C.white, { h, studs: false }); L.brick(TX1, y, z - .15, .3, .3, C.white, { h, studs: false }); }
  };
  const corners = (y, h) => { for (const [x, z] of [[TX0, TZ0], [TX1 - 2, TZ0], [TX0, TZ1 - 2], [TX1 - 2, TZ1 - 2]]) L.brick(x, y, z, 2, 2, C.white, { h, studs: false }); };
  // lobby (double height), doors, reception
  corners(1, 15);
  L.brick(TX0 + 2, 1, TZ0, 12, 1, GLASS, { h: 15, mat: 'trans', studs: false });
  L.brick(TX0, 1, TZ0 + 2, 1, 10, GLASS, { h: 15, mat: 'trans', studs: false });
  L.brick(TX1 - 1, 1, TZ0 + 2, 1, 10, GLASS, { h: 15, mat: 'trans', studs: false });
  L.brick(TX0 + 2, 1, TZ1 - 1, 4, 1, C.tClear, { h: 15, mat: 'trans', studs: false });
  L.brick(TX1 - 6, 1, TZ1 - 1, 4, 1, C.tClear, { h: 15, mat: 'trans', studs: false });
  const doorsY0 = 1;
  L.brick(-2, 10, TZ1 - 1, 4, 1, C.tClear, { h: 6, mat: 'trans', studs: false });
  L.brick(-2, 9, TZ1 - 1, 4, 1, C.darkGray, { kind: 'plate', h: 1, studs: false });
  const doors = [];
  for (const dx of [-2, 0]) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(1.96, 8 * PH - .05, .12), new THREE.MeshPhysicalMaterial({ color: '#dff2ff', roughness: .05, transmission: hi ? 1 : 0, transparent: !hi, opacity: .45, thickness: .2 }));
    d.position.set(dx + 1, doorsY0 * PH + 4 * PH, TZ1 - .5); group.add(d); doors.push(d);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(.08, 8 * PH, .14), new THREE.MeshStandardMaterial({ color: '#2a2d31', roughness: .4, metalness: .6 })); fr.position.set(dx === -2 ? -.04 : .04, 0, 0); d.add(fr);
  }
  if (hi) {
    L.tiles(TX0 + 1, 1, TZ0 + 1, 14, 12, '#ECE7DD');
    L.fill(-5, 2, -17, 6, 3, 2, C.white); L.tiles(-5, 5, -17, 6, 2, ORANGE);
    for (const x of [-6, 4]) { L.round(x, 2, -11, C.white, { d: 2, h: 4 }); L.leaf(x + 1, 8, -10, 1.2, C.green); }
  }
  L.plate(TX0 - 1, 16, TZ0 - 1, 18, 16, C.white, { studs: false });                 // podium cornice
  // canopy over the doors with the sign
  L.plates(-5, 12, -8, 10, 4, C.white);
  L.brick(-5, 13, -5, 10, 1, C.white, { h: 3, studs: false });
  for (const x of [-5, 4]) for (let y = 0; y < 12; y += 3) L.round(x, y, -5, C.silver, { h: 3, mat: 'metal', studs: false });
  L.print(-4.8, 13.15, -4, 9.6, 1.1, (g, W, H) => {
    g.fillStyle = '#1E2226'; g.fillRect(0, 0, W, H); g.fillStyle = ORANGE; g.fillRect(0, H * .86, W, H * .14);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'Your team?', W / 2, H * .46, W * .8, H * .62, 800);
  }, { face: 's', px: 80 });

  // office floors
  const NF = 15;
  for (let k = 0; k < NF; k++) {
    const y = 17 + k * 10;      // floor slab is the plate below (16 + k*10)
    if (k > 0) L.brick(TX0, y - 1, TZ0, 16, 14, C.white, { kind: 'plate', h: 1, studs: false });
    floorY.push(y);
    corners(y, 9);
    glassSide(y, 9, k % 3 === 1 ? C.tClear : GLASS);
    mullions(y, 9);
    if (k === 4 || k === 9 || k === 13) {   // sky-garden ledges
      L.brick(TX0 - .6, y - 1, TZ1, 17.2, 1.2, C.white, { kind: 'plate', h: 1, studs: false });
      if (hi || k === 9) for (let i = 0; i < 6; i++) L.leaf(TX0 + 1 + i * 2.8, y + .6, TZ1 + .6, .75, i % 2 ? C.green : C.brightGreen);
    }
    // interior: service core, ceiling light strips on lit floors, a few desks on low floors facing the plaza
    L.brick(-2, y, -18, 4, 5, '#4A4F57', { h: 9, studs: false });
    if (R() < .7) for (const z of [-11, -20]) L.brick(-6, y + 8, z, 12, 1, WARM, { kind: 'plate', h: 1, mat: 'glow', studs: false });
    if (hi && k < 4) for (const x of [-6, 3]) { L.brick(x, y, -12, 3, 2, C.white, { h: 3, studs: false }); L.brick(x + 1, y + 3, -12, 1, 1, C.black, { kind: 'tile', h: 1, studs: false }); }
  }
  const TOPY = 167;               // floor slab 166, top office floor tiles at 167 (surface 168 = 67.2 studs)
  L.brick(TX0, TOPY - 1, TZ0, 16, 14, C.white, { kind: 'plate', h: 1, studs: false });
  L.brick(TX0 - .4, TOPY - 1, TZ1, 16.8, .4, ORANGE, { kind: 'plate', h: 1, studs: false });     // an orange line marks the floor
  corners(TOPY, 17);
  // the top floor glass: clear at the front so the office reads, light blue elsewhere
  L.brick(TX0 + 2, TOPY, TZ0, 12, 1, GLASS, { h: 17, mat: 'trans', studs: false });
  L.brick(TX0, TOPY, TZ0 + 2, 1, 10, GLASS, { h: 17, mat: 'trans', studs: false });
  L.brick(TX1 - 1, TOPY, TZ0 + 2, 1, 10, GLASS, { h: 17, mat: 'trans', studs: false });
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(11.95, 17 * PH - .03, .08),
    hi ? new THREE.MeshPhysicalMaterial({ color: '#f2f9ff', roughness: .03, metalness: 0, transmission: 1, thickness: .05, ior: 1.3, envMapIntensity: .6, specularIntensity: .8 })
       : new THREE.MeshStandardMaterial({ color: '#e8f4ff', roughness: .05, transparent: true, opacity: .14, envMapIntensity: 1 }));
  frontGlass.position.set(0, TOPY * PH + 17 * PH / 2, TZ1 - .3); group.add(frontGlass);
  // ceiling and roof
  L.brick(TX0, 184, TZ0, 16, 14, C.white, { kind: 'plate', h: 1, studs: false });
  L.brick(TX0 - .4, 184, TZ1, 16.8, .4, C.white, { kind: 'plate', h: 2, studs: false });
  for (const z of [-20, -16, -12]) L.brick(-6, 183, z, 12, 1.4, WARM, { kind: 'plate', h: 1, mat: 'glow', studs: false });

  /* ---------------------------------------------------------------- the top-floor office */
  const FL = TOPY + 1, FLW = FL * PH;
  L.tiles(TX0 + 1, TOPY, TZ0 + 1, 14, 12, WOOD);
  // THE desk (empty): x -4..0, z -14..-12
  L.brick(-4, FL, -14, .5, 2, C.white, { h: 4, studs: false }); L.brick(-.5, FL, -14, .5, 2, C.white, { h: 4, studs: false });
  L.brick(-3.5, FL + 1, -14, 3, .3, C.white, { h: 3, studs: false });
  L.brick(-4.1, FL + 4, -14.2, 4.2, 2.4, C.white, { kind: 'tile', h: 1, studs: false });
  const DESK_TOP = (FL + 5) * PH;
  // laptop
  L.brick(-1.95, FL + 5, -13.75, 1.7, 1.15, '#3a3d42', { kind: 'tile', h: .35, studs: false });
  const screen = new THREE.Group();
  const scrBack = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, .06), new THREE.MeshStandardMaterial({ color: '#3a3d42', roughness: .35, metalness: .5 }));
  scrBack.position.set(0, .55, -.035); screen.add(scrBack);
  const scrCv = document.createElement('canvas'); scrCv.width = 256; scrCv.height = 164;
  { const g = scrCv.getContext('2d'); g.fillStyle = '#0F1720'; g.fillRect(0, 0, 256, 164); g.fillStyle = ORANGE; g.fillRect(0, 0, 256, 18);
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; fitText(g, 'Day 1', 14, 44, 200, 26, 800);
    const bars = [40, 62, 54, 80, 96]; bars.forEach((h, i) => { g.fillStyle = i === 4 ? '#7CFF8A' : '#4FC3F7'; g.fillRect(18 + i * 30, 150 - h, 20, h); });
    g.fillStyle = '#FFD24D'; g.beginPath(); g.arc(214, 104, 22, 0, 7); g.fill(); g.fillStyle = '#0F1720'; g.font = '800 26px ' + FONT; g.textAlign = 'center'; g.fillText('✓', 214, 106); }
  const scrTex = new THREE.CanvasTexture(scrCv); scrTex.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 1.0), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false })); scr.position.set(0, .55, .002); screen.add(scr);
  screen.position.set(-1.1, DESK_TOP + .14, -13.7); screen.rotation.set(-.22, 0, 0); group.add(screen);
  // nameplate facing the window (the camera)
  L.brick(-3.95, FL + 5, -12.55, 2.6, .5, '#1E2226', { h: 2.2, studs: false });
  L.print(-3.9, FL + 5.08, -12.04, 2.5, .8, (g, W, H) => {
    g.fillStyle = '#1E2226'; g.fillRect(0, 0, W, H); g.fillStyle = ORANGE; g.fillRect(0, H * .84, W, H * .16);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'Your team?', W / 2, H * .44, W * .9, H * .62, 800);
  }, { face: 's', px: 160 });
  // mug, notebook, plant on the desk
  L.round(-3.7, FL + 5, -13.9, ORANGE, { h: 2, studs: false });
  L.brick(-2.7, FL + 5, -14.05, .8, .6, C.white, { kind: 'tile', h: .5, studs: false });
  if (hi) { L.round(-.9, FL + 5, -14.2, C.white, { h: 2, studs: false }); L.leaf(-.4, FL + 8, -13.7, .45, C.brightGreen); L.leaf(-.5, FL + 9, -13.75, .35, C.green); }
  // the empty chair, turned out a little, waiting
  const chair = new THREE.Group();
  { const m = new THREE.MeshStandardMaterial({ color: '#23262b', roughness: .45 }), mo = new THREE.MeshStandardMaterial({ color: ORANGE, roughness: .35 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, .12, 5), m); base.position.y = .1;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, 1.0, 8), new THREE.MeshStandardMaterial({ color: '#9aa1aa', metalness: 1, roughness: .3 })); post.position.y = .65;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.6, .3, 1.5), mo); seat.position.y = 1.25;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.4, .25), mo); back.position.set(0, 2.5, -.7);
    chair.add(base, post, seat, back); chair.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
  chair.position.set(-2.6, FLW + .15, -15.5); chair.rotation.y = .5; group.add(chair);
  // the team behind: two desks with colleagues, a whiteboard, plants, lamps
  for (const x of [-6, 2]) {
    L.brick(x, FL, -20, .5, 2, C.white, { h: 4, studs: false }); L.brick(x + 3.5, FL, -20, .5, 2, C.white, { h: 4, studs: false });
    L.brick(x, FL + 4, -20, 4, 2, C.white, { kind: 'tile', h: 1, studs: false });
    L.brick(x + 1.2, FL + 5, -19.8, 1.6, .2, '#3a3d42', { h: 3, studs: false });
    L.round(x + 1.5, FL, -18, '#23262b', { h: 3, studs: false });
  }
  L.brick(-5, FL + 6, -21, 10, .3, C.white, { h: 9, studs: false });
  L.print(-4.8, FL + 6.3, -20.68, 9.6, 3.2, (g, W, H) => {
    g.fillStyle = '#FBFBF8'; g.fillRect(0, 0, W, H);
    const notes = [['#FFE66D', .06, .12], ['#FF9F9F', .2, .5], ['#9FE6FF', .34, .14], ['#B5FF9F', .5, .46], ['#FFE66D', .64, .1], ['#FFB86B', .78, .44]];
    notes.forEach(([c, x, y]) => { g.fillStyle = c; g.fillRect(W * x, H * y, W * .12, H * .34); g.fillStyle = '#0003'; g.fillRect(W * (x + .02), H * (y + .1), W * .08, H * .03); g.fillRect(W * (x + .02), H * (y + .18), W * .06, H * .03); });
    g.strokeStyle = ORANGE; g.lineWidth = H * .03; g.beginPath(); g.moveTo(W * .1, H * .92); g.bezierCurveTo(W * .4, H * .8, W * .6, H * .98, W * .92, H * .84); g.stroke();
  }, { face: 's', px: 48 });
  for (const [x, z] of [[-7, -21], [6, -21], [-7, -10], [6, -10]]) { L.round(x, FL, z, C.white, { h: 3 }); L.leaf(x + .5, FL + 5, z + .5, .9, C.green); L.leaf(x + .5, FL + 7, z + .5, .7, C.brightGreen); }
  for (const x of [-2.5, 3.5]) { L.brick(x + .4, 180, -16.6, .2, .2, C.black, { h: 3, studs: false }); L.cone(x, 178, -17, C.black, { d: 1, h: 2 }); L.round(x, 177.5, -17, WARM, { h: 1, mat: 'glow', studs: false }); }
  // crown and spire
  L.brick(-6, 186, -20, 12, 10, GLASS, { h: 14, mat: 'trans', studs: false });
  for (const [x, z] of [[-6.4, -20.4], [5.4, -20.4], [-6.4, -10.6], [5.4, -10.6]]) L.brick(x, 186, z, 1, 1, C.white, { h: 15, studs: false });
  for (const x of [-3, 0, 3]) L.brick(x - .2, 186, -10, .4, .4, C.white, { h: 14, studs: false });
  L.brick(-6.5, 200, -20.5, 13, 11, C.white, { kind: 'plate', h: 2, studs: false });
  L.brick(-6.5, 199, -10.5, 13, .3, ORANGE, { kind: 'plate', h: 1, mat: 'glow', studs: false });
  L.brick(-5, 186, -19, 10, 8, WARM, { kind: 'plate', h: 1, mat: 'glow', studs: false });
  L.round(-1, 202, -16, C.silver, { d: 2, h: 6, mat: 'metal' });
  for (let y = 208; y < 226; y += 3) L.round(-.5, y, -15.5, C.silver, { h: 3, mat: 'metal', studs: false });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(.45, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(ORANGE).multiplyScalar(2.2), toneMapped: false }));
  beacon.position.set(0, 226 * PH + .3, -15); group.add(beacon);

  /* ================================================================ plaza */
  // fountain: a round basin, transparent water, a tiered centre, animated jets
  for (let z = FC[1] - FR - 1; z < FC[1] + FR + 1; z++) for (let x = FC[0] - FR - 1; x < FC[0] + FR + 1; x++) {
    const d = Math.hypot(x + .5 - FC[0], z + .5 - FC[1]);
    if (d >= FR + .2) continue;
    if (d > FR - .9) L.brick(x, 0, z, 1, 1, C.white, { h: 3 });
    else { L.tile(x, 0, z, 1, 1, '#2C7FB8'); L.brick(x, 1, z, 1, 1, C.tBlue, { kind: 'tile', h: 1, mat: 'trans' }); }
  }
  L.round(-1, 2, 8, C.white, { d: 2, h: 6 }); L.round(-1, 8, 8, C.white, { d: 2, h: 1 });
  L.round(-.5, 9, 8.5, C.white, { h: 3 }); L.round(-.5, 12, 8.5, '#2C7FB8', { h: 1, mat: 'trans', studs: false });
  const NJ = hi ? 60 : 28;
  const jets = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 6, 4), new THREE.MeshStandardMaterial({ color: '#d8f2ff', roughness: .05, transparent: true, opacity: .75, envMapIntensity: 1.4 }), NJ);
  jets.frustumCulled = false; group.add(jets);
  const JP = []; for (let i = 0; i < NJ; i++) JP.push({ a: (i % 12) / 12 * Math.PI * 2, ph: R(), ring: i % 2 });
  // planters with trees and flowers
  PLANTERS.forEach(([x, z], i) => {
    L.fill(x, 0, z, 3, 3, 3, C.white); L.tiles(x + 1, 3, z + 1, 1, 1, C.reddishBrown);
    T3(x + 1.5, z + 1.5, i % 2 ? 'round' : 'round', .9, 3);
    if (hi) for (const [dx, dz] of [[0, 0], [2, 0], [0, 2], [2, 2]]) L.round(x + dx, 3, z + dz, pick([C.red, C.yellow, C.pink, ORANGE]), { h: 1, studs: false });
  });
  // benches, lamps, bike rack, coffee cart, a welcome board
  const LAMPS = [[-11, -2], [10, -2], [-11, 9], [10, 18]];
  for (const [x, z] of LAMPS) { L.round(x, 0, z, '#2a2d31', { h: 14, studs: false }); L.round(x, 14, z, WARM, { h: 2, mat: 'glow', studs: false }); L.cone(x, 16, z, '#2a2d31', { h: 1 }); }
  if (hi) {
    for (const [x, z] of [[-9, 4], [7, 4], [-9, 14], [7, 14]]) { L.brick(x, 0, z, 1, 1, C.darkGray, { h: 2, studs: false }); L.brick(x + 2, 0, z, 1, 1, C.darkGray, { h: 2, studs: false }); L.tiles(x, 2, z, 3, 1, WOOD); }
    for (let i = 0; i < 4; i++) L.brick(16 + i, 0, 1, .2, 1, C.silver, { h: 4, mat: 'metal', studs: false });
    // coffee cart
    L.fill(-22, 0, 4, 4, 3, 2, ORANGE); L.plate(-22, 3, 4, 4, 2, C.white);
    L.round(-22, 4, 4, C.silver, { h: 3, mat: 'metal' }); L.round(-20, 4, 5, C.white, { h: 2 });
    for (const x of [-22, -19]) L.round(x, 4, 5, C.white, { h: 7, studs: false });
    for (let i = 0; i < 4; i++) L.slope(-22 + i, 11, 4, 1, 's', i % 2 ? C.white : ORANGE);
    L.print(-21.9, .3, 6, 3.8, 1.0, (g, W, H) => { g.fillStyle = ORANGE; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'Coffee', W / 2, H * .55, W * .8, H * .64, 800); }, { face: 's', px: 64 });
    // hedges along the sides
    for (let z = -6; z < 24; z += 3) { if (!inPlanter(-24, z)) tree(b, OX - 23.3, OZ + z, 0, 'bush', .8, R); if (!inPlanter(23, z)) tree(b, OX + 23.3, OZ + z, 0, 'bush', .8, R); }
  }
  // trees beside the tower
  for (const [x, z] of [[-16, -18], [15, -18]]) T3(x, z, 'round', 1.2);
  if (hi) for (const [x, z] of [[-21, -12], [20, -11]]) T3(x, z, 'pine', 1);

  /* ================================================================ sparkle (beat 2) */
  const starTex = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, '#ffffffaa'); gr.addColorStop(1, '#fff0');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(32, 2); g.lineTo(35, 29); g.lineTo(62, 32); g.lineTo(35, 35); g.lineTo(32, 62); g.lineTo(29, 35); g.lineTo(2, 32); g.lineTo(29, 29); g.closePath(); g.fill();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const NSP = 14;
  const spark = new THREE.InstancedMesh(new THREE.PlaneGeometry(.8, .8), new THREE.MeshBasicMaterial({ map: starTex, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }), NSP);
  spark.frustumCulled = false; group.add(spark);
  const SPK = []; for (let i = 0; i < NSP; i++) { SPK.push({ x: -4 + R() * 6.5, y: DESK_TOP - .4 + R() * 3.6, z: -13.6 + R() * 2, ph: R() * 6, sp: 1.5 + R() * 2 }); spark.setColorAt(i, tmpC.set(i % 3 ? '#FFE9B8' : '#FFB27A').multiplyScalar(2.4)); }

  /* ================================================================ figures */
  const F = [];
  const fig = o => { if (!o) return null; o.x += OX; o.z += OZ; const f = crowd.add(o); if (f) F.push(f); return f; };
  const HERO = { x: .9, z: -12.7 };
  const heroF = ctx.hero({ x: HERO.x + OX, y: FLW, z: HERO.z + OZ, ry: -Math.PI / 2 + .3, pose: 'idle' }); if (heroF) F.push(heroF);
  const mates = [
    fig({ x: -4.5, y: FLW + 3 * PH + .1 - 3 * PH, z: -18, ry: 0, pose: 'type', shirt: C.blue, pants: C.darkGray, hair: 'long' }),
    fig({ x: 3.5, y: FLW + .1 - 0, z: -18, ry: 0, pose: 'type', shirt: C.green, pants: C.black, hair: 'short' }),
    low ? null : fig({ x: 5.4, y: FLW, z: -14.5, ry: -1.2, pose: 'clap', shirt: C.magenta, pants: C.darkBlue, hair: 'bun' }),
  ];
  // seated colleagues sit on their stools (stool top 3 plates above the floor)
  mates.forEach((f, i) => { if (f && i < 2) f.y = FLW + 3 * PH + .1; });
  const COMMUTE = [];
  const NW = low ? 5 : 8;
  const SH = [C.blue, C.white, C.red, C.azure, C.yellow, C.lavender, C.green, C.coral];
  for (let i = 0; i < NW; i++) {
    const side = i % 2 ? 1 : -1;
    const f = fig({ x: 0, y: PH, z: 20, ry: Math.PI, pose: i % 3 === 0 ? 'carry' : 'walk', shirt: SH[i % SH.length], pants: pick([C.black, C.darkBlue, C.darkGray, C.darkTan]), hair: pick(['short', 'long', 'bun', 'short']), suit: i % 4 === 1 ? C.red : null, speed: .9 + R() * .3 });
    if (f) COMMUTE.push({ f, side, ph: i / NW, lane: (i % 4) * 1.6 + 2.2, sp: .85 + R() * .3 });
  }
  const sitters = low ? [] : [
    fig({ x: -7.5, y: 2 * PH + .1, z: 4.4, ry: 0, pose: 'sit', shirt: C.orange, hair: 'long' }),
    fig({ x: 8.5, y: 2 * PH + .1, z: 14.4, ry: 0, pose: 'type', shirt: C.blue, hair: 'short' }),
  ];
  const barista = hi ? fig({ x: -20, y: 0, z: 2.8, ry: 0, pose: 'talk', shirt: C.white, pants: C.black, hair: 'cap', hatColor: ORANGE }) : null;
  const guard = fig({ x: 3.4, y: PH, z: -6.2, ry: .2, pose: 'wave', shirt: C.darkBlue, pants: C.darkBlue, hair: 'short' });

  /* ================================================================ beats */
  const B1 = { pos: [OX - 8, 2.6, OZ + 34], look: [OX - .5, 33, OZ - 14], fov: 64, aperture: .0003 };
  const B2 = { pos: [OX + 4.6, FLW + 3.0, OZ + 5.5], look: [OX + 3.2, FLW + 1.6, OZ - 13], fov: 34, aperture: .0006 };
  const B2_DESK = B2.pos.slice(), B2_DESK_L = B2.look.slice();
  const fitBeat2 = () => {
    const portrait = innerWidth < innerHeight;
    if (portrait) {   // phones: card at the bottom → desk + Pratham centred and high in the frame
      B2.pos[0] = OX - 1.0; B2.pos[1] = FLW + 3.6; B2.pos[2] = OZ + 6;
      B2.look[0] = OX - 1.0; B2.look[1] = FLW + .2; B2.look[2] = OZ - 13; B2.fov = 44;
    } else { for (let i = 0; i < 3; i++) { B2.pos[i] = B2_DESK[i]; B2.look[i] = B2_DESK_L[i]; } B2.fov = 34; }
  };
  fitBeat2(); addEventListener('resize', fitBeat2);
  const beats = [
    { cam: B1, title: { kicker: 'Next stop', big: 'Your team?', small: '' }, hold: 8 },
    { cam: B2, title: { big: '', small: '', cta: true }, hold: 30 },
  ];

  /* ================================================================ update */
  let mode = 0, lastMode = -1, chimed = false;
  function update(dt, t, s) {
    if (!s.here) return;
    if (s.beat >= 0) mode = s.beat;
    const S = s.beat >= 0 ? s.since : 0, ST = Math.floor(S * 12) / 12;
    const T = Math.floor(t * 12) / 12;
    if (mode !== lastMode) { lastMode = mode; chimed = false; }

    /* --- people arriving for work: walk up the plaza, round the fountain, through the doors --- */
    let doorOpen = 0;
    for (const c of COMMUTE) {
      const f = c.f, u = (T * .045 * c.sp + c.ph) % 1;   // 0..1 along the route
      // route: south edge → beside the fountain (lane) → in front of the doors → in
      let x, z, ry;
      if (u < .55) { const k = u / .55; x = c.side * (FR + c.lane * .45 + 1.2); z = 17 - k * 16; ry = Math.PI; }
      else if (u < .8) { const k = (u - .55) / .25; const x0 = c.side * (FR + c.lane * .45 + 1.2); x = x0 + (c.side * .5 - x0) * k; z = 1 - k * 7.5; ry = Math.atan2(c.side * .5 - x0, -7.5); }
      else { const k = (u - .8) / .2; x = c.side * .5; z = -6.5 - k * 4.5; ry = Math.PI; if (k < .5) doorOpen = 1; }
      f.x = OX + x; f.z = OZ + z; f.ry = ry; f.visible = u < .93;
    }
    doors[0].position.x = 0 + 1 - doorOpen * .9 - 1; doors[0].position.x = -1 - doorOpen * .9;
    doors[1].position.x = 1 + doorOpen * .9;
    if (guard) guard.pose = Math.floor(T * .5) % 3 === 0 ? 'wave' : 'idle';
    if (barista) barista.ry = Math.sin(T * .5) * .5;

    /* --- fountain jets --- */
    for (let i = 0; i < NJ; i++) {
      const P = JP[i], a = (t * .9 + P.ph) % 1;
      if (P.ring) { const r = .9 + a * 3.0, y = 12 * PH + a * 3.2 * (1 - a) * 4 * .55; dummy.position.set(FC[0] + Math.cos(P.a) * r, Math.max(2 * PH, y), FC[1] + Math.sin(P.a) * r); }
      else { const y = 13 * PH + a * 3.4 - a * a * 2.4; dummy.position.set(FC[0] + Math.cos(P.a + t) * .15 * a, y, FC[1] + Math.sin(P.a + t) * .15 * a); }
      dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(.7 + (1 - a) * .6); dummy.updateMatrix(); jets.setMatrixAt(i, dummy.matrix);
    }
    jets.instanceMatrix.needsUpdate = true;

    /* --- the top floor --- */
    if (heroF) {
      if (mode === 1) {
        const turn = sm((S - .6) / .7);
        heroF.ry = (-Math.PI / 2 + .3) * (1 - turn) + .6 * turn;
        heroF.pose = S > 1.1 ? (Math.floor(T * .45) % 5 === 4 ? 'point' : 'wave') : 'idle';
        if (S > 1.1 && !chimed) { chimed = true; sfx && sfx.play('chime'); }
      } else { heroF.ry = .35; heroF.pose = 'idle'; }
    }
    if (mates[2]) mates[2].pose = mode === 1 && S > 1.4 ? (Math.floor(T) % 4 ? 'clap' : 'wave') : 'talk';
    chair.rotation.y = .5 + Math.sin(t * .6) * .04;
    beacon.material.color.set(ORANGE).multiplyScalar(Math.floor(t * 1.2) % 2 ? 2.6 : .7);
    // sparkle: soft twinkles around the desk once he waves
    const sk = mode === 1 ? sm((S - 1.0) / .8) : 0;
    spark.count = sk > 0 ? NSP : 0;
    if (sk > 0) {
      for (let i = 0; i < NSP; i++) {
        const P = SPK[i], tw = Math.max(0, Math.sin(t * P.sp + P.ph));
        dummy.position.set(P.x + Math.sin(t * .5 + P.ph) * .2, P.y + Math.sin(t * .7 + P.ph) * .15, P.z);
        dummy.quaternion.copy(ctx.camera.quaternion); dummy.rotateZ(t * .5 + P.ph);
        dummy.scale.setScalar(Math.max(.001, tw * tw * sk)); dummy.updateMatrix(); spark.setMatrixAt(i, dummy.matrix);
      }
      spark.instanceMatrix.needsUpdate = true;
    }
  }

  // click the empty desk: Pratham waves again
  const clickables = [{ object: screen, onClick() { if (heroF) heroF.pose = 'cheer'; sfx && sfx.play('chime'); } }];

  update(0, 0, { here: true, beat: 0, since: 3 });
  lastMode = -1;
  const pieces = b.stats().pieces - p0;
  console.log('[team] pieces', pieces, 'figures', F.length);
  window.__teamStats = { pieces, figures: F.length };
  return { group, beats, update, clickables };
}
