// Set 3D riusabile per HyperFrames (Three.js r187, sopra kit3d.mjs): un piccolo «diorama» in cui la camera si muove
// davvero in tre dimensioni, come in Blender o in Dinoctor. Creato per il capitolo storico del reel «Tredicesima»
// (08/12/2026, stile documentario: riferimenti in produzione/tredicesima-natale/dati/stile-documentario.md).
//
// Cosa offre:
//   - foto vere come oggetti fisici: stampa con bordo, polaroid con didascalia a macchina, ombra morbida sul fondo;
//   - filo con mollette, fondo di carta procedurale (seme fisso), particelle in primo piano per la parallasse;
//   - camera a keyframe (posizione + punto guardato, curve GSAP) con un «respiro» a mano libera;
//   - Ken Burns in 3D (la camera si avvicina alla foto, non la foto che scala);
//   - raffica di foto che si posano una sull'altra (sequenze di immagini dei documentari);
//   - resa: profondità di campo (BokehPass) e grading per stile: «archivio» (seppia, grana, flicker, graffi, polvere,
//     tremolio del quadro, vignetta, linee di scansione) o «studio» (colore pieno, solo grana e vignetta).
// Regole del protocollo HyperFrames (kit3d.mjs): ogni posa dipende solo da t, il caso viene da kit.casuale(seme),
// le texture si caricano tutte prima di buildReady, niente orologi.
//
// Uso (in una scena.mjs con il contratto di kit3d):
//   import {creaSet} from './set3d.mjs';
//   const set = await creaSet(kit, {canvas, w, h, stile: 'archivio'});
//   const f1 = await set.foto('assets/storia/lingotto.jpg', {pos: [0, 0, 0], larghezza: 620, cornice: 'polaroid', didascalia: 'Torino, 1937'});
//   function aggiorna(t) { set.camera(t, [{t: 0, pos: [0, 0, 1400], guarda: [0, 0, 0]}, {t: 3, pos: [0, 0, 1100], guarda: [0, 0, 0], e: 'sine.inOut'}]); }
//   return {studio: set.studio, aggiorna: (t) => { set.tempo(t); aggiorna(t); }};
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {BokehPass} from 'three/addons/postprocessing/BokehPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export const STILI = {
  archivio: {seppia: 0.85, grana: 0.075, flicker: 0.06, graffi: 0.55, polvere: 0.5, vignetta: 0.62, scansione: 0.035, tremolio: 0.0011, contrasto: 0.9, neri: 0.05},
  studio: {seppia: 0, grana: 0.022, flicker: 0, graffi: 0, polvere: 0, vignetta: 0.3, scansione: 0, tremolio: 0, contrasto: 1.05, neri: 0.0},
};

