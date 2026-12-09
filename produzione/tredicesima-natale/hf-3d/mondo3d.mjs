// PROVA «tutto il reel nel set 3D» (William, 08/12/2026): un unico mondo Three.js (lib/set3d.mjs) dietro a tutta la grafica.
// Ogni capitolo (SFONDO di build.mjs) è una zona del mondo: carta chiara, stanza scura con luci bokeh, rosso natalizio.
// La camera resta in ogni zona con un lento carrello in avanti e un respiro a mano libera, poi al cambio di capitolo
// viaggia nello spazio fino alla zona successiva (si allontana, attraversa pacchi e monete sospesi, arriva).
// Oggetti veri in 3D: il pacco dell'apertura (Poly Pizza, CC0), la torta delle fette e il salvadanaio del finale.
// Gli oggetti eroe sono ancorati a punti dello schermo (set.aSchermo) per restare allineati alle scritte HTML.
import {creaSet, STILI} from './lib/set3d.mjs';

export default async function costruisci({w, h, canvas, kit, Z: ZONE, TT}) {
  const set = await creaSet(kit, {canvas, w, h, stile: {...STILI.studio, vignetta: 0.38, grana: 0.03}, sfondo: '#08060a', fov: 32, seme: 13,
    fuoco: {apertura: 0.0000055, sfocaturaMax: 0.012}, bloom: {forza: 0.55, raggio: 0.55, soglia: 1.5}});
  const {THREE} = set;
  const rnd = kit.casuale(2026);

  // ───────────── zone: posizione nel mondo e fondale dipinto (colori identici agli sfondi 2D, con luce e fibre)
  const fondale = (tipo, colore) => {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1820; const g = cv.getContext('2d');
    g.fillStyle = colore; g.fillRect(0, 0, cv.width, cv.height);
    const alone = (x, y, r, c) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height); };
    if (tipo === 'carta') { alone(300, 330, 900, 'rgba(255,255,255,0.55)'); alone(512, 2000, 900, 'rgba(120,80,40,0.16)'); }
    else if (tipo === 'radiale') alone(512, 690, 760, 'rgba(200,16,46,0.6)');
    else alone(512, 640, 700, 'rgba(224,177,58,0.18)');
    const r = kit.casuale(tipo.length * 7);
    g.lineWidth = 1;
    for (let i = 0; i < 2600; i++) {   // fibre della carta (anche sui fondi scuri, molto leggere)
      g.strokeStyle = `rgba(${r() < 0.5 ? '255,250,235' : '60,40,25'},${tipo === 'carta' ? 0.05 + r() * 0.06 : 0.015 + r() * 0.02})`;
      const x = r() * cv.width, y = r() * cv.height, a = r() * Math.PI * 0.2 - 0.1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (8 + r() * 30), y + Math.sin(a) * (8 + r() * 30)); g.stroke();
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const D0 = 1520, D1 = 1380;   // distanza della camera dal fondale all'arrivo e alla fine della zona
  const zone = ZONE.map((z, k) => ({...z, P: new THREE.Vector3(k * 2600, ((k * 37) % 5 - 2) * 140, -(k % 3) * 380)}));
  const oggetti = {regalo: 'assets/modelli/regalo-creativetrio.glb', regalo2: 'assets/modelli/regalo-larson.glb', moneta: 'assets/modelli/moneta-quaternius.glb'};
  const sospesi = [];
  const alone = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  for (const [k, z] of zone.entries()) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1500, 2667), new THREE.MeshBasicMaterial({map: fondale(z.tipo, z.colore), toneMapped: false}));
    m.position.copy(z.P); set.scene.add(m);
    if (z.tipo.startsWith('radiale')) {   // luci bokeh: piccole sfere luminose a profondità diverse, sfocate dalla camera
      const cols = z.tipo === 'radiale' ? [[3, 1.9, 0.9], [3, 0.6, 0.6], [3, 2.6, 1.6]] : [[2.6, 1.9, 0.6], [3, 2.4, 1.4], [2.4, 0.3, 0.5]];
      for (let i = 0; i < 26; i++) {
        const c = cols[i % 3], r0 = 3 + rnd() * 7;
        // resa leggera: senza profondità di campo le sfere sarebbero pallini netti, quindi dischi già sfumati (sprite additivi)
        const s = set.leggera
          ? new THREE.Sprite(new THREE.SpriteMaterial({map: alone, color: new THREE.Color(...c.map((v) => v / 3)), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55}))
          : new THREE.Mesh(new THREE.SphereGeometry(r0, 12, 8), new THREE.MeshBasicMaterial({color: new THREE.Color(...c)}));
        if (set.leggera) s.scale.setScalar(r0 * 9);
        s.position.set(z.P.x + (rnd() - 0.5) * 900, z.P.y + (rnd() - 0.5) * 1700, z.P.z + 120 + rnd() * 700);
        s.userData = {base: s.position.clone(), f: rnd() * 6.28, v: 8 + rnd() * 18}; set.scene.add(s); sospesi.push(s);
      }
    }
    // oggetti sospesi a metà strada verso la zona successiva: si vedono durante il viaggio (parallasse)
    if (k < zone.length - 1) for (let i = 0; i < 4; i++) {
      const o = await set.modello(Object.values(oggetti)[i % 3], {lato: 70 + rnd() * 60});
      o.position.set(z.P.x + 900 + rnd() * 800, z.P.y + (rnd() - 0.5) * 700, z.P.z + 700 + rnd() * 500);
      o.userData = {base: o.position.clone(), f: rnd() * 6.28, v: 0, giro: (rnd() - 0.5) * 1.2}; sospesi.push(o);
    }
  }

  // ───────────── camera: un tratto per zona (arrivo → lento carrello in avanti), viaggio fra le zone con arco all'indietro
  const kf = [];
  zone.forEach((z, k) => {
    const dx = (k % 2 ? -1 : 1) * 70;
    const arrivo = {pos: [z.P.x + dx, z.P.y - 20, z.P.z + D0], guarda: [z.P.x, z.P.y, z.P.z]};
    const fine = {pos: [z.P.x - dx * 0.4, z.P.y + 10, z.P.z + D1], guarda: [z.P.x, z.P.y + 15, z.P.z]};
    if (k === 0) kf.push({t: 0, ...arrivo});
    else kf.push({t: z.a + 0.3, ...arrivo, e: 'power2.out'});
    kf.push({t: Math.max(z.a + 0.35, z.b - 0.2), ...fine, e: 'sine.inOut'});
    if (k < zone.length - 1) {   // a metà viaggio la camera è più indietro e ruota appena
      const n = zone[k + 1].P, mid = z.P.clone().lerp(n, 0.5);
      kf.push({t: z.b + 0.05, pos: [mid.x, mid.y, mid.z + D0 + 650], guarda: [mid.x + 300, mid.y, mid.z], e: 'power2.in', rollio: (k % 2 ? 4 : -4)});
    }
  });

  // ───────────── oggetti eroe
  const regalo = await set.modello(oggetti.regalo, {lato: 130});
  regalo.traverse((o) => { if (o.material?.emissive) { o.material.emissive.setRGB(0, 0, 0); o.material.roughness = 0.85; o.material.metalness = 0; } });   // il fiocco del GLB è emissivo: col bloom diventava un neon verde
  const salvadanaio = await set.modello('assets/modelli/salvadanaio-creativetrio.glb', {lato: 150});
  // torta in 3D: 6 fette d'oro (cilindri a spicchio), «la tua fetta» rossa e quella dello Stato che se ne vanno
  const torta = new THREE.Group(); set.scene.add(torta);
  const oro = new THREE.MeshStandardMaterial({color: '#e0b13a', metalness: 0.55, roughness: 0.32});
  const rosso = new THREE.MeshStandardMaterial({color: '#c8102e', metalness: 0.2, roughness: 0.4});
  const fette = [];
  for (let i = 0; i < 6; i++) {
    const a0 = Math.PI / 2 - (i + 1) * Math.PI / 3;   // in senso orario dalle 12, come nel grafico 2D
    const geo = new THREE.CylinderGeometry(100, 100, 26, 32, 1, false, a0 + 0.02, Math.PI / 3 - 0.04);
    const f = new THREE.Mesh(geo, i === 0 ? rosso : oro); const perno = new THREE.Group(); perno.add(f); torta.add(perno);
    fette.push(perno);
  }
  // fetta «Stato» = la seconda (dalle 2 alle 4), «tua» = la prima (dalle 12 alle 2)
  set.scene.add(new THREE.DirectionalLight('#fff3e0', 2.2).translateX(-400).translateY(900).translateZ(1200));

  const tmp = new THREE.Vector3();
  function aggiorna(t) {
    set.tempo(t);
    // fuoco: sugli oggetti eroe quando ci sono, altrimenti sul fondale
    const eroeIntro = t < TT.peccato + 0.6, eroeFine = t > TT.torta - 0.1;
    set.fuoco(eroeIntro || eroeFine ? 900 : null);
    set.camera(t, kf, {respiro: 7});
    for (const o of sospesi) {
      const u = o.userData;
      o.position.set(u.base.x + Math.sin(t * 0.5 + u.f) * 12, u.base.y - (u.v ? (t * u.v) % 300 - 150 : Math.sin(t * 0.7 + u.f) * 14), u.base.z);
      if (u.giro) o.rotation.set(t * u.giro * 0.5, t * u.giro, 0);
    }
    // pacco dell'apertura: entra, gira piano, trema su «in più», vola via su «peccato»
    const vis = false;   // il pacco ora è in pacco3d.mjs (si apre e ne esce la busta paga)
    regalo.visible = vis;
    if (vis) {
      const u = kit.fase(t, 0, 0.5, 'back.out(1.8)'), via = kit.fase(t, TT.peccato, TT.peccato + 0.42, 'power3.in');
      set.aSchermo(540 + via * 260, 870 - via * 420, 900, regalo.position);
      regalo.scale.setScalar(kit.mix(0.4, 1, u) * kit.mix(1, 0.55, via));
      const trema = t > TT.piu && t < TT.piu + 0.3 ? Math.sin((t - TT.piu) * 60) * 0.12 * (1 - (t - TT.piu) / 0.3) : 0;
      regalo.rotation.set(0.25, -0.5 + t * 0.6 + via * 2, trema + via * 0.7);
    }
    // finale: torta e salvadanaio
    const fin = t > TT.torta - 0.05;
    torta.visible = fin; salvadanaio.visible = t > TT.porcello - 0.05;
    if (fin) {
      const u = kit.fase(t, TT.torta, TT.torta + 0.45, 'back.out(1.6)');
      set.aSchermo(540, 600, 900, torta.position);
      torta.scale.setScalar(kit.mix(0.25, 0.62, u));
      torta.rotation.set(1.05, kit.mix(-0.7, 0, u) + Math.sin(t * 0.8) * 0.08, 0);
      // la tua fetta vola nel salvadanaio
      const vf = kit.fase(t, TT.fetta, TT.fetta + 0.5, 'power3.in');
      fette[0].visible = vf < 1;
      set.aSchermo(540, 960, 900, tmp); torta.worldToLocal(tmp);
      fette[0].position.set(tmp.x * vf, tmp.y * vf, tmp.z * vf); fette[0].scale.setScalar(kit.mix(1, 0.3, vf));
      // la fetta dello Stato se ne va in alto a destra
      const vs = kit.fase(t, TT.presa, TT.presa + 0.5, 'power3.in');
      fette[1].visible = vs < 1;
      set.aSchermo(900, 300, 900, tmp); torta.worldToLocal(tmp);
      fette[1].position.set(tmp.x * vs, tmp.y * vs + Math.sin(vs * Math.PI) * 40, tmp.z * vs); fette[1].scale.setScalar(kit.mix(1, 0.3, vs));
    }
    if (salvadanaio.visible) {
      const u = kit.fase(t, TT.porcello, TT.porcello + 0.4, 'back.out(1.8)');
      const colpo = t > TT.fetta + 0.4 ? Math.exp(-(t - TT.fetta - 0.4) * 9) * Math.sin((t - TT.fetta - 0.4) * 40) * 0.12 : 0;
      set.aSchermo(560, 970, 900, salvadanaio.position);
      salvadanaio.scale.setScalar(kit.mix(0.3, 1, u) * (1 + colpo));
      salvadanaio.rotation.set(0.15, -0.9 + Math.sin(t * 0.9) * 0.15, 0);
    }
  }
  return {studio: set.studio, aggiorna};
}
