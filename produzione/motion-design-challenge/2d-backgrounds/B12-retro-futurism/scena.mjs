// B12 · Retro Futurism (GLSL). Griglia prospettica calcolata con un ray-cast esatto su y = -h + b·x²
// (b = 0 piano, b > 0 half-pipe: deformazione prospettica), sole a bande che si allargano verso il basso,
// montagne con filo neon, cielo stellato, VHS (sbavatura cromatica, scanline, banda di tracking).
// Hero: la griglia si piega in tunnel, la velocità sale e un disco eclissa il sole lasciando la corona.
export const PALETTE = { viola: '#2a0b4f', viola2: '#5a1a8c', rosa: '#ff3fa4', arancio: '#ff8a1f', giallo: '#ffd23f', blu: '#2d5bff', ciano: '#2ee6ff' };

const FRAG = /* glsl */`
precision highp float;
uniform vec2 uRis; uniform float uT, uScroll, uBend, uGriglia, uSole, uEclissi, uVhs, uMont, uTrack;
uniform vec3 cV, cV2, cR, cA, cG, cB, cC;
varying vec2 vUv;
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float lineaAA(float v, float spess){ float d = abs(fract(v + 0.5) - 0.5); float w = fwidth(v) * 1.2; return 1.0 - smoothstep(spess, spess + w, d); }   // d = distanza dall'intero più vicino
vec3 pavimento(vec2 p, float oriz){
  // calcolato sempre (fuori dai rami): fwidth vuole un flusso uniforme tra pixel vicini
  vec3 d = normalize(vec3(p.x, min(p.y - oriz, -1e-3), 1.25));
  float H = 0.22, b = uBend;
  float A = b * d.x * d.x, Bq = -d.y;
  float t = A < 1e-6 ? -H / d.y : (-Bq + sqrt(Bq * Bq + 4.0 * A * H)) / (2.0 * A);
  vec3 q = d * t;
  float gx = q.x * 4.0 + 0.5, gz = q.z * 4.0 + uScroll * 1.8;
  float g = max(lineaAA(gx, 0.022), lineaAA(gz, 0.022));
  float dist = t;
  float riv = 1.0 - smoothstep(uGriglia * 14.0, uGriglia * 14.0 + 1.5, dist);   // si disegna dalla camera verso l'orizzonte
  vec3 neon = mix(cR, cC, smoothstep(-1.0, 1.0, q.x * 0.6));
  float neb = exp(-dist * 0.16);
  vec3 col = mix(cV * 0.18, cV2 * 0.25, exp(-dist * 0.5));
  col += neon * g * neb * 1.5 * riv;
  col = mix(col, cR * 0.45, (1.0 - neb) * 0.85);
  return col;
}
vec3 cielo(vec2 p, float oriz){
  float k = clamp((p.y - oriz) / 0.55, 0.0, 1.0);
  vec3 col = mix(mix(cR * 0.55, cV2, smoothstep(0.0, 0.35, k)), cV * 0.6, smoothstep(0.35, 1.0, k));
  vec2 sg = floor(p * 160.0);
  float st = step(0.996, h12(sg)) * smoothstep(0.1, 0.5, k);
  col += st * (0.5 + 0.5 * sin(uT * 3.0 + h12(sg + 3.0) * 6.28)) * 0.9;
  vec2 sc = vec2(0.0, oriz + 0.04 + 0.2 * uSole);
  float r = length(p - sc), R = 0.27;
  vec2 ec = sc + vec2(mix(-0.6, 0.6, uEclissi), 0.02);
  float y = (p.y - sc.y) / R;
  vec3 sole = mix(cR, cG, smoothstep(-0.9, 0.9, y));
  float banda = y < 0.15 ? step(fract((y - uT * 0.12) * 7.0), mix(0.05, 0.55, clamp(-y, 0.0, 1.0))) : 0.0;
  float sol = (1.0 - banda) * smoothstep(R * 0.96, R * 0.98, length(p - ec)) * smoothstep(R, R - 0.004, r);
  col = mix(col, sole * 1.25, sol);
  float corona = exp(-pow((length(p - ec) - 0.27) / 0.012, 2.0)) * (1.0 - abs(uEclissi - 0.5) * 2.0);
  col += cG * corona * 1.6 + cR * exp(-max(r - R, 0.0) * 9.0) * 0.35 * uSole;
  float m1 = oriz + 0.07 * uMont * (0.6 + 0.4 * sin(p.x * 5.0 + 1.0)) * (0.5 + 0.5 * abs(sin(p.x * 11.0 + 2.0)));
  float m2 = oriz + 0.11 * uMont * (0.5 + 0.5 * abs(sin(p.x * 3.3 - 0.7))) * smoothstep(0.15, 0.6, abs(p.x));
  col = mix(col, cV * 0.8, 0.9 * step(p.y, m2));
  col = mix(col, cV * 0.45, step(p.y, m1));
  col += cC * exp(-abs(p.y - m1) * 900.0) * 0.8 * uMont + cR * exp(-abs(p.y - m2) * 700.0) * 0.5 * uMont;
  return col;
}
vec3 scena(vec2 p){
  float oriz = -0.02;
  vec3 pv = pavimento(p, oriz), cl = cielo(p, oriz);
  return mix(pv, cl, smoothstep(oriz - 0.0015, oriz + 0.0015, p.y));
}
void main(){
  vec2 p = (vUv - 0.5) * vec2(uRis.x / uRis.y, 1.0);
  // VHS: tremolio di riga e banda di tracking
  float riga = floor(vUv.y * uRis.y);
  float jit = (h12(vec2(riga, floor(uT * 60.0))) - 0.5) * 0.0025 * uVhs;
  float banda = exp(-pow((vUv.y - fract(0.85 - uT * 0.11)) / 0.02, 2.0));
  jit += banda * 0.012 * uVhs + uTrack * (h12(vec2(riga * 0.1, floor(uT * 60.0))) - 0.5) * 0.06;
  vec2 o = vec2(0.0025 * uVhs, 0.0);
  vec3 col = vec3(scena(p + vec2(jit, 0.0) + o).r, scena(p + vec2(jit, 0.0)).g, scena(p + vec2(jit, 0.0) - o).b);
  col *= 1.0 - 0.18 * uVhs * (0.5 + 0.5 * sin(vUv.y * uRis.y * 3.14159));
  col += banda * 0.08 * uVhs;
  col += (h12(gl_FragCoord.xy + floor(uT * 60.0) * 13.0) - 0.5) * 0.05 * uVhs;
  col *= smoothstep(1.3, 0.45, length(p * vec2(0.85, 1.1)));
  gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0);
}`;

