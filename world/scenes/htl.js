/* htl.js: Himanshu Travel Line bus depot (2023–25). The hero scene.
   Layout (world studs, plot x -24..24, z 38..86, camera looks north):
     west column  : workshop (z 39..58), two-storey depot office + glass dispatch room (z 61..78), plaza (z 78..85)
     middle       : exit lane (x -9.5..-4.5, southbound, boom barrier at z 83.5) and entry lane (x -2.5..2.5, northbound),
                    joined by a U-turn at the back of the yard; gate gantry with the company sign at z 84..86
     east column  : six painted bays (x 5..23, z 40..71), fuel island with canopy (z 73..85)
   Five buses run a closed loop (street → entry lane → U-turn → exit lane → barrier → street) with a
   car-following model, so the yard never freezes. Beats:
     0 dawn jam: buses nose-to-tail at a closed barrier, horns, an angry driver; Pratham walks out with a tablet,
       runs a crew briefing (checklist ticks), the barrier lifts and the queue starts to breathe.      −28%
     1 the fix: GPS route lines light up across the yard floor, the barrier lifts in a steady rhythm and buses
       leave one by one; the gate board's delay bar shrinks.                                            −47%
     2 payoff at the fuel island: handshake over a contract, gold coins stack into towers, the pump counter
       ticks up fuel saved, a premium coach gleams.                                                     ₹2.5 Cr */
import { materials } from '../bricks.js';

