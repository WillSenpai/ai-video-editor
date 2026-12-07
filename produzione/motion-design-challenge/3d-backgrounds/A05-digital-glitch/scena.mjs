// A05 · Digital Glitch Dimension: monolite di voxel (InstancedMesh) reso in un render target e poi passato in uno
// shader di post: spostamento a bande, separazione RGB, «pixel sort» (strisciata del massimo di luminanza), scanline,
// blocchi digitali. Glitch su una griglia ritmica; nell'hero il monolite si frammenta e poi si ricostruisce.
export const PALETTE = { rosso: '#ff2a3d', verde: '#b6ff2e', blu: '#2440ff', viola: '#8a2bff', fondo: '#06050a' };

const POST = /* glsl */`
uniform sampler2D tScena; uniform vec2 uRis; uniform float uT, uG, uSort, uSeme, uScan;
uniform vec3 cR, cV, cB, cP;
varying vec2 vUv;
float h1(float x){ return fract(sin(x * 127.1 + uSeme * 311.7) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeme * 74.7) * 43758.5453); }
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
void main(){
  vec2 uv = vUv;
  // bande orizzontali di altezza variabile: alcune scorrono di lato
  float nb = 18.0 + 30.0 * h1(1.0);
  float banda = floor(uv.y * nb + h1(2.0) * 3.0);
  float sel = step(1.0 - uG * 0.55, h1(banda));
  uv.x += sel * (h1(banda + 9.0) - 0.5) * 0.18 * uG;
  // blocchi digitali (macroblocchi spostati in verticale)
  vec2 blk = floor(uv * vec2(32.0, 18.0));
  float bsel = step(1.0 - uG * 0.18, h2(blk));
  uv.y += bsel * (h2(blk + 3.0) - 0.5) * 0.06;
  // separazione RGB proporzionale al glitch, più forte ai bordi
  vec2 off = vec2(0.004 + 0.02 * uG, 0.0) * (0.6 + length(vUv - 0.5));
  vec3 col = vec3(texture2D(tScena, uv + off).r, texture2D(tScena, uv).g, texture2D(tScena, uv - off).b);
  // pixel sort: nelle colonne selezionate i pixel chiari colano verso il basso (massimo lungo la colonna)
  float colonna = floor(vUv.x * 240.0);
  if (uSort > 0.0 && h1(colonna * 0.37 + floor(uT * 60.0)) < uSort){
    float L = 0.22 * uSort * (0.4 + h1(colonna));
    vec3 m = col;
    for (int i = 1; i <= 14; i++){
      vec3 c = texture2D(tScena, uv + vec2(0.0, float(i) / 14.0 * L)).rgb;
      if (lum(c) > lum(m) && lum(c) > 0.35) m = mix(m, c, 0.85);
    }
    col = m;
  }
  // blocchi tinti in palette nei picchi
  float tinta = step(1.0 - uG * 0.06, h2(blk + 17.0));
  vec3 pal = h2(blk) < 0.25 ? cR : h2(blk) < 0.5 ? cV : h2(blk) < 0.75 ? cB : cP;
  col = mix(col, pal * (0.6 + lum(col)), tinta * 0.85);
  // scanline e barra che scorre
  col *= 1.0 - uScan * (0.5 + 0.5 * sin(vUv.y * uRis.y * 3.14159)) * 0.35;
  col += exp(-pow((fract(vUv.y - uT * 0.23) - 0.5) / 0.03, 2.0)) * 0.04;
  col += (h2(vUv * uRis + floor(uT * 60.0)) - 0.5) * (0.03 + 0.08 * uG);
  float vig = smoothstep(1.1, 0.35, length((vUv - 0.5) * vec2(1.6, 1.0)));
  col *= mix(0.6, 1.0, vig);
  gl_FragColor = vec4(col, 1.0);
}`;

