// B04 · Pop Art Halftone (GLSL). Tre retini Ben-Day (giallo, magenta, ciano) su griglie ruotate, stampati in
// moltiplicazione su carta; il diametro dei punti segue campi animati (vignette, gradienti, stella esplosiva).
// Hero: una stella a fumetto esplode dal centro e il retino si ingrandisce come uno zoom-wipe; chiude in un'esplosione
// stabile con linee cinetiche rotanti.
export const PALETTE = { carta: '#fff4d6', giallo: '#ffd21a', magenta: '#ff2d8e', ciano: '#12b2ff', rosso: '#ff2a2a', inchiostro: '#141018' };

const FRAG = /* glsl */`
precision highp float;
uniform vec2 uRis; uniform float uT, uIn, uVign, uStella, uZoom, uLinee, uFlip;
uniform vec3 cP, cY, cM, cC, cK;
varying vec2 vUv;
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float stella(vec2 p, float R, float n, float punta, float giro){
  float a = atan(p.y, p.x) + giro, r = length(p);
  float k = abs(fract(a * n / 6.2831853) - 0.5) * 2.0;           // 0 tra le punte, 1 sulle punte
  float Rk = R * (1.0 - punta + punta * k * k * 1.6);
  return smoothstep(Rk + 0.004, Rk - 0.004, r);
}
float punto(vec2 p, float ang, float passo, float valore){
  vec2 q = rot(ang) * p / passo;
  vec2 f = fract(q) - 0.5;
  float d = length(f);
  float r = sqrt(clamp(valore, 0.0, 1.0)) * 0.62;
  float w = fwidth(d) * 1.2;
  return smoothstep(r + w, r - w, d);
}
void main(){
  vec2 p = (vUv - 0.5) * vec2(uRis.x / uRis.y, 1.0);
  // vignette: tre pannelli con gronde nere (sviluppo)
  float px = p.x * 0.55 + 0.5;
  float pannello = floor(px * 3.0);
  float gronda = smoothstep(0.012, 0.006, abs(fract(px * 3.0) - 0.0)) + smoothstep(0.988, 0.994, fract(px * 3.0));
  gronda *= uVign;
  // campi di valore per i tre inchiostri
  float g1 = 0.5 + 0.5 * sin(p.x * 3.0 + uT * 1.4 + pannello * 2.1);
  float g2 = 0.5 + 0.5 * sin(length(p - vec2(0.3, -0.1)) * 9.0 - uT * 3.0);
  float g3 = 0.5 + 0.5 * cos(p.y * 5.0 - uT * 1.1 + pannello);
  float st = stella(p, 0.28 + 0.62 * uStella, 14.0, 0.45, uT * 0.25);
  float st2 = stella(p, 0.16 + 0.38 * uStella, 14.0, 0.5, -uT * 0.35 + 0.2);
  float lin = smoothstep(0.92, 0.97, sin(atan(p.y, p.x) * 36.0 + uT * 2.0)) * smoothstep(0.25, 0.6, length(p)) * uLinee;
  // ogni vignetta ha i suoi inchiostri (niente verdi sporchi): 1) giallo+magenta, 2) sfera ciano a retino, 3) magenta
  vec2 cs = vec2((pannello - 1.0) / 0.55 * 0.6667 * 0.0, 0.0);
  vec2 pc = p - vec2(0.0 + 0.04 * sin(uT * 1.3), -0.02 + 0.03 * cos(uT * 1.7));
  float sfera = smoothstep(0.205, 0.2, length(pc));
  float luceS = clamp(1.0 - length(pc - vec2(-0.07, 0.07)) / 0.26, 0.0, 1.0);
  float p0 = step(pannello, 0.5), p1 = step(0.5, pannello) * step(pannello, 1.5), p2 = step(1.5, pannello);
  float vYv = p0 * g1 * 0.9 + p2 * g1 * 0.25;
  float vMv = p0 * g2 * 0.55 + p2 * g3 * 0.85;
  float vCv = p1 * (sfera * (1.0 - luceS * 0.9) * 0.95 + (1.0 - sfera) * 0.12 * g3);
  float vYl = g1 * 0.75, vMl = g2 * 0.45, vCl = 0.0;            // fuori dalle vignette (intro): due inchiostri
  float vY = mix(mix(vYl, vYv, uVign), 0.92, st) * uIn;
  float vM = mix(mix(vMl, vMv, uVign), 1.0, st2) * uIn;
  float vC = mix(mix(vCl, vCv, uVign), 0.0, st) * uIn;
  { float a = vY, c = vC; vY = mix(a, c, uFlip); vC = mix(c, a, uFlip); }   // scambio degli inchiostri in dissolvenza
  // zoom-wipe: il passo dei punti cresce dal centro
  float passo = 0.016 * (1.0 + uZoom * 6.0 * smoothstep(0.9, 0.0, length(p)));
  float iY = punto(p, 0.0, passo, vY);
  float iM = punto(p, 1.309, passo * 1.05, vM);      // 75°
  float iC = punto(p, 0.262, passo * 0.95, vC);      // 15°
  vec3 col = cP;
  col *= mix(vec3(1.0), cY, iY);
  col *= mix(vec3(1.0), cM, iM);
  col *= mix(vec3(1.0), cC, iC);
  // contorno d'inchiostro della stella e gronde
  float bordo = stella(p, 0.28 + 0.62 * uStella + 0.012, 14.0, 0.45, uT * 0.25) - st;
  col = mix(col, cK, clamp(bordo * step(0.01, uStella) + gronda + lin * 0.9, 0.0, 1.0));
  // carta: fibra leggera
  col *= 0.97 + 0.03 * fract(sin(dot(floor(gl_FragCoord.xy * 0.5), vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
}`;

export default async function costruisci({ D, w, h, canvas, kit, THREE }) {
  const studio = kit.creaStudio(canvas, { w, h, sfondo: PALETTE.carta, alone: 0 });
  studio.renderer.toneMapping = THREE.NoToneMapping;
  const C = (x) => new THREE.Color(x);
  const U = { uRis: { value: new THREE.Vector2(w, h) }, uT: { value: 0 }, uIn: { value: 0 }, uVign: { value: 0 }, uStella: { value: 0 }, uZoom: { value: 0 }, uLinee: { value: 0 }, uFlip: { value: 0 },
    cP: { value: C(PALETTE.carta) }, cY: { value: C(PALETTE.giallo) }, cM: { value: C(PALETTE.magenta) }, cC: { value: C(PALETTE.ciano) }, cK: { value: C(PALETTE.inchiostro) } };
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, fragmentShader: FRAG, depthTest: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }' }));
  q.frustumCulled = false; studio.scene.add(q);
  function aggiorna(t) {
    U.uT.value = t;
    U.uIn.value = kit.mix(0.7, 1, kit.fase(t, 0, 1.1, 'power2.out'));
    U.uVign.value = kit.fase(t, 0.9, 1.5, 'power3.out') * (1 - kit.fase(t, 3.35, 3.7, 'power2.in'));
    U.uStella.value = kit.fase(t, 3.45, 4.3, 'back.out') * (1 - 0.25 * kit.fase(t, 5.6, 6.8, 'sine.inOut')) - 0.25;
    U.uZoom.value = Math.sin(Math.PI * kit.fase(t, 3.4, 4.6, 'power2.inOut'));
    U.uLinee.value = kit.fase(t, 4.2, 4.9, 'power2.out');
    U.uFlip.value = kit.fase(t, 3.92, 4.08, 'sine.inOut');   // il cambio di inchiostri avviene sotto lo zoom, in dissolvenza
  }
  return { studio, aggiorna };
}
