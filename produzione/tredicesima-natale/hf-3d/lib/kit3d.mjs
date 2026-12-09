// Kit 3D per HyperFrames (Three.js r187): scena, luci da studio, ambiente riflesso, materiali fisici, testo e SVG estrusi,
// ombra a terra, bagliore e camera. Ogni fotogramma è una funzione del tempo (protocollo hf-seek di HyperFrames).
//
// Contratto della scena di una tecnica (scena.mjs):
//   export default async function costruisci({P, D, w, h, canvas, kit, THREE}) → {studio, aggiorna(t)}
//     P = parametri risolti, D = durata in secondi, t = secondi dall'inizio della clip (0..D).
//   aggiorna(t) imposta posizioni, rotazioni, camera e materiali SOLO a partire da t; il kit poi disegna.
// Regole (references/types/3d.md e path-tracing.md della skill hyperframes):
//   - niente requestAnimationFrame né orologi: monta() disegna solo dentro hf-seek, in coda, e attende buildReady;
//   - ogni scelta casuale viene da kit.casuale(seme), mai da Math.random();
//   - luci e caratteristiche dei materiali fisse nel tempo (una modifica ricompila gli shader durante il seek).
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {TextGeometry} from 'three/addons/geometries/TextGeometry.js';
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {easing} from './easing.mjs';

export {THREE};

// ───────────────────────── tempo e interpolazione ─────────────────────────
export const limita = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, u) => a + (b - a) * u;
// Progresso 0..1 fra t0 e t1 con una curva GSAP (stesse curve dell'adapter: 'expo.out', 'back.out(1.7)'...).
export const fase = (t, t0, t1, curva = 'linear') => easing(curva)(limita((t - t0) / Math.max(1e-9, t1 - t0)));
// Keyframe come in After Effects: [{t, v, e}] con v numero o array; e = curva del tratto che ARRIVA a quel keyframe.
export function chiavi(t, kf) {
  if (t <= kf[0].t) return kf[0].v;
  for (let i = 1; i < kf.length; i++) {
    if (t <= kf[i].t) {
      const a = kf[i - 1], b = kf[i], u = fase(t, a.t, b.t, b.e || 'linear');
      return Array.isArray(a.v) ? a.v.map((x, j) => mix(x, b.v[j], u)) : mix(a.v, b.v, u);
    }
  }
  return kf[kf.length - 1].v;
}
// Generatore deterministico (mulberry32): kit.casuale(7)() → 0..1, sempre uguale per lo stesso seme.
export function casuale(seme = 1) {
  let a = seme >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
// Fluttuazione continua (due seni sfasati): l'oggetto non resta mai fermo (regola «mai un fotogramma fermo»).
export const respiro = (t, ampiezza = 1, periodo = 3, fase0 = 0) => ampiezza * (Math.sin((t / periodo + fase0) * Math.PI * 2) * 0.7 + Math.sin((t / (periodo * 1.7) + fase0 * 2.3) * Math.PI * 2) * 0.3);

// ───────────────────────── studio: renderer, scena, camera ─────────────────────────
// Ambiente da studio (ricetta dell'esempio ufficiale HyperFrames «extruded-logo»): fondo nero, softbox HDR dall'alto e ai
// lati, una striscia di controluce dietro e, DIETRO LA CAMERA (+Z), un pannello a barre verticali su un gradiente: è ciò
// che le facce rivolte alla camera riflettono. Quando l'oggetto (o l'ambiente) ruota, le barre scorrono sulle facce:
// il cromo mostra strisce nette invece del grigio. Le posizioni contano solo come direzioni (mappa d'ambiente).
export function ambienteSoftbox({contro = '#fff4e6', barre = [[150, 60], [430, 140], [760, 36]], luce = 1} = {}) {
  const sc = new THREE.Scene();
  sc.background = new THREE.Color(0x040406);
  const box = (w, h, x, y, z, colore, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(colore).multiplyScalar(k * luce), side: THREE.DoubleSide}));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    sc.add(m);
  };
  box(10, 2.2, 0, 7, 1, '#ffffff', 3);
  box(1.2, 7, -7, 1, 2, '#ffffff', 2.2);
  box(1.2, 7, 7, 1, -1, '#ffffff', 1.6);
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 256;
  const g = cv.getContext('2d'), sf = g.createLinearGradient(0, 0, 0, 256);
  sf.addColorStop(0, '#9a9ca3'); sf.addColorStop(1, '#15161a');
  g.fillStyle = sf; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = '#ffffff';
  for (const [x, w] of barre) g.fillRect(x, 0, w, 256);
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  const specchio = new THREE.Mesh(new THREE.PlaneGeometry(22, 8), new THREE.MeshBasicMaterial({map: tx, color: new THREE.Color(2.2 * luce, 2.2 * luce, 2.2 * luce), side: THREE.DoubleSide}));
  specchio.position.set(0, 1, 9);
  specchio.lookAt(0, 1, 0);
  sc.add(specchio);
  box(9, 1.4, 0, 0.5, -7, contro, 2);
  return sc;
}

