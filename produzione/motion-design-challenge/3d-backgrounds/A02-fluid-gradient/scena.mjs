// A02 · Fluid Gradient Mesh: quattro lamine traslucide deformate nel vertex shader, gradiente che scorre,
// fusione in un'unica superficie (hero) e nuova separazione. Ogni valore è funzione del solo tempo t.
import { RUMORE, TAVOLOZZA } from './lib/glsl.mjs';

export const PALETTE = { rosa: '#ff4fa3', arancio: '#ff8a3d', blu: '#2b5cff', viola: '#7b3cff', fondo: '#090414' };

const VERT = /* glsl */`
${RUMORE}
uniform float uT, uFase, uAmp, uFuse, uOff, uOffY, uSwell, uSwellPos, uSlide, uLarg, uAlt;
varying vec2 vUv; varying vec3 vPosW; varying vec3 vNorW; varying float vH;
float altezza(vec2 p){
  vec3 q1 = vec3(p * vec2(1.7, 1.15), uT * 0.16 + uFase), q2 = vec3(p * vec2(1.3, 0.95), uT * 0.14 + 7.31);
  float propria = 0.55 * snoise(q1) + 0.2 * snoise(q1 * 2.1 + 3.0);   // solo due ottave: superficie setosa, riflessi larghi
  float comune  = 0.55 * snoise(q2) + 0.2 * snoise(q2 * 2.1 + 5.0);
  float h = mix(propria, comune, uFuse) * uAmp;
  h += sin(p.x * 5.2 - uT * 1.25 + uFase * 2.0) * uAmp * 0.22 * (1.0 - uFuse * 0.6);
  h += exp(-pow((p.y - uSwellPos) / 0.13, 2.0)) * uSwell;            // cresta che attraversa (hero)
  return h;
}
vec3 punto(vec2 p){
  float onda = sin(p.x * 3.1 + uFase + uT * 0.35) * 160.0 * (1.0 - uFuse * 0.5);   // le fasce serpeggiano
  return vec3((p.x - 0.5) * uLarg, (p.y - 0.5) * uAlt + uSlide + uOffY * (1.0 - uFuse) + onda, uOff * (1.0 - uFuse) + altezza(p) * 230.0);
}
void main(){
  vUv = uv;
  vec3 P = punto(uv);
  float e = 0.003;
  vec3 dx = punto(uv + vec2(e, 0.0)) - P, dy = punto(uv + vec2(0.0, e)) - P;
  vec3 N = normalize(cross(dx, dy));
  vH = P.z - uOff * (1.0 - uFuse);
  vec4 W = modelMatrix * vec4(P, 1.0);
  vPosW = W.xyz; vNorW = normalize(mat3(modelMatrix) * N);
  gl_Position = projectionMatrix * viewMatrix * W;
}`;

const FRAG = /* glsl */`
${RUMORE}
${TAVOLOZZA}
uniform float uT, uFase, uHue, uAlpha, uEnter, uFuse;
uniform vec3 cA, cB, cC, cD;
varying vec2 vUv; varying vec3 vPosW; varying vec3 vNorW; varying float vH;
void main(){
  vec3 n = normalize(vNorW); vec3 v = normalize(cameraPosition - vPosW);
  if (dot(n, v) < 0.0) n = -n;
  vec3 L = normalize(vec3(-0.35, 0.55, 0.75));
  float flusso = snoise(vec3(vUv * 1.6, uT * 0.12 + uFase)) * 0.18;
  float k = uFase * 0.0 + vUv.x * 0.3 + vUv.y * 0.12 + vH * 0.0008 + uHue + flusso * 0.7;
  vec3 col = tav4(cA, cB, cC, cD, k);
  float dif = 0.62 + 0.38 * dot(n, L);
  float spec = pow(max(dot(reflect(-L, n), v), 0.0), 22.0) * 0.9;
  float fres = pow(1.0 - abs(dot(n, v)), 3.0);
  col = col * dif + spec * vec3(1.0, 0.93, 0.97) * 0.55 + fres * mix(col, vec3(1.0), 0.45) * 0.55;
  // ingresso: la lamina si rivela con un fronte morbido e un po' irregolare
  float r = uEnter * 1.35 - 0.1;
  float fronte = vUv.x * 0.75 + (1.0 - vUv.y) * 0.25 + snoise(vec3(vUv * 3.0, uFase)) * 0.06;
  float rivela = 1.0 - smoothstep(r - 0.18, r, fronte);
  float bordi = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x) * smoothstep(0.0, 0.035, vUv.y) * smoothstep(1.0, 0.965, vUv.y);
  float filo = (smoothstep(0.035, 0.05, vUv.y) - smoothstep(0.05, 0.09, vUv.y)) + (smoothstep(0.91, 0.95, vUv.y) - smoothstep(0.95, 0.965, vUv.y));
  col += filo * mix(col, vec3(1.0), 0.6) * 0.5;   // filo di luce sul bordo: la sovrapposizione si legge
  float a = uAlpha * rivela * bordi * mix(0.72, 0.95, fres);
  col += (hash12(gl_FragCoord.xy + floor(uT * 60.0) * 17.0) - 0.5) * 0.035;
  gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), a);
}`;

