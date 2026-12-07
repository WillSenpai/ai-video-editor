// C18 · Origami × Kinetic Geometry (Three.js). Carta piegata con luce radente: ogni piega è una rotazione attorno a una
// cerniera vera. Principale: girandola di 8 petali (carta a due facce, corallo e crema) che si apre dal quadrato piegato.
// Secondari: tassellazione di triangoli di carta che si ribaltano a onda, icosaedro di carta che ruota, tre aeroplanini
// che planano, linee di piega tratteggiate, sei tetraedri che orbitano.
// Hero: i petali si chiudono a cono ruotando, poi si riaprono girati (mostrano l'altra faccia) mentre l'onda ribalta i triangoli.
const P = { fondo: '#efe6d8', corallo: '#ff6b57', crema: '#fbf4e8', blu: '#2d4cc8', ocra: '#f2b33d', verde: '#2c9c7a', inchiostro: '#2a2622' };

export default async function costruisci({ D, w, h, canvas, kit, THREE }) {
  const studio = kit.creaStudio(canvas, { w, h, sfondo: P.fondo, alone: 0, fov: 30, ambiente: 0.55 });
  const { scene } = studio;
  const key = new THREE.DirectionalLight(0xfff3e2, 2.6); key.position.set(-700, 900, 600); scene.add(key);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.6); fill.position.set(800, -200, 500); scene.add(fill);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const carta = (c, lato = THREE.FrontSide) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: 0.92, metalness: 0, flatShading: true, side: lato });
  const tri = (a, b, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.computeVertexNormals(); return g; };
  const dueFacce = (g, fronte, retro) => { const grp = new THREE.Group(); grp.add(new THREE.Mesh(g, carta(fronte, THREE.FrontSide))); grp.add(new THREE.Mesh(g, carta(retro, THREE.BackSide))); return grp; };
  const rnd = kit.casuale(18);

  // tassellazione di triangoli sul fondo (ognuno con cerniera su un lato)
  const tess = new THREE.Group(); tess.position.z = -420; scene.add(tess);
  const L = 150, H = L * Math.sqrt(3) / 2, celle = [];
  const COLORI = [P.crema, '#eadfcd', '#a9b8ee', '#f6d48f', '#9fd6c2'];   // fronte carta chiara, retro pastello: la girandola resta il fuoco
  for (let r = -8; r <= 8; r++) for (let q = -22; q <= 22; q++) {   // copre tutto il quadro
    const su = (q + r) % 2 === 0, x = q * L / 2, y = r * H;
    // triangolo locale con la cerniera sull'asse x (lato in basso o in alto)
    const g = su ? tri([-L / 2, 0, 0], [L / 2, 0, 0], [0, H, 0]) : tri([L / 2, 0, 0], [-L / 2, 0, 0], [0, -H, 0]);
    const c1 = COLORI[Math.floor(rnd() * 2)], c2 = COLORI[2 + Math.floor(rnd() * 3)];
    const m = dueFacce(g, c1, c2); const pern = new THREE.Group(); pern.position.set(x, y + (su ? -H / 2 : H / 2), 0); pern.add(m); tess.add(pern);
    celle.push({ pern, d: Math.hypot(x, y), x, y, su });
  }
  // girandola: 8 petali triangolari incernierati sul raggio
  const girandola = new THREE.Group(); scene.add(girandola);
  const R = 300, petali = [];
  for (let k = 0; k < 8; k++) {
    const base = new THREE.Group(); base.rotation.z = (k / 8) * Math.PI * 2; girandola.add(base);
    const g = tri([0, 0, 0], [R, 0, 0], [R * Math.cos(Math.PI / 4), R * Math.sin(Math.PI / 4), 0]);
    const m = dueFacce(g, k % 2 ? P.corallo : '#ff8a6c', P.crema); const cern = new THREE.Group(); cern.add(m); base.add(cern); petali.push(cern);
  }
  const perno = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 30, 24), carta(P.inchiostro)); perno.rotation.x = Math.PI / 2; perno.position.z = 12; girandola.add(perno);
  // linee di piega tratteggiate sotto la girandola
  const pieghe = new THREE.Group(); pieghe.position.z = -2; girandola.add(pieghe);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; const gg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * R * 1.25, Math.sin(a) * R * 1.25, 0)]);
    const l = new THREE.Line(gg, new THREE.LineDashedMaterial({ color: P.inchiostro, dashSize: 12, gapSize: 9, transparent: true, opacity: 0 })); l.computeLineDistances(); pieghe.add(l); }
  // icosaedro di carta
  const ico = new THREE.Mesh(new THREE.IcosahedronGeometry(120, 0), carta(P.blu)); ico.position.set(-760, 300, -60); scene.add(ico);
  const ico2 = new THREE.Mesh(new THREE.OctahedronGeometry(90, 0), carta(P.ocra)); ico2.position.set(780, -320, -40); scene.add(ico2);
  // tetraedri in orbita
  const tetra = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(new THREE.TetrahedronGeometry(34, 0), carta([P.verde, P.ocra, P.blu][i % 3])); scene.add(m); return m; });
  // aeroplanini di carta (4 triangoli: due ali e due chiglie)
  const aereo = () => { const g = new THREE.Group(); const c = carta(P.crema, THREE.DoubleSide);
    g.add(new THREE.Mesh(tri([0, 0, 0], [-120, 0, 60], [-120, 8, 0]), c)); g.add(new THREE.Mesh(tri([0, 0, 0], [-120, 8, 0], [-120, 0, -60]), c));
    g.add(new THREE.Mesh(tri([0, 0, 0], [-120, 8, 0], [-120, -24, 0]), carta('#e8dcc8', THREE.DoubleSide))); scene.add(g); return g; };
  const aerei = [0, 1, 2].map(aereo);

  function aggiorna(t) {
    // girandola: apertura dal quadrato piegato (petali ribaltati a 180°) a rilievo; hero chiusura a cono e riapertura girata
    const apri = kit.fase(t, 0.2, 1.6, 'power3.out');
    const chiudi = kit.fase(t, 3.5, 4.1, 'power2.in');
    const riapri = kit.fase(t, 4.1, 5.0, 'back.out');
    const giro = kit.fase(t, 3.5, 5.0, 'power2.inOut');
    petali.forEach((p, k) => { const rit = k * 0.04; const a0 = Math.PI * (1 - kit.fase(t, 0.2 + rit, 1.6 + rit, 'power3.out')); const rilievo = 0.38 + 0.08 * Math.sin(t * 2 + k);
      let ang = t < 3.5 ? Math.max(a0, rilievo * apri) : kit.mix(kit.mix(rilievo, 1.35, chiudi), -rilievo, riapri);
      p.rotation.x = ang; });
    girandola.rotation.z = -0.25 * t - Math.PI * 2 * giro * 0.75;
    girandola.rotation.x = -0.35 + 0.05 * Math.sin(t * 0.8); girandola.rotation.y = 0.18 * Math.sin(t * 0.5);
    girandola.scale.setScalar(kit.mix(0.6, 1, kit.fase(t, 0, 1.2, 'expo.out')));
    pieghe.children.forEach((l, k) => { l.material.opacity = 0.6 * kit.fase(t, 1.0 + k * 0.05, 1.5 + k * 0.05); });
    // tassellazione: ingresso a onda dal centro (ribaltamento da 180°), poi onda di ribaltamento nell'hero
    celle.forEach((c) => { const d = c.d / 3000; const ent = kit.fase(t, d * 1.2, d * 1.2 + 0.7, 'power3.out'); const onda = kit.fase(t, 3.7 + d * 1.4, 4.3 + d * 1.4, 'power2.inOut');
      c.pern.rotation.x = (c.su ? 1 : -1) * (Math.PI * (1 - ent) + Math.PI * onda) + 0.06 * Math.sin(t * 1.5 + c.x * 0.01); });
    // solidi
    ico.rotation.set(t * 0.4, t * 0.55, 0); ico.scale.setScalar(Math.max(0.001, kit.fase(t, 0.6, 1.3, 'back.out')));
    ico2.rotation.set(-t * 0.5, t * 0.35, 0.3); ico2.scale.setScalar(Math.max(0.001, kit.fase(t, 0.8, 1.5, 'back.out')));
    tetra.forEach((m, i) => { const a = (i / 6) * Math.PI * 2 + t * 0.6; m.position.set(Math.cos(a) * 470, Math.sin(a) * 330, 60 + 40 * Math.sin(t + i)); m.rotation.set(t * (1 + i * 0.2), t * 0.8, i);
      m.scale.setScalar(Math.max(0.001, kit.fase(t, 1.2 + i * 0.08, 1.7 + i * 0.08, 'back.out'))); });
    // aeroplanini: planano da sinistra a destra con beccheggio
    aerei.forEach((g, i) => { const u = kit.fase(t, 0.9 + i * 1.3, 4.9 + i * 1.3, 'sine.inOut'); const x = kit.mix(-1300, 1300, u), y = 380 - i * 330 + 70 * Math.sin(u * 5 + i);
      g.position.set(x, y, 160 + i * 30); g.rotation.set(0.25 * Math.sin(u * 5 + i), 0.15, 0.2 * Math.cos(u * 5 + i)); g.visible = u > 0 && u < 1; });
    const kd = kit.fase(t, 0, D, 'sine.inOut');
    kit.guarda(studio, [kit.mix(-160, 160, kd), kit.mix(-120, -60, kd), kit.mix(2350, 2150, kd)], [0, 0, -60], 0);
  }
  return { studio, aggiorna };
}
