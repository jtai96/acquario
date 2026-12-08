// =====================================================================
//  OCEANO 3D - modalità 3D dell'Acquario Pixel.
//  Vasca 80×26×44 m in scala reale con i modelli del pack "3d pack sealife"
//  (fatti con Meshy AI, convertiti da .3mf a .glb e alleggeriti, in models/).
//  three.js r147 viene caricato solo la prima volta che si apre la modalità.
//  API: Ocean3D.open(), Ocean3D.close(), Ocean3D.isOpen
// =====================================================================
(() => {
'use strict';
const CDN = 'https://cdn.jsdelivr.net/npm/three@0.147.0/';
const LIBS = ['build/three.min.js', 'examples/js/controls/OrbitControls.js', 'examples/js/loaders/GLTFLoader.js'];
const MOBILE = matchMedia('(pointer:coarse)').matches || Math.min(screen.width, screen.height) < 700;

// Ogni modello è già normalizzato: lunghezza 1 lungo z, muso verso +z, centrato.
// mode: 0 = coda da lato a lato (pesci), 1 = su e giù (cetacei), 2 = pinne che remano (tartaruga)
const SPECIES = {
  humpback: { file: 'humpback', count: 1, L: 14, speed: 2.4, mode: 1, amp: 0.035,
    name: 'Megattera', latin: 'Megaptera novaeangliae', real: '12–16 m, fino a 30 t', speedTxt: 'crociera 8 km/h, fino a 27 km/h',
    tailTxt: 'su e giù (cetaceo)', chip: '14 m',
    fact: 'Ha le pinne pettorali più lunghe di tutti gli animali: fino a 5 metri, un terzo del corpo. I maschi cantano canzoni che durano ore e cambiano ogni anno.' },
  orca: { file: 'orca', count: 1, L: 7, speed: 3.2, mode: 1, amp: 0.05,
    name: 'Orca', latin: 'Orcinus orca', real: '6–8 m, fino a 6 t', speedTxt: 'fino a 56 km/h',
    tailTxt: 'su e giù (cetaceo)', chip: '7 m',
    fact: 'Nonostante il nome inglese "killer whale", è il delfino più grande che esista. La macchia bianca dietro l’occhio è diversa per ogni individuo.' },
  shark: { file: 'shark', count: 1, L: 5.5, speed: 2.6, mode: 0, amp: 0.075,
    name: 'Squalo bianco', latin: 'Carcharodon carcharias', real: '4,5–6 m, fino a 2 t', speedTxt: 'scatti fino a 40 km/h',
    tailTxt: 'da lato a lato (pesce)', chip: '5,5 m',
    fact: 'A differenza di orche e delfini muove la coda da lato a lato. Ha circa 300 denti seghettati in più file e li rinnova per tutta la vita.' },
  dolphin: { file: 'dolphin', count: 2, L: 3.4, speed: 3.9, mode: 1, amp: 0.06, chipName: 'Tursiopi',
    name: 'Tursiope', latin: 'Tursiops truncatus', real: '2–4 m, 150–650 kg', speedTxt: 'fino a 35 km/h',
    tailTxt: 'su e giù (cetaceo)', chip: '3,4 m',
    fact: 'È il delfino dei documentari: vive in gruppi, si riconosce con fischi personali e dorme tenendo sveglia metà del cervello alla volta.' },
  // generato con Meshy 6 (via Higgsfield): nasce "in piedi" con la pancia verso +z, lo sdraio
  manta: { file: 'manta', count: 1, L: 5.2, speed: 1.8, mode: 3, amp: 0.15, freq: 0.3, textured: true, chipName: 'Manta',
    name: 'Manta oceanica', latin: 'Mobula birostris', real: 'apertura alare 4,5–7 m, fino a 2 t', speedTxt: 'crociera 5 km/h, fino a 24 km/h',
    tailTxt: '"vola" battendo le pinne pettorali', chip: '5,5 m',
    fact: 'È la razza più grande del mondo e ha il cervello più grande, in proporzione, tra tutti i pesci. Filtra il plancton nuotando a bocca spalancata, e le macchie sulla pancia sono diverse per ogni individuo, come un’impronta digitale.' },
  turtle: { file: 'turtle', count: 2, L: 1.3, speed: 1.1, mode: 2, amp: 0.4, freq: 0.45, chipName: 'Tartarughe',
    name: 'Tartaruga verde', latin: 'Chelonia mydas', real: '1–1,5 m, fino a 200 kg', speedTxt: 'crociera 3 km/h, scatti fino a 35 km/h',
    tailTxt: 'rema con le pinne anteriori', chip: '1,3 m',
    fact: 'Si chiama "verde" per il grasso sotto il carapace, colorato dalle alghe e dalle fanerogame che mangia da adulta. Torna a deporre le uova sulla spiaggia dove è nata.' },
  jellyfish: { file: 'jellyfish', count: 5, L: 1.5, speed: 0.35, mode: 4, amp: 0.12, freq: 0.35, drift: true, textured: true, glass: true, chipName: 'Meduse',
    name: 'Medusa di Nomura', latin: 'Nemopilema nomurai', real: 'campana fino a 2 m, fino a 200 kg', speedTxt: 'si lascia portare dalle correnti',
    tailTxt: 'pulsa contraendo la campana', chip: '1,5 m',
    fact: 'È una delle meduse più grandi del mondo. Non ha cervello né cuore, è fatta per il 95% d’acqua e si sposta a scatti contraendo la campana, lasciandosi poi portare dalle correnti.' }
};
const MODELS_V = 4;   // cambiala quando sostituisci un file in models/, così il browser non usa la copia vecchia
// Decorazioni fatte con Higgsfield (stile low-poly): ciuffi di alghe e pesciolini gialli del banco.
const DECOR = { seaweed: {}, fish: {} };
const ORDER = ['humpback', 'orca', 'shark', 'manta', 'dolphin', 'turtle', 'jellyfish'];

const CSS = `
#o3d{position:fixed;inset:0;z-index:20;background:#04121f;color:#e6f0ff;font:14px "Segoe UI",system-ui,sans-serif;display:none;touch-action:none}
#o3d.on{display:block}
#o3d [hidden]{display:none!important}
#o3d canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
#o3d .hud{position:absolute;z-index:2}
#o3d .ttl{top:calc(env(safe-area-inset-top,0px) + 14px);left:max(14px,env(safe-area-inset-left,0px));pointer-events:none;max-width:calc(100% - 200px)}
#o3d .ttl b{display:block;color:#6ed2ff;font-size:clamp(18px,3.4vw,26px);letter-spacing:.5px}
#o3d .ttl span{color:#8ca5c8;font-size:12px}
#o3d button{font:600 13px "Segoe UI",system-ui,sans-serif;color:#e6f0ff;background:rgba(14,26,48,.86);border:2px solid #3c6496;padding:8px 13px;cursor:pointer;border-radius:0}
#o3d button:hover{border-color:#6ed2ff}
#o3d button:focus-visible{outline:2px solid #ffe65a;outline-offset:2px}
#o3d button[aria-pressed=true]{background:#6ed2ff;color:#0e1a30;border-color:#6ed2ff}
#o3d .back{top:calc(env(safe-area-inset-top,0px) + 14px);right:max(14px,env(safe-area-inset-right,0px))}
#o3d .dock{left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:0 10px}
#o3d .dock small{font-weight:400;opacity:.75;margin-left:5px}
#o3d .card{top:calc(env(safe-area-inset-top,0px) + 62px);right:max(14px,env(safe-area-inset-right,0px));width:min(290px,calc(100% - 28px));
  background:rgba(14,26,48,.92);border:2px solid #6ed2ff;padding:12px 14px}
#o3d .card h2{margin:0;font-size:18px;color:#6ed2ff}
#o3d .card i{display:block;color:#8ca5c8;font-size:12px;margin:2px 0 8px}
#o3d .card dl{display:grid;grid-template-columns:auto 1fr;gap:3px 10px;margin:0 0 8px;font-size:12.5px}
#o3d .card dt{color:#8ca5c8;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;padding-top:2px}
#o3d .card dd{margin:0}
#o3d .card p{margin:0;font-size:12.5px;line-height:1.45}
#o3d .load{inset:0;display:grid;place-items:center;text-align:center;pointer-events:none;color:#8ca5c8}
#o3d .load b{display:block;color:#6ed2ff;font-size:16px;margin-bottom:6px}
#o3d .bar{width:220px;height:10px;border:1px solid #3c6496;background:#1a2c4c;margin:10px auto 0}
#o3d .bar div{height:100%;width:0;background:#6ed2ff;transition:width .2s}
@media (max-width:640px){
  #o3d .card{top:auto;bottom:calc(env(safe-area-inset-bottom,0px) + 112px)}
  #o3d .ttl span{display:none}
  #o3d button{padding:7px 10px;font-size:12px}
}`;

let root, built = false, building = null, raf = 0, isOpen = false;
const $ = (s) => root.querySelector(s);

function loadScript(src) {
  return new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = src; s.onload = ok;
    s.onerror = () => ko(new Error('non riesco a scaricare ' + src.split('/').pop()));
    document.head.appendChild(s);
  });
}

