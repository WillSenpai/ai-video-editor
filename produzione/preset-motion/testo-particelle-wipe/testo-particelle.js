// Preset «testo-particelle-wipe»: il testo si dissolve (o si compone) in particelle con un wipe lineare.
// Traduzione in Three.js del tutorial «Particle Transition in After Effects» (7 Minute AE Tutorials):
//   Linear Wipe con sfumatura  → maschera del testo con fronte che avanza e piuma (uFeather)
//   Particle Systems II ×3     → tre strati di particelle (scie lunghe, getto laterale, vortice breve)
//   Source alpha inheritance   → le particelle nascono dai pixel del testo, nell'istante in cui il fronte li attraversa
//   Turbulent Displace         → rumore simplex a due ottave che sposta le particelle (ampiezza, evoluzione nel tempo)
//   Death color = birth × 0,2  → il colore passa dal colore del testo a un 20% della sua luminosità
// Ogni fotogramma e funzione del solo tempo: ricerca avanti e indietro identica, seme fisso.
// Rumore simplex 3D: Ian McEwan, Ashima Arts (MIT), variante di Stefan Gustavson.
import * as T from 'three';

const cl = n => Math.min(1, Math.max(0, n));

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

const PARTICLE_VERT = `
uniform float uT; uniform float uDur; uniform float uLife; uniform float uInt; uniform float uStreak;
uniform float uWind; uniform float uTurb; uniform float uUnit; uniform float uGrain;
uniform vec2 uDir; uniform float uExtent; uniform float uMid; uniform float uFn;
uniform vec3 uColHot; uniform vec3 uColA; uniform vec3 uColC; uniform vec2 uHalf; uniform float uEdge;
attribute float aSeed; attribute float aEnd;
varying float vAlpha; varying vec3 vColor;
${NOISE}
// Posizione del punto lungo il wipe, 0..1, con un po' di grana: le particelle non partono tutte sulla stessa linea.
float sweepU(vec3 p){ return (dot(p.xy, uDir) - uMid) / uExtent + .5 + uGrain * snoise(vec3(p.xy * .035, 3.7)) * .05; }
vec3 flow(vec3 o, float seed, float l){
  vec2 back0 = normalize(-uDir * .80 + vec2(0., .34));         // il pennacchio scorre dietro al fronte, leggermente in alto
  float ang = (fract(seed * 13.7) - .5) * 1.25;                 // cono di dispersione (circa ±36°): niente banda stretta
  vec2 back = vec2(back0.x * cos(ang) - back0.y * sin(ang), back0.x * sin(ang) + back0.y * cos(ang));
  vec2 side = vec2(-back.y, back.x);
  float spd = (l * .75 + l * l * .30) * (.55 + .75 * fract(seed * 7.3)) * uWind;
  vec2 wind = back * spd;
  #ifdef JET
    wind += side * (seed - .5) * 2.6 * l * uWind;               // getto laterale (Jet Sideways)
  #endif
  float amp = (1. - exp(-1.5 * l)) * uTurb * 2.4;
  vec3 q1 = vec3(o.xy / (uUnit * 7.), l * .28);
  vec3 d1 = vec3(snoise(q1), snoise(q1 + vec3(17.1, 3.2, 9.4)), 0.);
  vec3 q2 = vec3(o.xy / (uUnit * 1.9) + vec2(l * .55, -l * .40), l * .50);
  vec3 d2 = vec3(snoise(q2 + vec3(3.3, 1.1, 7.7)), snoise(q2 + vec3(-8.1, 4.4, 1.7)), 0.);
  vec2 turb = (d1.xy * .80 + d2.xy * .26) * amp;
  #ifdef TWIRL
    float a = l * 5.5 * (.5 + seed);                            // vortice (Twirly)
    float c = cos(a), s = sin(a);
    turb += vec2(c, s) * .5 * (1. - exp(-2. * l)) * (seed - .5) * 2.;
  #endif
  return vec3((wind + turb) * uUnit, 0.);
}
void main(){
  float u = sweepU(position);
  float tBirth = uDur * (u + uFn) / (1. + 2. * uFn);
  float life = uT - tBirth;
  float span = uLife * KIND_LIFE;
  float n = life / span;
  float lm = n * 3.4;
  #ifdef STREAK
    float l = max(0., lm - aEnd * (.040 + .050 * aSeed) * uStreak);
  #else
    float l = max(0., lm);
  #endif
  vec3 world = position + flow(position, aSeed, l);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(world, 1.);
  vec2 room = uHalf - abs(world.xy);                              // le particelle sfumano vicino ai bordi del canvas: niente taglio netto
  float edge = smoothstep(0., uEdge, min(room.x, room.y));
  float rel = smoothstep(0., .04, life);
  float fade = 1. - smoothstep(.30 + .25 * aSeed, .85 + .15 * aSeed, n);
  vAlpha = rel * fade * edge * uInt * (.45 + .55 * aSeed) * KIND_ALPHA;
  #ifdef TWIRL
    vAlpha *= .55 + .45 * sin(lm * 14. + aSeed * 6.283);        // opacità oscillante (Opacity Map: Oscillate)
  #endif
  vColor = mix(uColHot, uColA, smoothstep(.0, .35, n));
  vColor = mix(vColor, uColC, smoothstep(.35, 1., n));           // colore finale = colore × 0,2
  #ifdef POINTS
    gl_PointSize = KIND_SIZE0 + KIND_SIZE1 * aSeed;
  #endif
}`;

