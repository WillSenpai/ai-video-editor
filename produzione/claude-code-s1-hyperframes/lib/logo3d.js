// Logo Claude Code 3D estruso con smaterializzazione in particelle.
// Ogni fotogramma e funzione del solo tempo `ms` e delle fasi `ph` = {claude, question, answer} in ms.
//
// Smaterializzazione: una soglia di dissoluzione per punto (fronte che avanza da sinistra, disturbato da rumore a due scale)
// e condivisa dal solido (che si consuma per frammenti, con bordo incandescente) e dalle particelle (che si staccano
// nell'istante in cui il frammento sparisce). Le particelle seguono un campo di flusso a piu ottave e sono disegnate
// in tre strati: granelli, scie allungate nella direzione del moto e bagliore.
//
// Rumore simplex 3D: Ian McEwan, Ashima Arts (MIT), nella variante di Stefan Gustavson.
import * as T from 'three';
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js';

const cl = n => Math.min(1, Math.max(0, n));
const ease3 = n => 1 - (1 - cl(n)) ** 3;
const sm = n => { n = cl(n); return n * n * (3 - 2 * n); };
const mix = (a, b, u) => a + (b - a) * u;

const NOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.); const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.; vec4 s1=floor(b1)*2.+1.; vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.); m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

// Soglia in [0,1] per un punto nello spazio dell'oggetto (coordinate SVG centrate): 0 = si stacca per primo.
const THRESHOLD = `
float dissolveThr(vec3 p){
  float sweep = .5 - dot(p.xy, normalize(vec2(1.,.38))) / 28.;                // fronte da destra, verso il vento
  float big   = snoise(p * .21 + vec3(3.1, 7.7, 1.3)) * .5 + .5;              // grandi chiazze
  float grain = snoise(p * 2.3 + vec3(9.4, 2.2, 5.6)) * .5 + .5;              // grana fine
  float raw = sweep * .50 + big * .32 + grain * .18;
  return clamp((raw - .10) / .80, 0., 1.);
}`;

const PARTICLE_VERT = `
uniform float uT; uniform float uD; uniform float uLife; uniform float uInt; uniform float uStreak; uniform float uWind;
uniform vec3 uColHot; uniform vec3 uColA; uniform vec3 uColC;
attribute float aSeed; attribute float aEnd;
varying float vAlpha; varying vec3 vColor;
${NOISE}
${THRESHOLD}
// Spostamento in unita mondo: vento che accelera + due ottave di turbolenza coerente (vortici larghi e piccoli)
vec3 flow(vec3 o, float seed, float l){
  vec3 dir = normalize(vec3(.78,.62,.10));
  vec3 wind = dir * (l*1.05 + l*l*.55) * (.62 + .62*seed) * uWind;
  float amp = (1. - exp(-1.5*l)) * uWind;
  vec3 q1 = o*.14 + vec3(0.,0.,l*.28);
  vec3 d1 = vec3(snoise(q1), snoise(q1+vec3(17.1,3.2,9.4)), snoise(q1+vec3(-5.7,11.3,2.8)));
  vec3 q2 = o*.52 + vec3(l*.55,-l*.40,l*.50);
  vec3 d2 = vec3(snoise(q2+vec3(3.3,1.1,7.7)), snoise(q2+vec3(-8.1,4.4,1.7)), snoise(q2+vec3(6.6,-2.9,5.1)));
  vec3 puff = vec3(0.,0.,(seed-.5)*1.6*(1.-exp(-2.*l)));
  return wind + amp*(d1*.80 + d2*.26) + puff;
}
void main(){
  float thr = dissolveThr(position);
  float life = uT - thr*uD/1.08;                 // secondi dal distacco
  float n = life / uLife;                         // vita normalizzata: 0 al distacco, 1 a scomparsa completa
  float lm = n * 3.4;                             // il moto scorre nella stessa scala per qualunque durata
  #ifdef STREAK
    float l = max(0., lm - aEnd*(.040 + .050*aSeed)*uStreak);
  #else
    float l = max(0., lm);
  #endif
  vec4 world = modelMatrix*vec4(position,1.);
  world.xyz += flow(position, aSeed, l);
  vec4 vp = viewMatrix*world;
  gl_Position = projectionMatrix*vp;
  float rel = smoothstep(0., .04, life);
  float fade = 1. - smoothstep(.30 + .25*aSeed, .85 + .15*aSeed, n);
  vAlpha = rel*fade*uInt*(.45 + .55*aSeed)*KIND_ALPHA;
  vColor = mix(uColHot, uColA, smoothstep(.0, .45, n));
  vColor = mix(vColor, uColC, smoothstep(.40, 1.0, n));
  #ifdef POINTS
    gl_PointSize = clamp((KIND_K0 + KIND_K1*aSeed)/max(3., -vp.z), KIND_MIN, KIND_MAX)*(1. - .25*smoothstep(.2, .9, n));
  #endif
}`;

