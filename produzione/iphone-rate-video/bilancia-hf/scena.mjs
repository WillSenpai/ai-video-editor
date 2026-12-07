// Bilancia 3D (Three.js r187, contratto kit3d): bilancia d'ottone su basamento di marmo nero; il prezzo intero «1.639 €»
// cade sul piatto sinistro, le rate «68,29 €» sul destro. Il giogo segue una risposta di molla smorzata (calcolata in
// forma chiusa dal tempo: niente simulazione a passi, ogni fotogramma dipende solo da t), i piatti oscillano come
// pendoli, la camera scorre su una spline con velocità continua.
// Resa: MSAA, profondità di campo (BokehPass), sfocatura di movimento vera (6 sotto-fotogrammi per fotogramma, otturatore
// a 180°), bagliore sui punti caldi, poi grading (lift/gamma/gain, split toning, vignetta, aberrazione, grana) in sRGB.
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {BokehPass} from 'three/addons/postprocessing/BokehPass.js';
import {TexturePass} from 'three/addons/postprocessing/TexturePass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as TT from './tempi.mjs';

export default async function costruisci({w, h, canvas, kit, THREE, lib, D}) {
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const rad = THREE.MathUtils.degToRad;
  // ───────────── renderer e scena
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const SFONDO = new THREE.Color('#e4d9c9');   // studio chiaro color carta (William: «nero si fa fatica a vedere»)
  scene.background = SFONDO;
  scene.fog = new THREE.Fog(SFONDO, 4000, 9000);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(kit.ambienteSoftbox({contro: '#ffe6c8'}), 0.01).texture;
  scene.environmentIntensity = 1.25;
  const camera = new THREE.PerspectiveCamera(30, w / h, 10, 30000);

  // ───────────── materiali
  const ottone = new THREE.MeshPhysicalMaterial({color: '#c9a05a', metalness: 1, roughness: 0.26, anisotropy: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.2});
  const ottoneLucido = new THREE.MeshPhysicalMaterial({color: '#d8b06a', metalness: 1, roughness: 0.14, clearcoat: 0.6, clearcoatRoughness: 0.08});
  const ottoneCatena = new THREE.MeshPhysicalMaterial({color: '#b8924f', metalness: 1, roughness: 0.42});
  const ottoneScuro = new THREE.MeshPhysicalMaterial({color: '#8a6a36', metalness: 1, roughness: 0.38});
  const smalto = new THREE.MeshPhysicalMaterial({color: '#141317', metalness: 0.1, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1});
  const tacca = new THREE.MeshPhysicalMaterial({color: '#f1e6cf', metalness: 0.2, roughness: 0.3});
  const taccaZero = new THREE.MeshPhysicalMaterial({color: '#ffd27a', metalness: 0.6, roughness: 0.25, emissive: new THREE.Color('#ffb84a'), emissiveIntensity: 0});
  // marmo nero: venature disegnate su canvas con il generatore deterministico del kit
  const marmo = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024;
    const g = cv.getContext('2d'), r = kit.casuale(11);
    g.fillStyle = '#121116'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 46; i++) {
      g.strokeStyle = `rgba(${200 + r() * 40},${190 + r() * 40},${180 + r() * 40},${0.04 + r() * 0.12})`;
      g.lineWidth = 0.6 + r() * 2.4;
      g.beginPath();
      let x = r() * 1024, y = r() * 1024;
      g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { const x2 = x + (r() - 0.3) * 380, y2 = y + (r() - 0.5) * 260; g.quadraticCurveTo((x + x2) / 2 + (r() - 0.5) * 120, (y + y2) / 2 + (r() - 0.5) * 120, x2, y2); x = x2; y = y2; }
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8;
    return new THREE.MeshPhysicalMaterial({map: tex, metalness: 0, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06});
  })();
  const prezzoFaccia = kit.materiale('plastica', '#e5484d', {roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08});
  const prezzoFianco = new THREE.MeshPhysicalMaterial({color: '#8f1820', metalness: 0.15, roughness: 0.32, clearcoat: 0.6});
  const rataFaccia = new THREE.MeshPhysicalMaterial({color: '#f4eee3', metalness: 0, roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.1, sheen: 0.3});
  const rataFianco = new THREE.MeshPhysicalMaterial({color: '#c9a05a', metalness: 1, roughness: 0.24});
  const ombre = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
  const lathe = (punti, mat, seg = 128) => new THREE.Mesh(new THREE.LatheGeometry(punti.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat);

  // ───────────── pavimento, fondale, luci
  const pav = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000), new THREE.MeshPhysicalMaterial({color: '#cfc6b8', roughness: 0.6, metalness: 0, envMap: scene.environment, envMapIntensity: 0.25, clearcoat: 0.25, clearcoatRoughness: 0.3}));
  pav.rotation.x = -Math.PI / 2; pav.receiveShadow = true; scene.add(pav);
  // fondale: alone caldo dietro il soggetto, sempre di fronte alla camera
  const fondale = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 512;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(256, 230, 0, 256, 256, 256);
    gr.addColorStop(0, 'rgba(255,250,240,0.95)'); gr.addColorStop(0.5, 'rgba(240,232,220,0.55)'); gr.addColorStop(1, 'rgba(217,209,197,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, fog: false}));
    m.renderOrder = -1; scene.add(m); return m;
  })();
  const chiave = new THREE.SpotLight('#ffe2bf', 2.6e7, 0, rad(22), 0.55, 2);
  chiave.position.set(-1500, 3400, 1900); chiave.target.position.set(0, 900, 0);
  chiave.castShadow = true; chiave.shadow.mapSize.set(4096, 4096); chiave.shadow.camera.near = 1500; chiave.shadow.camera.far = 8000;
  chiave.shadow.bias = -0.00008; chiave.shadow.normalBias = 2; chiave.shadow.radius = 4;
  const contro = new THREE.DirectionalLight('#cfe0ff', 2.2); contro.position.set(1400, 2600, -2600);
  const controCaldo = new THREE.DirectionalLight('#ffb36b', 2.0); controCaldo.position.set(-1800, 1500, -2200);
  const riempi = new THREE.HemisphereLight('#fff4e6', '#a99d8c', 1.6);
  scene.add(chiave, chiave.target, contro, controCaldo, riempi);

  // ───────────── la bilancia
  const PIV = 1720, L = 640, HANG = 880, R_PIATTO = 290;
  const bilancia = new THREE.Group(); scene.add(bilancia);
  // basamento a due gradini, marmo con filetto d'ottone
  bilancia.add(ombre(lathe([[0, 0], [470, 0], [470, 34], [455, 46], [430, 52], [430, 58], [360, 64], [345, 100], [330, 112], [250, 118], [0, 118]], marmo)));
  const filetto = new THREE.Mesh(new THREE.TorusGeometry(432, 5, 16, 256), ottoneLucido); filetto.rotation.x = Math.PI / 2; filetto.position.y = 55; bilancia.add(filetto);
  const filetto2 = new THREE.Mesh(new THREE.TorusGeometry(336, 4, 16, 256), ottoneLucido); filetto2.rotation.x = Math.PI / 2; filetto2.position.y = 106; bilancia.add(filetto2);
  // colonna tornita con anelli e capitello
  const prof = [[0, 118], [150, 118], [150, 140], [128, 150], [118, 178], [96, 196], [74, 214], [58, 232]];
  for (let y = 260; y < PIV - 300; y += 8) prof.push([46 + 3 * Math.sin(y / 34) * 0 + (y % 300 < 16 ? 10 * Math.sin(Math.PI * (y % 300) / 16) : 0), y]);
  prof.push([46, PIV - 300], [52, PIV - 270], [60, PIV - 250], [52, PIV - 236], [50, PIV - 200], [70, PIV - 160], [96, PIV - 130], [104, PIV - 118], [104, PIV - 108], [0, PIV - 108]);
  bilancia.add(ombre(lathe(prof, ottone)));
  // forcella che regge il perno del giogo
  for (const z of [-58, 58]) {
    const p = new THREE.Mesh(new RoundedBoxGeometry(150, 230, 18, 4, 6), ottoneScuro); p.position.set(0, PIV - 10, z); bilancia.add(ombre(p));
  }
  const asse = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 150, 48), ottoneLucido); asse.rotation.x = Math.PI / 2; asse.position.y = PIV; bilancia.add(asse);
  const stelo = lathe([[0, PIV + 100], [12, PIV + 100], [9, PIV + 150], [14, PIV + 160], [0, PIV + 160]], ottone, 48); bilancia.add(stelo);
  const pomo = new THREE.Mesh(new THREE.SphereGeometry(30, 64, 32), ottoneLucido); pomo.position.y = PIV + 186; bilancia.add(ombre(pomo));
  const ponte = new THREE.Mesh(new RoundedBoxGeometry(160, 22, 140, 4, 6), ottoneScuro); ponte.position.y = PIV + 100; bilancia.add(ombre(ponte));
  // quadrante fisso con tacche (l'ago del giogo ci passa davanti)
  const quadrante = new THREE.Group(); quadrante.position.set(0, PIV, 66); bilancia.add(quadrante);
  const arco = new THREE.Mesh(new THREE.RingGeometry(250, 352, 96, 1, rad(-90 - 26), rad(52)), smalto); quadrante.add(arco);
  const bordoArco = new THREE.Mesh(new THREE.RingGeometry(350, 358, 96, 1, rad(-90 - 26), rad(52)), ottoneLucido); bordoArco.position.z = 1; quadrante.add(bordoArco);
  for (let i = -12; i <= 12; i++) {
    const a = rad(-90 + i * 2), lung = i === 0 ? 70 : i % 4 === 0 ? 46 : 26;
    const t = new THREE.Mesh(new THREE.BoxGeometry(i === 0 ? 8 : 4, lung, 3), i === 0 ? taccaZero : tacca);
    t.position.set(Math.cos(a) * (348 - lung / 2), Math.sin(a) * (348 - lung / 2), 3); t.rotation.z = a + Math.PI / 2; quadrante.add(t);
  }
  // il giogo: profilo rastremato estruso, mozzo, cappucci, ganci e ago
  const giogo = new THREE.Group(); giogo.position.y = PIV; bilancia.add(giogo);
  const forma = new THREE.Shape(), passi = 80, alt = (x) => kit.mix(66, 24, (Math.abs(x) / L) ** 0.75) / 2;
  for (let i = 0; i <= passi; i++) { const x = -L + (2 * L * i) / passi; i ? forma.lineTo(x, alt(x)) : forma.moveTo(x, alt(x)); }
  for (let i = passi; i >= 0; i--) { const x = -L + (2 * L * i) / passi; forma.lineTo(x, -alt(x)); }
  const gGeo = new THREE.ExtrudeGeometry(forma, {depth: 30, bevelEnabled: true, bevelThickness: 5, bevelSize: 4, bevelSegments: 5, curveSegments: 24});
  gGeo.translate(0, 0, -15);
  giogo.add(ombre(new THREE.Mesh(gGeo, ottone)));
  const mozzo = lathe([[0, -40], [58, -40], [62, -34], [62, 34], [58, 40], [0, 40]], ottoneLucido, 96); mozzo.rotation.x = Math.PI / 2; giogo.add(ombre(mozzo));
  const borchia = new THREE.Mesh(new THREE.SphereGeometry(24, 48, 24), ottoneScuro); borchia.position.z = 42; borchia.scale.z = 0.45; giogo.add(borchia);
  for (const s of [-1, 1]) {
    const capp = new THREE.Mesh(new THREE.SphereGeometry(24, 48, 24), ottoneLucido); capp.position.set(s * L, 0, 0); capp.scale.set(1, 1, 0.9); giogo.add(ombre(capp));
    const gancio = new THREE.Mesh(new THREE.TorusGeometry(15, 4.5, 16, 48), ottoneLucido); gancio.position.set(s * L, -32, 0); giogo.add(gancio);
    for (const k of [0.35, 0.7]) { const anello = new THREE.Mesh(new THREE.TorusGeometry(alt(s * L * k) + 4, 3, 12, 48), ottoneScuro); anello.rotation.y = Math.PI / 2; anello.position.x = s * L * k; giogo.add(anello); }
  }
  const ago = new THREE.Mesh(new THREE.ConeGeometry(7, 330, 24), ottoneLucido); ago.rotation.z = Math.PI; ago.position.set(0, -175, 80); giogo.add(ombre(ago));
  // piatti: ciascuno appeso a tre catene che convergono in un anello sotto il gancio
  const linkGeo = new THREE.TorusGeometry(10, 2.8, 10, 24); linkGeo.scale(1.6, 1, 1);
  function piatto() {
    const g = new THREE.Group();
    const y0 = -HANG;
    const vaso = lathe([[0, y0 - 26], [60, y0 - 26], [150, y0 - 18], [235, y0 - 2], [R_PIATTO, y0 + 24], [R_PIATTO + 8, y0 + 34], [R_PIATTO + 4, y0 + 40], [R_PIATTO - 6, y0 + 32], [230, y0 + 10], [150, y0 + 2], [0, y0]], ottone, 160);
    g.add(ombre(vaso));
    const orlo = new THREE.Mesh(new THREE.TorusGeometry(R_PIATTO + 5, 5, 16, 160), ottone); orlo.rotation.x = Math.PI / 2; orlo.position.y = y0 + 37; g.add(orlo);
    const piede = lathe([[0, y0 - 60], [24, y0 - 60], [30, y0 - 46], [20, y0 - 26], [0, y0 - 26]], ottoneScuro, 48); g.add(piede);
    const anello = new THREE.Mesh(new THREE.TorusGeometry(14, 4, 16, 48), ottoneLucido); anello.position.y = -60; g.add(anello);
    const cima = V3(0, -64, 0), maglie = [];
    for (const a of [90, 210, 330]) {
      const base = V3(Math.cos(rad(a)) * (R_PIATTO - 2), y0 + 38, Math.sin(rad(a)) * (R_PIATTO - 2));
      const dir = cima.clone().sub(base), lung = dir.length(); dir.normalize();
      const n = Math.floor(lung / 25), q0 = new THREE.Quaternion().setFromUnitVectors(V3(1, 0, 0), dir);
      for (let i = 0; i < n; i++) {
        const q = q0.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), i % 2 ? Math.PI / 2 : 0));
        maglie.push(new THREE.Matrix4().compose(base.clone().addScaledVector(dir, (i + 0.5) * (lung / n)), q, V3(1, 1, 1)));
      }
      const occhiello = new THREE.Mesh(new THREE.SphereGeometry(8, 24, 12), ottoneLucido); occhiello.position.copy(base); g.add(occhiello);
    }
    const catene = new THREE.InstancedMesh(linkGeo, ottoneCatena, maglie.length);
    maglie.forEach((m, i) => catene.setMatrixAt(i, m));
    catene.castShadow = true; g.add(catene);
    // filo dal gancio del giogo all'anello delle catene
    const filo = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 48, 16), ottoneLucido); filo.position.y = -34; g.add(filo);
    bilancia.add(g);
    return g;
  }
  const piattoS = piatto(), piattoD = piatto();
  const SUP = -HANG + 2;                               // quota della superficie interna del piatto (spazio del piatto)

  // ───────────── i numeri 3D
  const font = await kit.caricaFont(`${lib}/fonts/archivo-black.typeface.json`);
  await document.fonts.load('900 118px "Archivo Black"').catch(() => {});   // la faccia delle monete usa il font della pagina
  const P = kit.testo3d(font, '1.639 €', {dimensione: 92, spessore: 72, smusso: 7, segmentiSmusso: 6, faccia: prezzoFaccia, fianco: prezzoFianco, spaziatura: 2});
  const prezzo = new THREE.Group(); prezzo.add(P.gruppo); scene.add(ombre(prezzo));
  // le rate: monete d'avorio con bordo d'oro zigrinato; sulla faccia «68,29 €» e «RATA n/24» (texture su canvas)
  const R_MON = 118, H_MON = 17, SPESS_RATA = H_MON + 1;
  const bordoMon = new THREE.MeshPhysicalMaterial({color: '#d2aa62', metalness: 1, roughness: 0.22, clearcoat: 0.5});
  const geoMon = (() => {
    // profilo: faccia piatta, smusso arrotondato, bordo; la faccia superiore è un disco separato con la texture
    const pr = [[0, -H_MON / 2], [R_MON - 5, -H_MON / 2], [R_MON - 1, -H_MON / 2 + 2], [R_MON, -H_MON / 2 + 5], [R_MON, H_MON / 2 - 5], [R_MON - 1, H_MON / 2 - 2], [R_MON - 5, H_MON / 2], [R_MON - 14, H_MON / 2 + 0.5], [0, H_MON / 2 + 0.5]];
    return new THREE.LatheGeometry(pr.map(([x, y]) => new THREE.Vector2(x, y)), 128);
  })();
  const geoFaccia = new THREE.CircleGeometry(R_MON - 13, 96); geoFaccia.rotateX(-Math.PI / 2); geoFaccia.translate(0, H_MON / 2 + 0.8, 0);
  const faccia = (n) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 512;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(220, 200, 20, 256, 256, 280); gr.addColorStop(0, '#fbf7ef'); gr.addColorStop(1, '#e4dacb');
    g.fillStyle = gr; g.beginPath(); g.arc(256, 256, 256, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(160,120,60,0.55)'; g.lineWidth = 6; g.beginPath(); g.arc(256, 256, 226, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#1b1a1e'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 118px "Archivo Black", Arial Black, sans-serif'; g.fillText('68,29', 256, 236);
    g.font = '900 54px "Archivo Black", Arial Black, sans-serif'; g.fillStyle = '#b8862f'; g.fillText('€', 256, 326);
    g.font = '700 34px Arial, sans-serif'; g.fillStyle = 'rgba(27,26,30,0.6)'; g.fillText('RATA ' + n + '/24', 256, 132);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
    return new THREE.MeshPhysicalMaterial({map: t, metalness: 0, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.12});
  };
  const rnd = kit.casuale(24);
  const rate = TT.T_RATE.map((tl, k) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geoMon, bordoMon), new THREE.Mesh(geoFaccia, faccia(k + 1)));
    scene.add(ombre(g));
    return {g, tl, ts: tl - TT.CADUTA_RATA, rotY: (rnd() - 0.5) * rad(k ? 24 : 0) + rad(48), dx: (rnd() - 0.5) * (k ? 10 : 0), dz: (rnd() - 0.5) * (k ? 8 : 0), giro: (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.6)};
  });

  // ───────────── «chi paga a rate spende di più»: tre buste della spesa sul piatto delle rate (dietro la pila, lato opposto alla camera)
  const kraft = new THREE.MeshPhysicalMaterial({color: '#b98b5a', roughness: 0.78, metalness: 0, sheen: 0.4, sheenColor: new THREE.Color('#e8c9a0')});
  const cartaBianca = new THREE.MeshPhysicalMaterial({color: '#efe7da', roughness: 0.7, metalness: 0, sheen: 0.3});
  const cartaRossa = new THREE.MeshPhysicalMaterial({color: '#c4262e', roughness: 0.6, metalness: 0, clearcoat: 0.2});
  const corda = new THREE.MeshPhysicalMaterial({color: '#2a2320', roughness: 0.55});
  const BUSTE = [[150, kraft, cartaRossa, 175], [215, cartaBianca, cartaRossa, 150], [278, cartaRossa, cartaBianca, 165]];
  const buste = BUSTE.map(([ang, corpo, fascia, alt], i) => {
    const g = new THREE.Group(), lar = 150, pro = 84;
    const b = new THREE.Mesh(new RoundedBoxGeometry(lar, alt, pro, 3, 5), corpo); b.position.y = alt / 2; g.add(b);
    const bordo = new THREE.Mesh(new RoundedBoxGeometry(lar + 3, 14, pro + 3, 2, 3), corpo); bordo.position.y = alt - 7; g.add(bordo);
    const f = new THREE.Mesh(new THREE.BoxGeometry(lar + 2, 24, pro + 2), fascia); f.position.y = alt * 0.42; g.add(f);
    for (const z of [-pro / 2 + 6, pro / 2 - 6]) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(30, 3.2, 10, 40, Math.PI), corda); m.position.set(0, alt - 2, z); g.add(m);
    }
    scene.add(ombre(g));
    const a = rad(ang), r = 196;
    return {g, tl: TT.T_ACQ[i], ts: TT.T_ACQ[i] - TT.CADUTA_ACQ, x: Math.cos(a) * r, z: Math.sin(a) * r, rotY: -a + Math.PI / 2 + (i - 1) * 0.15, giro: i % 2 ? -1 : 1};
  });

  // ───────────── dinamica del giogo (forma chiusa)
  const A = 0.30 * (TT.PREZZO + 800) / TT.PREZZO;       // solo il prezzo sul piatto → 0,30 rad (17°)
  const bersaglio = (sx, dx) => A * (sx - dx) / (sx + dx + 800);
  const eventi = [];
  {
    let prima = 0, sx = TT.PREZZO, dx = 0;
    const b = bersaglio(sx, dx); eventi.push({t: TT.T_PREZZO, d: b - prima, kick: 0.11, w: 4.0, z: 0.2}); prima = b;
    for (const tl of TT.T_RATE) { dx += TT.RATA; const b2 = bersaglio(sx, dx); eventi.push({t: tl, d: b2 - prima, kick: -0.012, w: 5.6, z: 0.3}); prima = b2; }
    for (const tl of TT.T_ACQ) { dx += TT.PESO_ACQ; const b2 = bersaglio(sx, dx); eventi.push({t: tl, d: b2 - prima, kick: -0.05, w: 4.4, z: 0.26}); prima = b2; }
  }
  const molla = (tau, w, z) => { if (tau <= 0) return [0, 0]; const wd = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * tau); return [1 - e * (Math.cos(wd * tau) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * tau)), e * Math.sin(wd * tau)]; };
  const theta = (t) => {
    let th = 0.006 * Math.sin(t * 1.7) * kit.limita(1 - t / TT.T_PREZZO);   // prima del prezzo: dondola appena
    for (const ev of eventi) { const [s, k] = molla(t - ev.t, ev.w, ev.z); th += ev.d * s + ev.kick * k; }
    return th;
  };
  const tmp = V3(0, 0, 0);
  function posaPiatti(t) {
    const th = theta(t), dth = (theta(t) - theta(t - 1 / 240)) * 240;
    giogo.rotation.z = th;
    for (const [g, s] of [[piattoS, -1], [piattoD, 1]]) {
      // gancio: estremo del giogo ruotato attorno al perno
      const hx = s * L, hy = -32 - 15;
      g.position.set(hx * Math.cos(th) - hy * Math.sin(th), PIV + hx * Math.sin(th) + hy * Math.cos(th), 0);
      // il piatto pende come un pendolo: resta indietro rispetto al moto del giogo, più una deriva lenta su Z
      g.rotation.z = -0.22 * dth * Math.abs(Math.cos(th)) * 0.6;
      g.rotation.x = 0.012 * Math.sin(t * 1.3 + s);
    }
    bilancia.updateMatrixWorld(true);
    taccaZero.emissiveIntensity = 2.2 * kit.fase(t, TT.T_PARI + 0.3, TT.T_PARI + 0.9, 'power2.out');
    return th;
  }
  const sulPiatto = (g, x, y, z) => g.localToWorld(tmp.set(x, y, z)).clone();
  function posaNumeri(t) {
    // prezzo: cade dall'alto con accelerazione costante, si appoggia con un piccolo schiacciamento
    {
      const fine = sulPiatto(piattoS, 0, SUP + P.altezza / 2 + 7 * 0.6, 0);
      const tau = t - TT.T_PREZZO, durata = TT.CADUTA_PREZZO, H = 1500;
      prezzo.visible = t >= TT.T_PREZZO - durata - 1e-6;
      const caduta = tau < 0 ? H * (tau / durata) ** 2 : 0;
      const rimb = tau >= 0 ? 14 * Math.exp(-9 * tau) * Math.sin(26 * tau) : 0;
      prezzo.position.set(fine.x, fine.y + caduta + Math.max(0, rimb), fine.z);
      const sch = tau >= 0 ? 0.09 * Math.exp(-10 * tau) * Math.cos(30 * tau) : 0;
      prezzo.scale.set(1 + sch * 0.5, 1 - sch, 1 + sch * 0.5);
      prezzo.rotation.set(tau < 0 ? rad(-8) * (-tau / durata) : 0, tau < 0 ? rad(-28) * (-tau / durata) ** 1.5 : 0, piattoS.rotation.z);
    }
    // rate: lastrine sdraiate che si impilano sul piatto destro
    rate.forEach((r, k) => {
      const fine = sulPiatto(piattoD, r.dx, SUP + SPESS_RATA / 2 + k * SPESS_RATA, r.dz);
      const tau = t - r.tl, durata = TT.CADUTA_RATA, H = 1100;
      r.g.visible = t >= r.ts - 1e-6;
      const caduta = tau < 0 ? H * (tau / durata) ** 2 : 0;
      const rimb = tau >= 0 ? 6 * Math.exp(-14 * tau) * Math.abs(Math.sin(30 * tau)) : 0;
      r.g.position.set(fine.x, fine.y + caduta + rimb, fine.z);
      const giro = tau < 0 ? r.giro * (-tau / durata) ** 1.3 : 0;
      r.g.rotation.set(giro * 0.5 + piattoD.rotation.x, r.rotY + giro * 1.5, piattoD.rotation.z, 'YXZ');
    });
  }

  function posaBuste(t) {
    for (const q of buste) {
      const fine = sulPiatto(piattoD, q.x, SUP + 1, q.z);
      const tau = t - q.tl, durata = TT.CADUTA_ACQ, H = 1300;
      q.g.visible = t >= q.ts - 1e-6;
      const caduta = tau < 0 ? H * (tau / durata) ** 2 : 0;
      const rimb = tau >= 0 ? 10 * Math.exp(-11 * tau) * Math.abs(Math.sin(24 * tau)) : 0;
      q.g.position.set(fine.x, fine.y + caduta + rimb, fine.z);
      const sch = tau >= 0 ? 0.08 * Math.exp(-11 * tau) * Math.cos(28 * tau) : 0;
      q.g.scale.set(1 + sch * 0.5, 1 - sch, 1 + sch * 0.5);
      const giro = tau < 0 ? q.giro * (-tau / durata) ** 1.4 : 0;
      q.g.rotation.set(giro * 0.35 + piattoD.rotation.x, q.rotY + giro, piattoD.rotation.z + giro * 0.2, 'YXZ');
    }
  }

  // ───────────── camera: spline centripeta con tempo monotono (velocità continua), scossa sull'impatto
  // le tappe seguono gli istanti della voce (tempi.mjs); l'ultima guarda la moneta in cima alla pila, ovunque sia finita
  posaPiatti(TT.T_SI);
  const ultima = rate.at(-1), cima = sulPiatto(piattoD, ultima.dx, SUP + SPESS_RATA / 2 + (TT.N - 1) * SPESS_RATA, ultima.dz);
  const vicino = (dx, dy, dz) => [cima.x + dx, cima.y + dy, cima.z + dz], C3 = [cima.x, cima.y, cima.z];
  const Tp = TT.T_PREZZO, Tr = TT.T_RATA1, Tq = TT.T_PARI, Ta = TT.T_ACQ;
  const K = [ // t, posizione, punto guardato, fov (angoli obliqui: il giogo si accorcia e la bilancia entra nel 9:16)
    [0.0, [-1500, 420, 2150], [-80, 1180, 0], 30],
    [Tp - 0.8, [-1550, 1350, 2000], [-520, 1050, 0], 30],
    [Tp + 0.2, [-1050, 1320, 1950], [-700, 700, 0], 29],
    [Tr - 1.05, [-1800, 1650, 2550], [-420, 950, 0], 30],
    [Tr - 0.3, [1550, 1550, 1550], [640, 1000, 0], 28],
    [Tr + 0.9, [1250, 1600, 1050], [640, 960, 0], 27],
    [(Tr + 0.9 + Tq) / 2 + 0.2, [1800, 2050, 2350], [330, 1080, 0], 30],
    [Tq - 0.2, [3300, 2300, 2250], [0, 1150, 0], 31],
    [Tq + 0.7, [3500, 1750, 1850], [0, 1150, 0], 30],
    [Ta[0] - 1.1, [3050, 2050, 1350], [260, 1050, 0], 30],
    [Ta[2] + 0.3, [3350, 1750, 1550], [160, 1080, 0], 30],
    [TT.T_CIOE + 1.3, vicino(1500, 1150, 1250), C3, 28],
    [TT.T_SI, vicino(640, 760, 560), C3, 26],
    [TT.D, vicino(560, 690, 500), C3, 26],
  ];

  const curvaPos = new THREE.CatmullRomCurve3(K.map((k) => V3(...k[1])), false, 'centripetal');
  const curvaMira = new THREE.CatmullRomCurve3(K.map((k) => V3(...k[2])), false, 'centripetal');
  // interpolazione monotona (Fritsch-Carlson) da tempo a parametro della curva
  const kt = K.map((k) => k[0]), ku = K.map((_, i) => i / (K.length - 1));
  const pend = (() => {
    const n = kt.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((ku[i + 1] - ku[i]) / (kt[i + 1] - kt[i]));
    m[0] = d[0] * 0.4; m[n - 1] = d[n - 2] * 0.4;               // parte e finisce lenta, senza fermarsi
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
    return m;
  })();
  const parametro = (t) => {
    const n = kt.length;
    if (t <= kt[0]) return 0; if (t >= kt[n - 1]) return 1;
    let i = 0; while (t > kt[i + 1]) i++;
    const hh = kt[i + 1] - kt[i], s = (t - kt[i]) / hh, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * ku[i] + (s3 - 2 * s2 + s) * hh * pend[i] + (-2 * s3 + 3 * s2) * ku[i + 1] + (s3 - s2) * hh * pend[i + 1];
  };
  const fovA = (t) => { for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return kit.mix(K[i - 1][3], K[i][3], kit.fase(t, K[i - 1][0], K[i][0], 'sine.inOut')); return K.at(-1)[3]; };
  let fuoco = 2500;
  function posaCamera(t) {
    const u = parametro(t), p = curvaPos.getPoint(u), m = curvaMira.getPoint(u);
    // camera a mano: deriva lenta su più frequenze
    p.x += kit.respiro(t, 9, 3.1, 0.2); p.y += kit.respiro(t, 7, 2.6, 0.5); m.x += kit.respiro(t, 4, 4.2, 0.8);
    // scossa sull'impatto del prezzo
    const tau = t - TT.T_PREZZO, sc = tau > 0 ? Math.exp(-6.5 * tau) : 0;
    p.y += 16 * sc * Math.sin(58 * tau); p.x += 7 * sc * Math.sin(41 * tau + 1);
    const tau2 = t - TT.T_PARI, sc2 = tau2 > 0 ? Math.exp(-8 * tau2) : 0; p.y += 5 * sc2 * Math.sin(50 * tau2);
    for (const ta of TT.T_ACQ) { const u3 = t - ta, s3 = u3 > 0 ? Math.exp(-7 * u3) : 0; p.y += 7 * s3 * Math.sin(46 * u3); }
    camera.fov = fovA(t); camera.updateProjectionMatrix();
    kit.guarda({camera}, [p.x, p.y, p.z], [m.x, m.y, m.z], 3 * sc * Math.sin(37 * tau) + kit.respiro(t, 0.4, 5));
    camera.updateMatrixWorld();
    fuoco = p.distanceTo(m);
    // fondale dietro il soggetto, di fronte alla camera; nebbia legata alla distanza
    const dir = m.clone().sub(p).normalize();
    fondale.position.copy(m).addScaledVector(dir, 3200); fondale.quaternion.copy(camera.quaternion);
    scene.fog.near = fuoco * 1.3; scene.fog.far = fuoco * 3.2;
  }
  function posa(t) { posaPiatti(t); posaNumeri(t); posaBuste(t); posaCamera(t); }

  // ───────────── resa: sotto-fotogrammi (sfocatura di movimento) → profondità di campo → somma → bagliore → grading
  const rtA = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, samples: 4});
  const compA = new EffectComposer(renderer, rtA); compA.setPixelRatio(1); compA.setSize(w, h); compA.renderToScreen = false;
  compA.addPass(new RenderPass(scene, camera));
  const bokeh = new BokehPass(scene, camera, {focus: 2500, aperture: 0.0000032, maxblur: 0.0065});
  compA.addPass(bokeh);
  const rtSomma = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType});
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene();
  const somma = new THREE.ShaderMaterial({uniforms: {tex: {value: null}, peso: {value: 1}}, depthTest: false, depthWrite: false, transparent: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D tex; uniform float peso; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tex, vUv).rgb * peso, peso); }'});
  quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), somma));
  const compB = new EffectComposer(renderer, new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType})); compB.setPixelRatio(1); compB.setSize(w, h);
  compB.addPass(new TexturePass(rtSomma.texture));
  compB.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.22, 0.45, 3.2));
  compB.addPass(new OutputPass());
  const grading = new ShaderPass({
    uniforms: {tDiffuse: {value: null}, seme: {value: 0}, risoluzione: {value: new THREE.Vector2(w, h)}},
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float seme; uniform vec2 risoluzione; varying vec2 vUv;
      float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
      void main(){
        vec2 c = vUv - 0.5; float r2 = dot(c, c);
        // aberrazione cromatica leggera ai bordi
        vec2 off = c * r2 * 0.012;
        vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
        // lift / gamma / gain
        col = col * 1.03 + 0.012;
        col = pow(max(col, 0.0), vec3(1.04, 1.02, 0.99));
        // split toning: ombre verso il blu petrolio, luci verso l'ambra
        float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col += mix(vec3(-0.01, 0.003, 0.015), vec3(0.018, 0.008, -0.014), smoothstep(0.08, 0.75, l));
        // contrasto a S e saturazione
        col = mix(col, col * col * (3.0 - 2.0 * col), 0.22);
        col = mix(vec3(l), col, 1.07);
        // vignetta morbida
        col *= mix(1.0, 0.8, smoothstep(0.1, 0.7, r2 * 1.6));
        // grana di pellicola (stabile per fotogramma)
        float g = hash(vUv * risoluzione + seme * 17.31) - 0.5;
        col += g * 0.022 * (1.0 - l * 0.5);
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }`,
  });
  compB.addPass(grading);
  const SUB = 6, OTTURATORE = 0.5 / 30;                // 6 sotto-fotogrammi, otturatore a 180° (1/60 s)
  let tCorr = 0;
  const studio = {renderer, scene, camera, w, h, disegna() {
    renderer.setRenderTarget(rtSomma); renderer.setClearColor(0x000000, 0); renderer.clear(true, true, true);
    somma.uniforms.peso.value = 1 / SUB;
    for (let i = 0; i < SUB; i++) {
      const ts = Math.max(0, tCorr - OTTURATORE * (1 - (i + 0.5) / SUB));
      posa(ts);
      bokeh.uniforms.focus.value = fuoco;
      compA.render();
      somma.uniforms.tex.value = compA.readBuffer.texture;
      renderer.setRenderTarget(rtSomma); renderer.render(quadScene, quadCam);
    }
    renderer.setRenderTarget(null);
    grading.uniforms.seme.value = Math.round(tCorr * 30) % 97;
    compB.render();
  }};
  function aggiorna(t) { tCorr = t; posa(t); }
  return {studio, aggiorna};
}