const PARTICLE_FRAG = `
varying float vAlpha; varying vec3 vColor;
void main(){
  #ifdef POINTS
    float d = length(gl_PointCoord - .5);
    float soft = 1. - smoothstep(.0, .5, d);
    gl_FragColor = vec4(vColor, vAlpha * soft * soft);
  #else
    gl_FragColor = vec4(vColor, vAlpha);
  #endif
}`;

const MASK_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const MASK_FRAG = `
uniform sampler2D uMap; uniform vec2 uSize; uniform vec2 uDir; uniform float uExtent; uniform float uMid;
uniform float uFront; uniform float uFeather; uniform vec3 uColor;
varying vec2 vUv;
void main(){
  vec4 c = texture2D(uMap, vUv);
  vec2 p = (vUv - .5) * uSize;
  float u = (dot(p, uDir) - uMid) / uExtent + .5;
  float a = smoothstep(0., 1., (u - uFront) / max(uFeather, 1e-4) + .5);   // Linear Wipe con sfumatura
  gl_FragColor = vec4(uColor, c.a * a);
}`;

// Quantita per strato: [scie lunghe, getto laterale, vortice]
const QUALITY = {Bassa: [12000, 20000, 6000], Media: [30000, 60000, 16000], Alta: [60000, 120000, 32000]};

const raw = hex => new T.Color().setStyle(hex, T.LinearSRGBColorSpace);   // valori sRGB così come sono: nessuna conversione

function rasterize(o, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const lines = String(o.text).split('\n');
  const family = `${o.italic ? 'italic ' : ''}${o.weight} %SIZE%px "${o.font}"`;
  let size = o.size;
  const widthOf = s => Math.max(...lines.map(l => { g.font = family.replace('%SIZE%', s); g.letterSpacing = (o.tracking * s) + 'px'; return g.measureText(l).width; }));
  if (widthOf(size) > W * .94) size *= (W * .94) / widthOf(size);          // adatta alla larghezza del canvas
  g.font = family.replace('%SIZE%', size); g.letterSpacing = (o.tracking * size) + 'px';
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const lh = size * 1.12, top = H / 2 - (lines.length * lh) / 2 + lh * .8;
  lines.forEach((l, i) => g.fillText(l, W / 2, top + i * lh));
  return {canvas: c, size, data: g.getImageData(0, 0, W, H).data};
}

