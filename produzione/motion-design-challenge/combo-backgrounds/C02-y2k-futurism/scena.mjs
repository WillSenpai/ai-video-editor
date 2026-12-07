// C02 · Y2K × Futurismo Digitale (Three.js). Stella cromata a quattro punte estrusa (principale); bolle iridescenti,
// anelli cromati in orbita, sfera wireframe, CD iridescente, scintille a croce, cielo pastello a gradiente.
// Hero: la stella fa un giro completo con pop di scala, le bolle scoppiano in scintille e la camera passa nell'anello.
export const PALETTE = { lilla: '#c7b8ff', azzurro: '#9fd8ff', rosa: '#ff7ad9', argento: '#e8ecf4', viola: '#7a5cff', notte: '#2a2360' };

export default async function costruisci({ D, w, h, canvas, kit, THREE }) {
  const studio = kit.creaStudio(canvas, { w, h, sfondo: PALETTE.lilla, alone: 0, fov: 34, ambiente: 1.1, bloom: { forza: 0.2, raggio: 0.45, soglia: 2.4 } });
  const { scene, camera } = studio;
  camera.near = 1; camera.far = 20000; camera.updateProjectionMatrix();
  const C = (x) => new THREE.Color(x);
  // cielo: gradiente verticale lilla → azzurro → rosa (texture su canvas)
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 512;
  const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, PALETTE.viola); gr.addColorStop(0.45, PALETTE.lilla); gr.addColorStop(0.75, PALETTE.azzurro); gr.addColorStop(1, PALETTE.rosa);
  g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; scene.background = tex;
  const rnd = kit.casuale(22);
  const luci = kit.luciStudio(scene, { raggio: 900, intensita: 1.2 });

  // stella a quattro punte con curve concave, estrusa e smussata
  const sh = new THREE.Shape(); const R = 260, r = 62;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2, b = a + Math.PI / 4, c2 = a + Math.PI / 2;
    const P1 = [Math.cos(a) * R, Math.sin(a) * R], Pc = [Math.cos(b) * r, Math.sin(b) * r], P2 = [Math.cos(c2) * R, Math.sin(c2) * R];
    if (i === 0) sh.moveTo(...P1);
    sh.quadraticCurveTo(Pc[0], Pc[1], P2[0], P2[1]);
  }
  const stellaGeo = new THREE.ExtrudeGeometry(sh, { depth: 70, bevelEnabled: true, bevelThickness: 30, bevelSize: 22, bevelSegments: 8, curveSegments: 48 });
  stellaGeo.center();
  const cromo = kit.materiale('cromo', '#ffffff'); cromo.envMapIntensity = 1.15;
  const stella = new THREE.Mesh(stellaGeo, cromo); scene.add(stella);
  // materiali iridescenti
  const iri = (col, trasp = false) => new THREE.MeshPhysicalMaterial({ color: C(col), metalness: trasp ? 0 : 0.6, roughness: 0.08, iridescence: 1, iridescenceIOR: 1.6,
    iridescenceThicknessRange: [180, 820], transmission: trasp ? 0.92 : 0, thickness: trasp ? 60 : 0, transparent: trasp, opacity: 1, clearcoat: 1, envMapIntensity: 1.4 });
  // bolle
  const bolle = Array.from({ length: 11 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), iri('#ffffff', true));
    const s = 40 + rnd() * 90; m.scale.setScalar(s);
    const base = new THREE.Vector3((rnd() - 0.5) * 1700, (rnd() - 0.5) * 800, -200 - rnd() * 700);
    scene.add(m); return { m, base, s, ph: rnd() * 6.28, v: 0.4 + rnd() * 0.6 };
  });
  // anelli cromati in orbita
  const anelli = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(380 + i * 70, 9 - i * 2, 24, 160), kit.materiale('cromo', '#ffffff')); scene.add(m); return m; });
  // sfera wireframe
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(170, 2)), new THREE.LineBasicMaterial({ color: C(PALETTE.argento), transparent: true, opacity: 0.8 }));
  wire.position.set(-640, 230, -300); scene.add(wire);
  // CD iridescente
  const cdM = iri('#f2f4ff'); cdM.metalness = 0.35; cdM.roughness = 0.18;   // argento iridescente (metallo pieno riflette solo il buio)
  const cd = new THREE.Mesh(new THREE.CylinderGeometry(150, 150, 6, 96, 1, false), cdM); cd.position.set(620, -250, -150); scene.add(cd);
  const foro = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 8, 32), new THREE.MeshBasicMaterial({ color: C(PALETTE.lilla) })); cd.add(foro);
  // scintille a croce (sprite emissivi)
  const scv = document.createElement('canvas'); scv.width = scv.height = 128; const sg = scv.getContext('2d');
  const rg = sg.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.2, 'rgba(255,255,255,0.5)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  sg.fillStyle = rg; sg.fillRect(0, 0, 128, 128); sg.fillStyle = '#fff'; sg.fillRect(62, 0, 4, 128); sg.fillRect(0, 62, 128, 4);
  const stex = new THREE.CanvasTexture(scv);
  const scintille = Array.from({ length: 26 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: stex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: C(rnd() < 0.5 ? '#ffffff' : PALETTE.rosa) }));
    s.position.set((rnd() - 0.5) * 1900, (rnd() - 0.5) * 1000, -100 - rnd() * 600); scene.add(s); return { s, ph: rnd() * 6.28, base: 30 + rnd() * 60 };
  });
  void luci;

  function aggiorna(t) {
    // stella: entra ruotando da piccola, gira lenta, nell'hero giro completo con pop
    const kin = kit.fase(t, -0.2, 1.2, 'back.out');
    const hero = kit.fase(t, 3.5, 4.6, 'power3.inOut');
    const pop = 1 + 0.18 * Math.sin(Math.PI * kit.fase(t, 3.6, 4.3, 'sine.inOut'));
    stella.scale.setScalar(Math.max(0.001, kin) * pop);
    stella.rotation.set(0.25 * Math.sin(t * 0.8), (1 - kin) * -2.5 + t * 0.45 + Math.PI * 2 * hero, 0.1 * Math.sin(t * 0.6));
    stella.position.y = 12 * Math.sin(t * 1.3);
    // anelli: orbite inclinate a velocità diverse
    anelli.forEach((a, i) => { a.rotation.set(1.1 + i * 0.35 + 0.2 * Math.sin(t * 0.5 + i), t * (0.35 + i * 0.15), i * 0.8); a.scale.setScalar(kit.fase(t, 0.2 + i * 0.15, 1.2 + i * 0.15, 'expo.out')); });
    // bolle: salgono e ondeggiano; nell'hero scoppiano (scala → 0) e rinascono dopo
    bolle.forEach((b, i) => {
      const sc = kit.fase(t, 3.75 + i * 0.03, 3.95 + i * 0.03, 'power2.in'), ri = kit.fase(t, 5.0 + i * 0.08, 5.8 + i * 0.08, 'back.out');
      const vita = (1 - sc) + ri * sc;
      b.m.scale.setScalar(Math.max(0.001, b.s * vita * kit.fase(t, -0.4 + i * 0.07, 0.6 + i * 0.07, 'back.out')));
      b.m.position.set(b.base.x + 30 * Math.sin(t * b.v + b.ph), b.base.y + 40 * Math.sin(t * 0.7 * b.v + b.ph) + 25 * t, b.base.z);
    });
    // scintille: brillano a impulsi; esplosione nell'hero
    const esp = Math.exp(-Math.pow((t - 3.95) / 0.35, 2));
    scintille.forEach((s, i) => { const k = 0.5 + 0.5 * Math.sin(t * 3 + s.ph); s.s.scale.setScalar(s.base * (0.4 + 0.8 * k) + 120 * esp); s.s.material.opacity = 0.35 + 0.65 * k; });
    wire.rotation.set(t * 0.3, t * 0.5, 0); wire.position.y = 230 + 20 * Math.sin(t);
    cd.rotation.set(1.2 + 0.2 * Math.sin(t * 0.7), 0, t * 1.4); cd.position.y = -250 + 15 * Math.sin(t * 1.1);
    // camera: avvicinamento; nell'hero passa dentro l'anello più grande
    const kd = kit.fase(t, 0, D, 'sine.inOut');
    const z = kit.mix(2300, 1900, kd) - 700 * Math.sin(Math.PI * hero);
    kit.guarda(studio, [kit.mix(-120, 120, kd), kit.mix(60, -40, kd), z], [0, 0, 0], kit.mix(-3, 3, kd));
  }
  return { studio, aggiorna };
}
