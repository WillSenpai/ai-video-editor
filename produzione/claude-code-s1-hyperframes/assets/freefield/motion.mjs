// CSS and timeline recipes. Sample with normalized time from 0 to 1.
// Coordinates are relative to the stage dimensions, so recipes scale to vertical video.
const cameras = [
  {}, { z: .32, d: .8 }, { z: -.25, d: -.8 }, { z: .24 }, { z: -.2 },
  { z: .52, ease: 'crash' }, { z: .38, d: -.95, mode: 'dolly-zoom' },
  { ry: -22, x: .12 }, { ry: 22, x: -.12 }, { x: -.9, ry: 22, blur: 24, ease: 'whip' },
  { rx: -18, y: .16 }, { rx: 18, y: -.16 },
  { x: .22, d: -.65 }, { x: -.22, d: .65 },
  { x: .12, d: -.9 }, { x: -.12, d: .9 },
  { ry: 45, x: .08, mode: 'arc' }, { ry: -45, x: -.08, mode: 'arc' },
  { y: .24, d: -.55 }, { y: -.24, d: .55 },
  { y: .25, z: -.24, rx: 24, d: -.6 }, { y: -.25, z: .24, rx: -24, d: .6 },
  { y: -.03, z: .16, d: .85, mode: 'tracking' },
  { x: -.25, d: -.65, mode: 'tracking' },
  { mode: 'handheld' }, { z: .23, mode: 'pov' },
  { y: .15, r: 12, d: -.8, mode: 'snorricam' },
  { ry: -70, rx: 18, x: -.15, ease: 'whip', mode: 'arc' },
  { mode: 'rack' }, { ry: 72, rx: 38, y: .1, mode: 'arc' },
  { z: -.5, y: .2, rx: 40, d: .65 },
  { x: -.3, y: .2, rx: 42, r: 8 },
  { ry: 115, d: .45, mode: 'arc' },
];

const controls = [
  {}, { y: .18 }, { y: -.18 }, { x: .18 }, { x: -.18 },
  { z: .24 }, { z: -.2 }, { r: -24 }, { r: 24 },
];

const looks = {
  anime: ['#e3f6ff', '#1c315a', 'saturate(1.55) contrast(1.2)', 'cel'],
  claymation: ['#e2c2a4', '#452637', 'saturate(.86) contrast(1.05)', 'clay', 12],
  watercolor: ['#f7f1e1', '#635572', 'saturate(.72) contrast(.86) blur(.45px)', 'paper'],
  'comic-book': ['#ffd75a', '#240d36', 'contrast(1.45) saturate(1.6)', 'dots'],
  'felt-toy': ['#e3d1bf', '#512c4c', 'saturate(.8) contrast(.9)', 'fabric', 12],
  'oil-painting': ['#c6a572', '#3c302e', 'sepia(.23) saturate(1.12)', 'canvas'],
  'brick-toy': ['#ffec98', '#092f66', 'saturate(1.6) contrast(1.12)', 'studs'],
  cyberpunk: ['#150829', '#ff73f5', 'contrast(1.35) saturate(1.78) hue-rotate(22deg)', 'scanlines'],
  'paper-cutout': ['#f4dec4', '#49322e', 'saturate(.9) drop-shadow(3px 5px 2px #36231c66)', 'paper', 12],
  'pencil-sketch': ['#faf6eb', '#3c3839', 'grayscale(1) contrast(1.48)', 'hatch'],
  'film-noir': ['#252426', '#eee6d2', 'grayscale(1) contrast(1.65)', 'vignette'],
  'ukiyo-e': ['#ead4aa', '#1d3e4f', 'sepia(.28) saturate(.78) contrast(1.16)', 'paper'],
  'stained-glass': ['#212046', '#ffe3a1', 'saturate(2) contrast(1.34)', 'glass'],
  'low-poly-3d': ['#d5ede8', '#20455e', 'saturate(1.25) contrast(1.12)', 'facets'],
  charcoal: ['#ece8de', '#302c2b', 'grayscale(1) contrast(1.8)', 'hatch'],
  'pop-art': ['#ff5eb3', '#17143e', 'saturate(2) contrast(1.32)', 'dots'],
};

const grades = [
  'contrast(1.18) saturate(1.25) sepia(.16)',
  'sepia(.4) contrast(.86) saturate(.84)',
  'grayscale(.82) contrast(1.42) sepia(.12) hue-rotate(157deg)',
  'contrast(.78) brightness(1.15) saturate(.74)',
  'grayscale(1) contrast(1.65)',
  'sepia(.3) saturate(1.4) brightness(1.08)',
];

const effectRecipes = {
  deflate: { scaleY: -.72, scaleX: .12 },
  inflate: { scaleY: .22, scaleX: .32 },
  rotate: { camera: { r: 360 } },
  squish: { scaleY: -.52, scaleX: .4 },
  crush: { scaleY: -.82, scaleX: .24 },
  'orbit-360': { camera: { ry: 360, mode: 'arc' } },
  'arc-shot': { camera: cameras[16] },
  'bullet-time': { camera: cameras[32] },
  'crane-down': { camera: cameras[21] },
  'crane-over-head': { camera: { rx: 70, y: .24, z: -.15, mode: 'arc' } },
  'crane-up': { camera: cameras[20] },
  'crash-zoom-in': { camera: cameras[5] },
  'dolly-zoom': { camera: cameras[6] },
};

