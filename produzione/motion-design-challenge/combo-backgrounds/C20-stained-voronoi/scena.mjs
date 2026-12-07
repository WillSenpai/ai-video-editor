// C20 · Stained Glass × Voronoi generativo (GLSL). Vetrata di celle di Voronoi con piombatura scura, vetro colorato
// con grana e bolle, luce che lo attraversa. Principale: rosone circolare con Voronoi in coordinate polari a simmetria 12.
// Secondari: vetrata a Voronoi libero attorno, archi a sesto acuto che incorniciano, raggi di luce (god rays) sul fondo,
// pulviscolo, piombatura che si «salda» all'inizio, ciclo di colore per cella.
// Hero: il sole passa dietro la vetrata: un'onda di luce radiale accende le celle e il rosone ruota di uno spicchio,
// mentre i semi delle celle si dividono (densità che raddoppia), poi si ricompone.
import { RUMORE } from './lib/glsl.mjs';
export const PALETTE = { piombo: '#14110f', rubino: '#b3122e', cobalto: '#173f9e', smeraldo: '#0f7a4f', ambra: '#e59a1a', viola: '#5b2a86', luce: '#fff2c8' };

const FRAG = /* glsl */`
precision highp float;
uniform vec2 uRis; uniform float uT, uSalda, uOnda, uRuota, uDensita, uLuce, uRaggi;
uniform vec3 c0, c1, c2, c3, c4, cL;
varying vec2 vUv;
${RUMORE}
vec2 h22(vec2 p){ vec3 a = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); a += dot(a, a.yzx + 33.33); return fract((a.xx + a.yz) * a.zy); }
vec3 pal(float i){ i = mod(i, 5.0); if (i < 0.5) return c0; if (i < 1.5) return c1; if (i < 2.5) return c2; if (i < 3.5) return c3; return c4; }
// Voronoi con distanza dal bordo (F2-F1 esatta) e id della cella
vec3 voronoi(vec2 x, float t){
  vec2 n = floor(x), f = fract(x), mg, mr; float md = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 g = vec2(i, j); vec2 o = h22(n + g); o = 0.5 + 0.38 * sin(t * 0.5 + 6.2831 * o); vec2 r = g + o - f; float d = dot(r, r); if (d < md){ md = d; mr = r; mg = g; } }
  md = 8.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++){ vec2 g = mg + vec2(i, j); vec2 o = h22(n + g); o = 0.5 + 0.38 * sin(t * 0.5 + 6.2831 * o); vec2 r = g + o - f; if (dot(mr - r, mr - r) > 0.00001) md = min(md, dot(0.5 * (mr + r), normalize(r - mr))); }
  vec2 id = n + mg; return vec3(md, hash12(id) * 5.0, hash12(id + 7.1));
}
void main(){
  vec2 p = (vUv - 0.5) * vec2(uRis.x / uRis.y, 1.0);
  float r = length(p), a = atan(p.y, p.x);
  // rosone: Voronoi in coordinate polari ripiegate a 12 spicchi
  float R = 0.40;
  float sp = 6.2831853 / 12.0; float aa = mod(a + uRuota, sp); aa = min(aa, sp - aa);
  vec2 pp = vec2(aa * r * 20.0, r * 20.0);   // circa otto anelli di celle nel rosone
  vec3 vR = voronoi(pp * mix(1.0, 1.6, uDensita), 0.0);
  vec3 vF = voronoi(p * mix(7.0, 11.0, uDensita) + vec2(13.0), uT);
  float dentro = 1.0 - smoothstep(R - 0.003, R + 0.003, r);
  vec3 v = mix(vF, vR, dentro);
  // piombatura: larghezza che si «salda» (da larga e scura a sottile), anello del rosone e archi
  float lw = mix(0.5, 0.06, uSalda) * (dentro > 0.5 ? 0.55 : 1.0);
  float piombo = 1.0 - smoothstep(lw * 0.6, lw, v.x);
  piombo = max(piombo, 1.0 - smoothstep(0.006, 0.010, abs(r - R)));
  piombo = max(piombo, 1.0 - smoothstep(0.005, 0.009, abs(r - R * 0.32)));
  // archi a sesto acuto ai lati (due archi per lato)
  for (int k = 0; k < 2; k++){ float s = k == 0 ? -1.0 : 1.0; vec2 q = p - vec2(s * 0.62, -0.05); q.x = abs(q.x);
    float arco = max(length(q - vec2(-0.12, 0.08)) - 0.30, -q.y - 0.5); piombo = max(piombo, 1.0 - smoothstep(0.004, 0.009, abs(max(arco, q.x - 0.18))) ); }
  // vetro: colore della cella, grana, bolle, luce passante (onda radiale + raggi)
  vec3 vetro = pal(floor(v.y) + floor(uT * 0.0));
  float cicla = 0.5 + 0.5 * sin(uT * 0.9 + v.z * 6.2831);
  vetro = mix(vetro, pal(floor(v.y) + 1.0), 0.18 * cicla);
  float grana = fbm(vec3(p * 18.0, v.z * 10.0)) * 0.5 + 0.5;
  vetro *= 0.7 + 0.45 * grana;
  float bolle = step(0.9985, hash12(floor(gl_FragCoord.xy / 4.0))) * 0.3;
  float onda = exp(-pow((r - uOnda) / 0.08, 2.0));
  float luce = uLuce * (0.55 + 0.45 * smoothstep(1.0, 0.0, r)) + 1.6 * onda + 0.35 * dentro;
  // bordo della cella più luminoso (spessore del vetro)
  float bordoCella = smoothstep(lw * 2.4, lw, v.x) * 0.35;
  vec3 col = vetro * luce * (1.0 + bordoCella) + bolle * cL * uLuce;
  // raggi di luce (god rays) che escono dal rosone
  float raggi = pow(0.5 + 0.5 * sin(a * 18.0 + uT * 0.3), 6.0) * smoothstep(0.2, 1.1, r) * uRaggi;
  col += cL * raggi * 0.25;
  // pulviscolo
  float pv = step(0.9975, hash12(floor(gl_FragCoord.xy / 3.0) + floor(uT * 6.0) * 0.0 + vec2(floor(uT * 20.0), 0.0) * 0.0));
  col += cL * pv * 0.5 * smoothstep(0.0, 0.6, raggi + 0.3);
  col = mix(col, vec3(0.03, 0.025, 0.02), piombo);
  // vignetta
  col *= mix(0.55, 1.0, smoothstep(1.15, 0.35, length((vUv - 0.5) * vec2(1.7, 1.0))));
  gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0);
}`;

