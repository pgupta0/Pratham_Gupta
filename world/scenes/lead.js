/* lead.js: Leadership Square. "People follow clarity."
   A civic square (plot centre -62, 0; x -86..-38, z -24..24; camera looks north):
     north   : a classical town hall on a podium: steps with a violet carpet, eight round-brick columns,
               an entablature reading LEADERSHIP SQUARE, a slope-built pediment with a working clock
     middle  : a paved square with ring paving and a medallion; seven tall banner poles on an arc
     south-w : a fountain (trans-blue water, animated jets) with a child watching
     south-e : the mentoring corner: a pergola, a round table, two aspiring students, an easel board,
               and the Techstars award on a plinth that catches the light
     edges   : flagpole, trees, lamps, benches, bollards, flower beds; entry lanes from the streets (z 10.5)
   Beat 0  Pratham stands alone on the medallion; one by one people walk in from both streets and
           form up behind him. When the last one arrives he points ahead and they clap.  People follow / clarity.
   Beat 1  The camera tracks along the arc as seven printed banners unroll one after another, each
           naming a team he led or served in; it ends on the wide view of all seven.        7 teams
   Beat 2  The mentoring corner: Pratham talks with two MBA aspirants at a round table; the easel
           board counts hours saved up to 48; the award on its plinth glints.               48 hrs
   All positions are world studs. */

const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const sm = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
const backOut = v => { v = clamp01(v); const s = 1.9; return 1 + (s + 1) * Math.pow(v - 1, 3) + s * Math.pow(v - 1, 2); };
const VIOLET = '#7C5CFF', VIOLET_D = '#4B33B8', GOLD = '#DBAC34';
const FONT = 'Inter, Arial, Helvetica, sans-serif';

const BANNERS = [   // the seven roles (facts from content.js)
  { org: 'Roar & Conclave', role: 'Senior Member', fact: 'Sponsorship · SBI as title sponsor', bg: '#6A4FE0', icon: 'coin' },
  { org: 'Deans Conference', role: 'Ops & Logistics Head', fact: '2-day summit of global deans', bg: '#B3261E', icon: 'cap' },
  { org: 'Operations Committee', role: 'Senior Member', fact: '48 man-hours saved a week', bg: '#0A3463', icon: 'gear' },
  { org: 'PreQL', role: 'AI & Analytics', fact: 'AI campaign tracker', bg: '#067E80', icon: 'chart' },
  { org: 'Theomi', role: 'Mentor', fact: 'MBA aspirants', bg: '#D9661A', icon: 'book' },
  { org: 'Techstars Delhi', role: 'Organising Committee', fact: 'Outreach & Partnerships', bg: '#1F6B3A', icon: 'star' },
  { org: 'Rotaract', role: 'Vice President', fact: '#1 of 60+ clubs', bg: '#A8407E', icon: 'ring' },
];