function makeDom() {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  root = document.createElement('div'); root.id = 'o3d';
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Oceano 3D');
  root.innerHTML = `
    <canvas aria-label="Vasca oceanica 3D con megattera, orca, squalo bianco, manta, tursiopi, tartarughe verdi e meduse"></canvas>
    <div class="hud ttl"><b>OCEANO 3D</b><span>Trascina per ruotare · rotella o pizzico per lo zoom · scegli un animale da seguire</span></div>
    <button type="button" class="hud back" title="Torna all'acquario pixel (Esc)">◀ Acquario Pixel</button>
    <aside class="hud card" hidden><h2></h2><i></i>
      <dl><dt>In natura</dt><dd data-k="real"></dd><dt>Velocità</dt><dd data-k="speedTxt"></dd><dt>Nuoto</dt><dd data-k="tailTxt"></dd></dl><p></p></aside>
    <div class="hud dock" role="group" aria-label="Telecamera"></div>
    <div class="hud load"><div><b>Riempio l'oceano…</b><span class="msg">scarico la grafica 3D</span><div class="bar"><div></div></div></div></div>`;
  document.body.appendChild(root);
  const dock = $('.dock');
  const mkChip = (key, label, small) => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.follow = key;
    b.setAttribute('aria-pressed', String(key === '-1')); b.textContent = label;
    if (small) { const s = document.createElement('small'); s.textContent = small; b.appendChild(s); }
    dock.appendChild(b);
  };
  mkChip('-1', 'Vista libera');
  for (const k of ORDER) mkChip(k, SPECIES[k].chipName || SPECIES[k].name, SPECIES[k].chip);
  $('.back').onclick = () => close();
}