// sfondo: colore pieno della scena; alone: se dato, il canvas è trasparente e dietro c'è un gradiente radiale CSS
// (luce morbida dietro al soggetto, come l'esempio ufficiale); serve sfondo pieno per il vetro (deve rifrangere qualcosa).
export function creaStudio(canvas, {w, h, sfondo = '#0c0d12', alone = 0.09, fov = 26, esposizione = 1, ombre = false, ambiente = 1, ruotaAmbiente = 0,
  bloom = null, nebbia = null, tipoAmbiente = 'studio', contro = '#fff4e6'} = {}) {
  // sfondo 'transparent': canvas trasparente sopra il fondo della scena di montaggio (showreel)
  const trasparente = alone > 0 || sfondo === 'transparent';
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true, alpha: trasparente, powerPreference: 'high-performance'});
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = esposizione;
  renderer.shadowMap.enabled = ombre;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  if (trasparente) {
    renderer.setClearColor(0x000000, 0);
    const grad = `radial-gradient(${Math.round(w * 0.85)}px ${Math.round(h * 0.3)}px at 50% 46%, rgba(255,255,255,${alone}), transparent 70%)`;
    canvas.style.background = sfondo === 'transparent' ? (alone > 0 ? grad : 'none') : `${grad}, ${sfondo}`;
  } else scene.background = new THREE.Color(sfondo);
  if (nebbia) scene.fog = new THREE.Fog(nebbia.colore || sfondo, nebbia.vicino, nebbia.lontano);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(tipoAmbiente === 'stanza' ? new RoomEnvironment() : ambienteSoftbox({contro}), 0.01).texture;
  scene.environmentIntensity = ambiente;
  scene.environmentRotation.y = ruotaAmbiente;
  const camera = new THREE.PerspectiveCamera(fov, w / h, 1, 40000);
  camera.position.set(0, 0, 1600);
  let composer = null;
  if (bloom) {
    // render target con 4 campioni: senza, l'antialias del canvas non vale dentro il composer (bordi seghettati)
    const rt = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, samples: 4});
    composer = new EffectComposer(renderer, rt);
    composer.setPixelRatio(1);
    composer.setSize(w, h);
    composer.addPass(new RenderPass(scene, camera));
    // soglia sui valori HDR prima del tone mapping: sopra 1 brillano solo i veri punti caldi
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), bloom.forza ?? 0.25, bloom.raggio ?? 0.4, bloom.soglia ?? 2.2));
    composer.addPass(new OutputPass());
  }
  const disegna = () => (composer ? composer.render() : renderer.render(scene, camera));
  return {renderer, scene, camera, composer, disegna, w, h};
}

// Camera: posizione e punto guardato. guarda(studio, [x,y,z], [tx,ty,tz], rollioGradi)
export function guarda({camera}, pos, bersaglio = [0, 0, 0], rollio = 0) {
  camera.position.set(...pos);
  camera.up.set(Math.sin(THREE.MathUtils.degToRad(rollio)), Math.cos(THREE.MathUtils.degToRad(rollio)), 0);
  camera.lookAt(...bersaglio);
}

