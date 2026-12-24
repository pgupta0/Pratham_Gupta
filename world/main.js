/* main.js: boots the brick film. Builds the world, loads every scene, then hands the camera to the director.
   URL options: ?quality=low|high  ?nopost  ?scene=<id>&beat=<n> (jump)  ?still (no autoplay)  ?shot (test mode: no loader)
                ?only=<id,id> (build only these scenes + ground) */
import * as THREE from 'three';
import { createRenderer } from './render.js';
import { Builder, C, PH, tree, studGeometry } from './bricks.js';
import { Crowd } from './figs.js';
import { sfx } from './sfx.js';
import { Director } from './director.js';
import * as content from './content.js';

// the order the film plays comes from story.js; SEEDS keeps each scene's random details as they were built
import { ORDER as STORY_ORDER } from './story.js';
const SEEDS = ['dtu', 'htl', 'lss', 'bb', 'bitsom', 'lead', 'ailab', 'curious', 'team'];
export const ORDER = STORY_ORDER;
export const PLOT = 48, PITCH = 62;
export const CENTRES = {
  dtu: [-62, 62], htl: [0, 62], lss: [62, 62],
  bb: [62, 0], bitsom: [0, 0], lead: [-62, 0],
  ailab: [-62, -62], curious: [0, -62], team: [62, -62],
};
const params = new URLSearchParams(location.search);
const progress = (p, label) => dispatchEvent(new CustomEvent('film:progress', { detail: { p, label } }));

function detectQuality() {
  const q = params.get('quality'); if (q === 'low' || q === 'high') return q;
  const coarse = matchMedia('(pointer: coarse)').matches, small = Math.min(innerWidth, innerHeight) < 700;
  return coarse || small || (navigator.deviceMemory || 8) < 4 ? 'low' : 'high';
}
function rng(seed = 1) { let s = (seed * 2654435761) >>> 0 || 1; const f = () => ((s ^= s << 13, s ^= s >>> 17, s ^= s << 5) >>> 0) / 4294967296; f.range = (a, b) => a + (b - a) * f(); f.pick = a => a[Math.floor(f() * a.length)]; return f; }