const n = (value) => Number(value.toFixed(4));
const clamp = (p) => Math.min(1, Math.max(0, p));

function time(progress) {
  if (!Number.isFinite(progress)) throw new TypeError('Il progresso deve essere un numero finito.');
  return clamp(progress);
}

function easing(p, kind) {
  if (kind === 'crash') return 1 - (1 - p) ** 5;
  if (kind === 'whip') return p < .5 ? 4 * p ** 3 : 1 - ((-2 * p + 2) ** 3) / 2;
  return p * p * (3 - 2 * p);
}

function cameraSample(config, t, layer, depth) {
  const { x = 0, y = 0, z = 0, rx = 0, ry = 0, r = 0, blur = 0, d = 0, ease, mode } = config;
  const p = easing(t, ease);
  const near = layer !== 'background';
  const parallax = near ? 1 : .5;
  const shake = ['handheld', 'pov'].includes(mode);
  const stable = mode === 'snorricam' && near;
  const dx = stable ? 0 : x * p * parallax + (shake ? .012 * Math.sin(t * 41) : 0);
  const dy = stable ? 0 : y * p * parallax + (shake ? .009 * Math.sin(t * 59) : 0);
  const scale = 1 + (mode === 'dolly-zoom' && near ? 0 : z) * p;
  const depthShift = stable ? 0 : d * p * depth;
  const focus = mode === 'rack' ? 8 * (near ? p : 1 - p) : blur * Math.sin(Math.PI * p);
  return {
    transform: `translate3d(${n(dx * 100)}%, ${n(dy * 100)}%, ${n(depthShift)}px) rotateX(${n(rx * p)}deg) rotateY(${n(ry * p)}deg) rotateZ(${n(stable ? 0 : r * p)}deg) scale(${n(scale)})`,
    filter: `blur(${n(focus)}px)`,
  };
}

function operation(id) {
  const [app, field, location] = id.split('/');
  const index = Number(location) - 1;
  if (field === 'moves' && app === 'cinema-video' && cameras[index]) return { camera: cameras[index] };
  if (field === 'camera' && app === 'camera-moves' && controls[index]) return { camera: controls[index] };
  if (app === 'mixed-media' && field === 'style') {
    const look = Object.values(looks)[index];
    if (look) return { look };
  }
  if (app === 'color-grade' && field === 'look' && grades[index]) return { grade: grades[index] };
  if (app === 'effects' && field === 'effect') {
    // Posizioni del campo effect nel commit Freefield dichiarato nel catalogo.
    const order = ['angry','crying','laughing','puppies','steam','money-rain','cakeify','crush','deflate','electrify','explode','inflate','rotate','squish','orbit-360','arc-shot','bullet-time','car-chase','crane-down','crane-over-head','crane-up','crash-zoom-in','dolly-zoom','hero-run'];
    const effect = effectRecipes[order[index]];
    if (effect) return effect;
  }
  return undefined;
}

export function hasRecipe(id) {
  return Boolean(operation(id));
}

export function sampleMotion(id, progress, { layer = 'foreground', depth = 120 } = {}) {
  const t = time(progress);
  const recipe = operation(id);
  if (!recipe) throw new RangeError(`Voce senza ricetta eseguibile: ${id}`);
  if (recipe.camera) return cameraSample(recipe.camera, t, layer, depth);
  if (recipe.grade) return { filter: recipe.grade };
  if (recipe.look) {
    const [backgroundColor, color, filter, texture, steps] = recipe.look;
    const phase = steps ? Math.floor(t * steps) / steps : t;
    return {
      stage: { backgroundColor, color },
      asset: { filter, transform: steps ? `translateY(${n(-1.5 * Math.sin(Math.PI * phase))}%)` : undefined },
      texture,
    };
  }
  if (layer === 'background') return {};
  const p = easing(t);
  return { transform: `scale(${n(1 + recipe.scaleX * p)}, ${n(1 + recipe.scaleY * p)})`, transformOrigin: 'center bottom' };
}

export const transitions = ['crossfade', 'whip', 'wipe', 'match-scale'];

export function sampleTransition(name, progress) {
  const t = time(progress);
  const p = easing(t);
  switch (name) {
    case 'crossfade':
      return { from: { opacity: 1 - p }, to: { opacity: p } };
    case 'whip':
      return {
        from: { transform: `translateX(${n(-105 * p)}%)`, filter: `blur(${n(18 * Math.sin(Math.PI * p))}px)` },
        to: { transform: `translateX(${n(105 * (1 - p))}%)`, filter: `blur(${n(18 * Math.sin(Math.PI * p))}px)` },
      };
    case 'wipe':
      return { from: { opacity: 1 }, to: { clipPath: `inset(0 ${n((1 - p) * 100)}% 0 0)` } };
    case 'match-scale':
      return {
        from: { opacity: 1 - p, transform: `scale(${n(1 + .22 * p)})` },
        to: { opacity: p, transform: `scale(${n(.82 + .18 * p)})` },
      };
    default:
      throw new RangeError(`Transizione sconosciuta: ${name}`);
  }
}