// Luci da titolo (esempio ufficiale): controluce forte da dietro e dall'alto (stacca i bordi e lo smusso), chiave debole
// davanti a sinistra. raggio = metà della dimensione del soggetto in unità della scena.
// stile «faro»: chiave = spot con penombra e ombre vere, per le scene con pavimento (pozza di luce, il resto al buio).
export function luciStudio(scene, {chiave = '#ffffff', contro = '#fff4e6', intensita = 1, raggio = 700, stile = 'titolo', penombra = 0.35} = {}) {
  // con il pavimento la controluce radente lo illuminerebbe tutto: più bassa nello stile faro
  const rim = new THREE.DirectionalLight(contro, (stile === 'faro' ? 1.8 : 5) * intensita);
  rim.position.set(0, raggio * 0.6, -raggio * 1.2);
  if (stile !== 'faro') {
    const key = new THREE.DirectionalLight(chiave, 1.4 * intensita);
    key.position.set(-raggio, raggio * 0.8, raggio * 1.2);
    scene.add(rim, key);
    return {key, rim};
  }
  const d = new THREE.Vector3(0.75, 1.25, 0.9).normalize().multiplyScalar(raggio * 4.5);
  const key = new THREE.SpotLight(chiave, 1.3 * intensita, 0, Math.atan((raggio * 1.6) / d.length()), penombra, 0);
  key.position.copy(d);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = raggio;
  key.shadow.camera.far = raggio * 12;
  key.shadow.bias = -0.0002;
  key.shadow.normalBias = 1.5;
  key.shadow.radius = 5;
  scene.add(rim, key, key.target);
  return {key, rim};
}