export async function build(ctx) {
  const { THREE, b, C, PH, tree, crowd, quality, rng, sfx } = ctx;
  const low = quality === 'low', hi = !low;
  const group = new THREE.Group();
  const P0 = b.stats().pieces;
  const R = rng, pick = a => a[Math.floor(R() * a.length)];
  const CX = -62, SQZ = 9;                 // centre of the square (the medallion)

  /* ---------------------------------------------------------------- helpers */
  const text = (g, s, x, y, size, col, weight = 800, align = 'center', font = FONT) => { g.fillStyle = col; g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  const wrap = (g, s, maxW, size, weight = 800) => {
    g.font = `${weight} ${size}px ${FONT}`;
    const words = s.split(' '), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur); return lines;
  };
  const lamp = (x, z, y = 1, n = 6) => {
    b.plate(x - 1, y, z - 1, 2, 2, C.darkGray);
    for (let j = 0; j < n; j++) b.round(x - .5, y + 1 + j * 3, z - .5, C.black, { h: 3, studs: false });
    const top = y + 1 + n * 3;
    b.plate(x - 1, top, z - 1, 2, 2, C.black, { studs: false });
    b.round(x - .5, top + 1, z - .5, C.tYellow, { h: 2, mat: 'glow', studs: false });
    b.cone(x - .5, top + 3, z - .5, C.black, { h: 2 });
  };
  const bench = (x, z, facing) => {      // 4 long along z (facing 'e'|'w') or along x (facing 'n'|'s')
    const alongZ = facing === 'e' || facing === 'w';
    if (alongZ) {
      b.brick(x, 1, z, 2, 1, C.darkGray, { h: 2, studs: false }); b.brick(x, 1, z + 3, 2, 1, C.darkGray, { h: 2, studs: false });
      b.plate(x, 3, z, 2, 4, C.reddishBrown, { studs: false }); b.tile(x, 3, z, 2, 4, C.reddishBrown);
      b.brick(facing === 'e' ? x : x + 1, 4, z, 1, 4, C.reddishBrown, { h: 3 });
    } else {
      b.brick(x, 1, z, 1, 2, C.darkGray, { h: 2, studs: false }); b.brick(x + 3, 1, z, 1, 2, C.darkGray, { h: 2, studs: false });
      b.tile(x, 3, z, 4, 2, C.reddishBrown);
      b.brick(x, 4, facing === 's' ? z : z + 1, 4, 1, C.reddishBrown, { h: 3 });
    }
  };
  const flowers = (x0, z0, sx, sz, y = 1) => {
    b.plates(x0, y, z0, sx, sz, C.reddishBrown, { studs: false });
    b.plates(x0, y + 1, z0, sx, sz, C.darkGreen);
    if (hi) for (let i = 0; i < sx; i++) for (let k = 0; k < sz; k++) {
      if (R() < .55) b.round(x0 + i, y + 2, z0 + k, pick([C.coral, C.yellow, C.white, C.magenta, C.lavender, C.orange]), { h: 1 });
      else if (R() < .5) b.leaf(x0 + i + .5, y + 3, z0 + k + .5, .55, pick([C.green, C.brightGreen]));
    }
  };

  /* ---------------------------------------------------------------- ground: ring paving */
  const pave = (cx, cz) => {
    const dx = cx - CX, dz = cz - SQZ, d = Math.hypot(dx, dz);
    if (d < 2) return C.gold;
    if (d < 4.3) return VIOLET_D;
    if (d < 6.4) return C.white;
    if (Math.abs(dx) < 3 && cz < 5) return C.white;                         // the walk up to the steps
    const ix = Math.round((cx - 1 + 86) / 2), iz = Math.round((cz - 1 + 9) / 2);
    if (ix % 4 === 0 || iz % 4 === 0) return C.lightGray;
    return (ix + iz) % 2 ? '#D9D6CC' : '#E2DED3';
  };
  for (let x = -86; x < -38; x += 2) for (let z = -9; z < 23; z += 2) b.tile(x, 0, z, 2, 2, pave(x + 1, z + 1));
  b.tiles(-86, 0, 23, 48, 1, C.darkGray);
  // grass beside the hall: tidy hedges and beds
  if (hi) {
    for (const x0 of [-86, -44]) { for (let z = -24; z < -11; z += 2) b.brick(x0, 0, z, 1, 2, C.darkGreen, { h: 3 }); }
  }

  /* ---------------------------------------------------------------- the town hall */
  const HX0 = -80, HX1 = -44;            // podium x span (36)
  // podium (hollow): front, sides, top strips
  b.wall(HX0, 0, -12, 36, 'x', 2, [C.lightGray, C.white]);
  b.wall(HX0, 0, -24, 12, 'z', 2, [C.lightGray, C.white]); b.wall(HX1 - 1, 0, -24, 12, 'z', 2, [C.lightGray, C.white]);
  b.tiles(HX0, 6, -24, 2, 8, C.white); b.tiles(-46, 6, -24, 2, 8, C.white);
  // steps (two tiers) with a violet carpet
  b.fill(-72, 0, -11, 8, 4, 1, C.white, { top: 'tile' }); b.fill(-60, 0, -11, 8, 4, 1, C.white, { top: 'tile' });
  b.fill(-64, 0, -11, 4, 4, 1, VIOLET, { top: 'tile' });
  b.fill(-72, 0, -10, 8, 2, 1, C.white, { top: 'tile' }); b.fill(-60, 0, -10, 8, 2, 1, C.white, { top: 'tile' });
  b.fill(-64, 0, -10, 4, 2, 1, VIOLET, { top: 'tile' });
  b.tiles(-64, 0, -9, 4, 2, VIOLET);
  // porch floor (skip the column bases)
  const COLX = []; for (let i = 0; i < 8; i++) COLX.push(-77 + i * 4);
  for (let x = HX0; x < HX1; x++) {
    const carpet = x >= -64 && x < -60;
    b.tile(x, 6, -16, 1, 3, carpet ? VIOLET : (x % 2 ? C.white : '#E4E1D8'));
    if (!COLX.some(c => x >= c && x < c + 2)) b.tile(x, 6, -13, 1, 2, carpet ? VIOLET : (x % 2 ? C.white : '#E4E1D8'));
  }
  // body walls: tan with white base and top bands; tall windows and a central door
  const BODY = [C.white, C.tan, C.tan, C.tan, C.tan, C.tan, C.tan, C.white];
  const holes = [{ at: 3, len: 4, from: 2, to: 6 }, { at: 8, len: 4, from: 2, to: 6 }, { at: 20, len: 4, from: 2, to: 6 }, { at: 25, len: 4, from: 2, to: 6 }, { at: 13, len: 6, from: 0, to: 5 }];
  b.wall(-78, 6, -17, 32, 'x', 8, BODY, { holes });
  b.wall(-78, 30, -17, 32, 'x', 2, C.white, { h: 1 });
  b.wall(-78, 6, -24, 7, 'z', 8, BODY); b.wall(-47, 6, -24, 7, 'z', 8, BODY);
  b.wall(-77, 6, -24, 30, 'x', 8, C.tan);
  b.wall(-78, 30, -24, 7, 'z', 2, C.white, { h: 1 }); b.wall(-47, 30, -24, 7, 'z', 2, C.white, { h: 1 });
  for (const at of [3, 8, 20, 25]) {
    for (let r = 2; r < 6; r++) b.brick(-78 + at, 6 + r * 3, -17, 4, 1, C.tLightBlue, { mat: 'trans', studs: false });
    b.plate(-78 + at - .5, 11, -16.6, 5, 1, C.white, { studs: false });          // sill
    if (hi) b.round(-78 + at + 1.5, 15, -16.4, C.white, { h: 9, studs: false });  // mullion
  }
  // the door: two violet-brown leaves under a glowing fanlight
  b.brick(-65, 6, -16.7, 3, .5, C.reddishBrown, { h: 12, studs: false }); b.brick(-62, 6, -16.7, 3, .5, C.reddishBrown, { h: 12, studs: false });
  b.brick(-65, 18, -16.9, 6, .6, C.tYellow, { h: 3, mat: 'glow', studs: false });
  if (hi) { b.round(-62.8, 11, -16.4, GOLD, { h: 1, mat: 'metal', studs: false }); b.round(-62.2, 11, -16.4, GOLD, { h: 1, mat: 'metal', studs: false }); }
  // columns: base plate, seven round bricks, capital
  for (const x of COLX) {
    b.plate(x, 6, -13, 2, 2, C.white, { studs: false });
    for (let j = 0; j < 7; j++) b.round(x, 7 + j * 3, -13, C.white, { d: 2, h: 3, studs: false });
    b.plate(x, 28, -13, 2, 2, C.white, { studs: false });
  }
  // entablature, frieze, cornice
  b.fill(-79, 29, -16, 34, 3, 5, C.white);
  b.print(-74, 29.25, -11, 24, .95, (g, W, H) => {
    g.fillStyle = '#F4F1E8'; g.fillRect(0, 0, W, H);
    text(g, 'LEADERSHIP  SQUARE', W / 2, H * .55, H * .72, '#3A2A7A', 700, 'center', 'Georgia, "Times New Roman", serif');
  }, { face: 's', px: 72 });
  b.plates(HX0, 32, -24, 36, 14, C.white);
  // pediment: stacked slopes (a copper-green roof), white tympanum
  const ROOF = C.sandGreen;
  const PX0 = -79, PW = 34;
  for (let r = 0; r < 8; r++) {
    const y = 33 + r * 3, xl = PX0 + 2 * r, xr = PX0 + PW - 2 - 2 * r;
    b.slope(xl, y, -24, 13, 'w', ROOF); b.slope(xr, y, -24, 13, 'e', ROOF);
    if (xr - xl - 2 > 0) b.wall(xl + 2, y, -12, xr - xl - 2, 'x', 1, C.white);
  }
  b.tiles(-63, 57, -24, 2, 13, ROOF);
  if (hi) { b.cone(-62.5, 58, -12, GOLD, { h: 3, mat: 'metal' }); b.round(PX0, 33, -12, C.white, { h: 2 }); b.round(PX0 + PW - 1, 33, -12, C.white, { h: 2 }); }
  // the clock in the tympanum (print + animated hands)
  const CLK = { x: CX, y: 16.0, z: -10.96 };
  b.print(CX - 1.9, (CLK.y - 1.9) / PH, -11, 3.8, 3.8, (g, w, h) => {
    g.clearRect(0, 0, w, h); const c = w / 2;
    g.fillStyle = '#C9A13A'; g.beginPath(); g.arc(c, c, c * .98, 0, 7); g.fill();
    g.fillStyle = '#FBF7EA'; g.beginPath(); g.arc(c, c, c * .86, 0, 7); g.fill();
    g.strokeStyle = '#1E2226';
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r0 = i % 5 ? c * .78 : c * .68; g.lineWidth = i % 5 ? w * .006 : w * .024; g.beginPath(); g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); g.lineTo(c + Math.sin(a) * c * .84, c - Math.cos(a) * c * .84); g.stroke(); }
    const RN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; text(g, RN[i], c + Math.sin(a) * c * .53, c - Math.cos(a) * c * .53, w * .075, '#1E2226', 700, 'center', 'Georgia, serif'); }
  }, { face: 's', transparent: true, px: 96 });
  const handMat = new THREE.MeshStandardMaterial({ color: '#1E2226', roughness: .4 });
  const hourG = new THREE.BoxGeometry(.2, 1.0, .06); hourG.translate(0, .38, 0);
  const minG = new THREE.BoxGeometry(.13, 1.45, .06); minG.translate(0, .6, .04);
  const hourH = new THREE.Mesh(hourG, handMat), minH = new THREE.Mesh(minG, handMat);
  const goldM = new THREE.MeshStandardMaterial({ color: '#D8A93A', metalness: .85, roughness: .25 });
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .16, 12).rotateX(Math.PI / 2), goldM);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.92, .13, 8, 40), goldM);
  for (const m of [hourH, minH, hub, rim]) { m.position.set(CLK.x, CLK.y, CLK.z + .05); m.castShadow = true; group.add(m); }
  // flower beds beside the steps, lamps on the step cheeks
  flowers(-80, -11, 8, 2); flowers(-52, -11, 8, 2);
  lamp(-73, -10, 1, 5); lamp(-51, -10, 1, 5);

  /* ---------------------------------------------------------------- flagpole (west of the hall) */
  const FPX = -83, FPZ = -12;
  b.plate(FPX - 1, 0, FPZ - 1, 2, 2, C.darkGray); b.round(FPX - 1, 1, FPZ - 1, C.lightGray, { d: 2, h: 2, studs: false });
  for (let j = 0; j < 15; j++) b.round(FPX - .5, 3 + j * 3, FPZ - .5, C.silver, { h: 3, mat: 'metal', studs: false });
  b.round(FPX - .5, 48, FPZ - .5, GOLD, { h: 1, mat: 'metal' });
  const flagCv = document.createElement('canvas'); flagCv.width = 256; flagCv.height = 168;
  { const g = flagCv.getContext('2d'); g.fillStyle = VIOLET; g.fillRect(0, 0, 256, 168); g.fillStyle = '#5A3FD0'; g.fillRect(0, 0, 256, 18); g.fillRect(0, 150, 256, 18);
    g.strokeStyle = '#F2CD37'; g.lineWidth = 10; g.beginPath(); g.arc(128, 84, 42, 0, 7); g.stroke();
    g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(112 + (i % 2) * 32, 68 + Math.floor(i / 2) * 32, 10, 0, 7); g.fill(); } }
  const flagTex = new THREE.CanvasTexture(flagCv); flagTex.colorSpace = THREE.SRGBColorSpace;
  const flagG = new THREE.PlaneGeometry(4, 2.6, 14, 4); flagG.translate(2, 0, 0);
  const flagX0 = Float32Array.from(flagG.attributes.position.array);
  const flag = new THREE.Mesh(flagG, new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: .75 }));
  flag.position.set(FPX + .1, 17.6, FPZ); flag.rotation.y = -.35; flag.castShadow = true; group.add(flag);

  /* ---------------------------------------------------------------- trees, lamps, benches, bollards */
  if (hi) {
    tree(b, -83.5, -20, 0, 'round', 1.15, R); tree(b, -40.5, -20, 0, 'round', 1.15, R); tree(b, -40.5, -14, 0, 'pine', 1, R);
    tree(b, -84, 21.5, 0, 'round', 1.05, R); tree(b, -54.8, 22.6, 0, 'round', .85, R);
    lamp(-85, -6); lamp(-39, -6); lamp(-85, 23);
    bench(-86, 0, 'e'); bench(-40, -2, 'w'); bench(-86, 14, 'e');
    for (const x of [-85.5, -38.5]) for (let z = -8; z < 22; z += 3) { if (z > 7 && z < 14) continue; b.round(x - .5, 1, z, C.darkGray, { h: 3, studs: false }); b.round(x - .5, 4, z, C.white, { h: 1 }); }
    flowers(-60, 21, 4, 2); flowers(-80, 21, 2, 2);
  } else {
    tree(b, -83.5, -20, 0, 'round', 1.1, R); tree(b, -40.5, -20, 0, 'round', 1.1, R);
  }

  /* ---------------------------------------------------------------- the fountain (south-west) */
  const FX = -76, FZ = 17;
  for (let i = -5; i < 5; i++) for (let k = -5; k < 5; k++) {
    const d = Math.hypot(i + .5, k + .5);
    if (d >= 3.2 && d < 4.5) { b.brick(FX + i, 1, FZ + k, 1, 1, C.white, { h: 3, studs: false }); b.tile(FX + i, 4, FZ + k, 1, 1, (i + k) % 2 ? C.sand : C.white); }
    else if (d < 3.2) { b.plate(FX + i, 1, FZ + k, 1, 1, C.blue, { studs: false }); b.tile(FX + i, 2, FZ + k, 1, 1, C.tBlue, { mat: 'trans' }); }
  }
  b.round(FX - 1, 3, FZ - 1, C.white, { d: 2, h: 3, studs: false }); b.round(FX - 1, 6, FZ - 1, C.white, { d: 2, h: 1, studs: false });
  b.round(FX - 2, 7, FZ - 2, C.white, { d: 4, h: 1, studs: false });
  b.round(FX - 1.5, 8, FZ - 1.5, C.tBlue, { d: 3, h: 1, mat: 'trans', studs: false });
  b.round(FX - .5, 8, FZ - .5, C.white, { h: 3, studs: false });
  b.round(FX - .5, 11, FZ - .5, C.tBlue, { h: 1, mat: 'trans', studs: false });
  // droplets: 6 jets arcing from the top into the basin + a spill ring from the bowl
  const NJ = low ? 18 : 36, NS = low ? 8 : 16;
  const dropIM = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 8, 6), new THREE.MeshStandardMaterial({ color: '#9FE6F2', roughness: .05, transparent: true, opacity: .8, emissive: '#2A7A9A', emissiveIntensity: .25 }), NJ + NS);
  dropIM.frustumCulled = false; group.add(dropIM);
  const dummy = new THREE.Object3D();
  const TOPY = 12 * PH, BASY = 3 * PH;
  function fountain(t) {
    for (let i = 0; i < NJ; i++) {
      const jet = i % 6, a = jet / 6 * Math.PI * 2 + .3, u = ((t * .7 + Math.floor(i / 6) / (NJ / 6)) % 1);
      const r = .3 + u * 2.7, y = TOPY + 1.6 * u - (TOPY + 1.6 - BASY) * u * u;
      dummy.position.set(FX + Math.cos(a) * r, y, FZ + Math.sin(a) * r); dummy.scale.setScalar(1 - u * .3); dummy.updateMatrix(); dropIM.setMatrixAt(i, dummy.matrix);
    }
    for (let i = 0; i < NS; i++) {
      const a = i / NS * Math.PI * 2, u = ((t * 1.1 + (i % 3) / 3) % 1);
      dummy.position.set(FX + Math.cos(a) * (2.05 + u * .35), 3.2 - u * u * 2.0, FZ + Math.sin(a) * (2.05 + u * .35)); dummy.scale.set(.8, 1.6, .8); dummy.updateMatrix(); dropIM.setMatrixAt(NJ + i, dummy.matrix);
    }
    dropIM.instanceMatrix.needsUpdate = true;
  }

  /* ---------------------------------------------------------------- the mentoring corner (south-east) */
  // wooden deck, pergola with vines and string lights
  for (let x = -53; x < -40; x++) b.tile(x, 1, 12, 1, 10, x % 2 ? C.nougat : '#C07F55');
  const DY = 2;                                  // deck top (plates)
  for (const [px, pz] of [[-53, 13.5], [-41, 13.5], [-53, 21], [-41, 21]]) for (let j = 0; j < 6; j++) b.brick(px, DY + j * 3, pz, 1, 1, C.reddishBrown, { studs: false });
  b.plates(-53, 20, 13.5, 13, 1, C.reddishBrown, { studs: false }); b.plates(-53, 20, 21, 13, 1, C.reddishBrown, { studs: false });
  for (let x = -52; x < -41; x += 2) b.plate(x, 21, 13, 1, 9, C.nougat);
  if (hi) {
    for (let i = 0; i < 12; i++) b.leaf(-52.5 + R() * 11.5, 22.3, 14.2 + R() * 7, .9 + R() * .5, pick([C.green, C.brightGreen, C.darkGreen]));
    for (let x = -52; x < -41; x += 2) { b.leaf(x + .5, 18.6, 14, .45, C.green); }
    const bulbG = new THREE.SphereGeometry(.17, 10, 8), bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, .9), toneMapped: false });
    for (let x = -52.3; x < -40.5; x += 1.3) { const u = (x + 52.3) / 11.8, m = new THREE.Mesh(bulbG, bulbM); m.position.set(x, 7.75 - Math.sin(u * Math.PI * 3) ** 2 * .45, 13.85); group.add(m); }
  }
  // round table, stools, books, cups, a laptop
  const TX = -46.5, TZ = 16.8;
  b.plate(TX - 1, DY, TZ - 1, 2, 2, C.darkGray, { studs: false });
  b.round(TX - .5, DY + 1, TZ - .5, C.darkGray, { h: 4, studs: false });
  b.round(TX - 2, DY + 5, TZ - 2, C.white, { d: 4, h: 1, studs: false });
  const TOP = DY + 6;
  const stool = (x, z) => { b.round(x - .5, DY, z - .5, C.darkGray, { h: 3, studs: false }); b.round(x - 1, DY + 3, z - 1, C.reddishBrown, { d: 2, h: 1, studs: false }); };
  const STU = [[-49.3, 18.6], [-43.7, 18.6]];
  for (const [x, z] of STU) stool(x, z);
  b.tile(TX - 1.6, TOP, TZ - .9, 1.2, .8, C.red); b.tile(TX - 1.5, TOP + 1, TZ - .85, 1, .7, C.white);
  b.round(TX + .7, TOP, TZ - 1.2, C.white, { h: 1, studs: false }); b.round(TX - 1.3, TOP, TZ + .8, C.white, { h: 1, studs: false });
  b.tile(TX + .3, TOP, TZ + .3, 1.6, 1.1, C.darkGray);
  b.brick(TX + .3, TOP, TZ + .15, 1.6, .15, C.darkGray, { h: 3, studs: false });
  const laptop = b.print(TX + .35, TOP + .15, TZ + .31, 1.5, 1.0, (g, W, H) => { g.fillStyle = '#10162A'; g.fillRect(0, 0, W, H); g.fillStyle = VIOLET; g.fillRect(W * .08, H * .12, W * .84, H * .16); for (let i = 0; i < 5; i++) { g.fillStyle = i === 4 ? '#8EE35A' : '#5D6B8A'; g.fillRect(W * (.12 + i * .16), H * (.85 - .1 * (i + 1)), W * .1, H * .1 * (i + 1)); } }, { face: 's', glow: true, px: 80 });
  // easel board: hours given back to the team every week (counts up in beat 2)
  b.brick(-51.9, DY, 13.2, .4, .4, C.reddishBrown, { h: 12, studs: false }); b.brick(-48.7, DY, 13.2, .4, .4, C.reddishBrown, { h: 12, studs: false });
  b.brick(-52.1, DY + 6, 13.5, 3.8, .5, C.reddishBrown, { h: 1, studs: false });
  b.brick(-52.1, DY + 7, 13.5, 3.8, .3, C.white, { h: 6, studs: false });
  let hrs = 48, hrsDrawn = -1;
  const board = b.print(-52.0, DY + 7.1, 13.81, 3.6, 2.3, (g, W, H) => {
    g.fillStyle = '#FBFBF7'; g.fillRect(0, 0, W, H);
    text(g, 'OPS COMMITTEE · HOURS SAVED / WEEK', W * .05, H * .1, H * .075, '#3A2A7A', 800, 'left');
    const k = hrs / 48;
    text(g, String(hrs), W * .2, H * .45, H * .42, hrs >= 48 ? '#1F7A2E' : '#3A2A7A', 900);
    text(g, 'man-hours', W * .2, H * .72, H * .1, '#555', 700);
    for (let i = 0; i < 7; i++) { const v = Math.min(1, Math.max(0, k * 7 - i)); g.fillStyle = i % 2 ? VIOLET : '#9C86FF'; const bh = H * .5 * (i + 1) / 7 * v; g.fillRect(W * (.43 + i * .075), H * .82 - bh, W * .055, bh); }
    g.strokeStyle = '#1E2226'; g.lineWidth = H * .012; g.beginPath(); g.moveTo(W * .41, H * .2); g.lineTo(W * .41, H * .83); g.lineTo(W * .96, H * .83); g.stroke();
    text(g, 'Theomi · mentoring MBA aspirants', W * .05, H * .93, H * .065, '#888', 700, 'left');
  }, { face: 's', px: 110 });
  // the award plinth (Techstars Startup Weekend) with a slowly turning trophy
  b.fill(-44, DY, 12, 2, 6, 2, C.white, { kind: 'brick' }); b.tiles(-44, DY + 6, 12, 2, 2, C.black);
  b.plate(-44.5, DY, 11.5, 3, 3, C.lightGray, { studs: false });
  b.print(-43.9, DY + 1.4, 14, 1.8, 1.6, (g, W, H) => {
    g.fillStyle = '#20232A'; g.fillRect(0, 0, W, H); g.strokeStyle = GOLD; g.lineWidth = W * .03; g.strokeRect(W * .05, H * .05, W * .9, H * .9);
    text(g, 'TECHSTARS', W / 2, H * .22, H * .14, '#F2CD37', 900); text(g, 'STARTUP WEEKEND', W / 2, H * .38, H * .09, '#F2CD37', 800);
    ['Outstanding', 'Professional', 'Development', 'Award'].forEach((s, i) => text(g, s, W / 2, H * (.55 + i * .1), H * .085, '#fff', 700));
  }, { face: 's', px: 120 });
  const trA = ctx.assembly();
  trA.round(-1, 0, -1, C.black, { d: 2, h: 1, studs: false });
  trA.round(-1, 1, -1, GOLD, { d: 2, h: 1, mat: 'metal', studs: false });
  trA.round(-.5, 2, -.5, GOLD, { h: 2, mat: 'metal', studs: false });
  trA.round(-1, 4, -1, GOLD, { d: 2, h: 2, mat: 'metal', studs: false });
  trA.round(-1, 6, -1, '#E9C24E', { d: 2, h: 1, mat: 'metal', studs: false });
  trA.brick(-1.5, 4, -.2, .5, .4, GOLD, { h: 2, mat: 'metal', studs: false }); trA.brick(1, 4, -.2, .5, .4, GOLD, { h: 2, mat: 'metal', studs: false });
  trA.cone(-.5, 7, -.5, GOLD, { h: 2, mat: 'metal' });
  const trophy = trA.finish(); trophy.position.set(-43, (DY + 7) * PH, 13); group.add(trophy);
  // the glint: a star sprite that flares as the trophy turns into the sun
  const gc = document.createElement('canvas'); gc.width = gc.height = 128;
  { const g = gc.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(.18, 'rgba(255,225,140,.75)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(255,248,220,.95)'; for (const [w, h] of [[128, 5], [5, 128]]) g.fillRect(64 - w / 2, 64 - h / 2, w, h); }
  const glintTex = new THREE.CanvasTexture(gc); glintTex.colorSpace = THREE.SRGBColorSpace;
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
  glint.position.set(-43.6, (DY + 13) * PH, 13.7); glint.scale.setScalar(.01); group.add(glint);
  // pots by the corner
  if (hi) { for (const [x, z] of [[-53, 23], [-40, 11]]) { b.round(x, 1, z, C.reddishBrown, { d: 1, h: 3, studs: false }); b.leaf(x + .5, 5, z + .5, .9, C.brightGreen); } }

  /* ---------------------------------------------------------------- street life: lemonade cart, bike rack, pigeons */
  if (hi) {
    // a lemonade cart at the south edge of the square
    const KX = -69.5;
    b.round(KX + .5, 1, 19, C.black, { h: 2, studs: false }); b.round(KX + 3.5, 1, 19, C.black, { h: 2, studs: false });
    b.fill(KX, 2, 18.5, 4, 6, 2, C.white, { kind: 'plate' }); b.brick(KX, 2, 20.5, 4, .2, VIOLET, { h: 6, studs: false });
    b.tiles(KX, 8, 18.5, 4, 2, C.yellow);
    for (let i = 0; i < 3; i++) b.round(KX + .5 + i * 1.2, 9, 19, i === 1 ? C.lime : C.yellow, { h: 2, mat: 'trans', studs: false });
    b.round(KX + 2, 8, 20, C.lightGray, { h: 3, studs: false }); b.round(KX + 2, 11, 20, C.lightGray, { h: 3, studs: false });
    b.cone(KX, 14, 18, C.white, { d: 4, h: 2 }); b.round(KX + 1.5, 16, 19.5, C.yellow, { h: 1 });
    b.print(KX + .1, 3, 20.71, 3.8, 1.2, (g, W, H) => { g.fillStyle = VIOLET; g.fillRect(0, 0, W, H); text(g, 'LEMONADE', W / 2, H * .55, H * .55, '#FFE680', 900); }, { face: 's', px: 80 });
    // bike rack with two bikes (east edge, by the hall)
    for (let z = -7; z < 1; z += 2) b.round(-41.5, 1, z, C.silver, { h: 3, mat: 'metal', studs: false });
    for (const [z, c] of [[-6.6, C.red], [-2.6, C.azure]]) {
      b.round(-44.5, 1, z, C.black, { d: 2, h: 1, studs: false }); b.round(-44.5, 1, z + 2.2, C.black, { d: 2, h: 1, studs: false });
      b.brick(-44, 3, z + .5, 1, 3, c, { h: 1, studs: false }); b.brick(-44, 4, z + .5, 1, .6, C.black, { h: 2, studs: false }); b.brick(-44, 4, z + 2.4, 1, .4, c, { h: 3, studs: false });
    }
  }
  const NP = hi ? 7 : 0;
  const pigBody = new THREE.InstancedMesh(new THREE.SphereGeometry(.26, 10, 8).scale(1, .8, 1.45), new THREE.MeshStandardMaterial({ color: '#7D8696', roughness: .5 }), Math.max(1, NP));
  const pigHead = new THREE.InstancedMesh(new THREE.SphereGeometry(.14, 8, 6), new THREE.MeshStandardMaterial({ color: '#4E5A70', roughness: .45 }), Math.max(1, NP));
  for (const m of [pigBody, pigHead]) { m.castShadow = true; m.frustumCulled = false; m.count = NP; group.add(m); }
  const PIG = []; for (let i = 0; i < NP; i++) PIG.push({ x: -70 + R() * 18, z: 12.5 + R() * 4.5, a: R() * 6.28, ph: R() * 10 });
  const pM = new THREE.Object3D();
  function pigeons(T) {
    for (let i = 0; i < NP; i++) {
      const P = PIG[i], peck = Math.max(0, Math.sin(T * 2.3 + P.ph)) > .7, hop = (Math.floor(T * 1.5 + P.ph) % 7) === 0;
      const a = P.a + Math.floor(T * .4 + P.ph) * 1.3;
      pM.position.set(P.x, PH + .3 + (hop ? .25 : 0), P.z); pM.rotation.set(0, a, 0); pM.scale.setScalar(1); pM.updateMatrix(); pigBody.setMatrixAt(i, pM.matrix);
      pM.position.set(P.x + Math.sin(a) * (peck ? .45 : .38), PH + (peck ? .3 : .62) + (hop ? .25 : 0), P.z + Math.cos(a) * (peck ? .45 : .38)); pM.updateMatrix(); pigHead.setMatrixAt(i, pM.matrix);
    }
    pigBody.instanceMatrix.needsUpdate = true; pigHead.instanceMatrix.needsUpdate = true;
  }

  /* ---------------------------------------------------------------- the seven banner poles (arc) */
  const POLES = BANNERS.map((bn, i) => { const a = (195 + 25 * i) * Math.PI / 180; return { x: CX + 20 * Math.cos(a), z: SQZ + 14 * Math.sin(a) }; });
  const zArc = x => SQZ - 14 * Math.sqrt(Math.max(0, 1 - ((x - CX) / 20) ** 2));
  const BW = 4, BHt = 8, BTOP = 12.0;
  const rodG = new THREE.CylinderGeometry(.11, .11, BW + .6, 10).rotateZ(Math.PI / 2);
  const rollG = new THREE.CylinderGeometry(1, 1, BW, 14).rotateZ(Math.PI / 2);
  const capG = new THREE.SphereGeometry(.2, 10, 8);
  const banners = POLES.map((p, i) => {
    b.plate(Math.round(p.x) - 1, 1, Math.round(p.z) - 1, 2, 2, C.darkGray);
    b.round(p.x - .5, 2, p.z - .5, C.darkGray, { h: 2, studs: false });
    for (let j = 0; j < 9; j++) b.round(p.x - .5, 4 + j * 3, p.z - .5, C.black, { h: 3, studs: false });
    b.round(p.x - .5, 31, p.z - .5, GOLD, { h: 1, mat: 'metal', studs: false }); b.cone(p.x - .5, 32, p.z - .5, GOLD, { h: 2, mat: 'metal' });
    const bn = BANNERS[i];
    const cv = document.createElement('canvas'); cv.width = 384; cv.height = 768;
    const g = cv.getContext('2d'), W = 384, H = 768;
    g.clearRect(0, 0, W, H);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(W / 2, H - 70); g.lineTo(0, H); g.closePath();
    g.fillStyle = bn.bg; g.fill();
    g.save(); g.clip();
    const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(0,0,0,.18)'); gr.addColorStop(.25, 'rgba(255,255,255,.06)'); gr.addColorStop(.7, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.restore();
    g.strokeStyle = '#F2CD37'; g.lineWidth = 9;
    g.beginPath(); g.moveTo(16, 16); g.lineTo(W - 16, 16); g.lineTo(W - 16, H - 26); g.lineTo(W / 2, H - 92); g.lineTo(16, H - 26); g.closePath(); g.stroke();
    // emblem
    g.save(); g.translate(W / 2, 120); g.fillStyle = '#F2CD37'; g.strokeStyle = '#F2CD37'; g.lineWidth = 9;
    if (bn.icon === 'coin') { g.beginPath(); g.arc(0, 0, 44, 0, 7); g.stroke(); text(g, '₹', 0, 4, 58, '#F2CD37', 900); }
    else if (bn.icon === 'cap') { g.beginPath(); g.moveTo(-56, -6); g.lineTo(0, -32); g.lineTo(56, -6); g.lineTo(0, 20); g.closePath(); g.fill(); g.fillRect(-28, 4, 56, 30); g.fillRect(44, -6, 6, 40); }
    else if (bn.icon === 'gear') { for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * Math.PI / 4); g.fillRect(-9, -50, 18, 20); g.restore(); } g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); g.fillStyle = bn.bg; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill(); }
    else if (bn.icon === 'chart') { for (let k = 0; k < 4; k++) g.fillRect(-48 + k * 26, 30 - (k + 1) * 17, 18, (k + 1) * 17); g.fillRect(-56, 32, 112, 6); }
    else if (bn.icon === 'book') { g.beginPath(); g.moveTo(-56, -30); g.quadraticCurveTo(-28, -40, 0, -26); g.lineTo(0, 34); g.quadraticCurveTo(-28, 22, -56, 30); g.closePath(); g.fill(); g.beginPath(); g.moveTo(56, -30); g.quadraticCurveTo(28, -40, 4, -26); g.lineTo(4, 34); g.quadraticCurveTo(28, 22, 56, 30); g.closePath(); g.fill(); }
    else if (bn.icon === 'star') { g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 22 : 50, a = k / 10 * Math.PI * 2 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); }
    else { g.beginPath(); g.arc(0, 0, 42, 0, 7); g.stroke(); for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * Math.PI / 3); g.fillRect(-6, -54, 12, 22); g.restore(); } g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill(); }
    g.restore();
    text(g, '0' + (i + 1), W / 2, 205, 30, 'rgba(255,255,255,.75)', 800);
    // org name (auto size), divider, role, fact
    let size = 76, lines;
    for (;;) { lines = wrap(g, bn.org, W - 70, size, 900); g.font = `900 ${size}px ${FONT}`; if (lines.length <= 3 && lines.every(l => g.measureText(l).width <= W - 60)) break; size -= 4; }
    let y = 300 - (lines.length - 1) * size * .5;
    lines.forEach((l, k) => text(g, l, W / 2, y + k * size * 1.02, size, '#FFFFFF', 900));
    y += (lines.length - 1) * size * 1.02 + size * .5 + 30;
    g.fillStyle = '#F2CD37'; g.fillRect(W / 2 - 60, y, 120, 7); y += 52;
    let rs = 46, rl; for (;;) { rl = wrap(g, bn.role, W - 70, rs, 800); if (rl.length <= 2 || rs < 30) break; rs -= 3; }
    rl.forEach((l, k) => text(g, l, W / 2, y + k * rs * 1.1, rs, '#F2CD37', 800)); y += rl.length * rs * 1.1 + 22;
    const fl = wrap(g, bn.fact, W - 90, 30, 700); fl.forEach((l, k) => text(g, l, W / 2, y + k * 36, 30, 'rgba(255,255,255,.88)', 700));
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const holder = new THREE.Group(); holder.position.set(p.x, 0, p.z); holder.rotation.y = Math.atan2(CX - p.x, 34 - p.z); group.add(holder);
    const rodTop = new THREE.Mesh(rodG, goldM); rodTop.position.set(0, BTOP, .62); rodTop.castShadow = true; holder.add(rodTop);
    for (const s of [-1, 1]) { const c = new THREE.Mesh(capG, goldM); c.position.set(s * (BW / 2 + .32), BTOP, .62); holder.add(c); }
    const pivot = new THREE.Group(); pivot.position.set(0, BTOP, .62); holder.add(pivot);
    const cloth = new THREE.Group(); pivot.add(cloth);
    const fg = new THREE.PlaneGeometry(BW, BHt); fg.translate(0, -BHt / 2, .02);
    const front = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: tex, alphaTest: .5, roughness: .78 }));
    front.castShadow = true; front.receiveShadow = true; cloth.add(front);
    const back = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: bn.bg, roughness: .8, alphaMap: tex, alphaTest: .5 }));
    back.rotation.y = Math.PI; back.position.z = .0; cloth.add(back);
    const roll = new THREE.Mesh(rollG, new THREE.MeshStandardMaterial({ color: bn.bg, roughness: .75 })); roll.castShadow = true; pivot.add(roll);
    return { holder, pivot, cloth, roll, p: 0, x: p.x, z: p.z, snapped: false };
  });
  const setBanner = (B, p, t, i) => {
    const s = Math.max(.012, p);
    B.cloth.scale.y = s;
    const rr = .07 + (1 - Math.min(1, p)) * .28;
    B.roll.scale.set(1, rr, rr); B.roll.position.y = -BHt * s + rr * .2;
    B.pivot.rotation.x = p > .95 ? Math.sin(t * 1.3 + i * 1.7) * .035 : 0;
  };

  /* ---------------------------------------------------------------- figures */
  const FY = PH;                                    // standing on the paving
  const F = [];
  const fig = o => { const f = crowd.add(o); if (f) F.push(f); return f; };
  const hero = ctx.hero({ x: CX, y: FY, z: SQZ - .5, ry: 0, pose: 'idle' }); if (hero) F.push(hero);
  // formation slots behind him (a widening wedge); filled back row first
  const ROWS = [
    [[-66.4, -1.2], [-62, -1.2], [-57.6, -1.2]],
    [[-68.6, 1.4], [-64.2, 1.4], [-59.8, 1.4], [-55.4, 1.4]],
    [[-66.4, 4], [-62, 4], [-57.6, 4]],
    [[-64.2, 6.4], [-59.8, 6.4]],
  ];
  const slots = (low ? ROWS.slice(1) : ROWS).flat();
  const LOOKS = [
    { shirt: VIOLET, pants: C.darkBlue, hair: 'short' }, { shirt: C.white, pants: C.black, suit: C.red, hair: 'long' },
    { shirt: C.azure, pants: C.darkTan, hair: 'bun' }, { shirt: VIOLET, pants: C.black, hair: 'long' },
    { shirt: C.darkBlue, pants: C.darkBlue, suit: C.yellow, hair: 'short' }, { shirt: C.coral, pants: C.darkBlue, hair: 'bun' },
    { shirt: C.yellow, pants: C.darkGray, hair: 'cap', hatColor: VIOLET }, { shirt: C.green, pants: C.darkTan, hair: 'short' },
    { shirt: VIOLET, pants: C.darkGray, hair: 'bun' }, { shirt: C.white, pants: C.darkBlue, hair: 'short' },
    { shirt: C.magenta, pants: C.black, hair: 'long' }, { shirt: C.orange, pants: C.darkBlue, hair: 'short' },
  ];
  const SPEED = 5.4, GAP_T = .5, START_T = .9;
  const followers = slots.map(([sx, sz], i) => {
    const side = sx < CX - .1 ? -1 : sx > CX + .1 ? 1 : (i % 2 ? 1 : -1);
    const lane = 10.5 + (i % 3 - 1) * .7;
    const P = [[side < 0 ? -87.5 : -36.5, lane], [side < 0 ? -73 : -51, lane], [sx, sz]];
    const segs = [], lens = []; let L = 0;
    for (let k = 0; k < 2; k++) { const dx = P[k + 1][0] - P[k][0], dz = P[k + 1][1] - P[k][1], l = Math.hypot(dx, dz); segs.push([P[k][0], P[k][1], dx, dz, l, Math.atan2(dx, dz)]); lens.push(l); L += l; }
    const f = fig(Object.assign({ x: sx, y: FY, z: sz, ry: 0, pose: 'idle' }, LOOKS[i % LOOKS.length]));
    return { f, segs, L, t0: START_T + i * GAP_T, sx, sz };
  }).filter(o => o.f);
  const T_ALL = followers.reduce((m, o) => Math.max(m, o.t0 + o.L / SPEED), 0);
  // the two aspiring students at the table
  const students = STU.map(([x, z], i) => fig({ x, y: DY * PH + 1.65 - .36, z, ry: Math.atan2(TX - x, TZ - 2.6 - z), pose: 'sit', shirt: i ? C.azure : C.coral, pants: C.darkBlue, hair: i ? 'short' : 'long', hairColor: i ? '#3B2A20' : '#1E2226' }));
  // life around the square
  const kid = hi ? fig({ x: -76.5, y: FY, z: 11.6, ry: Math.PI - .2, pose: 'point', shirt: C.yellow, pants: C.blue, hair: 'cap', hatColor: C.red, s: .82 }) : null;
  const reader = hi ? fig({ x: -84.2, y: 1.6 - .36 + .0, z: 2, ry: Math.PI / 2, pose: 'sit', shirt: C.teal, pants: C.darkGray, hair: 'bun' }) : null;
  const sitter2 = hi ? fig({ x: -84.2, y: 1.6 - .36, z: 15.2, ry: Math.PI / 2, pose: 'sit', shirt: C.red, pants: C.black, hair: 'short' }) : null;
  const strollers = hi ? [fig({ x: -70, y: FY, z: 19.6, pose: 'walk', shirt: C.lavender, pants: C.darkBlue, hair: 'long' })] : [];

  const clickables = [{ object: trophy, onClick() { spinKick = 1; sfx && sfx.play('chime'); } }];
  let spinKick = 0;

  /* ---------------------------------------------------------------- beats */
  const CAM1 = { pos: [-55.2, 11, 21], look: [-79, 8.2, 7], fov: 32, aperture: .0012 };
  const beats = [
    { cam: { pos: [-59, 17, 49], look: [-62.5, 6.8, 2], fov: 36, aperture: .0005 },
      title: { kicker: 'Leadership', big: 'People follow clarity.', small: 'From Rotaract to BITSoM' }, mood: 'golden', hold: 9 },
    { cam: CAM1, title: { big: 'They chose to follow.', small: 'Seven roles, from Vice President to mentor' }, mood: 'golden', hold: 10 },
    { cam: { pos: [-48.2, 7.4, 32.5], look: [-46.1, 4.1, 15], fov: 30, aperture: .0015 },
      title: { big: 'Give people their week back.', small: '48 man-hours saved every week' }, mood: 'day', hold: 8 },
  ];
  const sweep = (S, out) => {   // beat 1 camera: track along the arc as banners unroll, then pull back wide
    const k = sm((S - .5) / 7.6), lx = -79 + 34 * k, lz = zArc(lx) + 1.5;
    let px = CX - (lx - CX) * .4, py = 11, pz = 21, ly = 8.2;
    const w = sm((S - 9) / 2.6);
    out.look[0] = lx + (CX - lx) * w; out.look[1] = ly + (7.5 - ly) * w; out.look[2] = lz + (1 - lz) * w;
    out.pos[0] = px + (CX - px) * w; out.pos[1] = py + (12.5 - py) * w; out.pos[2] = pz + (52 - pz) * w;
    out.fov = 32 + 6 * w;
  };

  let mode = 0, cheered = false;
  const place = (f, x, z, ry, pose) => { f.x = x; f.z = z; f.ry = ry; f.pose = pose; f.visible = true; };
  function update(dt, t, s) {
    if (!s.here) return;
    if (s.beat >= 0) mode = s.beat;
    const S = s.beat >= 0 ? s.since : 99;
    const T = Math.floor(t * 12) / 12, ST = Math.floor(S * 12) / 12;

    // clock, flag, fountain
    const minutes = 10 * 60 + 8 + T * .5;
    minH.rotation.z = -(minutes % 60) / 60 * Math.PI * 2; hourH.rotation.z = -((minutes / 60) % 12) / 12 * Math.PI * 2;
    { const pa = flagG.attributes.position; for (let i = 0; i < pa.count; i++) { const x = flagX0[i * 3]; pa.array[i * 3 + 2] = Math.sin(x * 1.6 - T * 5.2) * .22 * (x / 4) + Math.sin(x * 3.1 - T * 7) * .05 * (x / 4); } pa.needsUpdate = true; flagG.computeVertexNormals(); }
    fountain(T); if (NP) pigeons(T);

    // camera sweep for beat 1 (the director reads this beat's cam each frame)
    sweep(mode === 1 && s.beat === 1 ? S : 0, CAM1);

    // banners
    banners.forEach((B, i) => {
      let p;
      if (mode === 0) p = 0;
      else if (mode === 1) { const u = 1.0 + i * 1.05; p = backOut((ST - u) / .85); if (ST >= u && !B.snapped && S < 50) { B.snapped = true; sfx && sfx.play('snap'); } }
      else p = 1;
      if (mode !== 1) B.snapped = false;
      setBanner(B, p, T, i);
    });

    // followers
    const S0 = mode === 0 ? ST : 99;
    let allIn = S0 >= T_ALL;
    for (const o of followers) {
      const f = o.f, d = (S0 - o.t0) * SPEED;
      if (d < 0) { f.visible = false; continue; }
      if (d >= o.L) {
        const cel = mode === 0 && S0 > T_ALL + .4 && S0 < T_ALL + 3.4;
        place(f, o.sx, o.sz, 0, cel ? 'clap' : mode === 1 && S > 9 && S < 12 ? 'clap' : 'idle'); continue;
      }
      let dd = d; for (const [x0, z0, dx, dz, l, ry] of o.segs) { if (dd <= l) { place(f, x0 + dx * dd / l, z0 + dz * dd / l, ry, 'walk'); break; } dd -= l; }
    }
    if (mode === 0 && allIn && S0 > T_ALL + .3 && !cheered && S0 < 50) { cheered = true; sfx && sfx.play('cheer'); }
    if (mode !== 0) cheered = false;

    // hero
    if (hero) {
      if (mode === 2) { place(hero, TX, TZ - 2.9, 0, 'talk'); hero.y = DY * PH; }
      else {
        hero.y = FY;
        let pose = 'idle', ry = 0;
        if (mode === 0) { pose = allIn && S0 > T_ALL + .2 ? (S0 < T_ALL + 3.6 ? 'point' : 'idle') : (S0 > 1.5 && S0 < 3 ? 'wave' : 'idle'); }
        else { const k = clamp01((ST - .6) / 7.6), bx = -79 + 34 * k; ry = S < 9 ? Math.atan2(bx - CX, zArc(bx) - SQZ) * .55 : 0; pose = S > 9 && S < 12 ? 'cheer' : 'idle'; }
        place(hero, CX, SQZ - .5, ry, pose);
      }
    }
    // students: listen, nod, now and then one talks back
    students.forEach((f, i) => { if (!f) return; f.pose = 'sit'; f.ry = Math.atan2(TX - f.x, TZ - 2.6 - f.z) + (mode === 2 ? Math.sin(T * .9 + i * 2) * .12 : 0); });
    // ambient
    if (kid) kid.pose = Math.floor(T / 3) % 2 ? 'point' : 'cheer';
    strollers.forEach((f, i) => { if (!f) return; const L = 15, u = (T * 1.8 + i * 9) % (2 * L), fw = u < L; f.x = -70 + (fw ? u : 2 * L - u); f.z = 19.6; f.ry = fw ? Math.PI / 2 : -Math.PI / 2; });

    // the easel counter (beat 2 counts up to 48), trophy turn and glint
    const hv = mode === 2 ? Math.round(48 * sm((S - .8) / 3.2)) : 48;
    if (hv !== hrsDrawn) { hrs = hv; hrsDrawn = hv; board.userData.redraw(); }
    if (spinKick > 0) spinKick = Math.max(0, spinKick - dt * .6);
    trophy.rotation.y = T * .5 + spinKick * 9;
    const gp = mode === 2 ? ((S + 1.2) % 3.2) : ((T + .6) % 4.5);
    const fl = gp < .9 ? Math.sin(gp / .9 * Math.PI) : 0;
    glint.scale.setScalar(.01 + fl * (2.6 + spinKick * 2)); glint.material.rotation = T * .6;
    glint.visible = fl > 0.02;
  }

  // initial still: everyone gathered, banners furled
  update(0, 0, { here: true, beat: 0, since: 99 });
  mode = 0;
  const pieces = b.stats().pieces - P0;
  console.log('[lead] pieces', pieces, 'figures', F.length);
  window.__leadStats = { pieces, figures: F.length };

  return { group, beats, update, clickables, onBeat(i) { if (i === 2) sfx && sfx.play('click'); } };
}
