// A04 · Fractal Tunnel: raymarching di un frattale KIFS (fold ripetuti) scavato a tunnel, camera fly-through.
// Motion blur: media di N sotto-istanti dentro lo shader (otturatore a 180°), quindi deterministico.
export const PALETTE = { viola: '#7a2cff', arancio: '#ff7a1a', fucsia: '#ff2d95', blu: '#1f4dff', fondo: '#05020c' };

const FRAG = /* glsl */`
precision highp float;
uniform vec2 uRis; uniform float uT, uZ, uRoll, uAng, uIter, uRaggio, uNebbia, uLuce, uOtturatore, uVel, uSim, uFlash, uTw;
uniform vec3 cV, cA, cF, cB, cFondo;
varying vec2 vUv;
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
float trappola;
// spugna di Menger ripetuta all'infinito (formula di I. Quilez) con una rotazione per livello (uAng) e livelli frazionari
float menger(vec3 p, float n){
  float d = sdBox(p, vec3(1.0)), s = 1.0; trappola = 0.0;
  for (int m = 0; m < 6; m++){
    if (float(m) >= n) break;
    vec3 a = mod(p * s, 2.0) - 1.0;
    a.xy *= rot(uAng * float(m) * 0.5);
    s *= 3.0;
    vec3 r = abs(1.0 - 3.0 * abs(a));
    float da = max(r.x, r.y), db = max(r.y, r.z), dc = max(r.z, r.x);
    float c = (min(da, min(db, dc)) - 1.0) / s;
    if (c > d){ d = c; trappola = float(m) + 0.5 * r.z; }
  }
  return d;
}
float mappa(vec3 p, out float cella, out float tr){
  p.xy *= rot(p.z * uTw);
  if (uSim > 0.5){                               // caleidoscopio (hero): settori specchiati, continui sui bordi
    float a = atan(p.y, p.x), r = length(p.xy), sp = 6.2831853 / uSim;
    a = abs(mod(a + sp * 0.5, sp) - sp * 0.5);
    p.xy = vec2(cos(a), sin(a)) * r;
  }
  cella = floor((p.z + 1.0) / 2.0);
  vec3 q = vec3(mod(p.xy + 1.0, 2.0) - 1.0, mod(p.z + 1.0, 2.0) - 1.0);
  q.xy *= uRaggio;                               // allarga/stringe il corridoio (espansione delle strutture)
  float n0 = floor(uIter), f = fract(uIter);
  float d0 = menger(q, n0); float t0 = trappola;
  float d1 = menger(q, n0 + 1.0); float t1 = trappola;
  tr = mix(t0, t1, f);
  return mix(d0, d1, smoothstep(0.0, 1.0, f)) / max(uRaggio, 1.0);
}
vec3 tav(float k){
  k = fract(k) * 4.0; float f = smoothstep(0.0, 1.0, fract(k));
  if (k < 1.0) return mix(cV, cF, f); if (k < 2.0) return mix(cF, cA, f); if (k < 3.0) return mix(cA, cB, f); return mix(cB, cV, f);
}
vec3 normale(vec3 p){
  float c, tr; vec2 e = vec2(0.0015, 0.0);
  return normalize(vec3(mappa(p + e.xyy, c, tr) - mappa(p - e.xyy, c, tr), mappa(p + e.yxy, c, tr) - mappa(p - e.yxy, c, tr), mappa(p + e.yyx, c, tr) - mappa(p - e.yyx, c, tr)));
}
vec3 scena(vec2 uv, float dz){
  vec3 ro = vec3(0.0, 0.0, uZ + dz);
  vec3 rd = normalize(vec3(uv, 1.1));
  rd.xy *= rot(uRoll);
  float t = 0.02; vec3 col = vec3(0.0), glow = vec3(0.0); float cella, tr; bool colpito = false; float passi = 0.0;
  for (int i = 0; i < 120; i++){ passi += 1.0;
    vec3 p = ro + rd * t;
    float d = mappa(p, cella, tr);
    glow += tav(cella * 0.23 + uT * 0.05) * exp(-abs(d) * 40.0) * 0.006 * exp(-t * uNebbia);
    if (d < 0.0006 * t){ colpito = true; break; }
    t += d * 0.9;
    if (t > 30.0) break;
  }
  if (colpito){
    vec3 p = ro + rd * t; vec3 n = normale(p);
    vec3 base = tav(cella * 0.23 + tr * 0.3 + uT * 0.05);   // pareti vicine e lontane in tinte diverse
    float ao = 1.0 - passi / 120.0;
    vec3 lp = ro + vec3(0.0, 0.0, 1.6);                      // luce puntiforme che viaggia davanti alla camera
    vec3 L = lp - p; float dl = length(L); L /= dl;
    float att = 1.0 / (1.0 + dl * dl * 0.35);
    float dif = max(dot(n, L), 0.0) * att;
    float rim = pow(1.0 - max(dot(n, -rd), 0.0), 4.0);
    float fil = smoothstep(0.85, 1.0, fract(tr)) * step(1.5, tr);   // bordi dei fori profondi: filamenti caldi
    col = (base * (0.03 + 1.6 * dif) + mix(base, vec3(1.0), 0.3) * rim * 0.25 * att) * ao * ao * ao + mix(cA, vec3(1.0, 0.85, 0.7), 0.3) * fil * 1.1 * ao;
    col *= exp(-t * uNebbia);
  }
  return col + glow;
}
void main(){
  vec2 uv = (vUv - 0.5) * vec2(uRis.x / uRis.y, 1.0);
  vec3 col = vec3(0.0);
  const int N = 4;
  for (int s = 0; s < N; s++){
    float k = (float(s) + 0.5) / float(N) - 0.5;
    col += scena(uv, k * 2.0 * uOtturatore * uVel);
  }
  col /= float(N);
  col *= uLuce;
  col += uFlash * tav(uT * 0.2) * exp(-dot(uv, uv) * 3.0) * 0.35;  // lampo al centro nell'hero
  col = cFondo + col;
  col = 1.0 - exp(-col * 1.6);                                  // tone mapping morbido
  float vig = smoothstep(1.25, 0.35, length(uv));
  col *= mix(0.55, 1.0, vig);
  vec3 h3 = fract(vec3(gl_FragCoord.xyx) * 0.1031 + floor(uT * 60.0) * 0.137); h3 += dot(h3, h3.yzx + 33.33);
  col += (fract((h3.x + h3.y) * h3.z) - 0.5) * 0.02;
  gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0);
}`;

