/* bitsom.js: BITS School of Management, Mumbai (MBA 2025–27). MBA life, told as five moments.
   Shot 1  morning "Back to class."   auto-rickshaw drop-off, classmates on the steps, Pratham arrives with a suitcase.
   Shot 2  night   "One more slide."  the case room at 3 a.m.; the screen flips to the leaderboard; everyone jumps.
   Shot 3  dusk    "New games."       rec corner: Pratham pots a ball at the pool table under a hanging lamp,
                                      a friend claps; next door two friends rally a shuttle under the court lights.
   Shot 4  day     "The wall of fame." plaques light up one by one as Pratham walks along the wall.
   Shot 5  golden  "Trusted with the big jobs." role boards light up in turn, each with a small brick vignette;
                                      a friend comes over for a high five.
   Real lights are never added: night/dusk light comes from glow pieces and additive cones.
   Coordinates are world studs (plot centre 0, 0; x -24..24, z -24..24). */

const MAG = '#D6336C', NAVY = '#14213D', GLASS = '#8CC4DE', WARM = '#EDE4D3', SANDT = '#DCCBA6', ASPH = '#4A4E55';
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const sm = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const lerp = (a, b, k) => a + (b - a) * k;
const FONT = 'Inter, Arial, sans-serif';
function fitText(g, txt, x, y, maxW, size, weight = 800) {
  let s = size; g.font = `${weight} ${s}px ${FONT}`;
  const w = g.measureText(txt).width; if (w > maxW) { s = s * maxW / w; g.font = `${weight} ${s}px ${FONT}`; }
  g.fillText(txt, x, y); return s;
}

