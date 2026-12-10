/* Live The Day — mural coast. three.js from scratch, no addons, no external assets. */
const canvas = document.getElementById('gl');

async function boot() {
  const THREE = await import('three').catch(() => null);
  if (!THREE) { document.body.classList.add('no-webgl'); return; }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) { document.body.classList.add('no-webgl'); return; }

  const DPR = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(DPR);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const fogColor = new THREE.Color('#0a1728');
  scene.fog = new THREE.Fog(fogColor, 55, 190);

  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 400);
  camera.position.set(0, 2.4, 14);

  /* ------------------------------------------------------------------ */
  /* palette: dawn -> day -> dusk -> night                               */
  /* ------------------------------------------------------------------ */
  const STOPS = [
    {
      p: 0.00,
      sky: ['#2b4f80', '#f0894b', '#ffd6a2'],
      deep: '#0a2236', shallow: '#f0a06a',
      sun: '#ffbd85', sunI: 1.35, stars: 0.0, haze: '#f7b27a',
      ink: ['#6a89ab', '#476a8d', '#2a4560', '#152b40']
    },
    {
      p: 0.34,
      sky: ['#1f6fd0', '#8cc0ee', '#eef6fb'],
      deep: '#0a2f52', shallow: '#8cc9e8',
      sun: '#ffffff', sunI: 0.55, stars: 0.0, haze: '#c6e2f5',
      ink: ['#93b8d8', '#6f9bc0', '#4b769b', '#2c506f']
    },
    {
      p: 0.66,
      sky: ['#1b2b55', '#e0622a', '#ffb066'],
      deep: '#0a1b33', shallow: '#ff8a4a',
      sun: '#ff7a2a', sunI: 1.55, stars: 0.10, haze: '#e88a52',
      ink: ['#7d6272', '#5b4055', '#3a2a3e', '#1d1526']
    },
    {
      p: 1.00,
      sky: ['#03080f', '#0b1e3a', '#16324f'],
      deep: '#020710', shallow: '#143a53',
      sun: '#cfe0ff', sunI: 0.85, stars: 1.0, haze: '#0f2440',
      ink: ['#122741', '#0b1a2c', '#06111d', '#020810']
    }
  ];

  const pal = {
    sky: [new THREE.Color(), new THREE.Color(), new THREE.Color()],
    deep: new THREE.Color(), shallow: new THREE.Color(),
    sun: new THREE.Color(), haze: new THREE.Color(),
    ink: [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()],
    sunI: 0, stars: 0
  };

  const cA = new THREE.Color(), cB = new THREE.Color();
  function mixInto(out, a, b, t) { cA.set(a); cB.set(b); out.copy(cA).lerp(cB, t); }

  function sample(p) {
    p = Math.min(1, Math.max(0, p));
    let i = 0;
    while (i < STOPS.length - 2 && p > STOPS[i + 1].p) i++;
    const A = STOPS[i], B = STOPS[i + 1];
    const t = (p - A.p) / (B.p - A.p);
    for (let k = 0; k < 3; k++) mixInto(pal.sky[k], A.sky[k], B.sky[k], t);
    mixInto(pal.deep, A.deep, B.deep, t);
    mixInto(pal.shallow, A.shallow, B.shallow, t);
    mixInto(pal.sun, A.sun, B.sun, t);
    mixInto(pal.haze, A.haze, B.haze, t);
    for (let k = 0; k < 4; k++) mixInto(pal.ink[k], A.ink[k], B.ink[k], t);
    pal.sunI = A.sunI + (B.sunI - A.sunI) * t;
    pal.stars = A.stars + (B.stars - A.stars) * t;
    return pal;
  }

  /* ------------------------------------------------------------------ */
  /* sky dome                                                            */
  /* ------------------------------------------------------------------ */
  const skyUniforms = {
    uTop: { value: new THREE.Color() },
    uMid: { value: new THREE.Color() },
    uBot: { value: new THREE.Color() },
    uSun: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0.2, 0.15, -1).normalize() },
    uSunI: { value: 1 }
  };

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(220, 32, 24),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vDir;
        void main(){
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uTop, uMid, uBot, uSun;
        uniform vec3 uSunDir;
        uniform float uSunI;
        varying vec3 vDir;
        void main(){
          vec3 d = normalize(vDir);
          float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 c = mix(uBot, uMid, smoothstep(0.40, 0.56, h));
          c = mix(c, uTop, smoothstep(0.54, 0.94, h));
          float s = max(dot(d, normalize(uSunDir)), 0.0);
          c += uSun * (pow(s, 220.0) * 1.1 + pow(s, 46.0) * 0.42 + pow(s, 6.0) * 0.13) * uSunI;
          gl_FragColor = vec4(c, 1.0);
        }`
    })
  );
  sky.frustumCulled = false;
  scene.add(sky);

  /* sun / moon disc */
  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(5.5, 48),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false, fog: false })
  );
  scene.add(sunDisc);

  /* glow */
  function radialTexture(inner, outer, size) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grd.addColorStop(0, inner);
    grd.addColorStop(0.35, outer);
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radialTexture('rgba(255,255,255,0.95)', 'rgba(255,190,120,0.35)', 256),
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.85, fog: false
  }));
  glow.scale.set(70, 70, 1);
  scene.add(glow);

  /* ------------------------------------------------------------------ */
  /* procedural silhouette layers (canvas -> texture)                    */
  /* ------------------------------------------------------------------ */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  const LW = 2048, LH = 512;

  function newLayerCtx() {
    const c = document.createElement('canvas');
    c.width = LW; c.height = LH;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#ffffff';
    return { c, g };
  }

  function ridge(g, baseY, amp, seed) {
    const r = mulberry32(seed);
    const waves = [];
    for (let k = 1; k <= 4; k++) {
      waves.push({ a: amp * (0.9 / k), f: 0.7 + k * 1.25 + r() * 0.6, ph: r() * Math.PI * 2 });
    }
    g.beginPath();
    g.moveTo(-4, LH + 4);
    const N = 260;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      let y = 0;
      for (const w of waves) y += w.a * Math.sin(t * Math.PI * w.f + w.ph);
      g.lineTo(t * LW, baseY - y * 0.6);
    }
    g.lineTo(LW + 4, LH + 4);
    g.closePath();
    g.fill();
  }

  function palm(g, x, groundY, h, lean, seed, leaflet) {
    const r = mulberry32(seed);
    const tipX = x + lean * h;
    const tipY = groundY - h;
    const w = Math.max(2.2, h * 0.026);
    g.beginPath();
    g.moveTo(x - w, groundY);
    g.quadraticCurveTo(x + lean * h * 0.30 - w * 0.5, groundY - h * 0.58, tipX - w * 0.55, tipY);
    g.lineTo(tipX + w * 0.55, tipY);
    g.quadraticCurveTo(x + lean * h * 0.30 + w * 0.5, groundY - h * 0.58, x + w, groundY);
    g.closePath();
    g.fill();

    const fronds = 11;
    g.lineCap = 'round';
    g.lineWidth = Math.max(1.8, h * 0.017);
    for (let i = 0; i < fronds; i++) {
      const a = -Math.PI * 0.97 + (Math.PI * 0.94) * (i / (fronds - 1));
      const L = h * (0.36 + r() * 0.22);
      const ex = tipX + Math.cos(a) * L;
      const ey = tipY + Math.sin(a) * L * 0.72 + L * 0.42;
      const cx = tipX + Math.cos(a) * L * 0.55;
      const cy = tipY + Math.sin(a) * L * 0.55 - L * 0.14;
      g.beginPath();
      g.moveTo(tipX, tipY);
      g.quadraticCurveTo(cx, cy, ex, ey);
      g.stroke();
      if (leaflet) {
        for (let k = 2; k <= 5; k++) {
          const t = k / 6;
          const px = (1 - t) * (1 - t) * tipX + 2 * (1 - t) * t * cx + t * t * ex;
          const py = (1 - t) * (1 - t) * tipY + 2 * (1 - t) * t * cy + t * t * ey;
          const nx = -(ey - cy), ny = (ex - cx);
          const nlen = Math.hypot(nx, ny) || 1;
          const sl = h * 0.075 * (1 - t * 0.5);
          g.lineWidth = Math.max(1, h * 0.009);
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px + (nx / nlen) * sl - (ny / nlen) * sl * 0.5, py + (ny / nlen) * sl + (nx / nlen) * sl * 0.5);
          g.stroke();
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px - (nx / nlen) * sl - (ny / nlen) * sl * 0.5, py - (ny / nlen) * sl + (nx / nlen) * sl * 0.5);
          g.stroke();
        }
      }
    }
    g.lineWidth = 1;
  }

  function boat(g, x, baseY, w, h) {
    g.beginPath();
    g.moveTo(x - w * 0.5, baseY - h * 0.34);
    g.quadraticCurveTo(x - w * 0.44, baseY + h * 0.04, x - w * 0.30, baseY + h * 0.10);
    g.lineTo(x + w * 0.30, baseY + h * 0.10);
    g.quadraticCurveTo(x + w * 0.46, baseY + h * 0.04, x + w * 0.5, baseY - h * 0.34);
    g.lineTo(x + w * 0.42, baseY - h * 0.36);
    g.quadraticCurveTo(x + w * 0.34, baseY - h * 0.04, x + w * 0.24, baseY - h * 0.06);
    g.lineTo(x - w * 0.24, baseY - h * 0.06);
    g.quadraticCurveTo(x - w * 0.36, baseY - h * 0.04, x - w * 0.44, baseY - h * 0.36);
    g.closePath();
    g.fill();

    g.beginPath();
    g.moveTo(x - w * 0.27, baseY - h * 0.36);
    g.quadraticCurveTo(x, baseY - h * 1.15, x + w * 0.27, baseY - h * 0.36);
    g.lineTo(x + w * 0.22, baseY - h * 0.38);
    g.quadraticCurveTo(x, baseY - h * 1.0, x - w * 0.22, baseY - h * 0.38);
    g.closePath();
    g.fill();
  }

  function gopuram(g, x, baseY, w, h) {
    const tiers = 6;
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers;
      const tw = w * (1 - t * 0.62);
      const th = h / tiers;
      const y = baseY - i * th;
      g.fillRect(x - tw / 2, y - th * 0.92, tw, th * 0.92);
    }
    g.beginPath();
    g.moveTo(x - w * 0.12, baseY - h * 0.98);
    g.quadraticCurveTo(x, baseY - h * 1.22, x + w * 0.12, baseY - h * 0.98);
    g.closePath();
    g.fill();
  }

  function layerTexture(draw) {
    const { c, g } = newLayerCtx();
    draw(g);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    t.minFilter = THREE.LinearFilter;
    return t;
  }

  /* far: hill ranges */
  const texFar = layerTexture((g) => {
    ridge(g, LH * 0.80, LH * 0.30, 11);
    ridge(g, LH * 0.90, LH * 0.18, 27);
    g.fillRect(0, LH * 0.94, LW, LH * 0.06);
  });

  /* mid: hills, palms, one gopuram */
  const texMid = layerTexture((g) => {
    ridge(g, LH * 0.80, LH * 0.17, 41);
    const r = mulberry32(7);
    for (let i = 0; i < 26; i++) {
      const x = 40 + r() * (LW - 80);
      palm(g, x, LH * 0.88, LH * (0.10 + r() * 0.09), (r() - 0.5) * 0.28, 100 + i, false);
    }
    gopuram(g, LW * 0.72, LH * 0.90, LW * 0.035, LH * 0.30);
    g.fillRect(0, LH * 0.90, LW, LH * 0.10);
  });

  /* near: bank, big palms, boats */
  const texNear = layerTexture((g) => {
    const r = mulberry32(99);
    for (let i = 0; i < 9; i++) {
      const x = 60 + r() * (LW - 120);
      palm(g, x, LH * 0.95, LH * (0.42 + r() * 0.22), (r() - 0.5) * 0.2, 200 + i, true);
    }
    boat(g, LW * 0.22, LH * 0.955, LW * 0.085, LH * 0.30);
    boat(g, LW * 0.78, LH * 0.965, LW * 0.055, LH * 0.22);
    g.fillRect(0, LH * 0.94, LW, LH * 0.06);
  });

  /* front: close framing palms at the edges */
  const texFront = layerTexture((g) => {
    palm(g, LW * 0.045, LH * 1.02, LH * 1.02, 0.10, 301, true);
    palm(g, LW * 0.12, LH * 1.05, LH * 0.72, -0.06, 302, true);
    palm(g, LW * 0.955, LH * 1.02, LH * 1.10, -0.10, 303, true);
    palm(g, LW * 0.88, LH * 1.06, LH * 0.66, 0.08, 304, true);
  });

  const layers = [];
  function addLayer(tex, w, h, z, tintIndex) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 1 })
    );
    m.position.set(0, h / 2 - 0.05, z);
    m.renderOrder = tintIndex;
    m.userData.tintIndex = tintIndex;
    scene.add(m);
    layers.push(m);
    return m;
  }

  addLayer(texFar, 260, 62, -140, 0);
  addLayer(texMid, 190, 46, -100, 1);
  addLayer(texNear, 96, 24, -44, 2);
  const front = addLayer(texFront, 46, 17, -13, 3);
  front.position.y = 4.6;

  /* ------------------------------------------------------------------ */
  /* water                                                               */
  /* ------------------------------------------------------------------ */
  const waterUniforms = {
    uDeep: { value: new THREE.Color() },
    uShallow: { value: new THREE.Color() },
    uSun: { value: new THREE.Color() },
    uSunI: { value: 1 },
    uTime: { value: 0 }
  };

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 600, 1, 1),
    new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: false,
      fog: false,
      vertexShader: `
        varying vec3 vW;
        void main(){
          vec4 w = modelMatrix * vec4(position, 1.0);
          vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `
        uniform vec3 uDeep, uShallow, uSun;
        uniform float uSunI, uTime;
        varying vec3 vW;
        void main(){
          float dist = clamp((-vW.z + 14.0) / 190.0, 0.0, 1.0);
          vec3 c = mix(uDeep, uShallow, smoothstep(0.02, 0.85, dist));

          // stylised horizontal ripple bands, tightening with distance
          float w1 = sin(vW.z * 0.42 + uTime * 0.55 + sin(vW.x * 0.10) * 2.2);
          float w2 = sin(vW.z * 1.35 - uTime * 0.32 + vW.x * 0.16);
          float band = w1 * 0.6 + w2 * 0.4;

          c += uShallow * 0.16 * smoothstep(0.35, 1.0, band) * (0.35 + dist);
          c -= uDeep * 0.22 * smoothstep(0.35, 1.0, -band);

          // sun path glitter
          float lane = smoothstep(0.55, 1.0, 1.0 - abs(vW.x) / (18.0 + dist * 130.0));
          float spark = smoothstep(0.82, 1.0, sin(vW.z * 2.6 + uTime * 1.1) * sin(vW.x * 1.7 - uTime * 0.6) * 0.5 + 0.5);
          c += uSun * uSunI * lane * spark * 0.85;

          gl_FragColor = vec4(c, 1.0);
        }`
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0, -110);
  scene.add(water);

  /* ------------------------------------------------------------------ */
  /* stars, motes, birds                                                 */
  /* ------------------------------------------------------------------ */
  const starGeo = new THREE.BufferGeometry();
  {
    const N = 900, pos = new Float32Array(N * 3);
    const r = mulberry32(5);
    for (let i = 0; i < N; i++) {
      const u = r() * Math.PI * 2;
      const v = Math.acos(r() * 0.92);
      const R = 190;
      pos[i * 3] = Math.sin(v) * Math.cos(u) * R;
      pos[i * 3 + 1] = Math.abs(Math.cos(v)) * R + 12;
      pos[i * 3 + 2] = Math.sin(v) * Math.sin(u) * R;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  }
  const starMat = new THREE.PointsMaterial({
    color: 0xffffff, size: 1.35, sizeAttenuation: true,
    transparent: true, opacity: 0, depthWrite: false, fog: false
  });
  scene.add(new THREE.Points(starGeo, starMat));

  const moteGeo = new THREE.BufferGeometry();
  {
    const N = 260, pos = new Float32Array(N * 3);
    const r = mulberry32(77);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (r() - 0.5) * 70;
      pos[i * 3 + 1] = r() * 16 + 0.3;
      pos[i * 3 + 2] = -r() * 90 + 6;
    }
    moteGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  }
  const moteMat = new THREE.PointsMaterial({
    map: radialTexture('rgba(255,235,205,0.9)', 'rgba(255,200,140,0.25)', 64),
    color: 0xffe6c4, size: 0.42, transparent: true, opacity: 0.55,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  const birdMat = new THREE.LineBasicMaterial({ color: 0x0a1728, transparent: true, opacity: 0.65 });
  const birds = [];
  for (let i = 0; i < 7; i++) {
    const g = new THREE.BufferGeometry();
    const pts = new Float32Array([-1.1, 0.34, 0, 0, 0, 0, 1.1, 0.34, 0]);
    g.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const b = new THREE.Line(g, birdMat);
    b.userData = { x: -40 + Math.random() * 80, y: 9 + Math.random() * 7, z: -55 - Math.random() * 35, s: 0.6 + Math.random() * 0.9 };
    b.position.set(b.userData.x, b.userData.y, b.userData.z);
    b.scale.setScalar(b.userData.s);
    scene.add(b);
    birds.push(b);
  }

  /* ------------------------------------------------------------------ */
  /* scroll phase + camera path                                          */
  /* ------------------------------------------------------------------ */
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let phase = 0, phaseTarget = 0;
  const camKeys = [
    { p: 0.00, pos: [0, 2.5, 15], look: [0, 2.2, -40] },
    { p: 0.34, pos: [0.6, 4.0, 21], look: [0, 2.0, -50] },
    { p: 0.66, pos: [-0.8, 6.2, 29], look: [0, 1.5, -60] },
    { p: 1.00, pos: [0, 8.6, 38], look: [0, 0.8, -70] }
  ];

  function camAt(p) {
    let i = 0;
    while (i < camKeys.length - 2 && p > camKeys[i + 1].p) i++;
    const A = camKeys[i], B = camKeys[i + 1];
    const t = Math.min(1, Math.max(0, (p - A.p) / (B.p - A.p)));
    const e = t * t * (3 - 2 * t);
    return {
      pos: [A.pos[0] + (B.pos[0] - A.pos[0]) * e, A.pos[1] + (B.pos[1] - A.pos[1]) * e, A.pos[2] + (B.pos[2] - A.pos[2]) * e],
      look: [A.look[0] + (B.look[0] - A.look[0]) * e, A.look[1] + (B.look[1] - A.look[1]) * e, A.look[2] + (B.look[2] - A.look[2]) * e]
    };
  }

  function readScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    phaseTarget = max <= 0 ? 0 : Math.min(1, Math.max(0, window.scrollY / max));
  }
  readScroll();
  phase = phaseTarget;

  let pointerX = 0, pointerY = 0, px = 0, py = 0;
  window.addEventListener('pointermove', (e) => {
    pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
    pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', readScroll, { passive: true });

  /* ------------------------------------------------------------------ */
  /* frame                                                               */
  /* ------------------------------------------------------------------ */
  const clock = new THREE.Clock();
  const sunPos = new THREE.Vector3();
  const lookPos = new THREE.Vector3();
  let running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; clock.getDelta(); });

  function frame() {
    requestAnimationFrame(frame);
    if (!running) return;

    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;

    phase += (phaseTarget - phase) * (reduce ? 1 : Math.min(1, dt * 3.2));
    px += (pointerX - px) * 0.05;
    py += (pointerY - py) * 0.05;

    const P = sample(phase);

    skyUniforms.uTop.value.copy(P.sky[0]);
    skyUniforms.uMid.value.copy(P.sky[1]);
    skyUniforms.uBot.value.copy(P.sky[2]);
    skyUniforms.uSun.value.copy(P.sun);
    skyUniforms.uSunI.value = P.sunI;

    fogColor.copy(P.haze);
    scene.fog.color.copy(P.haze);

    /* sun arcs across the sky with the scroll */
    const a = -0.10 * Math.PI + phase * 1.00 * Math.PI;
    sunPos.set(Math.cos(a) * 130, Math.sin(a) * 78 + 4, -170);
    sunDisc.position.copy(sunPos);
    sunDisc.lookAt(camera.position);
    sunDisc.material.color.copy(P.sun);
    glow.position.copy(sunPos);
    glow.material.color.copy(P.sun);
    glow.material.opacity = 0.5 + 0.4 * Math.min(1, P.sunI);
    skyUniforms.uSunDir.value.copy(sunPos).normalize();

    starMat.opacity = P.stars;

    waterUniforms.uDeep.value.copy(P.deep);
    waterUniforms.uShallow.value.copy(P.shallow);
    waterUniforms.uSun.value.copy(P.sun);
    waterUniforms.uSunI.value = P.sunI;
    waterUniforms.uTime.value = reduce ? 0 : t;

    for (const L of layers) L.material.color.copy(P.ink[L.userData.tintIndex]);

    /* camera */
    const c = camAt(phase);
    const swayX = Math.sin(t * 0.12) * 0.35 + px * 0.9;
    const swayY = Math.cos(t * 0.09) * 0.18 + py * 0.5;
    camera.position.set(c.pos[0] + swayX, c.pos[1] + swayY, c.pos[2]);
    lookPos.set(c.look[0] + px * 1.6, c.look[1] + py * 0.8, c.look[2]);
    camera.lookAt(lookPos);
    sky.position.copy(camera.position);

    /* drift */
    if (!reduce) {
      const arr = moteGeo.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] += dt * (0.22 + (i % 7) * 0.015);
        arr[i] += Math.sin(t * 0.35 + i) * 0.004;
        if (arr[i + 1] > 17) arr[i + 1] = 0.2;
      }
      moteGeo.attributes.position.needsUpdate = true;

      for (const b of birds) {
        b.position.x += dt * (1.6 + b.userData.s * 1.4);
        if (b.position.x > 55) b.position.x = -55;
        b.position.y = b.userData.y + Math.sin(t * 0.7 + b.userData.x) * 0.35;
        b.rotation.z = Math.sin(t * 3 + b.userData.x) * 0.14;
      }
      birdMat.opacity = 0.55 * (1 - Math.min(1, P.stars * 0.9));
    }

    renderer.render(scene, camera);
  }

  renderer.render(scene, camera);
  frame();
}

boot().catch(() => document.body.classList.add('no-webgl'));
