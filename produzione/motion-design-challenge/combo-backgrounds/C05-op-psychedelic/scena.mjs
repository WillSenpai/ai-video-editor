// C05 · Op Art × Psychedelic (GLSL). Campo di strisce concentriche (op art) deformato da un domain warping liquido
// (psichedelia) con palette satura che cicla. Principale: il bersaglio centrale che pulsa. Secondari: sei lenti che si
// muovono su traiettorie proprie e dentro ruotano e invertono il pattern, raggi, anello di contorno, grana.
// Hero: il campo si scioglie (warp forte), le lenti confluiscono in un'unica lente grande che ingrandisce il centro.
import { RUMORE } from './lib/glsl.mjs';
export const PALETTE = { arancio: '#ff6a13', magenta: '#ff1f8e', acido: '#b7ff1a', viola: '#5b1ad6', crema: '#fff3d6', notte: '#14051f' };

const FRAG = /* glsl */`
precision highp float;
${RUMORE}
uniform vec2 uRis; uniform float uT, uWarp, uRiv, uCiclo, uFusione, uZoom;
uniform vec3 cA, cM, cG, cV, cC, cN;
uniform vec3 uLenti[6];   // x, y, raggio
varying vec2 vUv;
vec3 tav(float k){ k = fract(k) * 4.0; float f = smoothstep(0.0, 1.0, fract(k));
  if (k < 1.0) return mix(cA, cM, f); if (k < 2.0) return mix(cM, cV, f); if (k < 3.0) return mix(cV, cG, f); return mix(cG, cA, f); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float strisce(float v){ float w = fwidth(v) * 1.1; float f = abs(fract(v) - 0.5); return smoothstep(0.25 - w, 0.25 + w, f); }
vec3 campo(vec2 p, float inv, float giro){
  p = rot(giro) * p;
  vec2 q = p + uWarp * vec2(snoise(vec3(p * 1.6, uT * 0.35)), snoise(vec3(p * 1.6 + 7.3, uT * 0.35)));   // warping liquido
  float r = length(q) / (1.0 + uZoom * 2.2);
  float v = r * 22.0 - uT * 1.8 + 0.6 * sin(atan(q.y, q.x) * 5.0 + uT);
  float s = strisce(v);
  if (inv > 0.5) s = 1.0 - s;
  vec3 a = tav(r * 0.6 - uT * 0.12 + uCiclo), b = mix(cN, tav(r * 0.6 + 0.5 - uT * 0.12 + uCiclo), 0.25);
  return mix(b, a, s);
}
void main(){
  vec2 p = (vUv - 0.5) * vec2(uRis.x / uRis.y, 1.0);
  vec3 col = campo(p, 0.0, 0.0);
  // lenti: dentro il pattern ruota e si inverte; bordo crema
  for (int i = 0; i < 6; i++){
    vec3 L = uLenti[i];
    float d = length(p - L.xy);
    if (L.z > 0.001){
      float dentro = smoothstep(L.z, L.z - 0.004, d);
      vec3 cl = campo((p - L.xy) * 1.6 + L.xy, 1.0, uT * (0.8 + float(i) * 0.25) * (mod(float(i), 2.0) * 2.0 - 1.0));
      col = mix(col, cl, dentro);
      col = mix(col, cC, smoothstep(0.009, 0.0, abs(d - L.z) - 0.004));
    }
  }
  // raggi dal centro (secondario) e rivelazione iniziale a iride
  float a = atan(p.y, p.x);
  col = mix(col, col * 0.75, smoothstep(0.96, 1.0, sin(a * 24.0 - uT * 0.8)) * 0.6);
  col *= smoothstep(uRiv, uRiv - 0.03, length(p));
  col *= smoothstep(1.25, 0.5, length(p * vec2(0.85, 1.1))) * 0.25 + 0.75;
  col += (fract(sin(dot(gl_FragCoord.xy + floor(uT * 60.0), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.035;
  gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0);
}`;

export default async function costruisci({ D, w, h, canvas, kit, THREE }) {
  const studio = kit.creaStudio(canvas, { w, h, sfondo: PALETTE.notte, alone: 0 });
  studio.renderer.toneMapping = THREE.NoToneMapping;
  const C = (x) => new THREE.Color(x);
  const lenti = Array.from({ length: 6 }, () => new THREE.Vector3());
  const U = { uRis: { value: new THREE.Vector2(w, h) }, uT: { value: 0 }, uWarp: { value: 0 }, uRiv: { value: 0 }, uCiclo: { value: 0 }, uFusione: { value: 0 }, uZoom: { value: 0 },
    uLenti: { value: lenti }, cA: { value: C(PALETTE.arancio) }, cM: { value: C(PALETTE.magenta) }, cG: { value: C(PALETTE.acido) }, cV: { value: C(PALETTE.viola) }, cC: { value: C(PALETTE.crema) }, cN: { value: C(PALETTE.notte) } };
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, fragmentShader: FRAG, depthTest: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }' }));
  q.frustumCulled = false; studio.scene.add(q);
  const rnd = kit.casuale(55);
  const orb = lenti.map((_, i) => ({ a: (i / 6) * Math.PI * 2, rx: 0.45 + rnd() * 0.3, ry: 0.22 + rnd() * 0.12, v: (0.25 + rnd() * 0.3) * (i % 2 ? 1 : -1), r: 0.07 + rnd() * 0.06, rit: i * 0.18 }));
  function aggiorna(t) {
    U.uT.value = t;
    U.uRiv.value = kit.mix(0.35, 1.4, kit.fase(t, 0, 1.2, 'power3.out'));
    const fus = kit.fase(t, 3.4, 4.2, 'power3.inOut') * (1 - kit.fase(t, 5.2, 6.3, 'power2.inOut'));
    U.uWarp.value = kit.mix(0.05, 0.16, kit.fase(t, 0.8, 2.6, 'sine.inOut')) + 0.42 * Math.sin(Math.PI * kit.fase(t, 3.4, 5.4, 'sine.inOut'));
    U.uCiclo.value = 0.25 * kit.fase(t, 0, D, 'sine.inOut') + 0.5 * kit.fase(t, 3.6, 5.0, 'power2.inOut');
    U.uZoom.value = 0.6 * Math.sin(Math.PI * kit.fase(t, 3.8, 5.6, 'sine.inOut'));
    orb.forEach((o, i) => {
      const k = kit.fase(t, 0.4 + o.rit, 1.1 + o.rit, 'back.out');
      const a = o.a + o.v * t;
      const x = Math.cos(a) * o.rx * (1 - fus), y = Math.sin(a) * o.ry * (1 - fus);
      const r = i === 0 ? kit.mix(o.r * k, 0.36, fus) : o.r * k * (1 - fus);   // confluenza: la prima diventa la lente grande, le altre si chiudono in lei
      lenti[i].set(x, y, Math.max(0, r));
    });
  }
  return { studio, aggiorna };
}
