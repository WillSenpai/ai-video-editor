// C10 · Comic Pop Art × 3D Typography (Three.js). «BOOM!» estrusa lettera per lettera con shading a fumetto (toon a 3
// toni) e contorno nero spesso (inverted hull spinto lungo le normali). Secondari: stella esplosiva 3D, «POW» e «ZAP»
// che fluttuano, fondale a retino con raggi (shader), cornice della vignetta, linee cinetiche. Hero: le lettere esplodono
// verso la camera ruotando, la stella si gonfia e il retino lampeggia; poi tutto si ricompone con back.out.
export const PALETTE = { giallo: '#ffd60a', rosso: '#ff2e2e', blu: '#1f6bff', ciano: '#3fd6ff', nero: '#111111', carta: '#fff6dc', magenta: '#ff3fa4' };

const SFONDO = /* glsl */`
precision highp float;
uniform vec2 uRis; uniform float uT, uFlash, uRaggi; uniform vec3 cG, cR, cC, cN;
varying vec2 vUv;
void main(){
  vec2 p = (vUv - 0.5) * vec2(uRis.x / uRis.y, 1.0);
  float a = atan(p.y, p.x), r = length(p);
  float raggi = step(0.5, fract(a / 6.2831853 * 18.0 + uT * 0.05 * uRaggi));
  vec3 col = mix(cG, cR, raggi * 0.85);
  // retino: punti che crescono verso il centro
  vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / 16.0;
  float d = length(fract(g) - 0.5);
  float rr = mix(0.38, 0.08, smoothstep(0.0, 0.9, r)) + 0.12 * uFlash;
  col = mix(col, mix(cC, cN, 0.15), (1.0 - smoothstep(rr - 0.04, rr + 0.04, d)) * 0.55);
  // linee cinetiche
  col = mix(col, cN, smoothstep(0.985, 1.0, sin(a * 70.0 + 3.0)) * smoothstep(0.35, 0.7, r) * 0.8);
  col = mix(col, vec3(1.0), uFlash * 0.35);
  // cornice della vignetta
  vec2 q = abs(vUv - 0.5);
  float bordo = step(0.5 - 0.012, max(q.x * 1.0, q.y * 1.0 + 0.0));
  col = mix(col, cN, bordo);
  gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
}`;

