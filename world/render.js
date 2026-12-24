/* render.js: the camera look. Real sky light from an HDRI, a warm sun with soft shadows that
   follow the shot, ambient occlusion, macro depth of field, gentle bloom, film grade (warmth,
   vignette, grain). Two tiers: 'high' (desktop) and 'low' (phones). */
import * as THREE from 'three';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export const SUN = new THREE.Vector3(-.55, .62, .56).normalize();   // late-morning sun from the south-west

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, grain: { value: .035 }, vignette: { value: .32 }, warmth: { value: .04 }, res: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time, grain, vignette, warmth; uniform vec2 res; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec2 uv = vUv, d = uv - .5;
      // a whisper of lens chromatic aberration toward the edges
      float ca = dot(d, d) * .006;
      vec3 c = vec3(texture2D(tDiffuse, uv - d * ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv + d * ca).b);
      c *= vec3(1. + warmth, 1. + warmth * .35, 1. - warmth * .6);
      float v = smoothstep(.95, .25, length(d * vec2(1.05, 1.25)));
      c *= mix(1. - vignette, 1., v);
      c += (h(uv * res + fract(time) * 91.7) - .5) * grain;
      gl_FragColor = vec4(c, 1.);
    }`,
};

// depth of field from the main render's own depth buffer (no extra scene render). Same blur law as
// three's BokehPass: blur = clamp((depth - focus) * aperture, ±maxblur) in screen units.
const DofShader = {
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, focus: { value: 40 }, aperture: { value: .001 }, maxblur: { value: .007 }, near: { value: .3 }, far: { value: 2000 }, aspect: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `#include <packing>
    uniform sampler2D tDiffuse, tDepth; uniform float focus, aperture, maxblur, near, far, aspect; varying vec2 vUv;
    float z(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
    void main(){
      vec4 base = texture2D(tDiffuse, vUv);
      float b = clamp((z(vUv) - focus) * aperture, -maxblur, maxblur), r = abs(b) * .4;   // .4: BokehPass's outer ring
      if (r < .00035) { gl_FragColor = base; return; }
      vec3 acc = base.rgb; float w = 1.;
      for (int i = 1; i < 18; i++) {
        float fi = float(i), a = fi * 2.39996, rr = sqrt(fi / 17.) * r;
        vec2 o = vec2(cos(a), sin(a) * aspect) * rr;
        vec2 uv = vUv + o;
        // don't let sharp foreground smear over a blurred background: weigh each tap by its own blur
        float rs = abs(clamp((z(uv) - focus) * aperture, -maxblur, maxblur)) * .4;
        float k = smoothstep(rr * .5, rr, rs + .0002);
        acc += texture2D(tDiffuse, uv).rgb * k; w += k;
      }
      gl_FragColor = vec4(acc / w, base.a);
    }`,
};

export async function createRenderer({ canvas, quality }) {
  const hi = quality === 'high';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: /[?&]shot\b/.test(location.search) });
  const DPR = devicePixelRatio || 1;
  renderer.setPixelRatio(Math.min(DPR, hi ? 1.5 : 1));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = hi ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, .3, 2000);

  // sky light and reflections from a real sunny-park HDRI; the blurred photo becomes the far background
  // the sky loads in the background while the town is built (ready resolves when it's in)
  const ready = (async () => { try {
    const tex = await new EXRLoader().loadAsync('world/assets/hdri-day.exr');
    tex.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromEquirectangular(tex).texture; pm.dispose(); tex.dispose();
    scene.environment = env; scene.background = env; scene.backgroundBlurriness = .55; scene.backgroundIntensity = .9;
    scene.environmentIntensity = .85;
  } catch (e) { console.warn('[film] hdri missing', e); scene.background = new THREE.Color('#bcdcf0'); scene.add(new THREE.HemisphereLight('#dfefff', '#8a7a5a', 1.2)); } })();
  scene.background = new THREE.Color('#cfe3ee');
  scene.fog = new THREE.Fog('#cfe3ee', 260, 900);

  const sun = new THREE.DirectionalLight('#ffe9cc', 3.2);
  sun.castShadow = true;
  const SH = hi ? 2048 : 1024, EXT = hi ? 54 : 46;
  sun.shadow.mapSize.set(SH, SH);
  Object.assign(sun.shadow.camera, { left: -EXT, right: EXT, top: EXT, bottom: -EXT, near: 10, far: 500 });
  sun.shadow.bias = -.00025; sun.shadow.normalBias = .02; sun.shadow.radius = hi ? 2.5 : 1;
  scene.add(sun, sun.target);
  const texel = EXT * 2 / SH;
  const sunDir = SUN.clone();
  const aim = (x, z) => { const X = Math.round(x / texel) * texel, Z = Math.round(z / texel) * texel; sun.target.position.set(X, 0, Z); sun.position.set(X + sunDir.x * 220, sunDir.y * 220, Z + sunDir.z * 220); sun.target.updateMatrixWorld(); };
  aim(0, 0);
  // soft fill from the sky side so shadows stay luminous, like a bright overcast bounce
  const fill = new THREE.DirectionalLight('#cfe2ff', .35); fill.position.set(60, 80, -80); scene.add(fill);

  let composer = null, dof = null, bloom = null, grade = null, fxaa = null;
  if (!/[?&]nopost\b/.test(location.search)) {
    const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { samples: hi ? 2 : 0, type: THREE.HalfFloatType });
    if (hi) rt.depthTexture = new THREE.DepthTexture(innerWidth, innerHeight);
    composer = new EffectComposer(renderer, rt);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.addPass(new RenderPass(scene, camera));
    if (hi) {
      // the composer ping-pongs two targets; both need depth, and the scene is drawn into whichever is readBuffer
      for (const t of [composer.renderTarget1, composer.renderTarget2]) if (!t.depthTexture) t.depthTexture = new THREE.DepthTexture(innerWidth, innerHeight);
      dof = new ShaderPass(DofShader); composer.addPass(dof);
      bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), .22, .5, .92); composer.addPass(bloom);
    }
    composer.addPass(new OutputPass());          // tone mapping + sRGB happen here
    // edge smoothing on top of the multisampling: cheap, and it keeps brick edges clean when MSAA is lowered
    fxaa = new ShaderPass(FXAAShader); composer.addPass(fxaa);
    grade = new ShaderPass(GradeShader); grade.uniforms.res.value.set(innerWidth, innerHeight);
    if (!hi) { grade.uniforms.grain.value = .02; }
    composer.addPass(grade);
  }
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
    if (composer) { composer.setSize(innerWidth, innerHeight); grade.uniforms.res.value.set(innerWidth, innerHeight); }
    fxRes();
  });
  const fxRes = () => { if (fxaa) { const pr = renderer.getPixelRatio(); fxaa.uniforms.resolution.value.set(1 / (innerWidth * pr), 1 / (innerHeight * pr)); } };
  fxRes();
  // shadows: static scenery dominates, so the shadow map can refresh less often when the GPU is busy
  renderer.shadowMap.autoUpdate = false;
  let shadowEvery = 2, frame = 0, level = 0;   // shadows refresh every other frame: the town is mostly still
  // time of day. Each shot can ask for a mood; the director blends between them during flights.
  const MOODS = {
    day:     { sun: '#ffe9cc', si: 3.2, el: .62, az: 0,   env: .85, bg: .9,  fog: '#cfe3ee', fill: .35, exp: 1.0,  warm: .04, bloom: .22, night: 0 },
    dawn:    { sun: '#ffc6a0', si: .9,  el: .08, az: -1.2, env: .3, bg: .3,  fog: '#7e8fb0', fill: .45, exp: 1.08, warm: -.02, bloom: .36, night: .75 },
    morning: { sun: '#ffe2c0', si: 2.7, el: .34, az: -.9, env: .75, bg: .85, fog: '#dbe6ee', fill: .4,  exp: 1.0,  warm: .02, bloom: .24, night: 0 },
    golden:  { sun: '#ffb36b', si: 3.0, el: .2,  az: .5,  env: .6,  bg: .7,  fog: '#f0d2b0', fill: .25, exp: 1.02, warm: .12, bloom: .3,  night: .15 },
    dusk:    { sun: '#ff8a5c', si: 1.3, el: .1,  az: .75, env: .32, bg: .32, fog: '#6d6a8a', fill: .3,  exp: 1.05, warm: .06, bloom: .32, night: .65 },
    night:   { sun: '#9db8ff', si: .55, el: .45, az: 2.2, env: .14, bg: .1,  fog: '#18213a', fill: .22, exp: 1.1,  warm: -.04, bloom: .42, night: 1 },
  };
  const ca = new THREE.Color(), cb = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  const lerp = (a, b, k) => a + (b - a) * k;
  let night = 0;
  const R = {
    renderer, scene, camera, sun, composer, quality, ready,
    get night() { return night; },
    // blend mood a -> b by k (0..1). Unknown names fall back to day.
    mood(a, b = a, k = 1) {
      const A = MOODS[a] || MOODS.day, B = MOODS[b] || MOODS.day, m = (key) => lerp(A[key], B[key], k);
      sun.color.copy(ca.set(A.sun)).lerp(cb.set(B.sun), k); sun.intensity = m('si');
      const el = m('el'), az = m('az');
      sunDir.copy(SUN).setY(0).normalize().applyAxisAngle(up, az).multiplyScalar(Math.cos(Math.asin(Math.min(.99, el)))).setY(el).normalize();
      scene.environmentIntensity = m('env'); scene.backgroundIntensity = m('bg');
      scene.fog.color.copy(ca.set(A.fog)).lerp(cb.set(B.fog), k);
      if (scene.background && scene.background.isColor) scene.background.copy(scene.fog.color);
      fill.intensity = m('fill'); renderer.toneMappingExposure = m('exp');
      if (grade) grade.uniforms.warmth.value = m('warm');
      if (bloom) bloom.strength = m('bloom');
      night = m('night');
    },
    aim,
    get level() { return level; }, _dof: () => dof,
    // focus distance in world units (camera to subject); aperture: bigger = more macro blur
    focus(dist, aperture) { if (!dof) return; dof.uniforms.focus.value = dist; if (aperture !== undefined) dof.uniforms.aperture.value = aperture; },
    // how far the camera sees (wide for the aerial, shorter in the streets so far blocks are skipped)
    range(far) { if (Math.abs(camera.far - far) < 1) return; camera.far = far; scene.fog.far = far * .97; scene.fog.near = Math.min(260, far * .42); camera.updateProjectionMatrix(); },
    // step quality down when frames are slow: 1 = sharper-but-cheaper resolution, no bloom; 2 = no depth of field,
    // shadows every other frame; 3 = lower resolution, shadows every third frame
    degrade() {
      if (level >= 3) return false; level++;
      const msaa = n => { if (!composer) return; for (const t of [composer.renderTarget1, composer.renderTarget2]) if (t.samples !== n) { t.samples = n; t.dispose(); } };
      if (level === 1) { renderer.setPixelRatio(Math.min(DPR, 1)); if (bloom) bloom.enabled = false; msaa(0); }
      if (level === 2) { if (dof) dof.enabled = false; shadowEvery = 3; }
      if (level === 3) { renderer.setPixelRatio(Math.min(DPR, .75)); shadowEvery = 4; msaa(0); }
      renderer.setSize(innerWidth, innerHeight, false); if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight); }
      fxRes();
      return true;
    },
    render(t) {
      if (frame++ % shadowEvery === 0) renderer.shadowMap.needsUpdate = true;
      if (grade) grade.uniforms.time.value = t;
      if (dof) { dof.uniforms.tDepth.value = composer.readBuffer.depthTexture; dof.uniforms.near.value = camera.near; dof.uniforms.far.value = camera.far; dof.uniforms.aspect.value = camera.aspect; }
      composer ? composer.render() : renderer.render(scene, camera);
    },
  };
  // integrated and mobile graphics chips start one step down instead of waiting for the governor
  try {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    R.gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    // only clearly strong GPUs start at full quality; everything else starts one step down
    // full quality by default; only weak integrated and mobile chips start a step down (the governor handles the rest)
    if (/Intel.*(HD|UHD) Graphics|Mali|Adreno [1-6]\d\d\b|PowerVR|llvmpipe|SwiftShader/i.test(R.gpu)) R.degrade();
  } catch (e) {}
  return R;
}