export default async function costruisci({ D, w, h, canvas, kit, THREE }) {
  const studio = kit.creaStudio(canvas, { w, h, sfondo: PALETTE.viola, alone: 0 });
  studio.renderer.toneMapping = THREE.NoToneMapping;
  const C = (x) => new THREE.Color(x);
  const U = { uRis: { value: new THREE.Vector2(w, h) }, uT: { value: 0 }, uScroll: { value: 0 }, uBend: { value: 0 }, uGriglia: { value: 0 }, uSole: { value: 0 }, uEclissi: { value: 0 },
    uVhs: { value: 1 }, uMont: { value: 0 }, uTrack: { value: 0 },
    cV: { value: C(PALETTE.viola) }, cV2: { value: C(PALETTE.viola2) }, cR: { value: C(PALETTE.rosa) }, cA: { value: C(PALETTE.arancio) }, cG: { value: C(PALETTE.giallo) }, cB: { value: C(PALETTE.blu) }, cC: { value: C(PALETTE.ciano) } };
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, fragmentShader: FRAG, depthTest: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }' }));
  q.frustumCulled = false; studio.scene.add(q);
  // scorrimento = integrale della velocità (chiavi di posizione con easing)
  const Z = [{ t: 0, v: 0 }, { t: 3.4, v: 4.2, e: 'linear' }, { t: 5.0, v: 12.5, e: 'power2.inOut' }, { t: D, v: 15.2, e: 'power3.out' }];
  function aggiorna(t) {
    U.uT.value = t;
    U.uScroll.value = kit.chiavi(t, Z);
    U.uGriglia.value = kit.mix(0.35, 1, kit.fase(t, 0, 1.3, 'power3.out'));
    U.uSole.value = kit.mix(0.3, 1, kit.fase(t, 0, 2.2, 'power2.out'));
    U.uMont.value = kit.fase(t, 0.5, 1.6, 'power3.out');
    U.uBend.value = 5.5 * kit.fase(t, 3.4, 4.3, 'expo.inOut') * (1 - kit.fase(t, 5.1, 6.2, 'back.out'));
    U.uEclissi.value = kit.fase(t, 3.7, 5.3, 'sine.inOut');
    U.uTrack.value = Math.exp(-Math.pow((t - 3.42) / 0.05, 2)) + Math.exp(-Math.pow((t - 6.75) / 0.05, 2)) * 0.7;
    U.uVhs.value = 1;
  }
  return { studio, aggiorna };
}
