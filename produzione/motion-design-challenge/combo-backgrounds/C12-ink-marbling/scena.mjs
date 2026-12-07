// C12 · Ink Marbling × Liquid Motion (GLSL). Marmorizzazione vera: ogni goccia d'inchiostro spinge radialmente il
// pattern esistente (p' = c + (p-c)·√(1 + r²/|p-c|²)), i pettini lo trascinano in onde, un vortice lo torce.
// Lo shader applica le operazioni all'inverso, dalla più recente alla più vecchia, fino al fondo a bande.
// Principale: il «fiore» di gocce concentriche al centro. Secondari: gocce minori, tre passate di pettine, vortice,
// pagliuzze d'oro, carta, vignetta. Hero: due passate di pettine incrociate e il vortice formano il motivo a «piuma».
export const PALETTE = { indaco: '#1d2d6b', ocra: '#e3a23b', cremisi: '#c4283f', crema: '#f4ead6', teal: '#167a7a', notte: '#0b1230', oro: '#f2c45a' };

const FRAG = /* glsl */`
precision highp float;
uniform vec2 uRis; uniform float uT;
uniform vec4 uGocce[12];   // x, y, raggio, indice colore
uniform vec4 uPettini[3];  // ampiezza (con segno), passo, verticale(1)/orizzontale(0), fase
uniform vec3 uVortice;     // forza, raggio, -
uniform vec3 c0, c1, c2, c3, c4, cO;
varying vec2 vUv;
vec3 pal(float i){ i = mod(i, 5.0); if (i < 0.5) return c0; if (i < 1.5) return c1; if (i < 2.5) return c2; if (i < 3.5) return c3; return c4; }
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  vec2 p = (vUv - 0.5) * vec2(uRis.x / uRis.y, 1.0);
  float idx = -1.0;
  // ordine cronologico: gocce 0-5, pettine 0, gocce 6-8, pettine 1, pettine 2, vortice, gocce 9-11. Inverso: dall'ultimo.
  for (int i = 11; i >= 9; i--){ vec4 G = uGocce[i]; if (G.z > 0.0 && idx < 0.0){ vec2 d = p - G.xy; float L = length(d); if (L < G.z) idx = G.w; else p = G.xy + d * sqrt(1.0 - G.z * G.z / (L * L)); } }
  if (idx < 0.0){
    // vortice (inverso: rotazione opposta che decresce col raggio)
    float r = length(p); float a = -uVortice.x * exp(-r * r / (uVortice.y * uVortice.y));
    p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
    for (int k = 2; k >= 1; k--){ vec4 P = uPettini[k]; if (abs(P.x) > 0.0){ if (P.z > 0.5) p.x -= P.x * pow(abs(sin(p.y / P.y * 3.14159 + P.w)), 4.0); else p.y -= P.x * pow(abs(sin(p.x / P.y * 3.14159 + P.w)), 4.0); } }
    for (int i = 8; i >= 6; i--){ vec4 G = uGocce[i]; if (G.z > 0.0 && idx < 0.0){ vec2 d = p - G.xy; float L = length(d); if (L < G.z) idx = G.w; else p = G.xy + d * sqrt(1.0 - G.z * G.z / (L * L)); } }
  }
  if (idx < 0.0){
    vec4 P = uPettini[0]; if (abs(P.x) > 0.0){ p.x -= P.x * pow(abs(sin(p.y / P.y * 3.14159 + P.w)), 4.0); }
    for (int i = 5; i >= 0; i--){ vec4 G = uGocce[i]; if (G.z > 0.0 && idx < 0.0){ vec2 d = p - G.xy; float L = length(d); if (L < G.z) idx = G.w; else p = G.xy + d * sqrt(1.0 - G.z * G.z / (L * L)); } }
  }
  vec3 col;
  if (idx >= 0.0) col = pal(idx);
  else { float b = floor(p.y * 7.0 + 0.3 * sin(p.x * 3.0)); col = mix(pal(b), cO * 0.2 + pal(b + 2.0) * 0.8, 0.25); }   // fondo a bande d'inchiostro
  // pagliuzze d'oro sospese
  vec2 g = floor(gl_FragCoord.xy / 3.0); float s = step(0.9965, h12(g + floor(uT * 0.5)));
  col = mix(col, cO, s * 0.9);
  // carta e vignetta
  col *= 0.94 + 0.06 * h12(floor(gl_FragCoord.xy * 0.5));
  col *= mix(0.72, 1.0, smoothstep(1.2, 0.4, length((vUv - 0.5) * vec2(1.6, 1.0))));
  gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
}`;

export default async function costruisci({ D, w, h, canvas, kit, THREE }) {
  const studio = kit.creaStudio(canvas, { w, h, sfondo: PALETTE.notte, alone: 0 });
  studio.renderer.toneMapping = THREE.NoToneMapping;
  const C = (x) => new THREE.Color(x);
  const gocce = Array.from({ length: 12 }, () => new THREE.Vector4()), pettini = Array.from({ length: 3 }, () => new THREE.Vector4());
  const U = { uRis: { value: new THREE.Vector2(w, h) }, uT: { value: 0 }, uGocce: { value: gocce }, uPettini: { value: pettini }, uVortice: { value: new THREE.Vector3() },
    c0: { value: C(PALETTE.indaco) }, c1: { value: C(PALETTE.ocra) }, c2: { value: C(PALETTE.cremisi) }, c3: { value: C(PALETTE.crema) }, c4: { value: C(PALETTE.teal) }, cO: { value: C(PALETTE.oro) } };
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, fragmentShader: FRAG, depthTest: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }' }));
  q.frustumCulled = false; studio.scene.add(q);
  // gocce: [x, y, raggio finale, colore, istante]
  const G = [
    [0, 0, 0.34, 2, -0.6], [0, 0, 0.25, 3, -0.3], [0, 0, 0.17, 1, 0.0], [0, 0, 0.09, 0, 0.3],     // fiore centrale
    [-0.62, 0.2, 0.16, 4, 0.5], [0.6, -0.18, 0.14, 1, 0.75],
    [-0.35, -0.3, 0.1, 3, 2.5], [0.38, 0.3, 0.11, 2, 2.75], [0.05, -0.05, 0.07, 3, 3.0],
    [0, 0, 0.12, 2, 5.0], [0, 0, 0.07, 3, 5.3], [0, 0, 0.035, 0, 5.6],
  ];
  function aggiorna(t) {
    U.uT.value = t;
    G.forEach((g, i) => { const k = kit.fase(t, g[4], g[4] + 0.7, 'expo.out'); gocce[i].set(g[0], g[1], g[2] * k, g[3]); });
    // pettini: passata orizzontale (sviluppo), due passate incrociate (hero)
    pettini[0].set(0.09 * kit.fase(t, 1.5, 2.4, 'power2.inOut'), 0.12, 1, 0.0);
    pettini[1].set(-0.11 * kit.fase(t, 3.4, 4.1, 'power2.inOut'), 0.09, 0, 0.6);
    pettini[2].set(0.08 * kit.fase(t, 3.8, 4.5, 'power2.inOut'), 0.07, 1, 1.3);
    U.uVortice.value.set(2.2 * kit.fase(t, 4.1, 5.2, 'power2.inOut') + 0.25 * kit.fase(t, 5.2, D, 'sine.inOut'), 0.42, 0);
  }
  return { studio, aggiorna };
}