const FONDO_FRAG = /* glsl */`
${RUMORE}
uniform float uT; uniform vec3 cF, cV, cB; varying vec2 vUv;
void main(){
  vec2 p = vUv - 0.5; p.x *= 1.78;
  float g = exp(-dot(p - vec2(0.25, 0.1), p - vec2(0.25, 0.1)) * 2.2);
  float g2 = exp(-dot(p + vec2(0.55, 0.2), p + vec2(0.55, 0.2)) * 3.0);
  vec3 col = cF + cV * g * 0.22 + cB * g2 * 0.14;
  col *= 0.85 + 0.15 * snoise(vec3(vUv * 2.0, uT * 0.05));
  col += (hash12(gl_FragCoord.xy + floor(uT * 60.0) * 31.0) - 0.5) * 0.02;
  gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0);
}`;

export default async function costruisci({ D, w, h, canvas, kit, THREE }) {
  const studio = kit.creaStudio(canvas, { w, h, sfondo: PALETTE.fondo, alone: 0, fov: 30 });
  const { scene, camera } = studio;
  camera.far = 20000; camera.updateProjectionMatrix();
  const C = (x) => new THREE.Color(x);

  // fondo: quad a tutto schermo legato alla camera (aloni lenti e grana)
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, cF: { value: C(PALETTE.fondo) }, cV: { value: C(PALETTE.viola) }, cB: { value: C(PALETTE.blu) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }',
    fragmentShader: FONDO_FRAG, depthWrite: false, depthTest: false, toneMapped: false,
  }));
  fondo.frustumCulled = false; fondo.renderOrder = -10; scene.add(fondo);

  // quattro lamine: ognuna con tavolozza ruotata, fase e ritmo propri
  const ordini = [
    [PALETTE.viola, PALETTE.blu, PALETTE.rosa, PALETTE.arancio],
    [PALETTE.blu, PALETTE.rosa, PALETTE.arancio, PALETTE.viola],
    [PALETTE.rosa, PALETTE.arancio, PALETTE.viola, PALETTE.blu],
    [PALETTE.arancio, PALETTE.viola, PALETTE.blu, PALETTE.rosa],
  ];
  const gruppo = new THREE.Group(); scene.add(gruppo);
  gruppo.rotation.set(-0.62, 0, 0.16);
  const lamine = ordini.map((pal, i) => {
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uT: { value: 0 }, uFase: { value: i * 1.37 }, uAmp: { value: 0.6 }, uFuse: { value: 0 }, uOff: { value: (i - 1.5) * 170 }, uOffY: { value: (i - 1.5) * 560 },
        uSwell: { value: 0 }, uSwellPos: { value: -0.3 }, uSlide: { value: 0 }, uLarg: { value: 4600 }, uAlt: { value: 640 },
        uHue: { value: 0 }, uAlpha: { value: 0.86 }, uEnter: { value: 0 },
        cA: { value: C(pal[0]) }, cB: { value: C(pal[1]) }, cC: { value: C(pal[2]) }, cD: { value: C(pal[3]) },
      },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 260, 170), m);
    mesh.frustumCulled = false; mesh.renderOrder = i;
    const perno = new THREE.Group(); perno.add(mesh); gruppo.add(perno);
    return { m, perno };
  });

  function aggiorna(t) {
    fondo.material.uniforms.uT.value = t;
    const fuse = kit.fase(t, 2.95, 3.95, 'power2.inOut') * (1 - kit.fase(t, 4.75, 5.7, 'power3.out'));
    const amp = kit.mix(0.55, 1.0, kit.fase(t, 0.8, 2.6, 'sine.inOut')) - 0.35 * kit.fase(t, 5.6, D, 'sine.inOut');
    lamine.forEach(({ m, perno }, i) => {
      const u = m.uniforms;
      u.uT.value = t * (0.9 + i * 0.09);                                  // ritmi diversi per livello
      const ing = kit.fase(t, -0.9 + i * 0.26, 1.0 + i * 0.26, 'power3.out');   // al fotogramma 0 la prima fascia è già a metà
      u.uEnter.value = ing;
      u.uSlide.value = (1 - ing) * -520;
      u.uFuse.value = fuse;
      u.uAmp.value = amp * (1 + 0.12 * Math.sin(i * 2.1));
      // hero: una cresta sola attraversa la superficie fusa
      u.uSwellPos.value = kit.mix(-0.25, 1.25, kit.fase(t, 3.75, 5.0, 'power2.inOut'));
      u.uSwell.value = 0.85 * Math.sin(Math.PI * kit.fase(t, 3.75, 5.0, 'linear'));
      u.uHue.value = i * 0.25 + 0.18 * kit.fase(t, 0, D, 'sine.inOut') + 0.12 * fuse * (1.5 - i) / 1.5;
      // separazione: le lamine si sfogliano con una torsione che poi rientra (follow-through)
      const sfoglia = kit.fase(t, 4.75, 5.55, 'power3.out') * (1 - kit.fase(t, 5.55, 6.8, 'back.out'));
      perno.rotation.set(sfoglia * (i - 1.5) * 0.09, sfoglia * (i - 1.5) * 0.05, 0);
      perno.position.z = sfoglia * (i - 1.5) * 140;
    });
    // camera: salita lenta + avvicinamento; nell'hero scende sulla cresta
    const kd = kit.fase(t, 0, D, 'sine.inOut');
    const kh = Math.sin(Math.PI * kit.fase(t, 3.6, 5.4, 'linear'));
    const z = kit.mix(3300, 2700, kd) - 420 * kh;
    const y = kit.mix(-380, -160, kd) - 80 * kh;
    const x = kit.mix(-160, 200, kd);
    kit.guarda(studio, [x, y, z], [kit.mix(40, -60, kd), kit.mix(60, 0, kd), 0], kit.mix(-2, 1.5, kd));
  }
  return { studio, aggiorna };
}