// Ombra di contatto morbida (texture radiale su un piano, nessun calcolo di ombre): leggera e senza bordi duri.
export function ombraContatto(scene, {larghezza = 1000, profondita = 200, y = 0, opacita = 0.6} = {}) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 128;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(256, 64, 0, 256, 64, 256);
  gr.addColorStop(0, `rgba(0,0,0,${opacita})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.setTransform(1, 0, 0, 0.25, 0, 48);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(larghezza, profondita), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false}));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  scene.add(m);
  return m;
}

// Pavimento da studio: riceve l'ombra, riflette appena l'ambiente e sfuma nello sfondo con la nebbia (che va
// impostata con lo stesso colore dello sfondo). envMap esplicita: con la sola scene.environment three r187 ignorerebbe
// envMapIntensity e le softbox illuminerebbero tutto il pavimento.
export function pavimento(scene, {y = -400, colore = '#2a2c33', ruvidita = 0.9, dimensione = 40000} = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(dimensione, dimensione), new THREE.MeshStandardMaterial({color: colore, roughness: ruvidita, metalness: 0, envMap: scene.environment, envMapIntensity: 0.05}));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

// Ombra a terra senza pavimento visibile (ShadowMaterial): l'oggetto «appoggia» su uno sfondo pieno.
export function ombraTerra(scene, {y = -400, opacita = 0.35, dimensione = 6000} = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(dimensione, dimensione), new THREE.ShadowMaterial({opacity: opacita}));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

// ───────────────────────── materiali ─────────────────────────
// tipi: cromo, metallo, oro, plastica, opaco, vetro, satinato, emissivo, iridescente. Roughness ≥ 0,12 anche sul cromo: sotto una
// luce bassa il metallo lucidissimo fa strisce bianche (references/types/3d.md).
export function materiale(tipo = 'plastica', colore = '#e8743b', extra = {}) {
  const c = new THREE.Color(colore);
  const P = {
    cromo: {color: '#e9ecf2', metalness: 1, roughness: 0.16},
    metallo: {color: c, metalness: 1, roughness: 0.32},
    oro: {color: '#e7bf6a', metalness: 1, roughness: 0.2},
    plastica: {color: c, metalness: 0, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15},
    opaco: {color: c, metalness: 0, roughness: 0.85},
    satinato: {color: c, metalness: 0.4, roughness: 0.45, sheen: 0.4},
    vetro: {color: c, metalness: 0, roughness: 0.06, transmission: 1, thickness: 60, ior: 1.45, attenuationColor: c, attenuationDistance: 400, clearcoat: 1},
    emissivo: {color: c, emissive: c, emissiveIntensity: 2.2, roughness: 0.5},
    iridescente: {color: c, metalness: 0.9, roughness: 0.18, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 900], clearcoat: 1},
  }[tipo];
  if (!P) throw new Error(`materiale «${tipo}» sconosciuto`);
  return new THREE.MeshPhysicalMaterial({...P, ...extra});
}

// ───────────────────────── testo 3D ─────────────────────────
const fontCache = new Map();
export async function caricaFont(url) {
  if (!fontCache.has(url)) fontCache.set(url, fetch(url).then((r) => r.json()).then((j) => new FontLoader().parse(j)));
  return fontCache.get(url);
}
// Testo estruso lettera per lettera: ogni lettera è un perno (Group) al centro della sua larghezza e della sua
// PROFONDITÀ (anchor point a metà spessore, Amin Ameri), così può girare su sé stessa senza ondeggiare.
//   {gruppo, lettere: [{perno, mesh, carattere, x}], larghezza, altezza}
export function testo3d(font, testo, {dimensione = 200, spessore = 60, smusso = 6, segmentiSmusso = 4, faccia, fianco, spaziatura = 0, ombre = true} = {}) {
  const matF = faccia || materiale('plastica', '#f4efe6'), matS = fianco || materiale('metallo', '#9c4a22');
  const res = font.data.resolution || 1000, scala = dimensione / res;
  const gruppo = new THREE.Group(), lettere = [];
  let x = 0;
  for (const ch of [...testo]) {
    const gl = font.data.glyphs[ch] || font.data.glyphs['?'];
    const avanzo = gl.ha * scala + spaziatura;
    if (ch.trim()) {
      const geo = new TextGeometry(ch, {font, size: dimensione, depth: spessore, curveSegments: 10, bevelEnabled: smusso > 0, bevelThickness: smusso, bevelSize: smusso * 0.6, bevelSegments: segmentiSmusso});
      geo.computeBoundingBox();
      const b = geo.boundingBox, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
      geo.translate(-cx, 0, -cz);
      const mesh = new THREE.Mesh(geo, [matF, matS]);
      mesh.castShadow = ombre; mesh.receiveShadow = ombre;
      const perno = new THREE.Group();
      perno.position.x = x + cx;
      perno.add(mesh);
      gruppo.add(perno);
      lettere.push({perno, mesh, carattere: ch, x: x + cx});
    }
    x += avanzo;
  }
  const larghezza = x - spaziatura;
  // centra il gruppo: origine al centro della riga, linea di base a metà altezza delle maiuscole
  const altezza = dimensione * 0.72;
  for (const l of lettere) { l.perno.position.x -= larghezza / 2; l.perno.position.y = -altezza / 2; l.x = l.perno.position.x; }
  return {gruppo, lettere, larghezza, altezza};
}

// ───────────────────────── SVG estruso ─────────────────────────
// Ogni tracciato pieno dell'SVG diventa un solido (ExtrudeGeometry con smusso). dimensione = lato più lungo in px.
// coloriSvg: usa il fill di ogni tracciato (icone a più colori di theSVG); altrimenti tutti con `faccia`.
export function svg3d(svgTesto, {dimensione = 500, spessore = 80, smusso = 8, faccia, fianco, coloriSvg = false, tipoMateriale = 'plastica', ombre = true} = {}) {
  const dati = new SVGLoader().parse(svgTesto);
  const gruppo = new THREE.Group(), interno = new THREE.Group();
  const box = new THREE.Box3();
  const parti = [];
  for (const p of dati.paths) {
    const fill = p.userData?.style?.fill;
    if (!fill || fill === 'none') continue;
    for (const forma of SVGLoader.createShapes(p)) parti.push({forma, fill, opacita: p.userData.style.fillOpacity ?? 1});
  }
  // misura a 1:1 per scalare spessore e smusso in unità SVG
  for (const {forma} of parti) for (const pt of forma.getPoints()) box.expandByPoint(new THREE.Vector3(pt.x, pt.y, 0));
  const lato = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) || 1, s = dimensione / lato;
  const matS = fianco || materiale('metallo', '#5a2a12');
  for (const [i, {forma, fill, opacita}] of parti.entries()) {
    const geo = new THREE.ExtrudeGeometry(forma, {depth: spessore / s, bevelEnabled: smusso > 0, bevelThickness: smusso / s, bevelSize: (smusso * 0.6) / s, bevelSegments: 4, curveSegments: 16});
    let matF = faccia || materiale(tipoMateriale, '#e8743b');
    if (coloriSvg && /^#|^rgb/.test(fill)) matF = materiale(tipoMateriale, fill, opacita < 1 ? {transparent: true, opacity: opacita} : {});
    const mesh = new THREE.Mesh(geo, [matF, coloriSvg ? matF : matS]);
    mesh.position.z = i * 0.02; // tracciati sovrapposti: niente z-fighting
    mesh.castShadow = ombre; mesh.receiveShadow = ombre;
    interno.add(mesh);
  }
  // l'asse Y dell'SVG punta in basso: si ribalta e si centra (anche in profondità)
  interno.scale.set(s, -s, s);
  const b = new THREE.Box3().setFromObject(interno), c = b.getCenter(new THREE.Vector3());
  interno.position.sub(c);
  gruppo.add(interno);
  return {gruppo, larghezza: b.max.x - b.min.x, altezza: b.max.y - b.min.y};
}

// ───────────────────────── montaggio nel protocollo hf-seek ─────────────────────────
// chiave: nome unico nella pagina; inizio: secondi della clip nella timeline (0 nelle tecniche, >0 in un montaggio);
// durata: oltre la fine della clip si disegna l'ultimo fotogramma. Le sedute si mettono in coda: frames fuori ordine ok.
// finestra [a, b] in secondi globali: fuori dal suo clip la scena non ridisegna (in un montaggio con più scene 3D)
// Ambiente da HDRI (foto a 360°, corso 3DXMentor lezioni 59-63): è ciò che cromo e metalli riflettono. Sostituisce
// l'ambiente a softbox solo come riflesso/luce (scene.environment): lo sfondo resta quello dello studio.
// rotazione = gradi attorno all'asse verticale (da dove arrivano i riflessi), intensita come la forza del Background.
export async function ambienteHdri(studio, url, {intensita = 1, rotazione = 0} = {}) {
  const tex = await new HDRLoader().loadAsync(url);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(studio.renderer);
  studio.scene.environment = pmrem.fromEquirectangular(tex).texture;
  studio.scene.environmentIntensity = intensita;
  studio.scene.environmentRotation.y = THREE.MathUtils.degToRad(rotazione);
  tex.dispose();
  return studio.scene.environment;
}

export function monta({chiave, costruisci, inizio = 0, durata = Infinity, finestra = null}) {
  window.__hf = window.__hf || {};
  window.__hf.buildReady = window.__hf.buildReady || {};
  let S = null, ultimo = null, coda = Promise.resolve();
  const pronto = (async () => {
    S = await costruisci();
    const {renderer, scene, camera} = S.studio;
    S.aggiorna(0);
    await renderer.compileAsync(scene, camera);
    S.studio.disegna();
    // lettura di un pixel: il primo disegno (il più lento) finisce DENTRO la preparazione
    const gl = renderer.getContext(), px = new Uint8Array(4);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  })();
  window.__hf.buildReady[chiave] = pronto;
  const vai = (tGlobale) => {
    if (finestra && (tGlobale < finestra[0] - 1e-6 || tGlobale > finestra[1] + 1e-6)) return coda;
    const t = limita(tGlobale - inizio, 0, durata);
    coda = coda.then(() => pronto).then(() => {
      if (t === ultimo) return;
      ultimo = t;
      S.aggiorna(t);
      S.studio.disegna();
    });
    return coda;
  };
  window.addEventListener('hf-seek', (e) => { const p = vai(e.detail.time); if (e.detail.waitUntil) e.detail.waitUntil(p); });
  vai(0);
  return pronto;
}

export const kit = {THREE, limita, mix, fase, chiavi, casuale, respiro, creaStudio, guarda, luciStudio, ombraTerra, ombraContatto, pavimento, ambienteSoftbox, ambienteHdri, materiale, caricaFont, testo3d, svg3d, monta};
export default kit;
