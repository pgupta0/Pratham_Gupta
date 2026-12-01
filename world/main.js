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

export const ORDER = ['dtu', 'htl', 'lss', 'bb', 'bitsom', 'lead', 'ailab', 'curious', 'team'];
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
  const ids = ORDER.filter(id => !only || only.includes(id));

  // ground: a green baseplate under every scene plot
  for (const id of ORDER) { const [cx, cz] = CENTRES[id]; b.baseplate(cx - PLOT / 2, cz - PLOT / 2, PLOT, PLOT, C.brightGreen); }

  const hero = (o = {}) => crowd.add(Object.assign({ shirt: '#1E2226', pants: '#1E2226', suit: '#FE8A18', skin: '#A0522D', hair: 'short', hairColor: '#141414', shoes: '#141414', hero: true }, o));
  const ctxBase = { THREE, b, C, PH, tree, crowd, quality, sfx, hero, content, scene, camera, assembly: () => b.assembly() };
  const scenes = {};
  let n = 0;
  for (const id of ids) {
    const [cx, cz] = CENTRES[id];
    const plot = { id, cx, cz, x0: cx - PLOT / 2, z0: cz - PLOT / 2, size: PLOT };
    try {
      const mod = await import(`./scenes/${id}.js`);
      const res = await mod.build(Object.assign({}, ctxBase, { plot, rng: rng(ORDER.indexOf(id) + 7) }));
      if (res.group) { res.group.name = id; scene.add(res.group); }
      scenes[id] = Object.assign({ id, plot }, res);
    } catch (e) {
      console.warn(`[film] scene ${id} not built:`, e);
      scenes[id] = { id, plot, beats: [{ cam: { pos: [cx + 10, 34, cz + 52], look: [cx, 3, cz] }, title: { kicker: content.placeById(id)?.name || id, big: '', small: '' } }] };
    }
    progress(.1 + .7 * (++n / ids.length), 'Building the town');
  }
  // the streets and town around the scenes (optional module)
  if (!only || only.includes('town')) {
    try { const mod = await import('./town.js'); const res = await mod.build(Object.assign({}, ctxBase, { rng: rng(99), CENTRES, PLOT, PITCH })); if (res.group) scene.add(res.group); if (res.update) scenes.__town = { id: '__town', beats: [], update: res.update }; }
    catch (e) { console.warn('[film] town not built:', e); }
  }
  progress(.85, 'Snapping the last bricks');
  b.finish(scene);
  crowd.update(0);
  progress(.92, 'Lights');

  // level of detail: studs are tiny, so only draw them near the camera (they're most of the triangles)
  const sg = studGeometry(), studMeshes = [];
  scene.traverse(o => { if (o.isInstancedMesh && o.geometry === sg) { if (!o.boundingSphere) o.computeBoundingSphere(); studMeshes.push(o); } });
  const STUD_FAR = low ? 70 : 105, wp = new THREE.Vector3();
  const studLOD = () => { for (const m of studMeshes) { wp.copy(m.boundingSphere.center).applyMatrix4(m.matrixWorld); m.visible = camera.position.distanceTo(wp) - m.boundingSphere.radius < STUD_FAR; } };
  const director = new Director({ R, scenes, order: ids, content, sfx, crowd, quality });
  // warm up: compile shaders with one render before showing anything
  R.renderer.compile(scene, camera);
  let last = performance.now(), t = 0, frameN = 0;
  const live = Object.values(scenes);
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, .05); last = now; t += dt;
    director.update(dt, t);
    if ((frameN++ & 7) === 0) studLOD();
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
