/* bitsom.js: BITS School of Management, Mumbai (MBA 2025–27). MBA life, told as four moments.
   Shot 1  morning  "Back to class."   An auto-rickshaw pulls up at the white-and-glass block; Pratham hops out with
                                       a backpack and a rolling suitcase; classmates on the entrance steps with laptops
                                       and coffee; one runs late for class.
   Shot 2  night    "One more slide."  A glass case room at 3 a.m.: four teammates, laptops glowing, sticky notes on the
                                       glass, pizza boxes, one asleep (Zzz). The screen flips from the deck to a
                                       leaderboard, our row climbs over the Top 30 line, everyone jumps up.
   Shot 3  night    "Fest night."      The Roar & Conclave stage: the drop hits, beams sweep, the crowd bounces, a plain
                                       sponsor board; Pratham side-stage with a headset gives a thumbs up.
   Shot 4  day      "Two days, no missed detail."  The Deans Conference hall: a car pulls up, a dean steps out,
                                       Pratham (earpiece) guides guests in; staff set chairs in perfect rows; a caterer
                                       wheels a trolley.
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
     fest stage      x 8..24,   z -22..-11 ; crowd floor x 9..24, z -10..0
     case room       x -22..-6, z 8..18   (glass box, open to the south)
     deans hall      x 6..23,   z 5..17   (pavilion, open west + south) ; driveway z 19..23, x 4..24
     promenade z 0..4 ; south gate path x 0..4 */
  const blocked = new Set();
  const block = (x0, z0, x1, z1) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) blocked.add(x + ',' + z); };
  block(-23, -23, 5, -7);
  block(8, -22, 24, -11);
  block(-16, -7, -12, -3); block(-6, -7, -2, -3);
  block(-22, 8, -6, 18);
  block(6, 5, 23, 17);
  const PLANTERS = low ? [[-20, -4]] : [[-20, -4], [-1, -5], [-23, 20]];
  for (const [x, z] of PLANTERS) block(x, z, x + 3, z + 3);

  /* ---------------------------------------------------------------- paving */
  const col = (x, z) => {
    if (z >= 19 && z < 24 && x >= 4) return z === 19 ? C.white : ASPH;                                                    // driveway
    if (z >= 0 && z < 4) return (z === 0 || z === 3) ? C.darkTan : SANDT;                                                   // promenade
    if (x >= 0 && x < 4 && z >= 4) return (x === 0 || x === 3) ? C.darkTan : SANDT;                                         // south gate path
    if (x >= -11 && x < -7 && z >= -7 && z < 0) return MAG;                                                                 // entrance carpet
    if (x >= 9 && z >= -10 && z < 0) return C.lightGray;                                                                    // crowd floor
    if (z === 17 || z === 18) return x >= 6 ? C.lightGray : ((Math.floor(x / 2) + Math.floor(z / 2)) % 2 ? WARM : C.white);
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
  // dashed centre line on the driveway
  if (hi) for (let x = 6; x < 24; x += 3) b.tile(x, 1, 21.4, 1.6, .25, C.white, { studs: false });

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
  for (const [x, z] of (hi ? [[-20, 4], [8.5, 3], [-3, 19], [-24, 17]] : [[8.5, 3]])) lamp(x, z);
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

  /* ================================================================ festival stage */
  b.fill(10, 0, -21, 12, 6, 10, C.black);
  b.tiles(10, 6, -21, 12, 10, '#2A2D33');
  b.fill(8, 0, -14, 2, 3, 3, C.darkGray); b.fill(9, 3, -14, 1, 3, 3, C.darkGray);
  b.fill(8, 0, -22, 16, 42, 1, C.black);
  // east wing: a small side-stage deck where the crew stands
  b.fill(22, 0, -11, 2, 6, 2, C.darkGray); b.tiles(22, 6, -11, 2, 2, '#2A2D33');
  for (const x of [10, 20]) {
    b.brick(x, 7, -20, 2, 2, C.black, { h: 12, studs: false }); b.tile(x, 19, -20, 2, 2, C.darkGray);
    b.print(x + .1, 7.4, -18, 1.8, 4.4, (g, W, H) => {
      g.fillStyle = '#141619'; g.fillRect(0, 0, W, H);
      for (const [cy, r] of [[.2, .16], [.52, .3], [.84, .16]]) { g.fillStyle = '#2C3036'; g.beginPath(); g.arc(W / 2, H * cy, W * r, 0, 7); g.fill(); g.fillStyle = '#0A0B0D'; g.beginPath(); g.arc(W / 2, H * cy, W * r * .45, 0, 7); g.fill(); }
    }, { face: 's' });
  }
  // mic stand and a keyboard on stage
  b.round(15.6, 7, -15.6, C.black, { h: 1, studs: false }); b.brick(15.95, 8, -15.25, .1, .1, C.silver, { h: 9, mat: 'metal', studs: false });
  if (hi) { b.brick(12, 7, -18, 3, 1, C.black, { h: 5, studs: false }); b.tile(12, 12, -18, 3, 1, C.white, { studs: false }); }
  const SIL = C.silver, trussY = 44;
  const tower = (x0, z0) => {
    for (let y = 0; y < trussY; y += 4) {
      for (const [dx, dz] of [[.1, .1], [1.6, .1], [.1, 1.6], [1.6, 1.6]]) b.brick(x0 + dx, y, z0 + dz, .3, .3, SIL, { h: 4, mat: 'metal', studs: false });
      b.brick(x0 + .1, y + 3.4, z0 + .1, 1.8, .3, SIL, { h: .6, mat: 'metal', studs: false }); b.brick(x0 + .1, y + 3.4, z0 + 1.6, 1.8, .3, SIL, { h: .6, mat: 'metal', studs: false });
      if (hi) { b.brick(x0 + .1, y + 1.4, z0 + .4, .3, 1.2, SIL, { h: .6, mat: 'metal', studs: false }); b.brick(x0 + 1.6, y + 1.4, z0 + .4, .3, 1.2, SIL, { h: .6, mat: 'metal', studs: false }); }
    }
    b.plate(x0 - .5, 0, z0 - .5, 3, 3, C.darkGray, { studs: false });
  };
  tower(8, -13); tower(22, -14);
  for (const [dy, dz] of [[0, .1], [0, 1.6], [3.4, .1], [3.4, 1.6]]) b.brick(8, trussY + dy, -13 + dz, 16, .3, SIL, { h: .6, mat: 'metal', studs: false });
  for (let x = 8.1; x < 24; x += 1.5) { b.brick(x, trussY, -12.9, .3, 1.8, SIL, { h: .6, mat: 'metal', studs: false }); if (hi) b.brick(x, trussY + .6, -12.75, .3, .3, SIL, { h: 2.8, mat: 'metal', studs: false }); }
  b.print(10, 37.4, -11, 12, 2.6, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#E8336F'); gr.addColorStop(.55, '#C2185B'); gr.addColorStop(1, '#FF7A1A'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(W * (i / 9), H); g.lineTo(W * (i / 9 + .06), 0); g.lineTo(W * (i / 9 + .09), 0); g.lineTo(W * (i / 9 + .03), H); g.fill(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = H * .05; g.shadowOffsetY = H * .02;
    fitText(g, 'Roar & Conclave', W / 2, H * .44, W * .9, H * .58, 900);
    g.shadowBlur = 0; g.shadowOffsetY = 0; g.fillStyle = '#FFE3A3';
    fitText(g, 'CULTURAL FEST  ·  CXO SUMMIT', W / 2, H * .84, W * .7, H * .14, 800);
  }, { face: 's', px: 80, glow: true });
  b.brick(10, 43.9, -11.2, 12, .2, C.black, { h: .5, studs: false });
  for (const [x, t] of [[8.1, 'ROAR'], [22.1, 'CONCLAVE']]) b.print(x, 12, x < 10 ? -10.9 : -11.9, 1.8, 8.5, (g, W, H) => {
    g.fillStyle = x < 10 ? MAG : '#1B2B5E'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = t.length; for (let i = 0; i < n; i++) { g.font = `900 ${Math.min(W * .7, H / n * .8)}px ${FONT}`; g.fillText(t[i], W / 2, H * (i + .55) / n); }
  }, { face: 's', px: 60 });
  for (let y = 4; y < 42; y += 6) { b.brick(8.8, y, -11.25, .4, .25, '#FF4FA3', { h: 1, mat: 'glow', studs: false }); b.brick(22.8, y, -12.25, .4, .25, '#47D7FF', { h: 1, mat: 'glow', studs: false }); }
  for (let x = 8.5; x < 24; x += 2) b.brick(x, 41, -21.1, 1, .2, ['#FF4FA3', '#FFD23F', '#47D7FF', '#8CFF6A'][Math.round(x) % 4], { h: 1, mat: 'glow', studs: false });
  if (hi) {
    for (let x = 10; x <= 22; x += 2) b.brick(x, 1, -10, .3, .3, SIL, { h: 6, mat: 'metal', studs: false });
    b.brick(10, 6, -10, 12.3, .3, SIL, { h: .6, mat: 'metal', studs: false }); b.brick(10, 3.5, -10, 12.3, .3, SIL, { h: .5, mat: 'metal', studs: false });
    b.fill(19, 1, 1, 4, 3, 2, C.black); b.tiles(19, 4, 1, 4, 2, C.darkGray);
    b.print(19.2, 4.2, 1.2, 3.6, 1.6, (g, W, H) => { g.fillStyle = '#16181c'; g.fillRect(0, 0, W, H); for (let i = 0; i < 12; i++) { g.fillStyle = ['#ff4fa3', '#ffd23f', '#47d7ff'][i % 3]; g.fillRect(W * (.05 + i * .075), H * (.2 + (i * 37 % 50) / 100), W * .04, H * .12); } }, { face: 'top', glow: true });
  }
  // the sponsor board: plain type, on the back wall
  b.print(11, 16, -21, 10, 6.2, (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#120A1E'); bg.addColorStop(1, '#2A0D24'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(214,51,108,.6)'; g.lineWidth = H * .015; g.strokeRect(H * .03, H * .03, W - H * .06, H - H * .06);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#F7B6CF'; fitText(g, 'ROAR & CONCLAVE', W / 2, H * .17, W * .7, H * .09, 800);
    g.fillStyle = '#C9B8D8'; fitText(g, 'TITLE SPONSOR', W / 2, H * .36, W * .6, H * .07, 700);
    g.fillStyle = '#ffffff'; g.shadowColor = '#FF4FA3'; g.shadowBlur = H * .04; fitText(g, 'SBI', W / 2, H * .6, W * .6, H * .3, 900); g.shadowBlur = 0;
    g.fillStyle = '#FF4FA3'; g.fillRect(W * .2, H * .8, W * .6, H * .012);
  }, { face: 's', glow: true, px: 80 });

  // flashing lights (instanced, coloured per frame)
  const LCOL = ['#FF3F9A', '#FFD23F', '#36D6FF', '#9B5CFF', '#FF8A1F', '#7CFF5A'].map(c => new THREE.Color(c));
  const lights = [];
  for (let i = 0; i < 7; i++) lights.push({ x: 10.8 + i * 1.73, y: trussY * PH - .55, z: -12, kind: 0 });
  for (let i = 0; i < 6; i++) lights.push({ x: 11 + i * 2, y: 7 * PH + .3, z: -11.6, kind: 1 });
  for (let i = 0; i < 4; i++) lights.push({ x: i < 2 ? 9 : 23, y: (10 + (i % 2) * 14) * PH, z: i < 2 ? -11 : -12, kind: 2 });
  const NL = lights.length;
  const lightIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.38, .3, .7, 12), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NL);
  const housing = new THREE.InstancedMesh(new THREE.CylinderGeometry(.46, .46, .5, 12), new THREE.MeshStandardMaterial({ color: '#16181c', roughness: .4, metalness: .5 }), NL);
  const dummy = new THREE.Object3D(), tmpC = new THREE.Color();
  lights.forEach((L, i) => {
    dummy.position.set(L.x, L.y, L.z); dummy.rotation.set(L.kind === 1 ? -.5 : L.kind === 0 ? .4 : 0, 0, L.kind === 2 ? (L.x < 15 ? -1.2 : 1.2) : 0); dummy.updateMatrix();
    lightIM.setMatrixAt(i, dummy.matrix); lightIM.setColorAt(i, LCOL[i % LCOL.length]);
    dummy.position.y += L.kind === 1 ? -.35 : .3; dummy.updateMatrix(); housing.setMatrixAt(i, dummy.matrix);
  });
  housing.castShadow = true; group.add(lightIM, housing);
  const beamGeo = new THREE.ConeGeometry(2.2, 17, 20, 1, true); beamGeo.translate(0, -8.5, 0);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: hi ? .035 : .06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const NB = 7, beamIM = new THREE.InstancedMesh(beamGeo, beamMat, NB); beamIM.frustumCulled = false; group.add(beamIM);
  // a follow-spot that finds Pratham side-stage
  const spot = new THREE.Mesh(new THREE.ConeGeometry(1.6, 12, 20, 1, true).translate(0, -6, 0), new THREE.MeshBasicMaterial({ color: '#FFE9C0', transparent: true, opacity: .04, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  spot.position.set(20.4, 7 * PH + 12.4, -12.1); spot.visible = false; group.add(spot);
  const spotDisc = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20), new THREE.MeshBasicMaterial({ color: '#FFE9C0', transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  spotDisc.rotation.x = -Math.PI / 2; spotDisc.position.set(20.4, 7 * PH + .03, -12.1); spotDisc.visible = false; group.add(spotDisc);
  // concert lighting (real lights, only lit during the fest shot): a warm wash on stage + a soft front light on the crowd
  const wash = new THREE.SpotLight('#FFC98A', 0, 40, .62, .7, 1.6); wash.position.set(14, 20, -3); wash.target.position.set(17, 2.8, -14);
  const crowdLight = new THREE.PointLight('#FFB7D8', 0, 18, 1.6); crowdLight.position.set(13, 7.5, 1.5);
  group.add(wash, wash.target, crowdLight);
  const NLED = 24;
  const ledIM = new THREE.InstancedMesh(new THREE.BoxGeometry(.42, .22, .08), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NLED);
  for (let i = 0; i < NLED; i++) { dummy.position.set(10.25 + i * .5, 4 * PH, -10.95); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); ledIM.setMatrixAt(i, dummy.matrix); ledIM.setColorAt(i, LCOL[0]); }
  group.add(ledIM);

  /* ================================================================ deans hall (pavilion) */
  const HX0 = 6, HX1 = 23, HZ0 = 5, HZ1 = 17;
  b.plates(HX0, 0, HZ0, HX1 - HX0, HZ1 - HZ0, C.lightGray, { studs: false });
  b.tiles(HX0, 1, HZ0, HX1 - HX0, HZ1 - HZ0, '#C9C2B4');
  b.tiles(HX0 + 3, 1, HZ0 + 3, 2, HZ1 - HZ0 - 3, '#8C2440');                                 // aisle runner (west)
  b.wall(HX0, 1, HZ0, HX1 - HX0, 'x', 6, [C.white, C.white, C.white, C.white, C.white, NAVY]);
  // east wall: glass
  b.brick(HX1 - 1, 1, HZ0 + 1, 1, HZ1 - HZ0 - 1, C.darkGray, { h: 1, studs: false });
  b.brick(HX1 - .65, 2, HZ0 + 1, .3, HZ1 - HZ0 - 1, C.tLightBlue, { h: 17, mat: 'trans', studs: false });
  for (let z = HZ0 + 1; z < HZ1; z += 4) b.brick(HX1 - .7, 2, z, .4, .3, C.darkGray, { h: 17, studs: false });
  for (const [x, z] of [[HX0, HZ1 - 1], [HX1 - 1, HZ1 - 1], [HX0, HZ0 + 5]]) b.round(x, 2, z, C.white, { h: 17, studs: false });
  b.plates(HX0, 19, HZ0, HX1 - HX0, HZ1 - HZ0, C.white);
  if (hi) b.tiles(HX0, 20, HZ0, HX1 - HX0, HZ1 - HZ0, C.lightGray);
  b.brick(HX0, 17, HZ1 - 1, HX1 - HX0, 1, NAVY, { h: 2, studs: false });
  b.print(HX0 + 1, 17.1, HZ1, HX1 - HX0 - 2, .75, (g, W, H) => {
    g.fillStyle = NAVY; g.fillRect(0, 0, W, H); g.fillStyle = '#F4D27A'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, 'ALL INDIA DEANS CONFERENCE', W / 2, H * .55, W * .9, H * .7, 800);
  }, { face: 's', px: 80 });
  // the stage end: riser, lectern, backdrop, flags
  b.fill(HX0 + 3, 1, HZ0 + 1, 11, 2, 2, C.darkGray); b.tiles(HX0 + 3, 3, HZ0 + 1, 11, 2, NAVY);
  b.brick(HX0 + 8, 3, HZ0 + 1.5, 1.4, 1, C.reddishBrown, { h: 6, studs: false }); b.tile(HX0 + 8, 9, HZ0 + 1.5, 1.4, 1, C.reddishBrown);
  b.print(HX0 + 3.5, 5, HZ0 + 1, 10, 4.2, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#14213D'); gr.addColorStop(1, '#2B3C66'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#F4D27A'; g.fillRect(W * .06, H * .64, W * .88, H * .015);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
    fitText(g, 'All India Deans Conference', W / 2, H * .38, W * .86, H * .17, 800);
    g.fillStyle = '#C8D3EE'; fitText(g, 'BITS School of Management · Mumbai', W / 2, H * .8, W * .7, H * .08, 600);
  }, { face: 's', px: 72 });
  const FL = [C.blue, MAG, C.orange, C.green, C.darkRed, C.teal];
  FL.forEach((c, i) => {
    const x = HX0 + 2 + i * 2.6, z = 15.9;
    b.brick(x + .15, 21, z + .15, .2, .2, C.silver, { h: 9, mat: 'metal', studs: false });
    b.brick(x + .35, 25, z + .2, 1.6, .08, c, { h: 4.5, studs: false });
  });
  // chairs set out in rows (instanced, appear one by one)
  const CH_X = [9, 11, 13, 15, 17, 19], CH_Z = [9, 11, 13, 15];
  const chA = ctx.assembly();
  chA.brick(-.4, 0, -.4, .8, .8, C.darkGray, { h: 2.6, studs: false, mat: 'metal' });
  chA.brick(-.5, 2.6, -.5, 1, 1, MAG, { h: 1, studs: false });
  chA.brick(-.5, 3.6, .3, 1, .22, MAG, { h: 3.5, studs: false });
  const chG = chA.finish();
  const chairIMs = [];
  chG.children.forEach(m => { const im = new THREE.InstancedMesh(m.geometry, m.material, CH_X.length * CH_Z.length); im.castShadow = true; im.receiveShadow = true; chairIMs.push(im); group.add(im); });
  const NCH = CH_X.length * CH_Z.length;
  const setChair = (i, y, sc) => { const x = CH_X[i % CH_X.length] + .5, z = CH_Z[Math.floor(i / CH_X.length)] + .5; dummy.position.set(x, 2 * PH + y, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(sc); dummy.updateMatrix(); for (const im of chairIMs) im.setMatrixAt(i, dummy.matrix); };
  for (let i = 0; i < NCH; i++) setChair(i, 0, 1);
  // water and notepads on the front row tables? keep it clean: a side table with water bottles
  if (hi) { b.brick(HX0 + 1, 2, HZ0 + 4, 1, 4, C.white, { h: 4, studs: false }); for (let i = 0; i < 4; i++) b.round(HX0 + 1.2, 6, HZ0 + 4.2 + i, '#AEEFEC', { d: .6, h: 2, mat: 'trans', studs: false }); }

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
  // sedan for the deans (local: front at -x)
  const sd = ctx.assembly(), SB = '#202A3A';
  sd.brick(-3, 1, -1.5, 6, 3, SB, { h: 3, studs: false });
  sd.brick(-1.6, 4, -1.4, 3.4, 2.8, '#3A4B60', { h: 3, mat: 'trans', studs: false });
  sd.plates(-1.6, 7, -1.5, 3.4, 3, SB, { studs: false });
  sd.tile(-3, 4, -1.5, 1.4, 3, SB, { studs: false }); sd.tile(1.8, 4, -1.5, 1.2, 3, SB, { studs: false });
  for (const z of [-1.3, .7]) { sd.brick(-3.05, 2.5, z, .1, .6, '#FFF6D8', { h: 1, mat: 'glow', studs: false }); sd.brick(2.95, 2.5, z, .1, .6, C.red, { h: 1, studs: false }); }
  for (const [x, z] of [[-2.3, -1.7], [-2.3, 1.2], [1.1, -1.7], [1.1, 1.2]]) sd.brick(x, 0, z, 1.2, .5, AB, { h: 3, mat: 'rubber', studs: false });
  sd.brick(-3.1, 1.2, -1.5, .2, 3, C.silver, { h: 1, mat: 'metal', studs: false });
  const car = sd.finish(); car.position.set(30, 0, 21.4); group.add(car);
  // the catering trolley
  const tr = ctx.assembly();
  tr.plate(-1, 2, -.6, 2, 1.2, C.silver, { studs: false, mat: 'metal' }); tr.plate(-1, 6, -.6, 2, 1.2, C.silver, { studs: false, mat: 'metal' });
  for (const [x, z] of [[-1, -.6], [.8, -.6], [-1, .4], [.8, .4]]) tr.brick(x, .5, z, .2, .2, C.silver, { h: 6.5, mat: 'metal', studs: false });
  for (let i = 0; i < 4; i++) tr.round(-.9 + i * .45, 7, -.3, C.white, { d: .4, h: 1, studs: false });
  tr.round(-.5, 3, -.4, C.silver, { d: .8, h: 2, mat: 'metal', studs: false }); tr.round(.3, 3, -.2, C.white, { d: .6, h: 2, studs: false });
  const trolley = tr.finish(); group.add(trolley);
  // hero kit: backpack, rolling suitcase, headset, earpiece, thumb (follows Pratham)
  const kit = new THREE.Group(); group.add(kit);
  const KM = c => new THREE.MeshStandardMaterial({ color: c, roughness: .35 });
  const box = (w, h, d, c) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), KM(c));
  const backpack = box(1.1, 1.25, .5, '#2E5E4E'); backpack.position.set(0, 2.75, -.72); kit.add(backpack);
  const suitcase = new THREE.Group(); suitcase.position.set(1.35, 0, -.9); suitcase.rotation.x = -.32; kit.add(suitcase);
  { const s = box(.55, 1.6, 1.0, '#C2185B'); s.position.set(0, 1.0, 0); suitcase.add(s); const hb = box(.08, .9, .08, '#333'); hb.position.set(0, 2.2, .2); suitcase.add(hb); const hh = box(.1, .1, .5, '#333'); hh.position.set(0, 2.65, .2); suitcase.add(hh); const w = box(.5, .18, .18, '#111'); w.position.set(0, .15, -.4); suitcase.add(w); }
  const headset = new THREE.Group(); kit.add(headset);
  { const band = new THREE.Mesh(new THREE.TorusGeometry(.66, .06, 6, 16, Math.PI), KM('#16181c')); band.position.set(0, 4.15, -.05); headset.add(band);
    for (const x of [-.68, .68]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .14, 12), KM('#16181c')); cup.rotation.z = Math.PI / 2; cup.position.set(x, 4.12, -.05); headset.add(cup); }
    const boom = box(.05, .05, .62, '#16181c'); boom.position.set(-.55, 3.95, .28); boom.rotation.y = -.55; headset.add(boom);
    const mic = new THREE.Mesh(new THREE.SphereGeometry(.08, 8, 6), KM('#16181c')); mic.position.set(-.38, 3.93, .55); headset.add(mic); }
  const earpiece = new THREE.Group(); kit.add(earpiece);
  { const e = new THREE.Mesh(new THREE.SphereGeometry(.1, 8, 6), KM('#E8E8E8')); e.position.set(.62, 4.05, .05); earpiece.add(e);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .9, 5), KM('#E8E8E8')); w.position.set(.6, 3.6, -.15); w.rotation.x = .3; earpiece.add(w); }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(.08, .2, 3, 6), KM('#A0522D')); thumb.position.set(.95, 3.48, 1.12); kit.add(thumb);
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
  const FY = PH, STAGE_Y = 7 * PH;
  const hero = ctx.hero({ x: 2, y: FY, z: 1, ry: Math.PI, pose: 'walk' }); if (hero) F.push(hero);
  const CASUAL = '#2F6FB0';
  const outfit = suit => {
    if (!hero) return; const c = tmpC.set(suit ? '#1E2226' : CASUAL);
    for (const p of ['torso', 'armL', 'armR']) { crowd.im[p].setColorAt(hero.i, c); crowd.im[p].instanceColor.needsUpdate = true; }
    const pc = tmpC.set(suit ? '#1E2226' : '#2B2F36'); for (const p of ['legL', 'legR', 'hips']) { crowd.im[p].setColorAt(hero.i, pc); crowd.im[p].instanceColor.needsUpdate = true; }
    hero.suit = suit ? '#FE8A18' : null;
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
  // shot 3: performer and the crowd
  const singer = fig({ x: 16, y: STAGE_Y, z: -16.6, ry: .15, pose: 'cheer', shirt: '#FF4FA3', pants: C.black, hair: 'long' });
  const crowdF = [];
  const NCR = low ? 2 : 8;
  for (let i = 0; i < NCR; i++) {
    const row = i % 3, x = 11 + (i * 3.7) % 11 + row * .8, z = -8.4 + row * 2.3 + (i % 2) * .4;
    const f = fig({ x, y: FY, z, ry: Math.PI + (R() - .5) * .6, pose: 'cheer', speed: .9 + R() * .3, phase: R() * 10 });
    if (f) crowdF.push(f);
  }
  // shot 4: deans, staff, caterer
  const dean = fig({ x: 14, y: FY, z: 23, ry: Math.PI, pose: 'walk', shirt: '#2B3C66', pants: '#2B3C66', suit: '#8C2440', hair: 'short', hairColor: '#B8B8B8', skin: '#F1C27D' });
  const dean2 = hi ? fig({ x: 10, y: 2 * PH, z: 12, ry: Math.PI, pose: 'walk', shirt: '#4A4A4A', pants: '#4A4A4A', suit: '#2B6CB0', hair: 'bun', hairColor: '#C8C8C8', skin: '#8D5524' }) : null;
  const staff = [fig({ x: 9, y: 2 * PH, z: 9, ry: Math.PI / 2, pose: 'carry', shirt: C.white, pants: C.black, hair: 'short' }), hi ? fig({ x: 9, y: 2 * PH, z: 11, ry: Math.PI / 2, pose: 'carry', shirt: C.white, pants: C.black, hair: 'long' }) : null];
  const caterer = hi ? fig({ x: 21, y: 2 * PH, z: 8, ry: 0, pose: 'carry', shirt: C.white, pants: C.darkGray, hair: 'cap', hatColor: C.white }) : null;

  /* ================================================================ beats */
  const beats = [
    { cam: { pos: [1.5, 5.8, 15], look: [-8, 5.2, -3], fov: 40, aperture: .0011 }, mood: 'morning', hold: 8,
      title: { kicker: 'BITS School of Management · Mumbai', big: 'Back to class.', small: 'MBA, 2025–27' } },
    { cam: { pos: [-9, 5.2, 31], look: [-14.5, 3.4, 12], fov: 36, aperture: .0013 }, mood: 'night', hold: 8,
      title: { big: 'One more slide.', small: 'Top 30 team · Tata Imagination Challenge finals' } },
    { cam: { pos: [8, 6, 1], look: [17, 5.8, -13], fov: 38, aperture: .0006 }, mood: 'night', hold: 7.5,
      title: { big: 'Fest night.', small: '₹12 L in sponsorship, SBI as title sponsor' } },
    { cam: { pos: [-7, 9, 35], look: [14, 3.5, 12], fov: 34, aperture: .0009, dolly: false }, mood: 'day', hold: 8,
      title: { big: 'Two days, no missed detail.', small: 'Ops & Logistics Head · All India Deans Conference' } },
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
    if (mode !== lastMode) { lastMode = mode; played = {}; outfit(mode >= 2); }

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
    /* ---------------- shot 3: fest night */
    const live = mode === 2, drop = live && ST > 1.0;
    wash.intensity = live ? (drop ? 260 : 170) : 0; crowdLight.intensity = live ? (drop ? 70 + Math.sin(T * 6) * 15 : 40) : 0;
    {
      const beat8 = Math.floor(t * (drop ? 6 : 1.5));
      for (let i = 0; i < NL; i++) {
        const L = lights[i], c = LCOL[(i + beat8) % LCOL.length];
        const on = drop ? (((i * 7 + beat8) % 3) ? 1 : .15) : .4;
        tmpC.copy(c).multiplyScalar(on * 2.4); lightIM.setColorAt(i, tmpC);
        if (L.kind === 0 && i < NB) {
          const sw = drop ? Math.sin(t * 1.6 + i * .9) * .55 : Math.sin(t * .4 + i) * .2;
          dummy.position.set(L.x, L.y - .2, L.z); dummy.rotation.set(-(drop ? .45 + Math.sin(t * 1.1 + i) * .18 : .2), 0, sw); dummy.scale.setScalar(1); dummy.updateMatrix();
          beamIM.setMatrixAt(i, dummy.matrix); tmpC.copy(c).multiplyScalar(on * (drop ? 1 : .3)); beamIM.setColorAt(i, tmpC);
        }
      }
      lightIM.instanceColor.needsUpdate = true; beamIM.instanceMatrix.needsUpdate = true; if (beamIM.instanceColor) beamIM.instanceColor.needsUpdate = true;
      for (let i = 0; i < NLED; i++) { const k = drop ? ((i + beat8 * 2) % 6 < 3 ? 2.6 : .25) : .6; tmpC.copy(LCOL[Math.floor(i / 4 + beat8 * .5) % LCOL.length]).multiplyScalar(k); ledIM.setColorAt(i, tmpC); }
      ledIM.instanceColor.needsUpdate = true;
      if (live && ST > 1.0) once('drop', () => { sfx && sfx.play('cheer'); });
      crowdF.forEach((f, i) => { f.pose = drop || !live ? ((i + Math.floor(T * 1.4)) % 4 ? 'cheer' : 'clap') : 'idle'; });
      if (singer) { singer.pose = drop ? (Math.floor(T * .8) % 2 ? 'cheer' : 'point') : 'idle'; singer.ry = .15 + Math.sin(T * .7) * .3; }
    }
    /* ---------------- shot 4: deans conference */
    {
      const on = mode === 3, k = on ? ST : 30;
      // chairs drop into place, row by row (stop-motion)
      for (let i = 0; i < NCH; i++) {
        const t0 = .3 + i * .2, u = clamp01((k - t0) / .25);
        setChair(i, u <= 0 ? 0 : (1 - u) * 1.2, u <= 0 ? .001 : 1);
      }
      for (const im of chairIMs) im.instanceMatrix.needsUpdate = true;
      staff.forEach((f, j) => {
        if (!f) return;
        const i = Math.min(NCH - 1, Math.max(0, Math.floor((k - .3) / .2) + j * 0)), row = Math.floor(i / CH_X.length);
        const done = k > .3 + NCH * .2 + .3;
        if (done) { f.x = j ? 20.5 : 7.4; f.z = j ? 13 : 9.6; f.ry = j ? -Math.PI / 2 : Math.PI / 2; f.pose = j ? 'idle' : 'clap'; return; }
        const cx = CH_X[i % CH_X.length] + .5 + 1.2;
        f.x = cx + (j ? 0 : -1.6); f.z = CH_Z[row] + (j ? -.9 : 1.6); f.ry = j ? Math.PI / 2 : Math.PI / 2; f.pose = 'carry'; f.moving = true;
      });
      // car: pulls up, the dean steps out and walks in
      let cx = k < 2.4 ? lerp(30, 13, 1 - Math.pow(1 - k / 2.4, 2.4)) : 12;
      car.position.x = cx; car.position.y = k < 2.4 ? Math.abs(Math.sin(T * 8)) * .03 : 0;
      if (dean) {
        if (k < 2.6) { dean.visible = false; }
        else {
          dean.visible = true;
          const d = (k - 2.6) * 2.4, P = [[11.6, 19.4], [11, 17.6], [10.5, 14]];
          const l1 = 1.9, l2 = 3.6;
          let x, z, ry;
          if (d < l1) { const u = d / l1; x = lerp(P[0][0], P[1][0], u); z = lerp(P[0][1], P[1][1], u); ry = Math.atan2(P[1][0] - P[0][0], P[1][1] - P[0][1]); }
          else { const u = Math.min(1, (d - l1) / l2); x = lerp(P[1][0], P[2][0], u); z = lerp(P[1][1], P[2][1], u); ry = Math.PI; }
          dean.x = x; dean.z = z; dean.y = z < 17 ? 2 * PH : FY; dean.ry = ry; dean.pose = d < l1 + l2 ? 'walk' : 'idle';
        }
        if (on && k > 2.4) once('door', () => sfx && sfx.play('click'));
      }
      if (dean2) { const u = on ? clamp01(ST / 4) : 1; dean2.x = 10.2; dean2.z = lerp(15.5, 10.4, u); dean2.ry = Math.PI; dean2.pose = u < 1 ? 'walk' : 'idle'; }
      if (caterer) {
        const u = on ? (ST * .9) % 16 : 3, fw = u < 8, p = fw ? u : 16 - u;
        caterer.x = 21.2; caterer.z = 6.5 + p * 1.1; caterer.ry = fw ? 0 : Math.PI; caterer.pose = 'carry'; caterer.moving = true; caterer.y = 2 * PH;
        trolley.position.set(21.2, 2 * PH, caterer.z + (fw ? 1.8 : -1.8)); trolley.rotation.y = Math.PI / 2;
      } else trolley.position.set(21.2, 2 * PH, 12);
    }
    /* ---------------- Pratham */
    if (hero) {
      backpack.visible = suitcase.visible = mode === 0; spot.visible = spotDisc.visible = false; headset.visible = mode === 2; earpiece.visible = mode === 3; thumb.visible = false;
      hero.y = FY; hero.moving = false;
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
        hero.visible = true; hero.x = 20.4; hero.z = -12.1; hero.y = STAGE_Y; hero.ry = -.45;
        const up = ST > 2.4; hero.pose = up ? 'point' : 'talk'; thumb.visible = up;
        spot.visible = spotDisc.visible = true;
      } else {
        hero.visible = true;
        const k = ST; hero.x = 14.8; hero.z = 18.1; hero.y = FY;
        if (k < 2.6) { hero.ry = -.5; hero.pose = 'idle'; }
        else if (k < 5.6) { hero.ry = -1.95; hero.pose = 'point'; }
        else { hero.ry = -.85; hero.pose = 'wave'; }
      }
      kit.position.set(hero.x, hero.y, hero.z); kit.rotation.y = hero.ry; kit.visible = hero.visible;
    }

    /* ---------------- confetti: sticky notes in the case room, paper at the fest */
    let cOn = 0, ccx = 0, ccz = 0, sx = 0, szz = 0, top = 0, age = 0;
    if (mode === 1 && ST > 5.6) { cOn = 1; ccx = TX + 4; ccz = TZ + 1; sx = 6; szz = 3; top = 7.5; age = ST - 5.6; }
    if (mode === 2 && ST > 1.0) { cOn = 1; ccx = 16; ccz = -9; sx = 6.5; szz = 3; top = 14; age = ST - 1.0; }
    if (cOn) {
      cf.count = mode === 2 ? NCF >> 2 : NCF >> 1;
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
  return { group, beats, update, clickables, onBeat(i) { played = {}; if (i === 2) sfx && sfx.play('chime'); } };
}
