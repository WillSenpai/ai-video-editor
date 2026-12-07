// A08 · Topographic Wavefield: tre strati di curve di livello (isolinee calcolate nel fragment shader con fwidth)
// su superfici deformate da un rilievo e da onde viaggianti. Parte come carta piatta vista dall'alto, poi il rilievo
// si solleva mentre la camera si inclina; un'onda attraversa tutto (hero), infine gli strati si richiudono.
import { RUMORE } from './lib/glsl.mjs';

export const PALETTE = { arancio: '#ff7a2f', viola: '#6b3cff', blu: '#2357ff', giallo: '#ffd23f', fondo: '#070818' };

const VERT = /* glsl */`
${RUMORE}
uniform float uT, uLift, uOnda, uOndaPos, uSeme, uOff;
varying float vH; varying vec2 vUv; varying float vProf;
float altezza(vec2 p){
  float h = fbm(vec3(p * 2.2, uSeme)) * 0.9;
  float d1 = length(p - vec2(0.3, 0.35)), d2 = length(p - vec2(0.72, 0.6));
  h += sin(d1 * 34.0 - uT * 2.6) * 0.12 * exp(-d1 * 2.2);                // increspature dagli epicentri
  h += sin(d2 * 28.0 - uT * 2.1 + 1.3) * 0.1 * exp(-d2 * 2.0);
  h += exp(-pow((p.x + p.y * 0.35 - uOndaPos) / 0.11, 2.0)) * uOnda;     // onda lunga che attraversa (hero)
  return h;
}
void main(){
  vUv = uv;
  float h = altezza(uv);
  vH = h;
  vec3 P = vec3(position.xy, h * 260.0 * uLift + uOff);
  vec4 mv = modelViewMatrix * vec4(P, 1.0);
  vProf = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */`
uniform vec3 cV, cB, cA, cG, cF; uniform float uDens, uFill, uAlpha, uT, uRivela;
varying float vH; varying vec2 vUv; varying float vProf;
vec3 quota(float h){
  float k = clamp(h * 0.75 + 0.5, 0.0, 1.0);
  if (k < 0.33) return mix(cV, cB, k / 0.33);
  if (k < 0.66) return mix(cB, cA, (k - 0.33) / 0.33);
  return mix(cA, cG, (k - 0.66) / 0.34);
}
float iso(float v, float spessore){ float f = abs(fract(v - 0.5) - 0.5) / fwidth(v); return 1.0 - clamp(f / spessore, 0.0, 1.0); }
void main(){
  float v = vH * uDens;
  float linea = iso(v, 1.0);
  float maestra = iso(v / 5.0, 1.6);                    // una curva maestra ogni cinque, più spessa
  vec3 c = quota(vH);
  float a = max(linea * 0.75, maestra);
  // rivelazione iniziale: le linee si disegnano dal centro verso fuori
  float r = length(vUv - 0.5) * 1.6;
  float riv = 1.0 - smoothstep(uRivela - 0.12, uRivela, r);
  float bordo = smoothstep(0.5, 0.3, length(vUv - 0.5));
  vec3 col = c * (1.5 + maestra * 1.5);
  float ombra = uFill * (0.10 + 0.08 * clamp(vH, -1.0, 1.0));       // appena un'ombreggiatura di quota sotto le linee
  vec3 outc = col * a + c * ombra;
  float alpha = clamp(a + ombra, 0.0, 1.0) * bordo * riv * uAlpha;
  gl_FragColor = vec4(pow(max(outc, 0.0), vec3(1.0 / 2.2)), alpha);
}`;

export default async function costruisci({ D, w, h, canvas, kit, THREE }) {
  const studio = kit.creaStudio(canvas, { w, h, sfondo: PALETTE.fondo, alone: 0, fov: 32 });
  const { scene, camera } = studio;
  camera.far = 30000; camera.updateProjectionMatrix();
  const C = (x) => new THREE.Color(x);
  const strati = [
    { off: 0, dens: 16, fill: 1, alpha: 1, seme: 1.7 },
    { off: 90, dens: 8, fill: 0, alpha: 0.7, seme: 1.7 },
    { off: 180, dens: 4, fill: 0, alpha: 0.45, seme: 1.7 },
  ].map((s, i) => {
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uT: { value: 0 }, uLift: { value: 0 }, uOnda: { value: 0 }, uOndaPos: { value: -0.5 }, uSeme: { value: s.seme }, uOff: { value: s.off },
        uDens: { value: s.dens }, uFill: { value: s.fill }, uAlpha: { value: s.alpha }, uRivela: { value: 0 },
        cV: { value: C(PALETTE.viola) }, cB: { value: C(PALETTE.blu) }, cA: { value: C(PALETTE.arancio) }, cG: { value: C(PALETTE.giallo) }, cF: { value: C(PALETTE.fondo) },
      },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600, 420, 420), m);
    mesh.renderOrder = i; mesh.frustumCulled = false; scene.add(mesh);
    return { m, base: s };
  });

  function aggiorna(t) {
    const lift = kit.mix(0.12, 1.0, kit.fase(t, 1.9, 4.0, 'power2.inOut')) - 0.5 * kit.fase(t, 5.3, D, 'sine.inOut');
    const apri = kit.fase(t, 2.2, 3.8, 'power3.out') * (1 - kit.fase(t, 5.4, 6.8, 'back.out'));    // gli strati si separano e poi si richiudono
    strati.forEach(({ m, base }, i) => {
      const u = m.uniforms;
      u.uT.value = t * (1 + i * 0.12);                       // ogni strato ha un ritmo appena diverso
      u.uLift.value = lift;
      u.uOff.value = base.off * (0.25 + 1.6 * apri);
      u.uOnda.value = 0.55 * Math.sin(Math.PI * kit.fase(t, 3.7, 5.3, 'linear'));
      u.uOndaPos.value = kit.mix(-0.35, 1.65, kit.fase(t, 3.7, 5.3, 'power1.inOut')) - i * 0.05;
      u.uRivela.value = kit.mix(0.18, 1.2, kit.fase(t, -0.1 + i * 0.25, 1.6 + i * 0.25, 'power2.out'));
    });
    // camera: dall'alto (carta) all'obliquo (rilievo); nell'hero segue l'onda; poi risale a metà
    const inc = kit.mix(0.02, 0.95, kit.fase(t, 1.6, 4.2, 'power2.inOut')) - 0.35 * kit.fase(t, 5.3, D, 'sine.inOut');
    const dist = kit.mix(3000, 2600, kit.fase(t, 0, 4.4, 'sine.inOut')) + 250 * kit.fase(t, 5.3, D, 'sine.inOut');
    const az = -0.5 + 0.38 * t / D * 2.0 + 0.25 * kit.fase(t, 3.7, 5.3, 'sine.inOut');
    const x = dist * Math.sin(inc) * Math.sin(az), y = -dist * Math.sin(inc) * Math.cos(az), z = dist * Math.cos(inc);
    camera.up.set(Math.sin(az), Math.cos(az), 0);
    camera.position.set(x, y, z); camera.lookAt(0, 0, 60 * lift);
  }
  return { studio, aggiorna };
}
