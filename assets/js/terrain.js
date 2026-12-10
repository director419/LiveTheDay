/* Live The Day - scroll flight over the Kerala relief.
   Loads assets/models/terrain-kerala.glb and flies the five keyframes in
   assets/models/terrain-path.txt as the section scrolls. Degrades to the
   rendered poster on small screens, reduced motion, or no WebGL. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const section = document.querySelector('[data-relief]');
const holder = section && section.querySelector('.relief__stage-canvas');

const KEYS = [
  { pos: [-118, 16, -186], look: [-96, 1, -120] },
  { pos: [-92, 42, -96],   look: [-62, 2, -30] },
  { pos: [-30, 78, 40],    look: [108, 40, 96] },
  { pos: [34, 70, 176],    look: [100, 34, 120] },
  { pos: [-74, 52, 196],   look: [-112, 2, 120] }
];

function wanted() {
  if (!section || !holder) return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (window.innerWidth < 900) return false;
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

if (wanted()) boot();

function boot() {
  let renderer, scene, camera, terrain, running = false, ready = false, visible = false;
  const posCurve = new THREE.CatmullRomCurve3(KEYS.map(k => new THREE.Vector3(...k.pos)));
  const lookCurve = new THREE.CatmullRomCurve3(KEYS.map(k => new THREE.Vector3(...k.look)));
  let progress = 0, target = 0;

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(holder.clientWidth, holder.clientHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  holder.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07101a);
  scene.fog = new THREE.FogExp2(0x07101a, 0.0016);

  camera = new THREE.PerspectiveCamera(34, holder.clientWidth / holder.clientHeight, 1, 3000);

  scene.add(new THREE.HemisphereLight(0xbcd2ee, 0x1a2432, 0.85));
  const key = new THREE.DirectionalLight(0xffe6c4, 1.55);
  key.position.set(-260, 320, -300);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x6f8fc0, 0.45);
  fill.position.set(240, 120, 260);
  scene.add(fill);

  const loader = new GLTFLoader();
  loader.load('assets/models/terrain-kerala.glb', function (gltf) {
    terrain = gltf.scene;
    terrain.traverse(function (o) {
      if (!o.isMesh) return;
      const water = /water/i.test(o.name);
      o.material = new THREE.MeshStandardMaterial({
        vertexColors: !water,
        color: water ? 0x1f3552 : 0xffffff,
        roughness: water ? 0.28 : 0.94,
        metalness: water ? 0.06 : 0.0,
        flatShading: true
      });
      o.frustumCulled = false;
    });
    scene.add(terrain);
    ready = true;
    section.classList.add('is-ready');
    applyFrame();
  }, undefined, function () { section.classList.add('is-fallback'); });

  function applyFrame() {
    if (!ready) return;
    const p = Math.min(Math.max(progress, 0), 1);
    const e = p * p * (3 - 2 * p);
    camera.position.copy(posCurve.getPoint(e));
    camera.lookAt(lookCurve.getPoint(e));
  }

  function readScroll() {
    const r = section.getBoundingClientRect();
    const span = section.offsetHeight - window.innerHeight;
    target = span > 0 ? Math.min(Math.max(-r.top / span, 0), 1) : 0;
    const stages = section.querySelectorAll('[data-stage]');
    const n = stages.length;
    const idx = Math.min(n - 1, Math.floor(target * n + 0.0001));
    stages.forEach(function (s, i) { s.classList.toggle('is-on', i === idx); });
  }

  function loop() {
    if (!running) return;
    progress += (target - progress) * 0.085;
    applyFrame();
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }

  function start() { if (!running) { running = true; requestAnimationFrame(loop); } }
  function stop() { running = false; }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      visible ? start() : stop();
    }, { rootMargin: '120px' }).observe(section);
  } else { start(); }

  window.addEventListener('scroll', readScroll, { passive: true });
  window.addEventListener('resize', function () {
    if (!renderer) return;
    renderer.setSize(holder.clientWidth, holder.clientHeight, false);
    camera.aspect = holder.clientWidth / holder.clientHeight;
    camera.updateProjectionMatrix();
    readScroll();
  }, { passive: true });

  readScroll();
  progress = target;
  applyFrame();
}
