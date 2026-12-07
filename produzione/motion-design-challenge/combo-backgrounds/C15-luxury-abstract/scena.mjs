// C15 · Luxury Editorial × Abstract 3D (Three.js + impaginazione HTML sopra il canvas). Scultura astratta da still life
// di lusso: sfera d'oro su piedistallo di marmo, lastre di vetro nero, anelli d'oro sottili, perle sospese; sopra,
// impaginazione editoriale (titolo serif «Materia», filetti, didascalie, numero di pagina).
// Hero: le lastre scorrono via, la sfera si divide in due emisferi e una lama di luce dorata li attraversa.
export const PALETTE = { avorio: '#efe9df', nero: '#0d0c0b', oro: '#d8b36a', grigio: '#b9b2a6', marmo: '#f4f1ec' };

export default async function costruisci({ D, w, h, canvas, kit, THREE }) {
  const studio = kit.creaStudio(canvas, { w, h, sfondo: PALETTE.avorio, alone: 0, fov: 28, ambiente: 1.0, bloom: { forza: 0.25, raggio: 0.5, soglia: 2.2 } });
  const { scene } = studio;
  const C = (x) => new THREE.Color(x);
  // fondale avorio curvo con pavimento
  const fondale = new THREE.Mesh(new THREE.PlaneGeometry(9000, 5000), new THREE.MeshStandardMaterial({ color: C(PALETTE.avorio), roughness: 0.95 }));
  fondale.position.set(0, 600, -1600); scene.add(fondale);
  const pav = new THREE.Mesh(new THREE.PlaneGeometry(9000, 6000), new THREE.MeshStandardMaterial({ color: C('#e6dfd3'), roughness: 0.9 }));
  pav.rotation.x = -Math.PI / 2; pav.position.y = -420; scene.add(pav);
  const key = new THREE.DirectionalLight(0xfff4e6, 2.2); key.position.set(-900, 1400, 900); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffe2b0, 1.6); rim.position.set(1200, 600, -900); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  // marmo: texture su canvas (venature da rumore sinusoidale)
  const mv = document.createElement('canvas'); mv.width = mv.height = 512; const mg = mv.getContext('2d');
  mg.fillStyle = PALETTE.marmo; mg.fillRect(0, 0, 512, 512); const rnd = kit.casuale(15);
  for (let k = 0; k < 14; k++) { mg.strokeStyle = `rgba(120,110,100,${0.12 + rnd() * 0.25})`; mg.lineWidth = 0.6 + rnd() * 2.2; mg.beginPath();
    let x = rnd() * 512, y = 0; mg.moveTo(x, y); for (let s = 0; s < 60; s++) { x += (rnd() - 0.5) * 30; y += 512 / 60; mg.lineTo(x, y); } mg.stroke(); }
  const mtex = new THREE.CanvasTexture(mv); mtex.colorSpace = THREE.SRGBColorSpace;
  const marmo = new THREE.MeshPhysicalMaterial({ map: mtex, roughness: 0.18, clearcoat: 0.7 });
  const piedistallo = new THREE.Mesh(new THREE.CylinderGeometry(380, 400, 340, 96), marmo); piedistallo.position.y = -250; scene.add(piedistallo);
  // sfera d'oro in due emisferi
  const oro = kit.materiale('oro'); oro.roughness = 0.12;
  const emi = [0, 1].map((i) => { const g = new THREE.SphereGeometry(230, 96, 48, 0, Math.PI * 2, i ? Math.PI / 2 : 0, Math.PI / 2);
    const m = new THREE.Mesh(g, oro); const cap = new THREE.Mesh(new THREE.CircleGeometry(230, 96), kit.materiale('opaco', '#2a2218')); cap.rotation.x = i ? -Math.PI / 2 : Math.PI / 2; m.add(cap);
    const grp = new THREE.Group(); grp.add(m); scene.add(grp); return grp; });
  // lastre di vetro nero
  const vetroNero = new THREE.MeshPhysicalMaterial({ color: C('#1a1816'), roughness: 0.05, metalness: 0.2, transmission: 0.35, thickness: 40, clearcoat: 1, transparent: true, opacity: 0.92 });
  const lastre = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(40, 760, 520), vetroNero); scene.add(m); return { m, s }; });
  // anelli d'oro sottili e perle
  const anelli = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(330 + i * 55, 2.6, 16, 220), oro); scene.add(m); return m; });
  const perla = new THREE.MeshPhysicalMaterial({ color: C('#f6f1ea'), roughness: 0.25, sheen: 1, sheenColor: C('#ffd9e6'), iridescence: 0.5, clearcoat: 1 });
  const perle = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(14 + rnd() * 22, 32, 16), perla); scene.add(m);
    return { m, a: rnd() * 6.28, r: 480 + rnd() * 420, y: -100 + rnd() * 600, v: 0.15 + rnd() * 0.2 }; });
  // lama di luce dorata (piano emissivo additivo)
  const lama = new THREE.Mesh(new THREE.PlaneGeometry(2600, 10), new THREE.MeshBasicMaterial({ color: C('#ffd98a'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  lama.position.z = 260; scene.add(lama);
  // impaginazione editoriale sopra il canvas
  const strato = document.createElement('div');
  strato.style.cssText = 'position:absolute;inset:0;pointer-events:none;color:#0d0c0b;font-family:"EB Garamond",serif';
  canvas.parentElement.appendChild(strato);
  strato.innerHTML = `
    <div id="tt" style="position:absolute;left:96px;top:120px;font-size:176px;font-weight:400;line-height:0.9;letter-spacing:-4px">Materia</div>
    <div id="tt2" style="position:absolute;left:104px;top:300px;font-size:44px;font-style:italic;color:#8a6a2e">l'oro, il marmo, il silenzio</div>
    <div id="fil1" style="position:absolute;left:104px;top:380px;height:1.5px;width:0;background:#0d0c0b"></div>
    <div id="cap" style="position:absolute;left:104px;top:410px;width:380px;font-family:'Inter';font-size:17px;line-height:1.55;letter-spacing:0.3px;color:#3a352e">Una sfera d'oro lucidato su un fusto di marmo bianco. Due lastre di vetro fumé ne custodiscono il taglio.</div>
    <div id="num" style="position:absolute;right:96px;top:120px;font-family:'Inter';font-size:15px;letter-spacing:6px">N° 15 — INVERNO</div>
    <div id="fil2" style="position:absolute;right:96px;bottom:110px;height:1.5px;width:0;background:#0d0c0b"></div>
    <div id="pag" style="position:absolute;right:96px;bottom:70px;font-family:'Inter';font-size:15px;letter-spacing:4px">STILL LIFE · 112</div>`;
  const $ = (id) => strato.querySelector('#' + id);

  function aggiorna(t) {
    const apri = kit.fase(t, 3.45, 4.35, 'power3.inOut') * (1 - kit.fase(t, 5.3, 6.5, 'power2.inOut'));
    const div = kit.fase(t, 3.75, 4.55, 'expo.out') * (1 - kit.fase(t, 5.4, 6.6, 'power2.inOut'));
    const kin = kit.fase(t, -0.3, 1.0, 'power3.out');
    emi.forEach((g, i) => { g.position.set(0, 170 + (i ? -1 : 1) * 70 * div + 8 * Math.sin(t * 1.1), 0); g.rotation.set(0.12 * Math.sin(t * 0.5), t * 0.3 + (i ? -1 : 1) * 0.5 * div, (i ? -1 : 1) * 0.12 * div); g.scale.setScalar(Math.max(0.001, kin)); });
    lastre.forEach(({ m, s }) => { m.position.set(s * (290 + 520 * apri) + s * (1 - kin) * 900, 60, 40 * s); m.rotation.y = s * (0.25 + 0.35 * apri) + 0.05 * Math.sin(t * 0.7); });
    anelli.forEach((a, i) => { const k = kit.fase(t, 0.5 + i * 0.2, 1.4 + i * 0.2, 'expo.out'); a.scale.setScalar(Math.max(0.001, k)); a.rotation.set(1.25 + 0.12 * Math.sin(t * 0.6 + i) - 0.4 * div * (i % 2 ? 1 : -1), t * (0.12 + i * 0.05), 0.2 * i); });
    perle.forEach((p, i) => { const a = p.a + t * p.v; const k = kit.fase(t, 0.9 + i * 0.06, 1.4 + i * 0.06, 'back.out'); p.m.position.set(Math.cos(a) * p.r, p.y + 20 * Math.sin(t + i), Math.sin(a) * p.r * 0.5); p.m.scale.setScalar(Math.max(0.001, k)); });
    lama.material.opacity = 0.9 * Math.sin(Math.PI * kit.fase(t, 3.8, 4.7, 'sine.inOut'));
    lama.position.y = kit.mix(560, -140, kit.fase(t, 3.8, 4.7, 'power2.inOut')); lama.rotation.z = -0.12;
    // impaginazione: entra con eleganza (dissolvenze lente e filetti che si tracciano)
    $('tt').style.opacity = kit.fase(t, 0.2, 1.1, 'sine.out'); $('tt').style.letterSpacing = `${kit.mix(-4, 8, kit.fase(t, 3.5, 5.0, 'sine.inOut') * (1 - kit.fase(t, 5.2, 6.6, 'sine.inOut')))}px`;
    $('tt').style.transform = `translateY(${(1 - kit.fase(t, 0.2, 1.2, 'expo.out')) * 30}px)`;
    $('tt2').style.opacity = kit.fase(t, 0.8, 1.6, 'sine.out');
    $('fil1').style.width = `${360 * kit.fase(t, 1.0, 2.0, 'expo.inOut')}px`; $('fil2').style.width = `${260 * kit.fase(t, 1.4, 2.4, 'expo.inOut')}px`;
    $('cap').style.opacity = kit.fase(t, 1.6, 2.4, 'sine.out'); $('num').style.opacity = kit.fase(t, 0.5, 1.2); $('pag').style.opacity = kit.fase(t, 1.8, 2.4);
    const kd = kit.fase(t, 0, D, 'sine.inOut');
    kit.guarda(studio, [kit.mix(-520, -300, kd) - 120 * apri, kit.mix(260, 160, kd), kit.mix(3000, 2650, kd)], [kit.mix(-640, -560, kd), 60, 0], 0);   // scultura nel terzo destro
  }
  return { studio, aggiorna };
}
