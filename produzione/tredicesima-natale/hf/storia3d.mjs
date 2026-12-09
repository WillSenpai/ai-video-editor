// Capitolo storico del reel «Tredicesima» (caption 50-55) nel set 3D riusabile (lib/set3d.mjs, stile «archivio»).
// Foto d'epoca vere (Wikimedia Commons, crediti in dati/descrizione-fonti.md) appese a un filo rosso con le mollette su un
// fondo di carta; la camera viaggia da un anno all'altro (1937 → 1946 → 1960) con Ken Burns in avvicinamento, poi scende
// sulla raffica di foto di shopping natalizio anni '50 che si posano una sull'altra. Nessuna fonte a schermo.
// I tempi (secondi dall'inizio della clip) arrivano da build.mjs in dati/storia-tempi.json → importati qui come TT.
import {creaSet} from './lib/set3d.mjs';

export default async function costruisci({w, h, canvas, kit, TT}) {
  const set = await creaSet(kit, {canvas, w, h, stile: 'archivio', sfondo: '#2a1e13', fov: 32, seme: 1937,
    fuoco: {apertura: 0.0000062, sfocaturaMax: 0.011}});
  const A = 'assets/storia/';
  set.fondoCarta({colore: '#5a4329', z: -420, ripeti: 5});
  // fogli e ritagli sul fondo, a profondità diverse: danno spessore al diorama
  const r = kit.casuale(46);
  const carta = set.textureCarta({colore: '#cdb894', s: 12});
  for (let i = 0; i < 16; i++) {
    const m = new set.THREE.Mesh(new set.THREE.PlaneGeometry(180 + r() * 260, 240 + r() * 300), new set.THREE.MeshStandardMaterial({map: carta, roughness: 0.9}));
    m.position.set(-500 + r() * 3900, -520 + r() * 1040, -380 + r() * 110); m.rotation.z = (r() - 0.5) * 0.5; set.scene.add(m);
  }
  set.filo({da: [-900, 300, 6], a: [3900, 300, 6], curvatura: 70});

  // tre «stazioni» lungo il filo: foto principale (polaroid con didascalia a macchina) + una stampa secondaria dietro
  const X = [0, 950, 1900], XR = 2950;
  const appendi = async (url, x, larghezza, didascalia, rot = 0, extra = {}) => {
    const g = await set.foto(A + url, {pos: [x, 0, 0], larghezza, cornice: 'polaroid', didascalia, rot: [0, 0, rot], ...extra});
    g.position.y = 300 - 34 - g.userData.altezza / 2 - Math.abs(Math.sin(rot * Math.PI / 180)) * 30;
    set.molletta([x, 300, 10], rot * 0.5);
    return g;
  };
  await appendi('lingotto.jpg', X[0], 360, 'Torino, anni \'30', -2.5);
  await set.foto(A + 'catena-1939.jpg', {pos: [X[0] + 330, -150, -130], larghezza: 290, cornice: 'stampa', rot: [0, -8, 6]});
  await appendi('operai-1946.jpg', X[1], 215, 'dopoguerra', 3);
  await set.foto(A + 'di-vittorio.jpg', {pos: [X[1] - 290, -120, -120], larghezza: 220, cornice: 'stampa', rot: [0, 10, -5]});
  await appendi('rinascente-1950.jpg', X[2], 370, 'Italia del boom', -1.5);
  await set.foto(A + 'gronchi.jpg', {pos: [X[2] + 300, -140, -110], larghezza: 210, cornice: 'stampa', rot: [0, -10, 4]});
  const raffica = await set.raffica(['shopping-1954-1.jpg', 'natale-1956-1.jpg', 'shopping-1954-2.jpg', 'natale-1956-2.jpg', 'shopping-1954-3.jpg'].map((f) => A + f),
    {centro: [XR, -20, -60], larghezza: 360, passo: TT.passoRaffica, caduta: 0.2, s: 11});
  const polvere = set.particelle({n: 70, area: [[-700, 3600], [-700, 700], [250, 1050]], s: 3});

  // camera: avvicinamento lento su ogni foto (Ken Burns in 3D), spostamento rapido quando la voce dice l'anno
  const Y = 48, D0 = 1380, D1 = 1150;
  const kf = [
    {t: 0, pos: [X[0] - 260, Y - 40, D0 + 150], guarda: [X[0] - 40, Y, 0]},
    {t: TT.a1946 - 0.45, pos: [X[0] + 60, Y, D1], guarda: [X[0] + 40, Y + 10, 0], e: 'sine.inOut'},
    {t: TT.a1946 + 0.3, pos: [X[1] - 120, Y - 10, D0], guarda: [X[1] - 20, Y, 0], e: 'power3.inOut', rollio: -1.5},
    {t: TT.a1960 - 0.45, pos: [X[1] + 40, Y, D1], guarda: [X[1] + 20, Y + 10, 0], e: 'sine.inOut'},
    {t: TT.a1960 + 0.3, pos: [X[2] - 140, Y - 10, D0], guarda: [X[2] - 20, Y, 0], e: 'power3.inOut', rollio: 1.5},
    {t: TT.raffica - 0.4, pos: [X[2] + 50, Y, D1], guarda: [X[2] + 30, Y + 10, 0], e: 'sine.inOut'},
    {t: TT.raffica + 0.35, pos: [XR, -160, 1500], guarda: [XR, 40, 0], e: 'power3.inOut'},
    {t: TT.fine, pos: [XR + 30, -80, 1180], guarda: [XR, 20, 0], e: 'sine.out'},
  ];
  function aggiorna(t) {
    set.tempo(t);
    set.camera(t, kf, {respiro: 5});
    raffica.posa(t, TT.raffica + 0.15);
    polvere.posa(t);
  }
  return {studio: set.studio, aggiorna};
}