const GRADE = {
  uniforms: {tDiffuse: {value: null}, seme: {value: 0}, risoluzione: {value: null}, seppia: {value: 0}, grana: {value: 0}, flicker: {value: 0},
    graffi: {value: 0}, polvere: {value: 0}, vignetta: {value: 0}, scansione: {value: 0}, tremolio: {value: 0}, contrasto: {value: 1}, neri: {value: 0}},
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float seme; uniform vec2 risoluzione;
    uniform float seppia, grana, flicker, graffi, polvere, vignetta, scansione, tremolio, contrasto, neri;
    varying vec2 vUv;
    float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
    float h2(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
    void main(){
      // tremolio del quadro (gate weave): il fotogramma si sposta di poco, diverso a ogni fotogramma
      vec2 uv = vUv + (vec2(h1(seme), h1(seme + 3.7)) - 0.5) * tremolio;
      vec3 col = texture2D(tDiffuse, uv).rgb;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      // seppia: luminanza tinta (ombre brune, luci crema), mescolata al colore originale
      vec3 sep = mix(vec3(0.16, 0.10, 0.06), vec3(1.0, 0.91, 0.74), l) * (0.35 + l * 0.75);
      col = mix(col, sep, seppia);
      // contrasto morbido e neri sollevati (pellicola stampata)
      col = (col - 0.5) * contrasto + 0.5; col = col * (1.0 - neri) + neri * vec3(1.0, 0.92, 0.8);
      // flicker del proiettore
      col *= 1.0 + (h1(seme + 11.0) - 0.5) * flicker * 2.0;
      // graffi verticali: 0-2 per fotogramma, sottili, chiari o scuri
      for (int i = 0; i < 2; i++) {
        float fi = float(i);
        float on = step(1.0 - graffi * 0.55, h1(seme * 1.3 + fi * 7.1));
        float x = h1(seme + fi * 13.3);
        float d = abs(vUv.x - x - sin(vUv.y * 9.0 + seme) * 0.002);
        float riga = (1.0 - smoothstep(0.0, 0.0012 + 0.0008 * fi, d)) * on * (0.4 + 0.6 * h1(floor(vUv.y * 40.0) + seme));
        col = mix(col, vec3(h1(seme + fi) > 0.5 ? 0.95 : 0.12), riga * 0.55);
      }
      // polvere: macchioline scure a celle, diverse a ogni fotogramma
      vec2 cella = floor(vUv * vec2(90.0, 160.0));
      float p = h2(cella + seme * 3.1);
      // posizione e grandezza casuali dentro la cella: niente griglia regolare di puntini
      vec2 centro = vec2(h2(cella * 1.7 + seme), h2(cella * 2.3 - seme)) * 0.6 + 0.2;
      float r = length(fract(vUv * vec2(90.0, 160.0)) - centro) / (0.4 + h2(cella + 9.1));
      col = mix(col, vec3(0.08, 0.06, 0.04), step(1.0 - polvere * 0.0016, p) * (1.0 - smoothstep(0.06, 0.22, r)) * 0.8);
      // linee di scansione leggere
      col *= 1.0 - scansione * (0.5 + 0.5 * sin(vUv.y * risoluzione.y * 1.6));
      // vignetta
      vec2 c = vUv - 0.5; c.x *= risoluzione.x / risoluzione.y;
      col *= mix(1.0, 1.0 - vignetta, smoothstep(0.18, 0.75, length(c) * 1.25));
      // grana (stabile nel fotogramma, diversa tra i fotogrammi)
      col += (h2(vUv * risoluzione + seme * 17.31) - 0.5) * grana * (1.0 - l * 0.4);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`,
};

export async function creaSet(kit, {canvas, w, h, stile = 'archivio', sfondo = '#1a130c', fov = 32, nebbia = null, fuoco = {apertura: 0.0000045, sfocaturaMax: 0.009},
  esposizione = 1.0, seme = 37, bloom = null} = {}) {
  const {THREE} = kit;
  const rnd = kit.casuale(seme);
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = esposizione;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(sfondo);
  if (nebbia) scene.fog = new THREE.Fog(nebbia.colore || sfondo, nebbia.vicino, nebbia.lontano);
  const camera = new THREE.PerspectiveCamera(fov, w / h, 5, 40000);
  camera.position.set(0, 0, 1500);
  // luce: ambiente tenue + «lampada da tavolo» che segue la camera (pozza di luce calda sulle foto)
  scene.add(new THREE.HemisphereLight('#fff1dc', '#2a1d12', 1.1));
  const lampada = new THREE.SpotLight('#ffe2b8', 2.2, 0, THREE.MathUtils.degToRad(32), 0.75, 0);
  scene.add(lampada, lampada.target);

  // ───────────── texture
  const cache = new Map();
  const loader = new THREE.TextureLoader();
  async function carica(url) {
    if (!cache.has(url)) {
      const t = await loader.loadAsync(url);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true;
      cache.set(url, t);
    }
    return cache.get(url);
  }
  // carta procedurale (seme fisso: identica in ogni render)
  function textureCarta({lato = 1024, colore = '#d9c7a3', macchie = 0.5, fibre = 900, s = 5} = {}) {
    const r = kit.casuale(s), cv = document.createElement('canvas'); cv.width = cv.height = lato;
    const g = cv.getContext('2d');
    g.fillStyle = colore; g.fillRect(0, 0, lato, lato);
    for (let i = 0; i < 60 * macchie; i++) {   // macchie d'umidità
      const x = r() * lato, y = r() * lato, rr = 40 + r() * 180;
      const gr = g.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, `rgba(90,60,30,${0.05 + r() * 0.08})`); gr.addColorStop(1, 'rgba(90,60,30,0)');
      g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    g.lineWidth = 1;
    for (let i = 0; i < fibre; i++) {   // fibre della carta
      g.strokeStyle = `rgba(${r() < 0.5 ? '255,250,235' : '70,50,30'},${0.04 + r() * 0.06})`;
      const x = r() * lato, y = r() * lato, a = r() * Math.PI;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (6 + r() * 20), y + Math.sin(a) * (6 + r() * 20)); g.stroke();
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  // ombra morbida (gradiente radiale) per staccare stampe e oggetti dal fondo
  const texOmbra = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(cv);
  })();

  // ───────────── oggetti
  function fondoCarta({larghezza = 12000, altezza = 6000, z = -400, colore = '#6b5233', ripeti = 4, s = 9} = {}) {
    const t = textureCarta({colore, s}); t.repeat.set(ripeti, ripeti * altezza / larghezza);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(larghezza, altezza), new THREE.MeshStandardMaterial({map: t, roughness: 0.95}));
    m.position.z = z; scene.add(m); return m;
  }

  // cornice disegnata su canvas: bordo crema, didascalia a macchina da scrivere sotto (polaroid) o nessuna (stampa)
  function textureCornice(img, {cornice, didascalia, colore = '#efe6d2'}) {
    const iw = img.image.width, ih = img.image.height, L = 1400;
    const pw = L, ph = Math.round(L * ih / iw);
    const b = cornice === 'polaroid' ? 0.06 : cornice === 'stampa' ? 0.035 : 0;
    const bx = Math.round(pw * b), basso = cornice === 'polaroid' ? Math.round(pw * 0.2) : bx;
    const cv = document.createElement('canvas'); cv.width = pw + bx * 2; cv.height = ph + bx + basso;
    const g = cv.getContext('2d');
    g.fillStyle = colore; g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(img.image, bx, bx, pw, ph);
    if (didascalia) {
      g.fillStyle = '#2b2218'; g.font = `${Math.round(basso * 0.34)}px "Courier New", Courier, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(didascalia, cv.width / 2, ph + bx + basso / 2);
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return {t, aspetto: cv.height / cv.width};
  }

  async function foto(url, {pos = [0, 0, 0], rot = [0, 0, 0], larghezza = 600, cornice = 'polaroid', didascalia = '', ombra = true} = {}) {
    const img = await carica(url);
    const {t, aspetto} = textureCornice(img, {cornice, didascalia});
    const g = new THREE.Group();
    const piano = new THREE.Mesh(new THREE.PlaneGeometry(larghezza, larghezza * aspetto), new THREE.MeshStandardMaterial({map: t, roughness: 0.75, side: THREE.DoubleSide}));
    g.add(piano);
    if (ombra) {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(larghezza * 1.35, larghezza * aspetto * 1.35), new THREE.MeshBasicMaterial({map: texOmbra, transparent: true, depthWrite: false, opacity: 0.75}));
      o.position.set(18, -26, -14); g.add(o);
    }
    g.position.set(...pos); g.rotation.set(...rot.map(THREE.MathUtils.degToRad));
    g.userData = {larghezza, altezza: larghezza * aspetto, piano};
    scene.add(g); return g;
  }

  function filo({da = [-2000, 420, 0], a = [8000, 420, 0], colore = '#9e1b16', spessore = 2.2, curvatura = 60} = {}) {
    const p0 = new THREE.Vector3(...da), p2 = new THREE.Vector3(...a), p1 = p0.clone().lerp(p2, 0.5).add(new THREE.Vector3(0, -curvatura, 0));
    const curva = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curva, 200, spessore, 6), new THREE.MeshStandardMaterial({color: colore, roughness: 0.6}));
    scene.add(m); return {mesh: m, curva};
  }
  const legno = new THREE.MeshStandardMaterial({color: '#b08a5a', roughness: 0.7});
  function molletta(pos, rotZ = 0) {
    const g = new THREE.Group();
    for (const dz of [-5, 5]) { const b = new THREE.Mesh(new THREE.BoxGeometry(16, 78, 7), legno); b.position.z = dz; g.add(b); }
    const molla = new THREE.Mesh(new THREE.TorusGeometry(8, 1.6, 6, 16), new THREE.MeshStandardMaterial({color: '#8d8d8d', metalness: 1, roughness: 0.35}));
    molla.rotation.y = Math.PI / 2; molla.position.y = 6; g.add(molla);
    g.position.set(...pos); g.rotation.z = THREE.MathUtils.degToRad(rotZ); scene.add(g); return g;
  }
  // particelle in primo piano (polvere e frammenti di carta): passano davanti alla camera e danno la parallasse
  function particelle({n = 80, area = [[-1500, 8000], [-900, 900], [200, 1300]], dimensione = [3, 14], colore = '#f3e2bf', s = 21} = {}) {
    const r = kit.casuale(s), gruppo = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({color: colore, transparent: true, opacity: 0.55, depthWrite: false});
    const dati = [];
    for (let i = 0; i < n; i++) {
      const d = dimensione[0] + r() * (dimensione[1] - dimensione[0]);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(d, d * (0.4 + r())), mat);
      const base = [area[0][0] + r() * (area[0][1] - area[0][0]), area[1][0] + r() * (area[1][1] - area[1][0]), area[2][0] + r() * (area[2][1] - area[2][0])];
      dati.push({m, base, v: 6 + r() * 18, f: r() * 6.28, rz: r() * 6.28}); gruppo.add(m);
    }
    scene.add(gruppo);
    return {gruppo, posa(t) { for (const p of dati) { p.m.position.set(p.base[0] + Math.sin(t * 0.4 + p.f) * 30, p.base[1] - ((t * p.v) % 600) + 300, p.base[2]); p.m.rotation.z = p.rz + t * 0.6; p.m.lookAt(camera.position); } }};
  }

  // raffica: foto che si posano una sull'altra, una ogni `passo` secondi (sequenze di immagini da documentario)
  async function raffica(urls, {centro = [0, 0, 0], larghezza = 560, passo = 0.3, caduta = 0.22, s = 5, cornice = 'stampa'} = {}) {
    const r = kit.casuale(s), pile = [];
    for (let i = 0; i < urls.length; i++) {
      const g = await foto(urls[i], {pos: centro, larghezza, cornice, ombra: true});
      pile.push({g, dx: (r() - 0.5) * 140, dy: (r() - 0.5) * 120, rz: (r() - 0.5) * 22, rz0: (r() - 0.5) * 60, z: i * 3});
    }
    return {pile, posa(t, inizio) {
      pile.forEach((p, i) => {
        const u = kit.fase(t, inizio + i * passo, inizio + i * passo + caduta, 'power3.out');
        p.g.visible = t >= inizio + i * passo;
        p.g.position.set(centro[0] + p.dx, centro[1] + p.dy, centro[2] + p.z + (1 - u) * 520);
        p.g.rotation.z = THREE.MathUtils.degToRad(kit.mix(p.rz0, p.rz, u));
        p.g.scale.setScalar(kit.mix(1.25, 1, u));
      });
    }};
  }

  // modello GLB (Poly Pizza, Sketchfab…) centrato sull'origine e scalato alla dimensione voluta (lato maggiore)
  const gltf = new GLTFLoader();
  async function modello(url, {lato = 300} = {}) {
    const g = (await gltf.loadAsync(url)).scene;
    const box = new THREE.Box3().setFromObject(g), dim = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    g.position.sub(c);
    const radice = new THREE.Group(), perno = new THREE.Group();
    perno.add(g); perno.scale.setScalar(lato / Math.max(dim.x, dim.y, dim.z)); radice.add(perno);
    scene.add(radice); return radice;
  }
  // punto dello schermo (pixel del video) → posizione nel mondo a una distanza dalla camera: gli oggetti 3D si allineano
  // alla grafica HTML anche se la camera respira
  const _v = new THREE.Vector3();
  function aSchermo(px, py, distanza, out = new THREE.Vector3()) {
    camera.updateMatrixWorld();
    _v.set(px / w * 2 - 1, -(py / h * 2 - 1), 0.5).unproject(camera).sub(camera.position).normalize();
    return out.copy(camera.position).addScaledVector(_v, distanza);
  }
  let fuocoFisso = null;

  // ───────────── camera
  let tCorr = 0, fuocoDist = 1200;
  const bersaglio = new THREE.Vector3();
  function cameraKf(t, kf, {respiro = 6} = {}) {
    const pos = kit.chiavi(t, kf.map((k) => ({t: k.t, v: k.pos, e: k.e})));
    const gu = kit.chiavi(t, kf.map((k) => ({t: k.t, v: k.guarda, e: k.e})));
    const rl = kit.chiavi(t, kf.map((k) => ({t: k.t, v: k.rollio || 0, e: k.e})));
    const dx = kit.respiro(t, respiro, 3.1), dy = kit.respiro(t, respiro * 0.7, 2.3, 0.4);
    kit.guarda({camera}, [pos[0] + dx, pos[1] + dy, pos[2]], gu, rl);
    bersaglio.set(...gu);
    fuocoDist = fuocoFisso ?? camera.position.distanceTo(bersaglio);
    lampada.position.set(pos[0] - 300, pos[1] + 700, pos[2] + 200); lampada.target.position.copy(bersaglio);
  }

  // ───────────── resa
  const rt = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, samples: 4});
  const composer = new EffectComposer(renderer, rt); composer.setPixelRatio(1); composer.setSize(w, h);
  composer.addPass(new RenderPass(scene, camera));
  // resa leggera per il render (window.__RESA_LEGGERA, scritta dal build con --leggero): niente profondità di campo
  // né bagliore, i due passaggi più pesanti; resta il grading. Stessa camera, stessi tempi, stesso determinismo.
  const leggera = !!globalThis.__RESA_LEGGERA;
  if (leggera) { fuoco = null; bloom = null; }
  const bokeh = fuoco ? new BokehPass(scene, camera, {focus: 1200, aperture: fuoco.apertura, maxblur: fuoco.sfocaturaMax}) : null;
  if (bokeh) composer.addPass(bokeh);
  // bagliore sui punti caldi (luci bokeh, oggetti emissivi): soglia sui valori HDR, prima del tone mapping
  if (bloom) composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), bloom.forza ?? 0.6, bloom.raggio ?? 0.5, bloom.soglia ?? 1.0));
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(GRADE);
  grade.uniforms.risoluzione.value = new THREE.Vector2(w, h);
  const st = typeof stile === 'string' ? STILI[stile] : stile;
  for (const [k, v] of Object.entries(st)) if (grade.uniforms[k]) grade.uniforms[k].value = v;
  composer.addPass(grade);
  const studio = {renderer, scene, camera, w, h, disegna() {
    if (bokeh) bokeh.uniforms.focus.value = fuocoDist;
    grade.uniforms.seme.value = (Math.round(tCorr * 30) % 997) + 0.5;
    composer.render();
  }};
  return {THREE, scene, cam: camera, renderer, studio, grade, carica, textureCarta, fondoCarta, foto, filo, molletta, particelle, raffica,
    camera: cameraKf, tempo(t) { tCorr = t; }, rnd, modello, aSchermo, leggera, fuoco(d) { fuocoFisso = d; fuocoDist = d ?? fuocoDist; }};
}

export default {creaSet, STILI};
