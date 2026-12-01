/* render.js: the camera look. Real sky light from an HDRI, a warm sun with soft shadows that
   follow the shot, ambient occlusion, macro depth of field, gentle bloom, film grade (warmth,
   vignette, grain). Two tiers: 'high' (desktop) and 'low' (phones). */
import * as THREE from 'three';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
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

export async function createRenderer({ canvas, quality }) {
  const hi = quality === 'high';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: /[?&]shot\b/.test(location.search) });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, hi ? 1.5 : 1.25));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = hi ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, .3, 2000);

  // sky light and reflections from a real sunny-park HDRI; the blurred photo becomes the far background
  try {
    const tex = await new EXRLoader().loadAsync('world/assets/hdri-day.exr');
    tex.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromEquirectangular(tex).texture; pm.dispose(); tex.dispose();
    scene.environment = env; scene.background = env; scene.backgroundBlurriness = .55; scene.backgroundIntensity = .9;
    scene.environmentIntensity = .85;
  } catch (e) { console.warn('[film] hdri missing', e); scene.background = new THREE.Color('#bcdcf0'); scene.add(new THREE.HemisphereLight('#dfefff', '#8a7a5a', 1.2)); }
  scene.fog = new THREE.Fog('#cfe3ee', 260, 900);

  const sun = new THREE.DirectionalLight('#ffe9cc', 3.2);
  sun.castShadow = true;
  const SH = hi ? 4096 : 2048, EXT = hi ? 70 : 60;
  sun.shadow.mapSize.set(SH, SH);
  Object.assign(sun.shadow.camera, { left: -EXT, right: EXT, top: EXT, bottom: -EXT, near: 10, far: 500 });
  sun.shadow.bias = -.00025; sun.shadow.normalBias = .02; sun.shadow.radius = hi ? 2.5 : 1;
  scene.add(sun, sun.target);
  const texel = EXT * 2 / SH;
  const aim = (x, z) => { const X = Math.round(x / texel) * texel, Z = Math.round(z / texel) * texel; sun.target.position.set(X, 0, Z); sun.position.set(X + SUN.x * 220, SUN.y * 220, Z + SUN.z * 220); sun.target.updateMatrixWorld(); };
  aim(0, 0);
  // soft fill from the sky side so shadows stay luminous, like a bright overcast bounce
  const fill = new THREE.DirectionalLight('#cfe2ff', .35); fill.position.set(60, 80, -80); scene.add(fill);

  let composer = null, bokeh = null, grade = null, ao = null;
  if (!/[?&]nopost\b/.test(location.search)) {
    const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { samples: hi ? 4 : 2, type: THREE.HalfFloatType });
    composer = new EffectComposer(renderer, rt);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.addPass(new RenderPass(scene, camera));
    if (hi) {
      ao = new GTAOPass(scene, camera, innerWidth, innerHeight);
      ao.updateGtaoMaterial({ radius: .9, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: 12 });
      ao.blendIntensity = .85; composer.addPass(ao);
      bokeh = new BokehPass(scene, camera, { focus: 40, aperture: .0009, maxblur: .007 });
      composer.addPass(bokeh);
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), .22, .5, .92));
    }
    composer.addPass(new OutputPass());          // tone mapping + sRGB happen here
    grade = new ShaderPass(GradeShader); grade.uniforms.res.value.set(innerWidth, innerHeight);
    if (!hi) { grade.uniforms.grain.value = .02; }
    composer.addPass(grade);
  }
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
    if (composer) { composer.setSize(innerWidth, innerHeight); grade.uniforms.res.value.set(innerWidth, innerHeight); }
  });
  const R = {
    renderer, scene, camera, sun, composer, quality,
    aim,
    // focus distance in world units (camera to subject); aperture: bigger = more macro blur
    focus(dist, aperture) { if (!bokeh) return; bokeh.uniforms.focus.value = dist; if (aperture !== undefined) bokeh.uniforms.aperture.value = aperture; },
    render(t) { if (grade) grade.uniforms.time.value = t; composer ? composer.render() : renderer.render(scene, camera); },
  };
  return R;
}