export default async function costruisci({ D, w, h, canvas, kit, THREE }) {
  const studio = kit.creaStudio(canvas, { w, h, sfondo: PALETTE.giallo, alone: 0, fov: 30 });
  const { scene, camera, renderer } = studio;
  renderer.toneMapping = THREE.NoToneMapping;
  camera.near = 10; camera.far = 20000; camera.updateProjectionMatrix();
  const C = (x) => new THREE.Color(x);
  const U = { uRis: { value: new THREE.Vector2(w, h) }, uT: { value: 0 }, uFlash: { value: 0 }, uRaggi: { value: 1 }, cG: { value: C(PALETTE.giallo) }, cR: { value: C(PALETTE.rosso) }, cC: { value: C(PALETTE.ciano) }, cN: { value: C(PALETTE.nero) } };
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, fragmentShader: SFONDO, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }' }));
  fondo.frustumCulled = false; fondo.renderOrder = -10; scene.add(fondo);
  // toon a 3 toni + luce
  const gm = new Uint8Array([90, 170, 255]); const gtex = new THREE.DataTexture(gm, 3, 1, THREE.RedFormat); gtex.minFilter = gtex.magFilter = THREE.NearestFilter; gtex.needsUpdate = true;
  const toon = (c) => new THREE.MeshToonMaterial({ color: C(c), gradientMap: gtex });
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const dl = new THREE.DirectionalLight(0xffffff, 2.4); dl.position.set(-600, 900, 1200); scene.add(dl);
  // contorno: inverted hull spinto lungo le normali
  const contorno = (geo, spess) => { const m = new THREE.MeshBasicMaterial({ color: C(PALETTE.nero), side: THREE.BackSide });
    m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${spess.toFixed(1)};`); };
    return new THREE.Mesh(geo, m); };
  const font = await kit.caricaFont('./lib/fonts/archivo-black.typeface.json');
  const T = kit.testo3d(font, 'BOOM!', { dimensione: 300, spessore: 110, smusso: 10, faccia: toon(PALETTE.giallo), fianco: toon(PALETTE.rosso), spaziatura: 8, ombre: false });
  T.lettere.forEach((l) => { l.mesh.geometry.computeVertexNormals(); const o = contorno(l.mesh.geometry, 7); l.perno.add(o); });
  scene.add(T.gruppo);
  // stella esplosiva 3D
  const sh = new THREE.Shape(); const N = 14;
  for (let i = 0; i <= N * 2; i++) { const a = (i / (N * 2)) * Math.PI * 2, r = i % 2 ? 330 : 560 + (i % 4 === 0 ? 60 : 0); const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.72; i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  const sg = new THREE.ExtrudeGeometry(sh, { depth: 40, bevelEnabled: true, bevelSize: 6, bevelThickness: 6, bevelSegments: 2 }); sg.center();
  const stella = new THREE.Group(); const sm = new THREE.Mesh(sg, toon(PALETTE.carta)); stella.add(sm); stella.add(contorno(sg, 9)); stella.position.z = -260; scene.add(stella);
  // parole secondarie
  const piccola = (s, c1, c2, x, y, rz) => { const p = kit.testo3d(font, s, { dimensione: 110, spessore: 40, smusso: 5, faccia: toon(c1), fianco: toon(c2), ombre: false });
    p.lettere.forEach((l) => { l.mesh.geometry.computeVertexNormals(); l.perno.add(contorno(l.mesh.geometry, 5)); }); p.gruppo.position.set(x, y, -100); p.gruppo.rotation.z = rz; scene.add(p.gruppo); return p; };
  const pow = piccola('POW', PALETTE.ciano, PALETTE.blu, -720, 330, 0.18), zap = piccola('ZAP', PALETTE.magenta, PALETTE.nero, 740, -340, -0.15);
  // punti esclamativi volanti
  const esc = Array.from({ length: 6 }, (_, i) => { const p = kit.testo3d(font, '!', { dimensione: 90, spessore: 30, smusso: 4, faccia: toon(i % 2 ? PALETTE.blu : PALETTE.rosso), fianco: toon(PALETTE.nero), ombre: false });
    p.lettere.forEach((l) => { l.mesh.geometry.computeVertexNormals(); l.perno.add(contorno(l.mesh.geometry, 4)); }); scene.add(p.gruppo); return { g: p.gruppo, a: (i / 6) * Math.PI * 2, r: 640 + (i % 3) * 60 }; });
  const rnd = kit.casuale(10);
  const dir = T.lettere.map(() => new THREE.Vector3((rnd() - 0.5) * 2, (rnd() - 0.5) * 1.4, 0.6 + rnd()).normalize());

  function aggiorna(t) {
    U.uT.value = t;
    const esp = kit.fase(t, 3.5, 4.05, 'expo.out') * (1 - kit.fase(t, 4.6, 5.5, 'back.out'));
    U.uFlash.value = Math.exp(-Math.pow((t - 3.55) / 0.12, 2));
    // lettere: cadono una per una con squash, poi oscillano; esplosione verso la camera nell'hero
    T.lettere.forEach((l, i) => {
      const t0 = -0.35 + i * 0.13;
      const k = kit.fase(t, t0, t0 + 0.45, 'back.out');
      const atterra = kit.fase(t, t0 + 0.3, t0 + 0.6);
      const sq = 0.25 * Math.sin(Math.PI * atterra) * (1 - atterra * 0.3);
      const d = dir[i];
      l.perno.position.set(l.x + d.x * 700 * esp, -T.altezza / 2 + (1 - k) * 900 + d.y * 500 * esp + 18 * Math.sin(t * 2.4 + i), d.z * 900 * esp);
      l.perno.scale.set(1 + sq * 0.6, Math.max(0.001, k) * (1 - sq), 1 + sq * 0.6);
      l.perno.rotation.set(d.y * 2.2 * esp, d.x * 2.6 * esp + 0.12 * Math.sin(t * 1.7 + i), -0.06 * Math.sin(t * 2 + i) + d.x * esp);
    });
    T.gruppo.rotation.set(0.08 * Math.sin(t * 0.7), -0.25 + 0.35 * kit.fase(t, 0, D, 'sine.inOut'), 0.04);
    const ks = kit.fase(t, 0.2, 0.8, 'back.out');
    stella.scale.setScalar(Math.max(0.001, ks * (1 + 0.35 * esp + 0.03 * Math.sin(t * 5))));
    stella.rotation.z = t * 0.12 + 0.4 * esp;
    pow.gruppo.scale.setScalar(Math.max(0.001, kit.fase(t, 0.9, 1.3, 'back.out'))); pow.gruppo.position.y = 330 + 14 * Math.sin(t * 2);
    zap.gruppo.scale.setScalar(Math.max(0.001, kit.fase(t, 1.2, 1.6, 'back.out'))); zap.gruppo.position.y = -340 + 14 * Math.cos(t * 2.2);
    pow.gruppo.rotation.y = 0.3 * Math.sin(t * 1.3); zap.gruppo.rotation.y = -0.3 * Math.sin(t * 1.1);
    esc.forEach((e, i) => { const a = e.a + t * 0.5; const k = kit.fase(t, 1.6 + i * 0.1, 2.0 + i * 0.1, 'back.out');
      e.g.position.set(Math.cos(a) * e.r * 1.3, Math.sin(a) * e.r * 0.62, -150); e.g.rotation.z = a + Math.PI / 2; e.g.scale.setScalar(Math.max(0.001, k * (1 + 0.6 * esp))); });
    const kd = kit.fase(t, 0, D, 'sine.inOut');
    kit.guarda(studio, [kit.mix(-200, 200, kd), kit.mix(80, -40, kd), kit.mix(2300, 2050, kd) + 250 * esp], [0, 0, 0], kit.mix(-4, 3, kd));
  }
  return { studio, aggiorna };
}
