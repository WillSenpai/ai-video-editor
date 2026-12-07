// A07 · Particle Explosion: 60.000 particelle calcolate in forma chiusa nel vertex shader (funzione del solo t):
// esplosione smorzata → turbolenza → attrazione sugli spigoli di un icosaedro (hero) → dissoluzione.
// Scie: due copie «fantasma» della stessa geometria a t - dt con alfa minore. Bagliore: UnrealBloom del kit.
import { RUMORE } from './lib/glsl.mjs';

export const PALETTE = { oro: '#ffc24a', magenta: '#ff2fa0', blu: '#3b6bff', bianco: '#fff6ea', fondo: '#04050c' };
const N = 60000;

const VERT = /* glsl */`
${RUMORE}
attribute vec3 aDir; attribute vec3 aTarget; attribute vec4 aInfo; attribute vec3 aCol;   // aInfo: velocità, seme, dimensione, fase
uniform float uT, uDt, uFocus, uR, uPulse, uBright; uniform mat3 uRot;
varying vec3 vCol; varying float vA;
void main(){
  float t = max(uT - uDt, 0.0) + 0.18;           // al fotogramma 0 l'esplosione è già partita
  float vel = aInfo.x, seme = aInfo.y;
  vec3 p0 = aDir * vel * 5.2 * (1.0 - exp(-2.4 * t));
  p0.y -= 0.12 * t * t * vel;                     // leggera gravità
  float s = clamp((t - (2.35 + seme * 0.9)) / 1.45, 0.0, 1.0);
  float att = 1.0 - pow(1.0 - s, 3.0);            // attrazione (power3.out)
  float amp = smoothstep(0.25, 1.4, t) * (1.0 - att) * 0.9;
  vec3 q = p0 * 0.35 + vec3(0.0, 0.0, t * 0.25 + seme * 3.0);
  vec3 turb = vec3(snoise(q), snoise(q + 17.1), snoise(q + 31.7)) * amp;
  vec3 forma = uRot * aTarget * uR * (1.0 + uPulse * (0.6 + 0.4 * seme));
  vec3 p = mix(p0 + turb, forma, att);
  float d = clamp((t - (5.25 + seme * 0.75)) / 1.25, 0.0, 1.0); d = d * d;
  vec3 q2 = p * 0.5 + vec3(t * 0.4);
  p += (normalize(aTarget + 1e-4) * 1.2 + vec3(snoise(q2), snoise(q2 + 5.0) + 0.6, snoise(q2 + 9.0))) * d * 2.4;   // si disperde in una nebulosa che resta
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float prof = -mv.z;
  float sfoc = min(abs(prof - uFocus) * 0.2, 1.4);          // profondità di campo: punti fuori fuoco più grandi e tenui
  gl_PointSize = aInfo.z * (1.3 + sfoc * 3.5) * (15.0 / prof);
  float disp = smoothstep(0.4, 1.4, t) * (1.0 - att);              // nube dispersa: più luminosa, se no sparisce
  vA = (1.0 - d * 0.4) / (1.0 + sfoc * sfoc * 4.0) * uBright * (0.6 + 1.0 * disp + 0.5 * d);
  vCol = aCol * (1.0 + 2.2 * exp(-t * 3.0) + 1.4 * uPulse) * (0.7 + 0.6 * aInfo.w);
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */`
uniform float uAlpha; varying vec3 vCol; varying float vA;
void main(){
  vec2 c = gl_PointCoord - 0.5; float r2 = dot(c, c);
  if (r2 > 0.25) discard;
  float a = exp(-r2 * 18.0) * vA * uAlpha;
  gl_FragColor = vec4(vCol * a, a);
}`;
// lampo d'esplosione e onda d'urto, in spazio schermo
const FLASH = /* glsl */`
uniform float uT; uniform vec2 uRis; uniform vec3 cA, cB; varying vec2 vUv;
void main(){
  vec2 p = (vUv - 0.5) * vec2(uRis.x / uRis.y, 1.0);
  float t = uT + 0.18;
  float r = length(p);
  float lampo = exp(-t * 8.0) * exp(-r * r * 40.0) * 2.2;
  float raggio = t * 1.25;
  float onda = exp(-pow((r - raggio) / (0.02 + t * 0.03), 2.0)) * exp(-t * 2.2) * 0.9;
  vec3 col = cA * lampo + mix(cA, cB, 0.5) * onda;
  gl_FragColor = vec4(col, 1.0);
}`;

export default async function costruisci({ D, w, h, canvas, kit, THREE }) {
  const studio = kit.creaStudio(canvas, { w, h, sfondo: PALETTE.fondo, alone: 0, fov: 38, bloom: { forza: 0.75, raggio: 0.55, soglia: 0.55 } });
  const { scene, camera } = studio;
  camera.near = 0.05; camera.far = 200; camera.updateProjectionMatrix();
  const rnd = kit.casuale(7);
  const pal = [PALETTE.oro, PALETTE.magenta, PALETTE.blu, PALETTE.bianco].map((x) => new THREE.Color(x));

  // bersagli: spigoli (70%) e vertici (30%) di un icosaedro
  const ico = new THREE.IcosahedronGeometry(1, 0).toNonIndexed().attributes.position;
  const vert = [];
  for (let i = 0; i < ico.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(ico, i); if (!vert.some((u) => u.distanceTo(v) < 1e-4)) vert.push(v); }
  const spigoli = [];
  const lato = vert[0].distanceTo(vert.reduce((m, v) => (v !== vert[0] && v.distanceTo(vert[0]) < m.distanceTo(vert[0]) ? v : m), vert[1]));
  for (let i = 0; i < vert.length; i++) for (let j = i + 1; j < vert.length; j++) if (Math.abs(vert[i].distanceTo(vert[j]) - lato) < 1e-3) spigoli.push([vert[i], vert[j]]);

  const dir = new Float32Array(N * 3), tgt = new Float32Array(N * 3), info = new Float32Array(N * 4), col = new Float32Array(N * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    // direzione: sfera uniforme, un po' schiacciata (la corona d'esplosione legge meglio)
    const z = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - z * z);
    dir.set([r * Math.cos(a), z * 0.75, r * Math.sin(a)], i * 3);
    if (rnd() < 0.7) { const [A, B] = spigoli[Math.floor(rnd() * spigoli.length)]; v.lerpVectors(A, B, rnd()); v.addScaledVector(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5), 0.035); }
    else { v.copy(vert[Math.floor(rnd() * vert.length)]).addScaledVector(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5), 0.12); }
    tgt.set([v.x, v.y, v.z], i * 3);
    const vel = 0.25 + Math.pow(rnd(), 1.8) * 1.1;
    info.set([vel, rnd(), 0.6 + Math.pow(rnd(), 3) * 2.2, rnd()], i * 4);
    const k = rnd(); const c = k < 0.4 ? pal[0] : k < 0.68 ? pal[1] : k < 0.94 ? pal[2] : pal[3];
    col.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute('aDir', new THREE.BufferAttribute(dir, 3));
  geo.setAttribute('aTarget', new THREE.BufferAttribute(tgt, 3));
  geo.setAttribute('aInfo', new THREE.BufferAttribute(info, 4));
  geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  const comuni = { uT: { value: 0 }, uFocus: { value: 9 }, uR: { value: 2.2 }, uPulse: { value: 0 }, uBright: { value: 1 }, uRot: { value: new THREE.Matrix3() } };
  const strati = [0, 0.022, 0.05].map((dt, i) => {
    const m = new THREE.ShaderMaterial({ uniforms: { ...comuni, uDt: { value: dt }, uAlpha: { value: [1, 0.4, 0.16][i] } }, vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(geo, m); pts.frustumCulled = false; scene.add(pts); return m;
  });
  // polvere lontana, ferma: profondità
  const nP = 2500, pp = new Float32Array(nP * 3);
  for (let i = 0; i < nP; i++) pp.set([(rnd() - 0.5) * 60, (rnd() - 0.5) * 34, -10 - rnd() * 40], i * 3);
  const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  scene.add(new THREE.Points(gp, new THREE.PointsMaterial({ color: 0x5a6a9a, size: 0.06, transparent: true, opacity: 0.5, depthWrite: false })));
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uT: comuni.uT, uRis: { value: new THREE.Vector2(w, h) }, cA: { value: pal[3] }, cB: { value: pal[0] } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FLASH,
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  flash.frustumCulled = false; flash.renderOrder = 10; scene.add(flash);

  const rot = new THREE.Matrix4(), m3 = new THREE.Matrix3();
  function aggiorna(t) {
    comuni.uT.value = t;
    // l'icosaedro gira lento, accelera nell'hero e si ferma in posa
    const giro = t * 0.35 + 1.4 * kit.fase(t, 3.9, 5.2, 'power2.inOut');
    rot.makeRotationFromEuler(new THREE.Euler(0.35 + 0.25 * kit.fase(t, 3.5, 5.5, 'sine.inOut'), giro, 0.1));
    comuni.uRot.value = m3.setFromMatrix4(rot);
    comuni.uPulse.value = 0.14 * Math.exp(-Math.pow((t - 4.45) / 0.18, 2)) + 0.05 * Math.exp(-Math.pow((t - 4.9) / 0.15, 2));
    comuni.uBright.value = 1;
    // camera: dentro l'esplosione, poi indietro ad abbracciare la forma, orbita nell'hero, deriva finale
    const kd = kit.fase(t, 0, 3.0, 'power2.out'), kh = kit.fase(t, 3.6, 5.3, 'sine.inOut'), kf = kit.fase(t, 5.3, D, 'sine.inOut');
    const dist = kit.mix(5.5, 9.5, kd) - 1.6 * Math.sin(Math.PI * kh) + 1.8 * kf;
    const ang = kit.mix(-0.25, 0.1, kd) + 0.7 * kh + 0.15 * kf;
    kit.guarda(studio, [dist * Math.sin(ang), kit.mix(0.4, 1.2, kd) - 0.5 * kh, dist * Math.cos(ang)], [0, 0, 0], kit.mix(3, -2, kh));
    comuni.uFocus.value = dist;
  }
  return { studio, aggiorna };
}
