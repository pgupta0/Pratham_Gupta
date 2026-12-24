/* htl.js: Himanshu Travel Line, the bus depot (2023–25). Four moments from a depot that learns to run on time.
   Layout (world studs, plot x -24..24, z 38..86, cameras look north):
     north strip (z 38..55): "the city": a main road (z 47.5..54.5) jammed by road works, a back lane (z 39..46)
                             and a small school at its west end (x -12..-5)
     west column : workshop (z 39..58), two-storey depot office + glass dispatch room (z 61..78), plaza (z 78..86)
     middle      : exit lane (x -9.5..-4.5, southbound, boom barrier at z 83.5) and entry lane (x -2.5..2.5),
                   joined by a U-turn at z 57..61; gate gantry with the company sign and gate clock at z 84..86
     east column : bays (x 5..23, z 56..71), dispatch desk on the fence, glass client room (x 5..11, z 77..84)
   Shots:
     0 dawn    "Before sunrise."  drivers in a circle at the checklist board, Pratham ticks items, chai steams,
                                   the queued buses wait with headlights and cabin lights on
     1 morning "Out on time."     buses leave one by one, the boom lifts for each, a dispatcher waves them on,
                                   the gate clock turns, the departures board flips to DEPARTED
     2 day     "Around the jam."  dispatch screens show the detour; a school bus swerves round the jam up the
                                   back lane to the school gate; kids run in waving
     3 golden  "The handshake."   glass client room: handshake, contract signed; two upgraded coaches roll in */
import { materials } from '../bricks.js';