export async function createTextParticles(canvas, options = {}) {
  const o = {
    text: 'Testo di esempio', font: 'Archivo Black', weight: 400, italic: false, size: 80, tracking: 0,
    color: '#7fe3ff', mode: 'out', duration: 1.6, life: 1.2, feather: 0.12, angle: 0,
    intensity: 1, streak: 1, wind: 1, turbulence: 1, quality: 'Media', blend: 'Additivo', ...options,
  };
  const W = canvas.width, H = canvas.height;
  await document.fonts.load(`${o.italic ? 'italic ' : ''}${o.weight} ${o.size}px "${o.font}"`);
  await document.fonts.ready;

  const renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: true, preserveDrawingBuffer: true});
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = T.LinearSRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const scene = new T.Scene();
  const cam = new T.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -10, 10);

  // Testo: maschera + punti di partenza delle particelle
  const r = rasterize(o, W, H);
  const rad = o.angle * Math.PI / 180, dir = new T.Vector2(Math.cos(rad), Math.sin(rad));
  const idx = []; let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < W * H; i++) {
    if (r.data[i * 4 + 3] > 60) {
      idx.push(i);
      const x = (i % W) - W / 2, y = H / 2 - Math.floor(i / W), p = x * dir.x + y * dir.y;
      if (p < lo) lo = p; if (p > hi) hi = p;
    }
  }
  if (!idx.length) throw Error('Il testo non produce pixel visibili');
  const extent = Math.max(1, hi - lo), mid = (hi + lo) / 2, fn = o.feather / 2;
  const unit = Math.max(20, (hi - lo) / 4);                               // unita di spostamento: un quarto dell'estensione del testo

  const tex = new T.CanvasTexture(r.canvas); tex.minFilter = tex.magFilter = T.LinearFilter; tex.generateMipmaps = false;
  const maskUniforms = {uMap: {value: tex}, uSize: {value: new T.Vector2(W, H)}, uDir: {value: dir}, uExtent: {value: extent}, uMid: {value: mid}, uFront: {value: -1}, uFeather: {value: o.feather}, uColor: {value: raw(o.color)}};
  scene.add(new T.Mesh(new T.PlaneGeometry(W, H), new T.ShaderMaterial({uniforms: maskUniforms, vertexShader: MASK_VERT, fragmentShader: MASK_FRAG, transparent: true, depthTest: false})));

  const hot = raw(o.color).lerp(raw('#ffffff'), .08), base = raw(o.color), dead = raw(o.color).multiplyScalar(.2);   // death color = birth × 0,2
  const uniforms = {
    uT: {value: 0}, uDur: {value: o.duration}, uLife: {value: o.life}, uInt: {value: o.intensity}, uStreak: {value: o.streak},
    uWind: {value: o.wind}, uTurb: {value: o.turbulence}, uUnit: {value: unit}, uGrain: {value: 1},
    uDir: {value: dir}, uExtent: {value: extent}, uMid: {value: mid}, uFn: {value: fn},
    uColHot: {value: hot}, uColA: {value: base}, uColC: {value: dead}, uHalf: {value: new T.Vector2(W / 2, H / 2)}, uEdge: {value: Math.min(W, H) * .12},
  };
  const blending = o.blend === 'Normale' ? T.NormalBlending : T.AdditiveBlending;
  const [nLong, nJet, nTwirl] = QUALITY[o.quality] || QUALITY.Media;

  const sample = (n, seedState) => {
    let s = seedState; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    const pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const k = idx[Math.floor(rnd() * idx.length)];
      pos[i * 3] = (k % W) - W / 2 + rnd() - .5; pos[i * 3 + 1] = H / 2 - Math.floor(k / W) + rnd() - .5; pos[i * 3 + 2] = 0; seed[i] = rnd();
    }
    return {pos, seed};
  };
  const layer = (kind, n, seedState, defs) => {
    const {pos, seed} = sample(n, seedState), g = new T.BufferGeometry();
    if (kind === 'long') {
      const p2 = new Float32Array(n * 6), s2 = new Float32Array(n * 2), e2 = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) { p2.set(pos.subarray(i * 3, i * 3 + 3), i * 6); p2.set(pos.subarray(i * 3, i * 3 + 3), i * 6 + 3); s2[i * 2] = s2[i * 2 + 1] = seed[i]; e2[i * 2 + 1] = 1; }
      g.setAttribute('position', new T.BufferAttribute(p2, 3)); g.setAttribute('aSeed', new T.BufferAttribute(s2, 1)); g.setAttribute('aEnd', new T.BufferAttribute(e2, 1));
    } else {
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new T.BufferAttribute(seed, 1)); g.setAttribute('aEnd', new T.BufferAttribute(new Float32Array(n), 1));
    }
    const m = new T.ShaderMaterial({defines: defs, uniforms, vertexShader: PARTICLE_VERT, fragmentShader: PARTICLE_FRAG, transparent: true, depthWrite: false, depthTest: false, blending});
    const obj = kind === 'long' ? new T.LineSegments(g, m) : new T.Points(g, m);
    obj.frustumCulled = false; scene.add(obj); return obj;
  };
  const layers = [
    layer('long', nLong, 987654321, {STREAK: '', KIND_LIFE: '1.', KIND_ALPHA: '.20'}),                                              // primo livello: direzione normalizzata, longevità 4
    layer('jet', nJet, 123456789, {POINTS: '', JET: '', KIND_LIFE: '.85', KIND_ALPHA: '.38', KIND_SIZE0: '1.2', KIND_SIZE1: '2.2'}),  // secondo: Jet Sideways + sfocatura
    layer('twirl', nTwirl, 246813579, {POINTS: '', TWIRL: '', KIND_LIFE: '.30', KIND_ALPHA: '.50', KIND_SIZE0: '1.1', KIND_SIZE1: '1.6'}), // terzo: Twirly, longevità 1, opacità oscillante
  ];

  const total = o.duration + o.life;
  return {
    total, size: r.size, extent,
    // t = secondi dall'inizio del clip
    draw(t) {
      const tt = cl(t / total) * total;
      const Tm = o.mode === 'in' ? total - tt : tt;                      // «in» è l'«out» percorso al contrario
      const p = cl(Tm / o.duration);
      maskUniforms.uFront.value = -fn + p * (1 + 2 * fn);
      uniforms.uT.value = Tm;
      for (const l of layers) l.visible = Tm > 0 && Tm < total + .05;
      renderer.render(scene, cam);
    },
  };
}
