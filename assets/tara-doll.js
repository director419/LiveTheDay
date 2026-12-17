/* Live The Day — Tara doll assistant widget
   Floating 3D character + chat, public-facing only. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

(function boot(){
  if (document.getElementById('ltd-doll')) return;

  const css = document.createElement('style');
  css.textContent = `
  #ltd-doll{position:fixed;right:20px;bottom:20px;z-index:9999;font-family:Inter,system-ui,sans-serif}
  #ltd-doll *{box-sizing:border-box}
  #ld-launch{display:flex;align-items:center;gap:10px;background:var(--deep,#0d3228);color:var(--cream,#f4eee2);
    border:1px solid rgba(184,137,60,.5);border-radius:99px;padding:10px 18px 10px 14px;cursor:pointer;
    font-family:inherit;font-size:13.5px;font-weight:500;letter-spacing:.02em;box-shadow:0 10px 34px rgba(13,50,40,.28);transition:.2s}
  #ld-launch:hover{transform:translateY(-2px);box-shadow:0 14px 40px rgba(13,50,40,.34)}
  #ld-launch .dot{width:8px;height:8px;border-radius:50%;background:var(--gold,#b8893c);box-shadow:0 0 0 4px rgba(184,137,60,.22)}
  #ld-panel{position:absolute;right:0;bottom:64px;width:min(370px,calc(100vw - 32px));height:560px;max-height:calc(100vh - 110px);
    background:var(--paper,#fbf8f1);border:1px solid rgba(20,32,27,.14);border-radius:20px;overflow:hidden;
    box-shadow:0 24px 70px rgba(13,50,40,.26);display:none;flex-direction:column}
  #ltd-doll.open #ld-panel{display:flex}
  #ld-head{display:flex;align-items:center;gap:10px;padding:13px 16px;background:var(--deep,#0d3228);color:var(--cream,#f4eee2)}
  #ld-head b{font-family:'Cormorant Garamond',Georgia,serif;font-weight:600;font-size:19px;letter-spacing:.01em}
  #ld-head span{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--gold-lt,#dcc191);margin-left:auto}
  #ld-stage{position:relative;height:210px;flex:0 0 auto;background:radial-gradient(ellipse at 50% 45%,#fffdf8 0,var(--cream,#f4eee2) 72%,#e8ddc6 100%)}
  #ld-stage canvas{display:block;width:100%;height:100%;cursor:grab}
  #ld-hint{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);font-size:10.5px;letter-spacing:.06em;
    color:#6a756d;background:rgba(255,255,255,.75);padding:4px 10px;border-radius:99px;white-space:nowrap;pointer-events:none}
  #ld-chat{flex:1 1 auto;overflow-y:auto;padding:14px 16px;display:flex;flex-direction:column;gap:9px}
  #ld-chat .b{max-width:86%;padding:9px 13px;border-radius:14px;font-size:13.5px;line-height:1.55}
  #ld-chat .bot{background:#fff;border:1px solid rgba(20,32,27,.1);color:var(--ink,#14201b);border-radius:14px 14px 14px 4px}
  #ld-chat .me{background:var(--teal,#1c5747);color:var(--cream,#f4eee2);align-self:flex-end;border-radius:14px 14px 4px 14px}
  #ld-chat .nm{display:block;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--gold,#b8893c);margin-bottom:2px}
  #ld-form{display:flex;gap:8px;padding:12px 14px;border-top:1px solid rgba(20,32,27,.1);background:#fff}
  #ld-input{flex:1;border:1px solid rgba(20,32,27,.16);border-radius:10px;padding:10px 12px;font-family:inherit;font-size:13.5px;outline:none;background:var(--paper,#fbf8f1);color:var(--ink,#14201b)}
  #ld-input:focus{border-color:var(--gold,#b8893c)}
  #ld-send{border:0;background:var(--deep,#0d3228);color:var(--cream,#f4eee2);padding:0 16px;border-radius:10px;font-family:inherit;font-weight:600;font-size:13px;cursor:pointer}
  #ld-send:hover{background:var(--teal,#1c5747)}
  `;
  document.head.appendChild(css);

  const root = document.createElement('div');
  root.id = 'ltd-doll';
  root.innerHTML = `
    <button id="ld-launch" aria-label="Ask Tara"><span class="dot"></span>Tara · Ask me</button>
    <div id="ld-panel">
      <div id="ld-head"><b>Tara</b><span>Live The Day</span></div>
      <div id="ld-stage"><div id="ld-hint">Drag to turn her</div></div>
      <div id="ld-chat"></div>
      <form id="ld-form">
        <input id="ld-input" placeholder="Ask about a trip, dates, rates…" autocomplete="off">
        <button id="ld-send" type="submit">Send</button>
      </form>
    </div>`;
  document.body.appendChild(root);

  const launch = root.querySelector('#ld-launch');
  const panel  = root.querySelector('#ld-panel');
  const stage  = root.querySelector('#ld-stage');
  const chat   = root.querySelector('#ld-chat');
  const form   = root.querySelector('#ld-form');
  const input  = root.querySelector('#ld-input');

  /* ---------- bounded public reader ---------- */
  const WA = 'https://wa.me/919744052777';
  function publicReply(q){
    const s = q.toLowerCase();
    if (typeof window.reply === 'function') {
      try { const r = window.reply(q); if (r) return r; } catch(e){}
    }
    if (/price|rate|cost|how much|budget/.test(s))
      return 'Kerala from ₹24,900 per person — honeymoon ₹28,500, women-only ₹31,200, luxury ₹68,400. Send me your month, nights and who is travelling and I will price it.';
    if (/flight|ticket|airfare/.test(s))
      return 'We book flights worldwide — share your from/to cities, dates and passengers and the desk will quote.';
    if (/visa/.test(s))
      return 'Visa assistance for most countries. Tell me destination, nationality and travel date and I will note it for the desk.';
    if (/hotel|stay|resort/.test(s))
      return 'We hold contracted hotels across Kerala and worldwide. Which city, dates and how many rooms?';
    if (/cab|taxi|driver|car/.test(s))
      return 'Private cabs with driver across India. Give me the route, dates and passengers.';
    if (/kerala|munnar|alleppey|thekkady|kochi|wayanad/.test(s))
      return 'Kerala is our signature — 19 destinations, six package styles. Which destinations and how many nights?';
    return 'That one is best answered by the desk — WhatsApp +91 97440 52777 or leave your dates and a human replies today.';
  }

  /* ---------- chat ---------- */
  function bubble(text, who){
    const d = document.createElement('div');
    d.className = 'b' + (who === 'me' ? ' me' : ' bot');
    if (who === 'me') d.textContent = text;
    else d.innerHTML = '<span class="nm">Tara</span>' + text;
    chat.appendChild(d);
    chat.scrollTop = chat.scrollHeight;
    return d;
  }
  bubble('Namaskaram — I am Tara. Ask me anything about a trip: flights, hotels, cabs, visa, or Kerala.');

  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = input.value.trim(); if (!v) return;
    bubble(v, 'me'); input.value = '';
    const t = bubble('<i>…</i>', 'bot');
    setTimeout(() => { t.innerHTML = '<span class="nm">Tara</span>' + publicReply(v); }, 600 + Math.random() * 500);
    wave();
  });

  launch.addEventListener('click', () => {
    root.classList.toggle('open');
    if (root.classList.contains('open')) { setTimeout(() => { resize(); wave(); }, 40); input.focus(); }
  });

  /* ---------- the doll ---------- */
  let renderer, camera, scene, doll, head, arms, legs, clock, resize;
  try {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(34, 1, .1, 100);
    camera.position.set(0, 2.05, 8.2);
    camera.lookAt(0, 1.35, 0);
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    stage.prepend(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xb5a8a0, 2));
    const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(4, 7, 5); scene.add(key);
    const fill = new THREE.DirectionalLight(0xffd5c7, .7); fill.position.set(-4, 3, 2); scene.add(fill);

    const mat = (c, r = .65, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    const skin = mat('#c98762'), skinLight = mat('#d99a75'), hair = mat('#211714', .34), hairHi = mat('#39231d', .38);
    const dress = mat('#1c5747'), trimM = mat('#b8893c'), white = mat('#f5f5f7'), shoe = mat('#101116', .22, .12);
    const eyeWhite = mat('#fffaf4'), iris = mat('#392018', .22), black = mat('#160f0e', .2), goldM = mat('#d5a85c', .25, .65);

    doll = new THREE.Group(); scene.add(doll);
    const ball = (p, pos, sc, mt) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), mt); m.position.set(...pos); m.scale.set(...sc); p.add(m); return m; };
    const cyl = (p, pos, r1, r2, h, mt, seg = 26) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mt); m.position.set(...pos); p.add(m); return m; };
    const limb = (p, pos, len, r, mt) => { const g = new THREE.Group(); g.position.set(...pos); p.add(g); cyl(g, [0, -len / 2, 0], r * .82, r, len, mt, 20); return g; };

    const body = new THREE.Group(); body.position.y = 1.48; doll.add(body);
    ball(body, [0, .78, 0], [.17, .22, .17], skin);
    ball(body, [0, .37, 0], [.48, .62, .29], dress);
    const skirt = cyl(body, [0, -.42, 0], .78, .43, 1.05, dress, 40); skirt.scale.z = .66;
    const hem = cyl(body, [0, -.94, 0], .78, .78, .06, trimM, 40); hem.scale.z = .66;
    const collar = ball(body, [0, .75, .005], [.48, .06, .31], trimM);
    for (let i = 0; i < 3; i++) { const y = .57 - i * .28; const bow = new THREE.Group(); bow.position.set(0, y, .302); body.add(bow); ball(bow, [-.09, 0, 0], [.105, .07, .035], trimM); ball(bow, [.09, 0, 0], [.105, .07, .035], trimM); ball(bow, [0, 0, .015], [.045, .055, .04], trimM); }

    head = new THREE.Group(); head.position.set(0, 2.52, 0); doll.add(head);
    ball(head, [0, 0, 0], [.66, .77, .56], skinLight);
    ball(head, [0, .45, -.035], [.68, .46, .57], hair);
    for (const s of [-1, 1]) ball(head, [s * .43, .62, -.03], [.22, .22, .22], hair);
    for (let i = 0; i < 7; i++) { const x = -.42 + i * .14; ball(head, [x, .45 + Math.sin(i / 6 * Math.PI) * .08, .39], [.10, .20, .10], hairHi); }
    for (const s of [-1, 1]) {
      ball(head, [s * .65, -.06, 0], [.13, .20, .12], skin);
      ball(head, [s * .68, -.20, .07], [.035, .035, .025], goldM);
      ball(head, [s * .25, .12, .48], [.17, .19, .075], eyeWhite);
      ball(head, [s * .25, .11, .545], [.105, .12, .045], iris);
      ball(head, [s * .25, .11, .578], [.055, .07, .025], black);
      ball(head, [s * .22, .16, .60], [.027, .03, .012], white);
      ball(head, [s * .25, .36, .48], [.17, .035, .045], hair);
      ball(head, [s * .39, -.19, .42], [.13, .07, .025], mat('#e89b91', .8));
    }
    // smile
    const pts = []; const w = .22;
    for (let i = 0; i <= 20; i++) { const x = -w + 2 * w * i / 20; const y = -.30 - .055 * (1 - (x / w) ** 2); pts.push(new THREE.Vector3(x, y, .55)); }
    head.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, .018, 8, false), mat('#8b3440')));
    const pony = ball(head, [.42, -.52, -.40], [.26, .62, .25], hair); pony.rotation.z = -.22;
    for (let i = 0; i < 4; i++) ball(head, [.48 + i * .035, -.80 - i * .04, -.40], [.16, .22, .18], hairHi);

    arms = [];
    for (const s of [-1, 1]) { const a = limb(doll, [s * .52, 1.96, 0], .88, .14, skin); a.rotation.z = s * .12; ball(a, [0, -.49, 0], [.15, .18, .14], skinLight); arms.push(a); }
    legs = [];
    for (const s of [-1, 1]) { legs.push(limb(doll, [s * .24, .58, 0], .88, .16, skin)); cyl(doll, [s * .24, .12, .015], .16, .16, .25, white, 20); ball(doll, [s * .24, -.04, .12], [.23, .14, .38], shoe); }

    clock = new THREE.Clock();
    let waveUntil = 0;
    window.__taraWave = () => { waveUntil = clock.getElapsedTime() + 1.4; };
    resize = () => {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h; camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', resize);
    resize();

    (function tick(){
      requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      doll.position.y = Math.sin(t * 2) * .025;
      doll.rotation.y = Math.sin(t * .7) * .18;
      const waving = t < waveUntil;
      arms[1].rotation.z = waving ? 1.1 + Math.sin(t * 9) * .35 : .12;
      arms[0].rotation.z = -.12;
      arms[1].rotation.x = waving ? -.4 : 0;
      legs.forEach(l => l.rotation.x = 0);
      renderer.render(scene, camera);
    })();
  } catch (err) {
    const note = document.createElement('div');
    note.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;font-size:12px;color:#6a756d;text-align:center;padding:20px';
    note.textContent = '3D view needs WebGL — the chat still works.';
    stage.appendChild(note);
  }

  function wave(){ try { if (window.__taraWave) window.__taraWave(); } catch(e){} }
})();