function progress(f, msg) {
  $('.bar div').style.width = Math.round(f * 100) + '%';
  if (msg) $('.msg').textContent = msg;
}

// ---------------------------------------------------------------------
async function build() {
  progress(0.05);
  for (let i = 0; i < LIBS.length; i++) { await loadScript(CDN + LIBS[i]); progress(0.05 + 0.25 * (i + 1) / LIBS.length); }
  const THREE = window.THREE;
  const tmp = new THREE.Vector3();
  const TW = 64, TH = 24, TD = 36;
  const canvas = $('canvas');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !MOBILE || devicePixelRatio < 2, powerPreference: 'high-performance' }); }
  catch (e) { throw new Error('il browser non riesce ad avviare la grafica 3D (WebGL)'); }
  renderer.setPixelRatio(Math.min(MOBILE ? 1.5 : 2, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = MOBILE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x04121f);
  scene.fog = new THREE.FogExp2(0x0b3a55, 0.0075);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 600);
  camera.position.set(0, 13, 50);
  const controls = new THREE.OrbitControls(camera, canvas);
  controls.target.set(0, 10, 0);
  controls.enableDamping = true;
  controls.minDistance = 4;
  controls.maxDistance = 130;
  controls.maxPolarAngle = Math.PI * 0.62;

  // ---------- luce ----------
  scene.add(new THREE.HemisphereLight(0xa8e4ff, 0x0b2a3a, 0.9));
  const sun = new THREE.DirectionalLight(0xe6f8ff, 1.05);
  sun.position.set(14, 60, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 22, bottom: -22, near: 1, far: 120 });
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x3fa7d6, 0.4);
  rim.position.set(-30, 10, -30);
  scene.add(rim);

  // ---------- sabbia ----------
  const sandH = (x, z) => 0.6 + 0.5 * Math.sin(x * 0.2) * Math.cos(z * 0.3) + 0.16 * Math.sin(x * 0.8 + z * 0.6)
    + Math.max(0, -z / (TD / 2)) * 2.2;
  const sandGeo = new THREE.PlaneGeometry(TW, TD, MOBILE ? 120 : 200, MOBILE ? 66 : 110);
  sandGeo.rotateX(-Math.PI / 2);
  {
    const p = sandGeo.attributes.position, col = [];
    const a = new THREE.Color(0x9c8a66), b = new THREE.Color(0x6f5f45), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, sandH(x, z));
      c.lerpColors(a, b, 0.5 + 0.5 * Math.sin(x * 1.6 + Math.cos(z * 1.2) * 2) * Math.random());
      col.push(c.r, c.g, c.b);
    }
    sandGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    sandGeo.computeVertexNormals();
  }
  const sand = new THREE.Mesh(sandGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  sand.receiveShadow = true;
  scene.add(sand);

  // caustiche: due strati che scorrono in direzioni diverse
  function causticTexture() {
    const s = 256, cv = document.createElement('canvas'); cv.width = cv.height = s;
    const g = cv.getContext('2d'), img = g.createImageData(s, s);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const u = x / s * Math.PI * 2, v = y / s * Math.PI * 2;
      const f = Math.sin(u * 3 + Math.sin(v * 2) * 1.6) + Math.sin(v * 4 + Math.sin(u * 3) * 1.3) + Math.sin((u + v) * 2 + Math.sin(u * 5 - v * 2) * 0.9);
      const k = Math.pow(Math.max(0, 1 - Math.abs(f) * 0.85), 5);
      const i = (y * s + x) * 4;
      img.data[i] = 150 * k; img.data[i + 1] = 225 * k; img.data[i + 2] = 255 * k; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  const caustics = [];
  for (let k = 0; k < 2; k++) {
    const tex = causticTexture();
    tex.repeat.set(k ? 11 : 8, k ? 6 : 4.5);
    scene.add(new THREE.Mesh(sandGeo, new THREE.MeshBasicMaterial({
      map: tex, transparent: true, opacity: k ? 0.16 : 0.22, blending: THREE.AdditiveBlending, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2 - k, polygonOffsetUnits: -2 - k })));
    caustics.push(tex);
  }

  // ---------- rocce ----------
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x4d5d66, roughness: 0.95, flatShading: true });
  function rock(x, z, r, sy) {
    const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      const n = 1 + 0.18 * Math.sin(v.x * 3.1 / r * 2 + v.z * 1.7) + 0.12 * Math.cos(v.y * 4.3 / r * 2 + v.x * 2.2);
      v.multiplyScalar(n); p.setXYZ(i, v.x, v.y * sy, v.z);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, rockMat);
    m.position.set(x, sandH(x, z) - r * 0.2, z);
    m.rotation.y = x * 1.3;
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }
  rock(-25, -12, 3.6, 0.8); rock(-21.5, -14, 2.4, 1.1); rock(22, -12.5, 4.2, 0.7); rock(27, -9, 2, 0.9);
  rock(6, -14, 2.7, 1.3); rock(-6, -14.5, 1.7, 1); rock(13, 12, 1.4, 0.7); rock(-15, 13, 1.1, 0.8); rock(-2, 10, 0.8, 0.7);

  // ---------- vasca ----------
  const water = new THREE.Mesh(new THREE.BoxGeometry(TW, TH, TD), new THREE.MeshBasicMaterial({
    color: 0x1c7396, transparent: true, opacity: 0.1, side: THREE.BackSide, depthWrite: false }));
  water.position.y = TH / 2;
  scene.add(water);
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(TW, TH, TD)),
    new THREE.LineBasicMaterial({ color: 0xa6e2f5, transparent: true, opacity: 0.55 }));
  frame.position.y = TH / 2;
  scene.add(frame);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(TW + 2, 2.4, TD + 2), new THREE.MeshStandardMaterial({ color: 0x142430, roughness: 0.6 }));
  stand.position.y = -1.2; stand.receiveShadow = true;
  scene.add(stand);
  const SURF = TH - 0.9;
  const surfGeo = new THREE.PlaneGeometry(TW, TD, MOBILE ? 48 : 80, MOBILE ? 26 : 44);
  surfGeo.rotateX(-Math.PI / 2);
  const surfBase = Float32Array.from(surfGeo.attributes.position.array);
  const surface = new THREE.Mesh(surfGeo, new THREE.MeshStandardMaterial({
    color: 0x86d6ee, transparent: true, opacity: 0.3, roughness: 0.12, metalness: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  surface.position.y = SURF;
  scene.add(surface);

  // ---------- bolle ----------
  function dotTexture() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 30);
    gr.addColorStop(0, 'rgba(255,255,255,0.15)'); gr.addColorStop(0.75, 'rgba(220,250,255,0.6)'); gr.addColorStop(1, 'rgba(220,250,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
    return new THREE.CanvasTexture(cv);
  }
  const BN = MOBILE ? 150 : 260, emit = [[-23, -12], [23, -12], [5, -14], [-5, -14.5]];
  const bPos = new Float32Array(BN * 3), bData = [];
  for (let i = 0; i < BN; i++) {
    const e = emit[i % emit.length];
    bData.push({ e, sp: 1.2 + Math.random() * 2, ph: Math.random() * 6 });
    bPos[i * 3] = e[0]; bPos[i * 3 + 1] = Math.random() * SURF; bPos[i * 3 + 2] = e[1];
  }
  const bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  scene.add(new THREE.Points(bGeo, new THREE.PointsMaterial({ size: 0.4, map: dotTexture(), transparent: true, depthWrite: false })));

  // ---------- animali (modelli del pack) ----------
  progress(0.32, 'carico gli animali');
  const loader = new THREE.GLTFLoader();
  const files = [...new Set(ORDER.map(k => SPECIES[k].file))];
  let done = 0;
  const geos = {}, maps = {}, decor = {};
  await Promise.all(files.map(f => new Promise((ok, ko) => loader.load('models/' + f + '.glb?v=' + MODELS_V, (g) => {
    let mesh = null; g.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
    // stessa forma per tutti: muso verso +z, centrato, lunghezza 1 lungo z (poi si scala ai metri veri)
    g.scene.updateMatrixWorld(true);
    const geo = mesh.geometry.clone(); geo.applyMatrix4(mesh.matrixWorld);
    const sp = SPECIES[ORDER.find(k => SPECIES[k].file === f)];
    if (sp.rotX) geo.rotateX(sp.rotX);
    geo.computeBoundingBox();
    const bb = geo.boundingBox, c = bb.getCenter(new THREE.Vector3()), len = bb.max.z - bb.min.z;
    geo.translate(-c.x, -c.y, -c.z); geo.scale(1 / len, 1 / len, 1 / len);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    if (sp.backColor) {               // dorso scuro e pancia chiara (la texture generata è tutta chiara)
      const n = geo.attributes.normal, col = new Float32Array(n.count * 3), dark = new THREE.Color(sp.backColor);
      for (let i = 0; i < n.count; i++) {
        const t = THREE.MathUtils.smoothstep(n.getY(i), -0.15, 0.35);
        col[i * 3] = 1 + (dark.r - 1) * t; col[i * 3 + 1] = 1 + (dark.g - 1) * t; col[i * 3 + 2] = 1 + (dark.b - 1) * t;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    geos[f] = geo;
    maps[f] = mesh.material && mesh.material.map || null;
    progress(0.32 + 0.6 * (++done) / (files.length + 2));
    ok();
  }, undefined, () => ko(new Error('non trovo il modello ' + f + '.glb'))))).concat(
    // alghe (altezza 1, base a y = 0) e pesciolino (lunghezza 1, muso verso +z)
    Object.keys(DECOR).map(f => new Promise((ok, ko) => loader.load('models/' + f + '.glb?v=' + MODELS_V, (g) => {
      let mesh = null; g.scene.traverse(o => { if (o.isMesh && !mesh) mesh = o; });
      g.scene.updateMatrixWorld(true);
      const geo = mesh.geometry.clone(); geo.applyMatrix4(mesh.matrixWorld);
      if (DECOR[f].rotY) geo.rotateY(DECOR[f].rotY);
      geo.computeBoundingBox();
      const bb = geo.boundingBox, c = bb.getCenter(new THREE.Vector3());
      const k = 1 / (f === 'seaweed' ? bb.max.y - bb.min.y : bb.max.z - bb.min.z);
      geo.translate(-c.x, f === 'seaweed' ? -bb.min.y : -c.y, -c.z); geo.scale(k, k, k);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      decor[f] = { geo, map: mesh.material && mesh.material.map || null };
      progress(0.32 + 0.6 * (++done) / (files.length + 2));
      ok();
    }, undefined, () => ko(new Error('non trovo il modello ' + f + '.glb')))))));

  // Patch comune: aggiunge un movimento nel vertex shader (anche all'ombra, così l'ombra segue la forma).
  const uTime = { value: 0 };
  function wobble(mat, key, code) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = 'uniform float uTime;\nattribute float aPh;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + code);
    };
    mat.customProgramCacheKey = () => key;
    return mat;
  }

  // ---------- alghe ----------
  const SWAY = `float fy = transformed.y * transformed.y;
    transformed.x += sin(uTime * 0.9 + aPh + transformed.y * 3.0) * fy * 0.16;
    transformed.z += cos(uTime * 0.7 + aPh + transformed.y * 2.2) * fy * 0.11;`;
  const KN = MOBILE ? 16 : 26;
  const swGeo = decor.seaweed.geo, d0 = new THREE.Object3D();
  const swPh = new Float32Array(KN);
  const weeds = new THREE.InstancedMesh(swGeo, wobble(new THREE.MeshStandardMaterial({
    map: decor.seaweed.map, roughness: 0.75, side: THREE.DoubleSide }), 'sway', SWAY), KN);
  weeds.customDepthMaterial = wobble(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 'swayDepth', SWAY);
  for (let i = 0; i < KN; i++) {
    let x, z;
    if (i < KN * 0.7) {                // fila sul fondo della vasca
      const n = Math.round(KN * 0.7);
      x = -TW / 2 + 3 + (i / (n - 1)) * (TW - 6) + (Math.random() - 0.5) * 2.5;
      z = -TD / 2 + 1.5 + Math.random() * 4;
    } else {                           // qualche ciuffo sui lati
      const side = i % 2 ? 1 : -1;
      x = side * (TW / 2 - 2 - Math.random() * 3);
      z = -TD / 2 + 7 + Math.random() * (TD - 12);
    }
    const h = 7.5 + Math.random() * 8;
    d0.position.set(x, sandH(x, z) - 0.3, z);
    d0.rotation.set(0, Math.random() * Math.PI * 2, 0);
    d0.scale.setScalar(h);
    d0.updateMatrix();
    weeds.setMatrixAt(i, d0.matrix);
    swPh[i] = Math.random() * 6.28;
  }
  swGeo.setAttribute('aPh', new THREE.InstancedBufferAttribute(swPh, 1));
  weeds.castShadow = !MOBILE; weeds.receiveShadow = true;
  scene.add(weeds);

  // Ondulazione del corpo nel vertex shader (costa niente alla CPU, va bene anche sul telefono).
  // s = 0 al muso, 1 alla coda; la coda si piega di più. Per la tartaruga muove le pinne.
  function swimMaterial(sp) {
    const u = { uPhase: { value: 0 }, uAmp: { value: sp.amp }, uMode: { value: sp.mode } };
    const map = maps[sp.file];
    const m = map
      ? new THREE.MeshStandardMaterial({ map, vertexColors: !!sp.backColor, roughness: sp.glass ? 0.2 : 0.5, metalness: 0.02, side: THREE.DoubleSide })
      : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05 });
    if (sp.glass) Object.assign(m, { transparent: true, opacity: 0.78, depthWrite: false, emissive: new THREE.Color(0x6fa8d8), emissiveMap: map, emissiveIntensity: 0.35 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      // Tartaruga: modello rigido, niente pieghe morbide. Ogni pinna anteriore è un'ala con 2 nodi
      // (spalla e gomito) e 2 segmenti rigidi: braccio e pala. Ogni vertice appartiene a UN solo pezzo
      // e si muove tutto insieme a lui. Il gomito segue la spalla con un po' di ritardo, come un'ala che batte.
      // Pinne posteriori: un solo segmento rigido che ruota poco. Carapace, testa e coda restano fermi.
      const head = `uniform float uPhase, uAmp, uMode;
        const vec2 SHOULDER = vec2(0.24, -0.02), ELBOW = vec2(0.40, -0.02), HIP = vec2(0.06, -0.02);
        // 0 = corpo, 1 = braccio, 2 = pala, 3 = pinna posteriore
        float flipSeg(vec3 p) {
          if (abs(uMode - 2.0) > 0.5) return 0.0;   // solo la tartaruga
          float ax = abs(p.x);
          if (length(vec2(p.x / 0.31, (p.z + 0.03) / 0.33)) < 1.0) return 0.0;  // dentro il carapace
          if (ax > ELBOW.x) return 2.0;
          if (ax > SHOULDER.x) return 1.0;
          if (0.5 - p.z > 0.72 && ax > HIP.x) return 3.0;
          return 0.0;
        }
        vec2 rot2(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
        float aShoulder() { return -uAmp * sin(uPhase); }
        float aElbow() { return -uAmp * 0.7 * sin(uPhase - 0.9); }
        float aHip() { return -uAmp * 0.35 * sin(uPhase + 2.4); }
        float flipTotal(float seg) {
          return seg == 1.0 ? aShoulder() : seg == 2.0 ? aShoulder() + aElbow() : seg == 3.0 ? aHip() : 0.0;
        }
        vec2 flipMove(vec2 q, float seg) {      // q = (distanza dal centro verso l'esterno, altezza)
          if (seg == 1.0) return SHOULDER + rot2(q - SHOULDER, aShoulder());
          if (seg == 2.0) return SHOULDER + rot2(ELBOW - SHOULDER, aShoulder()) + rot2(q - ELBOW, aShoulder() + aElbow());
          if (seg == 3.0) return HIP + rot2(q - HIP, aHip());
          return q;
        }
`;
      sh.vertexShader = head + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float seg = flipSeg(position), sg = sign(position.x);
        if (seg > 0.0) { vec2 n = rot2(vec2(sg * objectNormal.x, objectNormal.y), flipTotal(seg)); objectNormal.xy = vec2(sg * n.x, n.y); }`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        float s = 0.5 - position.z;
        if (uMode < 1.5) {
          float k = max(0.0, s - 0.22) / 0.78;
          float d = uAmp * k * k * sin(6.2832 * 0.85 * s - uPhase);
          if (uMode < 0.5) transformed.x += d; else transformed.y += d;
        } else if (uMode > 3.5) {
          // medusa: la campana si stringe e si allunga a ogni pulsazione, i tentacoli ondeggiano sotto
          float bell = smoothstep(0.2, 0.45, position.y), pulse = sin(uPhase);
          transformed.xz *= 1.0 - uAmp * pulse * bell;
          transformed.y += uAmp * 0.6 * pulse * bell * (position.y - 0.2);
          float hang = smoothstep(0.3, -0.9, position.y);
          transformed.x += hang * hang * 0.08 * sin(uPhase * 0.5 - position.y * 4.0);
          transformed.z += hang * hang * 0.08 * cos(uPhase * 0.43 - position.y * 3.5);
        } else if (uMode > 2.5) {
          // manta: le ali battono come onde che scorrono dal muso verso la coda, le punte si muovono di più
          float w = max(0.0, abs(position.x) - 0.12);
          transformed.y += uAmp * w * w * 4.0 * sin(uPhase - s * 2.2);
        } else if (seg > 0.0) {
          vec2 q = flipMove(vec2(sg * transformed.x, transformed.y), seg);
          transformed.xy = vec2(sg * q.x, q.y);
        }`);
    };
    m.customProgramCacheKey = () => 'swim';
    return { m, u };
  }

  const animals = [];
  for (const key of ORDER) {
    const sp = SPECIES[key];
    for (let n = 0; n < sp.count; n++) {
      const { m, u } = swimMaterial(sp);
      const mesh = new THREE.Mesh(geos[sp.file], m);
      mesh.scale.setScalar(sp.L);
      mesh.castShadow = !sp.glass;
      const group = new THREE.Group(); group.add(mesh); scene.add(group);
      animals.push({ key, sp, L: sp.L, group, mesh, u, phase: Math.random() * 6, speed: sp.speed * (0.9 + Math.random() * 0.2),
        pos: new THREE.Vector3(), vel: new THREE.Vector3(), target: new THREE.Vector3(), timer: 0, roll: 0 });
    }
  }
  const bounds = (a) => ({
    x: TW / 2 - a.L * 0.62 - 0.5, z: TD / 2 - a.L * 0.62 - 0.5,
    yMin: a.sp.drift ? 6 : 3 + a.L * 0.18, yMax: SURF - 1.2 - a.L * (a.sp.drift ? 0.6 : 0.15)
  });
  function pickTarget(a) {
    const b = bounds(a);
    // i tursiopi stanno vicini al compagno
    const mate = a.key === 'dolphin' && animals.find(o => o !== a && o.key === 'dolphin');
    if (mate && Math.random() < 0.6) a.target.copy(mate.target).add(new THREE.Vector3(Math.random() * 6 - 3, Math.random() * 3 - 1.5, Math.random() * 6 - 3));
    else a.target.set((Math.random() * 2 - 1) * b.x, b.yMin + Math.random() * (b.yMax - b.yMin), (Math.random() * 2 - 1) * Math.max(0.5, b.z));
    a.target.x = Math.max(-b.x, Math.min(b.x, a.target.x)); a.target.z = Math.max(-b.z, Math.min(b.z, a.target.z));
    a.target.y = Math.max(b.yMin, Math.min(b.yMax, a.target.y));
    a.timer = 7 + Math.random() * 9;
  }
  animals.forEach((a, i) => {
    const b = bounds(a);
    a.pos.set(-24 + i * 7, b.yMin + (b.yMax - b.yMin) * ((i * 0.37) % 1), (i % 2 ? 1 : -1) * (2 + i));
    if (a.sp.drift) a.pos.set((Math.random() * 2 - 1) * b.x, b.yMin + Math.random() * (b.yMax - b.yMin), (Math.random() * 2 - 1) * b.z);
    a.pos.x = Math.max(-b.x, Math.min(b.x, a.pos.x)); a.pos.z = Math.max(-b.z, Math.min(b.z, a.pos.z));
    a.vel.set(i % 2 ? -1 : 1, 0, 0.3).setLength(a.speed);
    pickTarget(a);
    a.group.position.copy(a.pos);
    a.group.lookAt(tmp.copy(a.pos).add(a.vel));
  });

  const dummy = new THREE.Object3D(), tmp2 = new THREE.Vector3(), desired = new THREE.Vector3(), prevFwd = new THREE.Vector3();
  function updateJelly(a, dt, b) {
    // la medusa non "nuota": a ogni contrazione dà una spinta verso l'alto, poi scende piano e va con la corrente
    a.timer -= dt;
    if (a.timer < 0) pickTarget(a);
    a.phase += dt * Math.PI * 2 * a.sp.freq;
    a.u.uPhase.value = a.phase;
    const push = Math.max(0, Math.sin(a.phase - 0.6));
    desired.subVectors(a.target, a.pos); desired.y = 0;
    if (desired.lengthSq() > 0.01) desired.setLength(a.speed);
    a.vel.x += (desired.x - a.vel.x) * dt * 0.3; a.vel.z += (desired.z - a.vel.z) * dt * 0.3;
    a.vel.y = push * 0.7 - 0.18 + (a.target.y - a.pos.y) * 0.02;
    a.pos.addScaledVector(a.vel, dt);
    a.pos.x = Math.max(-b.x, Math.min(b.x, a.pos.x));
    a.pos.z = Math.max(-b.z, Math.min(b.z, a.pos.z));
    a.pos.y = Math.max(b.yMin, Math.min(b.yMax, a.pos.y));
    a.group.position.copy(a.pos);
    a.spin = (a.spin || 0) + dt * 0.05;
    a.group.rotation.set(a.vel.z * 0.35, a.spin, -a.vel.x * 0.35);
  }
  function updateAnimal(a, dt) {
    const b = bounds(a);
    if (a.sp.drift) return updateJelly(a, dt, b);
    a.timer -= dt;
    if (a.timer < 0 || a.pos.distanceTo(a.target) < a.L * 0.8 + 1) pickTarget(a);
    desired.subVectors(a.target, a.pos); desired.y *= 0.45;
    for (const o of animals) {          // distanza dagli altri animali grandi
      if (o === a) continue;
      tmp.subVectors(a.pos, o.pos);
      const d = tmp.length(), min = (a.L + o.L) * 0.55 + 0.8;
      if (d < min && d > 0.001) desired.add(tmp.multiplyScalar((min - d) / d * 4));
    }
    // allontanati dalle pareti prima di toccarle
    const wall = (v, lim) => v > lim - 2 ? -(v - lim + 2) * 3 : v < -lim + 2 ? (-lim + 2 - v) * 3 : 0;
    desired.x += wall(a.pos.x, b.x); desired.z += wall(a.pos.z, b.z);
    desired.setLength(a.speed);
    prevFwd.copy(a.vel).normalize();
    a.vel.lerp(desired, Math.min(1, dt * 0.7)).setLength(a.speed);
    // niente salite o picchiate ripide: al massimo ~20° di inclinazione
    const vmax = a.speed * 0.34;
    if (Math.abs(a.vel.y) > vmax) { a.vel.y = Math.sign(a.vel.y) * vmax; a.vel.setLength(a.speed); }
    a.pos.addScaledVector(a.vel, dt);
    a.pos.x = Math.max(-b.x, Math.min(b.x, a.pos.x));
    a.pos.z = Math.max(-b.z, Math.min(b.z, a.pos.z));
    a.pos.y = Math.max(b.yMin, Math.min(b.yMax, a.pos.y));
    a.group.position.copy(a.pos);
    // virata morbida: si inclina un po' dentro la curva
    const turn = prevFwd.x * a.vel.z - prevFwd.z * a.vel.x;
    a.roll += ((-turn / Math.max(dt, 1e-3) / a.speed) * 0.6 - a.roll) * Math.min(1, dt * 2);
    a.roll = Math.max(-0.45, Math.min(0.45, a.roll));
    dummy.position.copy(a.pos); dummy.lookAt(tmp.copy(a.pos).add(a.vel)); dummy.rotateZ(a.roll);
    a.group.quaternion.slerp(dummy.quaternion, Math.min(1, dt * 2));
    a.phase += dt * Math.PI * 2 * (a.sp.freq || a.speed / (a.L * 0.75));
    a.u.uPhase.value = a.phase;
    if (a.sp.mode === 2) a.mesh.position.y = Math.sin(a.phase) * 0.03; // la tartaruga sale e scende a ogni bracciata
  }

  // ---------- banco di pesciolini ----------
  const FN = MOBILE ? 90 : 150;
  const FISH_L = 0.6;                  // lunghezza di un pesciolino in metri
  const fishGeo = decor.fish.geo.clone(); fishGeo.scale(FISH_L, FISH_L, FISH_L);
  const fishPh = new Float32Array(FN);
  for (let i = 0; i < FN; i++) fishPh[i] = Math.random() * 6.28;
  fishGeo.setAttribute('aPh', new THREE.InstancedBufferAttribute(fishPh, 1));
  // coda che sbatte di lato: s = 0 al muso, 1 alla coda
  const school = new THREE.InstancedMesh(fishGeo, wobble(new THREE.MeshStandardMaterial({
    map: decor.fish.map, roughness: 0.5, side: THREE.DoubleSide }), 'fishTail', `
    float s = clamp(0.5 - transformed.z / ${FISH_L.toFixed(2)}, 0.0, 1.0);
    transformed.x += ${(FISH_L * 0.12).toFixed(3)} * s * s * sin(uTime * 13.0 + aPh - s * 4.0);`), FN);
  school.castShadow = !MOBILE;
  scene.add(school);
  const fish = [];
  for (let i = 0; i < FN; i++) {
    const off = new THREE.Vector3().randomDirection().multiplyScalar(0.8 + Math.random() * 2.6); off.y *= 0.6;
    fish.push({ p: new THREE.Vector3(off.x, 9 + off.y, off.z), v: new THREE.Vector3(1, 0, 0), off });
  }
  const center = new THREE.Vector3();
  function updateFish(t, dt) {
    center.set(Math.sin(t * 0.08) * 20, 9.5 + Math.sin(t * 0.21) * 4.5, Math.cos(t * 0.13) * 9);
    for (let i = 0; i < FN; i++) {
      const f = fish[i];
      desired.copy(center).add(f.off).sub(f.p);
      f.v.addScaledVector(desired, dt * 1.2);
      for (const a of animals) {        // scappano dai predatori (e si scostano dagli altri)
        if (a.key === 'turtle' || a.sp.drift) continue;
        tmp.subVectors(f.p, a.pos);
        const d = tmp.length(), r = a.L * 0.7 + 3;
        if (d < r) f.v.addScaledVector(tmp.normalize(), (r - d) * 9 * dt);
      }
      const s = f.v.length();
      if (s > 6) f.v.multiplyScalar(6 / s); else if (s < 1.4) f.v.multiplyScalar(1.4 / Math.max(s, 0.01));
      f.p.addScaledVector(f.v, dt);
      f.p.x = Math.max(-TW / 2 + 0.5, Math.min(TW / 2 - 0.5, f.p.x));
      f.p.y = Math.max(2.5, Math.min(SURF - 0.5, f.p.y));
      f.p.z = Math.max(-TD / 2 + 0.5, Math.min(TD / 2 - 0.5, f.p.z));
      dummy.position.copy(f.p); dummy.rotation.set(0, 0, 0); dummy.lookAt(tmp.copy(f.p).add(f.v)); dummy.updateMatrix();
      school.setMatrixAt(i, dummy.matrix);
    }
    school.instanceMatrix.needsUpdate = true;
  }

  // ---------- segui un animale ----------
  let follow = null;
  const card = $('.card');
  function setFollow(key) {
    follow = key === '-1' ? null : animals.find(a => a.key === key);
    root.querySelectorAll('[data-follow]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.follow === key)));
    if (!follow) { card.hidden = true; return; }
    const sp = follow.sp;
    card.querySelector('h2').textContent = sp.name;
    card.querySelector('i').textContent = sp.latin;
    card.querySelectorAll('dd').forEach(d => { d.textContent = sp[d.dataset.k]; });
    card.querySelector('p').textContent = sp.fact;
    card.hidden = false;
    const dir = tmp.subVectors(camera.position, controls.target).setLength(follow.L * 2.2 + 2.5);
    camera.position.copy(follow.pos).add(dir);
    controls.target.copy(follow.pos);
  }
  root.querySelectorAll('[data-follow]').forEach(b => b.addEventListener('click', () => setFollow(b.dataset.follow)));

  function resize() {
    const w = root.clientWidth || innerWidth, h = root.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 66 : 48;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', () => { if (isOpen) resize(); });

  const clock = new THREE.Clock();
  let t = 0, surfT = 0;
  const prevTarget = new THREE.Vector3();
  function tick() {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, clock.getDelta());
    t += dt;
    for (const a of animals) updateAnimal(a, dt);
    updateFish(t, dt);
    caustics[0].offset.set(t * 0.012, t * 0.007);
    caustics[1].offset.set(-t * 0.009, t * 0.011);
    uTime.value = t;                   // alghe e pesciolini si muovono nello shader
    surfT -= dt;
    if (surfT <= 0) {                  // la superficie non serve aggiornarla a ogni frame
      surfT = MOBILE ? 1 / 24 : 0;
      const sp = surfGeo.attributes.position.array;
      for (let i = 0; i < sp.length; i += 3) {
        const x = surfBase[i], z = surfBase[i + 2];
        sp[i + 1] = Math.sin(x * 0.25 + t * 1.1) * 0.12 + Math.cos(z * 0.35 + t * 1.4) * 0.1;
      }
      surfGeo.attributes.position.needsUpdate = true;
      surfGeo.computeVertexNormals();
    }
    for (let i = 0; i < BN; i++) {
      const b = bData[i];
      bPos[i * 3 + 1] += b.sp * dt;
      bPos[i * 3] = b.e[0] + Math.sin(t * 2 + b.ph) * 0.35 * (bPos[i * 3 + 1] / SURF);
      if (bPos[i * 3 + 1] > SURF) bPos[i * 3 + 1] = 2;
    }
    bGeo.attributes.position.needsUpdate = true;
    if (follow) {
      prevTarget.copy(controls.target);
      controls.target.lerp(follow.pos, 1 - Math.exp(-dt * 3));
      camera.position.add(tmp2.subVectors(controls.target, prevTarget));
    }
    controls.update();
    renderer.render(scene, camera);
  }
  progress(1);
  let firstStart = true;
  function start() {
    resize();
    if (firstStart && camera.aspect < 0.8) {   // telefono in verticale: vista di tre quarti lungo la vasca
      camera.position.set(26, 12, 30); controls.target.set(-4, 10, 0);
    }
    firstStart = false;
    clock.getDelta(); tick();
  }
  return { start, setFollow, animals, renderer, camera, controls };
}

// ---------------------------------------------------------------------
let api = null;
async function open() {
  if (!root) makeDom();
  root.classList.add('on'); isOpen = true;
  if (location.hash !== '#oceano3d') history.replaceState(null, '', '#oceano3d');
  if (!api) {
    if (!building) building = build();
    try { api = await building; }
    catch (e) {
      building = null;
      $('.load b').textContent = 'Non riesco ad aprire l’oceano 3D';
      $('.msg').textContent = (e && e.message ? e.message : 'errore') + '. Riprova più tardi.';
      return;
    }
    $('.load').hidden = true;
  }
  if (!isOpen) return;
  cancelAnimationFrame(raf);
  api.start();
  $('.back').focus({ preventScroll: true });
}
function close() {
  if (!root) return;
  isOpen = false;
  root.classList.remove('on');
  cancelAnimationFrame(raf);
  if (location.hash === '#oceano3d') history.replaceState(null, '', location.pathname + location.search);
  if (window.onOcean3DClose) window.onOcean3DClose();
}

window.Ocean3D = { open, close, get isOpen() { return isOpen; }, get api() { return api; } };
})();