export default async function costruisci({ D, w, h, canvas, kit, THREE }) {
  const studio = kit.creaStudio(canvas, { w, h, sfondo: PALETTE.fondo, alone: 0, fov: 30, nebbia: { colore: PALETTE.fondo, vicino: 2200, lontano: 7500 }, ambiente: 1.6 });
  const { scene, camera, renderer } = studio;
  camera.far = 12000; camera.updateProjectionMatrix();
  const rnd = kit.casuale(5);
  const C = (x) => new THREE.Color(x);

  // ── monolite di voxel
  const NX = 9, NY = 21, NZ = 4, S = 44, G = 3;
  const celle = [];
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) {
    const restringe = y > NY - 5 ? (y - (NY - 5)) * 0.9 : 0;                   // cima rastremata
    if (Math.abs(x - (NX - 1) / 2) > (NX - 1) / 2 - restringe) continue;
    if (rnd() < 0.07) continue;                                                 // vuoti sparsi: silhouette viva
    celle.push({ x, y, z, accento: rnd() < 0.09 });
  }
  const geo = new THREE.BoxGeometry(S, S, S);
  const scuro = new THREE.MeshPhysicalMaterial({ color: 0x4a4458, metalness: 0.7, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const luce = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const nScuri = celle.filter((c) => !c.accento).length, nLuce = celle.length - nScuri;
  const imS = new THREE.InstancedMesh(geo, scuro, nScuri), imL = new THREE.InstancedMesh(geo, luce, nLuce);
  scene.add(imS, imL);
  const pal = [PALETTE.rosso, PALETTE.verde, PALETTE.blu, PALETTE.viola].map(C);
  let iL = 0;
  celle.forEach((c) => {
    c.base = new THREE.Vector3((c.x - (NX - 1) / 2) * (S + G), (c.y - (NY - 1) / 2) * (S + G) + 40, (c.z - (NZ - 1) / 2) * (S + G));
    c.dir = c.base.clone().add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(260)).normalize();
    c.dist = 260 + rnd() * 900; c.rit = rnd() * 0.35; c.giro = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(6);
    c.riga = Math.floor(c.y / 2);
    if (c.accento) { imL.setColorAt(iL, pal[Math.floor(rnd() * 4)].clone().multiplyScalar(1.6)); c.idx = iL++; }
  });
  let iS = 0; celle.forEach((c) => { if (!c.accento) c.idx = iS++; });
  // pavimento a griglia
  const grid = new THREE.GridHelper(9000, 90, C(PALETTE.viola), C('#3a2a66'));
  grid.position.y = -(NY / 2) * (S + G) - 40; grid.material.transparent = true; grid.material.opacity = 0.9; scene.add(grid);
  // fondale: lame di luce verticali in palette (profondità) e alone; pulsano con i glitch
  const lame = [];
  for (let k = 0; k < 22; k++) {
    const hgt = 900 + rnd() * 1900, larg = 18 + rnd() * 70;
    const m = new THREE.MeshBasicMaterial({ color: pal[k % 4].clone().multiplyScalar(0.9), transparent: true, opacity: 0.55, toneMapped: false, fog: false });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(larg, hgt), m);
    pl.position.set((k - 10.5) * 230 + (rnd() - 0.5) * 120, -200 + hgt / 2 - 600, -2600 - rnd() * 900);
    scene.add(pl); lame.push({ pl, m, ph: rnd() * 6.28, base: 0.25 + rnd() * 0.4 });
  }
  const cvA = document.createElement('canvas'); cvA.width = cvA.height = 256;
  const gA = cvA.getContext('2d'), grA = gA.createRadialGradient(128, 128, 0, 128, 128, 128);
  grA.addColorStop(0, 'rgba(255,255,255,1)'); grA.addColorStop(1, 'rgba(255,255,255,0)'); gA.fillStyle = grA; gA.fillRect(0, 0, 256, 256);
  const aloneM = new THREE.MeshBasicMaterial({ color: C(PALETTE.viola), map: new THREE.CanvasTexture(cvA), transparent: true, opacity: 0.35, toneMapped: false, fog: false, depthWrite: false });   // alone morbido
  const alone = new THREE.Mesh(new THREE.CircleGeometry(1500, 64), aloneM); alone.position.set(0, 200, -3800); scene.add(alone);
  const rimL = new THREE.DirectionalLight(C(PALETTE.verde), 3.2); rimL.position.set(-600, 300, -500); scene.add(rimL);
  const rimR = new THREE.DirectionalLight(C(PALETTE.rosso), 3.6); rimR.position.set(700, 200, -300); scene.add(rimR);
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(200, 500, 900); scene.add(key);

  // ── post
  const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType });
  const U = { tScena: { value: rt.texture }, uRis: { value: new THREE.Vector2(w, h) }, uT: { value: 0 }, uG: { value: 0 }, uSort: { value: 0 }, uSeme: { value: 0 }, uScan: { value: 0.4 },
    cR: { value: pal[0] }, cV: { value: pal[1] }, cB: { value: pal[2] }, cP: { value: pal[3] } };
  const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, fragmentShader: POST,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }' })));
  studio.disegna = () => { renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(postScene, postCam); };

  // griglia ritmica dei glitch: [istante, durata, intensità]
  const BATTITI = [[0.5, 0.12, 0.5], [1.22, 0.08, 0.35], [1.62, 0.14, 0.6], [2.3, 0.07, 0.4], [2.72, 0.16, 0.7], [3.18, 0.1, 0.55]];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  function aggiorna(t) {
    let g = 0;
    for (const [t0, d, k] of BATTITI) g = Math.max(g, k * Math.exp(-Math.pow((t - t0) / (d * 0.5), 2)));
    const fram = kit.fase(t, 3.55, 4.35, 'expo.out') * (1 - kit.fase(t, 4.75, 6.0, 'power3.inOut'));   // frammentazione → ricostruzione
    g = Math.max(g, 0.85 * kit.fase(t, 3.4, 3.6, 'power2.in') * (1 - kit.fase(t, 4.6, 6.1, 'power2.out')));
    g = Math.max(g, 0.3 * Math.exp(-Math.pow((t - 6.55) / 0.05, 2)));                                  // ultimo guizzo
    U.uT.value = t; U.uG.value = g;
    lame.forEach((l) => { l.m.opacity = l.base * (0.6 + 0.4 * Math.sin(t * 1.3 + l.ph)) + 0.5 * g; l.pl.scale.y = 1 + 0.25 * g * Math.sin(l.ph * 7); });
    aloneM.opacity = 0.25 + 0.2 * g; U.uSeme.value = Math.floor(t * 60) * 0.137;
    U.uSort.value = 0.5 * fram + 0.25 * g;
    U.uScan.value = 0.35 + 0.4 * g;
    // voxel: righe che slittano sui battiti, esplosione nell'hero
    celle.forEach((c) => {
      const k = kit.fase(t, 3.55 + c.rit, 4.4 + c.rit, 'expo.out') * (1 - kit.fase(t, 4.75 + c.rit * 0.8, 6.05 + c.rit * 0.5, 'power3.inOut'));
      const slitta = g > 0.3 ? (Math.sin(c.riga * 12.9 + Math.floor(t * 60) * 3.1) > 0.55 ? (Math.sin(c.riga * 7.3) * 90 * g) : 0) : 0;
      p.copy(c.base).addScaledVector(c.dir, c.dist * k); p.x += slitta;
      e.set(c.giro.x * k, c.giro.y * k, c.giro.z * k); q.setFromEuler(e);
      sc.setScalar(1 - 0.35 * k);
      m4.compose(p, q, sc);
      (c.accento ? imL : imS).setMatrixAt(c.idx, m4);
    });
    imS.instanceMatrix.needsUpdate = true; imL.instanceMatrix.needsUpdate = true;
    // camera: orbita lenta con spinta; scossa nei glitch
    const kd = kit.fase(t, 0, D, 'sine.inOut');
    const ang = kit.mix(-0.6, 0.5, kd) + 0.25 * fram;
    const dist = kit.mix(2000, 1600, kd) + 650 * fram;
    const sh = g * 14;
    kit.guarda(studio, [dist * Math.sin(ang) + sh * Math.sin(t * 91), kit.mix(-120, 160, kd) + sh * Math.cos(t * 77), dist * Math.cos(ang)], [0, 120, 0], kit.mix(-2, 2, kd));
  }
  return { studio, aggiorna };
}