export async function build(ctx) {
  const { THREE, b, C, PH, tree, crowd, quality, rng, sfx, hero } = ctx;
  const low = quality === 'low';
  const group = new THREE.Group();
  const P0 = b.stats().pieces;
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

  /* ------------------------------------------------------------ ground */
  b.tiles(-13, 0, 38, 37, 48, C.darkGray);                         // the yard: smooth asphalt
  b.tiles(-13, 0, 38, 3, 48, C.lightGray, { flip: 1 });            // sidewalk by the office (x -13..-10)
  b.tiles(5, 1, 73, 19, 13, C.lightGray, { flip: 1 });             // fuel island pad (a plate higher)
  b.tiles(-24, 0, 78, 11, 8, C.sand);                               // plaza in front of the office
  b.tiles(-24, 0, 58, 11, 3, C.lightGray);
  // yard paint: bay lines (thin tiles), lane dashes, stop bar, zebra at the gate
  for (const bx of [5, 11, 17, 23]) for (const [z0, z1] of [[40, 55], [56, 71]]) b.brick(bx - .18, 1, z0, .36, z1 - z0, C.white, { kind: 'tile', h: .35 });
  for (const [z0] of [[40], [56]]) b.brick(5, 1, z0 - .18, 18, .36, C.white, { kind: 'tile', h: .35 });
  b.brick(5, 1, 71 - .18, 18, .36, C.white, { kind: 'tile', h: .35 });
  for (let z = 48; z < 80; z += 4) b.brick(-3.68, 1, z, .36, 2.2, C.yellow, { kind: 'tile', h: .35 });
  b.brick(-9.6, 1, 82.1, 5.2, .5, C.white, { kind: 'tile', h: .35 });
  for (let x = -10; x < 4; x += 1.6) b.brick(x, 1, 85.9 - 3, .9, 2.6, C.white, { kind: 'tile', h: .35 });
  // printed yard markings: bay numbers, PREMIUM bay, lane arrows, EXIT / IN
  b.print(-13, 1, 38, 37, 48, (g, W, H) => {
    const s = W / 37, X = x => (x + 13) * s, Z = z => (z - 38) * s;
    g.clearRect(0, 0, W, H);
    const arrow = (x, z, dir, col) => { g.save(); g.translate(X(x), Z(z)); g.rotate(dir); g.fillStyle = col; g.beginPath(); g.moveTo(0, -1.6 * s); g.lineTo(1.1 * s, -.2 * s); g.lineTo(.4 * s, -.2 * s); g.lineTo(.4 * s, 1.5 * s); g.lineTo(-.4 * s, 1.5 * s); g.lineTo(-.4 * s, -.2 * s); g.lineTo(-1.1 * s, -.2 * s); g.closePath(); g.fill(); g.restore(); };
    for (const z of [54, 66]) arrow(-7, z, Math.PI, 'rgba(255,255,255,.85)');
    for (const z of [56, 72]) arrow(0, z, 0, 'rgba(255,255,255,.85)');
    g.save(); g.translate(X(-7), Z(79)); text(g, 'EXIT', 0, 0, s * 1.4, 'rgba(255,255,255,.9)'); g.restore();
    g.save(); g.translate(X(0), Z(79.5)); g.rotate(Math.PI); text(g, 'IN', 0, 0, s * 1.4, 'rgba(255,255,255,.9)'); g.restore();
    let n = 1; for (const z of [53.5, 69.5]) for (const x of [8, 14, 20]) { text(g, String(n++).padStart(2, '0'), X(x), Z(z), s * 1.1, 'rgba(255,255,255,.85)'); }
    for (const [x, z] of [[20, 58], [20, 42]]) text(g, 'PREMIUM', X(x), Z(z), s * .8, 'rgba(242,183,5,.95)');
  }, { face: 'top', transparent: true, px: 20 });

  /* ------------------------------------------------------------ perimeter */
  bwall(b, -12, 0, 38, 35, 'x', 2, BR);                              // north wall
  bwall(b, 23, 0, 39, 34, 'z', 2, BR);                               // east wall (to the fuel island)
  bwall(b, -24, 0, 58, 3, 'z', 2, BR);
  if (!low) {
    b.tiles(-12, 6, 38, 35, 1, C.tan); b.tiles(23, 6, 39, 1, 34, C.tan);
    for (let x = -11; x < 23; x += 4) { b.round(x, 7, 38, C.darkGray, { h: 6, studs: false }); }
    for (let z = 41; z < 73; z += 4) { b.round(23, 7, z, C.darkGray, { h: 6, studs: false }); }
    b.brick(-12, 12.6, 38.3, 35, .4, C.darkGray, { kind: 'plate', studs: false });
    b.brick(23.3, 12.6, 39, .4, 34, C.darkGray, { kind: 'plate', studs: false });
    for (const [x, z, k] of [[-9, 40.5, 'pine'], [21.2, 37.6 + 1.5, 'round']]) tree(b, x, z, 0, k, .9, rng);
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
  // route-map screen on the office front: a city grid with live coloured routes and buses
  const mapScreen = b.print(-23, 18.5, 78.14, 7, 4, () => {}, { face: 's', glow: true, px: 56 });
  b.brick(-23.4, 18, 77.9, 7.8, .2, C.black, { h: 12, studs: false });
  const routesPts = [
    [[.06, .8], [.3, .8], [.3, .35], [.62, .35], [.62, .15], [.94, .15]],
    [[.06, .2], [.18, .2], [.18, .6], [.5, .6], [.5, .9], [.94, .9]],
    [[.06, .5], [.4, .5], [.4, .75], [.8, .75], [.8, .4], [.94, .4]],
  ];
  const RC = ['#3FE0FF', '#B6FF3B', '#FFB020'];
  let mapK = 0;   // 0 = tangled red routes, 1 = clean GPS routes
  function drawMap(g, W, H, t) {
    g.fillStyle = '#0a1420'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(120,160,200,.18)'; g.lineWidth = 1;
    for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(i * W / 12, 0); g.lineTo(i * W / 12, H); g.stroke(); }
    for (let i = 1; i < 7; i++) { g.beginPath(); g.moveTo(0, i * H / 7); g.lineTo(W, i * H / 7); g.stroke(); }
    g.fillStyle = 'rgba(60,120,80,.35)'; g.fillRect(W * .7, H * .5, W * .14, H * .22); g.fillRect(W * .1, H * .05, W * .12, H * .1);
    routesPts.forEach((pts, k) => {
      g.strokeStyle = mapK > .5 ? RC[k] : '#ff4b3a'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath();
      pts.forEach(([x, y], i) => { const yy = y + (1 - mapK) * Math.sin(i * 2.3 + k) * .08; i ? g.lineTo(x * W, yy * H) : g.moveTo(x * W, yy * H); }); g.stroke();
      // a bus dot travelling along
      const u = ((t * .12 + k * .33) % 1) * (pts.length - 1), i0 = Math.floor(u), f = u - i0, a = pts[i0], c = pts[i0 + 1];
      g.fillStyle = '#FFE033'; g.beginPath(); g.arc((a[0] + (c[0] - a[0]) * f) * W, (a[1] + (c[1] - a[1]) * f) * H, 7, 0, 7); g.fill();
    });
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, W, H * .16);
    text(g, 'LIVE ROUTES · GPS', 10, H * .08, H * .1, '#cfe6ff', 700, 'left');
    text(g, mapK > .5 ? 'ON TIME' : 'DELAYED', W - 10, H * .08, H * .1, mapK > .5 ? '#7CFF6B' : '#ff5a48', 800, 'right');
  }
  { const cv = mapScreen.userData.canvas, g = cv.getContext('2d'); drawMap(g, cv.width, cv.height, 0); mapScreen.material.map.needsUpdate = true; }

  /* ------------------------------------------------------------ plaza: briefing board, bench, planters */
  const board = b.print(-12.9, 4.6, 76.14, 2.6, 1.75, () => {}, { face: 's', px: 64 });
  b.brick(-13.0, 4.4, 76.0, 2.8, .12, C.darkGray, { h: 5, studs: false });
  b.brick(-13.0, 0, 75.8, .3, .3, C.darkGray, { h: 10, studs: false }); b.brick(-10.5, 0, 75.8, .3, .3, C.darkGray, { h: 10, studs: false });
  let checks = 0;
  function drawBoard(g, W, H) {
    g.fillStyle = '#F7F7F2'; g.fillRect(0, 0, W, H); g.strokeStyle = '#999'; g.lineWidth = 4; g.strokeRect(2, 2, W - 4, H - 4);
    text(g, 'CREW CHECKLIST', W / 2, H * .13, H * .1, '#1E2226');
    ['Fuel & tyres', 'Route on GPS', 'Docs & crew', 'Leave on time'].forEach((s, i) => {
      const y = H * (.32 + i * .18); g.strokeStyle = '#333'; g.lineWidth = 3; g.strokeRect(W * .1, y - H * .06, H * .12, H * .12);
      text(g, s, W * .1 + H * .2, y, H * .1, '#333', 600, 'left');
      if (checks > i) { g.strokeStyle = '#1f9d3a'; g.lineWidth = 7; g.beginPath(); g.moveTo(W * .1 + 3, y); g.lineTo(W * .1 + H * .05, y + H * .05); g.lineTo(W * .1 + H * .15, y - H * .09); g.stroke(); }
    });
  }
  const redraw = (m, fn) => { const cv = m.userData.canvas; fn(cv.getContext('2d'), cv.width, cv.height); m.material.map.needsUpdate = true; };
  redraw(board, drawBoard);
  if (!low) {
    planter(-24, 84, 4, 2); planter(-20, 84, 4, 2);
    b.brick(-23, 0, 80, 1, 1, C.darkGray, { h: 3 }); b.brick(-23, 0, 82, 1, 1, C.darkGray, { h: 3 }); b.plates(-23.2, 3, 79.8, 1.4, 3.4, C.reddishBrown);   // bench
    b.brick(-22, 3, 79.8, .6, 3.4, C.reddishBrown, { h: 4, studs: false });
    b.round(-14, 0, 79, C.green, { h: 3, studs: false }); b.round(-14, 3, 79, C.green, { h: 1 });   // bin
    tree(b, -22.5, 79.2 + 1.5, 0, 'bush', .8, rng);
    lamp(-12, 66); lamp(-12, 50); lamp(4, 60, 7); lamp(4, 44, 7);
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
      crate(-11, 0, 40); crate(-11, 3, 40, C.tan); cone(-10.5, 55); cone(-10.5, 57.5);
      b.brick(X0 + 2, 18, Z0 + 2, 1, 15, '#FFF3C8', { kind: 'plate', mat: 'glow', studs: false });   // strip light
    }
  }

  /* ------------------------------------------------------------ gate: pillars, gantry, sign, LED board, barrier post */
  for (const px of [-13, 3]) {
    for (let j = 0; j < 27; j += 3) bwall(b, px, j, 84, 2, 'x', 1, BR), bwall(b, px, j, 85, 2, 'x', 1, BR);
    b.plates(px - .0, 27, 84, 2, 2, C.tan);
  }
  b.fill(-13, 28, 84, 18, 3, 2, C.darkGray, { kind: 'brick' });
  b.tiles(-13, 31, 84, 18, 2, C.tan);
  b.print(-12, 28.1, 86.02, 16, 2.3, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#0d2b55'); grd.addColorStop(1, '#0a1e3c'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = YEL; g.fillRect(0, h * .84, w, h * .16);
    // little bus emblem
    g.fillStyle = YEL; rr(g, h * .25, h * .22, h * .9, h * .5, 8); g.fill(); g.fillStyle = '#0d2b55'; g.fillRect(h * .33, h * .3, h * .3, h * .17); g.fillRect(h * .7, h * .3, h * .3, h * .17);
    g.beginPath(); g.arc(h * .45, h * .74, h * .07, 0, 7); g.arc(h * .95, h * .74, h * .07, 0, 7); g.fill();
    text(g, 'HIMANSHU TRAVEL LINE', w / 2 + h * .45, h * .43, h * .42, '#ffffff', 800);
    text(g, 'SCHOOL · CORPORATE · PREMIUM', w / 2 + h * .45, h * .72, h * .13, YEL, 700);
  }, { face: 's', px: 72 });
  // LED board on top of the gantry: service delays
  b.brick(-8.4, 32, 84.6, 10.8, .4, C.black, { h: 12, studs: false });
  b.round(-6, 31, 85, C.darkGray, { h: 1 }); b.round(1, 31, 85, C.darkGray, { h: 1 });
  const led = b.print(-8, 32.4, 85.03, 10, 4, () => {}, { face: 's', glow: true, px: 56 });
  let ledK = 0, ledFlash = 0;
  function drawLed(g, W, H) {
    g.fillStyle = '#05080c'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.03)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
    text(g, 'SERVICE DELAYS', W * .05, H * .16, H * .11, '#9fb3c8', 800, 'left');
    const k = ledK, len = 1 - .47 * k, bw = W * .62, bx = W * .05, by = H * .3, bh = H * .22;
    g.fillStyle = '#1b222b'; g.fillRect(bx, by, bw, bh);
    const col = k < .5 ? `rgb(255,${Math.round(70 + 120 * k)},60)` : `rgb(${Math.round(255 - 250 * (k - .5))},${Math.round(130 + 120 * (k - .5))},${Math.round(60 + 40 * k)})`;
    g.fillStyle = col; g.fillRect(bx, by, bw * len, bh);
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(bx + bw * .53, by - 6); g.lineTo(bx + bw * .53, by + bh + 6); g.stroke(); g.setLineDash([]);
    const big = k < .02 ? (ledFlash ? 'LATE' : '') : `−${Math.round(47 * k)}%`;
    text(g, big, W * .84, H * .41, H * .26, k < .02 ? '#ff4b3a' : '#7CFF6B', 800);
    text(g, 'BUSES OUT', W * .05, H * .7, H * .11, '#9fb3c8', 800, 'left');
    const nb = 10; for (let i = 0; i < nb; i++) { g.fillStyle = i < 6 + Math.round(2.6 * k) - (k > .99 ? 0 : 0) ? YEL : '#2a2f36'; rr(g, W * .05 + i * W * .062, H * .78, W * .05, H * .12, 4); g.fill(); }
    text(g, k > .02 ? `+${Math.round(26 * k)}%` : '', W * .84, H * .84, H * .2, YEL, 800);
  }
  redraw(led, drawLed);
  // barrier post + guard booth
  for (let j = 0; j < 6; j++) b.brick(-11, j, 83, 1, 1, j % 2 ? C.black : C.yellow, { kind: 'plate' });
  b.brick(-11.2, 6, 82.8, 1.4, 1.4, C.darkGray, { kind: 'plate', studs: false });
  if (!low) {
    // booth by the east pillar
    b.fill(5, 1, 79, 3, 1, 4, C.lightGray, { kind: 'plate' });
    bwall(b, 5, 2, 79, 3, 'x', 4, C.white, { holes: [{ at: 1, len: 1, from: 1, to: 3 }] }); bwall(b, 5, 2, 82, 3, 'x', 4, C.white, { holes: [{ at: 0, len: 3, from: 1, to: 3 }] });
    b.brick(5, 5, 82, 3, 1, C.tLightBlue, { mat: 'trans', h: 6, studs: false });
    bwall(b, 5, 2, 80, 2, 'z', 4, C.white, { holes: [{ at: 0, len: 2, from: 1, to: 3 }] }); b.brick(5, 5, 80, 1, 2, C.tLightBlue, { mat: 'trans', h: 6, studs: false });
    bwall(b, 7, 2, 80, 2, 'z', 4, C.white);
    b.plates(4.5, 14, 78.5, 4, 5, YEL); b.tiles(4.5, 15, 78.5, 4, 5, C.white);
    bollard(-11.5, 87 - 2.5); bollard(4, 82); bollard(4, 79);
  }

  /* ------------------------------------------------------------ fuel island (x 5..24, z 73..86, pad at plate 1) */
  {
    // pump island (z 80..82) with two pumps facing south, canopy on four columns
    b.brick(9, 2, 80.5, 12, 2, C.yellow, { kind: 'plate' }); b.tiles(9, 3, 80.5, 12, 2, C.lightGray);
    for (let x = 9; x < 21; x += 2) b.brick(x, 2, 82.45, 1, .1, x % 4 === 1 ? C.black : C.yellow, { kind: 'plate', studs: false });
    for (const px of [11, 17]) {
      b.brick(px, 4, 80.8, 2, 1.4, C.white, { h: 9, studs: false }); b.brick(px, 13, 80.8, 2, 1.4, YEL, { h: 2, studs: false });
      b.brick(px + 2, 6, 81.1, .3, .8, C.black, { h: 3, studs: false }); b.brick(px + 2.05, 7.5, 81.3, .5, .4, C.black, { h: 4, studs: false });
    }
    for (const [x, z] of [[8, 80.5], [21, 80.5], [8, 74], [21, 74]]) for (let j = 2; j < 26; j += 3) b.round(x, j, z, C.white, { h: 3, studs: false });
    b.plates(6, 26, 73, 18, 11, C.white); b.tiles(6, 27, 73, 18, 11, C.white);
    b.brick(6, 26, 84, 18, .5, YEL, { h: 2, studs: false }); b.brick(6, 26, 72.5, 18, .5, YEL, { h: 2, studs: false });
    b.print(10, 26, 84.52, 10, .8, (g, w, h) => { g.fillStyle = YEL; g.fillRect(0, 0, w, h); text(g, 'FUEL · DIESEL · CNG', w / 2, h / 2 + 1, h * .6, '#1E2226'); }, { face: 's', px: 64 });
    for (let x = 8; x < 23; x += 4) for (const z of [75, 79]) b.brick(x, 25, z, 2, 1, '#FFF8E0', { kind: 'plate', mat: 'glow', studs: false });
    if (!low) { b.brick(22, 2, 74.5, 1, 2, C.red, { h: 6 }); b.print(22, 3.5, 76.52, 1, 1, (g, w, h) => { g.fillStyle = '#C91A09'; g.fillRect(0, 0, w, h); text(g, '!', w / 2, h / 2, h * .8, '#fff'); }, { face: 's', px: 32 }); }
  }
  // the pump counter (fuel saved per year), facing the camera
  const pumpCounter = b.print(11.15, 9, 82.22, 1.7, 1.2, () => {}, { face: 's', glow: true, px: 96 });
  let fuelK = 0;
  function drawPump(g, W, H) {
    g.fillStyle = '#0a0f0a'; g.fillRect(0, 0, W, H);
    text(g, 'FUEL SAVED / YR', W / 2, H * .2, H * .13, '#9fe0a8', 700);
    text(g, `₹${(9 * fuelK).toFixed(1)} L`, W / 2, H * .58, H * .34, '#7CFF6B', 800);
    g.fillStyle = '#7CFF6B'; g.fillRect(W * .1, H * .84, W * .8 * fuelK, H * .06);
  }
  redraw(pumpCounter, drawPump);
  const pump2 = b.print(17.15, 9, 82.22, 1.7, 1.2, (g, W, H) => { g.fillStyle = '#0a0f0a'; g.fillRect(0, 0, W, H); text(g, 'PRODUCTIVE HRS', W / 2, H * .25, H * .12, '#9fe0a8', 700); text(g, '+15%', W / 2, H * .62, H * .36, YEL, 800); }, { face: 's', glow: true, px: 96 });
  // contract table + coin plinth on the pad
  b.brick(8, 2, 83.6, 3, 1.6, C.white, { kind: 'plate', studs: false });
  b.round(9, 2, 84.0, C.darkGray, { h: 5, studs: false }); b.plates(7.8, 7, 83.4, 3.4, 2, C.reddishBrown); b.tiles(7.8, 8, 83.4, 3.4, 2, C.reddishBrown);
  const contract = b.print(8.6, 9, 83.6, 1.4, 1.1, () => {}, { face: 'top', px: 96 });
  let signed = 0;
  function drawContract(g, W, H) {
    g.fillStyle = '#FBFBF6'; g.fillRect(0, 0, W, H); text(g, 'CONTRACT', W / 2, H * .14, H * .12, '#1E2226');
    g.fillStyle = '#b8b8b0'; for (let i = 0; i < 5; i++) g.fillRect(W * .12, H * (.3 + i * .09), W * (i === 4 ? .5 : .76), 3);
    g.strokeStyle = '#999'; g.lineWidth = 2; g.beginPath(); g.moveTo(W * .1, H * .86); g.lineTo(W * .45, H * .86); g.moveTo(W * .55, H * .86); g.lineTo(W * .9, H * .86); g.stroke();
    if (signed) { g.strokeStyle = '#0A3463'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 20; i++) { const x = W * (.12 + i * .016), y = H * (.8 - Math.sin(i * 1.3) * .05); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      g.beginPath(); for (let i = 0; i <= 20; i++) { const x = W * (.57 + i * .016), y = H * (.8 - Math.cos(i * 1.1) * .05); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  }
  redraw(contract, drawContract);
  b.fill(13, 2, 83.5, 5, 1, 2, C.darkGray, { kind: 'plate' });
  b.tiles(13, 3, 83.5, 5, 2, C.black);
  if (!low) { bollard(6, 85); bollard(23, 85); bollard(6, 73.6); cone(23, 72.2 + 0); }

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
    coachB: { lower: C.blue, body: C.white, rail: C.blue, stripe: C.azure, pillar: C.black, win: '#6d8ea6', roof: C.white, mat: 'plastic', sign: 'STAFF SHUTTLE', side: 'CORPORATE', sideCol: '#0055BF', hub: C.silver, ac: true },
    coachT: { lower: C.teal, body: C.white, rail: C.teal, stripe: C.teal, pillar: C.black, win: '#6d8ea6', roof: C.white, mat: 'plastic', sign: 'CORPORATE', side: 'CORPORATE', sideCol: '#069D9F', hub: C.silver, ac: true },
    premium: { lower: '#3a3d44', body: '#EDEAE2', rail: C.gold, stripe: C.gold, pillar: C.black, win: '#3d5566', roof: '#EDEAE2', mat: 'pearl', railMat: 'metal', sign: 'PREMIUM', side: 'PREMIUM', sideCol: '#B08A2A', hub: C.silver, ac: true },
  };
  const L = 14;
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
    const g = a.finish();
    const pivot = new THREE.Group(); g.position.set(-2.5, 0, -7); pivot.add(g); group.add(pivot);
    return pivot;
  }

  // parked buses (bays, fuel island, workshop)
  const parked = [];
  const park = (kind, x, z, ry, y = 0) => { const p = makeBus(kind); p.position.set(x, y, z); p.rotation.y = ry; parked.push(p); return p; };
  park('school', 8, 63.5, 0); park('coachB', 14, 63.5, 0);
  const premBay = park('premium', 20, 63.5, 0);
  if (!low) park('coachT', 14, 47.5, 0);
  const fuelCoach = park('premium', 15.5, 76.6, -Math.PI / 2, PH);
  if (!low) park('school', -18.5, 48, Math.PI / 2, PH);

  /* ------------------------------------------------------------ the loop path (bus centre) */
  const SEGS = []; let LT = 0;
  const line = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az); SEGS.push({ t: 0, ax, az, bx, bz, len, s0: LT }); LT += len; };
  const arc = (cx, cz, r, a0, a1) => { const len = Math.abs(a1 - a0) * r; SEGS.push({ t: 1, cx, cz, r, a0, a1, len, s0: LT }); LT += len; };
  line(-44, 96, -5, 96); arc(-5, 91, 5, Math.PI / 2, 0); line(0, 91, 0, 47); arc(-3.5, 47, 3.5, 0, -Math.PI);
  line(-7, 47, -7, 86); arc(-11, 86, 4, 0, Math.PI / 2); line(-11, 90, -44, 90); line(-44, 90, -44, 96);
  const sSouth = SEGS[4].s0, sStop = sSouth + (75 - 47);
  const PP = { x: 0, z: 0, hx: 0, hz: 1 };
  const mod = (a, m) => ((a % m) + m) % m;
  function evalPath(s) {
    s = mod(s, LT); let sg = SEGS[SEGS.length - 1];
    for (let i = 0; i < SEGS.length; i++) if (s < SEGS[i].s0 + SEGS[i].len) { sg = SEGS[i]; break; }
    const u = (s - sg.s0) / sg.len;
    if (sg.t === 0) { PP.x = sg.ax + (sg.bx - sg.ax) * u; PP.z = sg.az + (sg.bz - sg.az) * u; PP.hx = (sg.bx - sg.ax) / sg.len; PP.hz = (sg.bz - sg.az) / sg.len; }
    else { const a = sg.a0 + (sg.a1 - sg.a0) * u, d = Math.sign(sg.a1 - sg.a0); PP.x = sg.cx + Math.cos(a) * sg.r; PP.z = sg.cz + Math.sin(a) * sg.r; PP.hx = -Math.sin(a) * d; PP.hz = Math.cos(a) * d; }
    return PP;
  }

  const BL = 14.5, VMAX = 6.5, ACC = 3.2, DEC = 5;
  const kinds = ['school', 'coachR', 'school', 'school', 'coachR'];
  const buses = kinds.map((k, i) => {
    const pivot = makeBus(i === 4 ? 'coachB' : k);
    const bus = { pivot, s: 0, v: 0, hop: -9, i };
    bus.driver = crowd.add({ parent: pivot, x: -1.1, y: 1.3, z: 4.6, ry: 0, pose: 'sit', shirt: C.white, pants: C.darkBlue, hair: rng() < .5 ? 'short' : 'cap', hatColor: C.darkBlue });
    return bus;
  });
  let mode = 'jam', minGap = .3, T = 0;
  const bar = { ang: 0, target: 0, passing: null, lastClose: -9, opens: 0 };
  function resetJam() {
    buses.forEach((bs, i) => { bs.s = mod(sStop - i * (BL + .35), LT); bs.v = 0; });
    mode = 'jam'; minGap = .3; bar.passing = null; bar.target = 0; bar.ang = 0;
  }
  resetJam();

  // barrier arm (assembly): red/white striped boom with a counterweight
  const armA = ctx.assembly();
  for (let i = 0; i < 7; i++) armA.brick(i, 0, 0, 1, 1, i % 2 ? C.white : C.red, { kind: 'plate', studs: false });
  armA.brick(6.6, -.2, .1, .5, .8, C.red, { h: 1.6, mat: 'glow', studs: false });
  armA.brick(-1.6, -1, -.1, 1.6, 1.2, C.darkGray, { h: 3, studs: false });
  const armG = armA.finish(); armG.position.set(0, -.2, -.5);
  const arm = new THREE.Group(); arm.position.set(-10.5, 6.6 * PH, 83.5); arm.add(armG); group.add(arm);

  /* ------------------------------------------------------------ GPS route lines (glow tiles revealed in sequence) */
  const RT = [];   // [x, z, d, colourIndex]
  const addRoute = (pts, ci) => {
    let d = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 1.15));
      for (let k = (i ? 1 : 0); k <= n; k++) RT.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n, d + len * k / n, ci]);
      d += len;
    }
  };
  addRoute([[-7, 85.5], [-7, 47], [-5.5, 43.6], [-3.5, 42.6], [-1.5, 43.6], [0, 47], [0, 85.5]], 0);   // the loop, lane centres
  addRoute([[20, 72.6], [4, 72.6], [4, 56.5], [-1.2, 56.5]], 1);                                            // bays → lane
  addRoute([[22.5, 79.4], [4.2, 79.4], [4.2, 73.5]], 2);                                                    // fuel island → lane
  addRoute([[-11.6, 84.6], [-11.6, 60], [-12, 59.4]], 1);                                                   // crew walkway to the workshop
  RT.sort((p, q) => p[2] - q[2]);
  const RD = RT.length ? RT[RT.length - 1][2] : 1;
  const routeMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.62, .1, .62), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), RT.length);
  const RCOL = [new THREE.Color('#1FC8FF'), new THREE.Color('#2EF05A'), new THREE.Color('#FF9A10')];
  { const m4 = new THREE.Matrix4(); RT.forEach(([x, z], i) => { m4.makeTranslation(x, PH + .41 * 0 + .06 + (x > 4 && z > 73 ? PH : 0), z); routeMesh.setMatrixAt(i, m4); routeMesh.setColorAt(i, RCOL[RT[i][3]]); }); }
  routeMesh.count = 0; routeMesh.frustumCulled = false; group.add(routeMesh);
  let routeK = 0; const tmpC = new THREE.Color();

  /* ------------------------------------------------------------ coins (gold round plates stacking into towers) */
  const towers = [[13.8, 84.3, 9], [15.3, 84.0, 14], [16.8, 84.5, 19], [14.5, 85.5, 6]];
  const COINS = []; { let k = 0; for (let lvl = 0; lvl < 19; lvl++) towers.forEach(([x, z, n], ti) => { if (lvl < n) COINS.push([x, z, 3 * PH + PH + lvl * .17 + .08, k++]); }); }
  const coinMat = M.metal.clone(); coinMat.color.set('#E8B830');
  const coinMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.5, .5, .15, low ? 12 : 22), coinMat, COINS.length);
  coinMesh.castShadow = true; coinMesh.receiveShadow = true; coinMesh.count = 0; coinMesh.frustumCulled = false; group.add(coinMesh);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), v4 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const setCoin = (i, drop) => { const [x, z, y] = COINS[i]; m4.compose(v4.set(x + Math.sin(i * 7.3) * .05, y + drop, z + Math.cos(i * 3.1) * .05), q4.setFromEuler(e4.set(0, i, 0)), one); coinMesh.setMatrixAt(i, m4); };
  COINS.forEach((_, i) => setCoin(i, 0));
  let coinN = 0;

  /* ------------------------------------------------------------ glint sweeping across the premium coach */
  const glintTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,250,230,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(31, 2, 2, 60); g.fillRect(2, 31, 60, 2); const t = new THREE.CanvasTexture(cv); return t; })();
  const glint = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: glintTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  glint.position.set(15, 5, 79.3); group.add(glint);
  const glint2 = glint.clone(); glint2.position.set(20, 4.5, 70.6); group.add(glint2);

  /* ------------------------------------------------------------ figures */
  const DOOR = [-18, 79.2], BRIEF = [-11.4, 78.6];
  const H = hero({ x: DOOR[0], z: DOOR[1], ry: 0, pose: 'idle' });
  const client = crowd.add({ x: 12.2, y: PH * 2, z: 83.6, ry: -Math.PI / 2, pose: 'idle', shirt: '#0A3463', pants: '#0A3463', suit: '#36AEBF', skin: '#E0AC69', hair: 'short', hairColor: '#3B2A20' });
  const angry = crowd.add({ x: -10.2, z: 73.5, ry: Math.PI / 2, pose: 'wave', shirt: C.white, pants: C.darkBlue, hair: 'cap', hatColor: C.darkBlue, skin: '#8D5524' });
  const crewA = crowd.add({ x: -11.4, z: 64, ry: 0, pose: 'idle', shirt: C.white, pants: C.darkBlue, hair: 'short', skin: '#C68642' });
  const crewB = low ? null : crowd.add({ x: -20, z: 83.8, ry: 1.2, pose: 'idle', shirt: '#36AEBF', pants: C.darkBlue, hair: 'bun', skin: '#E0AC69', vest: '#B8E62E' });
  const CREW = [[angry, [-10.2, 73.5], [-10.1, 76.9]], [crewA, [-11.4, 64], [-14.6, 80.4]], ...(crewB ? [[crewB, [-20, 83.8], [-16.2, 81.8]]] : [])];
  if (!low) {
    crowd.add({ x: -19, y: 31 * PH + PH, z: 70.4, ry: Math.PI, pose: 'type', stand: true, shirt: YEL, pants: C.black, hair: 'long', skin: '#C68642' });   // dispatcher in the glass room
    crowd.add({ x: -11, y: 0, z: 46, ry: -1.4, pose: 'carry', moving: false, shirt: C.orange, pants: C.darkBlue, hair: 'helmet', hatColor: YEL, vest: '#FE8A18' });   // mechanic at the workshop bus
    crowd.add({ x: 20.6, y: PH * 2, z: 83.2, ry: -2.6, pose: 'point', shirt: C.red, pants: C.black, hair: 'cap', hatColor: C.red });                   // pump attendant
    crowd.add({ x: 6.5, y: 2 * PH, z: 81, ry: -2.4, pose: 'idle', shirt: '#6C6E68', pants: C.black, hair: 'cap', hatColor: C.black });          // guard at the booth
  }
  // tablet in Pratham's hands
  const tablet = new THREE.Group();
  { const bx = new THREE.Mesh(new THREE.BoxGeometry(1.0, .07, .72), M.plastic.clone()); bx.material.color.set('#1E2226'); tablet.add(bx);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(.88, .6), new THREE.MeshBasicMaterial({ map: planeTex('tab', 1, .7, 96, (g, W, H) => { g.fillStyle = '#0a1420'; g.fillRect(0, 0, W, H); ['#3FE0FF', '#B6FF3B', '#FFB020'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.moveTo(8, H * (.3 + i * .22)); g.lineTo(W * .5, H * (.2 + i * .25)); g.lineTo(W - 8, H * (.35 + i * .2)); g.stroke(); }); }, true).map, toneMapped: false }));
    sc.rotation.x = -Math.PI / 2; sc.position.y = .04; tablet.add(sc); }
  group.add(tablet);

  /* ------------------------------------------------------------ timeline state */
  let curBeat = -1, hornAt = [], lastHorn = 0;
  const lerp = (a, b, k) => a + (b - a) * k, clamp01 = x => Math.max(0, Math.min(1, x)), ease = x => x * x * (3 - 2 * x);
  function setFig(f, x, z, ry, pose, y = 0) { f.x = x; f.z = z; f.ry = ry; f.pose = pose; f.y = y; }
  function onBeat(i) {
    curBeat = i;
    if (i === 0) {
      resetJam(); routeK = 0; ledK = 0; mapK = 0; checks = 0; redraw(board, drawBoard); hornAt = [.35, 2.4, 3.9];
      setFig(H, DOOR[0], DOOR[1], 0, 'idle'); client.visible = false;
      CREW.forEach(([f, p]) => setFig(f, p[0], p[1], f === angry ? Math.PI / 2 : 0, f === angry ? 'wave' : 'idle'));
    }
    if (i === 1) {
      if (mode === 'jam') { jamUntil = 1.4; hornAt = [.3]; } else jamUntil = 0;
      routeK = 0; ledK = 0; mapK = 0; checks = 4; redraw(board, drawBoard);
      setFig(H, -12.2, 80.6, Math.PI / 2 + .25, 'carry'); client.visible = false;
      CREW.forEach(([f, , p], k) => setFig(f, p[0] - .4, p[1] - .2, Math.PI * .85, 'idle'));
    }
    if (i === 2) {
      if (mode === 'jam') { mode = 'flow'; minGap = 3.5; }
      routeK = 1; ledK = 1; mapK = 1; checks = 4; redraw(board, drawBoard);
      coinN = 0; coinMesh.count = 0; fuelK = 0; signed = 0; redraw(contract, drawContract); redraw(pumpCounter, drawPump);
      setFig(client, 9.6, 83.0, Math.PI / 2, 'talk', 2 * PH); client.visible = true; setFig(H, 12.0, 84.6, -Math.PI / 2, 'talk', 2 * PH);
    }
  }
  let jamUntil = 0, lastLed = -1, lastMapDraw = 0, lastPump = -1;

  function stepBuses(dt) {
    const n = buses.length;
    for (let k = 0; k < n; k++) {
      const bs = buses[k], ah = buses[(k - 1 + n) % n];
      let d = mod(ah.s - bs.s, LT) - BL - minGap; if (n === 1) d = 1e9;
      const toStop = mod(sStop - bs.s, LT);
      const free = bar.passing === bs && bar.ang > 1.0;
      if (toStop < 70 && !free) d = Math.min(d, toStop);
      const vt = Math.min(VMAX, Math.sqrt(Math.max(0, 2 * DEC * Math.max(0, d))));
      bs.v += Math.max(-DEC * 2 * dt, Math.min(ACC * dt, vt - bs.v)); if (bs.v < 0) bs.v = 0;
      bs.s = mod(bs.s + Math.min(bs.v * dt, Math.max(0, d)), LT);
    }
    // barrier: staggered dispatch, one bus at a time
    if (!bar.passing) {
      if (mode === 'flow' && T - bar.lastClose > .9) for (const bs of buses) if (mod(sStop - bs.s, LT) < .25) { bar.passing = bs; bar.target = 1; bar.opens++; sfx.play('beep'); break; }
    } else if (mod(bar.passing.s - sStop, LT) > 16.5 && mod(bar.passing.s - sStop, LT) < 120) { bar.passing = null; bar.target = 0; bar.lastClose = T; }
    bar.ang += Math.max(-2.4 * dt, Math.min(2.4 * dt, bar.target * 1.45 - bar.ang));
    arm.rotation.z = bar.ang;
  }
  function placeBuses(t) {
    const TS = Math.floor(t * 12) / 12;
    for (const bs of buses) {
      const p = evalPath(bs.s);
      let jx = 0, jz = 0;
      if (mode === 'jam' && bs.v < .05) { const w = Math.sin(TS * 5 + bs.i * 1.7) > .55 ? .12 : 0; jx = p.hx * w; jz = p.hz * w; }   // inching forward, stop-and-go
      const hop = Math.max(0, Math.sin(Math.min(Math.PI, (t - bs.hop) * 7))) * .9 * (t - bs.hop < .45 ? 1 : 0);
      bs.pivot.position.set(p.x + jx, (bs.v > .3 ? Math.abs(Math.sin(TS * 9 + bs.i)) * .04 : 0) + hop, p.z + jz);
      bs.pivot.rotation.y = Math.atan2(p.hx, p.hz);
      bs.pivot.visible = p.x > -29 && p.x < 29;
    }
  }
  placeBuses(0);

  const clickables = buses.map(bs => ({ object: bs.pivot, onClick() { bs.hop = T; sfx.play('horn'); } }));
  clickables.push({ object: arm, onClick() { if (!bar.passing) { bar.target = bar.target ? 0 : 1; setTimeout(() => { if (!bar.passing) bar.target = 0; }, 1200); } } });
  clickables.push({ object: premBay, onClick() { glint2.userData.t0 = T; sfx.play('chime'); } });

  function update(dt, t, s) {
    if (!s.here) return;
    T += dt;
    const since = s.since, bt = s.beat;
    if (bt >= 0 && bt !== curBeat) onBeat(bt);
    // ---- beat 0: dawn jam → Pratham → crew briefing → barrier lifts
    if (bt === 0) {
      for (const h of hornAt) if (since >= h && lastHorn < h) sfx.play('horn');
      const wk = clamp01((since - .8) / 3);
      if (since < .8) setFig(H, DOOR[0], DOOR[1], .3, 'idle');
      else if (wk < 1) { const k = wk, x = lerp(DOOR[0], BRIEF[0] - .2, Math.min(1, k * 1.25)), z = k < .8 ? lerp(DOOR[1], 79.9, k / .8) : lerp(79.9, BRIEF[1], (k - .8) / .2); setFig(H, x, z, k < .8 ? Math.PI / 2 : Math.PI, 'carry'); H.moving = true; }
      else { H.moving = false; setFig(H, BRIEF[0], BRIEF[1], since < 7.2 ? .15 : .9, since < 4.4 ? 'carry' : since < 7.2 ? 'talk' : 'point'); }
      // crew: the angry driver waves, then everyone gathers for the briefing
      const gk = clamp01((since - 3.9) / 1.6);
      CREW.forEach(([f, p0, p1]) => {
        if (gk <= 0) { setFig(f, p0[0], p0[1], f === angry ? Math.PI / 2 + Math.sin(T * 3) * .2 : 0, f === angry ? 'wave' : 'idle'); if (f === angry) f.speed = 2.2; }
        else if (gk < 1) { setFig(f, lerp(p0[0], p1[0], ease(gk)), lerp(p0[1], p1[1], ease(gk)), Math.atan2(p1[0] - p0[0], p1[1] - p0[1]), 'walk'); f.speed = 1; }
        else setFig(f, p1[0], p1[1], Math.atan2(BRIEF[0] - p1[0], BRIEF[1] - p1[1]), since > 7.2 && since < 8.6 ? 'clap' : 'idle');
      });
      const nc = since < 4.6 ? 0 : Math.min(4, 1 + Math.floor((since - 4.6) / .65));
      if (nc !== checks) { checks = nc; redraw(board, drawBoard); sfx.play('snap'); }
      if (since > 7.2 && mode === 'jam') { mode = 'flow'; minGap = 3.5; sfx.play('chime'); }
      ledFlash = Math.floor(T * 2) % 2;
    }
    // ---- beat 1: GPS routes light up, staggered dispatch, delays shrink
    if (bt === 1) {
      for (const h of hornAt) if (since >= h && lastHorn < h) sfx.play('horn');
      if (mode === 'jam' && since > jamUntil) { mode = 'flow'; minGap = 3.5; }
      const rk = clamp01((since - .3) / 3.2); if (rk >= 1 && routeK < 1) sfx.play('chime'); routeK = rk;
      ledK = ease(clamp01((since - 1.6) / 4)); mapK = clamp01((since - 1.2) / .4);
      const leftSide = bar.passing ? 'point' : 'carry';
      setFig(H, -12.2, 80.6, bar.passing ? Math.PI / 2 : Math.PI / 2 + .5, leftSide);
    }
    // ---- beat 2: handshake, coins, pump counter, gleam
    if (bt === 2) {
      const shake = since > 1.6;
      setFig(client, shake ? 10.1 : 9.6, shake ? 83.75 : 83.0, Math.PI / 2 + (shake ? 0 : .3), shake ? 'point' : 'talk', 2 * PH + (shake ? Math.abs(Math.sin(T * 9)) * .05 * (since < 3.2 ? 1 : 0) : 0));
      setFig(H, shake ? 12.75 : 12.4, 84.6 - (shake ? .9 : 0), -Math.PI / 2 - (shake ? 0 : .3), shake ? 'point' : 'talk', 2 * PH);
      if (since > 2.4 && !signed) { signed = 1; redraw(contract, drawContract); sfx.play('snap'); }
      if (since > 3.2 && since < 3.3 && lastHorn < 3.2) sfx.play('cheer');
      const want = Math.min(COINS.length, Math.floor(clamp01((since - 1.2) / 4.8) * COINS.length));
      while (coinN < want) { coinN++; if (coinN % 5 === 0) sfx.play('coin'); }
      coinMesh.count = coinN;
      for (let i = Math.max(0, coinN - 4); i < coinN; i++) setCoin(i, Math.max(0, (i + 1 - want) + .0) * 0 + Math.max(0, 1 - ((since - 1.2) / 4.8 * COINS.length - i) / 1.2) * 1.4);
      coinMesh.instanceMatrix.needsUpdate = true;
      const fk = Math.round(ease(clamp01((since - .6) / 4)) * 90) / 90; if (fk !== fuelK) { fuelK = fk; }
    }
    lastHorn = since;
    // ---- the yard keeps living
    stepBuses(dt); placeBuses(T);
    // routes
    const nR = Math.floor(routeK * RT.length); routeMesh.count = nR;
    if (nR > 0) {
      for (let i = 0; i < nR; i++) { const d = RT[i][2], fresh = clamp01((routeK * RD - d) / 6); const w = .45 + .55 * Math.pow(.5 + .5 * Math.sin(d * .45 - T * 5), 3); tmpC.copy(RCOL[RT[i][3]]).multiplyScalar((.8 + 1.4 * w) * (.4 + .6 * fresh) + (1 - fresh) * 1.6); routeMesh.setColorAt(i, tmpC); }
      routeMesh.instanceColor.needsUpdate = true;
    }
    // displays (throttled redraws)
    const lk = Math.round(ledK * 47) + ledFlash * 100; if (lk !== lastLed) { lastLed = lk; redraw(led, drawLed); }
    if (T - lastMapDraw > .12) { lastMapDraw = T; const cv = mapScreen.userData.canvas; drawMap(cv.getContext('2d'), cv.width, cv.height, T); mapScreen.material.map.needsUpdate = true; }
    if (fuelK !== lastPump) { lastPump = fuelK; redraw(pumpCounter, drawPump); }
    // glints sweep across the premium coaches
    const gp = (T % 3.2) / 3.2; glint.position.x = 9 + gp * 13; glint.material.opacity = Math.sin(gp * Math.PI); glint.rotation.z = T * 1.5;
    const g2 = ((T + 1.6) % 4) / 4; glint2.position.z = 58 + g2 * 12; glint2.position.x = 22.6; glint2.rotation.y = Math.PI / 2; glint2.material.opacity = Math.sin(g2 * Math.PI) * .8;
    // tablet follows Pratham's hands when he carries it
    const showTab = H.pose === 'carry' || H.pose === 'talk';
    tablet.visible = showTab;
    if (showTab) { const fwd = H.pose === 'carry' ? 1.05 : .9; tablet.position.set(H.x + Math.sin(H.ry) * fwd - Math.cos(H.ry) * (H.pose === 'talk' ? .7 : 0), H.y + (H.pose === 'carry' ? 2.55 : 2.0), H.z + Math.cos(H.ry) * fwd + Math.sin(H.ry) * (H.pose === 'talk' ? .7 : 0)); tablet.rotation.set(H.pose === 'carry' ? .5 : 1.1, H.ry, 0, 'YXZ'); }
  }

  const P1 = b.stats().pieces;
  window.__htlStats = { pieces: P1 - P0, figures: crowd.figs.length, assemblies: parked.length + buses.length + 1 };
  console.log(`[htl] static pieces ${P1 - P0}, figures ${crowd.figs.length}, assemblies ${parked.length + buses.length + 1}`);

  return {
    group,
    beats: [
      { cam: { pos: [-1, 6.5, 104], look: [-9.2, 3.6, 76], fov: 36, aperture: .0011 },
        title: { kicker: 'Himanshu Travel Line · 2023–25', big: '−28%', small: 'departure delays in two months' }, hold: 9.5 },
      { cam: { pos: [-4, 36, 104], look: [-4, 1, 63], fov: 38, aperture: .0006 },
        title: { big: '−47%', small: 'service delays' }, hold: 8.5 },
      { cam: { pos: [5, 6.5, 99], look: [13.3, 3.4, 82.6], fov: 33, aperture: .0016 },
        title: { big: '₹2.5 Cr', small: 'in B2B deals closed' }, hold: 8 },
    ],
    update, onBeat, clickables,
  };
}