const PARTICLE_FRAG = `
varying float vAlpha; varying vec3 vColor;
void main(){
  #ifdef POINTS
    float d = length(gl_PointCoord - .5);
    float soft = 1. - smoothstep(.0, .5, d);
    gl_FragColor = vec4(vColor, vAlpha*soft*soft);
  #else
    gl_FragColor = vec4(vColor, vAlpha);
  #endif
}`;

const QUALITY = {Bassa: [30000, 15000, 2000], Media: [90000, 45000, 5000], Alta: [180000, 90000, 10000]};

function sampleTriangles(svgText) {
  const triangles = [];
  let total = 0;
  for (const path of new SVGLoader().parse(svgText).paths) {
    for (const shape of SVGLoader.createShapes(path)) {
      const geometry = new T.ShapeGeometry(shape);
      const pos = geometry.getAttribute('position'), index = geometry.getIndex();
      const length = index ? index.count : pos.count;
      for (let i = 0; i < length; i += 3) {
        const ids = [i, i + 1, i + 2].map(j => (index ? index.getX(j) : j));
        const p = ids.flatMap(j => [pos.getX(j), pos.getY(j)]);
        total += Math.abs((p[2] - p[0]) * (p[5] - p[1]) - (p[4] - p[0]) * (p[3] - p[1])) * .5;
        triangles.push({points: p, limit: total});
      }
      geometry.dispose();
    }
  }
  return {triangles, total};
}

// Punti sulla sagoma reale (campionati per area, occhi forati esclusi), con profondita casuale nello spessore.
function scatter(tri, count, seedState) {
  let state = seedState;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  const pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const target = random() * tri.total;
    let lo = 0, hi = tri.triangles.length - 1;                       // ricerca binaria sul limite cumulato
    while (lo < hi) { const mid = (lo + hi) >> 1; if (tri.triangles[mid].limit >= target) hi = mid; else lo = mid + 1; }
    const p = tri.triangles[lo].points;
    const dr = Math.sqrt(random()), v = random(), a = 1 - dr, b = dr * (1 - v), c = dr * v;
    pos[i * 3] = a * p[0] + b * p[2] + c * p[4] - 12;
    pos[i * 3 + 1] = a * p[1] + b * p[3] + c * p[5] - 12.5;
    pos[i * 3 + 2] = (random() - .5) * 1.5;
    seed[i] = random();
  }
  return {pos, seed};
}

function particleLayer(kind, tri, count, seedState, uniforms) {
  const {pos, seed} = scatter(tri, count, seedState);
  const geometry = new T.BufferGeometry();
  let object, defines;
  if (kind === 'streak') {
    const p2 = new Float32Array(count * 6), s2 = new Float32Array(count * 2), e2 = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      p2.set(pos.subarray(i * 3, i * 3 + 3), i * 6); p2.set(pos.subarray(i * 3, i * 3 + 3), i * 6 + 3);
      s2[i * 2] = s2[i * 2 + 1] = seed[i]; e2[i * 2] = 0; e2[i * 2 + 1] = 1;
    }
    geometry.setAttribute('position', new T.BufferAttribute(p2, 3));
    geometry.setAttribute('aSeed', new T.BufferAttribute(s2, 1));
    geometry.setAttribute('aEnd', new T.BufferAttribute(e2, 1));
    defines = {STREAK: '', KIND_ALPHA: '.30'};
  } else {
    geometry.setAttribute('position', new T.BufferAttribute(pos, 3));
    geometry.setAttribute('aSeed', new T.BufferAttribute(seed, 1));
    geometry.setAttribute('aEnd', new T.BufferAttribute(new Float32Array(count), 1));
    defines = kind === 'glow'
      ? {POINTS: '', KIND_ALPHA: '.045', KIND_K0: '150.', KIND_K1: '170.', KIND_MIN: '6.', KIND_MAX: '26.'}
      : {POINTS: '', KIND_ALPHA: '.42', KIND_K0: '9.', KIND_K1: '12.', KIND_MIN: '1.1', KIND_MAX: '2.8'};
  }
  const material = new T.ShaderMaterial({
    defines, uniforms, vertexShader: PARTICLE_VERT, fragmentShader: PARTICLE_FRAG,
    transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending,
  });
  object = kind === 'streak' ? new T.LineSegments(geometry, material) : new T.Points(geometry, material);
  object.frustumCulled = false;
  return object;
}

