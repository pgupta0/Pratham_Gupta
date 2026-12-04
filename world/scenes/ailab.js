/* ailab.js: the AI Lab, where Pratham builds products himself (replaces the old Products page).
   A bright glass pavilion of trans-clear bricks in a white frame. Inside: a navy holo-stage with four
   round platforms, server racks with blinking lights, desks with people typing, a robot arm stacking
   bricks, cables, plants. Each platform carries a themed brick model (bus, coins + chart, scooter,
   cool-roof house) and a hologram screen that rises out of it showing the real product. Screens are
   clickable: they open the product.
   Beat 1  establishing: the lab hums, the arm works, Pratham at the console.          'I build'
   Beat 2  holograms: the four screens rise one after another with a ring and a beep.    '4 products built'
   Beat 3  close-up on FinBuddy: LIVE badge pulses, coins drop, the chart climbs.        '1 live and public'
   Coordinates: local studs around the plot centre (cx, cz); x -24..24, z -24..24. */
import { materials } from '../bricks.js';

const BLUE = '#3B82F6', NAVY = '#0F1B33', DECK = '#1B2A48', CYAN = '#5FD3FF', FRAME = '#F2F3F2';
const FONT = 'Inter, Arial, sans-serif';
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const sm = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
function fitText(g, txt, x, y, maxW, size, weight = 800) {
  let s = size; g.font = `${weight} ${s}px ${FONT}`;
  const w = g.measureText(txt).width; if (w > maxW) { s = s * maxW / w; g.font = `${weight} ${s}px ${FONT}`; }
  g.fillText(txt, x, y); return s;
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

export async function build(ctx) {
  const { THREE, b, C, PH, crowd, quality, rng, sfx, plot, tree } = ctx;
  const low = quality === 'low', hi = !low;
  const { cx, cz } = plot;
  const group = new THREE.Group(); group.position.set(cx, 0, cz);
  const p0 = b.stats().pieces;
  const R = rng, pick = a => a[Math.floor(R() * a.length)];
  const M = materials(quality);
  const PRODUCTS = ctx.content.PRODUCTS;

  // the static builder in local coordinates
  const L = {};
  for (const k of ['brick', 'plate', 'tile', 'fill', 'wall', 'tiles', 'plates', 'round', 'cone', 'slope']) L[k] = (x, y, z, ...r) => b[k](x + cx, y, z + cz, ...r);
  L.leaf = (x, y, z, s, c) => b.leaf(x + cx, y, z + cz, s, c);
  L.print = (x, y, z, w, h, draw, o) => b.print(x + cx, y, z + cz, w, h, draw, o);
  const sign = (x, y, z, w, h, text, o = {}) => L.print(x, y, z, w, h, (g, W, H) => {
    g.fillStyle = o.bg || BLUE; g.fillRect(0, 0, W, H);
    g.fillStyle = o.fg || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, text, W / 2, H * .54, W * .88, H * (o.size || .6), o.weight || 800);
  }, { face: o.face || 's', glow: o.glow, px: o.px });

  /* ================================================================ layout (local)
     pavilion  walls x -22 / 21, back z -22, open front at z 12; floor x -21..21, z -21..12; roof plate 31
     holo-stage (dais) x -15..15, z -10..1; platforms at SLOT
     console + hero x -4..4, z -15..-13 (hero behind it at z -16.5, facing the camera)
     racks     back wall, x -20..-8 and 8..20, z -21..-19
     desks     west, x -19..-15
     robot arm front-east, base (17, 6); pile north of it, build stand west of it
     garden    z 13..24 outside the front */
  const SLOT = [[-10.5, -5], [-3.5, -3.5], [3.5, -3.5], [10.5, -5]];
  const KEYS = ['transit-one', 'finbuddy', 'crave', 'chhatri'];
  const PCOL = ['#2F7DF6', '#22C55E', '#FF5A36', '#F5B82E'];

  /* ---------------------------------------------------------------- floor */
  // inside: white tiles with a pale-grey grid; outside the front: a path and planting
  const fcol = (x, z) => {
    if (z < 12) {
      if (x === -16 || x === 15 || z === -11 || z === 2) return '#CFE3FF';          // blue line around the stage
      return ((Math.floor((x + 40) / 4) + Math.floor((z + 40) / 4)) % 2) ? '#E7EAEE' : C.white;
    }
    if (x >= -3 && x < 3) return (x === -3 || x === 2) ? C.lightGray : '#DADDE2';
    return null;
  };
  const used = new Set();
  const inDais = (x, z) => x >= -15 && x < 15 && z >= -10 && z < 1;
  for (let z = -21; z < 24; z++) for (let x = -21; x < 21; x++) {
    if (used.has(x + ',' + z) || inDais(x, z)) continue;
    const c = fcol(x, z); if (!c) continue;
    let best = [1, 1];
    for (const [l, w] of [[4, 4], [4, 2], [2, 4], [2, 2], [2, 1], [1, 2]]) {
      let ok = true;
      for (let i = 0; i < l && ok; i++) for (let k = 0; k < w; k++) { const xx = x + i, zz = z + k; if (xx >= 21 || zz >= 24 || used.has(xx + ',' + zz) || inDais(xx, zz) || fcol(xx, zz) !== c) { ok = false; break; } }
      if (ok) { best = [l, w]; break; }
    }
    for (let i = 0; i < best[0]; i++) for (let k = 0; k < best[1]; k++) used.add((x + i) + ',' + (z + k));
    L.tile(x, 0, z, best[0], best[1], c);
  }

  /* ---------------------------------------------------------------- the glass pavilion */
  const COLS_X = [-15, -8, 7, 14], COLS_Z = [-15, -8, -1, 6];
  const TOPY = 31;
  // back wall: glass to either side of a solid white centre (the dashboard wall)
  L.wall(-22, 1, -22, 44, 'x', 10, C.tClear, { mat: 'trans', holes: [{ at: 14, len: 15, from: 0, to: 10 }, ...COLS_X.filter(x => x < -7 || x > 6).map(x => ({ at: x + 22, len: 1, from: 0, to: 10 }))] });
  L.wall(-8, 1, -22, 15, 'x', 10, C.white);
  for (const x of COLS_X) L.brick(x, 1, -22, 1, 1, FRAME, { h: 30, studs: false });
  // side walls (glass in a white frame)
  for (const x of [-22, 21]) {
    L.wall(x, 1, -21, 33, 'z', 10, C.tClear, { mat: 'trans', holes: COLS_Z.map(z => ({ at: z + 21, len: 1, from: 0, to: 10 })) });
    for (const z of COLS_Z) L.brick(x, 1, z, 1, 1, FRAME, { h: 30, studs: false });
    L.brick(x, 1, 12, 1, 1, FRAME, { h: 30, studs: false });
    L.brick(x, 13, -21, 1, 33, FRAME, { h: 1, studs: false });            // mid transom (white band)
  }
  L.brick(-22, 1, -22, 1, 1, FRAME, { h: 30, studs: false }); L.brick(21, 1, -22, 1, 1, FRAME, { h: 30, studs: false });
  L.brick(-21, 13, -22, 13, 1, FRAME, { h: 1, studs: false }); L.brick(8, 13, -22, 13, 1, FRAME, { h: 1, studs: false });
  // ring beam and roof: white beams with glass panels between
  L.brick(-22, TOPY, -22, 44, 1, FRAME, { h: 2, studs: false }); L.brick(-22, TOPY, 12, 44, 1, FRAME, { h: 3, studs: false });
  L.brick(-22, TOPY, -21, 1, 33, FRAME, { h: 2, studs: false }); L.brick(21, TOPY, -21, 1, 33, FRAME, { h: 2, studs: false });
  const RB = [-15, -8, -1, 6];
  for (const z of RB) L.brick(-21, TOPY, z, 42, 1, FRAME, { h: 2, studs: false });
  for (const x of [-8, 7]) L.brick(x, TOPY, -21, 1, 33, FRAME, { h: 2, studs: false });
  const zs = [-21, ...RB.map(z => z + 1)], ze = [...RB, 12];
  for (let i = 0; i < zs.length; i++) for (const [x0, x1] of [[-21, -8], [-7, 7], [8, 21]]) L.tile(x0, TOPY + 1, zs[i], x1 - x0, ze[i] - zs[i], C.tClear, { mat: 'trans' });
  // front: open portal with two slim columns and the sign header
  L.brick(-7, 27.5, 12, 14, 1, FRAME, { h: 3.5, studs: false });
  L.print(-6.7, 27.7, 13, 13.4, 1.24, (g, W, H) => {
    g.fillStyle = '#FBFCFE'; g.fillRect(0, 0, W, H);
    g.fillStyle = BLUE; g.fillRect(0, H * .86, W, H * .14);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = NAVY; fitText(g, 'AI LAB', W * .5, H * .44, W * .3, H * .66, 900);
    g.fillStyle = BLUE; g.beginPath(); g.arc(W * .31, H * .44, H * .14, 0, 7); g.fill(); g.beginPath(); g.arc(W * .69, H * .44, H * .14, 0, 7); g.fill();
  }, { face: 's', px: 72, glow: true });
  // glowing ceiling strips under the beams
  for (const z of RB) L.brick(-20, TOPY - 1, z + .2, 40, .6, '#EAF4FF', { h: 1, mat: 'glow', studs: false });

  /* ---------------------------------------------------------------- the holo-stage */
  L.fill(-15, 0, -10, 30, 2, 11, DECK, { kind: 'plate' });
  L.tiles(-15, 2, -10, 30, 11, NAVY);
  L.brick(-15, .6, 1, 30, .15, CYAN, { h: 1, mat: 'glow', studs: false });            // glow strip along the stage lip
  L.brick(-15.15, .6, -10, .15, 11, CYAN, { h: 1, mat: 'glow', studs: false });
  L.brick(15, .6, -10, .15, 11, CYAN, { h: 1, mat: 'glow', studs: false });
  for (const x of [-6, 4]) L.fill(x, 0, 1, 2, 1, 1, C.lightGray, { kind: 'plate', top: 'tile' });   // a step up front
  // platforms: a metal drum, a white top, a glowing ring (animated ring is in the group)
  SLOT.forEach(([sx, sz], i) => {
    L.round(sx - 2.5, 3, sz - 2.5, C.silver, { d: 5, h: 2, mat: 'metal', studs: false });
    L.round(sx - 2, 5, sz - 2, C.white, { d: 4, h: 1, studs: false });
    // printed plaque in front of each platform
    L.brick(sx - 1.6, 3, sz + 2.8, 3.2, .6, C.white, { h: 2, studs: false });
    const P = PRODUCTS[KEYS[i]];
    L.print(sx - 1.5, 3.15, sz + 3.4, 3.0, .62, (g, W, H) => {
      g.fillStyle = NAVY; g.fillRect(0, 0, W, H);
      g.fillStyle = PCOL[i]; g.fillRect(0, 0, W * .025, H);
      g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
      fitText(g, P.name, W * .07, H * .38, W * .86, H * .4, 800);
      g.fillStyle = PCOL[i]; fitText(g, P.status.toUpperCase(), W * .07, H * .76, W * .6, H * .24, 800);
    }, { face: 's', px: 140, glow: true });
  });
  // cables from the racks to the stage
  if (hi) {
    for (const [x, c] of [[-9.6, C.black], [-9.2, BLUE], [9.2, C.black], [9.6, C.orange], [-.4, C.black], [.1, C.black]]) L.brick(x, 1, x > -1 && x < 1 ? -13 : -19, .25, x > -1 && x < 1 ? 3 : 9, c, { h: .5, studs: false });
    for (const [x, c] of [[-14, C.black], [-13.6, BLUE]]) L.brick(-19, 1, -2.4 + (x + 14), 4, .25, c, { h: .5, studs: false });
  }

  /* ---------------------------------------------------------------- the console and the dashboard wall */
  L.fill(-4, 1, -15, 8, 5, 2, C.white); L.tiles(-4, 6, -15, 8, 2, C.lightGray);
  L.brick(-4, 4, -13, 8, .2, BLUE, { h: 1, mat: 'glow', studs: false });
  for (const [x, w] of [[-3.6, 2.2], [-1.1, 2.2], [1.4, 2.2]]) {
    L.brick(x, 7, -14.3, w, .25, C.black, { h: 3, studs: false });
    L.print(x + .05, 7.1, -14.31, w - .1, 1.0, (g, W, H) => {
      g.fillStyle = '#0B1426'; g.fillRect(0, 0, W, H);
      for (let k = 0; k < 7; k++) { g.fillStyle = ['#5FD3FF', '#8CFF6A', '#3B82F6', '#C8E6FF'][k % 4]; g.fillRect(W * .08, H * (.1 + k * .12), W * (.25 + ((k * 37 + x * 13) % 60) / 100), H * .06); }
    }, { face: 'n', glow: true, px: 80 });
  }
  L.print(-6.5, 5, -21, 13, 6.4, (g, W, H) => {
    g.fillStyle = '#0B1426'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(95,211,255,.5)'; g.lineWidth = H * .012; g.strokeRect(H * .03, H * .03, W - H * .06, H - H * .06);
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillStyle = '#9EDBFF'; fitText(g, 'BUILD  ·  TEST  ·  SHIP', W * .05, H * .13, W * .5, H * .08, 800);
    // four product lanes
    KEYS.forEach((k, i) => {
      const y = H * (.3 + i * .16);
      g.fillStyle = '#fff'; fitText(g, PRODUCTS[k].name, W * .05, y, W * .3, H * .07, 700);
      g.fillStyle = '#1E2C48'; g.fillRect(W * .38, y - H * .03, W * .5, H * .06);
      g.fillStyle = PCOL[i]; g.fillRect(W * .38, y - H * .03, W * .5 * [0.72, 1, 0.6, 0.55][i], H * .06);
      g.fillStyle = PCOL[i]; fitText(g, PRODUCTS[k].status.toUpperCase(), W * .9, y, W * .09, H * .05, 800);
    });
    // a little waveform
    g.strokeStyle = '#5FD3FF'; g.lineWidth = H * .01; g.beginPath();
    for (let i = 0; i <= 60; i++) { const xx = W * (.55 + i * .0068), yy = H * .13 + Math.sin(i * .7) * H * .035 * Math.sin(i * .13); i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
    g.stroke();
  }, { face: 's', glow: true, px: 60 });

  /* ---------------------------------------------------------------- server racks */
  const RACKS = [];
  for (const x0 of [-20, -16, -12, 8, 12, 16]) {
    for (const dx of [0, 2]) {
      const x = x0 + dx; if (x + 2 > 21 || (x0 > 0 && x < 8)) continue;
      L.brick(x, 1, -21, 2, 2, '#22262C', { h: 24, studs: false });
      L.tile(x, 25, -21, 2, 2, C.darkGray);
      L.brick(x + .1, 2, -19.05, 1.8, .05, '#11151A', { h: 22, studs: false });
      RACKS.push(x);
    }
  }
  // blinking LEDs (instanced, coloured per frame)
  const LED_ROWS = 11, LED_COLS = 3;
  const NLED = RACKS.length * LED_ROWS * LED_COLS;
  const ledIM = new THREE.InstancedMesh(new THREE.BoxGeometry(.22, .1, .06), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NLED);
  const dummy = new THREE.Object3D(), tmpC = new THREE.Color();
  const LEDC = ['#5FD3FF', '#7CFF6A', '#3B82F6', '#FFC94A', '#5FD3FF', '#7CFF6A'].map(c => new THREE.Color(c));
  let li = 0;
  for (const x of RACKS) for (let r = 0; r < LED_ROWS; r++) for (let k = 0; k < LED_COLS; k++) {
    dummy.position.set(x + .4 + k * .25, 1.1 + r * .78, -19.0); dummy.updateMatrix(); ledIM.setMatrixAt(li, dummy.matrix); ledIM.setColorAt(li, LEDC[li % LEDC.length]); li++;
  }
  group.add(ledIM);
  // overhead cable tray above the racks
  if (hi) { L.brick(-20, 27, -20, 13, 1, C.lightGray, { h: 1, studs: false }); L.brick(8, 27, -20, 12, 1, C.lightGray, { h: 1, studs: false });
    for (const x of [-18, -14, 10, 14, 18]) L.brick(x, 25, -20.6, .25, .25, C.black, { h: 2, studs: false }); }

  /* ---------------------------------------------------------------- desks (west) */
  const DESKS = hi ? [-4, 4] : [4];
  for (const dz of DESKS) {
    L.brick(-16, 1, dz - 2, 2, 4, C.white, { h: 6, studs: false });
    L.tiles(-16.5, 7, dz - 2.2, 3, 4.4, '#E6E9ED');
    L.brick(-14.8, 8, dz - 1.2, .25, 2.4, C.black, { h: 4, studs: false });
    L.print(-14.81, 8.1, dz - 1.15, 2.3, 1.4, (g, W, H) => {
      g.fillStyle = '#0B1426'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#1E2C48'; g.fillRect(0, 0, W * .22, H);
      for (let k = 0; k < 8; k++) { g.fillStyle = ['#5FD3FF', '#C8E6FF', '#8CFF6A', '#FFC94A'][(k + dz) & 3]; g.fillRect(W * (.28 + (k % 2) * .06), H * (.1 + k * .1), W * (.2 + ((k * 31 + dz * 7) % 40) / 100), H * .05); }
    }, { face: 'w', glow: true, px: 90 });
    L.brick(-14.6, 7.1, dz - .6, .5, 1.2, C.darkGray, { h: 1, studs: false });                  // keyboard (on monitor side)
    L.brick(-15.9, 8, dz + 1, .9, .9, pick([C.red, BLUE, C.yellow]), { h: 2, studs: false });   // a mug / lamp
    L.round(-19, 1, dz - .5, C.darkGray, { h: 1, studs: false }); L.brick(-19.2, 2, dz - .7, 1.4, 1.4, '#2A2F37', { h: 1, studs: false });
    L.brick(-19.3, 3, dz - .7, 1.6, 1.4, BLUE, { h: 1, studs: false }); L.brick(-20, 4, dz - .7, .4, 1.4, BLUE, { h: 5, studs: false });
  }
  // whiteboard on the west side
  if (hi) {
    L.brick(-21, 3, -12, .3, 6, C.lightGray, { h: 14, studs: false });
    L.print(-20.69, 4, -11.8, 5.6, 4.6, (g, W, H) => {
      g.fillStyle = '#FBFCFE'; g.fillRect(0, 0, W, H); g.strokeStyle = '#2B3A55'; g.lineWidth = W * .008;
      g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#2B3A55';
      fitText(g, 'problem → prototype → users', W * .06, H * .1, W * .88, H * .08, 700);
      const box = (x, y, w, h, c) => { g.strokeStyle = c; g.strokeRect(W * x, H * y, W * w, H * h); };
      box(.08, .25, .24, .16, BLUE); box(.4, .25, .24, .16, '#22C55E'); box(.72, .25, .2, .16, '#FF5A36');
      g.beginPath(); g.moveTo(W * .32, H * .33); g.lineTo(W * .4, H * .33); g.moveTo(W * .64, H * .33); g.lineTo(W * .72, H * .33); g.stroke();
      g.strokeStyle = '#2B3A55'; g.beginPath(); g.moveTo(W * .1, H * .9); for (let i = 0; i < 6; i++) g.lineTo(W * (.1 + i * .16), H * (.88 - i * i * .012 - i * .03)); g.stroke();
      for (let i = 0; i < 5; i++) { g.fillStyle = ['#FFE27A', '#B5F0FF', '#FFC2D1'][i % 3]; g.fillRect(W * (.12 + i * .16), H * .52, W * .1, H * .12); }
    }, { face: 'e', px: 60 });
  }

  /* ---------------------------------------------------------------- the robot arm (front-east) */
  const ARM = { x: 17, z: 6 };
  L.round(ARM.x - 1.5, 1, ARM.z - 1.5, '#2A2F37', { d: 3, h: 2, studs: false });
  L.plate(ARM.x - 2, 1, ARM.z - 2, 4, 4, C.yellow, { studs: false });
  for (let i = 0; i < 4; i++) L.brick(ARM.x - 2 + i, 1.05, ARM.z - 2.1, .5, .1, C.black, { h: 1, studs: false });
  // brick pile (north) and build stand (west)
  const PILE = { x: ARM.x, z: ARM.z - 3.5 }, STAND = { x: ARM.x - 3.6, z: ARM.z };
  L.brick(PILE.x - 1.5, 1, PILE.z - 1, 3, 2, C.lightGray, { h: 2, studs: false });
  for (const [dx, dz, c] of [[-1.4, -.9, C.red], [.4, -.9, BLUE], [-1.2, .1, C.yellow], [.2, .1, CYAN]]) L.brick(PILE.x + dx, 3, PILE.z + dz, 1, 1, c, { h: 3 });
  L.brick(STAND.x - 1.5, 1, STAND.z - 1.5, 3, 3, C.darkGray, { h: 3, studs: false }); L.tile(STAND.x - 1.5, 4, STAND.z - 1.5, 3, 3, C.lightGray);
  const STAND_TOP = 5 * PH;
  // arm: turret -> upper arm -> forearm -> gripper (assemblies nested in pivot groups)
  const turA = ctx.assembly();
  turA.round(-1, 0, -1, C.orange, { d: 2, h: 3, studs: false });
  turA.brick(-1, 3, -.6, 2, 1.2, C.white, { h: 3, studs: false });
  const turret = turA.finish(); turret.position.set(ARM.x, 3 * PH, ARM.z); group.add(turret);
  const shoulder = new THREE.Group(); shoulder.position.y = 4.5 * PH; turret.add(shoulder);
  const L1 = 3.4, L2 = 3.0;
  const upA = ctx.assembly();
  upA.brick(-.45, 0, -.45, .9, .9, C.white, { h: L1 / PH, studs: false });
  upA.brick(-.55, -1.5, -.55, 1.1, 1.1, C.orange, { h: 3, studs: false });
  upA.brick(-.4, L1 / PH - .5, -.4, .8, .8, C.black, { h: 1, studs: false });
  const upper = upA.finish(); shoulder.add(upper);
  const elbow = new THREE.Group(); elbow.position.y = L1; upper.add(elbow);
  const foA = ctx.assembly();
  foA.round(-.6, -1.5, -.6, C.orange, { d: 1.2, h: 3, studs: false });
  foA.brick(-.35, 0, -.35, .7, .7, C.white, { h: L2 / PH, studs: false });
  foA.brick(-.4, L2 / PH - 1, -.4, .8, .8, BLUE, { h: 1, studs: false });
  const fore = foA.finish(); elbow.add(fore);
  const wrist = new THREE.Group(); wrist.position.y = L2; fore.add(wrist);
  const gripMat = M.metal.clone(); gripMat.color.set('#B8BEC8');
  const gpalm = new THREE.Mesh(new THREE.BoxGeometry(.9, .3, .5), gripMat); gpalm.position.y = .15; wrist.add(gpalm);
  const fingers = [-1, 1].map(s => { const f = new THREE.Mesh(new THREE.BoxGeometry(.12, .6, .4), gripMat); f.position.set(s * .38, .55, 0); wrist.add(f); return f; });
  [gpalm, ...fingers].forEach(m => (m.castShadow = true));
  const GRIP = .85;   // wrist to brick top
  // carried brick and the growing stack (clones of two small assemblies)
  const brickA = (c) => { const a = ctx.assembly(); a.brick(-1, 0, -.5, 2, 1, c, { h: 3 }); return a.finish(); };
  const carried = [brickA(C.red), brickA(CYAN)];
  carried.forEach(g => { g.rotation.x = Math.PI; g.position.y = GRIP; g.visible = false; wrist.add(g); });
  const NST = 6, stack = [];
  for (let i = 0; i < NST; i++) { const g = carried[i % 2].clone(); g.rotation.set(0, 0, 0); g.position.set(STAND.x, STAND_TOP + i * 1.2, STAND.z); g.visible = false; group.add(g); stack.push(g); }
  // IK for the arm: wrist target (r along turret +z, y in world) -> angles
  const SH_Y = 3 * PH + 4.5 * PH;
  const ik = (r, y) => {
    const Z = r, Y = y - SH_Y, d = Math.min(L1 + L2 - .01, Math.hypot(Z, Y));
    const phi = Math.atan2(Z, Y);
    const beta = Math.acos(clamp01((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
    const gam = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2))));
    const a = phi - beta, bb = Math.PI - gam;
    shoulder.rotation.x = a; elbow.rotation.x = bb; wrist.rotation.x = Math.PI - a - bb;
  };
  const YAW_PILE = Math.PI, YAW_STAND = -Math.PI / 2, REACH = 3.5;
  const PILE_TOP = 6 * PH;

  /* ---------------------------------------------------------------- product models (on the platforms) */
  const plat = [];
  const PLAT_TOP = 6 * PH;
  const mkBus = () => {
    const a = ctx.assembly();
    a.fill(-3, 1, -1.5, 6, 1, 3, C.darkGray, { kind: 'plate' });
    a.wall(-3, 2, -1.5, 6, 'x', 2, ['#2F7DF6', C.white]); a.wall(-3, 2, .5, 6, 'x', 2, ['#2F7DF6', C.white]);
    a.brick(-3, 2, -.5, 1, 1, '#2F7DF6'); a.brick(2, 2, -.5, 1, 1, '#2F7DF6');
    a.brick(-3, 5, -.5, 1, 1, C.tLightBlue, { mat: 'trans', studs: false }); a.brick(2, 5, -.5, 1, 1, C.tLightBlue, { mat: 'trans', studs: false });
    for (let x = -2; x < 2; x += 1) { a.brick(x, 8, -1.5, 1, 1, C.tLightBlue, { mat: 'trans', studs: false }); a.brick(x, 8, .5, 1, 1, C.tLightBlue, { mat: 'trans', studs: false }); }
    a.brick(-3, 8, -1.5, 1, 3, C.white, { studs: false }); a.brick(2, 8, -1.5, 1, 3, C.white, { studs: false });
    a.plates(-3, 11, -1.5, 6, 3, C.white); a.tile(-2, 12, -1, 4, 2, '#2F7DF6');
    a.brick(2.95, 2.5, -1.2, .1, .5, '#FFF4C2', { h: 1, mat: 'glow', studs: false }); a.brick(2.95, 2.5, .7, .1, .5, '#FFF4C2', { h: 1, mat: 'glow', studs: false });
    const g = a.finish();
    const wg = new THREE.CylinderGeometry(.55, .55, .5, 16); wg.rotateX(Math.PI / 2);
    for (const [x, z] of [[-2, -1.55], [-2, 1.55], [1.8, -1.55], [1.8, 1.55]]) { const w = new THREE.Mesh(wg, M.rubber.clone()); w.material.color.set('#1E2226'); w.position.set(x, .6, z); w.castShadow = true; g.add(w); }
    return g;
  };
  const coinGeo = new THREE.CylinderGeometry(.62, .62, .26, 22);
  const goldMat = M.metal.clone(); goldMat.color.set(C.gold);
  const mkCoins = () => {
    const a = ctx.assembly();
    a.plate(-2, 0, -1.5, 4, 3, C.white, { studs: false });
    const g = a.finish();
    const stacks = [[-1.1, .6, 4], [0, -.4, 6], [1.1, .6, 3]];
    for (const [x, z, n] of stacks) for (let k = 0; k < n; k++) { const m = new THREE.Mesh(coinGeo, goldMat); m.position.set(x + (k % 2) * .04, PH + .13 + k * .27, z); m.castShadow = true; g.add(m); }
    // chart bars behind the coins (animated)
    const bars = [];
    const barMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#34E07A').multiplyScalar(1.4), toneMapped: false });
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.55, 1, .4), barMat); m.geometry.translate(0, .5, 0); m.position.set(-1.35 + i * .9, PH, -1.1); g.add(m); bars.push(m); }
    const arrow = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(3.4, .16, .16), barMat); arrow.add(shaft);
    const head = new THREE.Mesh(new THREE.ConeGeometry(.32, .6, 4), barMat); head.rotation.z = -Math.PI / 2; head.position.x = 1.9; arrow.add(head);
    arrow.position.set(0, 3.2, -1.1); arrow.rotation.z = .5; g.add(arrow);
    // falling coins
    const drops = [0, 1, 2].map(i => { const m = new THREE.Mesh(coinGeo, goldMat); m.castShadow = true; m.visible = false; g.add(m); return m; });
    g.userData = { bars, arrow, drops, stacks };
    return g;
  };
  const mkScooter = () => {
    const a = ctx.assembly();
    a.brick(-1.6, 2, -.5, 3.2, 1, '#FF5A36', { h: 1, studs: false });
    a.brick(.8, 3, -.5, 1, 1, '#FF5A36', { h: 4, studs: false });                 // front column
    a.brick(1.2, 7, -1.2, .4, 2.4, C.black, { h: 1, studs: false });             // handlebar
    a.brick(-1.6, 3, -.5, 2, 1, '#FF5A36', { h: 2, studs: false });
    a.brick(-1.5, 5, -.45, 1.6, .9, C.black, { h: 1, studs: false });             // seat
    a.brick(-2.4, 5, -1, 2, 2, '#FF5A36', { h: 5, studs: false });                // delivery box
    a.tile(-2.4, 10, -1, 2, 2, C.white);
    a.brick(1.7, 5.2, -.3, .1, .6, '#FFF4C2', { h: 1, mat: 'glow', studs: false });
    const g = a.finish();
    const wg = new THREE.CylinderGeometry(.62, .62, .4, 16); wg.rotateX(Math.PI / 2);
    for (const x of [-1.3, 1.3]) { const w = new THREE.Mesh(wg, M.rubber.clone()); w.material.color.set('#1E2226'); w.position.set(x, .62, 0); w.castShadow = true; g.add(w); }
    return g;
  };
  const mkHouse = () => {
    const a = ctx.assembly();
    a.plate(-2, 0, -2, 4, 4, C.brightGreen);
    a.wall(-1.5, 1, -1.5, 3, 'x', 2, ['#F5B82E', C.tan]); a.wall(-1.5, 1, .5, 3, 'x', 2, ['#F5B82E', C.tan]);
    a.brick(-1.5, 1, -.5, 1, 1, C.tan); a.brick(.5, 1, -.5, 1, 1, '#F5B82E');
    a.brick(-.5, 1, 1.45, 1, .1, C.reddishBrown, { h: 2.5, studs: false });
    a.brick(-1.3, 4, 1.45, .6, .1, C.tLightBlue, { h: 1.5, mat: 'trans', studs: false });
    a.slope(-1.5, 7, -1.5, 3, 'n', C.white); a.slope(-1.5, 7, -.5, 3, 's', C.white);   // the white cool roof
    a.tile(-1.5, 7, -.5, 3, 1, C.white);
    a.leaf(1.6, 3, 1.6, .6, C.green); a.leaf(-1.7, 2.5, -1.6, .5, C.darkGreen);
    const g = a.finish();
    // the roof reflecting the sun: a soft glow wedge above
    return g;
  };
  const MODELS = [mkBus, mkCoins, mkScooter, mkHouse];

  /* ---------------------------------------------------------------- hologram screens */
  const loader = new THREE.TextureLoader();
  const loadTex = url => new Promise(res => loader.load(url, t => res(t), undefined, () => res(null)));
  const texs = await Promise.all(KEYS.map(k => loadTex(PRODUCTS[k].image)));
  const ringGeo = new THREE.TorusGeometry(2.15, .07, 6, 48); ringGeo.rotateX(Math.PI / 2);
  const beamGeo = new THREE.CylinderGeometry(1.9, 2.2, 1, 28, 1, true); beamGeo.translate(0, .5, 0);
  const cam2 = [cx + 0, 9, cz + 30];   // screens turn to face the beat-2 camera
  const SB = 6.4;                      // screen bottom height
  SLOT.forEach(([sx, sz], i) => {
    const key = KEYS[i], P = PRODUCTS[key], phone = !!P.phone;
    const CROP = key === 'crave' ? .915 : 1;   // crop the preview's top bar (it carries a third-party wordmark)
    const W = phone ? 2.6 : 5.6, H = (phone ? 5.07 : 3.87) * CROP;
    const root = new THREE.Group(); root.position.set(sx, 0, sz); group.add(root);
    // ring + light column
    const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(CYAN).multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: .9 });
    const ring = new THREE.Mesh(ringGeo, ringMat); ring.position.y = PLAT_TOP + .02; root.add(ring);
    const beamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(CYAN), transparent: true, opacity: hi ? .09 : .14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const beam = new THREE.Mesh(beamGeo, beamMat); beam.position.y = PLAT_TOP; beam.scale.y = .001; root.add(beam);
    // model
    const model = MODELS[i](); model.position.y = PLAT_TOP; model.scale.setScalar(i === 1 ? .9 : .72); root.add(model);
    // screen
    const face = new THREE.Group(); face.rotation.y = Math.atan2(cam2[0] - (cx + sx), cam2[2] - (cz + sz)) * .8; root.add(face);
    const riser = new THREE.Group(); riser.position.y = PLAT_TOP; riser.scale.set(.2, .001, 1); face.add(riser);
    const back = new THREE.Mesh(new THREE.BoxGeometry(W + .34, H + .34, .14), new THREE.MeshStandardMaterial({ color: '#0E1A30', roughness: .35, metalness: .4 }));
    back.position.set(0, H / 2, -.08); riser.add(back);
    const edgeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(PCOL[i]).lerp(new THREE.Color(CYAN), .45).multiplyScalar(1.5), toneMapped: false });
    for (const [x, y, w, h] of [[0, -.12, W + .34, .1], [0, H + .12, W + .34, .1], [-(W / 2 + .12), H / 2, .1, H + .34], [W / 2 + .12, H / 2, .1, H + .34]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .06), edgeMat); m.position.set(x, y, .0); riser.add(m); }
    let imgMat;
    if (texs[i]) { texs[i].colorSpace = THREE.SRGBColorSpace; texs[i].anisotropy = 8; texs[i].repeat.set(1, CROP); imgMat = new THREE.MeshBasicMaterial({ map: texs[i], toneMapped: false, color: new THREE.Color(.84, .88, .95) }); }
    else imgMat = new THREE.MeshBasicMaterial({ color: '#1B2A48', toneMapped: false });
    const img = new THREE.Mesh(new THREE.PlaneGeometry(W, H), imgMat); img.position.set(0, H / 2, .01); riser.add(img);
    // scanline sweeping the screen
    const scan = new THREE.Mesh(new THREE.PlaneGeometry(W, .12), new THREE.MeshBasicMaterial({ color: new THREE.Color(CYAN).multiplyScalar(1.4), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    scan.position.set(0, 0, .02); riser.add(scan);
    // the label under the screen: name, status and an "open" hint
    const lc = document.createElement('canvas'); lc.width = 512; lc.height = 72; const g = lc.getContext('2d');
    const LW = Math.max(W, 4.2);
    g.clearRect(0, 0, 512, 72); g.fillStyle = 'rgba(10,20,40,.92)'; rrect(g, 2, 4, 508, 64, 20); g.fill();
    g.fillStyle = PCOL[i]; g.beginPath(); g.arc(34, 36, 10, 0, 7); g.fill();
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; fitText(g, P.name, 56, 37, 300, 34, 800);
    g.fillStyle = '#9EDBFF'; g.textAlign = 'right'; fitText(g, 'OPEN ↗', 490, 37, 110, 24, 800);
    const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 8;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(LW, LW * 72 / 512), new THREE.MeshBasicMaterial({ map: lt, transparent: true, toneMapped: false }));
    label.position.set(0, -.28 - LW * 72 / 1024, .04); riser.add(label);
    // LIVE badge (FinBuddy)
    let badge = null;
    if (P.status === 'Live') {
      const bc = document.createElement('canvas'); bc.width = 256; bc.height = 96; const h = bc.getContext('2d');
      h.fillStyle = '#E0262E'; rrect(h, 4, 8, 248, 80, 40); h.fill();
      h.fillStyle = '#fff'; h.beginPath(); h.arc(52, 48, 14, 0, 7); h.fill();
      h.textAlign = 'left'; h.textBaseline = 'middle'; fitText(h, 'LIVE', 80, 50, 150, 54, 900);
      const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
      badge = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .6), new THREE.MeshBasicMaterial({ map: bt, transparent: true, toneMapped: false, color: new THREE.Color(1.3, 1.3, 1.3) }));
      badge.position.set(W / 2 - .7, H + .1, .09); riser.add(badge);
    }
    const sp = { key, P, root, ring, ringMat, beam, model, face, riser, img, imgMat, scan, badge, W, H, k: 0, beeped: false, base: imgMat.color.clone() };
    plat.push(sp);
  });

  // floating holo particles over the stage
  const NPT = hi ? 64 : 28;
  const ptIM = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, .12, .12), new THREE.MeshBasicMaterial({ color: new THREE.Color(CYAN).multiplyScalar(1.8), toneMapped: false, transparent: true, opacity: .8 }), NPT);
  const PT = []; for (let i = 0; i < NPT; i++) PT.push({ s: i % 4, a: R() * 6.28, r: .6 + R() * 1.6, ph: R(), sp: .5 + R() * .7 });
  ptIM.frustumCulled = false; ptIM.count = 0; group.add(ptIM);

  /* ---------------------------------------------------------------- plants and the front garden */
  const pot = (x, z, s = 1) => {
    L.round(x - .5, 1, z - .5, C.white, { d: 2, h: 3, studs: false });
    L.plate(x - .5, 4, z - .5, 2, 2, C.brown, { studs: false });
    for (let l = 0; l < (hi ? 5 : 3); l++) L.leaf(x + .5 + (R() - .5) * 1.2, 6 + l * 1.6 * s, z + .5 + (R() - .5) * 1.2, (1.1 - l * .1) * s, pick([C.green, C.brightGreen, C.darkGreen]));
  };
  for (const [x, z, s] of [[-20, -16, 1.3], [19, -16, 1.3], [-20, 9, 1.1], [-12, 9, .8], [12, 10, .8], [19, -10, 1]]) pot(x, z, s);
  if (hi) {
    // hanging plants from the roof beams
    for (const [x, z] of [[-12, -8], [12, -8], [-12, 6], [14, 6]]) { L.brick(x + .4, 26, z + .4, .2, .2, C.black, { h: 4, studs: false }); L.round(x, 24, z, C.white, { h: 2, studs: false }); for (let k = 0; k < 3; k++) L.leaf(x + .5 + (R() - .5), 23.5 - k * 1.2, z + .5 + (R() - .5), .7, pick([C.green, C.brightGreen])); }
    // front garden: hedges, flowers, lamps, a bench, bikes, a totem
    for (let x = -21; x < 21; x++) if (x < -4 || x > 3) { L.leaf(x + .5, 2.2, 13.6, .8 + R() * .2, pick([C.green, C.darkGreen, C.brightGreen])); }
    for (let i = 0; i < 46; i++) { const x = -22 + Math.floor(R() * 44); if (x >= -4 && x <= 3) continue; L.round(x, 0, 15 + Math.floor(R() * 8), pick([C.coral, C.yellow, C.white, C.lavender, C.orange]), { h: 1 }); }
    for (const [x, z] of [[4, 23], [20, 17]]) {
      L.round(x, 0, z, C.darkGray, { h: 2, studs: false });
      L.brick(x + .3, 2, z + .3, .4, .4, C.white, { h: 15, studs: false });
      L.brick(x - .1, 17, z - .1, 1.2, 1.2, C.white, { h: 1, studs: false });
      L.brick(x, 16.4, z, 1, 1, '#EAF6FF', { h: .6, mat: 'glow', studs: false });
    }
    for (const [x, z] of [[13, 17]]) {
      L.brick(x, 0, z, 1, 1, C.darkGray, { h: 2, studs: false }); L.brick(x + 3, 0, z, 1, 1, C.darkGray, { h: 2, studs: false });
      L.plate(x, 2, z, 4, 1, C.white, { studs: false }); L.brick(x, 3, z - .2, 4, .3, BLUE, { h: 3, studs: false });
    }
    for (let i = 0; i < 3; i++) { const x = 14 + i * 2; L.brick(x, 0, 21, 1, 3, pick([BLUE, C.red, C.white]), { h: 2, studs: false }); L.round(x, 2, 20.6, C.black, { h: 1, studs: false }); L.brick(x, 2, 22.6, 1, 1, C.black, { h: 2, studs: false }); }
    // totem
    L.brick(4, 0, 17, 3, 1, C.white, { h: 14, studs: false }); L.tile(4, 14, 17, 3, 1, BLUE);
    L.print(4.1, 1, 18, 2.8, 4.2, (g, W, H) => {
      g.fillStyle = NAVY; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = BLUE; g.fillRect(0, 0, W, H * .16); g.fillStyle = '#fff'; fitText(g, 'AI LAB', W / 2, H * .08, W * .8, H * .1, 900);
      g.fillStyle = '#fff'; g.font = `900 ${H * .32}px ${FONT}`; g.fillText('4', W / 2, H * .42);
      g.fillStyle = '#9EDBFF'; fitText(g, 'products built', W / 2, H * .62, W * .86, H * .08, 700);
      g.fillStyle = '#E0262E'; rrect(g, W * .2, H * .74, W * .6, H * .13, H * .065); g.fill();
      g.fillStyle = '#fff'; fitText(g, '1 LIVE', W / 2, H * .805, W * .5, H * .08, 900);
    }, { face: 's', glow: true, px: 80 });
    // side and back strips: hedges and trees
    for (let z = -23; z < 23; z += 1.3) { L.leaf(-23, 2, z, .9 + R() * .3, pick([C.green, C.darkGreen])); L.leaf(22.8, 2, z, .9 + R() * .3, pick([C.green, C.darkGreen])); }
    for (let x = -22; x < 22; x += 1.4) L.leaf(x, 2, -23.2, .9 + R() * .3, pick([C.green, C.darkGreen]));
    for (const [x, z] of [[-17, 20], [19, 15.5], [-21, 22]]) tree(b, cx + x, cz + z, 0, 'round', .9, R);
    // crates of parts by the robot
    L.brick(19, 1, 9, 2, 2, C.tan, { h: 3 }); L.brick(19, 4, 9, 2, 2, C.tan, { h: 3 }); L.brick(19, 1, 1, 2, 2, C.darkTan, { h: 3 });
  } else {
    for (let x = -21; x < 21; x += 2) if (x < -4 || x > 3) L.leaf(x + .5, 2.2, 13.6, .9, C.green);
  }

  /* ================================================================ figures */
  const F = [];
  const fig = o => { const f = crowd.add(Object.assign({}, o, { x: o.x + cx, z: o.z + cz })); if (f) F.push(f); return f; };
  const FY = PH;
  const hero = ctx.hero({ x: cx, y: FY, z: cz - 16.6, ry: 0, pose: 'type', stand: true }); if (hero) F.push(hero);
  const typists = DESKS.map((dz, i) => fig({ x: -18.4, y: 4 * PH - .25, z: dz, ry: Math.PI / 2, pose: 'type', shirt: [C.white, CYAN][i], pants: C.darkBlue, hair: i ? 'bun' : 'short', speed: 1 + i * .2 }));
  const engineer = fig({ x: 20, y: FY, z: 4, ry: -Math.PI / 2 - .4, pose: 'point', shirt: C.orange, pants: C.darkGray, hair: 'cap', hatColor: BLUE });
  const watchers = hi ? [
    fig({ x: -14.2, y: FY, z: 4.5, ry: Math.PI - .5, pose: 'idle', shirt: C.magenta, pants: C.darkBlue, hair: 'long' }),
    fig({ x: 6.5, y: FY, z: 6.5, ry: Math.PI + .3, pose: 'talk', shirt: C.yellow, pants: C.black, hair: 'short' }),
  ] : [];
  const walker = hi ? fig({ x: -8, y: FY, z: 3, ry: Math.PI / 2, pose: 'walk', shirt: '#2F7DF6', pants: C.darkGray, hair: 'short' }) : null;
  const tech = hi ? fig({ x: 6, y: FY, z: -17.5, ry: Math.PI, pose: 'type', stand: true, shirt: C.white, pants: C.darkBlue, hair: 'bun' }) : null;

  /* ================================================================ beats */
  const portrait = innerHeight > innerWidth * 1.05;
  // portrait phones: pull back along the view line, widen, and drop the look point so the subject sits high
  const W2 = (p, l, fov, ap, pk = 1.6, pfov, pdy = 0) => {
    let pos = [cx + p[0], p[1], cz + p[2]]; const look = [cx + l[0], l[1], cz + l[2]];
    if (portrait) { pos = pos.map((v, k) => look[k] + (v - look[k]) * pk); look[1] -= pdy; }
    return { pos, look, fov: portrait ? (pfov || fov + 6) : fov, aperture: ap };
  };
  const beats = [
    { cam: W2([-14, 10, 29], [1.5, 4.4, -8], 38, .0005, 1.2, 54, 6),
      title: { kicker: 'AI Lab · now', big: 'Now I build the fix.', small: 'Product builder' }, mood: 'golden', hold: 8 },
    { cam: W2([0, 7.4, 27], [0, 7.0, -4], 37, .0006, 1.35, 60, 7),
      title: { big: 'Four ideas, built.', small: 'A prototype, a sim, a concept deck, one live app' }, mood: 'dusk', hold: 9 },
    { cam: W2([2.6, 7.8, 13.5], [-3.5, 7.0, -3.5], 31, .0012, 1.6, 44, 2.5),
      title: { big: 'Go on, click one.', small: 'Every screen opens the product' }, mood: 'dusk', hold: 9 },
  ];

  /* ================================================================ update */
  let mode = 0, lastMode = -1, armStep = -1, placed = 0, coinN = -1;
  function update(dt, t, s) {
    if (!s.here) return;
    if (s.beat >= 0) mode = s.beat;
    const S = s.beat >= 0 ? s.since : 30;
    const T = Math.floor(t * 12) / 12, ST = Math.floor(S * 12) / 12;
    if (mode !== lastMode) { lastMode = mode; plat.forEach(p => (p.beeped = false)); }

    /* --- rack LEDs --- */
    const step = Math.floor(t * 7);
    for (let i = 0; i < NLED; i++) {
      const h = (i * 2654435761 + step * (1 + (i % 5)) * 40503) >>> 0;
      const on = (h % 7) > 1 ? 1 : .08;
      tmpC.copy(LEDC[i % LEDC.length]).multiplyScalar(on * 2); ledIM.setColorAt(i, tmpC);
    }
    ledIM.instanceColor.needsUpdate = true;

    /* --- robot arm: pick, lift, swing, place, swing back (4.8 s loop) --- */
    {
      const cyc = 4.8, u = (T % cyc) / cyc, n = Math.floor(T / cyc);
      const top = STAND_TOP + (placed % NST) * 1.2 + 1.2;
      let yaw, r = REACH, y, hold = false;
      const lift = 4.6;
      if (u < .12) { yaw = YAW_PILE; y = PILE_TOP + GRIP + (1 - u / .12) * 1.2; }
      else if (u < .2) { yaw = YAW_PILE; y = PILE_TOP + GRIP; hold = u > .16; }
      else if (u < .32) { yaw = YAW_PILE; y = PILE_TOP + GRIP + sm((u - .2) / .12) * (lift - PILE_TOP - GRIP); hold = true; }
      else if (u < .5) { const k = sm((u - .32) / .18); yaw = YAW_PILE + (YAW_STAND - YAW_PILE) * k; y = lift; hold = true; }
      else if (u < .62) { yaw = YAW_STAND; y = lift - sm((u - .5) / .12) * (lift - top - GRIP); hold = true; }
      else if (u < .7) { yaw = YAW_STAND; y = top + GRIP; hold = u < .66; }
      else if (u < .8) { yaw = YAW_STAND; y = top + GRIP + sm((u - .7) / .1) * (lift - top - GRIP); }
      else { const k = sm((u - .8) / .2); yaw = YAW_STAND + (YAW_PILE - YAW_STAND) * k; y = lift; }
      turret.rotation.y = yaw; ik(r, y);
      fingers[0].position.x = hold ? -.3 : -.4; fingers[1].position.x = hold ? .3 : .4;
      const ci = n % 2; carried[0].visible = hold && ci === 0; carried[1].visible = hold && ci === 1;
      if (n !== armStep) { if (armStep >= 0) { placed++; } armStep = n; if (placed % NST === 0) stack.forEach(g => (g.visible = false)); }
      // the brick just placed appears once released
      const shown = (placed % NST) + (u >= .66 ? 1 : 0);
      for (let i = 0; i < NST; i++) { stack[i].visible = i < shown; }
    }

    /* --- screens rise --- */
    const TT = [.7, 1.9, 3.1, 4.3];
    plat.forEach((p, i) => {
      let k;
      if (mode === 0) k = 0;
      else if (mode === 1) k = Math.floor(sm((ST - TT[i]) / .9) * 10) / 10;
      else k = 1;
      p.k = k;
      if (mode === 1 && ST >= TT[i] && !p.beeped) { p.beeped = true; sfx && sfx.play('beep'); }
      const big = i === 1 && mode === 2 ? 1 + .12 * sm(ST / 1.2) : 1;   // FinBuddy steps forward in the close-up
      p.riser.scale.set((.2 + .8 * k) * big, Math.max(.001, k) * big, big);
      p.riser.position.y = PLAT_TOP + (SB - PLAT_TOP) * k;
      p.beam.scale.y = Math.max(.001, (SB - PLAT_TOP) * k);
      p.beam.material.opacity = (hi ? .07 : .12) * (k > 0 ? 1 : 0) * (1 + .3 * Math.sin(t * 6 + i));
      // ring: pulses outward as the screen rises, then breathes
      const rise = mode === 1 ? clamp01((ST - TT[i]) / 1.0) : 0;
      const rs = rise > 0 && rise < 1 ? 1 + rise * .6 : 1 + Math.sin(t * 2 + i) * .03;
      p.ring.scale.set(rs, 1, rs); p.ringMat.opacity = rise > 0 && rise < 1 ? 1 - rise * .6 : (k > 0 ? .9 : .35 + .25 * Math.sin(t * 1.5 + i));
      // scanline sweep while rising, then a slow pass every few seconds
      const sc = k < 1 ? k : ((t * .35 + i * .25) % 1.6);
      p.scan.visible = k > 0 && sc < 1; p.scan.position.y = sc * p.H;
      // hologram flicker
      const fl = k > 0 && k < 1 ? .7 + .3 * ((T * 12 + i) % 2) : 1 - (((Math.floor(t * 9) + i * 7) % 37) === 0 ? .25 : 0);
      p.imgMat.color.copy(p.base).multiplyScalar(fl);
      // model spins
      if (i === 1 && mode === 2) p.model.rotation.y = Math.sin(t * .6) * .45 + .2;
      else p.model.rotation.y = (mode === 0 ? t * .25 : t * .7) + i * 1.3;
      // LIVE badge
      if (p.badge) { const pul = mode === 2 ? 1.15 + .2 * Math.abs(Math.sin(t * 3)) : 1; p.badge.scale.setScalar(pul); p.badge.material.color.setScalar(mode === 2 ? 1.1 + .5 * Math.abs(Math.sin(t * 3)) : 1.1); }
    });

    /* --- FinBuddy: coins drop, chart climbs --- */
    {
      const ud = plat[1].model.userData, act = mode >= 1 ? 1 : 0;
      const g = mode === 2 ? sm(ST / 2.2) : mode === 1 ? .55 : .3;
      ud.bars.forEach((m, i) => { const hgt = (.6 + i * .7) * (.35 + .65 * g) * (1 + (mode === 2 ? .06 * Math.sin(T * 4 + i) : 0)); m.scale.y = Math.floor(hgt * 8) / 8 + .05; });
      ud.arrow.position.y = .9 + 2.0 * (.35 + .65 * g); ud.arrow.visible = act || mode === 0;
      ud.drops.forEach((m, i) => {
        const st = ud.stacks[i], per = 1.6, u = ((S + i * .53) % per) / per;
        m.visible = act > 0;
        const topY = PH + .13 + st[2] * .27, y = topY + 1.7 * (1 - u) * (1 - u);
        m.position.set(st[0], y, st[1]); m.rotation.set(u * 3 * (i - 1), 0, (1 - u) * 1.2);
        if (i === 1) { const n = Math.floor((S + i * .53) / per); if (mode === 2 && n !== coinN && ST > .8) sfx && sfx.play('coin'); coinN = n; }
      });
    }

    /* --- particles --- */
    const nOn = plat.reduce((a, p) => a + (p.k > 0 ? 1 : 0), 0);
    ptIM.count = nOn ? NPT : 0;
    if (nOn) {
      for (let i = 0; i < NPT; i++) {
        const P = PT[i], sp = plat[P.s]; if (sp.k <= 0) { dummy.position.set(0, -10, 0); dummy.updateMatrix(); ptIM.setMatrixAt(i, dummy.matrix); continue; }
        const u = (t * .25 * P.sp + P.ph) % 1, a = P.a + t * .5;
        dummy.position.set(SLOT[P.s][0] + Math.cos(a) * P.r, PLAT_TOP + .3 + u * 3, SLOT[P.s][1] + Math.sin(a) * P.r);
        dummy.rotation.set(t + i, t * .7, 0); dummy.scale.setScalar(1 - u); dummy.updateMatrix(); ptIM.setMatrixAt(i, dummy.matrix);
      }
      ptIM.instanceMatrix.needsUpdate = true;
    }

    /* --- figures --- */
    if (hero) {
      if (mode === 0) { hero.x = cx; hero.z = cz - 16.6; hero.ry = 0; hero.pose = Math.floor(T / 3) % 3 === 2 ? 'point' : 'type'; }
      else if (mode === 1) { hero.x = cx - 7.4; hero.z = cz + 3.4; hero.ry = Math.PI - .55; hero.pose = ST > 5.5 ? 'cheer' : 'point'; }
      else { hero.x = cx - 9.4; hero.z = cz + 1.8; hero.ry = Math.PI - .9 + .15; hero.pose = ST > 3.5 ? (Math.floor(T * .7) % 2 ? 'clap' : 'point') : 'point'; }
      hero.y = FY;
    }
    if (watchers[0]) watchers[0].pose = mode >= 1 && ST > 4.8 && mode === 1 ? 'clap' : 'idle';
    if (watchers[1]) watchers[1].pose = mode === 1 && ST > 2 ? 'point' : 'talk';
    if (engineer) engineer.pose = Math.floor(T / 2.4) % 2 ? 'point' : 'idle';
    if (walker) {
      const Lw = 18, u = (T * 1.6) % (2 * Lw), fw = u < Lw; const p = fw ? u : 2 * Lw - u;
      walker.x = cx - 9 + p; walker.z = cz + 5.6; walker.ry = fw ? Math.PI / 2 : -Math.PI / 2;
      if (mode >= 1 && plat.some(pp => pp.k > 0 && pp.k < 1)) walker.ry = Math.PI;
    }
  }

  /* ================================================================ clicks: open the product */
  const open = url => { if (/^https?:/i.test(url)) window.open(url, '_blank', 'noopener'); else location.href = url; };
  const clickables = plat.map(p => ({ object: p.riser, onClick() { sfx && sfx.play('beep'); open(p.P.links[0][1]); } }));
  // the platform models are clickable too (they open the same product)
  plat.forEach(p => clickables.push({ object: p.model, onClick() { open(p.P.links[0][1]); } }));

  update(0, 0, { here: true, beat: 0, since: 3 });
  mode = 0; lastMode = -1;
  const pieces = b.stats().pieces - p0;
  console.log('[ailab] pieces', pieces, 'figures', F.length);
  window.__ailabStats = { pieces, figures: F.length };

  return { group, beats, update, clickables, onBeat(i) { if (i === 2) sfx && sfx.play('chime'); } };
}