export default async function costruisci({ D, w, h, canvas, kit, THREE }) {
  const studio = kit.creaStudio(canvas, { w, h, sfondo: PALETTE.piombo, alone: 0 });
  studio.renderer.toneMapping = THREE.NoToneMapping;
  const C = (x) => new THREE.Color(x);
  const U = { uRis: { value: new THREE.Vector2(w, h) }, uT: { value: 0 }, uSalda: { value: 0 }, uOnda: { value: -1 }, uRuota: { value: 0 }, uDensita: { value: 0 }, uLuce: { value: 0 }, uRaggi: { value: 0 },
    c0: { value: C(PALETTE.rubino) }, c1: { value: C(PALETTE.cobalto) }, c2: { value: C(PALETTE.smeraldo) }, c3: { value: C(PALETTE.ambra) }, c4: { value: C(PALETTE.viola) }, cL: { value: C(PALETTE.luce) } };
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, fragmentShader: FRAG, depthTest: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }' }));
  q.frustumCulled = false; studio.scene.add(q);
  function aggiorna(t) {
    U.uT.value = t;
    U.uSalda.value = kit.fase(t, 0.0, 1.4, 'power3.out');                        // la piombatura si stringe e scopre il vetro
    U.uLuce.value = kit.fase(t, 0.3, 1.8, 'sine.inOut') * (0.9 + 0.1 * Math.sin(t * 1.3)) + 0.25 * Math.sin(Math.PI * kit.fase(t, 3.6, 5.4, 'sine.inOut'));
    U.uOnda.value = kit.mix(-0.1, 1.3, kit.fase(t, 3.6, 5.0, 'power1.inOut'));    // onda di luce radiale (hero)
    U.uRuota.value = (Math.PI * 2 / 12) * kit.fase(t, 3.7, 4.9, 'power3.inOut') + 0.02 * t;
    U.uDensita.value = kit.fase(t, 3.8, 4.4, 'power2.inOut') * (1 - kit.fase(t, 5.2, 6.4, 'power2.inOut'));
    U.uRaggi.value = kit.fase(t, 1.0, 2.6, 'sine.inOut') + 0.8 * Math.sin(Math.PI * kit.fase(t, 3.6, 5.4));
  }
  return { studio, aggiorna };
}