export async function build(ctx) {
  const { THREE, b, C, PH, tree, crowd, quality, rng, sfx, hero } = ctx;
  const low = quality === 'low';
  const group = new THREE.Group();
  const P0 = b.stats().pieces, F0 = crowd.figs.length;
  const SKN = ['#C68642', '#8D5524', '#E0AC69', '#6B3E26'];
  const FONT = 'Inter, Arial, Helvetica, sans-serif';
  const YEL = '#F2B705';                       // company yellow
  const BR = [C.reddishBrown, C.reddishBrown, C.reddishBrown, C.darkRed, C.reddishBrown, '#8A4A2A'];

  /* ------------------------------------------------------------ helpers */
  // running-bond wall with a random brick colour per piece
  function bwall(B, x, y, z, len, axis, courses, cols, o = {}) {
    const holes = o.holes || [], h = o.h || 3;
    for (let r = 0; r < courses; r++) {
      let i = 0, first = true; const start = (r % 2) ? 2 : 0;
      while (i < len) {
        const H = holes.find(H => i >= H.at && i < H.at + H.len && r >= H.from && r < H.to);
        if (H) { i = H.at + H.len; first = true; continue; }
        let L = [4, 3, 2, 1].find(n => i + n <= len && !holes.some(H => r >= H.from && r < H.to && i + n > H.at && i < H.at + H.len)) || 1;
        if (first && start && L > start) L = start; first = false;
        const c = Array.isArray(cols) ? cols[Math.floor(rng() * cols.length)] : cols;
        if (axis === 'x') B.brick(x + i, y + r * h, z, L, 1, c, { h, mat: o.mat, studs: o.studs });
        else B.brick(x, y + r * h, z + i, 1, L, c, { h, mat: o.mat, studs: o.studs });
        i += L;
      }
    }
  }
  // glaze a window hole: transparent bricks + a sill in front (out: 'n'|'s'|'e'|'w')
  function glaze(x, y, z, len, axis, courses, out, col = C.tLightBlue) {
    for (let r = 0; r < courses; r++) {
      if (axis === 'x') b.brick(x, y + r * 3, z, len, 1, col, { mat: 'trans', studs: false });
      else b.brick(x, y + r * 3, z, 1, len, col, { mat: 'trans', studs: false });
    }
    if (low) return;
    const sy = y - 1;
    if (out === 's') b.brick(x - .1, sy, z + 1, len + .2, .45, C.tan, { kind: 'plate', studs: false });
    if (out === 'n') b.brick(x - .1, sy, z - .45, len + .2, .45, C.tan, { kind: 'plate', studs: false });
    if (out === 'e') b.brick(x + 1, sy, z - .1, .45, len + .2, C.tan, { kind: 'plate', studs: false });
    if (out === 'w') b.brick(x - .45, sy, z - .1, .45, len + .2, C.tan, { kind: 'plate', studs: false });
  }
  const text = (g, s, x, y, size, col, weight = 800, align = 'center') => { g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const lamp = (x, z, h = 7) => {   // lamp post: round column, arm, glowing head
    b.brick(x - .5, 0, z - .5, 2, 2, C.darkGray, { kind: 'plate' });
    for (let j = 1; j < 1 + h * 3; j += 3) b.round(x, j, z, C.darkGray, { h: 3, studs: false });
    const top = 1 + h * 3;
    b.plate(x - .5, top, z - .5, 2, 1, C.darkGray, { studs: false });
    b.brick(x + .5, top - 1, z - .5, 1, 1, '#FFF3C8', { kind: 'plate', mat: 'glow', studs: false });
    b.plate(x + .5, top + 1, z - .5, 1, 1, C.black, { studs: false });
  };
  const cone = (x, z) => { b.plate(x - .5, 0, z - .5, 2, 2, C.orange, { studs: false }); b.cone(x, 1, z, C.orange, { h: 3 }); b.round(x, 2.2, z, C.white, { h: .6, studs: false }); };
  const flowers = (x, z, n = 3) => { const fc = [C.pink, C.brightYellow, C.coral, C.white, C.magenta]; for (let i = 0; i < n; i++) { b.leaf(x + (rng() - .5) * 1.4, 2.4 + rng(), z + (rng() - .5) * 1.4, .8, rng() < .5 ? C.brightGreen : C.green); b.round(x + (rng() - .5) * 1.4 - .5, 3.6 + rng(), z + (rng() - .5) * 1.4 - .5, fc[Math.floor(rng() * fc.length)], { h: 1, studs: false }); } };
  const planter = (x, z, l, w) => { b.fill(x, 0, z, l, 3, w, C.darkGray, { kind: 'brick' }); b.tiles(x, 3, z, l, w, C.reddishBrown); for (let i = 0; i < l; i += 2) for (let k = 0; k < w; k += 2) flowers(x + i + 1, z + k + 1, 2); };
  const bollard = (x, z) => { b.round(x, 0, z, C.yellow, { h: 3, studs: false }); b.round(x, 3, z, C.black, { h: 1, studs: false }); b.round(x, 4, z, C.yellow, { h: 1 }); };
  const crate = (x, y, z, c = C.reddishBrown) => { b.brick(x, y, z, 2, 2, c); b.tile(x, y + 3, z, 2, 2, C.tan); };

  const FY = PH;                                 // figures stand on the one-plate tiles of the yard
  const lerp = (a, b, k) => a + (b - a) * k, clamp01 = x => Math.max(0, Math.min(1, x)), ease = x => x * x * (3 - 2 * x);
  const redraw = (m, fn) => { const cv = m.userData.canvas; fn(cv.getContext('2d'), cv.width, cv.height); m.material.map.needsUpdate = true; };

  /* ------------------------------------------------------------ ground */
  b.tiles(-13, 0, 56, 37, 30, C.darkGray);                         // the yard: smooth asphalt
  b.tiles(-13, 0, 56, 3, 30, C.lightGray, { flip: 1 });            // sidewalk by the office (x -13..-10)
  b.tiles(-24, 0, 78, 11, 8, C.sand);                               // plaza in front of the office
  b.tiles(-24, 0, 58, 11, 3, C.lightGray);
  // the city strip: road, median, back lane, school yard
  b.tiles(-12, 0, 47, 36, 8, '#4A4D50');                            // main road (z 47..55)
  b.tiles(-5, 0, 38, 29, 9, '#55585B', { flip: 1 });                // back lane (z 38..47)
  b.tiles(-12, 0, 38, 7, 9, C.tan);                                 // school yard
  b.tiles(-5, 1, 45.6, 11, 1.4, C.lightGray);                       // median kerb (gap east of x 6 is the cut-through)
  b.tiles(-12, 1, 54.4, 36, .6, C.lightGray);                       // pavement along the fence
  for (let x = -10; x < 23; x += 3) b.brick(x, 1, 50.82, 1.6, .36, C.white, { kind: 'tile', h: .35 });   // lane dashes
  // yard paint: bay lines, lane dashes, stop bar, zebra at the gate
  for (const bx of [5, 11, 17, 23]) b.brick(bx - .18, 1, 56.5, .36, 14.5, C.white, { kind: 'tile', h: .35 });
  b.brick(5, 1, 71 - .18, 18, .36, C.white, { kind: 'tile', h: .35 });
  for (let z = 62; z < 80; z += 4) b.brick(-3.68, 1, z, .36, 2.2, C.yellow, { kind: 'tile', h: .35 });
  b.brick(-9.6, 1, 82.1, 5.2, .5, C.white, { kind: 'tile', h: .35 });
  for (let x = -10; x < 4; x += 1.6) b.brick(x, 1, 85.9 - 3, .9, 2.6, C.white, { kind: 'tile', h: .35 });
  b.print(-13, 1, 56, 37, 30, (g, W, H) => {
    const s = W / 37, X = x => (x + 13) * s, Z = z => (z - 56) * s;
    g.clearRect(0, 0, W, H);
    const arrow = (x, z, dir, col) => { g.save(); g.translate(X(x), Z(z)); g.rotate(dir); g.fillStyle = col; g.beginPath(); g.moveTo(0, -1.6 * s); g.lineTo(1.1 * s, -.2 * s); g.lineTo(.4 * s, -.2 * s); g.lineTo(.4 * s, 1.5 * s); g.lineTo(-.4 * s, 1.5 * s); g.lineTo(-.4 * s, -.2 * s); g.lineTo(-1.1 * s, -.2 * s); g.closePath(); g.fill(); g.restore(); };
    arrow(-7, 68, Math.PI, 'rgba(255,255,255,.85)'); arrow(0, 72, 0, 'rgba(255,255,255,.85)');
    g.save(); g.translate(X(-7), Z(79)); text(g, 'EXIT', 0, 0, s * 1.4, 'rgba(255,255,255,.9)'); g.restore();
    g.save(); g.translate(X(0), Z(79.5)); text(g, 'IN', 0, 0, s * 1.4, 'rgba(255,255,255,.9)'); g.restore();
    let n = 1; for (const x of [8, 14, 20]) text(g, String(n++).padStart(2, '0'), X(x), Z(69.5), s * 1.1, 'rgba(255,255,255,.85)');
    for (const x of [14, 20]) text(g, 'PREMIUM', X(x), Z(58), s * .8, 'rgba(242,183,5,.95)');
  }, { face: 'top', transparent: true, px: 20 });
  b.print(-5, 1, 38, 29, 9, (g, W, H) => {      // back lane: SCHOOL ZONE / SLOW
    const s = W / 29; g.clearRect(0, 0, W, H);
    g.save(); g.translate(4 * s, 4.5 * s); g.rotate(-Math.PI / 2); text(g, 'SCHOOL', 0, -.9 * s, s * 1.3, 'rgba(255,255,255,.88)'); text(g, 'SLOW', 0, .7 * s, s * 1.3, 'rgba(255,255,255,.88)'); g.restore();
  }, { face: 'top', transparent: true, px: 20 });

  /* ------------------------------------------------------------ perimeter */
  bwall(b, -12, 0, 38, 35, 'x', 2, BR);                              // north wall (behind the back lane)
  bwall(b, 23, 1, 56, 17, 'z', 2, BR);                               // east wall of the bays
  bwall(b, -24, 0, 58, 3, 'z', 2, BR);
  // fence between the street and the yard (gap for the U-turn lanes)
  for (const [x0, x1] of [[-12, -10], [3, 23]]) {
    for (let x = x0; x < x1; x += 4) { const l = Math.min(4, x1 - x); b.brick(x, 1, 55, l, 1, C.lightGray, { kind: 'plate' }); if (!low) { b.brick(x, 2, 55.3, l, .3, C.darkGray, { h: 5, studs: false }); b.round(x, 2, 55, C.darkGray, { h: 6, studs: false }); } }
  }
  if (!low) {
    b.tiles(-12, 6, 38, 35, 1, C.tan);
    for (let x = -11; x < 23; x += 4) b.round(x, 7, 38, C.darkGray, { h: 6, studs: false });
    b.brick(-12, 12.6, 38.3, 35, .4, C.darkGray, { kind: 'plate', studs: false });
  }

  /* ------------------------------------------------------------ the city strip: school, jam, road works */
  {
    const SC = '#F4E3B5', SR = C.red;
    // school block (x -12..-7, z 38..47), two storeys, facing east onto its little yard
    b.fill(-12, 1, 38, 5, 1, 9, C.lightGray, { kind: 'plate' });
    bwall(b, -8, 2, 38, 9, 'z', 6, SC, { holes: [{ at: 1, len: 2, from: 1, to: 3 }, { at: 6, len: 2, from: 1, to: 3 }, { at: 4, len: 1, from: 0, to: 3 }, { at: 1, len: 2, from: 4, to: 6 }, { at: 6, len: 2, from: 4, to: 6 }] });
    for (const [z, r] of [[39, 1], [44, 1], [39, 4], [44, 4]]) b.brick(-8, 2 + r * 3, z, 1, 2, C.tLightBlue, { mat: 'trans', h: 6, studs: false });
    b.brick(-8, 2, 42, 1, 1, C.reddishBrown, { h: 9, studs: false });   // door
    bwall(b, -12, 2, 46, 4, 'x', 6, SC, { holes: low ? [] : [{ at: 1, len: 2, from: 1, to: 3 }] }); if (!low) b.brick(-11, 5, 46, 2, 1, C.tLightBlue, { mat: 'trans', h: 6, studs: false });
    b.plates(-12.5, 20, 37.6, 6, 10, SR); b.brick(-8.5, 20, 37.6, 2, 10, SR, { kind: 'plate' });
    for (let k = 0; k < 2; k++) b.slope(-12 + k, 21 + k * 3, 38, 9, 'e', k ? C.darkRed : SR);
    b.print(-7.6, 15.5, 39.5, 6, 1.3, (g, w, h) => { g.fillStyle = '#0A3463'; g.fillRect(0, 0, w, h); text(g, 'SCHOOL', w / 2, h / 2 + 1, h * .62, '#ffffff'); }, { face: 'e', px: 64 });
    // gate: two pillars + arch at x -5.5, opening z 40..45
    for (const z of [39, 45]) { for (let j = 1; j < 16; j += 3) b.brick(-5.5, j, z, 1, 1, SC); b.round(-5.5, 16, z, SR, { h: 1 }); }
    b.brick(-5.5, 16, 39, 1, 7, C.darkBlue, { kind: 'plate' });
    b.print(-4.48, 13.2, 40, 5, .95, (g, w, h) => { g.fillStyle = '#0A3463'; g.fillRect(0, 0, w, h); text(g, 'WELCOME', w / 2, h / 2 + 1, h * .6, '#F2CD37'); }, { face: 'e', px: 64 });
    if (!low) { b.brick(-5.5, 1, 46, .5, 1, C.darkGray, { h: 4, studs: false }); tree(b, -10, 44.5, 1, 'round', .7, rng); flowers(-11, 39.5, 2); }
    // road works at the west end of the main road: barrier, cones, sign, flashing lamp
    b.brick(-12, 1, 47.6, .6, 6.8, C.darkGray, { h: 3, studs: false });
    for (let z = 47.8; z < 54.4; z += 1.1) b.brick(-11.6, 4, z, .5, 1.1, (Math.round(z * 10) % 2) ? C.red : C.white, { h: 2, studs: false });
    for (const [x, z] of [[-9.4, 48.6], [-9.0, 50.6], [-9.4, 52.6]]) cone(x, z);
    b.print(-11.05, 7, 49.2, 3.4, 1.4, (g, w, h) => { g.fillStyle = '#F2B705'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1E2226'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); text(g, 'ROAD WORK', w / 2, h / 2 + 1, h * .45, '#1E2226'); }, { face: 'e', px: 64 });
    b.brick(-11.6, 7, 49.4, .5, .3, C.darkGray, { h: 4, studs: false }); b.brick(-11.6, 7, 52.4, .5, .3, C.darkGray, { h: 4, studs: false });
  }
  // stuck cars (static: they are not going anywhere), facing west; hazard lights blink in update()
  const CARW = (() => { const g = new THREE.CylinderGeometry(.55, .55, .45, low ? 10 : 16); g.rotateX(Math.PI / 2); return g; })();
  const hazards = [];
  const hazMat = new THREE.MeshBasicMaterial({ color: '#FFB020', toneMapped: false });
  const hazGeo = new THREE.BoxGeometry(.18, .3, .5);
  function car(x, z, col, kind = 'car') {   // x,z = min corner; 6 x 3
    const len = kind === 'van' ? 7 : 6;
    for (const wx of [x + 1.2, x + len - 1.2]) for (const wz of [z + .1, z + 2.9]) b.add(CARW, 'rubber', wx, .4 + .55, wz, C.black);
    b.brick(x, 2, z + .1, len, 2.8, col, { h: 3, studs: false });
    b.brick(x - .15, 2, z + .3, .3, 2.4, C.darkGray, { h: 1, studs: false }); b.brick(x + len - .15, 2, z + .3, .3, 2.4, C.darkGray, { h: 1, studs: false });
    if (kind === 'van') { b.brick(x + 1.4, 5, z + .1, len - 1.4, 2.8, col, { h: 4, studs: false }); b.brick(x + .4, 5, z + .3, 1, 2.4, C.tLightBlue, { mat: 'trans', h: 3, studs: false }); b.tile(x + 1.4, 9, z + .1, len - 1.4, 2.8, C.white); }
    else { b.brick(x + 1.3, 5, z + .3, 3.2, 2.4, C.tLightBlue, { mat: 'trans', h: 3, studs: false }); b.brick(x + 1.3, 8, z + .2, 3.2, 2.6, col, { kind: 'tile', studs: false }); if (kind === 'taxi') b.brick(x + 2.5, 9, z + 1.1, 1, .8, C.yellow, { kind: 'plate', mat: 'glow', studs: false }); }
    b.brick(x - .05, 3, z + .3, .1, .6, '#FFF6DA', { h: 1, mat: 'glow', studs: false }); b.brick(x - .05, 3, z + 2.1, .1, .6, '#FFF6DA', { h: 1, mat: 'glow', studs: false });
    b.brick(x + len - .05, 3, z + .3, .1, .6, '#FF2A1A', { h: 1, mat: 'glow', studs: false }); b.brick(x + len - .05, 3, z + 2.1, .1, .6, '#FF2A1A', { h: 1, mat: 'glow', studs: false });
    for (const hz of [z + .5, z + 2.5]) { const m = new THREE.Mesh(hazGeo, hazMat); m.position.set(x + len + .02, 1.6, hz); group.add(m); hazards.push(m); }
  }
  car(-8.0, 51.3, C.red); car(-1.3, 51.3, C.yellow, "taxi"); car(5.4, 51.4, C.white, "van");
  car(-7.0, 47.9, C.blue); if (!low) car(-0.2, 47.9, C.darkGreen);
  const roadLamp = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), hazMat); roadLamp.position.set(-11.3, 3.1, 51); group.add(roadLamp);
  if (!low) {   // median lamps and a tree; a peepal-ish tree by the back lane
    lamp(-3, 45.8, 6); lamp(4, 45.8, 6);
    tree(b, 1, 46.3, 1, 'round', .55, rng);
  }

  /* ------------------------------------------------------------ depot office (x -24..-13, z 61..78) */
  {
    const X0 = -24, Z0 = 61, W = 11, D = 17;
    b.fill(X0, 0, Z0, W, 1, D, C.darkGray, { kind: 'plate' });
    // ground floor (5 courses): door + windows on the south (plaza) and east (lane) faces
    bwall(b, X0, 1, Z0 + D - 1, W, 'x', 5, BR, { holes: [{ at: 1, len: 3, from: 1, to: 4 }, { at: 5, len: 2, from: 0, to: 4 }, { at: 8, len: 2, from: 1, to: 4 }] });
    glaze(X0 + 1, 4, Z0 + D - 1, 3, 'x', 3, 's'); glaze(X0 + 8, 4, Z0 + D - 1, 2, 'x', 3, 's');
    bwall(b, X0 + W - 1, 1, Z0, D - 1, 'z', 5, BR, { holes: [{ at: 2, len: 3, from: 1, to: 4 }, { at: 7, len: 3, from: 1, to: 4 }, { at: 12, len: 2, from: 0, to: 4 }] });
    glaze(X0 + W - 1, 4, Z0 + 2, 3, 'z', 3, 'e'); glaze(X0 + W - 1, 4, Z0 + 7, 3, 'z', 3, 'e');
    bwall(b, X0, 1, Z0, W - 1, 'x', 5, BR, { holes: [{ at: 3, len: 3, from: 1, to: 4 }] }); glaze(X0 + 3, 4, Z0, 3, 'x', 3, 'n');
    bwall(b, X0, 1, Z0 + 1, D - 2, 'z', 5, BR, { holes: [{ at: 5, len: 3, from: 1, to: 4 }] }); glaze(X0, 4, Z0 + 6, 3, 'z', 3, 'w');
    // door frame, glass door, awning in company yellow
    b.brick(X0 + 5, 13, Z0 + D - 1, 2, 1, C.tan, { kind: 'plate' });
    b.brick(X0 + 5, 1, Z0 + D - 1.6, 2, .3, C.tLightBlue, { mat: 'trans', h: 9, studs: false });
    b.brick(X0 + 10, 1, Z0 + 12, 1, 2, C.tLightBlue, { mat: 'trans', h: 12, studs: false });     // side door onto the lane
    b.brick(X0 + 4, 14, Z0 + D, 4, 1, YEL, { kind: 'plate' }); b.brick(X0 + 4, 14, Z0 + D + 1, 4, 1, YEL, { kind: 'tile' });
    // floor slab band
    b.plates(X0 - 1, 16, Z0 - 1, W + 1, D + 2, C.tan); b.brick(X0 + W, 16, Z0 - 1, 1, D + 2, C.tan, { kind: 'plate' });
    // upper floor (4 courses): the big route-map screen on the south face, a ribbon of windows facing the lane
    bwall(b, X0, 17, Z0 + D - 1, W, 'x', 4, BR, { holes: [{ at: 8, len: 2, from: 1, to: 3 }] }); glaze(X0 + 8, 20, Z0 + D - 1, 2, 'x', 2, 's');
    bwall(b, X0 + W - 1, 17, Z0, D - 1, 'z', 4, BR, { holes: [{ at: 1, len: 14, from: 1, to: 3 }] });
    for (let i = 0; i < 14; i += 3.5) b.brick(X0 + W - 1, 20, Z0 + 1 + i, 1, .5, C.white, { h: 6, studs: false });
    glaze(X0 + W - 1, 20, Z0 + 1, 14, 'z', 2, 'e');
    bwall(b, X0, 17, Z0, W - 1, 'x', 4, BR); bwall(b, X0, 17, Z0 + 1, D - 2, 'z', 4, BR, { holes: [{ at: 5, len: 4, from: 1, to: 3 }] }); glaze(X0, 20, Z0 + 6, 4, 'z', 2, 'w');
    // roof + parapet
    b.plates(X0, 29, Z0, W, D, C.lightGray); b.tiles(X0, 30, Z0, W, D, C.darkGray);
    bwall(b, X0, 30, Z0, W, 'x', 1, C.tan, { h: 2 }); bwall(b, X0, 30, Z0 + D - 1, W, 'x', 1, C.tan, { h: 2 });
    bwall(b, X0, 30, Z0 + 1, D - 2, 'z', 1, C.tan, { h: 2 }); bwall(b, X0 + W - 1, 30, Z0 + 1, D - 2, 'z', 1, C.tan, { h: 2 });
    // glass dispatch room on top (x -22..-16, z 64..73)
    const gx = -22, gz = 64, gw = 7, gd = 9;
    b.plates(gx, 31, gz, gw, gd, C.white);
    for (let r = 0; r < 3; r++) {
      b.brick(gx + 1, 32 + r * 3, gz + gd - 1, gw - 2, 1, C.tClear, { mat: 'trans', studs: false });
      b.brick(gx + 1, 32 + r * 3, gz, gw - 2, 1, C.tClear, { mat: 'trans', studs: false });
      b.brick(gx, 32 + r * 3, gz + 1, 1, gd - 2, C.tClear, { mat: 'trans', studs: false });
      b.brick(gx + gw - 1, 32 + r * 3, gz + 1, 1, gd - 2, C.tClear, { mat: 'trans', studs: false });
    }
    for (const [x, z] of [[gx, gz], [gx + gw - 1, gz], [gx, gz + gd - 1], [gx + gw - 1, gz + gd - 1]]) for (let j = 32; j < 41; j += 3) b.round(x, j, z, C.white, { h: 3, studs: false });
    b.plates(gx - 1, 41, gz - 1, gw + 2, gd + 2, C.white); b.tiles(gx - 1, 42, gz - 1, gw + 2, gd + 2, C.white);
    b.brick(gx - 1, 41, gz + gd + 1, gw + 2, .4, YEL, { kind: 'plate', h: 2, studs: false });
    b.print(gx - 1, 41, gz + gd + 1.42, gw + 2, .8, (g, w, h) => { g.fillStyle = YEL; g.fillRect(0, 0, w, h); text(g, 'DISPATCH', w / 2, h / 2 + 1, h * .62, '#1E2226'); }, { face: 's', px: 64 });
    // inside: desk + glowing screens
    b.brick(gx + 1, 32, gz + gd - 3, 5, 1, C.white, { h: 3 });
    for (let i = 0; i < 3; i++) b.print(gx + 1.3 + i * 1.6, 35.2, gz + gd - 2.6, 1.4, .9, (g, w, h) => { g.fillStyle = '#0c1a2a'; g.fillRect(0, 0, w, h); g.strokeStyle = ['#3FE0FF', '#B6FF3B', '#FFB020'][i]; g.lineWidth = 3; g.beginPath(); g.moveTo(4, h - 6); g.lineTo(w * .4, h * .4); g.lineTo(w * .7, h * .6); g.lineTo(w - 4, 6); g.stroke(); }, { face: 'n', glow: true, px: 48 });
    if (!low) {   // antenna + dish + AC units
      for (let j = 43; j < 58; j += 3) b.round(gx + 1, j, gz + 1, C.lightGray, { h: 3, studs: false });
      b.brick(gx + 1, 58, gz + 1, 1, 1, C.red, { kind: 'plate', mat: 'glow', studs: false });
      b.brick(X0 + 1, 31, Z0 + 12, 3, 2, C.lightGray); b.tile(X0 + 1, 34, Z0 + 12, 3, 2, C.darkGray);
      b.brick(X0 + 1, 31, Z0 + 1, 2, 2, C.lightGray); b.round(X0 + 1, 34, Z0 + 1, C.white, { d: 2, h: 1 });
    }
  }
  // warm lights behind the office windows (the depot is awake before the sun)
  for (const [x, z, l, w] of [[-23, 76.4, 3, .3], [-16, 76.4, 2, .3], [-14.4, 63, .3, 3], [-14.4, 68, .3, 3]]) b.brick(x, 4, z, l, w, '#FFE2A8', { h: 9, mat: 'glow', studs: false });
  b.brick(-14.4, 20, 62, .3, 14, '#FFE9C0', { h: 6, mat: 'glow', studs: false });
  // route-map screen on the office front: live GPS routes
  const mapScreen = b.print(-23, 18.5, 78.14, 7, 4, () => {}, { face: 's', glow: true, px: 48 });
  b.brick(-23.4, 18, 77.9, 7.8, .2, C.black, { h: 12, studs: false });
  const routesPts = [
    [[.06, .8], [.3, .8], [.3, .35], [.62, .35], [.62, .15], [.94, .15]],
    [[.06, .2], [.18, .2], [.18, .6], [.5, .6], [.5, .9], [.94, .9]],
    [[.06, .5], [.4, .5], [.4, .75], [.8, .75], [.8, .4], [.94, .4]],
  ];
  const RC = ['#3FE0FF', '#B6FF3B', '#FFB020'];
  function drawMap(g, W, H, t) {
    g.fillStyle = '#0a1420'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(120,160,200,.18)'; g.lineWidth = 1;
    for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(i * W / 12, 0); g.lineTo(i * W / 12, H); g.stroke(); }
    for (let i = 1; i < 7; i++) { g.beginPath(); g.moveTo(0, i * H / 7); g.lineTo(W, i * H / 7); g.stroke(); }
    routesPts.forEach((pts, k) => {
      g.strokeStyle = RC[k]; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath();
      pts.forEach(([x, y], i) => i ? g.lineTo(x * W, y * H) : g.moveTo(x * W, y * H)); g.stroke();
      const u = ((t * .12 + k * .33) % 1) * (pts.length - 1), i0 = Math.floor(u), f = u - i0, a = pts[i0], c = pts[i0 + 1];
      g.fillStyle = '#FFE033'; g.beginPath(); g.arc((a[0] + (c[0] - a[0]) * f) * W, (a[1] + (c[1] - a[1]) * f) * H, 6, 0, 7); g.fill();
    });
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, W, H * .16);
    text(g, 'LIVE ROUTES · GPS', 10, H * .08, H * .1, '#cfe6ff', 700, 'left');
  }
  redraw(mapScreen, (g, W, H) => drawMap(g, W, H, 0));

  /* ------------------------------------------------------------ plaza: briefing board, chai table */
  const brief = ctx.assembly();               // board + chai table: an assembly, so it can step aside for the coaches
  const board = brief.print(-1.5, 4.4, .24, 3.0, 2.0, () => {}, { face: 's', px: 64 });
  brief.brick(-1.65, 4.2, 0, 3.3, .2, C.darkGray, { h: 6, studs: false });
  brief.brick(-1.5, 0, -.15, .3, .3, C.darkGray, { h: 11, studs: false }); brief.brick(1.2, 0, -.15, .3, .3, C.darkGray, { h: 11, studs: false });
  let checks = 0;
  function drawBoard(g, W, H) {
    g.fillStyle = '#F7F7F2'; g.fillRect(0, 0, W, H); g.strokeStyle = '#999'; g.lineWidth = 4; g.strokeRect(2, 2, W - 4, H - 4);
    text(g, 'CREW CHECKLIST', W / 2, H * .12, H * .1, '#1E2226');
    ['Tyres & fuel', 'Route on GPS', 'Docs & uniform', 'Out on time'].forEach((s, i) => {
      const y = H * (.32 + i * .18); g.strokeStyle = '#333'; g.lineWidth = 3; g.strokeRect(W * .1, y - H * .06, H * .12, H * .12);
      text(g, s, W * .1 + H * .2, y, H * .1, '#333', 600, 'left');
      if (checks > i) { g.strokeStyle = '#1f9d3a'; g.lineWidth = 7; g.beginPath(); g.moveTo(W * .1 + 3, y); g.lineTo(W * .1 + H * .05, y + H * .05); g.lineTo(W * .1 + H * .15, y - H * .09); g.stroke(); }
    });
  }
  redraw(board, drawBoard);
  // chai: a folding table, a flask and paper cups (steam sprites in update)
  brief.brick(2.2, 0, -1.6, .3, .3, C.darkGray, { h: 6, studs: false }); brief.brick(4.3, 0, -.2, .3, .3, C.darkGray, { h: 6, studs: false });
  brief.brick(2.0, 6, -1.8, 2.6, 2, C.white, { kind: 'plate', studs: false });
  brief.round(2.6, 7, -1.4, C.red, { h: 5, studs: false }); brief.round(2.6, 12, -1.4, C.lightGray, { h: 1, studs: false });
  { const CUP = new THREE.CylinderGeometry(.2, .15, .4, 10); CUP.deleteAttribute('uv'); for (const [x, z] of [[3.8, -1.5], [4.0, -.6], [2.8, -.3]]) brief.add(CUP, 'plastic', x, 7 * PH + .2, z, C.white); }
  const briefG = brief.finish(); briefG.position.set(19.6, PH, 75.6); group.add(briefG);
  const STEAM_X = 22.7, STEAM_Z = 74.7;
  if (!low) {
    planter(-24, 84, 4, 2);
    b.round(-14, 0, 79, C.green, { h: 3, studs: false }); b.round(-14, 3, 79, C.green, { h: 1 });   // bin
    b.brick(-23, 0, 80, 1, 1, C.darkGray, { h: 3 }); b.brick(-23, 0, 82, 1, 1, C.darkGray, { h: 3 }); b.plates(-23.2, 3, 79.8, 1.4, 3.4, C.reddishBrown); b.brick(-22, 3, 79.8, .6, 3.4, C.reddishBrown, { h: 4, studs: false });   // bench
    tree(b, -18, 80.5, 0, 'bush', .8, rng);
    lamp(-12, 66); lamp(4, 64, 7);
  }

  /* ------------------------------------------------------------ workshop (x -24..-12, z 39..58) */
  {
    const X0 = -24, Z0 = 39, W = 12, D = 19;
    b.fill(X0, 0, Z0, W, 1, D, C.lightGray, { kind: 'plate' });
    bwall(b, X0, 1, Z0, D, 'z', 6, BR, { holes: low ? [] : [{ at: 6, len: 6, from: 3, to: 5 }] });
    if (!low) glaze(X0, 10, Z0 + 6, 6, 'z', 2, 'w');
    bwall(b, X0 + 1, 1, Z0, W - 1, 'x', 6, BR); bwall(b, X0 + 1, 1, Z0 + D - 1, W - 1, 'x', 6, BR, { holes: [{ at: 3, len: 4, from: 3, to: 5 }] });
    glaze(X0 + 4, 10, Z0 + D - 1, 4, 'x', 2, 's', C.tClear);
    for (const z of [Z0, Z0 + D - 1]) for (let j = 1; j < 19; j += 3) b.brick(X0 + W - 1, j, z, 1, 1, C.tan);   // pilasters at the open front
    b.brick(X0 + W - 1, 19, Z0, 1, D, C.tan, { h: 3 });   // lintel over the open east side
    b.print(X0 + W, 19.5, Z0 + 4, D - 8, 1.0, (g, w, h) => { g.fillStyle = '#1E2226'; g.fillRect(0, 0, w, h); text(g, 'WORKSHOP', w / 2, h / 2 + 1, h * .62, YEL); }, { face: 'e', px: 64 });
    // gabled roof: slopes falling east and west, ridge along z, filled gable ends
    for (let k = 0; k < 5; k++) {
      for (let z = Z0 - 1; z < Z0 + D + 1; z += 4) {
        const Ln = Math.min(4, Z0 + D + 1 - z), rc = k % 2 ? C.darkGray : '#5F6360';
        b.slope(X0 - 1 + k, 19 + k * 3, z, Ln, 'w', rc);
        b.slope(X0 + W - 1 - k, 19 + k * 3, z, Ln, 'e', rc);
      }
      for (const z of [Z0, Z0 + D - 1]) b.brick(X0 + 1 + k, 19 + k * 3, z, W - 2 - k * 2, 1, BR[k % BR.length]);
    }
    b.tiles(X0 + 4, 34, Z0 - 1, 4, D + 2, C.darkRed);
    if (!low) {
      // tyres, oil drums, tool chest, workbench, crates, cones
      for (let i = 0; i < 4; i++) b.round(X0 + 1, i * 2, Z0 + 15, C.black, { d: 2, h: 2, mat: 'rubber', studs: i === 3 });
      for (let i = 0; i < 3; i++) b.round(X0 + 3, i * 2, Z0 + 15.5, C.black, { d: 2, h: 2, mat: 'rubber', studs: i === 2 });
      b.round(X0 + 1, 1, Z0 + 1, C.blue, { d: 2, h: 6 }); b.round(X0 + 3, 1, Z0 + 1, C.blue, { d: 2, h: 6 }); b.round(X0 + 1, 1, Z0 + 3, C.red, { d: 2, h: 6 });
      b.brick(X0 + 1, 1, Z0 + 10, 2, 4, C.red, { h: 6 }); for (let k = 0; k < 3; k++) b.brick(X0 + 2.9, 2 + k * 2, Z0 + 10.2, .2, 3.6, C.lightGray, { kind: 'plate', studs: false });
      b.brick(X0 + 6, 1, Z0 + 1, 5, 2, C.reddishBrown, { kind: 'plate', h: 1 }); b.brick(X0 + 6, 2, Z0 + 1, 1, 2, C.darkGray, { h: 6 }); b.brick(X0 + 10, 2, Z0 + 1, 1, 2, C.darkGray, { h: 6 }); b.plates(X0 + 6, 8, Z0 + 1, 5, 2, C.reddishBrown);
      cone(-10.5, 57.5);
      b.brick(X0 + 2, 18, Z0 + 2, 1, 15, '#FFF3C8', { kind: 'plate', mat: 'glow', studs: false });   // strip light
    }
  }

  /* ------------------------------------------------------------ gate: pillars, gantry, sign, clock, departures board */
  for (const px of [-13, 3]) {
    for (let j = 0; j < 27; j += 3) bwall(b, px, j, 84, 2, 'x', 1, BR), bwall(b, px, j, 85, 2, 'x', 1, BR);
    b.plates(px, 27, 84, 2, 2, C.tan);
  }
  b.fill(-13, 28, 84, 18, 3, 2, C.darkGray, { kind: 'brick' });
  b.tiles(-13, 31, 84, 18, 2, C.tan);
  b.print(-12, 28.1, 86.02, 16, 2.3, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#0d2b55'); grd.addColorStop(1, '#0a1e3c'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = YEL; g.fillRect(0, h * .84, w, h * .16);
    g.fillStyle = YEL; rr(g, h * .25, h * .22, h * .9, h * .5, 8); g.fill(); g.fillStyle = '#0d2b55'; g.fillRect(h * .33, h * .3, h * .3, h * .17); g.fillRect(h * .7, h * .3, h * .3, h * .17);
    g.beginPath(); g.arc(h * .45, h * .74, h * .07, 0, 7); g.arc(h * .95, h * .74, h * .07, 0, 7); g.fill();
    text(g, 'HIMANSHU TRAVEL LINE', w / 2 + h * .45, h * .43, h * .42, '#ffffff', 800);
    text(g, 'INSTITUTIONS · CORPORATE · DELHI TOURS', w / 2 + h * .45, h * .72, h * .13, YEL, 700);
  }, { face: 's', px: 72 });
  // the gate clock on the west pillar
  b.round(-13.2, 16.2, 85.4, C.black, { d: 2, h: 1, studs: false });
  const clock = b.print(-13.05, 16.6, 86.06, 2.1, 2.1, () => {}, { face: 's', px: 96, glow: true });
  let clockMin = 5 * 60 + 40, clockSec = 0;
  function drawClock(g, W, H) {
    const r = W / 2; g.clearRect(0, 0, W, H);
    g.fillStyle = '#FBF8EE'; g.beginPath(); g.arc(r, r, r * .96, 0, 7); g.fill();
    g.strokeStyle = '#1E2226'; g.lineWidth = r * .1; g.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.lineWidth = i % 3 ? 3 : 7; g.beginPath(); g.moveTo(r + Math.sin(a) * r * .7, r - Math.cos(a) * r * .7); g.lineTo(r + Math.sin(a) * r * .82, r - Math.cos(a) * r * .82); g.stroke(); }
    const hand = (a, l, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(r, r); g.lineTo(r + Math.sin(a) * r * l, r - Math.cos(a) * r * l); g.stroke(); };
    hand((clockMin / 60 % 12) / 12 * Math.PI * 2, .45, 9, '#1E2226');
    hand((clockMin % 60) / 60 * Math.PI * 2 + clockSec / 60 / 60 * Math.PI * 2, .68, 6, '#1E2226');
    hand(clockSec / 60 * Math.PI * 2, .74, 2.5, '#C91A09');
    g.fillStyle = '#C91A09'; g.beginPath(); g.arc(r, r, 6, 0, 7); g.fill();
  }
  redraw(clock, drawClock);
  b.brick(-7.2, 27, 84.85, .3, .3, C.darkGray, { h: 2, studs: false });
  b.round(-8.2, 21.6, 84.4, C.black, { d: 2, h: 5.6, studs: false });
  const clockN = b.print(-8.25, 21.9, 84.36, 2.1, 2.1, () => {}, { face: 'n', px: 96, glow: true });
  const clockS = b.print(-8.25, 21.9, 86.44, 2.1, 2.1, () => {}, { face: 's', px: 96, glow: true });
  redraw(clockN, drawClock); redraw(clockS, drawClock);
  // departures board on top of the gantry
  b.brick(-8.4, 32, 84.6, 10.8, .4, C.black, { h: 12, studs: false });
  b.round(-6, 31, 85, C.darkGray, { h: 1 }); b.round(1, 31, 85, C.darkGray, { h: 1 });
  const led = b.print(-8, 32.4, 85.03, 10, 4, () => {}, { face: 's', glow: true, px: 48 });
  const DEP = [['06:00', 'SCHOOL RT 1'], ['06:05', 'DELHI TOUR'], ['06:10', 'CORPORATE A'], ['06:15', 'LOCAL TOUR'], ['06:20', 'STAFF SHUTTLE']];
  let depGone = 0;
  function drawLed(g, W, H) {
    g.fillStyle = '#05080c'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.03)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
    text(g, 'DEPARTURES', W * .04, H * .1, H * .1, '#FFB020', 800, 'left');
    DEP.forEach(([tm, nm], i) => {
      const y = H * (.28 + i * .165), gone = i < depGone, next = i === depGone;
      text(g, tm, W * .04, y, H * .1, '#cfe6ff', 700, 'left'); text(g, nm, W * .22, y, H * .1, '#cfe6ff', 700, 'left');
      text(g, gone ? 'DEPARTED' : next ? 'BOARDING' : 'ON TIME', W * .96, y, H * .1, gone ? '#7CFF6B' : next ? '#FFE033' : '#9fb3c8', 800, 'right');
    });
  }
  redraw(led, drawLed);
  // barrier post
  for (let j = 0; j < 6; j++) b.brick(-11, j, 83, 1, 1, j % 2 ? C.black : C.yellow, { kind: 'plate' });
  b.brick(-11.2, 6, 82.8, 1.4, 1.4, C.darkGray, { kind: 'plate', studs: false });
  if (!low) { bollard(-11.5, 84.5); bollard(-13.6, 83.2); }

  /* ------------------------------------------------------------ dispatch desk on the fence (x 13..21, z 56..58) */
  b.brick(13, 1, 56, 8, 1.6, C.white, { h: 3 }); b.tiles(13, 4, 56, 8, 1.6, C.lightGray);
  b.brick(13, 1, 57.6, 8, .3, YEL, { h: 3, studs: false });
  b.print(13, 1.3, 57.92, 8, .8, (g, w, h) => { g.fillStyle = YEL; g.fillRect(0, 0, w, h); text(g, 'DISPATCH · LIVE GPS', w / 2, h / 2 + 1, h * .62, '#1E2226'); }, { face: 's', px: 64 });
  const SCR = [];
  for (let i = 0; i < 3; i++) {
    const x = 13.6 + i * 2.35, w = i === 1 ? 2.3 : 2.1;
    b.brick(x + w / 2 - .2, 5, 56.4, .4, .4, C.black, { h: 2, studs: false });
    b.brick(x - .1, 6.4, 56.3, w + .2, .25, C.black, { h: 4.4, studs: false });
    SCR.push(b.print(x, 6.6, 56.56, w, 1.6, () => {}, { face: 's', glow: true, px: 72 }));
  }
  // the detour on the dispatch map (map coords: x -12..24 → 0..1, z 38..55 → 0..1)
  let detK = 0;
  const MX = x => (x + 12) / 36, MZ = z => (z - 38) / 17;
  function drawScreen(i, g, W, H) {
    g.fillStyle = '#081420'; g.fillRect(0, 0, W, H);
    if (i === 0) {
      g.strokeStyle = '#2a3a4c'; g.lineWidth = H * .1; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, MZ(51) * H); g.lineTo(W, MZ(51) * H); g.moveTo(MX(-5) * W, MZ(42.5) * H); g.lineTo(W, MZ(42.5) * H); g.stroke();
      g.strokeStyle = '#ff4b3a'; g.lineWidth = H * .08; g.beginPath(); g.moveTo(MX(-12) * W, MZ(51) * H); g.lineTo(MX(13) * W, MZ(51) * H); g.stroke();
      text(g, '✕', MX(-10) * W, MZ(51) * H, H * .2, '#ff4b3a');
      g.strokeStyle = '#2EF05A'; g.lineWidth = H * .06; g.setLineDash([H * .08, H * .05]); g.beginPath(); g.moveTo(W, MZ(51) * H); g.lineTo(MX(19) * W, MZ(51) * H); g.lineTo(MX(11) * W, MZ(42.5) * H); g.lineTo(MX(0) * W, MZ(42.5) * H); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#FFE033'; g.beginPath(); g.arc(MX(busPos.x) * W, MZ(busPos.z) * H, H * .07, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.fillRect(MX(-8) * W - 3, MZ(42.5) * H - H * .12, 6, H * .24);
      text(g, 'SCHOOL', MX(-8) * W, MZ(42.5) * H - H * .2, H * .1, '#cfe6ff', 700);
    } else if (i === 1) {
      text(g, 'ROUTE 4', W / 2, H * .2, H * .14, '#9fb3c8', 800);
      text(g, detK > 0 ? 'REROUTED' : 'JAM AHEAD', W / 2, H * .48, H * .2, detK > 0 ? '#2EF05A' : '#ff4b3a', 800);
      g.fillStyle = '#1b222b'; g.fillRect(W * .1, H * .72, W * .8, H * .1); g.fillStyle = '#2EF05A'; g.fillRect(W * .1, H * .72, W * .8 * detK, H * .1);
    } else {
      text(g, 'SCHOOL GATE', W / 2, H * .22, H * .13, '#9fb3c8', 800);
      text(g, detK >= 1 ? 'ARRIVED' : 'ON TIME', W / 2, H * .52, H * .22, detK >= 1 ? '#7CFF6B' : '#FFE033', 800);
      text(g, 'GPS · LIVE', W / 2, H * .8, H * .1, '#5d7590', 700);
    }
  }
  const busPos = { x: 26, z: 51 };
  const drawScreens = () => SCR.forEach((m, i) => redraw(m, (g, W, H) => drawScreen(i, g, W, H)));
  drawScreens();
  if (!low) { b.brick(19, 5, 56.6, 1, .8, C.white, { h: 2, studs: false }); b.round(15, 1, 58.4, C.black, { h: 3, studs: false }); b.plates(14.6, 4, 58, 1.6, 1.6, C.darkBlue); }   // mug, stool

  /* ------------------------------------------------------------ glass client room (x 5..11, z 77..84) */
  b.plates(5, 1, 77, 6, 7, C.white);
  b.tiles(5, 2, 77, 6, 7, '#D9D2C2');
  for (const [x, z] of [[5, 77], [10, 77], [5, 83], [10, 83]]) for (let j = 2; j < 13; j += 3) b.round(x, j, z, C.white, { h: 3, studs: false });
  for (let r = 0; r < 4; r++) {
    const y = 2 + r * 3, op = r < 3 ? C.tClear : C.tLightBlue;
    b.brick(6, y, 77, 4, 1, op, { mat: 'trans', studs: false });          // back glass
    b.brick(5, y, 78, 1, 5, op, { mat: 'trans', studs: false });          // west glass
    b.brick(10, y, 78, 1, 5, op, { mat: 'trans', studs: false });         // east glass
    if (r === 0) b.brick(6, y, 83.6, 4, .3, op, { mat: 'trans', studs: false });   // front: low rail + transom only, so we see in
  }
  // glass roof on a white frame, so the low sun reaches the table
  b.brick(4.5, 14, 76.5, 7, 1, C.white, { kind: 'plate' }); b.brick(4.5, 14, 83.5, 7, 1, C.white, { kind: 'plate' });
  b.brick(4.5, 14, 77.5, 1, 6, C.white, { kind: 'plate' }); b.brick(10.5, 14, 77.5, 1, 6, C.white, { kind: 'plate' });
  b.brick(5.5, 14, 77.5, 5, 6, C.tClear, { kind: 'plate', mat: 'trans', studs: false });
  b.brick(5.5, 13.4, 80, 5, 1, '#FFF1D6', { kind: 'plate', h: .5, mat: 'glow', studs: false });
  b.brick(4.5, 14, 84.5, 7, .3, YEL, { h: 2, studs: false });
  b.print(5, 14, 84.82, 6, .8, (g, w, h) => { g.fillStyle = YEL; g.fillRect(0, 0, w, h); text(g, 'CLIENT ROOM', w / 2, h / 2 + 1, h * .62, '#1E2226'); }, { face: 's', px: 64 });
  // table, chairs, plant, folders
  b.round(7.5, 2, 80, C.darkGray, { h: 4, studs: false });
  b.brick(6.3, 6, 79.2, 3.4, 2.2, C.white, { kind: 'plate', studs: false }); b.brick(6.3, 7, 79.2, 3.4, 2.2, '#8A5A3A', { kind: 'tile', studs: false });
  const contract = b.print(7.1, 8, 79.6, 1.4, 1.1, () => {}, { face: 'top', px: 96 });
  let signed = 0;
  function drawContract(g, W, H) {
    g.fillStyle = '#FBFBF6'; g.fillRect(0, 0, W, H); text(g, 'CONTRACT', W / 2, H * .14, H * .12, '#1E2226');
    g.fillStyle = '#b8b8b0'; for (let i = 0; i < 5; i++) g.fillRect(W * .12, H * (.3 + i * .09), W * (i === 4 ? .5 : .76), 3);
    g.strokeStyle = '#999'; g.lineWidth = 2; g.beginPath(); g.moveTo(W * .1, H * .86); g.lineTo(W * .45, H * .86); g.moveTo(W * .55, H * .86); g.lineTo(W * .9, H * .86); g.stroke();
    if (signed) { g.strokeStyle = '#0A3463'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 20; i++) { const x = W * (.12 + i * .016), y = H * (.8 - Math.sin(i * 1.3) * .05); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      g.beginPath(); for (let i = 0; i <= 20; i++) { const x = W * (.57 + i * .016), y = H * (.8 - Math.cos(i * 1.1) * .05); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  }
  redraw(contract, drawContract);
  if (!low) {
    b.brick(8.8, 8, 79.5, 1, 1.4, C.blue, { kind: 'plate', studs: false }); b.brick(8.85, 9, 79.55, 1, 1.4, C.red, { kind: 'plate', studs: false });
    for (const z of [78, 81.6]) { b.brick(6.8, 2, z, 1.4, 1.4, C.black, { h: 3, studs: false }); }
    b.round(5.9, 2, 77.9, C.reddishBrown, { h: 3, studs: false }); for (let i = 0; i < 3; i++) b.leaf(6.4 + (rng() - .5) * .6, 6 + i * 1.2, 78.4, .8, C.brightGreen);
    // (back wall left clear: the coaches show through it)
  }

  /* ------------------------------------------------------------ buses */
  const M = materials(quality);
  const WHEEL = (() => { const g = new THREE.CylinderGeometry(.86, .86, .7, low ? 12 : 20); g.rotateZ(Math.PI / 2); g.deleteAttribute('uv'); return g.toNonIndexed(); })();
  const HUB = (() => { const g = new THREE.CylinderGeometry(.45, .45, .76, low ? 8 : 14); g.rotateZ(Math.PI / 2); g.deleteAttribute('uv'); return g.toNonIndexed(); })();
  const texCache = new Map();
  function planeTex(key, w, h, px, draw, glow) {
    if (!texCache.has(key)) {
      const cv = document.createElement('canvas'); cv.width = Math.round(w * px); cv.height = Math.round(h * px); draw(cv.getContext('2d'), cv.width, cv.height);
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
      texCache.set(key, glow ? new THREE.MeshBasicMaterial({ map: tx, toneMapped: false, transparent: true }) : new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: .35, polygonOffset: true, polygonOffsetFactor: -2 }));
    }
    return texCache.get(key);
  }
  const LIV = {
    school: { lower: C.yellow, body: C.yellow, rail: C.black, stripe: C.black, pillar: C.yellow, win: C.tLightBlue, roof: C.white, mat: 'plastic', sign: 'SCHOOL BUS', side: 'SCHOOL BUS', sideCol: '#1E2226', hub: C.lightGray },
    coachR: { lower: C.red, body: C.white, rail: C.red, stripe: C.red, pillar: C.black, win: '#6d8ea6', roof: C.white, mat: 'plastic', sign: 'CORPORATE', side: 'CORPORATE', sideCol: '#C91A09', hub: C.silver, ac: true },
    coachB: { lower: C.blue, body: C.white, rail: C.blue, stripe: C.azure, pillar: C.black, win: '#6d8ea6', roof: C.white, mat: 'plastic', sign: 'DELHI TOUR', side: 'DELHI TOURS', sideCol: '#0055BF', hub: C.silver, ac: true },
    coachT: { lower: C.teal, body: C.white, rail: C.teal, stripe: C.teal, pillar: C.black, win: '#6d8ea6', roof: C.white, mat: 'plastic', sign: 'CORPORATE', side: 'CORPORATE', sideCol: '#069D9F', hub: C.silver, ac: true },
    premium: { lower: '#3a3d44', body: '#EDEAE2', rail: C.gold, stripe: C.gold, pillar: C.black, win: '#3d5566', roof: '#EDEAE2', mat: 'pearl', railMat: 'metal', sign: 'PREMIUM', side: 'PREMIUM', sideCol: '#B08A2A', hub: C.silver, ac: true },
  };
  const L = 14;
  let asmPieces = 0;
  function makeBus(kind) {
    const v = LIV[kind], a = ctx.assembly(), mat = v.mat;
    const side = (y, h, col, holes, m = mat, kindP) => {   // both long sides, as runs between holes
      for (const sx of [0, 4]) {
        let z = 0;
        const hs = holes.filter(H => !H.side || H.side === sx).sort((p, q) => p[0] - q[0]);
        for (const H of [...hs, [L, L]]) { let z1 = H[0]; while (z < z1) { const n = Math.min(4, z1 - z); a.brick(sx, y, z, 1, n, col, { h, mat: m, kind: kindP || (h === 3 ? 'brick' : 'plate'), studs: false }); z += n; } z = Math.max(z, H[1]); }
      }
    };
    const ends = (y, h, col, m = mat) => { a.brick(1, y, 0, 3, 1, col, { h, mat: m, studs: false }); a.brick(1, y, L - 1, 3, 1, col, { h, mat: m, studs: false }); };
    const wheels = [[2, 4], [9, 11]];
    const door = Object.assign([11, 13], { side: 4 });
    // wheels + hubs
    for (const [z0] of wheels) for (const wx of [.3, 4.7]) { a.add(WHEEL, 'rubber', wx, .86, z0 + 1, C.black); a.add(HUB, 'metal', wx, .86, z0 + 1, v.hub); }
    // chassis + skirt with wheel arches
    a.plates(1, 2, 1, 3, L - 2, C.darkGray);
    side(2, 1, v.lower, wheels); ends(2, 1, v.lower);
    side(3, 1, v.lower, [...wheels, door]); ends(3, 1, v.lower);
    side(4, 1, v.lower, [...wheels, door]); ends(4, 1, v.lower);
    side(5, 1, v.rail, [door], v.railMat || mat); ends(5, 1, v.rail, v.railMat || mat);
    side(6, 3, v.body, [door]); ends(6, 3, v.body);
    side(9, 1, v.stripe, [door], v.railMat || mat); ends(9, 1, v.stripe, v.railMat || mat);
    // window band: pillars + glass
    const wins = [[1, 3], [4, 6], [7, 9], [10, 11]], cab = [11, 13];
    for (const sx of [0, 4]) {
      let z = 0;
      for (const [w0, w1] of [...wins, cab]) {
        if (z < w0) a.brick(sx, 10, z, 1, w0 - z, v.pillar, { h: 4, mat: kind === 'school' ? mat : 'plastic', studs: false });
        a.brick(sx, 10, w0, 1, w1 - w0, v.win, { h: 4, mat: 'trans', studs: false }); z = w1;
      }
      a.brick(sx, 10, 13, 1, 1, v.pillar, { h: 4, mat: kind === 'school' ? mat : 'plastic', studs: false });
    }
    a.brick(4, 3, 11, 1, 2, v.win, { h: 7, mat: 'trans', studs: false });   // door glass
    a.brick(1, 10, L - 1, 3, 1, v.win, { h: 4, mat: 'trans', studs: false });   // windshield
    a.brick(1, 10, 0, 3, 1, v.win, { h: 4, mat: 'trans', studs: false });       // rear window
    side(14, 1, kind === 'school' ? C.black : v.stripe, [], kind === 'school' ? 'plastic' : (v.railMat || mat)); ends(14, 1, kind === 'school' ? C.black : v.body);
    a.plates(0, 15, 0, 5, L, v.body, { mat });
    a.tiles(0, 16, 0, 5, L, v.roof, { mat: kind === 'premium' ? 'pearl' : 'plastic' });
    a.brick(1.5, 13.3, 1.2, 2, L - 2.6, '#FFF1CC', { kind: 'plate', h: .6, mat: 'glow', studs: false });   // cabin lights
    if (!low) for (let z = 1.5; z < 11; z += 2.2) a.brick(1, 6, z, 3, 1, kind === 'school' ? C.darkBlue : C.darkRed, { h: 3, studs: false });   // seats
    if (v.ac) { a.brick(1, 17, 4, 3, 5, C.lightGray, { kind: 'plate', mat: kind === 'premium' ? 'metal' : 'plastic' }); a.tiles(1, 18, 4, 3, 5, kind === 'premium' ? C.silver : C.lightGray, { mat: kind === 'premium' ? 'metal' : 'plastic' }); }
    else { a.brick(0, 17, 12.6, 1, 1, C.orange, { kind: 'plate', mat: 'glow', studs: false }); a.brick(4, 17, 12.6, 1, 1, C.orange, { kind: 'plate', mat: 'glow', studs: false }); a.brick(1.5, 17, 6, 2, 2, C.white, { kind: 'plate', studs: false }); }
    // front: bumper, grille, headlights, indicators, wipers, mirrors, destination sign
    a.brick(-.15, 2, 13.65, 5.3, .6, C.black, { kind: 'plate', h: 2, studs: false });
    a.brick(1.4, 4.2, 13.98, 2.2, .18, kind === 'premium' ? C.silver : C.darkGray, { h: 2.6, mat: kind === 'premium' ? 'metal' : 'plastic', studs: false });
    a.brick(.2, 6.2, 13.98, 1.1, .2, '#FFF6DA', { h: 1.4, mat: 'glow', studs: false }); a.brick(3.7, 6.2, 13.98, 1.1, .2, '#FFF6DA', { h: 1.4, mat: 'glow', studs: false });
    a.brick(.2, 5.2, 13.98, .7, .18, C.orange, { h: .8, mat: 'glow', studs: false }); a.brick(4.1, 5.2, 13.98, .7, .18, C.orange, { h: .8, mat: 'glow', studs: false });
    a.brick(1.6, 10.2, 13.99, .12, .08, C.black, { h: 3.2, studs: false }); a.brick(3.2, 10.2, 13.99, .12, .08, C.black, { h: 3.2, studs: false });
    for (const mx of [-.75, 5]) { a.brick(mx === 5 ? 5 : -.75, 12.3, 12.7, .75, .2, C.black, { kind: 'plate', studs: false }); a.brick(mx === 5 ? 5.45 : -.75, 9.4, 12.6, .3, .45, C.black, { h: 3, studs: false }); }
    a.mesh((() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, .7), planeTex('sign' + v.sign, 3.6, .7, 64, (g, W, H) => { g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, W, H); text(g, v.sign, W / 2, H / 2 + 1, H * .62, '#FFB020'); }, true)); m.position.set(2.5, 14 * PH + .4, 14.012); return m; })());
    // rear: tail lights, number plate
    a.brick(.2, 6, -.18, 1, .2, '#FF2A1A', { h: 1.4, mat: 'glow', studs: false }); a.brick(3.8, 6, -.18, 1, .2, '#FF2A1A', { h: 1.4, mat: 'glow', studs: false });
    a.brick(1.6, 3, -.12, 1.8, .14, C.white, { h: 1.4, studs: false });
    // side livery (shared textures)
    const lm = planeTex('side' + kind, 9, 1.1, 64, (g, W, H) => { g.clearRect(0, 0, W, H); text(g, v.side, W * .5, H * .38, H * .48, v.sideCol, 800); text(g, 'HIMANSHU TRAVEL LINE', W * .5, H * .82, H * .22, kind === 'school' ? '#1E2226' : '#555', 700); });
    for (const [x, ry] of [[-.012, -Math.PI / 2], [5.012, Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.1), lm); m.rotation.y = ry; m.position.set(x, 6 * PH + .62, 6); a.mesh(m); }
    asmPieces += a.stats().pieces;
    const g = a.finish();
    const pivot = new THREE.Group(); g.position.set(-2.5, 0, -7); pivot.add(g); group.add(pivot);
    return pivot;
  }

  // parked: a school bus in bay 1, one in the workshop
  const parked = [];
  const park = (kind, x, z, ry, y = PH) => { const p = makeBus(kind); p.position.set(x, y, z); p.rotation.y = ry; parked.push(p); return p; };
  const bay1 = park('school', 8, 63.5, 0);
  const bay2 = park('coachB', 14, 65, 0);
  const bay3 = park('coachR', 20, 65, 0);   // lit backdrop for the dawn briefing   // out on a run by the time the new coaches arrive
  if (!low) park('school', -18.5, 48, Math.PI / 2, PH);

  /* ------------------------------------------------------------ paths (bus centre) */
  function mkPath() {
    const P = { segs: [], L: 0, x: 0, z: 0, hx: 0, hz: 1 };
    P.line = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az); P.segs.push({ t: 0, ax, az, bx, bz, len, s0: P.L }); P.L += len; return P; };
    P.arc = (cx, cz, r, a0, a1) => { const len = Math.abs(a1 - a0) * r; P.segs.push({ t: 1, cx, cz, r, a0, a1, len, s0: P.L }); P.L += len; return P; };
    P.at = (s, wrap) => {
      s = wrap ? ((s % P.L) + P.L) % P.L : Math.max(0, Math.min(P.L - 1e-4, s));
      let sg = P.segs[P.segs.length - 1];
      for (let i = 0; i < P.segs.length; i++) if (s < P.segs[i].s0 + P.segs[i].len) { sg = P.segs[i]; break; }
      const u = (s - sg.s0) / sg.len;
      if (sg.t === 0) { P.x = sg.ax + (sg.bx - sg.ax) * u; P.z = sg.az + (sg.bz - sg.az) * u; P.hx = (sg.bx - sg.ax) / sg.len; P.hz = (sg.bz - sg.az) / sg.len; }
      else { const a = sg.a0 + (sg.a1 - sg.a0) * u, d = Math.sign(sg.a1 - sg.a0); P.x = sg.cx + Math.cos(a) * sg.r; P.z = sg.cz + Math.sin(a) * sg.r; P.hx = -Math.sin(a) * d; P.hz = Math.cos(a) * d; }
      return P;
    };
    return P;
  }
  // the depot loop: street → entry lane → U-turn → exit lane → barrier → street
  const LOOP = mkPath().line(-44, 96, -5, 96).arc(-5, 91, 5, Math.PI / 2, 0).line(0, 91, 0, 61).arc(-3.5, 61, 3.5, 0, -Math.PI)
    .line(-7, 61, -7, 86).arc(-11, 86, 4, 0, Math.PI / 2).line(-11, 90, -44, 90).line(-44, 90, -44, 96);
  const LT = LOOP.L, sStop = LOOP.segs[4].s0 + (75 - 61);
  const mod = (a, m) => ((a % m) + m) % m;
  // the detour: west along the main road, S-turn up the cut-through, west along the back lane to the school
  const XA = 19.5, RR = 4.25;
  const DET = mkPath().line(30, 51, XA, 51).arc(XA, 51 - RR, RR, Math.PI / 2, Math.PI).arc(XA - 2 * RR, 51 - RR, RR, 0, -Math.PI / 2).line(XA - 2 * RR, 42.5, 7, 42.5);
  // the new coaches: up from the street into bays 2 and 3
  const IN = [mkPath().line(20, 103, 20, 65), mkPath().line(14, 107, 14, 65)];

  const BL = 14.5, VMAX = 6.5, ACC = 3.2, DEC = 5;
  const kinds = low ? ['coachR', 'school', 'coachB'] : ['coachR', 'school', 'coachB', 'coachR', 'school'];
  const buses = kinds.map((k, i) => {
    const pivot = makeBus(k);
    const bus = { pivot, s: 0, v: 0, hop: -9, i };
    if (!low) bus.driver = crowd.add({ parent: pivot, x: -1.1, y: 1.3, z: 4.6, ry: 0, pose: 'sit', shirt: C.white, pants: C.darkBlue, hair: 'cap', hatColor: C.darkBlue });
    return bus;
  });
  const detBus = makeBus('school');
  const detDriver = low ? null : crowd.add({ parent: detBus, x: -1.1, y: 1.3, z: 4.6, ry: 0, pose: 'sit', shirt: C.white, pants: C.darkBlue, hair: 'cap', hatColor: C.darkBlue });
  const coaches = [makeBus('premium'), makeBus('premium')];
  let mode = 'wait', minGap = .3, T = 0;
  const bar = { ang: 0, target: 0, passing: null, lastClose: -9, opens: 0 };
  function queue() {
    buses.forEach((bs, i) => { bs.s = mod(sStop - i * (BL + .35), LT); bs.v = 0; });
    bar.passing = null; bar.target = 0; bar.ang = 0; bar.opens = 0;
  }
  queue();

  // barrier arm (assembly): red/white striped boom with a counterweight
  const armA = ctx.assembly();
  for (let i = 0; i < 7; i++) armA.brick(i, 0, 0, 1, 1, i % 2 ? C.white : C.red, { kind: 'plate', studs: false });
  armA.brick(6.6, -.2, .1, .5, .8, C.red, { h: 1.6, mat: 'glow', studs: false });
  armA.brick(-1.6, -1, -.1, 1.6, 1.2, C.darkGray, { h: 3, studs: false });
  const armG = armA.finish(); armG.position.set(0, -.2, -.5);
  const arm = new THREE.Group(); arm.position.set(-10.5, 6.6 * PH, 83.5); arm.add(armG); group.add(arm);

  /* ------------------------------------------------------------ chai steam */
  const puffTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
  const STEAM = [];
  for (let i = 0; i < (low ? 5 : 9); i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0 })); sp.position.set(STEAM_X, 0, STEAM_Z); group.add(sp); STEAM.push(sp); }

  /* ------------------------------------------------------------ figures */
  const H = hero({ x: 16, y: FY, z: 77.0, ry: 0, pose: 'carry' });
  const CC = [16, 79.6];                       // centre of the briefing circle
  const crewSpec = [
    { at: [13.56, 78.71], shirt: C.white, vest: '#B8E62E', hair: 'cap', hatColor: C.darkBlue, skin: '#8D5524' },   // also the dispatcher
    { at: [13.87, 81.09], shirt: C.white, hair: 'cap', hatColor: C.darkBlue, skin: '#C68642' },
    { at: [18.13, 81.09], shirt: '#36AEBF', hair: 'short', skin: '#E0AC69' },
    { at: [18.44, 78.71], shirt: C.white, hair: 'short', skin: '#6B3E26' },
  ].slice(0, low ? 3 : 4);
  const crew = crewSpec.map(c => crowd.add({ x: c.at[0], y: FY, z: c.at[1], ry: Math.atan2(CC[0] - c.at[0], CC[1] - c.at[1]), pose: 'idle', shirt: c.shirt, pants: C.darkBlue, hair: c.hair, hatColor: c.hatColor, skin: c.skin, vest: c.vest || null }));
  const disp = crew[0];
  const KIDC = [['#C91A09', 'short'], ['#0055BF', 'bun'], ['#F2CD37', 'short'], ['#237841', 'long']];
  const kids = KIDC.slice(0, low ? 3 : 4).map(([sh, hr], i) => crowd.add({ x: 2, y: FY, z: 45.6, s: .7, pose: 'run', shirt: '#F2F3F2', pants: '#0A3463', hair: hr, hairColor: '#1E2226', skin: SKN[i % SKN.length], visible: false, vest: null, speed: 1 }));
  const KIDSPOT = [[-7.0, 40.6], [-6.6, 42.0], [-7.2, 43.3], [-6.5, 44.5]];
  const teacher = low ? null : crowd.add({ x: -6.6, y: FY, z: 46.2, ry: Math.PI / 2, pose: 'wave', shirt: C.magenta, pants: C.darkBlue, hair: 'bun', skin: '#C68642' });
  const client = crowd.add({ x: 9, y: 2 * PH, z: 82.3, ry: -Math.PI / 2, pose: 'idle', shirt: '#0A3463', pants: '#0A3463', suit: '#36AEBF', skin: '#E0AC69', hair: 'short', hairColor: '#3B2A20', visible: false });
  if (!low) {
    crowd.add({ x: -19, y: 31 * PH + PH, z: 70.4, ry: Math.PI, pose: 'type', stand: true, shirt: YEL, pants: C.black, hair: 'long', skin: '#C68642' });   // dispatcher in the glass room
    crowd.add({ x: -10.1, y: FY, z: 54, ry: 2.2, pose: 'carry', moving: false, shirt: C.orange, pants: C.darkBlue, hair: 'helmet', hatColor: YEL, vest: '#FE8A18' });   // road worker
  }
  // Pratham's clipboard
  const clip = new THREE.Group();
  { const bd = new THREE.Mesh(new THREE.BoxGeometry(.8, .06, 1.0), M.plastic.clone()); bd.material.color.set('#8A5A3A'); clip.add(bd);
    const pp = new THREE.Mesh(new THREE.PlaneGeometry(.66, .8), new THREE.MeshStandardMaterial({ map: planeTex('clip', .66, .8, 64, (g, W, H) => { g.fillStyle = '#FBFBF6'; g.fillRect(0, 0, W, H); for (let i = 0; i < 5; i++) { g.strokeStyle = '#333'; g.lineWidth = 2; g.strokeRect(5, 10 + i * 9, 6, 6); g.fillStyle = '#999'; g.fillRect(15, 12 + i * 9, W - 22, 2); } }).map, roughness: .5 }));
    pp.rotation.x = -Math.PI / 2; pp.position.y = .035; pp.position.z = .05; clip.add(pp);
    const cl = new THREE.Mesh(new THREE.BoxGeometry(.4, .1, .12), M.metal); cl.position.set(0, .06, -.42); clip.add(cl); }
  group.add(clip);

  /* ------------------------------------------------------------ timeline */
  let curBeat = -1;
  function setFig(f, x, z, ry, pose, y = FY) { f.x = x; f.z = z; f.ry = ry; f.pose = pose; f.y = y; }
  const face = (f, x, z) => Math.atan2(x - f.x, z - f.z);
  function onBeat(i) {
    curBeat = i;
    kids.forEach(k => (k.visible = i === 2)); client.visible = i === 3; briefG.visible = i < 2; bay1.visible = i !== 2; bay2.visible = i < 2; bay3.visible = i < 2; STEAM.forEach(sp => (sp.visible = i === 0));
    crew.forEach((f, k) => { f.visible = i === 0 || (i === 1 && f === disp); });
    if (i === 0) {
      mode = 'wait'; minGap = .3; queue(); checks = 0; redraw(board, drawBoard); clockMin = 5 * 60 + 44;
      crew.forEach((f, k) => setFig(f, crewSpec[k].at[0], crewSpec[k].at[1], Math.atan2(CC[0] - crewSpec[k].at[0], CC[1] - crewSpec[k].at[1]), 'idle'));
    }
    if (i === 1) {
      mode = 'flow'; minGap = 3.5; queue(); depGone = 0;
      { const b0 = buses[0]; b0.s = mod(sStop + 2.5, LT); b0.v = 3; bar.passing = b0; bar.target = 1; bar.ang = 1.45; arm.rotation.z = 1.45; }   // first bus already nosing through the gate redraw(led, drawLed); clockMin = 5 * 60 + 59; clockSec = 30;
      setFig(disp, -3.5, 74.5, -1.9, 'wave'); setFig(H, -3.4, 71.6, 2.6, 'carry');
    }
    if (i === 2) {
      mode = 'flow'; minGap = 3.5; detK = 0; kidOut = 0;
      kids.forEach(k => { k.visible = false; });
      setFig(H, 21.2, 58.6, -2.45, 'point');
    }
    if (i === 3) {
      mode = 'wait'; queue(); minGap = 3.5; signed = 0; redraw(contract, drawContract);
      setFig(H, 7.5, 81.75, .71, 'talk', 2 * PH); setFig(client, 9.3, 82.3, -1.33, 'talk', 2 * PH);
    }
  }
  let kidOut = 0, lastScr = -1, lastClock = -1, lastMap = 0, lastGone = -1, lastSince = 0;

  function stepBuses(dt) {
    const n = buses.length;
    for (let k = 0; k < n; k++) {
      const bs = buses[k], ah = buses[(k - 1 + n) % n];
      let d = mod(ah.s - bs.s, LT) - BL - minGap;
      const toStop = mod(sStop - bs.s, LT);
      const free = bar.passing === bs && bar.ang > 1.0;
      if (toStop < 70 && !free) d = Math.min(d, toStop);
      const vt = Math.min(VMAX, Math.sqrt(Math.max(0, 2 * DEC * Math.max(0, d))));
      bs.v += Math.max(-DEC * 2 * dt, Math.min(ACC * dt, vt - bs.v)); if (bs.v < 0) bs.v = 0;
      bs.s = mod(bs.s + Math.min(bs.v * dt, Math.max(0, d)), LT);
    }
    // barrier: staggered dispatch, one bus at a time
    if (!bar.passing) {
      if (mode === 'flow' && T - bar.lastClose > .7) for (const bs of buses) if (mod(sStop - bs.s, LT) < .25) { bar.passing = bs; bar.target = 1; sfx.play('beep'); break; }
    } else if (mod(bar.passing.s - sStop, LT) > 16.5 && mod(bar.passing.s - sStop, LT) < 120) { bar.passing = null; bar.target = 0; bar.lastClose = T; bar.opens++; }
    bar.ang += Math.max(-2.6 * dt, Math.min(2.6 * dt, bar.target * 1.45 - bar.ang));
    arm.rotation.z = bar.ang;
  }
  function placeBus(pv, P, t, k, moving) {
    pv.position.set(P.x, PH + (moving ? Math.abs(Math.sin(Math.floor(t * 12) / 12 * 9 + k)) * .04 : 0), P.z);
    pv.rotation.y = Math.atan2(P.hx, P.hz);
  }
  function placeBuses(t) {
    for (const bs of buses) {
      const P = LOOP.at(bs.s, true);
      placeBus(bs.pivot, P, t, bs.i, bs.v > .3);
      const hop = Math.max(0, Math.sin(Math.min(Math.PI, (t - bs.hop) * 7))) * .9 * (t - bs.hop < .45 ? 1 : 0);
      bs.pivot.position.y += hop;
      bs.pivot.visible = P.x > -29 && P.x < 29 && !(curBeat === 3 && bs.i >= 3) && curBeat !== 2; if (bs.driver) bs.driver.visible = bs.pivot.visible;
    }
  }
  placeBuses(0);
  // detour bus and coaches start parked off stage
  const runPath = (P, d, stopLen = 3.5) => (d < P.L - stopLen ? d : P.L - stopLen + stopLen * (1 - Math.exp(-(d - (P.L - stopLen)) / stopLen)));
  placeBus(detBus, DET.at(0), 0, 0, false); detBus.visible = false; if (detDriver) detDriver.visible = false;
  coaches.forEach((c, k) => { placeBus(c, IN[k].at(0), 0, 0, false); c.visible = false; });

  const clickables = buses.map(bs => ({ object: bs.pivot, onClick() { bs.hop = T; sfx.play('horn'); } }));
  clickables.push({ object: arm, onClick() { if (!bar.passing) { bar.target = bar.target ? 0 : 1; setTimeout(() => { if (!bar.passing) bar.target = 0; }, 1200); } } });

  function update(dt, t, s) {
    if (!s.here) return;
    T += dt;
    const since = s.since, bt = s.beat;
    if (bt >= 0 && bt !== curBeat) onBeat(bt);
    const TS = Math.floor(T * 12) / 12;
    // ---- 0 dawn: the briefing
    if (bt === 0) {
      const nc = since < 1.2 ? 0 : Math.min(4, 1 + Math.floor((since - 1.2) / 1.1));
      if (nc !== checks) { checks = nc; redraw(board, drawBoard); sfx.play('snap'); }
      const ticking = since > 1.0 && since < 5.9 && ((since - 1.0) % 1.1) < .3;
      setFig(H, 16, 77.0, ticking ? 1.05 : -.1, ticking ? 'point' : 'carry');
      crew.forEach((f, k) => { f.pose = since > 5.8 && since < 7.4 ? (k % 2 ? 'clap' : 'cheer') : k === 1 ? 'talk' : 'idle'; });
      if (since > 5.8 && lastSince <= 5.8) sfx.play('cheer');
      // steam from the chai flask
      for (let i = 0; i < STEAM.length; i++) { const u = ((T * .45 + i / STEAM.length) % 1); const sp = STEAM[i]; sp.position.set(STEAM_X + Math.sin(u * 5 + i) * .25 * u, 13.6 * PH + u * 2.6, STEAM_Z + Math.cos(u * 4 + i) * .15 * u); sp.scale.setScalar(.35 + u * 1.1); sp.material.opacity = Math.sin(u * Math.PI) * .55; }
      if (T - lastMap > .2) { lastMap = T; redraw(mapScreen, (g, W, H) => drawMap(g, W, H, T)); }
      const cm = 5 * 60 + 44 + Math.floor(since / 4); if (cm !== clockMin) { clockMin = cm; }
    }
    // ---- 1 morning: out on time
    if (bt === 1) {
      if (bar.opens !== depGone) { depGone = Math.min(DEP.length, bar.opens); }
      setFig(disp, -3.5, 74.5, bar.passing ? -1.9 : -1.4, bar.passing ? 'wave' : 'point');
      const pv = bar.passing ? bar.passing.pivot.position : null;
      setFig(H, -3.4, 71.6, pv ? 2.6 - .4 * Math.sin(T) : 2.6, 'carry');
      clockSec = 30 + since * 4; clockMin = 5 * 60 + 59 + Math.floor(clockSec / 60); clockSec %= 60;
    }
    // ---- 2 day: around the jam
    if (bt === 2) {
      const d = Math.max(0, since - .4) * 9.5, sNow = runPath(DET, d);
      const P = DET.at(sNow); detBus.visible = true; if (detDriver) detDriver.visible = true; placeBus(detBus, P, T, 0, DET.L - sNow > .3); busPos.x = P.x; busPos.z = P.z;
      detK = Math.min(1, sNow / (DET.L - .4));
      const arrived = DET.L - sNow < .4;
      if (arrived && !kidOut) { kidOut = since; sfx.play('chime'); }
      kids.forEach((k, i) => {
        const t0 = kidOut ? since - kidOut - i * .35 : -1;
        if (t0 < 0) { k.visible = false; return; }
        k.visible = true;
        const [gx, gz] = KIDSPOT[i], sx = 2.2, sz = 45.6, mx = -4.6, mz = 43 + (i - 1.5) * .6;
        const l1 = Math.hypot(mx - sx, mz - sz), l2 = Math.hypot(gx - mx, gz - mz), dd = t0 * 4.2;
        if (dd < l1) { const u = dd / l1; setFig(k, lerp(sx, mx, u), lerp(sz, mz, u), Math.atan2(mx - sx, mz - sz), 'run'); }
        else if (dd < l1 + l2) { const u = (dd - l1) / l2; setFig(k, lerp(mx, gx, u), lerp(mz, gz, u), Math.atan2(gx - mx, gz - mz), 'run'); }
        else setFig(k, gx, gz, Math.PI / 2 + .3, 'wave');
      });
      if (teacher) teacher.pose = kidOut ? 'wave' : 'idle';
      H.pose = since < 3.4 ? 'point' : kidOut ? 'cheer' : 'idle';
      if (T - lastScr > .15) { lastScr = T; drawScreens(); }
      for (const m of hazards) m.visible = (TS % .8) < .4;
      roadLamp.visible = (TS % .6) < .3;
    } else if (detBus.visible && bt !== 2) { detBus.visible = false; if (detDriver) detDriver.visible = false; }
    // ---- 3 golden: the handshake, coaches roll in
    if (bt === 3) {
      const shake = since > 1.3 && since < 3.6;
      setFig(H, shake ? 7.65 : 7.5, 81.75, .71, since < 1.3 ? 'talk' : shake ? 'point' : since < 5.2 ? 'clap' : 'talk', 2 * PH + (shake ? Math.abs(Math.sin(TS * 9)) * .05 : 0));
      setFig(client, shake ? 9.15 : 9.3, 82.3, -1.33, since < 1.3 ? 'idle' : shake ? 'point' : 'talk', 2 * PH + (shake ? Math.abs(Math.sin(TS * 9 + 1)) * .05 : 0));
      if (since > 5.2) { client.ry = -.5; }
      if (since > 2.3 && !signed) { signed = 1; redraw(contract, drawContract); sfx.play('snap'); }
      coaches.forEach((c, k) => { const d = Math.max(0, since - 2.4 - k * 1.0) * 10, sNow = runPath(IN[k], d, 7); c.visible = true; placeBus(c, IN[k].at(sNow), T, k, IN[k].L - sNow > .3); });
    } else if (coaches[0].visible) coaches.forEach(c => (c.visible = false));
    lastSince = since;
    // ---- the depot keeps living
    stepBuses(dt); placeBuses(T);
    if (bt === 1 && depGone !== lastGone) { lastGone = depGone; redraw(led, drawLed); }
    const ck = Math.floor(clockMin * 60 + clockSec); if (ck !== lastClock) { lastClock = ck; redraw(clock, drawClock); if (bt === 1) redraw(clockN, drawClock); }
    // the clipboard follows Pratham's hands
    const showClip = H.pose === 'carry' || (bt === 0 && H.pose === 'point');
    clip.visible = showClip;
    if (showClip) {
      if (H.pose === 'carry') { clip.position.set(H.x + Math.sin(H.ry) * 1.05, H.y + 2.5, H.z + Math.cos(H.ry) * 1.05); clip.rotation.set(.55, H.ry, 0, 'YXZ'); }
      else { clip.position.set(H.x - Math.cos(H.ry) * .95 + Math.sin(H.ry) * .3, H.y + 1.7, H.z + Math.sin(H.ry) * .95 + Math.cos(H.ry) * .3); clip.rotation.set(1.35, H.ry, 0, 'YXZ'); }
    }
  }

  const P1 = b.stats().pieces;
  window.__htlStats = { pieces: P1 - P0, asmPieces: asmPieces + 30, figures: crowd.figs.length - F0, assemblies: parked.length + buses.length + 4 };
  console.log(`[htl] pieces ${P1 - P0}, figures ${crowd.figs.length - F0}`);

  return {
    group,
    beats: [
      { mood: 'dawn', cam: { pos: [15.0, 4.2, 96], look: [14.9, 3.3, 78], fov: 28, aperture: .0013 },
        title: { kicker: 'Himanshu Travel Line · 2023–25', big: 'Before sunrise.', small: 'Daily crew briefings' }, hold: 7.5 },
      { mood: 'morning', cam: { pos: [5, 5.6, 101], look: [-10.5, 5.2, 82], fov: 40, aperture: .0009 },
        title: { big: 'Out on time.', small: 'Departure delays down 28% in two months' }, hold: 7.5 },
      { mood: 'day', cam: { pos: [28, 24, 73], look: [4, 1, 48], fov: 36, aperture: .0006 },
        title: { big: 'Around the jam.', small: 'GPS rerouting · service delays down 47%' }, hold: 8 },
      { mood: 'golden', cam: { pos: [6.5, 4.8, 89.5], look: [9.0, 4.0, 81], fov: 36, aperture: .0011 },
        title: { big: 'The handshake.', small: '₹2.5 Cr in new B2B business' }, hold: 7.5 },
    ],
    update, onBeat, clickables,
  };
}
