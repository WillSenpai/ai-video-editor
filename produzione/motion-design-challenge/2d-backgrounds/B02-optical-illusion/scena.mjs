// B02 · Optical Illusion: op-art in GLSL (bianco e nero + un accento). Anelli concentrici con antialias (fwidth),
// onde radiali che si propagano, settori a scacchi che ruotano in versi opposti (illusione di moto),
// hero: gli anelli si torcono in una spirale logaritmica che sembra un tunnel infinito; chiusura in moiré che respira.
export const PALETTE = { bianco: '#f4f1ea', nero: '#0b0b0d', accento: '#ff3b1f' };

const FRAG = /* glsl */`
precision highp float;
uniform vec2 uRis; uniform float uT, uRiv, uOnda, uScacchi, uSpirale, uTunnel, uAcc, uRespiro, uRotA, uRotB;
uniform vec3 cW, cK, cA;
varying vec2 vUv;
float aa(float v){ float f = fract(v); float w = fwidth(v) * 1.2; return smoothstep(0.5 - w, 0.5 + w, f) - smoothstep(1.0 - w, 1.0, f) + smoothstep(0.0, w, f) - 1.0 + 1.0; }
float striscia(float v){ float w = fwidth(v) * 0.9; float f = abs(fract(v) - 0.5); return smoothstep(0.25 - w, 0.25 + w, f); }
void main(){
  vec2 p = (vUv - 0.5) * vec2(uRis.x / uRis.y, 1.0);
  float r = length(p), a = atan(p.y, p.x);
  // anelli: frequenza crescente verso fuori + onda che si propaga + respiro
  float v = r * 18.0 + r * r * 10.0;
  v += sin(r * 22.0 - uT * 5.0) * 0.55 * uOnda * smoothstep(0.0, 0.25, r);
  v += sin(a * 6.0 + uT * 1.2) * 0.12 * uRespiro;
  // tunnel a spirale logaritmica con 6 bracci interi (niente cucitura su atan); si passa in dissolvenza tra i due campi
  float lr = log(max(r, 1e-4));
  float vT = lr * 9.0 - uT * 6.0 + a / 6.2831853 * 6.0;
  float fronte = uTunnel * 1.3;                                    // wipe radiale: il tunnel si apre dal centro
  float kT = 1.0 - smoothstep(fronte - 0.015, fronte, r);
  float anelli = mix(striscia(v), striscia(vT), kT);
  // settori a scacchi: interno ed esterno ruotano in versi opposti
  float rot = mix(uRotA, uRotB, smoothstep(0.25, 0.45, r));
  float s = striscia((a + rot) / 6.2831853 * 24.0);
  float scacchi = abs(anelli - s);
  float m = mix(anelli, scacchi, uScacchi);
  // rivelazione dal centro
  float riv = smoothstep(uRiv, uRiv - 0.02, r);
  vec3 col = mix(cK, cW, m * riv);
  // accento: un solo anello vermiglio che corre nel tunnel
  float anelloA = (1.0 - smoothstep(0.0, fwidth(vT) * 1.5, abs(fract(vT / 6.0) - 0.5) * 6.0 - 0.5)) * uAcc * kT;   // una striscia su sei (bracci interi: niente cucitura)
  col = mix(col, cA, anelloA * m * riv);
  // grana di stampa e vignetta morbida
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.03;
  col *= 1.0 - smoothstep(0.75, 1.15, length(p * vec2(0.9, 1.2))) * 0.35;
  gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
}`;

export default async function costruisci({ D, w, h, canvas, kit, THREE }) {
  const studio = kit.creaStudio(canvas, { w, h, sfondo: PALETTE.nero, alone: 0 });
  studio.renderer.toneMapping = THREE.NoToneMapping;
  const C = (x) => new THREE.Color(x);
  const U = { uRis: { value: new THREE.Vector2(w, h) }, uT: { value: 0 }, uRiv: { value: 0 }, uOnda: { value: 0 }, uScacchi: { value: 0 }, uSpirale: { value: 0 },
    uTunnel: { value: 0 }, uAcc: { value: 0 }, uRespiro: { value: 0 }, uRotA: { value: 0 }, uRotB: { value: 0 }, cW: { value: C(PALETTE.bianco) }, cK: { value: C(PALETTE.nero) }, cA: { value: C(PALETTE.accento) } };
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, fragmentShader: FRAG, depthTest: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }' }));
  q.frustumCulled = false; studio.scene.add(q);
  function aggiorna(t) {
    U.uT.value = t;
    U.uRiv.value = kit.mix(0.32, 1.25, kit.fase(t, 0, 1.4, 'power3.out'));
    U.uOnda.value = kit.fase(t, 0.9, 1.8, 'sine.inOut') * (1 - 0.6 * kit.fase(t, 3.4, 4.2, 'sine.inOut'));
    U.uScacchi.value = kit.fase(t, 1.6, 2.1, 'power2.inOut') * (1 - kit.fase(t, 3.3, 3.6, 'power2.inOut')) + kit.fase(t, 5.6, 6.0, 'power2.inOut');
    U.uRotA.value = 0.9 * Math.max(0, t - 1.6); U.uRotB.value = -0.7 * Math.max(0, t - 1.6);
    U.uSpirale.value = 0;
    U.uTunnel.value = kit.fase(t, 3.5, 4.1, 'power3.in') * (1 - kit.fase(t, 5.0, 5.6, 'power3.out'));
    U.uAcc.value = kit.fase(t, 3.8, 4.3, 'power2.out') * (1 - kit.fase(t, 5.2, 5.9, 'power2.in'));
    U.uRespiro.value = kit.fase(t, 5.6, 6.6, 'sine.inOut');
  }
  return { studio, aggiorna };
}
