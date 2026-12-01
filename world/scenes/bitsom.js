/* bitsom.js: BITS School of Management, Mumbai (MBA 2025–27). The centre of the city.
   A white-and-glass academic block with a double-height cantilevered entrance canopy, a paved courtyard
   with Mumbai palms and students, a case-competition arena whose four podiums rise out of the ground,
   and the Roar & Conclave festival stage with a truss, flashing lights, a cheering crowd and a sponsor board.
   Beat 1  establishing: golden courtyard, students crossing, Pratham walks in with his laptop bag.
   Beat 2  the trophies: four podiums rise one after another, each with a trophy and a printed plate; confetti.
   Beat 3  the festival: lights flash, the crowd cheers, the board reveals the title sponsor and counts to ₹12 L.
   Coordinates are world studs (plot centre 0, 0; x -24..24, z -24..24). */

const MAG = '#D6336C', MAG_D = '#9C1F4D', NAVY = '#14213D', GLASS = '#8CC4DE', WARM = '#EDE4D3', SANDT = '#DCCBA6';
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const sm = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const FONT = 'Inter, Arial, sans-serif';
// draw text that fits a width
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
     building  x -23..5,  z -23..-7  (plinth; glass front at z -10, slabs overhang to z -7)
     canopy    x -16..-2, z -7..4    (at the 2nd slab, two slender columns)
     stage     x 10..22,  z -22..-11 (truss towers x 8..10 and 22..24), crowd z -9..-1
     arena     dais x -23..-3, z 8..16; podium slots z 10..14; backdrop z 6..7
     promenade z 0..4 across; south gate path x 0..4 */
  const SLOTS = [-21, -16, -11, -6];
  const blocked = new Set();
  const block = (x0, z0, x1, z1) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) blocked.add(x + ',' + z); };
  block(-23, -23, 5, -7);            // building plinth
  block(10, -22, 22, -11);           // stage platform
  block(8, -22, 10, -11);            // stage stairs/tower (west)
  block(22, -22, 24, -11);           // tower (east)
  for (const sx of SLOTS) block(sx, 10, sx + 4, 14);
  const PLANTERS = [[-20, -4], [-2, -5], [6, -4], [-4, 19], [-23, 20], [20, 18]];   // palm planters (3x3 min corner)
  if (low) PLANTERS.splice(4, 2);
  for (const [x, z] of PLANTERS) block(x, z, x + 3, z + 3);
  block(17, 10, 23, 15);             // chai kiosk

  /* ---------------------------------------------------------------- paving */
  const col = (x, z) => {
    if (x >= -23 && x < -3 && z >= 8 && z < 16) return (x === -23 || x === -4 || z === 8 || z === 15) ? MAG : C.darkGray;   // arena dais
    if (z >= 0 && z < 4) return (z === 0 || z === 3) ? C.darkTan : SANDT;                                                    // promenade
    if (x >= 0 && x < 4 && z >= 4) return (x === 0 || x === 3) ? C.darkTan : SANDT;                                          // south gate path
    if (x >= -11 && x < -7 && z >= -7 && z < 0) return MAG;                                                                  // entrance carpet
    if (x >= 9 && z >= -10 && z < 0) return C.lightGray;                                                                     // crowd floor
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

  /* ---------------------------------------------------------------- print helpers */
  const sign = (x, y, z, w, h, text, o = {}) => b.print(x, y, z, w, h, (g, W, H) => {
    g.fillStyle = o.bg || MAG; g.fillRect(0, 0, W, H);
    g.fillStyle = o.fg || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, text, W / 2, H * .54, W * .9, H * (o.size || .6), o.weight || 800);
  }, { face: o.face || 's', glow: o.glow, px: o.px });

  /* ================================================================ academic block */
  b.plates(-23, 0, -23, 28, 16, C.white);                                  // plinth (z -23..-7)
  const FINS = [-23, -19, -15, -11, -7, -3, 1, 4];
  for (let k = 0; k < 3; k++) {
    const yb = 1 + 13 * k;
    // side and back walls
    b.wall(-23, yb, -22, 12, 'z', 4, C.white); b.wall(4, yb, -22, 12, 'z', 4, C.white);
    b.wall(-22, yb, -23, 26, 'x', 4, k === 0 ? [MAG, MAG, C.white, C.white] : '#6E7782');
    // glass bays at z -10 with a transom, fins in front
    for (let f = 0; f < FINS.length - 1; f++) {
      const x0 = FINS[f] + 1, w = FINS[f + 1] - x0; if (w <= 0) continue;
      if (k === 0 && x0 === -10) {
        // entrance doors: two glass leaves with dark frames, glass transom above
        for (const dx of [0, 1.5]) { b.brick(x0 + dx, yb, -10, 1.5, 1, C.tClear, { h: 8, mat: 'trans', studs: false }); }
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
    b.plate(-23, yb + 11, -8, 28, 1, k === 1 ? MAG : C.white, { studs: false });          // light band under the slab edge
    b.plates(-23, yb + 12, -23, 28, 16, C.white);                                          // floor slab, overhanging to z -7
    // interior: ceiling light strips, desks, a feature wall in the lobby
    for (const z of [-20, -15]) b.plate(-21, yb + 11, z, 24, 1, '#FFF2D8', { mat: 'glow', studs: false });
    if (hi) {
      if (k === 0) {
        b.fill(-14, yb, -15, 8, 3, 2, C.white); b.tiles(-14, yb + 3, -15, 8, 2, MAG);       // reception desk
        b.tiles(-22, yb, -22, 26, 12, '#D9D4CA');
        for (const x of [-20, 0]) { b.round(x, yb, -13, C.white, { d: 2, h: 3 }); b.leaf(x + 1, yb + 5, -12, 1.2, C.green); }   // lobby planters
      } else {
        for (const x of [-21, -15, -3, 0]) for (const z of [-19, -15]) { b.brick(x, yb, z, 4, 2, C.white, { h: 3 }); b.brick(x + 1, yb + 3, z, 1, 1, C.black, { h: 1, studs: false }); }
      }
    }
  }
  // roof: parapet, plant, solar, and the name across the top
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
    b.round(-3, 40, -21, C.white, { d: 2, h: 6 }); b.plate(-3, 46, -21, 2, 2, C.lightGray);
  }

  /* ---------------------------------------------------------------- the entrance canopy (double height) */
  b.plates(-16, 26, -7, 14, 10, C.white);
  b.tiles(-16, 27, -7, 14, 10, C.white);
  b.brick(-16, 25, 3, 14, 1, MAG, { h: 3, studs: false });
  b.print(-15.6, 25.25, 4, 13.2, 1.0, (g, W, H) => {
    g.fillStyle = MAG; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, 'BITS School of Management', W / 2, H * .55, W * .92, H * .62, 800);
  }, { face: 's', px: 80 });
  b.tile(-16, 28, 3, 14, 1, C.white);
  for (const x of [-15, -4]) b.round(x, 1, 1, C.white, { h: 25, studs: false });
  for (const x of [-14, -11, -8, -5]) for (const z of [-4, 0]) b.round(x, 25, z, '#FFE9B0', { h: 1, mat: 'glow', studs: false });
  // flags on poles (Deans Conference) and a digital totem
  if (hi) {
    const FL = [C.blue, MAG, C.orange, C.green, C.darkRed];
    FL.forEach((c, i) => {
      const x = -22 + i * 1.4;
      b.round(x, 1, -5.5, C.silver, { h: 24, mat: 'metal', studs: false });
      b.brick(x + .5, 18, -5.15, 2.2, .14, c, { h: 5, studs: false });
      b.brick(x + .5, 19.5, -5.17, 2.2, .1, C.white, { h: .8, studs: false });
    });
    b.brick(1, 1, -5, 2, 1, C.darkGray, { h: 12, studs: false });
    b.print(1.1, 2, -4, 1.8, 3.8, (g, W, H) => {
      g.fillStyle = '#0E1A2B'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = MAG; g.fillRect(0, 0, W, H * .12);
      g.fillStyle = '#fff'; fitText(g, 'THIS WEEK', W / 2, H * .06, W * .9, H * .07, 800);
      g.fillStyle = '#FFD36B'; fitText(g, 'Deans Conference', W / 2, H * .24, W * .9, H * .09, 800);
      g.fillStyle = '#cfe'; fitText(g, '2 days · 5 schools', W / 2, H * .34, W * .9, H * .065, 600);
      g.fillStyle = '#8EE35A'; fitText(g, 'Ops Committee', W / 2, H * .55, W * .9, H * .09, 800);
      g.font = `800 ${H * .2}px ${FONT}`; g.fillText('48', W / 2, H * .72);
      g.fillStyle = '#cfe'; fitText(g, 'man-hours saved / week', W / 2, H * .87, W * .9, H * .06, 600);
    }, { face: 's', glow: true, px: 90 });
  }

  /* ================================================================ palms, planters, lamps, benches */
  const palm = (x, z, h, lean) => {
    // planter
    b.wall(x, 0, z, 3, 'x', 1, C.white); b.wall(x, 0, z + 2, 3, 'x', 1, C.white); b.brick(x, 0, z + 1, 1, 1, C.white); b.brick(x + 2, 0, z + 1, 1, 1, C.white);
    b.plate(x + 1, 0, z + 1, 1, 1, C.brown, { studs: false });
    if (hi) for (const [dx, dz] of [[.1, .1], [2.1, .1], [.1, 2.1], [2.1, 2.1]]) b.round(x + dx, 3, z + dz, pick([C.coral, C.yellow, MAG, C.orange]), { h: 1, studs: false });
    const cx = x + 1, cz = z + 1;
    let tx = cx, tz = cz;
    const n = Math.round(h / 3);
    for (let j = 0; j < n; j++) {
      const k = j / n; tx = cx + lean[0] * k * k; tz = cz + lean[1] * k * k;
      b.round(tx, 1 + j * 3, tz, j % 2 ? '#8A7356' : '#9C8462', { h: 3, studs: false });
    }
    const top = 1 + n * 3, ox = tx + .5, oz = tz + .5;
    for (let c = 0; c < 3; c++) b.round(ox - .5 + (c - 1) * .5, top - 2, oz - .5 + (c % 2) * .4, C.brown, { h: 2, studs: false });
    const fr = hi ? 8 : 6;
    for (let l = 0; l < fr; l++) {
      const a = l / fr * Math.PI * 2 + R() * .3, g = l % 2 ? C.green : C.brightGreen;
      if (l % 2 === 0) b.leaf(ox, top + .8, oz, 1.1, C.green);
      for (let s = 1; s <= (hi ? 4 : 3); s++) b.leaf(ox + Math.cos(a) * s * 1.35, top + 1.2 - s * s * .5, oz + Math.sin(a) * s * 1.35, 1.35 - s * .16, s >= 3 ? C.darkGreen : g);
    }
  };
  const PH_ = [[21, [1.6, .6]], [24, [-1, -1]], [18, [-1.2, 1]], [21, [1, -1]], [24, [-1.5, .3]], [18, [1, 1]], [21, [-1, 1]]];
  PLANTERS.forEach(([x, z], i) => palm(x, z, PH_[i % PH_.length][0], PH_[i % PH_.length][1]));
  if (hi) {
    // lamps along the promenade
    for (const [x, z] of [[-14, 4], [-3, 4], [7, 4], [5, 13], [-6, -6]]) {
      b.round(x, 1, z, C.darkGray, { h: 2, studs: false });
      b.brick(x + .3, 3, z + .3, .4, .4, C.darkGray, { h: 17, mat: 'metal', studs: false });
      b.brick(x - .3, 20, z + .1, 1.6, .8, C.darkGray, { h: 1, studs: false });
      b.brick(x - .2, 19.4, z + .2, 1.4, .6, '#FFE6A8', { h: .6, mat: 'glow', studs: false });
    }
    // low bushes and flowers along the building plinth
    for (const [x0, x1] of [[-23, -17], [-1, 5]]) for (let x = x0; x < x1; x++) { b.leaf(x + .5, 2, -6.4, .75 + R() * .25, pick([C.green, C.darkGreen, C.brightGreen])); if (R() < .5) b.round(x, 1, -6, pick([C.coral, C.yellow, MAG, C.white]), { h: 1 }); }
    // benches along the promenade
    for (const [x, z] of [[-18, 5], [-9, 5], [10, 5], [8, 15]]) {
      b.brick(x, 1, z, 1, 1, C.darkGray, { h: 2, studs: false }); b.brick(x + 3, 1, z, 1, 1, C.darkGray, { h: 2, studs: false });
      b.plate(x, 3, z, 4, 1, C.reddishBrown, { studs: false }); b.brick(x, 4, z + .8, 4, .3, C.reddishBrown, { h: 3, studs: false });
    }
    // bollards at the south gate
    for (const x of [-1, 4]) for (const z of [21, 23]) b.round(x, 1, z, C.white, { h: 3 });
    // lawn strip with flowers along the south edge (west)
    for (let x = -20; x < -2; x++) if (R() < .7) b.leaf(x + .5, 1.5, 22.5 + R(), .7 + R() * .3, pick([C.green, C.brightGreen, C.darkGreen]));
    for (let i = 0; i < 18; i++) b.round(-20 + Math.floor(R() * 18), 1, 21 + Math.floor(R() * 3), pick([C.coral, C.yellow, C.white, MAG, C.orange]), { h: 1 });
    // bike rack with parked scooters (simple)
    for (let i = 0; i < 4; i++) {
      const x = 9 + i * 2;
      b.brick(x, 1, 21, 1, 3, pick([C.red, C.blue, C.yellow, C.white]), { h: 2, studs: false });
      b.round(x, 3, 20.6, C.black, { h: 1, studs: false }); b.brick(x, 3, 22.6, 1, 1, C.black, { h: 2, studs: false });
    }
    // chai and snacks kiosk
    b.fill(17, 1, 10, 6, 3, 2, C.white); b.tiles(17, 4, 10, 6, 2, C.reddishBrown);
    b.wall(17, 1, 14, 6, 'x', 4, [C.yellow, C.white, C.white, C.yellow]);
    for (const x of [17, 22]) for (let y = 4; y < 13; y += 3) b.brick(x, y, 11, 1, 1, C.white, { studs: false });
    for (let x = 17; x < 23; x += 2) b.slope(x, 13, 10, 2, 's', (x - 17) % 4 ? C.white : C.orange);
    b.plates(17, 13, 12, 6, 3, C.orange);
    sign(17.2, 14, 15, 5.6, 1, 'Chai · Snacks', { bg: C.orange, size: .62 });
    for (let i = 0; i < 4; i++) b.round(17.5 + i * 1.3, 5, 10.4, pick([C.white, C.tan, C.brown]), { h: 2, studs: false });
    b.round(21, 5, 12.4, C.silver, { d: 2, h: 3, mat: 'metal' });
  }

  /* ================================================================ case arena */
  b.wall(-23, 1, 6, 20, 'x', 5, [C.white, C.white, C.white, C.white, MAG]);
  b.print(-22, 2.5, 7, 18, 3.4, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#F7E8EE'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = MAG; g.fillRect(0, 0, W * .012, H);
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = NAVY;
    fitText(g, 'CASE ARENA', W * .04, H * .36, W * .5, H * .38, 900);
    g.fillStyle = MAG; fitText(g, 'Real briefs.  Real rankings.', W * .04, H * .72, W * .5, H * .17, 700);
    // ranking bars
    for (let i = 0; i < 4; i++) { const bw = W * (.36 - i * .05); g.fillStyle = i ? '#E9C7D4' : MAG; g.fillRect(W * .6, H * (.18 + i * .18), bw, H * .1); }
  }, { face: 's', px: 64 });
  // uplights around each slot (coloured glow bricks)
  for (const sx of SLOTS) { b.tile(sx - .5 + .5, 1, 14.2, 1, .6, '#FFD36B', { mat: 'glow' }); b.tile(sx + 3, 1, 14.2, 1, .6, '#FFD36B', { mat: 'glow' }); }

  const PODS = [
    { x: -21, H: 12, l1: 'Flipkart WiRED', l2: 'Semi-final ×2', trophy: 'twin', order: 1 },
    { x: -16, H: 15, l1: 'Tata Imagination', l2: 'Top 30', trophy: 'cup', order: 0 },
    { x: -11, H: 12, l1: 'TCPL', l2: 'Top 13 of 14,000+', trophy: 'star', order: 2 },
    { x: -6, H: 9, l1: 'Case Consilium', l2: '1st in semis', trophy: 'shield', order: 3 },
  ];
  const pods = PODS.map(P => {
    const a = ctx.assembly(), H = P.H;
    a.fill(0, 0, 0, 4, H - 3, 4, C.white);
    a.fill(0, H - 3, 0, 4, 3, 4, MAG);
    a.plates(0, H, 0, 4, 4, C.white, { studs: false }); a.tiles(0, H + 1, 0, 4, 4, C.white);
    a.tile(0, H + 1, 3, 4, 1, C.gold, { mat: 'metal' });
    a.print(.25, H - 8.4, 4, 3.5, 1.6, (g, W, Hh) => {
      g.fillStyle = NAVY; g.fillRect(0, 0, W, Hh);
      g.strokeStyle = '#DBAC34'; g.lineWidth = Hh * .05; g.strokeRect(Hh * .05, Hh * .05, W - Hh * .1, Hh * .9);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#F4D27A'; fitText(g, P.l1, W / 2, Hh * .33, W * .86, Hh * .27, 700);
      g.fillStyle = '#ffffff'; fitText(g, P.l2, W / 2, Hh * .68, W * .86, Hh * .32, 900);
    }, { face: 's', px: 96 });
    const pod = a.finish();
    pod.position.set(P.x, -(H + 1) * PH, 10);
    group.add(pod);
    // trophy
    const t = ctx.assembly(), GOLD = C.gold, SIL = C.silver;
    if (P.trophy === 'cup') {
      t.brick(-1, 0, -1, 2, 2, C.black, { h: 2, studs: false }); t.round(-1, 2, -1, GOLD, { d: 2, h: 1, mat: 'metal', studs: false });
      t.round(-.5, 3, -.5, GOLD, { h: 3, mat: 'metal', studs: false }); t.cone(-1, 6, -1, GOLD, { d: 2, h: 2, mat: 'metal' });
      t.round(-1.25, 7, -1.25, GOLD, { d: 2.5, h: 5, mat: 'metal', studs: false });
      t.brick(-1.75, 9, -.2, .5, .4, GOLD, { h: 2, mat: 'metal', studs: false }); t.brick(1.25, 9, -.2, .5, .4, GOLD, { h: 2, mat: 'metal', studs: false });
      t.round(-.5, 12, -.5, GOLD, { h: 1, mat: 'metal', studs: false });
    } else if (P.trophy === 'twin') {
      for (const dx of [-1.3, .3]) {
        t.brick(dx, 0, -.5, 1, 1, C.black, { h: 2, studs: false }); t.round(dx + .25, 2, -.25, SIL, { d: .5, h: 2, mat: 'metal', studs: false });
        t.round(dx - .1, 4, -.6, SIL, { d: 1.2, h: 4, mat: 'metal', studs: false });
      }
    } else if (P.trophy === 'star') {
      t.brick(-1, 0, -1, 2, 2, C.black, { h: 2, studs: false });
      t.round(-.5, 2, -.5, GOLD, { h: 6, mat: 'metal', studs: false }); t.cone(-.5, 8, -.5, GOLD, { h: 3, mat: 'metal' });
      t.brick(-1.2, 6, -.15, 2.4, .3, GOLD, { h: 1, mat: 'metal', studs: false });
    } else {
      t.brick(-1, 0, -.75, 2, 1.5, C.black, { h: 2, studs: false });
      t.brick(-.9, 2, -.3, 1.8, .6, GOLD, { h: 6, mat: 'metal', studs: false });
      t.round(-.6, 8, -.6, GOLD, { d: 1.2, h: 1, mat: 'metal', studs: false });
      t.brick(-.5, 3.5, .3, 1, .1, MAG, { h: 3, studs: false });
    }
    const tr = t.finish(); tr.position.set(2, (H + 2) * PH, 2); tr.scale.setScalar(.001); pod.add(tr);
    return { pod, tr, H, P, done: false };
  });

  /* ================================================================ festival stage */
  b.fill(10, 0, -21, 12, 6, 10, C.black);
  b.tiles(10, 6, -21, 12, 10, '#2A2D33');
  b.fill(8, 0, -14, 2, 3, 3, C.darkGray); b.fill(9, 3, -14, 1, 3, 3, C.darkGray);       // stairs (west)
  b.fill(8, 0, -22, 16, 42, 1, C.black);                                                  // back wall z -22
  // speaker stacks on stage, back corners
  for (const x of [10, 20]) {
    b.brick(x, 7, -20, 2, 2, C.black, { h: 12, studs: false }); b.tile(x, 19, -20, 2, 2, C.darkGray);
    b.print(x + .1, 7.4, -18, 1.8, 4.4, (g, W, H) => {
      g.fillStyle = '#141619'; g.fillRect(0, 0, W, H);
      for (const [cy, r] of [[.2, .16], [.52, .3], [.84, .16]]) { g.fillStyle = '#2C3036'; g.beginPath(); g.arc(W / 2, H * cy, W * r, 0, 7); g.fill(); g.fillStyle = '#0A0B0D'; g.beginPath(); g.arc(W / 2, H * cy, W * r * .45, 0, 7); g.fill(); }
    }, { face: 's' });
  }
  // truss: two towers (x 8..10, 22..24) and a header beam across z -13..-11
  const SIL = C.silver, trussY = 44;
  const tower = (x0, z0) => {
    for (let y = 0; y < trussY; y += 4) {
      for (const [dx, dz] of [[.1, .1], [1.6, .1], [.1, 1.6], [1.6, 1.6]]) b.brick(x0 + dx, y, z0 + dz, .3, .3, SIL, { h: 4, mat: 'metal', studs: false });
      b.brick(x0 + .1, y + 3.4, z0 + .1, 1.8, .3, SIL, { h: .6, mat: 'metal', studs: false }); b.brick(x0 + .1, y + 3.4, z0 + 1.6, 1.8, .3, SIL, { h: .6, mat: 'metal', studs: false });
      b.brick(x0 + .1, y + 1.4, z0 + .4, .3, 1.2, SIL, { h: .6, mat: 'metal', studs: false }); b.brick(x0 + 1.6, y + 1.4, z0 + .4, .3, 1.2, SIL, { h: .6, mat: 'metal', studs: false });
    }
    b.plate(x0 - .5, 0, z0 - .5, 3, 3, C.darkGray, { studs: false });
  };
  tower(8, -13); tower(22, -13);
  for (const [dy, dz] of [[0, .1], [0, 1.6], [3.4, .1], [3.4, 1.6]]) b.brick(8, trussY + dy, -13 + dz, 16, .3, SIL, { h: .6, mat: 'metal', studs: false });
  for (let x = 8.1; x < 24; x += 1.5) { b.brick(x, trussY, -12.9, .3, 1.8, SIL, { h: .6, mat: 'metal', studs: false }); b.brick(x, trussY + .6, -12.75, .3, .3, SIL, { h: 2.8, mat: 'metal', studs: false }); }
  // the banner hangs off the header beam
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
  // vertical side banners on the towers
  for (const [x, t] of [[8.1, 'ROAR'], [22.1, 'CONCLAVE']]) b.print(x, 12, -10.9, 1.8, 8.5, (g, W, H) => {
    g.fillStyle = x < 10 ? MAG : '#1B2B5E'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = t.length; for (let i = 0; i < n; i++) { g.font = `900 ${Math.min(W * .7, H / n * .8)}px ${FONT}`; g.fillText(t[i], W / 2, H * (i + .55) / n); }
  }, { face: 's', px: 60 });
  // static glow bricks on the towers and along the back wall top
  for (let y = 4; y < 42; y += 6) { b.brick(8.8, y, -11.25, .4, .25, '#FF4FA3', { h: 1, mat: 'glow', studs: false }); b.brick(22.8, y, -11.25, .4, .25, '#47D7FF', { h: 1, mat: 'glow', studs: false }); }
  for (let x = 8.5; x < 24; x += 2) b.brick(x, 41, -21.1, 1, .2, ['#FF4FA3', '#FFD23F', '#47D7FF', '#8CFF6A'][Math.round(x) % 4], { h: 1, mat: 'glow', studs: false });
  // crowd barrier
  if (hi) {
    for (let x = 10; x <= 22; x += 2) b.brick(x, 1, -10, .3, .3, SIL, { h: 6, mat: 'metal', studs: false });
    b.brick(10, 6, -10, 12.3, .3, SIL, { h: .6, mat: 'metal', studs: false }); b.brick(10, 3.5, -10, 12.3, .3, SIL, { h: .5, mat: 'metal', studs: false });
    // mixing desk behind the crowd
    b.fill(19, 1, 1, 4, 3, 2, C.black); b.tiles(19, 4, 1, 4, 2, C.darkGray);
    b.print(19.2, 4.2, 1.2, 3.6, 1.6, (g, W, H) => { g.fillStyle = '#16181c'; g.fillRect(0, 0, W, H); for (let i = 0; i < 12; i++) { g.fillStyle = ['#ff4fa3', '#ffd23f', '#47d7ff'][i % 3]; g.fillRect(W * (.05 + i * .075), H * (.2 + (i * 37 % 50) / 100), W * .04, H * .12); } }, { face: 'top', glow: true });
  }

  // sponsor board: the big screen on the back wall
  let sponsorK = 0, raised = 0, drawnKey = '';
  const drawBoard = (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#120A1E'); bg.addColorStop(1, '#2A0D24'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(214,51,108,.5)'; g.lineWidth = H * .012; g.strokeRect(H * .02, H * .02, W - H * .04, H - H * .04);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#F7B6CF'; fitText(g, 'ROAR & CONCLAVE  ·  SPONSORS', W / 2, H * .12, W * .7, H * .07, 800);
    // reveal: the name wipes in from the centre
    const k = sponsorK;
    if (k <= 0) { g.fillStyle = 'rgba(255,255,255,.35)'; g.font = `900 ${H * .26}px ${FONT}`; g.fillText('· · ·', W / 2, H * .36); }
    else {
      g.save(); g.beginPath(); g.rect(W / 2 - W * .48 * k, 0, W * .96 * k, H); g.clip();
      g.fillStyle = '#ffffff'; g.shadowColor = '#FF4FA3'; g.shadowBlur = H * .05;
      fitText(g, 'Title sponsor: SBI', W / 2, H * .36, W * .86, H * .2, 900); g.restore();
      g.fillStyle = '#FF4FA3'; g.fillRect(W / 2 - W * .4 * k, H * .49, W * .8 * k, H * .012);
    }
    // the counter
    const v = Math.round(raised);
    g.fillStyle = v >= 12 ? '#8CFF6A' : '#FFD23F';
    fitText(g, `₹${v} L`, W / 2, H * .66, W * .5, H * .2, 900);
    g.fillStyle = '#C9B8D8'; fitText(g, 'RAISED IN SPONSORSHIP', W / 2, H * .79, W * .6, H * .055, 700);
    const bx = W * .12, bw = W * .76, by = H * .86, bh = H * .045;
    g.fillStyle = '#3A2440'; g.fillRect(bx, by, bw, bh);
    g.fillStyle = v >= 12 ? '#8CFF6A' : '#FFD23F'; g.fillRect(bx, by, bw * raised / 12, bh);
    g.fillStyle = '#9A88AA'; fitText(g, '80 of 200+ qualified leads converted', W / 2, H * .95, W * .7, H * .045, 600);
  };
  const board = b.print(11, 16, -21, 10, 6.2, drawBoard, { face: 's', glow: true, px: 80 });
  const redrawBoard = () => { const key = sponsorK.toFixed(2) + '|' + Math.round(raised); if (key !== drawnKey) { drawnKey = key; board.userData.redraw(); } };

  /* ---------------------------------------------------------------- flashing lights (instanced, coloured per frame) */
  const LCOL = ['#FF3F9A', '#FFD23F', '#36D6FF', '#9B5CFF', '#FF8A1F', '#7CFF5A'].map(c => new THREE.Color(c));
  const lights = [];   // { x, y, z, kind }
  for (let i = 0; i < 7; i++) lights.push({ x: 10.8 + i * 1.73, y: trussY * PH - .55, z: -12, kind: 0 });
  for (let i = 0; i < 6; i++) lights.push({ x: 11 + i * 2, y: 7 * PH + .3, z: -11.6, kind: 1 });
  for (let i = 0; i < 4; i++) lights.push({ x: i < 2 ? 9 : 23, y: (10 + (i % 2) * 14) * PH, z: -11, kind: 2 });
  const NL = lights.length;
  const canGeo = new THREE.CylinderGeometry(.38, .3, .7, 12);
  const lightIM = new THREE.InstancedMesh(canGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NL);
  const housing = new THREE.InstancedMesh(new THREE.CylinderGeometry(.46, .46, .5, 12), new THREE.MeshStandardMaterial({ color: '#16181c', roughness: .4, metalness: .5 }), NL);
  const dummy = new THREE.Object3D(), tmpC = new THREE.Color();
  lights.forEach((L, i) => {
    dummy.position.set(L.x, L.y, L.z); dummy.rotation.set(L.kind === 1 ? -.5 : L.kind === 0 ? .4 : 0, 0, L.kind === 2 ? (L.x < 15 ? -1.2 : 1.2) : 0); dummy.updateMatrix();
    lightIM.setMatrixAt(i, dummy.matrix); lightIM.setColorAt(i, LCOL[i % LCOL.length]);
    dummy.position.y += L.kind === 1 ? -.35 : .3; dummy.updateMatrix(); housing.setMatrixAt(i, dummy.matrix);
  });
  housing.castShadow = true; group.add(lightIM, housing);
  // light beams: soft additive cones from the header lights
  const beamGeo = new THREE.ConeGeometry(2.2, 17, 20, 1, true); beamGeo.translate(0, -8.5, 0);
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: hi ? .035 : .07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const NB = 7, beamIM = new THREE.InstancedMesh(beamGeo, beamMat, NB); beamIM.frustumCulled = false; group.add(beamIM);
  // LED strip along the stage lip
  const NLED = 24;
  const ledIM = new THREE.InstancedMesh(new THREE.BoxGeometry(.42, .22, .08), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NLED);
  for (let i = 0; i < NLED; i++) { dummy.position.set(10.25 + i * .5, 4 * PH, -10.95); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); ledIM.setMatrixAt(i, dummy.matrix); ledIM.setColorAt(i, LCOL[0]); }
  group.add(ledIM);

  /* ---------------------------------------------------------------- confetti */
  const NCF = hi ? 220 : 90;
  const cf = new THREE.InstancedMesh(new THREE.BoxGeometry(.42, .05, .26), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .45, side: THREE.DoubleSide }), NCF);
  const CFC = ['#FF3F9A', '#FFD23F', '#36D6FF', '#FFFFFF', '#FF8A1F', '#7CFF5A', '#DBAC34'];
  const CFP = [];
  for (let i = 0; i < NCF; i++) { cf.setColorAt(i, tmpC.set(CFC[i % CFC.length])); CFP.push({ ox: R() * 2 - 1, oz: R() * 2 - 1, ph: R(), sp: .7 + R() * .6, rs: 2 + R() * 5, sw: R() * 6 }); }
  cf.count = 0; cf.frustumCulled = false; group.add(cf);

  /* ================================================================ figures */
  const F = [];
  const fig = o => { const f = crowd.add(o); if (f) F.push(f); return f; };
  const FY = PH, STAGE_Y = 7 * PH;
  const hero = ctx.hero({ x: 2, y: FY, z: 20, ry: Math.PI, pose: 'walk' }); if (hero) F.push(hero);
  // laptop bag that hangs at his side
  const bagA = ctx.assembly();
  bagA.brick(-.15, 0, -.9, .3, 1.8, '#3B2A20', { h: 3, studs: false }); bagA.brick(-.18, 2.2, -.5, .36, 1, '#5A3E2B', { h: .6, studs: false });
  bagA.brick(-.12, 3, -.05, .24, .1, '#2B1B12', { h: 4, studs: false });
  const bag = bagA.finish(); group.add(bag);
  const walkers = [
    fig({ x: -20, y: FY, z: 1.2, ry: Math.PI / 2, pose: 'walk', shirt: C.white, pants: C.darkBlue, hair: 'long', speed: 1 }),
    fig({ x: 10, y: FY, z: 2.8, ry: -Math.PI / 2, pose: 'walk', shirt: MAG, pants: C.black, hair: 'short', speed: 1.1 }),
    low ? null : fig({ x: -5, y: FY, z: 1.6, ry: Math.PI / 2, pose: 'walk', shirt: C.azure, pants: C.darkGray, hair: 'bun', speed: .95 }),
    low ? null : fig({ x: 18, y: FY, z: 3.2, ry: -Math.PI / 2, pose: 'walk', shirt: C.yellow, pants: C.darkBlue, hair: 'short', speed: 1.05 }),
  ];
  const pathW = low ? null : fig({ x: 1, y: FY, z: 10, ry: Math.PI, pose: 'walk', shirt: C.orange, pants: C.darkBlue, hair: 'long' });
  const sitters = low ? [] : [
    fig({ x: -16, y: 3 * PH + .1, z: 5.4, ry: Math.PI, pose: 'type', shirt: C.blue, hair: 'short' }),
    fig({ x: 12, y: 3 * PH + .1, z: 5.4, ry: Math.PI, pose: 'talk', shirt: C.green, hair: 'long' }),
  ];
  const fans = [fig({ x: -23, y: FY, z: 15.5, ry: Math.PI / 2, pose: 'idle', shirt: C.yellow, hair: 'bun' }), low ? null : fig({ x: -1.4, y: FY, z: 10.5, ry: -Math.PI / 2, pose: 'idle', shirt: C.blue, hair: 'short' })];
  const host = fig({ x: 12.4, y: STAGE_Y, z: -15.2, ry: .2, pose: 'talk', shirt: MAG, pants: C.black, hair: 'long' });
  const crowdF = [];
  const NCR = low ? 6 : 12;
  for (let i = 0; i < NCR; i++) {
    const row = i % 3, x = 10.5 + (i * 4.1) % 12 + row * .6, z = -8.2 + row * 2.4 + (i % 2) * .5;
    const f = fig({ x, y: FY, z, ry: Math.PI + (R() - .5) * .5, pose: 'idle', speed: .9 + R() * .3, phase: R() * 10 });
    if (f) crowdF.push(f);
  }

  /* ================================================================ beats */
  const beats = [
    { cam: { pos: [-30, 23, 40], look: [0, 5, -3], fov: 36, aperture: .0009 },
      title: { kicker: 'BITS School of Management · MBA 2025–27', big: 'Real briefs.', small: 'Real rankings.' }, hold: 9 },
    { cam: { pos: [-9, 10, 41], look: [-13.5, 5, 11], fov: 34, aperture: .0013 },
      title: { big: 'Top 30', small: 'Tata Imagination finals' }, hold: 9 },
    { cam: { pos: [16.5, 8.5, 14], look: [16, 10, -20], fov: 36, aperture: .0005 },
      title: { big: '₹12 L', small: 'in sponsorship raised' }, hold: 10 },
  ];

  /* ================================================================ update */
  const HERO_PATH = [[2, 24], [2, 2], [-9, 2], [-9, -6]];
  const segL = []; let pathL = 0;
  for (let i = 1; i < HERO_PATH.length; i++) { const l = Math.hypot(HERO_PATH[i][0] - HERO_PATH[i - 1][0], HERO_PATH[i][1] - HERO_PATH[i - 1][1]); segL.push(l); pathL += l; }
  const placeBag = () => {
    if (!hero) return;
    const c = Math.cos(hero.ry), s = Math.sin(hero.ry);
    bag.position.set(hero.x + c * 1.05, hero.y + 1.25, hero.z - s * 1.05); bag.rotation.y = hero.ry;
  };
  let mode = 0, lastMode = -1, sfxRise = [], cheered = false, countStep = 0;
  function update(dt, t, s) {
    if (!s.here) return;
    if (s.beat >= 0) mode = s.beat;
    const S = s.beat >= 0 ? s.since : 30;
    const T = Math.floor(t * 12) / 12, ST = Math.floor(S * 12) / 12;
    if (mode !== lastMode) { lastMode = mode; sfxRise = []; cheered = false; countStep = 0; }

    /* --- hero --- */
    if (hero) {
      if (mode === 0) {
        let d = Math.min(pathL, ST * 2.5 + 3), i = 0;
        while (i < segL.length - 1 && d > segL[i]) { d -= segL[i]; i++; }
        const A = HERO_PATH[i], B = HERO_PATH[i + 1], k = Math.min(1, d / segL[i]);
        hero.x = A[0] + (B[0] - A[0]) * k; hero.z = A[1] + (B[1] - A[1]) * k; hero.y = FY;
        hero.ry = Math.atan2(B[0] - A[0], B[1] - A[1]); hero.pose = ST * 2.5 + 3 >= pathL ? 'idle' : 'walk';
      } else if (mode === 1) { hero.x = -1.6; hero.z = 14.5; hero.y = FY; hero.ry = -Math.PI / 2 - .3; hero.pose = ST > 4.2 ? 'cheer' : 'point'; if (ST > 6.5) { hero.ry = -.5; hero.pose = Math.floor(T * .8) % 2 ? 'cheer' : 'clap'; } }
      else { hero.x = 19.6; hero.z = -15.2; hero.y = STAGE_Y; hero.ry = ST > 6.5 ? 0 : -.7; hero.pose = ST > 6.5 ? 'wave' : 'point'; }
      placeBag();
    }

    /* --- students crossing --- */
    walkers.forEach((f, i) => {
      if (!f) return; const L = 44, sp = 2.1 * f.speed, u = ((T * sp + i * 13) % (2 * L)), fw = u < L;
      const dir = i % 2 ? -1 : 1, p = fw ? u : 2 * L - u;
      f.x = dir > 0 ? -22 + p : 22 - p; f.ry = (fw ? 1 : -1) * dir * Math.PI / 2; f.z = [1.2, 2.8, 1.8, 3.2][i];
    });
    if (pathW) { const u = (T * 1.9) % 40, fw = u < 20; pathW.z = 22 - (fw ? u : 40 - u); pathW.x = 1.2; pathW.ry = fw ? Math.PI : 0; }

    /* --- podiums --- */
    for (const p of pods) {
      const start = .7 + p.P.order * 1.15;
      let k = mode === 1 ? sm((ST - start) / .9) : mode === 2 ? 1 : 0;
      k = Math.floor(k * 8) / 8;                                   // stop-motion steps
      p.pod.position.y = -(p.H + 1) * PH * (1 - k);
      const kt = mode === 1 ? clamp01((ST - start - 1) / .35) : mode === 2 ? 1 : 0;
      const sc = kt <= 0 ? .001 : kt < 1 ? kt * 1.25 : 1 + Math.max(0, .25 - (ST - start - 1.35) * 1.2) * (mode === 1 ? 1 : 0);
      p.tr.scale.setScalar(Math.max(.001, Math.min(1.25, sc)));
      p.tr.rotation.y = mode >= 1 ? Math.sin(T * 1.3 + p.P.order) * .35 : 0;
      if (mode === 1 && ST > start + .05 && !sfxRise[p.P.order]) { sfxRise[p.P.order] = 1; sfx && sfx.play('snap'); }
    }
    if (mode === 1 && ST > 5.4 && !cheered) { cheered = true; sfx && sfx.play('cheer'); }
    fans.forEach((f, i) => { if (!f) return; f.pose = mode === 1 && ST > 1.2 ? (Math.floor(T * 1.5 + i) % 2 ? 'cheer' : 'clap') : 'idle'; f.ry = i ? -Math.PI / 2 - .4 : Math.PI / 2 + .4; });

    /* --- confetti --- */
    let cOn = 0, cx = 0, cz = 0, sx = 0, szz = 0, top = 0;
    if (mode === 1 && ST > 1.5) { cOn = 1; cx = -13; cz = 12; sx = 10; szz = 4; top = 13; }
    if (mode === 2 && ST > 6.6) { cOn = 1; cx = 16; cz = -4; sx = 7; szz = 4; top = 11; }
    if (cOn) {
      cf.count = mode === 2 ? NCF >> 1 : NCF; const age = ST - (mode === 1 ? 1.5 : 6.6);
      for (let i = 0, n = cf.count; i < n; i++) {
        const P = CFP[i], Hh = top, y = top - (((age * 2.6 * P.sp) + P.ph * Hh) % Hh);
                dummy.position.set(cx + P.ox * sx + Math.sin(age * 1.7 + P.sw) * .7, Math.max(.45, y), cz + P.oz * szz + Math.cos(age * 1.3 + P.sw) * .5);
        dummy.rotation.set(age * P.rs, age * P.rs * .7 + P.sw, age * .9); dummy.scale.setScalar(1); dummy.updateMatrix(); cf.setMatrixAt(i, dummy.matrix);
      }
      cf.instanceMatrix.needsUpdate = true;
    } else cf.count = 0;

    /* --- stage: lights, beams, LED strip, board, crowd --- */
    const live = mode === 2, beat8 = Math.floor(t * (live ? 6 : 1.5));
    for (let i = 0; i < NL; i++) {
      const L = lights[i]; let c = LCOL[(i + beat8) % LCOL.length], on = 1;
      if (live) on = ((i * 7 + beat8) % 3) ? 1 : .15; else on = .45;
      tmpC.copy(c).multiplyScalar(on * 2.4); lightIM.setColorAt(i, tmpC);
      if (L.kind === 0 && i < NB) {
        const sw = live ? Math.sin(t * 1.6 + i * .9) * .5 : Math.sin(t * .4 + i) * .2;
        dummy.position.set(L.x, L.y - .2, L.z); dummy.rotation.set(-(live ? .45 + Math.sin(t * 1.1 + i) * .15 : .2), 0, sw); dummy.scale.setScalar(1); dummy.updateMatrix();
        beamIM.setMatrixAt(i, dummy.matrix); tmpC.copy(c).multiplyScalar(on * (live ? 1 : .35)); beamIM.setColorAt(i, tmpC);
      }
    }
    lightIM.instanceColor.needsUpdate = true; beamIM.instanceMatrix.needsUpdate = true; if (beamIM.instanceColor) beamIM.instanceColor.needsUpdate = true;
    for (let i = 0; i < NLED; i++) { const k = live ? ((i + beat8 * 2) % 6 < 3 ? 2.6 : .25) : .6; tmpC.copy(LCOL[Math.floor(i / 4 + beat8 * .5) % LCOL.length]).multiplyScalar(k); ledIM.setColorAt(i, tmpC); }
    ledIM.instanceColor.needsUpdate = true;
    if (live) { sponsorK = sm((ST - 1.2) / .9); raised = 12 * sm((ST - 2.4) / 4); } else { sponsorK = 0; raised = 0; }
    if (live) {
      const st = Math.round(raised); if (st > countStep) { countStep = st; if (st % 3 === 0 && st < 12) sfx && sfx.play('coin'); if (st === 12) { sfx && sfx.play('cheer'); sfx && sfx.play('chime'); } }
      if (ST > 1.2 && sponsorK > 0 && sponsorK < .2 && countStep === 0) { countStep = 0; }
    }
    redrawBoard();
    crowdF.forEach((f, i) => {
      if (live) f.pose = ST < 1.2 ? 'clap' : (raised >= 11.5 || (i + Math.floor(T * 1.2)) % 3 ? 'cheer' : 'clap');
      else f.pose = (i % 4 === 0) ? 'talk' : (i % 3 === 0 ? 'clap' : 'idle');
    });
    if (host) { host.pose = live ? (ST > 6.5 ? 'cheer' : 'point') : 'talk'; host.ry = live && ST < 6.5 ? -.9 : .2; }
  }

  // clickables: the sponsor board makes the crowd roar
  const clickables = [{ object: board, onClick() { sfx && sfx.play('cheer'); crowdF.forEach(f => (f.pose = 'cheer')); } }];

  // initial still state
  update(0, 0, { here: true, beat: 0, since: 3 });
  mode = 0; lastMode = -1;
  const pieces = b.stats().pieces - p0;
  console.log('[bitsom] pieces', pieces, 'figures', F.length);
  window.__bitsomStats = { pieces, figures: F.length };

  return { group, beats, update, clickables, onBeat(i) { if (i === 2) sfx && sfx.play('chime'); } };
}