export function createLogo(canvas, svgText, opts = {}) {
  const o = {color: '#D97757', intensity: 1, streak: 1, wind: 1, dissolve: .85, life: .7, quality: 'Media', ...opts};
  // Vista completa 540×960; il canvas mostra solo la fascia superiore (W×H), senza ritaglio CSS.
  const FULL_W = 540, FULL_H = 960, W = canvas.width, H = canvas.height;
  const renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: true, preserveDrawingBuffer: true});
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.09;
  renderer.setClearColor(0x000000, 0);

  const world = new T.Scene(), cam = new T.PerspectiveCamera(37, FULL_W / FULL_H, .1, 100);
  world.add(new T.HemisphereLight('#fff0dc', '#955739', 2.2));
  const key = new T.DirectionalLight('#fff3e4', 3.4), rim = new T.DirectionalLight('#ffc798', 2.5);
  key.position.set(-4, 6, 7); rim.position.set(5, 4, -4); world.add(key, rim);
  const group = new T.Group(); world.add(group);

  // Solido: si consuma per frammenti con la stessa soglia delle particelle, con bordo incandescente.
  const uProg = {value: 0};
  const material = new T.MeshStandardMaterial({color: o.color, roughness: .29, metalness: .29, side: T.DoubleSide});
  material.onBeforeCompile = shader => {
    shader.uniforms.uProg = uProg;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position + vec3(-12., -12.5, -.66);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vP; uniform float uProg;\n${NOISE}\n${THRESHOLD}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat dThr = dissolveThr(vP);\nif (dThr < uProg) discard;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float dEdge = 1. - smoothstep(0., .075, dThr - uProg);
        totalEmissiveRadiance += vec3(1., .46, .16) * dEdge * 1.25 * step(.0001, uProg);`);
  };
  const body = new T.Group(), inner = new T.Group();
  group.add(body); body.add(inner); inner.position.set(-12, -12.5, -.66);
  for (const path of new SVGLoader().parse(svgText).paths) {
    for (const poly of SVGLoader.createShapes(path)) {
      inner.add(new T.Mesh(
        new T.ExtrudeGeometry(poly, {depth: 1.32, bevelEnabled: true, bevelThickness: .15, bevelSize: .14, bevelSegments: 3}),
        material));
    }
  }

  // Particelle: tre strati con lo stesso campo di flusso.
  const [nSand, nStreak, nGlow] = QUALITY[o.quality] || QUALITY.Media;
  const uniforms = {
    uT: {value: -1}, uD: {value: o.dissolve}, uLife: {value: o.life}, uInt: {value: o.intensity}, uStreak: {value: o.streak}, uWind: {value: o.wind},
    uColHot: {value: new T.Color('#ff9a66')}, uColA: {value: new T.Color(o.color)}, uColC: {value: new T.Color('#8a3f1f')},
  };
  const tri = sampleTriangles(svgText);
  const layers = [
    particleLayer('glow', tri, nGlow, 987654321, uniforms),
    particleLayer('sand', tri, nSand, 123456789, uniforms),
    particleLayer('streak', tri, nStreak, 246813579, uniforms),
  ];
  layers.forEach(l => group.add(l));

  const pose = entrance => {
    const size = mix(.123, .158, entrance);
    body.scale.set(size, -size, size);
    body.position.set(0, .40 - .12 * entrance, 0);
    body.rotation.set(-.22 + .13 * entrance, -.39 + .51 * entrance, -.06 + .06 * entrance);
  };

  return {
    draw(ms, ph) {
      const entrance = ease3((ms - ph.claude) / (ph.question - ph.claude));
      const push = sm((ms - ph.question) / (ph.answer - ph.question));
      const distance = 13.9 - 1.1 * entrance - .95 * push;
      const azimuth = mix(-.27, -.08, entrance) + .12 * push;
      cam.position.set(distance * Math.sin(azimuth), mix(.83, .46, entrance), distance * Math.cos(azimuth));
      cam.lookAt(0, 0, 0);
      cam.setViewOffset(FULL_W, FULL_H, 0, 86, W, H);
      cam.updateProjectionMatrix();

      pose(entrance);
      const t = (ms - ph.answer) / 1000;                              // secondi dall'inizio della smaterializzazione
      const progress = t < 0 ? 0 : cl(t / o.dissolve) * 1.08;
      uProg.value = progress;
      body.visible = ms >= ph.claude && progress < 1.08;

      uniforms.uT.value = t;
      for (const l of layers) {
        l.visible = t >= 0 && t < o.dissolve / 1.08 + o.life + .05;
        l.position.copy(body.position); l.scale.copy(body.scale); l.rotation.copy(body.rotation);
      }
      renderer.render(world, cam);
    },
  };
}