async function start() {
  const quality = detectQuality(), low = quality === 'low';
  const canvas = document.getElementById('film');
  let R;
  try { R = await createRenderer({ canvas, quality }); } catch (e) { dispatchEvent(new CustomEvent('film:fail', { detail: e })); return; }
  const { scene, camera } = R;
  progress(.1, 'Laying the baseplates');
  const b = new Builder({ quality, groundStuds: !low });
  const crowd = new Crowd({ quality, max: low ? 120 : 260 }); scene.add(crowd.group);
  const only = params.get('only') ? params.get('only').split(',') : null;
  // build every block in the city; the film visits only the chapters in story order
  const ids = SEEDS.filter(id => !only || only.includes(id)), playIds = ORDER.filter(id => ids.includes(id));

  // ground: a green baseplate under every scene plot
  for (const id of SEEDS) { const [cx, cz] = CENTRES[id]; b.baseplate(cx - PLOT / 2, cz - PLOT / 2, PLOT, PLOT, C.brightGreen); }

  // Pratham, as in his photo: black suit, white shirt with an open collar, swept-up black hair, light stubble
  const hero = (o = {}) => crowd.add(Object.assign({ shirt: '#1E2226', pants: '#1E2226', suit: '#F4F4F4', tie: false, skin: '#C98E6B', hair: 'quiff', hairColor: '#141414', beard: '#6B4F40', shoes: '#141414', hero: true }, o));
  const ctxBase = { THREE, b, C, PH, tree, crowd, quality, sfx, hero, content, scene, camera, assembly: () => b.assembly() };
  const scenes = {};
  let n = 0;
  // fetch every scene module at once (they build one after another below)
  const mods = Object.fromEntries(ids.map(id => [id, import(`./scenes/${id}.js`)]));
  const townMod = (!only || only.includes('town')) ? import('./town.js') : null;
  mods.__ = Promise.all(Object.values(mods)).catch(() => {});
  const breathe = () => new Promise(r => setTimeout(r, 0));   // let the loader bar repaint between scenes
  for (const id of ids) {
    const [cx, cz] = CENTRES[id];
    const plot = { id, cx, cz, x0: cx - PLOT / 2, z0: cz - PLOT / 2, size: PLOT };
    try {
      const mod = await mods[id];
      const res = await mod.build(Object.assign({}, ctxBase, { plot, rng: rng(SEEDS.indexOf(id) + 7) }));
      if (res.group) { res.group.name = id; scene.add(res.group); }
      scenes[id] = Object.assign({ id, plot }, res);
    } catch (e) {
      console.warn(`[film] scene ${id} not built:`, e);
      scenes[id] = { id, plot, beats: [{ cam: { pos: [cx + 10, 34, cz + 52], look: [cx, 3, cz] }, title: { kicker: content.placeById(id)?.name || id, big: '', small: '' } }] };
    }
    progress(.1 + .7 * (++n / ids.length), 'Building the town');
    await breathe();
  }
  // the streets and town around the scenes (optional module)
  if (!only || only.includes('town')) {
    try { const mod = await townMod; // every shot's camera, so the town keeps lamps and bins out of the line of sight
      const cams = []; for (const id of ids) for (const bt of (scenes[id].beats || [])) if (bt.cam && bt.cam.pos && bt.cam.look) cams.push({ pos: bt.cam.pos.slice(), look: bt.cam.look.slice() });
      const res = await mod.build(Object.assign({}, ctxBase, { rng: rng(99), CENTRES, PLOT, PITCH, cams })); if (res.group) scene.add(res.group); if (res.update) scenes.__town = { id: '__town', beats: [], update: res.update }; }
    catch (e) { console.warn('[film] town not built:', e); }
  }
  progress(.85, 'Snapping the last bricks');
  // the AI Lab shot only names the products now; the products page is one button away
  if (scenes.ailab) scenes.ailab.clickables = [];
  b.finish(scene);
  crowd.update(0);
  progress(.92, 'Lights');

  // level of detail: studs are tiny, so only draw them near the camera (they're most of the triangles)
  const sg = studGeometry(), studMeshes = [];
  scene.traverse(o => { if (o.isInstancedMesh && o.geometry === sg) { if (!o.boundingSphere) o.computeBoundingSphere(); o.castShadow = false; studMeshes.push(o); } });
  let STUD_FAR = low ? 42 : 66; const wp = new THREE.Vector3();
  const studLOD = () => { for (const m of studMeshes) { wp.copy(m.boundingSphere.center).applyMatrix4(m.matrixWorld); m.visible = camera.position.distanceTo(wp) - m.boundingSphere.radius < STUD_FAR; } };
  const director = new Director({ R, scenes, order: playIds, content, sfx, crowd, quality });
  // warm up: compile shaders with one render before showing anything
  await R.ready;
  progress(.96, 'Warming up the lights');
  try { await R.renderer.compileAsync(scene, camera); } catch (e) { R.renderer.compile(scene, camera); }
  // upload every texture (signs, screens, prints) now, so a new scene doesn't stutter when it first appears.
  // Anisotropic filtering keeps text on signs and screens crisp when seen at an angle.
  { const seen = new Set(), aniso = Math.min(8, R.renderer.capabilities.getMaxAnisotropy());
    scene.traverse(o => { const m = o.material; if (!m) return; for (const mm of (Array.isArray(m) ? m : [m])) for (const k of ['map', 'emissiveMap', 'alphaMap', 'normalMap']) { const t = mm[k]; if (t && !seen.has(t)) { seen.add(t); if (t.anisotropy < aniso) { t.anisotropy = aniso; t.needsUpdate = true; } try { R.renderer.initTexture(t); } catch (e) {} } } }); }
  let last = performance.now(), t = 0, frameN = 0;
  // quality governor: if frames are slow, step the look down until the film runs smoothly
  const ms = new Float32Array(24); let mi = 0, warm = 0;
  const govern = (raw) => {
    if (R.level >= 3 || document.hidden || raw > 1000) return;            // tab switches and hitches don't count
    if ((warm += raw) < 700) return;                    // let shaders and textures settle first
    ms[mi++] = raw;
    if (mi < ms.length && (mi < 6 || raw < 80)) return;
    const sample = ms.slice(0, mi);
    mi = 0;
    const med = sample.sort()[sample.length >> 1];
    if (med > 40 && R.level === 0) R.degrade();                           // far too slow: skip a step
    if (med > 21 && R.degrade()) { if (R.level >= 2) STUD_FAR = low ? 32 : 48; console.info('[film] quality level', R.level, 'median ms', med.toFixed(1)); }
  };
  const live = Object.values(scenes);
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = now - last, dt = Math.min(raw / 1000, .1); last = now;
    // nothing to draw while the start page or the text view covers the city: the page stays light, and slow
    // frames there never count against the film's quality
    const b = document.body.classList;
    if (!b.contains('playing') || b.contains('modal') || document.hidden || director.paused) return;
    t += dt;
    govern(raw);
    director.update(dt, t);
    if (director.k < 1 || (frameN & 7) === 0) studLOD();
    frameN++;
    for (const s of live) if (s.update) { try { s.update(dt, t, director.stateFor(s.id)); } catch (e) { console.warn(e); s.update = null; } }
    crowd.update(t);
    R.render(t);
  }
  requestAnimationFrame(n => { last = n; frame(n); });
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  window.__film = {
    R, scenes, director, crowd, b,
    stats: () => { let calls = R.renderer.info.render.calls, tris = R.renderer.info.render.triangles; const per = {}; for (const id of ids) per[id] = { beats: scenes[id].beats.length }; return { calls, tris, figures: crowd.figs.length, per }; },
  };
  progress(1, 'Ready');
  dispatchEvent(new CustomEvent('film:ready'));
  window.__ready = true;
  if (params.get('scene')) director.jump(params.get('scene'), +(params.get('beat') || 0));
}
start().catch(e => { console.error(e); dispatchEvent(new CustomEvent('film:fail', { detail: e })); });