export default async function costruisci({ D, w, h, canvas, kit, THREE }) {
  const studio = kit.creaStudio(canvas, { w, h, sfondo: PALETTE.fondo, alone: 0 });
  studio.renderer.toneMapping = THREE.NoToneMapping;
  const C = (x) => new THREE.Color(x);
  const U = {
    uRis: { value: new THREE.Vector2(w, h) }, uT: { value: 0 }, uZ: { value: 0 }, uRoll: { value: 0 }, uAng: { value: 0.4 },
    uIter: { value: 3 }, uRaggio: { value: 0.55 }, uNebbia: { value: 0.3 }, uLuce: { value: 0 }, uOtturatore: { value: 0.5 },
    uVel: { value: 1 }, uSim: { value: 0 }, uFlash: { value: 0 }, uTw: { value: 0 },
    cV: { value: C(PALETTE.viola) }, cA: { value: C(PALETTE.arancio) }, cF: { value: C(PALETTE.fucsia) }, cB: { value: C(PALETTE.blu) },
    cFondo: { value: C(PALETTE.fondo) },
  };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, fragmentShader: FRAG, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  }));
  quad.frustumCulled = false; studio.scene.add(quad);

  // posizione della camera lungo il tunnel: chiavi con easing (velocità = derivata, usata per il motion blur)
  const Z = [{ t: 0, v: 0 }, { t: 1.5, v: 2.2, e: 'power2.in' }, { t: 3.5, v: 8.5, e: 'linear' }, { t: 5.0, v: 17.5, e: 'power2.inOut' }, { t: D, v: 21.0, e: 'power3.out' }];
  const zDi = (t) => kit.chiavi(t, Z);
  function aggiorna(t) {
    U.uT.value = t;
    U.uZ.value = zDi(t);
    U.uVel.value = (zDi(Math.min(D, t + 1 / 60)) - zDi(Math.max(0, t - 1 / 60))) / 2;   // spostamento per mezzo fotogramma
    U.uOtturatore.value = 0.35;
    U.uLuce.value = kit.mix(0.5, 1.0, kit.fase(t, 0, 1.2, 'power2.out'));
    U.uNebbia.value = kit.mix(0.45, 0.18, kit.fase(t, 0, 1.6, 'power3.out')) + 0.1 * kit.fase(t, 5.4, D, 'sine.inOut');
    U.uAng.value = 0.6 * kit.fase(t, 1.4, 3.6, 'sine.inOut') + 0.5 * kit.fase(t, 3.6, 5.0, 'expo.inOut') - 0.4 * kit.fase(t, 5.0, D, 'sine.inOut');
    U.uTw.value = 0.06 * kit.fase(t, 1.0, 3.5, 'sine.inOut') - 0.03 * kit.fase(t, 5.0, D, 'sine.inOut');
    U.uRaggio.value = kit.mix(1.0, 0.78, kit.fase(t, 1.5, 3.4, 'sine.inOut')) + 0.22 * kit.fase(t, 4.3, 5.4, 'back.out');
    U.uIter.value = 2 + 1.2 * kit.fase(t, 0.6, 2.8, 'sine.inOut') + 1.6 * kit.fase(t, 3.5, 4.7, 'power2.inOut');
    U.uSim.value = t < 4.3 ? 0 : 6;   // ricomposizione improvvisa: il tunnel diventa caleidoscopio sotto il lampo
    U.uRoll.value = 0.2 * Math.sin(t * 0.6) + Math.PI * 0.5 * kit.fase(t, 3.6, 5.1, 'expo.inOut');
    U.uFlash.value = Math.exp(-Math.pow((t - 4.3) / 0.16, 2)) * 1.2;
  }
  return { studio, aggiorna };
}
