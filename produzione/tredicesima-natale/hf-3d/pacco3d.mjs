// Apertura del reel (William, 09/12/2026): il regalo si apre e dalla scatola esce la busta paga, realistica.
// Pacco: «Present» di CreativeTrio (Poly Pizza, CC0) diviso in scatola e coperchio con Blender
// (strumenti/blender/template/dividi_coperchio.py → assets/modelli/regalo-apribile.glb).
// La busta paga è un foglio vero nella scena 3D (texture disegnata su canvas, carta leggermente curva): esce DALLA
// scatola perché sta dentro, non è un livello HTML sovrapposto. Canvas trasparente sopra lo sfondo del capitolo.
// Tempi (TT, secondi): piu = «in più» (il pacco trema), peccato = il coperchio si apre, fine = fine del capitolo.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export default async function costruisci({w, h, canvas, kit, TT}) {
  const {THREE} = kit;
  const studio = kit.creaStudio(canvas, {w, h, sfondo: 'transparent', alone: 0, fov: 26, esposizione: 1.05, ambiente: 0.9});
  const {scene, camera} = studio;
  kit.luciStudio(scene, {intensita: 1.1, stile: 'titolo'});
  camera.position.set(0, 60, 1600); camera.lookAt(0, 0, 0);

  // punto dello schermo (pixel del video) → mondo a una distanza dalla camera
  const _v = new THREE.Vector3();
  const aSchermo = (px, py, d, out = new THREE.Vector3()) => {
    camera.updateMatrixWorld();
    _v.set(px / w * 2 - 1, -(py / h * 2 - 1), 0.5).unproject(camera).sub(camera.position).normalize();
    return out.copy(camera.position).addScaledVector(_v, d);
  };

  // ───────────── pacco: scatola + coperchio con cerniera sul bordo posteriore
  const g = (await new GLTFLoader().loadAsync('assets/modelli/regalo-apribile.glb')).scene;
  const scatola = g.getObjectByName('scatola'), coperchio = g.getObjectByName('coperchio');
  for (const m of [scatola, coperchio]) m.traverse((o) => {
    if (o.material) { o.material = o.material.clone(); o.material.side = THREE.DoubleSide; o.material.roughness = 0.8; o.material.metalness = 0;
      if (o.material.emissive) o.material.emissive.setRGB(0, 0, 0); }
  });
  const S = 1500;   // 0,13 m di scatola → circa 195 unità (≈ 470 px)
  const pacco = new THREE.Group(); scene.add(pacco);
  const corpo = new THREE.Group(); corpo.scale.setScalar(S); pacco.add(corpo);
  const Y0 = 0.1085, ZB = -0.065;   // bordo superiore della scatola, bordo posteriore (cerniera)
  corpo.add(scatola);
  const cerniera = new THREE.Group(); cerniera.position.set(0, Y0, ZB); corpo.add(cerniera);
  coperchio.position.set(0, -Y0, -ZB); cerniera.add(coperchio);
  // fondo interno scuro: dentro la scatola non si vede il vuoto
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(0.126, 0.126), new THREE.MeshStandardMaterial({color: '#5a0c12', roughness: 1}));
  fondo.rotation.x = -Math.PI / 2; fondo.position.y = 0.004; corpo.add(fondo);
  // luce calda che esce quando il coperchio si apre
  const lampo = new THREE.PointLight('#ffd9a0', 0, 900, 1.6); lampo.position.set(0, Y0 * S + 30, 0); pacco.add(lampo);

  // ───────────── busta paga (cedolino) disegnata su canvas
  const cv = document.createElement('canvas'); cv.width = 1000; cv.height = 1414;
  const c = cv.getContext('2d');
  const r = kit.casuale(13);
  c.fillStyle = '#fbfaf5'; c.fillRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '120,110,90' : '255,255,255'},${0.025 + r() * 0.03})`; c.fillRect(r() * 1000, r() * 1414, 1 + r() * 2, 1 + r() * 2); }
  const T = (txt, x, y, font, col = '#1d1d1f', al = 'left') => { c.font = font; c.fillStyle = col; c.textAlign = al; c.fillText(txt, x, y); };
  // intestazione
  c.fillStyle = '#1f4e79'; c.fillRect(0, 0, 1000, 120);
  T('CEDOLINO PAGA', 50, 78, '700 52px Arial', '#ffffff');
  T('DICEMBRE 2026', 950, 62, '700 30px Arial', '#ffffff', 'right');
  T('13ª MENSILITÀ', 950, 98, '700 26px Arial', '#ffd76a', 'right');
  T('ROSSI & FIGLI S.r.l.', 50, 180, '700 30px Arial');
  T('Via Roma 12 · 20121 Milano · P.IVA 01234567890', 50, 216, '400 22px Arial', '#555');
  c.strokeStyle = '#c9ccd2'; c.lineWidth = 2;
  c.strokeRect(50, 244, 900, 110);
  T('DIPENDENTE', 70, 280, '700 20px Arial', '#777'); T('BIANCHI MARIO', 70, 322, '700 30px "Courier New", monospace');
  T('MATRICOLA', 560, 280, '700 20px Arial', '#777'); T('0427', 560, 322, '700 30px "Courier New", monospace');
  T('LIVELLO', 760, 280, '700 20px Arial', '#777'); T('4° CCNL', 760, 322, '700 30px "Courier New", monospace');
  // tabella
  const col = [50, 160, 640, 800, 950];
  c.fillStyle = '#e8ebf0'; c.fillRect(50, 384, 900, 50);
  T('COD.', 66, 418, '700 22px Arial', '#333'); T('DESCRIZIONE', 176, 418, '700 22px Arial', '#333');
  T('COMPETENZE', 785, 418, '700 22px Arial', '#333', 'right'); T('TRATTENUTE', 940, 418, '700 22px Arial', '#333', 'right');
  const righe = [
    ['0001', 'Retribuzione ordinaria', '1.850,00', ''],
    ['0130', 'Tredicesima mensilità', '1.850,00', '', true],
    ['9010', 'Contributi INPS 9,19%', '', '340,03'],
    ['9200', 'IRPEF lorda', '', '702,48'],
    ['9210', 'Detrazioni lavoro dip.', '90,00', ''],
  ];
  righe.forEach(([cod, des, comp, tratt, evid], i) => {
    const y = 434 + i * 74;
    if (evid) { c.fillStyle = 'rgba(255,214,90,0.45)'; c.fillRect(50, y, 900, 74); }
    c.strokeStyle = '#dde0e5'; c.beginPath(); c.moveTo(50, y + 74); c.lineTo(950, y + 74); c.stroke();
    T(cod, 66, y + 48, '400 26px "Courier New", monospace');
    T(des, 176, y + 48, (evid ? '700' : '400') + ' 28px Arial', evid ? '#b0102a' : '#1d1d1f');
    T(comp, 785, y + 48, '400 28px "Courier New", monospace', '#1d1d1f', 'right');
    T(tratt, 940, y + 48, '400 28px "Courier New", monospace', '#1d1d1f', 'right');
  });
  for (const x of col) { c.strokeStyle = '#dde0e5'; c.beginPath(); c.moveTo(x, 384); c.lineTo(x, 434 + righe.length * 74); c.stroke(); }
  // totali e netto
  const yt = 434 + righe.length * 74 + 40;
  T('TOTALE COMPETENZE', 176, yt + 30, '700 24px Arial', '#444'); T('3.790,00', 785, yt + 30, '700 28px "Courier New", monospace', '#1d1d1f', 'right');
  T('TOTALE TRATTENUTE', 176, yt + 76, '700 24px Arial', '#444'); T('1.042,51', 940, yt + 76, '700 28px "Courier New", monospace', '#1d1d1f', 'right');
  c.fillStyle = '#1f4e79'; c.fillRect(430, yt + 120, 520, 120);
  T('NETTO IN BUSTA', 460, yt + 168, '700 26px Arial', '#cfe0f2');
  T('€ 2.747,49', 930, yt + 220, '700 54px Arial', '#ffffff', 'right');
  T('Firma per ricevuta ____________________', 50, 1340, '400 22px Arial', '#888');
  // piega orizzontale del foglio
  const pg = c.createLinearGradient(0, 690, 0, 730); pg.addColorStop(0, 'rgba(0,0,0,0)'); pg.addColorStop(0.5, 'rgba(0,0,0,0.07)'); pg.addColorStop(0.52, 'rgba(255,255,255,0.5)'); pg.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = pg; c.fillRect(0, 690, 1000, 40);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const LW = 150, LH = LW * 1.414;
  const geo = new THREE.PlaneGeometry(LW, LH, 20, 1);
  const pos = geo.attributes.position;   // carta appena curva in orizzontale
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / (LW / 2); pos.setZ(i, -x * x * 6); }
  geo.computeVertexNormals();
  const foglio = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({map: tex, roughness: 0.92, side: THREE.DoubleSide}));
  scene.add(foglio);

  const tmp = new THREE.Vector3(), da = new THREE.Vector3(), a = new THREE.Vector3();
  function aggiorna(t) {
    camera.position.set(kit.respiro(t, 6, 4), 60 + kit.respiro(t, 4, 5, 0.3), 1600); camera.lookAt(0, 0, 0);
    // pacco: entra, gira piano, trema su «in più», poi scende e resta aperto in basso
    const u = kit.fase(t, 0, 0.5, 'back.out(1.8)');
    const giu = kit.fase(t, TT.peccato + 0.75, TT.peccato + 1.25, 'power2.inOut');
    aSchermo(540, kit.mix(1090, 1330, giu), 1600, pacco.position);
    pacco.scale.setScalar(kit.mix(0.35, 0.82, u) * kit.mix(1, 0.62, giu));
    const trema = t > TT.piu && t < TT.piu + 0.32 ? Math.sin((t - TT.piu) * 62) * 0.1 * (1 - (t - TT.piu) / 0.32) : 0;
    pacco.rotation.set(0.32, -0.55 + Math.min(t, TT.peccato) * 0.25 + kit.respiro(t, 0.04, 3), trema);
    // coperchio: si apre all'indietro sulla cerniera, con un piccolo rimbalzo
    const ap = kit.fase(t, TT.peccato, TT.peccato + 0.42, 'back.out(1.5)');
    cerniera.rotation.x = -1.95 * ap;
    lampo.intensity = kit.fase(t, TT.peccato, TT.peccato + 0.3) * 5e4 * (1 - 0.5 * giu);
    // busta paga: nascosta nella scatola, sale fuori, poi vola verso la camera e si raddrizza
    pacco.updateMatrixWorld();
    const sale = kit.fase(t, TT.peccato + 0.12, TT.peccato + 0.62, 'power2.out');
    const vola = kit.fase(t, TT.peccato + 0.62, TT.peccato + 1.15, 'power3.inOut');
    foglio.visible = t > TT.peccato + 0.1;
    // dentro la scatola (in coordinate del corpo) → appena sopra il bordo
    da.set(0, 0.02 + (LH / 2) / S, 0); corpo.localToWorld(da);
    tmp.set(0, Y0 + 0.012 + (LH / 2) / S, 0.01); corpo.localToWorld(tmp);
    da.lerp(tmp, sale);
    aSchermo(540, 730, 1000, a);   // davanti alla camera, grande e leggibile
    foglio.position.copy(da).lerp(a, vola);
    foglio.scale.setScalar(kit.mix(pacco.scale.x * 0.92, 0.98, vola));
    foglio.rotation.set(kit.mix(pacco.rotation.x * 0.4, -0.06, vola), kit.mix(pacco.rotation.y, 0.12 + Math.sin(t * 1.3) * 0.04, vola), kit.mix(0, -0.05, vola));
    // uscita a fine capitolo
    const via = kit.fase(t, TT.fine - 0.3, TT.fine, 'power2.in');
    canvas.style.opacity = String(1 - via);
  }
  return {studio, aggiorna};
}