export async function build(ctx) {
  const { THREE, b, C, PH, crowd, quality, rng, sfx } = ctx;
  const low = quality === 'low', hi = !low;
  const group = new THREE.Group();
  const p0 = b.stats().pieces;
  const R = rng, pick = a => a[Math.floor(R() * a.length)];

  /* ================================================================ layout
     academic block  x -23..5,  z -23..-7 ; canopy x -16..-2, z -7..4 ; entrance steps x -16..-12 / -6..-2, z -7..-3
     rec corner      x 6..24,   z -23..-5  (badminton court x 9..21, z -21..-15; pool deck x 8..18, z -12..-5)
     case room       x -22..-6, z 8..18   (glass box, open to the south)
     wall of wins    x 7..23,   z 5..6    (faces south) ; wall of responsibilities x 22..23, z 8..24 (faces west)
     promenade z 0..4 ; south gate path x 0..4 */
  const blocked = new Set();
  const block = (x0, z0, x1, z1) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) blocked.add(x + ',' + z); };
  block(-23, -23, 5, -7);
  block(-16, -7, -12, -3); block(-6, -7, -2, -3);
  block(-22, 8, -6, 18);
  block(7, 5, 23, 7); block(22, 8, 23, 24);
  const PLANTERS = low ? [[-20, -4]] : [[-20, -4], [-1, -5], [-23, 20]];
  for (const [x, z] of PLANTERS) block(x, z, x + 3, z + 3);

  /* ---------------------------------------------------------------- paving */
  const col = (x, z) => {
    if (x >= 8 && x < 22 && z >= -22 && z < -14) return (x >= 9 && x < 21 && z >= -21 && z < -15) ? '#2F8A66' : '#245A45';   // court
    if (x >= 8 && x < 18 && z >= -12 && z < -5) return '#B98557';                                                          // pool deck
    if (z >= 0 && z < 4) return (z === 0 || z === 3) ? C.darkTan : SANDT;                                                   // promenade
    if (x >= 0 && x < 4 && z >= 4) return (x === 0 || x === 3) ? C.darkTan : SANDT;                                         // south gate path
    if (x >= -11 && x < -7 && z >= -7 && z < 0) return MAG;                                                                 // entrance carpet
    return ((Math.floor(x / 2) + Math.floor(z / 2)) % 2) ? WARM : C.white;
  };
  const used = new Set();
  const free = (x, z) => x >= -24 && x < 24 && z >= -24 && z < 24 && !blocked.has(x + ',' + z) && !used.has(x + ',' + z);
  for (let z = -24; z < 24; z++) for (let x = -24; x < 24; x++) {
    if (!free(x, z)) continue;
    const c = col(x, z);
    let best = [1, 1];
    for (const [l, w] of (low ? [[4, 4], [4, 2], [2, 4], [2, 2], [2, 1], [1, 2]] : [[4, 2], [2, 2], [2, 1], [1, 2]])) {
      let ok = true;
      for (let i = 0; i < l && ok; i++) for (let k = 0; k < w; k++) if (!free(x + i, z + k) || col(x + i, z + k) !== c) { ok = false; break; }
      if (ok) { best = [l, w]; break; }
    }
    for (let i = 0; i < best[0]; i++) for (let k = 0; k < best[1]; k++) used.add((x + i) + ',' + (z + k));
    b.tile(x, 0, z, best[0], best[1], c);
  }

  const sign = (x, y, z, w, h, text, o = {}) => b.print(x, y, z, w, h, (g, W, H) => {
    g.fillStyle = o.bg || MAG; g.fillRect(0, 0, W, H);
    g.fillStyle = o.fg || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, text, W / 2, H * .54, W * .9, H * (o.size || .6), o.weight || 800);
  }, { face: o.face || 's', glow: o.glow, px: o.px });

  /* ================================================================ academic block */
  b.plates(-23, 0, -23, 28, 16, C.white);
  const FINS = [-23, -19, -15, -11, -7, -3, 1, 4];
  for (let k = 0; k < 3; k++) {
    const yb = 1 + 13 * k;
    b.wall(-23, yb, -22, 12, 'z', 4, C.white); b.wall(4, yb, -22, 12, 'z', 4, C.white);
    b.wall(-22, yb, -23, 26, 'x', 4, k === 0 ? [MAG, MAG, C.white, C.white] : '#6E7782');
    for (let f = 0; f < FINS.length - 1; f++) {
      const x0 = FINS[f] + 1, w = FINS[f + 1] - x0; if (w <= 0) continue;
      if (k === 0 && x0 === -10) {
        for (const dx of [0, 1.5]) b.brick(x0 + dx, yb, -10, 1.5, 1, C.tClear, { h: 8, mat: 'trans', studs: false });
        b.brick(x0 + 1.45, yb, -9.6, .1, .2, C.black, { h: 8, studs: false });
        b.brick(x0, yb + 8, -10, w, 1, C.darkGray, { h: 1, studs: false });
        b.brick(x0, yb + 9, -10, w, 1, GLASS, { h: 3, mat: 'trans', studs: false });
        continue;
      }
      b.brick(x0, yb, -10, w, 1, GLASS, { h: 7, mat: 'trans', studs: false });
      b.brick(x0, yb + 7, -10, w, 1, C.white, { h: 1, studs: false });
      b.brick(x0, yb + 8, -10, w, 1, GLASS, { h: 4, mat: 'trans', studs: false });
    }
    for (const fx of FINS) b.brick(fx, yb, -9, 1, 2, C.white, { h: 11, studs: false });
    b.plate(-23, yb + 11, -8, 28, 1, k === 1 ? MAG : C.white, { studs: false });
    b.plates(-23, yb + 12, -23, 28, 16, C.white);
    // warm ceiling strips: the building reads as lit at night
    for (const z of [-20, -15, -12]) b.plate(-21, yb + 11, z, 24, 1, '#FFF2D8', { mat: 'glow', studs: false });
    if (hi) {
      if (k === 0) {
        b.fill(-14, yb, -15, 8, 3, 2, C.white); b.tiles(-14, yb + 3, -15, 8, 2, MAG);
        b.tiles(-22, yb, -22, 26, 12, '#D9D4CA');
        for (const x of [-20, 0]) { b.round(x, yb, -13, C.white, { d: 2, h: 3 }); b.leaf(x + 1, yb + 5, -12, 1.2, C.green); }
      } else {
        for (const x of [-21, -15, -3, 0]) for (const z of [-19, -15]) { b.brick(x, yb, z, 4, 2, C.white, { h: 3 }); b.brick(x + 1, yb + 3, z, 1, 1, C.black, { h: 1, studs: false }); }
      }
    }
  }
  b.wall(-23, 40, -23, 28, 'x', 1, C.white); b.wall(-23, 40, -22, 14, 'z', 1, C.white); b.wall(4, 40, -22, 14, 'z', 1, C.white);
  b.fill(-22, 40, -9, 26, 9, 1, C.white);
  b.plate(-22, 49, -9, 26, 1, MAG, { studs: false }); b.tiles(-22, 50, -9, 26, 1, C.white);
  b.print(-21.5, 40.6, -8, 25, 3.0, (g, W, H) => {
    g.fillStyle = '#fbfbfa'; g.fillRect(0, 0, W, H);
    g.fillStyle = NAVY; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, 'BITS School of Management', W / 2, H * .5, W * .94, H * .62, 800);
    g.fillStyle = MAG; g.fillRect(W * .03, H * .86, W * .94, H * .06);
  }, { face: 's', px: 72 });
  if (hi) {
    for (const x of [-19, -13]) { b.brick(x, 40, -20, 3, 2, C.lightGray, { h: 4 }); b.tile(x, 44, -20, 3, 2, C.darkGray); }
    for (let x = -7; x < 3; x += 3) { b.plate(x, 40, -18, 3, 4, C.lightGray, { studs: false }); b.tiles(x, 41, -18, 3, 4, C.darkBlue); }
  }
  // entrance canopy (double height)
  b.plates(-16, 26, -7, 14, 10, C.white);
  b.tiles(-16, 27, -7, 14, 10, C.white);
  b.brick(-16, 25, 3, 14, 1, MAG, { h: 3, studs: false });
  b.print(-15.6, 25.25, 4, 13.2, 1.0, (g, W, H) => {
    g.fillStyle = MAG; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, 'BITS School of Management', W / 2, H * .55, W * .92, H * .62, 800);
  }, { face: 's', px: 80 });
  b.tile(-16, 28, 3, 14, 1, C.white);
  for (const x of [-14, -11, -8, -5]) for (const z of [-4, 0]) b.round(x, 25, z, '#FFE9B0', { h: 1, mat: 'glow', studs: false });
  // entrance steps (seating steps either side of the carpet)
  for (const x0 of [-16, -6]) {
    b.fill(x0, 0, -7, 4, 3, 4, C.white); b.tiles(x0, 3, -4, 4, 1, C.lightGray);
    b.fill(x0, 3, -7, 4, 3, 3, C.white); b.tiles(x0, 6, -7, 4, 3, C.lightGray);
  }
  // timetable board by the door
  if (hi) {
    b.brick(-3, 1, -6.2, 2, .4, C.darkGray, { h: 12, studs: false });
    b.print(-2.9, 4.5, -5.79, 1.8, 3.2, (g, W, H) => {
      g.fillStyle = '#10192A'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = MAG; g.fillRect(0, 0, W, H * .13); g.fillStyle = '#fff'; fitText(g, 'TODAY', W / 2, H * .07, W * .9, H * .08, 800);
      const rows = [['09:00', 'Strategy'], ['11:00', 'Marketing'], ['14:00', 'Operations'], ['16:00', 'Case club']];
      rows.forEach(([t, s], i) => { g.fillStyle = '#FFD36B'; fitText(g, t, W * .28, H * (.28 + i * .18), W * .4, H * .07, 700); g.fillStyle = '#E6EEF8'; fitText(g, s, W * .68, H * (.28 + i * .18), W * .5, H * .07, 700); });
    }, { face: 's', glow: true, px: 90 });
  }

  /* ================================================================ palms, lamps, small life */
  const palm = (x, z, h, lean) => {
    b.wall(x, 0, z, 3, 'x', 1, C.white); b.wall(x, 0, z + 2, 3, 'x', 1, C.white); b.brick(x, 0, z + 1, 1, 1, C.white); b.brick(x + 2, 0, z + 1, 1, 1, C.white);
    b.plate(x + 1, 0, z + 1, 1, 1, C.brown, { studs: false });
    if (hi) for (const [dx, dz] of [[.1, .1], [2.1, .1], [.1, 2.1], [2.1, 2.1]]) b.round(x + dx, 3, z + dz, pick([C.coral, C.yellow, MAG, C.orange]), { h: 1, studs: false });
    const cx = x + 1, cz = z + 1; let tx = cx, tz = cz;
    const n = Math.round(h / 3);
    for (let j = 0; j < n; j++) { const k = j / n; tx = cx + lean[0] * k * k; tz = cz + lean[1] * k * k; b.round(tx, 1 + j * 3, tz, j % 2 ? '#8A7356' : '#9C8462', { h: 3, studs: false }); }
    const top = 1 + n * 3, ox = tx + .5, oz = tz + .5;
    if (hi) for (let c = 0; c < 3; c++) b.round(ox - .5 + (c - 1) * .5, top - 2, oz - .5 + (c % 2) * .4, C.brown, { h: 2, studs: false });
    const fr = hi ? 8 : 6;
    for (let l = 0; l < fr; l++) {
      const a = l / fr * Math.PI * 2 + R() * .3, gc = l % 2 ? C.green : C.brightGreen;
      if (l % 2 === 0) b.leaf(ox, top + .8, oz, 1.1, C.green);
      for (let s = 1; s <= (hi ? 4 : 3); s++) b.leaf(ox + Math.cos(a) * s * 1.35, top + 1.2 - s * s * .5, oz + Math.sin(a) * s * 1.35, 1.35 - s * .16, s >= 3 ? C.darkGreen : gc);
    }
  };
  const PH_ = [[21, [1.6, .6]], [24, [-1, -1]], [18, [-1.2, 1]], [21, [1, -1]], [24, [-1.5, .3]]];
  PLANTERS.forEach(([x, z], i) => palm(x, z, PH_[i % PH_.length][0], PH_[i % PH_.length][1]));
  const lamp = (x, z) => {
    b.round(x, 0, z, C.darkGray, { h: 2, studs: false });
    b.brick(x + .3, 2, z + .3, .4, .4, C.darkGray, { h: 17, mat: 'metal', studs: false });
    b.brick(x - .3, 19, z + .1, 1.6, .8, C.darkGray, { h: 1, studs: false });
    b.brick(x - .2, 18.4, z + .2, 1.4, .6, '#FFE6A8', { h: .6, mat: 'glow', studs: false });
  };
  for (const [x, z] of (hi ? [[-20, 4], [22.5, 2], [-3, 19], [-24, 17]] : [[22.5, 2]])) lamp(x, z);
  if (hi) {
    for (const [x0, x1] of [[-23, -17], [0, 5]]) for (let x = x0; x < x1; x++) { b.leaf(x + .5, 2, -6.4, .75 + R() * .25, pick([C.green, C.darkGreen, C.brightGreen])); if (R() < .5) b.round(x, 1, -6, pick([C.coral, C.yellow, MAG, C.white]), { h: 1 }); }
    // parked scooters by the path
    for (let i = 0; i < 3; i++) {
      const x = -3 + i * 1.6, z = 5;
      b.brick(x, 1, z, 1, 3, pick([C.red, C.blue, C.yellow, C.white]), { h: 2, studs: false });
      b.round(x, 3, z - .4, C.black, { h: 1, studs: false }); b.brick(x, 3, z + 1.6, 1, 1, C.black, { h: 2, studs: false });
    }
  }

  /* ================================================================ case room (glass box) */
  const RX0 = -22, RX1 = -6, RZ0 = 8, RZ1 = 18, RW = RX1 - RX0;
  b.tiles(RX0, 0, RZ0, RW, RZ1 - RZ0, '#3B4250');
  b.wall(RX0, 0, RZ0, RW, 'x', 6, ['#E9E4DA', '#E9E4DA', '#E9E4DA', '#E9E4DA', '#E9E4DA', MAG]);
  // side walls: glass between dark mullions
  for (const x of [RX0, RX1 - 1]) {
    b.brick(x, 0, RZ0 + 1, 1, RZ1 - RZ0 - 1, C.darkGray, { h: 1, studs: false });
    b.brick(x + .35, 1, RZ0 + 1, .3, RZ1 - RZ0 - 1, C.tLightBlue, { h: 16, mat: 'trans', studs: false });
    for (let z = RZ0 + 1; z <= RZ1 - 1; z += 3) b.brick(x + .3, 1, z, .4, .3, C.darkGray, { h: 16, studs: false });
    b.brick(x, 17, RZ0 + 1, 1, RZ1 - RZ0 - 1, C.darkGray, { h: 1, studs: false });
  }
  b.brick(RX0, 0, RZ1 - 1, 1, 1, C.darkGray, { h: 18, studs: false }); b.brick(RX1 - 1, 0, RZ1 - 1, 1, 1, C.darkGray, { h: 18, studs: false });
  b.plates(RX0, 18, RZ0, RW, RZ1 - RZ0, C.white);
  if (hi) b.tiles(RX0, 19, RZ0, RW, RZ1 - RZ0, C.lightGray);
  b.brick(RX0, 17, RZ1 - 1, RW, 1, C.white, { h: 1, studs: false });
  sign(RX0 + 4, 17.1, RZ1, 8, .9, 'CASE ROOM 3', { bg: NAVY, fg: '#FFD36B', size: .62 });
  for (const z of [9.6, 16]) b.plate(RX0 + 2, 17, z, RW - 4, .8, '#B8A888', { mat: 'glow', studs: false });
  // sticky notes on the inside of both glass walls
  const NOTE = ['#FFE14D', '#FF8FB8', '#8FE3FF', '#B8F28A', '#FFB34D'];
  for (const [x, dir] of [[RX0 + 1.02, 1], [RX1 - 1.08, -1]]) for (let i = 0; i < (hi ? 22 : 9); i++) {
    const z = RZ0 + 1.6 + (i * 1.37) % (RZ1 - RZ0 - 3), y = 5 + ((i * 7) % 9);
    b.brick(x, y, z, .06, .75, NOTE[i % NOTE.length], { h: 2, studs: false });
  }
  // the wall screen (deck -> leaderboard)
  let flipK = 0, climbK = 0, drawnScreen = '';
  const drawScreen = (g, W, H) => {
    g.fillStyle = '#0B1020'; g.fillRect(0, 0, W, H);
    const wipe = flipK * W;
    // the deck
    if (wipe < W) {
      g.save(); g.beginPath(); g.rect(wipe, 0, W - wipe, H); g.clip();
      g.fillStyle = '#F7F7F4'; g.fillRect(W * .04, H * .07, W * .92, H * .86);
      g.fillStyle = MAG; g.fillRect(W * .04, H * .07, W * .015, H * .86);
      g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = NAVY;
      fitText(g, 'Go-to-market: the plan', W * .09, H * .2, W * .6, H * .1, 900);
      g.fillStyle = '#9AA3B2'; for (let i = 0; i < 4; i++) g.fillRect(W * .09, H * (.36 + i * .12), W * (.34 - (i % 2) * .08), H * .035);
      for (let i = 0; i < 5; i++) { g.fillStyle = i === 4 ? MAG : '#C8CFDA'; const bh = H * (.12 + i * .08); g.fillRect(W * (.58 + i * .07), H * .8 - bh, W * .045, bh); }
      g.fillStyle = '#9AA3B2'; g.textAlign = 'right'; fitText(g, 'deck_v14_FINAL_final', W * .93, H * .88, W * .4, H * .05, 600);
      g.restore();
    }
    // the leaderboard
    if (wipe > 0) {
      g.save(); g.beginPath(); g.rect(0, 0, wipe, H); g.clip();
      g.fillStyle = '#0E1530'; g.fillRect(0, 0, W, H);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FFD36B';
      fitText(g, 'RESULTS · FINALISTS', W / 2, H * .1, W * .8, H * .08, 900);
      const top = H * .2, rh = H * .095, cut = 4;           // rows above the line are through
      for (let r = 0; r < 8; r++) {
        const y = top + r * rh; g.fillStyle = r < cut ? 'rgba(140,255,106,.14)' : 'rgba(255,255,255,.05)'; g.fillRect(W * .08, y, W * .84, rh * .82);
        g.fillStyle = r < cut ? '#BFF3A8' : '#8A93AE'; g.fillRect(W * .12, y + rh * .3, W * (.22 + ((r * 37) % 20) / 100), rh * .22);
      }
      const ly = top + cut * rh - rh * .09;
      g.fillStyle = '#8CFF6A'; g.fillRect(W * .06, ly, W * .88, H * .012);
      g.textAlign = 'right'; fitText(g, 'TOP 30 · FINALS', W * .94, ly - H * .035, W * .3, H * .045, 800);
      // our row climbs from row 7 to row 2
      const rr = 7 - climbK * 5, y = top + rr * rh;
      g.fillStyle = climbK >= 1 ? '#8CFF6A' : '#FE8A18'; g.fillRect(W * .07, y - rh * .05, W * .86, rh * .92);
      g.fillStyle = '#0B1020'; g.textAlign = 'left'; fitText(g, 'OUR TEAM', W * .12, y + rh * .41, W * .4, rh * .5, 900);
      g.textAlign = 'right'; fitText(g, climbK >= 1 ? 'THROUGH ✓' : '▲', W * .9, y + rh * .41, W * .3, rh * .5, 900);
      g.restore();
    }
    g.fillStyle = '#FFFFFF'; g.fillRect(wipe - W * .004, 0, flipK > 0 && flipK < 1 ? W * .008 : 0, H);
  };
  const screen = b.print(RX0 + 3, 4.5, RZ0 + 1, 10, 5.2, drawScreen, { face: 's', glow: true, px: 72 });
  b.brick(RX0 + 2.8, 4.2, RZ0 + .9, 10.4, .1, C.black, { h: 14, studs: false });
  const redrawScreen = () => { const k = flipK.toFixed(2) + '|' + climbK.toFixed(2); if (k !== drawnScreen) { drawnScreen = k; screen.userData.redraw(); } };
  // the clock: it's late
  b.print(RX1 - 3.6, 10, RZ0 + 1, 1.8, 1.8, (g, W, H) => {
    g.fillStyle = '#F4F1EA'; g.beginPath(); g.arc(W / 2, H / 2, W * .48, 0, 7); g.fill();
    g.strokeStyle = NAVY; g.lineWidth = W * .05; g.stroke();
    g.lineCap = 'round'; g.lineWidth = W * .06; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + W * .22 * Math.sin(3.1 / 12 * 6.283), H / 2 - H * .22 * Math.cos(3.1 / 12 * 6.283)); g.stroke();
    g.lineWidth = W * .035; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + W * .34 * Math.sin(.1 * 6.283), H / 2 - H * .34 * Math.cos(.1 * 6.283)); g.stroke();
  }, { face: 's', px: 64, glow: true });
  // whiteboard scribbles right of the screen
  b.print(RX1 - 3.9, 4, RZ0 + 1, 2.6, 4.2, (g, W, H) => {
    g.fillStyle = '#FBFBF8'; g.fillRect(0, 0, W, H); g.strokeStyle = '#2A5BD7'; g.lineWidth = W * .025; g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(W * .12, H * (.12 + i * .1)); g.lineTo(W * (.5 + (i % 3) * .14), H * (.12 + i * .1)); g.stroke(); }
    g.strokeStyle = MAG; g.beginPath(); g.arc(W * .5, H * .8, W * .22, 0, 7); g.stroke(); g.beginPath(); g.moveTo(W * .5, H * .8); g.lineTo(W * .72, H * .8); g.stroke();
  }, { face: 's', px: 64 });
  // the table, chairs, laptops, pizza, coffee
  const TX = -18, TZ = 12;
  for (const [dx, dz] of [[0, 0], [7, 0], [0, 2], [7, 2]]) b.brick(TX + dx, 1, TZ + dz, 1, 1, C.darkGray, { h: 4, studs: false });
  b.tiles(TX, 5, TZ, 8, 3, C.white);
  const chair = (x, z) => { b.brick(x, 1, z, 1, 1, C.darkGray, { h: 2, studs: false }); b.plate(x, 3, z, 1, 1, MAG, { studs: false }); };
  for (const [x, z] of [[TX + 1.6, TZ - 1.4], [TX + 4.6, TZ - 1.4], [TX - 1.6, TZ + 1], [TX + 8.6, TZ + 1]]) chair(x, z);
  const laptop = (x, z, face, glow = true) => {          // face: the side the user sits on
    b.tile(x - .7, 6, z - .5, 1.4, 1, C.darkGray, { studs: false });
    const sz = face === 'n' ? z - .55 : z + .45;
    if (face === 'n' || face === 's') {
      b.brick(x - .7, 6, sz, 1.4, .1, C.darkGray, { h: 2.4, studs: false });
      if (glow) b.print(x - .62, 6.1, face === 'n' ? sz - .01 : sz + .11, 1.24, .8, (g, W, H) => { g.fillStyle = '#BFE3FF'; g.fillRect(0, 0, W, H); g.fillStyle = '#2C6CD8'; g.fillRect(W * .08, H * .15, W * .5, H * .12); g.fillStyle = '#7FA7E8'; for (let i = 0; i < 3; i++) g.fillRect(W * .08, H * (.4 + i * .16), W * (.8 - i * .2), H * .07); }, { face, glow: true, px: 48 });
    } else {
      const sx = face === 'w' ? x - .75 : x + .65;
      b.brick(sx, 6, z - .7, .1, 1.4, C.darkGray, { h: 2.4, studs: false });
      if (glow) b.print(face === 'w' ? sx - .01 : sx + .11, 6.1, z - .62, 1.24, .8, (g, W, H) => { g.fillStyle = '#D9FFE8'; g.fillRect(0, 0, W, H); g.fillStyle = '#22A06B'; for (let i = 0; i < 4; i++) g.fillRect(W * (.1 + i * .2), H * (.85 - (i + 1) * .16), W * .12, H * (i + 1) * .16); }, { face, glow: true, px: 48 });
    }
  };
  laptop(TX + 2.1, TZ + .7, 'n'); laptop(TX + .9, TZ + 1.5, 'w'); laptop(TX + 7.1, TZ + 1.5, 'e');
  b.tile(TX + 4.4, 6, TZ + .2, 1.4, 1, C.darkGray, { studs: false }); b.tile(TX + 4.4, 6.3, TZ + .2, 1.4, 1, '#3A3E46', { studs: false });   // sleeper's closed laptop
  // pizza: one open box on the table, a stack on the floor
  b.tile(TX + 3, 6, TZ + 1.6, 2, 1.3, '#D9B98A', { studs: false });
  b.round(TX + 3.1, 6.3, TZ + 1.5, '#F2B33D', { d: 1.6, h: .4, studs: false });
  for (const [dx, dz] of [[.3, .2], [.9, .6], [.5, .9]]) b.round(TX + 3.1 + dx, 6.6, TZ + 1.5 + dz, C.red, { d: .35, h: .2, studs: false });
  b.brick(TX + 3, 6, TZ + 2.9, 2, .1, '#D9B98A', { h: 3, studs: false });
  for (let i = 0; i < (hi ? 4 : 2); i++) b.brick(RX1 - 4 + (i % 2) * .3, 1 + i, RZ1 - 3 + (i % 2) * .2, 2, 2, '#D9B98A', { h: 1, studs: false });
  b.round(TX + 6, 6, TZ + .3, C.white, { h: 2, studs: false }); b.round(TX + 1, 6, TZ + 2.2, C.white, { h: 2, studs: false }); b.round(TX + 5.3, 6, TZ + 2.2, '#C9A27A', { h: 2, studs: false });
  if (hi) { b.round(RX0 + 1.4, 1, RZ1 - 2.2, C.white, { d: 2, h: 3 }); b.leaf(RX0 + 2.4, 6, RZ1 - 1.2, 1.2, C.green); b.brick(RX1 - 2.5, 1, RZ0 + 2, 1.4, 1, C.darkGray, { h: 2, studs: false }); }

  const dummy = new THREE.Object3D(), tmpC = new THREE.Color();
  /* ---------------------------------------------------------------- additive light cones (no real lights) */
  const _up = new THREE.Vector3(0, -1, 0);
  const lightCone = (from, to, r, c, op) => {
    const len = from.distanceTo(to), g = new THREE.ConeGeometry(r, len, 20, 1, true); g.translate(0, -len / 2, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    m.position.copy(from); m.quaternion.setFromUnitVectors(_up, to.clone().sub(from).normalize()); m.frustumCulled = false; group.add(m); return m;
  };
  const pool = (r, c, op, x, y, z) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); group.add(m); return m; };

  /* ================================================================ rec corner: badminton court */
  const NETX = 15;
  const line = (x, z, l, w) => b.tile(x, 1, z, l, w, C.white, { studs: false });
  line(9, -21, 12, .2); line(9, -15.2, 12, .2); line(9, -21, .2, 6); line(20.8, -21, .2, 6);
  if (hi) { line(9, -18.1, 4, .2); line(17, -18.1, 3.8, .2); line(12.9, -21, .2, 6); line(16.9, -21, .2, 6); line(9.2, -20.6, 11.6, .12); line(9.2, -15.6, 11.6, .12); }
  for (const z of [-21.6, -15]) { b.round(NETX - .5, 1, z, C.white, { h: 10, studs: false }); b.round(NETX - .5, 11, z, C.white, { h: 1, studs: false }); }
  const net = b.print(NETX, 6.2, -21, 6.2, 1.65, (g, W, H) => {
    g.clearRect(0, 0, W, H); g.strokeStyle = 'rgba(20,24,30,.85)'; g.lineWidth = 1.5;
    for (let x = 0; x <= W; x += 8) { g.beginPath(); g.moveTo(x, H * .1); g.lineTo(x, H); g.stroke(); }
    for (let y = H * .1; y <= H; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.fillStyle = '#F4F4F4'; g.fillRect(0, 0, W, H * .12);
  }, { face: 'e', transparent: true, px: 64 });
  net.material.side = THREE.DoubleSide; net.material.depthWrite = false;
  // court lights: two poles with glowing heads and soft cones
  for (const [x, z, tx, tz] of [[8, -22.6, 12.5, -18.5], [22.4, -14, 17.5, -17.5]]) {
    b.brick(x, 0, z, .5, .5, C.darkGray, { h: 30, mat: 'metal', studs: false });
    b.brick(x - .5, 30, z - .3, 1.5, 1.1, C.darkGray, { h: 1, studs: false });
    b.brick(x - .4, 29.4, z - .2, 1.3, .9, '#FFF6DE', { h: .6, mat: 'glow', studs: false });
    lightCone(new THREE.Vector3(x + .25, 29.4 * PH, z + .25), new THREE.Vector3(tx, 0, tz), 4.2, '#FFF1D0', hi ? .045 : .06);
    pool(4.2, '#FFE9C0', .12, tx, PH + .02, tz);
  }
  // benches, kit bags, a shuttle tube, plants along the court side
  b.brick(6, 1, -20, 1, 4, C.reddishBrown, { h: 2, studs: false }); b.brick(6, 0, -20, 1, 1, C.darkGray, { h: 1, studs: false }); b.brick(6, 0, -17, 1, 1, C.darkGray, { h: 1, studs: false });
  if (hi) {
    b.brick(6.1, 3, -17, .8, .8, C.white, { h: 2, studs: false }); b.round(6.2, 3, -16.3, '#36AEBF', { d: .5, h: 2, mat: 'trans', studs: false });
    b.brick(5.8, 1, -15.4, 1.4, 1, MAG, { h: 2, studs: false });
    b.round(6.3, 3, -19.4, C.white, { d: .6, h: 4, studs: false });
    for (const x of [9, 12, 18, 21]) { b.round(x, 1, -23.6, C.white, { d: 2, h: 3, studs: false }); b.leaf(x + 1, 5, -22.6, 1.1, pick([C.green, C.darkGreen, C.brightGreen])); }
    sign(16, 30.5, -22.4, 4.5, 1.1, 'REC CORNER', { bg: NAVY, fg: '#FFD36B', glow: true, size: .6 });
    b.brick(16, 0, -22.6, .4, .3, C.darkGray, { h: 31, studs: false }); b.brick(20.1, 0, -22.6, .4, .3, C.darkGray, { h: 31, studs: false });
  }

  /* ================================================================ rec corner: pool table under a pergola */
  const BY = 5 * PH + .17;                                     // ball centre height on the cloth
  for (const [x, z] of [[9, -11.5], [17, -11.5]]) b.round(x, 1, z, '#8A5A34', { h: 18, studs: false });
  b.brick(8.6, 19, -11.5, 9.8, 1, '#8A5A34', { h: 1, studs: false });
  for (let x = 9; x <= 17; x += hi ? 1.5 : 3) b.brick(x, 20, -11.6, .5, 4.2, '#9C6B3F', { h: 1, studs: false });
  // string lights along the beams
  if (hi) for (let x = 9.2; x < 18; x += .9) for (const z of [-11.2]) b.round(x, 18, z, ['#FFD36B', '#FF8FB8', '#8FE3FF'][Math.round(x * 3) % 3], { d: .35, h: .6, mat: 'glow', studs: false });
  // the table
  for (const [x, z] of [[10, -10], [15.4, -10], [10, -7.6], [15.4, -7.6]]) b.brick(x, 1, z, .6, .6, '#5A3A22', { h: 3, studs: false });
  b.brick(10, 3, -10, 6, 3, '#6B3E22', { h: 1, studs: false });
  b.brick(10, 4, -10, 6, .4, '#7A4A2A', { h: 1.4, studs: false }); b.brick(10, 4, -7.4, 6, .4, '#7A4A2A', { h: 1.4, studs: false });
  b.brick(10, 4, -9.6, .4, 2.2, '#7A4A2A', { h: 1.4, studs: false }); b.brick(15.6, 4, -9.6, .4, 2.2, '#7A4A2A', { h: 1.4, studs: false });
  b.tile(10.4, 4, -9.6, 5.2, 2.2, '#1E7A4C', { studs: false });
  const POCK = [[10.55, -9.45], [13, -9.5], [15.45, -9.45], [10.55, -7.55], [13, -7.5], [15.45, -7.55]];
  for (const [x, z] of POCK) b.round(x - .22, 5, z - .22, C.black, { d: .44, h: .12, studs: false });
  // hanging lamp + its cone of light
  b.brick(12.95, 12, -8.6, .1, .1, C.black, { h: 8, studs: false }); b.brick(12.95, 20, -11, .1, 2.5, C.black, { h: .3, studs: false });
  b.brick(11.4, 11, -9.1, 3.2, 1, '#1F5A3A', { h: 1, studs: false });
  b.brick(11.5, 10.6, -9, 3, .8, '#FFE2A8', { h: .4, mat: 'glow', studs: false });
  lightCone(new THREE.Vector3(13, 10.6 * PH, -8.6), new THREE.Vector3(13, 2.05, -8.6), 2.6, '#FFE2A8', .07);
  pool(3.2, '#FFE2A8', .16, 13, 5 * PH + .02, -8.6);
  // balls (instanced: 0 cue, 1 the one that drops, the rest racked)
  const BALLC = ['#F4F2EA', '#F2C21B', '#C91A09', '#0A3463', '#7B2D8E', '#FE8A18', '#1E2226', '#237841'];
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(.17, 14, 10), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .15 }), BALLC.length);
  BALLC.forEach((c, i) => balls.setColorAt(i, tmpC.set(c))); balls.castShadow = true; group.add(balls);
  const setBall = (i, x, y, z, sc = 1) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(sc); dummy.updateMatrix(); balls.setMatrixAt(i, dummy.matrix); };
  const RACK = [[14.6, -8.2], [14.95, -8.0], [14.95, -8.4], [15.25, -7.85], [15.25, -8.2], [15.25, -8.55]];
  RACK.forEach(([x, z], i) => setBall(i + 2, x, BY, z));
  const C0 = new THREE.Vector3(11.4, BY, -8.3), PK = new THREE.Vector3(15.45, BY, -9.45);
  const DIR = PK.clone().sub(C0); const TOTAL = DIR.length(); DIR.normalize();
  const O0 = C0.clone().addScaledVector(DIR, 2.4), OBJ_RUN = TOTAL - 2.4, CUE_RUN = 2.4 - .36;
  const POOL_RY = Math.atan2(DIR.x, DIR.z);
  const cue = new THREE.Mesh(new THREE.CylinderGeometry(.045, .09, 1, 8), new THREE.MeshStandardMaterial({ color: '#C8A06A', roughness: .4 }));
  cue.castShadow = true; group.add(cue);
  const _tip = new THREE.Vector3(), _butt = new THREE.Vector3(), _ax = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0);
  const placeCue = pull => {
    _tip.copy(C0).addScaledVector(DIR, -(.2 + pull)); _tip.y = BY + .05;
    _butt.copy(_tip).addScaledVector(DIR, -3.9); _butt.y += .95;
    _ax.subVectors(_tip, _butt); const L = _ax.length(); _ax.normalize();
    cue.position.addVectors(_tip, _butt).multiplyScalar(.5); cue.quaternion.setFromUnitVectors(_Y, _ax); cue.scale.set(1, L, 1);
  };
  // small table + drinks by the pergola
  if (hi) { b.round(16.6, 1, -6.2, C.white, { d: 1, h: 5, studs: false }); b.round(16.75, 6, -6.05, '#FFB34D', { d: .5, h: 2, mat: 'trans', studs: false }); b.brick(8.2, 1, -11.2, .3, 1.6, '#C8A06A', { h: 9, studs: false }); }

  /* ================================================================ wall of wins (faces south) */
  const WZ = 5, WALLC = '#1B2B4A';
  b.fill(7, 0, WZ, 16, 18, 1, WALLC);
  b.tiles(7, 18, WZ, 16, 1, MAG);
  b.fill(7, 0, WZ + 1, 16, 3, 1, C.white); b.tiles(7, 3, WZ + 1, 16, 1, C.lightGray);   // plinth shelf for the trophies
  b.print(8, 15.6, WZ + 1, 14, .95, (g, W, H) => {
    g.fillStyle = WALLC; g.fillRect(0, 0, W, H); g.fillStyle = '#F4D27A'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, 'WALL OF FAME  ·  CASE COMPETITIONS', W / 2, H * .55, W * .9, H * .62, 800);
  }, { face: 's', px: 72 });
  const WINS = [
    ['Top 30', 'Tata Imagination Challenge 2026', 'National finalist'],
    ['Semi-finalist ×2', 'Flipkart WiRED 9 & 10', 'of 35,000+'],
    ['Top 13', 'TCPL Grow Beyond Better', 'of 14,000+'],
    ['Finalist', 'Case Consilium, BITS Goa', 'First in the semi-finals'],
    ['National semi-finalist', 'IDFC FIRST Bank FAME 6.0', 'Only BITSoM team to qualify'],
  ];
  const PLQ = [8.6, 11.8, 15, 18.2, 21.4];
  const plaqueDraw = ([a, bb, c]) => (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#FBF8F1'); gr.addColorStop(1, '#EFE7D6'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#C9A24A'; g.lineWidth = H * .03; g.strokeRect(H * .05, H * .05, W - H * .1, H - H * .1);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = MAG; fitText(g, a, W / 2, H * .32, W * .84, H * .2, 900);
    g.fillStyle = NAVY; fitText(g, bb, W / 2, H * .58, W * .84, H * .11, 700);
    if (c) { g.fillStyle = '#6B6F78'; fitText(g, c, W / 2, H * .77, W * .8, H * .1, 600); }
  };
  const winGlow = [], winBar = [];
  const glowMat = () => new THREE.MeshBasicMaterial({ color: '#FFE7B0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  WINS.forEach((w, i) => {
    const cx = PLQ[i];
    b.brick(cx - 1.5, 7.6, WZ + 1, 3, .15, C.gold, { h: 6.6, mat: 'metal', studs: false });
    b.print(cx - 1.4, 7.9, WZ + 1.15, 2.8, 2.2, plaqueDraw(w), { face: 's', px: 96 });
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(2.95, 2.5), glowMat()); gp.position.set(cx, 7.9 * PH + 1.1, WZ + 1.2); group.add(gp); winGlow.push(gp);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.4, .14, .3), new THREE.MeshBasicMaterial({ color: '#FFF2D0', toneMapped: false })); bar.position.set(cx, 14.4 * PH, WZ + 1.3); group.add(bar); winBar.push(bar);
    b.brick(cx - .1, 14.4, WZ + 1, .2, .3, C.darkGray, { h: 1, studs: false });
    // a trophy on the shelf under each plaque
    b.brick(cx - .5, 4, WZ + 1.1, 1, .8, C.black, { h: 1, studs: false });
    if (i === 0) { b.round(cx - .2, 5, WZ + 1.3, C.gold, { d: .4, h: 2, mat: 'metal', studs: false }); b.round(cx - .45, 7, WZ + 1.05, C.gold, { d: .9, h: 2.5, mat: 'metal', studs: false }); }
    else if (i === 1) { for (const dx of [-.35, .15]) b.round(cx + dx, 5, WZ + 1.3, C.silver, { d: .3, h: 3.5, mat: 'metal', studs: false }); }
    else if (i === 2) { b.round(cx - .15, 5, WZ + 1.35, C.gold, { d: .3, h: 3, mat: 'metal', studs: false }); b.cone(cx - .3, 8, WZ + 1.2, C.gold, { d: .6, h: 1.5, mat: 'metal' }); }
    else { b.brick(cx - .35, 5, WZ + 1.3, .7, .2, C.gold, { h: 3.5, mat: 'metal', studs: false }); }
  });
  if (hi) for (const x of [7.4, 22.1]) { b.round(x - .5, 0, WZ + 2, C.white, { d: 1, h: 3 }); b.leaf(x, 4.5, WZ + 2.5, .9, C.green); }

  /* ================================================================ wall of responsibilities (faces west) */
  const QX = 22;
  b.fill(QX, 0, 8, 1, 18, 16, C.white);
  b.tiles(QX, 18, 8, 1, 16, MAG);
  b.print(QX, 15.6, 9, 14, .95, (g, W, H) => {
    g.fillStyle = '#F2F3F2'; g.fillRect(0, 0, W, H); g.fillStyle = NAVY; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, 'RESPONSIBILITIES  ·  CLUBS & COMMITTEES', W / 2, H * .55, W * .9, H * .62, 800);
  }, { face: 'w', px: 72 });
  const ROLES = [
    ['Senior Member', 'Roar & Conclave', 'Sponsorship · SBI as title sponsor'],
    ['Ops & Logistics Head', 'All India Deans Conference', 'End-to-end event logistics'],
    ['Senior Member', 'Operations Committee', 'AI workflow · 48 hours saved weekly'],
    ['Senior member', 'PreQL, AI & Analytics Club', 'AI campaign tracker'],
  ];
  const RZC = [10, 14, 18, 22];
  const roleDraw = ([a, bb, c], col) => (g, W, H) => {
    g.fillStyle = NAVY; g.fillRect(0, 0, W, H); g.fillStyle = col; g.fillRect(0, 0, W, H * .08);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#FFFFFF'; fitText(g, a, W / 2, H * .3, W * .86, H * .17, 900);
    g.fillStyle = '#F4D27A'; fitText(g, bb, W / 2, H * .55, W * .86, H * .11, 700);
    g.fillStyle = '#C8D3EE'; fitText(g, c, W / 2, H * .78, W * .86, H * .095, 600);
  };
  const roleGlow = [], roleBar = [];
  ROLES.forEach((r, i) => {
    const cz = RZC[i];
    b.brick(QX - .15, 9.2, cz - 1.85, .15, 3.7, C.silver, { h: 6.6, mat: 'metal', studs: false });
    b.print(QX - .15, 9.5, cz - 1.7, 3.4, 2.2, roleDraw(r, [MAG, C.orange, C.teal, '#7B5EA7'][i]), { face: 'w', px: 96, glow: true });
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.5), glowMat()); gp.rotation.y = -Math.PI / 2; gp.position.set(QX - .2, 9.5 * PH + 1.1, cz); group.add(gp); roleGlow.push(gp);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(.3, .14, 2.4), new THREE.MeshBasicMaterial({ color: '#FFF2D0', toneMapped: false })); bar.position.set(QX - .3, 9.0 * PH, cz); group.add(bar); roleBar.push(bar);
  });
  // the vignettes, one in front of each board
  { // Roar & Conclave: a mini stage with a truss and a plain sponsor banner
    const z0 = 8.7;
    b.plate(18.7, 1, z0, 2.8, 2.6, C.black, { studs: false }); b.tile(18.7, 2, z0, 2.8, 2.6, '#2A2D33', { studs: false });
    for (const z of [z0 + .1, z0 + 2.3]) b.brick(20.9, 2, z, .2, .2, C.silver, { h: 6.5, mat: 'metal', studs: false });
    b.brick(20.9, 8.5, z0 + .1, .2, 2.4, C.silver, { h: .5, mat: 'metal', studs: false });
    b.print(20.85, 6.4, z0 + .25, 2.1, .75, (g, W, H) => { g.fillStyle = MAG; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'Title sponsor: SBI', W / 2, H * .55, W * .9, H * .55, 800); }, { face: 'w', glow: true, px: 96 });
    for (const z of [z0 + .2, z0 + 2]) b.brick(20.2, 2, z, .5, .4, C.black, { h: 3, studs: false });
    b.round(19.4, 2, z0 + 1.15, MAG, { d: .3, h: 3, studs: false });
  }
  { // Deans Conference: a mini podium and flags
    const z0 = 12.8;
    b.plate(18.7, 1, z0, 2.8, 2.4, NAVY, { studs: false });
    b.brick(19.6, 2, z0 + .9, .8, .6, '#7A3B1E', { h: 4, studs: false }); b.tile(19.5, 6, z0 + .8, 1, .8, '#7A3B1E', { studs: false });
    [C.blue, MAG, C.orange].forEach((c, k) => { const z = z0 + .3 + k * .9; b.brick(21.2, 2, z, .12, .12, C.silver, { h: 7, mat: 'metal', studs: false }); b.brick(21.25, 6.4, z + .12, .06, .7, c, { h: 2.2, studs: false }); });
  }
  { // Operations Committee: a desk, a laptop with a workflow
    const z0 = 16.8;
    b.brick(19, 1, z0 + .2, 1.6, 2.2, C.white, { h: 4, studs: false });
    b.tile(19.2, 5, z0 + .6, 1, 1.4, C.darkGray, { studs: false }); b.brick(20, 5, z0 + .6, .1, 1.4, C.darkGray, { h: 2.6, studs: false });
    b.print(19.99, 5.2, z0 + .65, 1.3, .9, (g, W, H) => { g.fillStyle = '#EAF4FF'; g.fillRect(0, 0, W, H); g.fillStyle = '#2C6CD8'; for (let k = 0; k < 3; k++) g.fillRect(W * (.06 + k * .33), H * .35, W * .22, H * .3); g.fillStyle = MAG; g.fillRect(W * .28, H * .48, W * .11, H * .05); g.fillRect(W * .61, H * .48, W * .11, H * .05); }, { face: 'w', glow: true, px: 96 });
    b.round(19.3, 5, z0 + 2.1, C.white, { d: .4, h: 1.5, studs: false });
  }
  { // PreQL: a small screen of charts on a stand
    const z0 = 20.8;
    b.brick(20.6, 1, z0 + 1, .3, .3, C.darkGray, { h: 4, studs: false }); b.plate(20.2, 1, z0 + .6, 1.1, 1.1, C.darkGray, { studs: false });
    b.brick(20.6, 5, z0, .15, 2.3, C.black, { h: 4, studs: false });
    b.print(20.58, 5.2, z0 + .1, 2.1, 1.4, (g, W, H) => { g.fillStyle = '#0E1530'; g.fillRect(0, 0, W, H); for (let k = 0; k < 5; k++) { g.fillStyle = k === 4 ? '#8CFF6A' : '#36AEBF'; const bh = H * (.2 + k * .13); g.fillRect(W * (.1 + k * .17), H * .88 - bh, W * .11, bh); } g.fillStyle = '#FFD36B'; g.textAlign = 'left'; g.textBaseline = 'top'; fitText(g, 'PreQL', W * .06, H * .05, W * .5, H * .16, 800); }, { face: 'w', glow: true, px: 96 });
  }
  if (hi) { b.brick(13, 1, 21, 4, 1, C.reddishBrown, { h: 1, studs: false }); b.brick(13, 0, 21, 1, 1, C.darkGray, { h: 1, studs: false }); b.brick(16, 0, 21, 1, 1, C.darkGray, { h: 1, studs: false }); for (const [x, z] of [[8, 9], [8, 21]]) { b.round(x, 1, z, C.white, { d: 2, h: 3, studs: false }); ctx.tree(b, x + 1, z + 1, 4, 'bush', 1, R); } }

  /* ================================================================ movable models */
  // auto-rickshaw (local: front at -x, 5 long, 3 wide, centred on its middle)
  const ar = ctx.assembly(), AY = '#F2CD37', AB = '#1E2226', AG = '#2E7D4F';
  ar.plate(-2.5, 1, -1.5, 5, 3, AB, { studs: false });
  ar.brick(-2.5, 2, -1.5, 1.2, 3, AB, { h: 6, studs: false });                       // front cowl
  ar.brick(-2.4, 8, -1.2, .3, 2.4, '#DDEFF5', { h: 6, mat: 'trans', studs: false });  // windscreen
  ar.brick(-1.3, 2, -1.5, 3.8, .3, AG, { h: 4, studs: false }); ar.brick(-1.3, 2, 1.2, 3.8, .3, AG, { h: 4, studs: false });
  ar.brick(.6, 2, -1.2, 1.8, 2.4, AB, { h: 3, studs: false }); ar.brick(2.1, 5, -1.2, .4, 2.4, AB, { h: 5, studs: false });   // rear seat
  ar.brick(-1, 2, -.5, 1, 1, AB, { h: 4, studs: false });                             // driver seat
  for (const [x, z] of [[-2.4, -1.4], [-2.4, 1.1], [2.2, -1.4], [2.2, 1.1]]) ar.brick(x, 6, z, .3, .3, AB, { h: 8, studs: false });
  ar.plates(-2.6, 14, -1.6, 5.2, 3.2, AY, { studs: false }); ar.tile(-2.6, 15, -1.6, 5.2, 3.2, AY, { studs: false });
  ar.brick(-2.6, 13, -1.6, 5.2, .2, AY, { h: 1, studs: false }); ar.brick(-2.6, 13, 1.4, 5.2, .2, AY, { h: 1, studs: false });
  ar.brick(-2.9, 3, -.3, .4, .6, '#FFF3C4', { h: 1.4, mat: 'glow', studs: false });
  ar.round(-2.6, -0.2, -.5, AB, { d: 1, h: 2.4, mat: 'rubber', studs: false });
  for (const z of [-1.9, 1.3]) ar.brick(1.2, -.2, z, 1.4, .6, AB, { h: 3, mat: 'rubber', studs: false });
  const rick = ar.finish(); rick.position.set(30, 0, 3.8); rick.rotation.y = 0; group.add(rick);
  // hero kit: backpack and rolling suitcase (follow Pratham)
  const kit = new THREE.Group(); group.add(kit);
  const KM = c => new THREE.MeshStandardMaterial({ color: c, roughness: .35 });
  const box = (w, h, d, c) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), KM(c));
  const backpack = box(1.1, 1.25, .5, '#2E5E4E'); backpack.position.set(0, 2.75, -.72); kit.add(backpack);
  const suitcase = new THREE.Group(); suitcase.position.set(1.35, 0, -.9); suitcase.rotation.x = -.32; kit.add(suitcase);
  { const s = box(.55, 1.6, 1.0, '#C2185B'); s.position.set(0, 1.0, 0); suitcase.add(s); const hb = box(.08, .9, .08, '#333'); hb.position.set(0, 2.2, .2); suitcase.add(hb); const hh = box(.1, .1, .5, '#333'); hh.position.set(0, 2.65, .2); suitcase.add(hh); const w = box(.5, .18, .18, '#111'); w.position.set(0, .15, -.4); suitcase.add(w); }
  // sleeping "Z z z" and confetti
  const zMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.font = '900 54px Inter, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('z', 32, 34); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })() });
  const zs = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.7, .7), zMat); group.add(m); return m; });
  const NCF = hi ? 200 : 80;
  const cf = new THREE.InstancedMesh(new THREE.BoxGeometry(.36, .05, .26), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, toneMapped: false }), NCF);
  const CFC = ['#FF3F9A', '#FFD23F', '#36D6FF', '#FFFFFF', '#FF8A1F', '#7CFF5A', '#DBAC34'];
  const CFP = [];
  for (let i = 0; i < NCF; i++) { cf.setColorAt(i, tmpC.set(CFC[i % CFC.length])); CFP.push({ ox: R() * 2 - 1, oz: R() * 2 - 1, ph: R(), sp: .7 + R() * .6, rs: 2 + R() * 5, sw: R() * 6 }); }
  cf.count = 0; cf.frustumCulled = false; group.add(cf);

  /* ================================================================ figures */
  const F = [];
  const fig = o => { const f = crowd.add(o); if (f) F.push(f); return f; };
  const FY = PH;
  const hero = ctx.hero({ x: 2, y: FY, z: 1, ry: Math.PI, pose: 'walk' }); if (hero) F.push(hero);
  const CASUAL = '#2F6FB0';
  const outfit = suit => {
    if (!hero) return; const c = tmpC.set(suit ? '#1E2226' : CASUAL);
    for (const p of ['torso', 'armL', 'armR']) { crowd.im[p].setColorAt(hero.i, c); crowd.im[p].instanceColor.needsUpdate = true; }
    const pc = tmpC.set(suit ? '#1E2226' : '#2B2F36'); for (const p of ['legL', 'legR', 'hips']) { crowd.im[p].setColorAt(hero.i, pc); crowd.im[p].instanceColor.needsUpdate = true; }
    hero.suit = suit ? '#F4F4F4' : null;
  };
  // shot 1: driver, runner, classmates on the steps
  const driver = fig({ x: 0, y: .3, z: 0, ry: -Math.PI / 2, pose: 'sit', shirt: '#C9B48A', pants: '#4A3B2A', hair: 'short', parent: rick });
  const runner = fig({ x: 20, y: FY, z: 2, ry: -Math.PI / 2, pose: 'run', shirt: C.yellow, pants: C.darkBlue, hair: 'short', speed: 1.1 });
  const steps = [];
  const STEP_Y = 3 * PH + .1 - .3, STEP2_Y = 6 * PH + .1 - .3;
  const SEATS = hi ? [[-15.2, -4.3, STEP_Y, 'type', C.white, 'long'], [-12.9, -6, STEP2_Y, 'sit', C.green, 'short'], [-5.3, -4.3, STEP_Y, 'sit', MAG, 'bun'], [-2.5, -6, STEP2_Y, 'type', C.azure, 'short']]
    : [[-5.3, -4.3, STEP_Y, 'sit', MAG, 'bun']];
  for (const [x, z, y, pose, shirt, hair] of SEATS) { const f = fig({ x, y, z, ry: 0, pose, shirt, hair, pants: pick([C.darkBlue, C.black, C.darkGray]) }); if (f) steps.push(f); }
  if (hi) {
    // laptops on laps and coffee cups beside the sitters
    for (const [x, z, y, pose] of SEATS) {
      const py = Math.round((y + .9) / PH);
      if (pose === 'type') { b.tile(x - .7, py, z + .9, 1.4, .9, C.darkGray, { studs: false }); b.brick(x - .7, py, z + 1.75, 1.4, .1, C.silver, { h: 2.2, studs: false, mat: 'metal' }); }
      b.round(x + .9, y > 2 ? 6 : 3, z + .2, pick([C.white, '#C9A27A']), { d: .6, h: 2, studs: false });
    }
  }
  // shot 2: three teammates (Pratham is the fourth)
  const SEAT_Y = 3 * PH + .1 + .3;
  const mateW = fig({ x: TX - 1.1, y: SEAT_Y, z: TZ + 1.5, ry: Math.PI / 2, pose: 'type', shirt: C.orange, hair: 'long', pants: C.darkBlue });
  const mateE = fig({ x: TX + 9.1, y: SEAT_Y, z: TZ + 1.5, ry: -Math.PI / 2, pose: 'talk', shirt: C.teal, hair: 'bun', pants: C.black });
  const sleeper = fig({ x: TX + 5.1, y: SEAT_Y - .55, z: TZ - .9, ry: 0, pose: 'sit', shirt: '#7B5EA7', hair: 'short', pants: C.darkGray });
  // shot 3: a friend at the pool table, two friends at badminton, someone resting on the bench
  const poolPal = fig({ x: 14.2, y: FY, z: -11, ry: .2, pose: 'idle', shirt: C.yellow, pants: C.darkBlue, hair: 'long' });
  const shuttlers = [
    fig({ x: 11.2, y: FY, z: -18, ry: Math.PI / 2, pose: 'wave', shirt: C.red, pants: C.white, hair: 'short', shoes: C.white }),
    fig({ x: 18.8, y: FY, z: -18, ry: -Math.PI / 2, pose: 'wave', shirt: C.azure, pants: C.black, hair: 'bun', shoes: C.white }),
  ];
  const benchSit = hi ? fig({ x: 6.6, y: 3 * PH - .25, z: -18.6, ry: Math.PI / 2, pose: 'sit', shirt: C.green, pants: C.darkGray, hair: 'short' }) : null;
  // rackets ride on the players; a shuttle flies between them
  const rackets = shuttlers.map(() => {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#2A2D33', roughness: .4 });
    const h = new THREE.Mesh(new THREE.BoxGeometry(.07, .7, .07), m); h.position.set(.92, 4.4, .58); g.add(h);
    const r = new THREE.Mesh(new THREE.TorusGeometry(.3, .035, 6, 16), m); r.scale.set(.8, 1, 1); r.position.set(.92, 5.05, .58); g.add(r);
    group.add(g); return g;
  });
  const shuttle = new THREE.Group();
  { const sk = new THREE.Mesh(new THREE.ConeGeometry(.16, .32, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#FFFFFF', side: THREE.DoubleSide, toneMapped: false })); sk.position.y = .16; shuttle.add(sk);
    const ck = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshStandardMaterial({ color: '#E8DCC0' })); ck.position.y = .33; shuttle.add(ck); }
  group.add(shuttle);
  // shot 4: a classmate reading the wall
  const reader = hi ? fig({ x: 9.6, y: FY, z: 9.4, ry: Math.PI, pose: 'idle', shirt: '#7B5EA7', pants: C.darkBlue, hair: 'bun' }) : null;
  // shot 5: the friend who comes over for a high five
  const buddy = fig({ x: 19, y: FY, z: 22, ry: Math.PI / 2, pose: 'walk', shirt: C.orange, pants: C.darkBlue, hair: 'short' });
  const looker = hi ? fig({ x: 12.4, y: FY, z: 22.6, ry: Math.PI / 2, pose: 'idle', shirt: C.teal, pants: C.black, hair: 'long' }) : null;

  /* ================================================================ beats */
  const beats = [
    { cam: { pos: [1.5, 5.8, 15], look: [-8, 5.2, -3], fov: 40, aperture: .0011 }, mood: 'morning', hold: 8,
      title: { kicker: 'BITS School of Management · Mumbai', big: 'Back to class.', small: 'MBA, 2025–27' } },
    { cam: { pos: [-9, 5.2, 31], look: [-14.5, 3.4, 12], fov: 36, aperture: .0013 }, mood: 'night', hold: 8,
      title: { big: 'One more slide.', small: 'Top 30 team · Tata Imagination Challenge finals' } },
    { cam: { pos: [19.5, 7.5, 1.5], look: [11.8, 3.4, -10], fov: 34, aperture: .0009, dolly: false }, mood: 'dusk', hold: 8,
      title: { big: 'New games.', small: 'Learning pool and badminton' } },
    { cam: { pos: [14.5, 10, 23], look: [15, 3.4, 6.5], fov: 32, aperture: .0009 }, mood: 'day', hold: 8,
      title: { big: 'The wall of wins.', small: 'Top 30 national finalist, Tata Imagination Challenge' } },
    { cam: { pos: [2, 7.5, 19], look: [16.6, 3.8, 13.6], fov: 32, aperture: .0009 }, mood: 'golden', hold: 8,
      title: { big: 'Trusted with the big jobs.', small: 'Sponsorship for Roar & Conclave · Ops head, Deans Conference' } },
  ];

  /* ================================================================ update */
  const HERO1 = [[-1.2, 1.9], [-2.5, -.6], [-7.5, -1.2], [-8.8, -3.2]];
  const seg1 = []; let len1 = 0;
  for (let i = 1; i < HERO1.length; i++) { const l = Math.hypot(HERO1[i][0] - HERO1[i - 1][0], HERO1[i][1] - HERO1[i - 1][1]); seg1.push(l); len1 += l; }
  const along = (P, segs, d) => { let i = 0; while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; } const A = P[i], B = P[i + 1], k = Math.min(1, d / segs[i]); return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, Math.atan2(B[0] - A[0], B[1] - A[1])]; };
  let mode = -1, lastMode = -2, played = {};
  const once = (k, fn) => { if (!played[k]) { played[k] = 1; fn(); } };
  function update(dt, t, s) {
    if (!s.here) return;
    if (s.beat >= 0) mode = s.beat;
    if (mode < 0) mode = 0;
    const S = s.beat >= 0 ? s.since : 30;
    const T = Math.floor(t * 12) / 12, ST = Math.floor(S * 12) / 12;
    if (mode !== lastMode) { lastMode = mode; played = {}; outfit(mode >= 3); }

    /* ---------------- shot 1: arrival */
    {
      const on = mode === 0, k = on ? ST : 30;
      // rickshaw: in from the east, stop, then off to the west
      let rx;
      if (k < 2.2) rx = lerp(30, -1, 1 - Math.pow(1 - k / 2.2, 2.2));
      else if (k < 3.6) rx = -1;
      else rx = -1 - Math.pow(Math.max(0, k - 3.6), 1.6) * 6;
      if (rx < -34) rx = -34;
      rick.position.x = rx; rick.position.y = k < 2.2 || k > 3.6 ? Math.abs(Math.sin(T * 9)) * .04 : 0;
      rick.visible = rx > -33;
      if (driver) { driver.x = -.5; driver.y = 2.1; driver.z = 0; driver.ry = -Math.PI / 2; }
      if (on && k > 3.6) once('horn', () => sfx && sfx.play('horn'));
      if (runner) {
        const u = on ? (ST * 1 + 0) % 6.5 : 6.4, px = 22 - u * 6.5;
        if (px > -2) { runner.x = px; runner.z = 2.4; runner.ry = -Math.PI / 2; runner.visible = true; }
        else { const v = Math.min(1, (-2 - px) / 7); runner.x = lerp(-2, -9, v); runner.z = lerp(2.4, -8, v); runner.ry = Math.atan2(-7, -10.4); runner.visible = v < .98; }
        runner.pose = 'run';
      }
      steps.forEach((f, i) => { if (i === (hi ? 2 : 0)) { const up = on && ST > 5.2; f.pose = up ? 'wave' : 'sit'; f.y = up ? STEP_Y + .3 : STEP_Y; f.ry = up ? .5 : 0; } });
    }
    /* ---------------- shot 2: the case room */
    {
      const on = mode === 1;
      flipK = on ? sm((ST - 3.4) / .45) : 0; climbK = on ? Math.floor(sm((ST - 3.9) / 1.6) * 6) / 6 : 0;
      redrawScreen();
      const jump = on && ST > 5.6;
      if (on && ST > 3.4) once('flip', () => sfx && sfx.play('click'));
      if (jump) once('cheer', () => { sfx && sfx.play('cheer'); sfx && sfx.play('chime'); });
      if (mateW) { mateW.pose = jump ? 'cheer' : 'type'; mateW.y = jump ? PH : SEAT_Y; mateW.x = jump ? TX - 1.6 : TX - 1.1; mateW.ry = jump ? .5 : Math.PI / 2; }
      if (mateE) { mateE.pose = jump ? 'cheer' : 'type'; mateE.y = jump ? PH : SEAT_Y; mateE.x = jump ? TX + 9.6 : TX + 9.1; mateE.ry = jump ? -.5 : -Math.PI / 2; }
      if (sleeper) { const awake = jump && ST > 6.0; sleeper.pose = awake ? 'cheer' : 'sit'; sleeper.y = awake ? PH : SEAT_Y - .55; sleeper.z = awake ? TZ - 1.6 : TZ - .9; }
      const zOn = on && !(jump && ST > 6.0);
      for (let i = 0; i < 3; i++) {
        const z = zs[i]; z.visible = zOn || !on;
        const u = ((t * .45 + i / 3) % 1);
        z.position.set(TX + 5.6 + u * 1.1 + Math.sin(u * 6) * .15, 5.4 + u * 2.4, TZ - .7); z.scale.setScalar(.5 + u * .7);
        z.material.opacity = 1;
      }
    }
    /* ---------------- shot 3: new games */
    {
      const on = mode === 2, loop = on ? Math.floor(ST / 6) : 0, k = on ? ST % 6 : 4.5;
      let pull = .35 + Math.sin(T * 5) * .05;
      if (k > 1.1 && k < 1.5) pull = lerp(.35, .95, (k - 1.1) / .4);
      else if (k >= 1.5 && k < 1.62) pull = lerp(.95, .02, (k - 1.5) / .12);
      else if (k >= 1.62) pull = Math.min(.35, .02 + Math.max(0, k - 2.4) * .3);
      placeCue(pull);
      const cd = k < 1.62 ? 0 : CUE_RUN * sm((k - 1.62) / .42);
      const od = k < 2.04 ? 0 : OBJ_RUN * clamp01((k - 2.04) / .75);
      const dr = k > 2.79 ? clamp01((k - 2.79) / .2) : 0;
      setBall(0, C0.x + DIR.x * cd, BY, C0.z + DIR.z * cd);
      setBall(1, O0.x + DIR.x * od, BY - dr * .45, O0.z + DIR.z * od, dr >= 1 ? .001 : 1);
      balls.instanceMatrix.needsUpdate = true;
      if (on && k > 1.62) once('strike' + loop, () => sfx && sfx.play('click'));
      if (on && k > 2.8) once('pot' + loop, () => sfx && sfx.play('snap'));
      const potted = k > 2.85 && k < 5.4;
      if (poolPal) { poolPal.pose = potted ? 'clap' : 'idle'; }
      // badminton rally
      const P = 1.25, u = (t % (2 * P)) / P, fw = u < 1, w = fw ? u : u - 1;
      const sx = fw ? lerp(12.3, 17.7, w) : lerp(17.7, 12.3, w), sy = 5.2 + 3.4 * 4 * w * (1 - w);
      shuttle.position.set(sx, sy, -18 + .55 + Math.sin(t * .9) * .4); shuttle.rotation.set(0, 0, (fw ? -1 : 1) * (Math.PI / 2 - (1 - 2 * w) * .9));
      shuttlers.forEach((f, i) => {
        if (!f) return; f.x = (i ? 18.8 : 11.2) + Math.sin(t * 1.7 + i * 2) * .5; f.z = -18 + Math.sin(t * 1.1 + i) * .35; f.pose = 'wave';
        rackets[i].position.set(f.x, f.y, f.z); rackets[i].rotation.y = f.ry;
      });
    }
    /* ---------------- shot 4: wall of wins */
    {
      const on = mode === 3;
      for (let i = 0; i < WINS.length; i++) {
        const lit = on ? clamp01((ST - (.8 + i * 1.1)) / .35) : 1;
        winGlow[i].material.opacity = .26 * lit; winBar[i].material.color.setScalar(.35 + lit * 2.2);
        if (on && lit > 0) once('win' + i, () => sfx && sfx.play('chime'));
      }
      if (reader) { reader.pose = on && ST > 5.6 ? 'clap' : 'idle'; reader.ry = on && ST > 5.6 ? 2.4 : Math.PI; }
    }
    /* ---------------- shot 5: wall of responsibilities */
    {
      const on = mode === 4;
      for (let i = 0; i < 4; i++) {
        const lit = on ? clamp01((ST - (.6 + i * 1.1)) / .35) : 1;
        roleGlow[i].material.opacity = .24 * lit; roleBar[i].material.color.setScalar(.35 + lit * 2.2);
        if (on && lit > 0) once('role' + i, () => sfx && sfx.play('chime'));
      }
      if (buddy) {
        const k = on ? ST : 0, u = on ? clamp01((k - 3.2) / 2.4) : 0;
        buddy.x = lerp(19, 15.4, u); buddy.z = lerp(22, 13.6, u); buddy.ry = u < 1 ? Math.atan2(15.4 - 19, 13.6 - 22) : -2.39;
        buddy.pose = !on ? 'idle' : u < 1 ? 'walk' : (k < 7.2 ? 'wave' : 'cheer');
        if (on && u >= 1) once('hi5', () => sfx && sfx.play('snap'));
      }
      if (looker) { looker.pose = on && ST > 5.6 ? 'clap' : 'idle'; looker.ry = .6; }
    }
    /* ---------------- Pratham */
    if (hero) {
      backpack.visible = suitcase.visible = mode === 0;
      hero.y = FY; hero.moving = false; hero.stand = false;
      if (mode === 0) {
        const k = ST;
        if (k < 2.5) { hero.visible = false; }
        else {
          hero.visible = true;
          const d = Math.min(len1, (k - 2.5) * 2.6);
          const [x, z, ry] = along(HERO1, seg1, d);
          hero.x = x; hero.z = z; hero.ry = ry; hero.pose = d < len1 ? 'walk' : 'idle';
          if (d >= len1) { hero.ry = k > 6.4 ? 1.3 : Math.PI; hero.pose = k > 6.6 ? 'wave' : 'idle'; }
        }
      } else if (mode === 1) {
        hero.visible = true; hero.x = TX + 2.1; hero.z = TZ - .9; hero.y = SEAT_Y; hero.ry = 0;
        const jump = ST > 5.6; hero.pose = jump ? 'cheer' : 'type';
        if (jump) { hero.y = PH; hero.z = TZ - 1.6; }
      } else if (mode === 2) {
        const k = ST % 6;
        hero.visible = true; hero.x = C0.x - DIR.x * 1.95; hero.z = C0.z - DIR.z * 1.95;
        const yay = k > 2.85 && k < 5.2;
        hero.ry = yay ? .3 : POOL_RY; hero.stand = true; hero.pose = yay ? 'cheer' : 'type';
        cue.visible = !yay;
      } else if (mode === 3) {
        const k = ST, u = clamp01((k - .3) / 5.6);
        hero.visible = true; hero.x = lerp(7.6, 20.4, u); hero.z = 8.6;
        hero.ry = u < 1 ? Math.PI / 2 : -.35; hero.pose = u < 1 ? 'walk' : (k > 7 ? 'wave' : 'idle');
      } else {
        const k = ST; hero.visible = true; hero.x = 14; hero.z = 12.1;
        if (k < 2.4) { hero.ry = -1.1; hero.pose = 'idle'; }
        else if (k < 5.4) { hero.ry = 1.1; hero.pose = 'point'; }
        else { hero.ry = .75; hero.pose = k < 7.2 ? 'wave' : 'cheer'; }
      }
      if (mode !== 2) cue.visible = true;
      kit.position.set(hero.x, hero.y, hero.z); kit.rotation.y = hero.ry; kit.visible = hero.visible;
    }

    /* ---------------- confetti: sticky notes in the case room, paper at the fest */
    let cOn = 0, ccx = 0, ccz = 0, sx = 0, szz = 0, top = 0, age = 0;
    if (mode === 1 && ST > 5.6) { cOn = 1; ccx = TX + 4; ccz = TZ + 1; sx = 6; szz = 3; top = 7.5; age = ST - 5.6; }
    if (cOn) {
      cf.count = NCF >> 1;
      for (let i = 0, n = cf.count; i < n; i++) {
        const P = CFP[i], y = top - (((age * 2.6 * P.sp) + P.ph * top) % top);
        dummy.position.set(ccx + P.ox * sx + Math.sin(age * 1.7 + P.sw) * .7, Math.max(.45, y), ccz + P.oz * szz + Math.cos(age * 1.3 + P.sw) * .5);
        dummy.rotation.set(age * P.rs, age * P.rs * .7 + P.sw, age * .9); dummy.scale.setScalar(1); dummy.updateMatrix(); cf.setMatrixAt(i, dummy.matrix);
      }
      cf.instanceMatrix.needsUpdate = true;
    } else cf.count = 0;
  }

  const clickables = [{ object: screen, onClick() { sfx && sfx.play('cheer'); } }];
  update(0, 0, { here: true, beat: 0, since: 30 });
  mode = -1; lastMode = -2;
  const pieces = b.stats().pieces - p0;
  console.log('[bitsom] pieces', pieces, 'figures', F.length);
  window.__bitsomStats = { pieces, figures: F.length };
  return { group, beats, update, clickables, onBeat(i) { played = {}; if (i >= 3) sfx && sfx.play('chime'); } };
}
