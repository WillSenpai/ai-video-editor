// Interprete della MotionSpec, indipendente dal motore. Usato da:
//  - runtimes/remotion (campiona a ogni fotogramma con useCurrentFrame)
//  - runtimes/hyperframes/gsap-adapter.mjs (traduce i segmenti in tween GSAP)
// Unità: tempo in fotogrammi interi; translate in % del box dell'elemento (o px se unit = "px").
import {easing, easingValido} from './easing.mjs';

const DIREZIONI = {up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0]}; // da dove parte: "up" = sale dal basso

const isRef = (v) => v && typeof v === 'object' && !Array.isArray(v) && 'param' in v;

/** Unisce default e override, controlla i tipi. Restituisce {valori, errori}. */
export function risolviParametri(spec, override = {}) {
  const valori = {}, errori = [];
  for (const [id, p] of Object.entries(spec.parameters || {})) {
    let v = id in override && override[id] !== undefined && override[id] !== '' ? override[id] : p.default;
    switch (p.type) {
      case 'integer': case 'number':
        v = Number(v);
        if (!Number.isFinite(v)) errori.push(`${id}: non è un numero`);
        if (p.type === 'integer' && !Number.isInteger(v)) errori.push(`${id}: deve essere intero (fotogrammi)`);
        if (p.min !== undefined && v < p.min) errori.push(`${id}: ${v} < min ${p.min}`);
        if (p.max !== undefined && v > p.max) errori.push(`${id}: ${v} > max ${p.max}`);
        break;
      case 'boolean': v = v === true || v === 'true'; break;
      case 'enum': if (!p.options.includes(v)) errori.push(`${id}: "${v}" non è tra ${p.options.join(', ')}`); break;
      case 'easing': if (!easingValido(v)) errori.push(`${id}: easing "${v}" non valido`); break;
      case 'color': if (!/^(#[0-9a-fA-F]{3,8}|transparent|rgba?\(.+\))$/.test(String(v))) errori.push(`${id}: colore "${v}" non valido`); break;
      default: v = String(v);
    }
    valori[id] = v;
  }
  for (const id of Object.keys(override)) if (!(id in (spec.parameters || {}))) errori.push(`${id}: parametro inesistente`);
  return {valori, errori};
}

/** Risolve un valore: numero, array, {param, scale?, direction?, unit?, map?} o stringa. */
export function risolviValore(v, P) {
  if (Array.isArray(v)) return v.map((x) => risolviValore(x, P)); // es. [0, {"param": "ampiezza"}, 2]
  if (v && typeof v === 'object' && typeof v.template === 'string') {
    // {template: "linear-gradient(90deg, {a} 0%, {b} 50%)"}: ogni {nome} diventa il valore del parametro; {nome|px} aggiunge l'unità
    return v.template.replace(/\{(\w+)(?:\|(\w+))?\}/g, (_, nome, unita) => `${P[nome]}${unita || ''}`);
  }
  if (!isRef(v)) return v;
  let x = P[v.param];
  // {param, fallback, url}: se il parametro è vuoto usa il valore di ripiego (es. un gradiente al posto dell'immagine mancante)
  if (v.fallback !== undefined) return x ? (v.url ? `url("${x}")` : x) : v.fallback;
  if (v.map) return risolviValore(v.map[x], P); // i valori della mappa possono contenere altri riferimenti. es. {"param": "forma", "map": {"cerchio": "M…", "spunta": "M…"}}
  if (v.scale !== undefined) x = x * v.scale;
  if (v.direction) { const d = DIREZIONI[P[v.direction]] || [0, 0]; return [d[0] * x, d[1] * x]; }
  if (v.unit) return `${x}${v.unit}`;
  return x;
}

const specchia = (nome) => { const f = easing(nome); return (t) => 1 - f(1 - t); };

/**
 * Restituisce la spec risolta: durata in fotogrammi, elementi, tracce con keyframe in fotogrammi interi
 * ed easing già trasformati in funzioni. `override` = valori dei parametri.
 */
export function risolviSpec(spec, override = {}) {
  const {valori: P, errori} = risolviParametri(spec, override);
  if (errori.length) throw new Error(`Parametri non validi per ${spec.slug}:\n - ${errori.join('\n - ')}`);
  const durata = Math.round(risolviValore(spec.duration, P));
  const fps = spec.canvas.fps;
  const inverti = spec.playback?.reverseWhen ? P[spec.playback.reverseWhen.param] === spec.playback.reverseWhen.equals : false;
  const easingInverso = inverti && spec.playback.reverseEasing ? risolviValore(spec.playback.reverseEasing, P) : null;

  const elementi = spec.elements.map((e, i) => {
    const stile = Object.fromEntries(Object.entries(e.style || {}).map(([k, v]) => [k, risolviValore(v, P)]));
    const testo = e.text !== undefined ? String(risolviValore(e.text, P)) : undefined;
    // un figlio per carattere, o per parola (lo spazio resta attaccato alla parola che lo precede)
    const figli = e.type === 'text-split' ? (risolviValore(e.split, P) === 'words' ? testo.match(/\S+\s*/g) || [] : [...testo]) : null;
    // attributi SVG (d, viewBox, stroke, strokeWidth, fill, strokeLinecap…): valori o riferimenti a parametri
    const attributi = Object.fromEntries(Object.entries(e.attrs || {}).map(([k, v]) => [k, risolviValore(v, P)]));
    if (e.type === 'repeater') {
      // ripetitore: N copie di un riquadro; `style` descrive la copia (non il contenitore), le tracce agiscono su ogni copia
      const n = Math.max(1, Math.round(Number(risolviValore(e.count ?? 1, P))));
      return {...e, stile: {}, stileFiglio: stile, testo, figli: Array(n).fill(''), attributi, ordine: i};
    }
    return {...e, stile, testo, figli, attributi, ordine: i};
  });

  const tracce = [];
  for (const tr of spec.tracks) {
    if (tr.enabledBy && !P[tr.enabledBy]) continue;
    const el = elementi.find((e) => e.id === tr.element);
    const n = el.figli ? el.figli.length : 1;
    const stagger = tr.stagger ? Math.round(risolviValore(tr.stagger, P)) : 0;
    // staggerOrder (Randomize Order del range selector di After Effects): rango di partenza di ogni figlio
    const ordine = ordineStagger(tr.staggerOrder !== undefined ? risolviValore(tr.staggerOrder, P) : 'normal', n, Number(risolviValore(tr.seed ?? 1, P)) || 1);
    const ultimoRango = ordine ? Math.max(...ordine) : n - 1;
    // Convenzione After Effects: una durata di D fotogrammi occupa i fotogrammi 0..D-1, quindi t = 1 cade su D-1.
    // Con lo stagger ogni figlio ha una finestra di durataFiglio fotogrammi e l'ultimo finisce su D-1.
    const durataFiglio = durata - stagger * ultimoRango;
    if (durataFiglio < 2) throw new Error(`${spec.slug}: stagger ${stagger} × ${ultimoRango} lascia meno di 2 fotogrammi per figlio (durata ${durata})`);
    let kf = tr.keyframes.map((k) => ({
      t: Number(risolviValore(k.t, P)),
      valore: risolviValore(k.value, P),
      passo: k.step !== undefined ? risolviValore(k.step, P) : null, // step del singolo keyframe (tracking animato)
      nomeEasing: k.easing !== undefined ? risolviValore(k.easing, P) : 'linear',
    }));
    let fn = kf.map((k) => easing(k.nomeEasing));
    if (inverti) {
      // tempo invertito: t -> 1-t; il segmento (i -> i+1) diventa (i+1 -> i) con easing specchiato o quello di uscita
      const rev = kf.map((k) => ({...k, t: 1 - k.t})).reverse();
      const fnRev = [easing('linear')];
      const nomiRev = ['linear'];
      for (let i = 1; i < rev.length; i++) {
        const orig = kf[kf.length - i]; // keyframe d'arrivo del segmento originale corrispondente
        fnRev.push(easingInverso ? easing(easingInverso) : specchia(orig.nomeEasing));
        nomiRev.push(easingInverso || `mirror(${orig.nomeEasing})`);
      }
      kf = rev.map((k, i) => ({...k, nomeEasing: nomiRev[i]}));
      fn = fnRev;
    }
    const keyframes = kf.map((k, i) => ({frame: Math.round(k.t * (durataFiglio - 1)), valore: k.valore, passo: k.passo, easing: fn[i], nomeEasing: k.nomeEasing}));
    tracce.push({elemento: tr.element, proprieta: tr.property, unita: tr.unit || '', stagger, ordine, figli: n, keyframes, seme: Number(risolviValore(tr.seed ?? 1, P)) || 1, formato: {decimals: tr.decimals, prefix: tr.prefix, suffix: tr.suffix}, coloreOmbra: tr.shadowColor ? risolviValore(tr.shadowColor, P) : null,
      passo: tr.step !== undefined ? risolviValore(tr.step, P) : null, // incremento per copia (ripetitore): valore_i = valore + passo × i
      // stepOrigin 'center': valore_i = valore + passo × (i - (n-1)/2), come il Tracking di After Effects su un paragrafo centrato
      centroPasso: tr.stepOrigin !== undefined && risolviValore(tr.stepOrigin, P) === 'center' ? (n - 1) / 2 : 0,
      // maskPath: sfumatura (px), inversione e spazio delle coordinate del tracciato (default: tutta la composizione)
      maskOpts: tr.property === 'maskPath' ? {feather: Number(risolviValore(tr.maskFeather ?? 0, P)) || 0, invert: !!risolviValore(tr.maskInvert ?? false, P), viewBox: tr.maskViewBox || [spec.canvas.width, spec.canvas.height]} : null});
  }
  // posterizeFps: il movimento avanza a scatti (es. 12 fps in una composizione a 30), come Posterize Time di After Effects
  const posterize = spec.posterizeFps !== undefined ? Number(risolviValore(spec.posterizeFps, P)) || 0 : 0;
  return {slug: spec.slug, id: spec.id, fps, durata, posterize, campionatore: richiedeCampionatore(spec, posterize), larghezza: spec.canvas.width, altezza: spec.canvas.height, parametri: P, invertita: inverti, elementi, tracce};
}

/** '#rrggbb', '#rgb', '#rrggbbaa' o 'rgba(...)' → [r, g, b, a]. */
export function rgba(c) {
  const s = String(c).trim();
  let m = s.match(/^#([0-9a-f]{3,8})$/i);
  if (m) {
    let h = m[1];
    if (h.length <= 4) h = [...h].map((x) => x + x).join('');
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
  }
  m = s.match(/^rgba?\(([^)]+)\)$/i);
  if (m) { const p = m[1].split(',').map(Number); return [p[0], p[1], p[2], p[3] ?? 1]; }
  if (s === 'transparent') return [0, 0, 0, 0];
  throw new Error(`colore non interpolabile: ${c}`);
}
const rgbaCss = ([r, g, b, a]) => `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${+a.toFixed(4)})`;
const eColore = (v) => typeof v === 'string' && /^(#|rgb|transparent)/i.test(v);
// interpolazione lineare in RGB, come fa GSAP: i due motori danno lo stesso colore
/** Interpola due tracciati SVG con la stessa struttura (stessi comandi, stesso numero di numeri): morph tra forme. */
const SPLIT_D = /(-?\d*\.?\d+(?:e-?\d+)?)/gi;
const eTracciato = (v) => typeof v === 'string' && /^[MmLlHhVvCcSsQqTtAaZz]/.test(v.trim());
function lerpTracciato(a, b, u) {
  const pa = a.split(SPLIT_D), pb = b.split(SPLIT_D);
  if (pa.length !== pb.length) throw new Error('morph: i due tracciati devono avere la stessa struttura (stessi comandi e numero di punti)');
  return pa.map((tok, i) => (i % 2 === 1 ? +(Number(tok) + (Number(pb[i]) - Number(tok)) * u).toFixed(3) : tok)).join('');
}
const lerp = (a, b, u) => (eTracciato(a) ? lerpTracciato(a, b, u) : eColore(a) ? rgbaCss(rgba(a).map((x, i) => x + (rgba(b)[i] - x) * u))
  : Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * u) : a + (b - a) * u);

/** Rumore 1D liscio e deterministico in [-1, 1] (value noise con seme): base del wiggle, niente Math.random. */
export function rumore(seme, x) {
  const h = (n) => { const v = Math.sin(n * 127.1 + seme * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return h(i) * (1 - u) + h(i + 1) * u;
}

/** Proprietà che GSAP non sa interpolare come tween: in HyperFrames richiedono il campionatore (hf-seek). */
export const PROPRIETA_CAMPIONATE = ['startOffset', 'dash', 'wiggle', 'd', 'chars', 'counter', 'stdDeviation', 'displaceScale', 'baseFrequency', 'seed', 'shift', 'mask', 'maskInv', 'maskPath']; // mask: GSAP interpola male le stringhe radial-gradient (provato con edge-blur-mask: il livello spariva a metà)
export function richiedeCampionatore(spec, posterize = spec.posterizeFps ? 1 : 0) {
  if (posterize) return true;
  if (spec.tracks.some((t) => PROPRIETA_CAMPIONATE.includes(t.property))) return true;
  // blur e ombra scrivono entrambi `filter`: insieme sullo stesso elemento servono il campionatore
  const perEl = {};
  for (const t of spec.tracks) if (['blur', 'shadow'].includes(t.property)) perEl[t.element] = (perEl[t.element] || 0) + 1;
  return Object.values(perEl).some((n) => n > 1);
}

/** Aggiunge `passo × i` al valore (numero o vettore); colori e stringhe restano invariati. Con i = 0 il valore non cambia. */
export function conPasso(v, passo, i) {
  if (passo === null || passo === undefined || !i) return v;
  if (Array.isArray(v)) return v.map((x, j) => (typeof x === 'number' ? x + (Array.isArray(passo) ? passo[j] ?? 0 : passo) * i : x));
  return typeof v === 'number' && typeof passo === 'number' ? v + passo * i : v;
}

/**
 * Ordine di partenza dei figli di uno stagger: null = in sequenza (0, 1, 2…); altrimenti il rango di ogni figlio.
 * 'random' = permutazione deterministica dal seme (Randomize Order + Random Seed), 'reverse' = dall'ultimo,
 * 'center' = dal centro verso i bordi (i figli simmetrici partono insieme), 'edges' = dai bordi verso il centro.
 */
export function ordineStagger(modo, n, seme = 1) {
  if (!modo || modo === 'normal' || n < 2) return null;
  const idx = [...Array(n).keys()];
  if (modo === 'reverse') return idx.map((i) => n - 1 - i);
  if (modo === 'center' || modo === 'edges') {
    const d = idx.map((i) => Math.abs(i - (n - 1) / 2));
    const livelli = [...new Set(d)].sort((a, b) => (modo === 'center' ? a - b : b - a));
    return d.map((x) => livelli.indexOf(x));
  }
  if (modo === 'random') {
    let a = (Math.floor(seme * 9973) >>> 0) || 1; // xorshift32 con seme: stesso ordine in Remotion e HyperFrames
    const r = () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; };
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    const rango = Array(n); idx.forEach((figlio, k) => (rango[figlio] = k));
    return rango;
  }
  throw new Error(`staggerOrder sconosciuto: ${modo} (normal, random, reverse, center, edges)`);
}
export const rangoStagger = (traccia, i) => (traccia.ordine ? traccia.ordine[i] : i);

/** Valore di una traccia al fotogramma `f` (per il figlio `i` se la traccia ha stagger o passo). */
export const campiona = (traccia, f, i = 0) => conPasso(campionaBase(traccia, f, i), traccia.passo, i - (traccia.centroPasso || 0));
function campionaBase(traccia, f, i = 0) {
  const c = i - (traccia.centroPasso || 0);
  const k = traccia.keyframes.map((kk) => (kk.passo === null || kk.passo === undefined ? kk : {...kk, valore: conPasso(kk.valore, kk.passo, c)}));
  const x = f - rangoStagger(traccia, i) * traccia.stagger;
  if (x <= k[0].frame) return k[0].valore;
  for (let j = 1; j < k.length; j++) {
    // keyframe sullo stesso fotogramma (scatto): vince l'ultimo, come il tween di durata zero di GSAP in HyperFrames
    if (x <= k[j].frame && !(x === k[j].frame && j + 1 < k.length && k[j + 1].frame === k[j].frame)) {
      const span = k[j].frame - k[j - 1].frame;
      const u = span <= 0 ? 1 : (x - k[j - 1].frame) / span;
      return lerp(k[j - 1].valore, k[j].valore, k[j].easing(u));
    }
  }
  return k[k.length - 1].valore;
}

/** Stato completo di un elemento al fotogramma f: {opacity, translate, scale, rotate, blur}. */
export function statoElemento(risolta, idElemento, f, i = 0) {
  // Posterize Time: il fotogramma campionato avanza a scatti di fps/posterize
  if (risolta.posterize) { const passo = risolta.fps / risolta.posterize; f = Math.floor(f / passo + 1e-9) * passo; }
  const s = {};
  for (const tr of risolta.tracce) if (tr.elemento === idElemento) {
    s[tr.proprieta] = {valore: campiona(tr, f, i), unita: tr.unita, coloreOmbra: tr.coloreOmbra, formato: tr.formato, maskOpts: tr.maskOpts};
    if (tr.proprieta === 'wiggle') {
      // [ampiezzaX px, ampiezzaY px, frequenza Hz, ampiezza rotazione °]: come il Wiggly Selector di After Effects,
      // offset di rumore diverso per ogni figlio (seme + i)
      const [ax, ay, hz, ar = 0] = s.wiggle.valore, t = (f / risolta.fps) * hz, seme = tr.seme + i * 7.31;
      s.wiggle.offset = [ax * rumore(seme, t), ay * rumore(seme + 101.9, t), ar * rumore(seme + 57.3, t)];
    }
  }
  return s;
}

/** Converte lo stato in stile CSS (usato da Remotion; HyperFrames usa le proprietà GSAP equivalenti). */
export function statoInCss(s) {
  const css = {};
  const tf = [];
  // Stesso ordine di GSAP: translate → translate3d(…z) → rotate(Z) → rotateY → rotateX → scale
  if (s.translate) { const [x, y] = s.translate.valore; const u = s.translate.unita || '%'; tf.push(`translate(${x}${u}, ${y}${u})`); }
  if (s.wiggle) tf.push(`translate(${s.wiggle.offset[0]}px, ${s.wiggle.offset[1]}px) rotate(${s.wiggle.offset[2]}deg)`);
  if (s.translateZ) tf.push(`translateZ(${s.translateZ.valore}px)`);
  if (s.rotate) tf.push(`rotate(${s.rotate.valore}deg)`);
  if (s.rotateY) tf.push(`rotateY(${s.rotateY.valore}deg)`);
  if (s.rotateX) tf.push(`rotateX(${s.rotateX.valore}deg)`);
  // scaleX/scaleY: scala su un asse (Uniform Scale spento in After Effects); non usarle insieme a `scale` sullo stesso elemento
  if (s.scale) tf.push(`scale(${s.scale.valore})`);
  else if (s.scaleX || s.scaleY) tf.push(`scale(${s.scaleX ? s.scaleX.valore : 1}, ${s.scaleY ? s.scaleY.valore : 1})`);
  if (tf.length) css.transform = tf.join(' ');
  if (s.opacity) css.opacity = s.opacity.valore;
  const filtri = [];
  if (s.blur) filtri.push(`blur(${s.blur.valore}px)`);
  if (s.shadow) filtri.push(ombraInCss(s.shadow.valore, s.shadow.coloreOmbra));
  if (filtri.length) css.filter = filtri.join(' ');
  if (s.trim) Object.assign(css, trimInCss(s.trim.valore));
  if (s.clip) css.clipPath = clipInCss(s.clip.valore);
  if (s.clipCircle) { const [r, cx, cy] = s.clipCircle.valore; css.clipPath = `circle(${r}% at ${cx}% ${cy}%)`; }
  if (s.width) css.width = `${s.width.valore}px`;
  if (s.height) css.height = `${s.height.valore}px`;
  if (s.radius) css.borderRadius = `${s.radius.valore}px`;
  if (s.bgPos) css.backgroundPosition = `${s.bgPos.valore[0]}% ${s.bgPos.valore[1]}%`;
  if (s.mask) css.WebkitMaskImage = css.maskImage = maskInCss(s.mask.valore, false);
  if (s.maskInv) css.WebkitMaskImage = css.maskImage = maskInCss(s.maskInv.valore, true);
  if (s.maskPath) Object.assign(css, maskPathInCss(s.maskPath.valore, s.maskPath.maskOpts));
  // svg-text: `dash` = lunghezza visibile del contorno in px (Stroke con End animato sui contorni delle lettere);
  // `startOffset` (testo lungo un tracciato) è un attributo di <textPath>, lo applicano gli adapter.
  if (s.dash) { css.strokeDasharray = `${Math.max(0, s.dash.valore)} 100000`; css.strokeDashoffset = 0; }
  if (s.color) css.color = s.color.valore;
  if (s.background) css.backgroundColor = s.background.valore;
  return css;
}

/**
 * Trim Paths di After Effects su un <path pathLength="1">: [inizio, fine] in 0..1.
 * Tratteggio "(fine-inizio) 2" con offset -inizio: il trattino copre esattamente [inizio, fine], il vuoto (2) il resto.
 * Entrambi i valori sono lineari in inizio e fine, quindi GSAP che interpola queste stringhe con lo stesso easing
 * della traccia dà lo stesso risultato del campionamento di Remotion.
 */
export function trimInCss([inizio, fine]) {
  const lung = Math.max(0, fine - inizio);
  return {strokeDasharray: `${lung} 2`, strokeDashoffset: `${-inizio}`};
}

/**
 * Maschera ellittica sfumata: [cx %, cy %, rx %, ry %, sfumatura %]. Normale = visibile dentro l'ellisse; invertita = visibile
 * fuori (per sfocare o scurire solo i bordi, come una maschera invertita con feather su un adjustment layer).
 */
export function maskInCss([cx, cy, rx, ry, f], inverti) {
  const dentro = Math.max(0, 100 - f);
  return inverti
    ? `radial-gradient(ellipse ${rx}% ${ry}% at ${cx}% ${cy}%, transparent ${dentro}%, #000 100%)`
    : `radial-gradient(ellipse ${rx}% ${ry}% at ${cx}% ${cy}%, #000 ${dentro}%, transparent 100%)`;
}

/**
 * Maschera a forma libera: un tracciato SVG (coordinate nello spazio `viewBox`, di norma la composizione) usato come maschera alfa.
 * Il tracciato è animabile come `d` (morph fra tracciati con la stessa struttura). `feather` = sfumatura del bordo in px,
 * `invert` = visibile fuori dalla forma (regola evenodd sul rettangolo intero + tracciato). Stesso codice per Remotion e HyperFrames:
 * l'immagine SVG è un data URI, quindi il browser la disegna uguale in entrambi.
 */
export function maskPathInCss(d, {feather = 0, invert = false, viewBox = [1080, 1920]} = {}) {
  const [w, h] = viewBox;
  const percorso = invert ? `M0 0H${w}V${h}H0Z ${d}` : d;
  const filtro = feather > 0 ? `<defs><filter id="f" filterUnits="userSpaceOnUse" x="${-w}" y="${-h}" width="${3 * w}" height="${3 * h}"><feGaussianBlur stdDeviation="${feather}"/></filter></defs>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${filtro}<path d="${percorso}" fill="#000" fill-rule="${invert ? 'evenodd' : 'nonzero'}"${feather > 0 ? ' filter="url(#f)"' : ''}/></svg>`;
  const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  return {WebkitMaskImage: url, maskImage: url, WebkitMaskSize: '100% 100%', maskSize: '100% 100%', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat'};
}

/** clip: [alto, destra, basso, sinistra] in % → inset() (wipe e reveal rettangolari, come una maschera animata). */
export const clipInCss = ([a, d, b, s]) => `inset(${a}% ${d}% ${b}% ${s}%)`;
/** shadow: [x px, y px, sfocatura px, opacità 0..1] con il colore della traccia (shadowColor) → drop-shadow (ombra o bagliore). */
export function ombraInCss([x, y, r, a], colore = '#000000') {
  const [cr, cg, cb] = rgba(colore);
  return `drop-shadow(${x}px ${y}px ${r}px rgba(${cr}, ${cg}, ${cb}, ${+a.toFixed(4)}))`;
}

/**
 * Filtri SVG animabili (elemento di tipo `filter`, attrs.tipo): primitive identiche nei due motori.
 * Tracce sul filtro: stdDeviation [x, y] (sfocatura direzionale), displaceScale, baseFrequency, seed.
 * Un altro elemento lo usa con style.filter = "url(#<id del filtro>)".
 */
export function primitiveFiltro(tipo, v = {}) {
  const sd = v.stdDeviation ?? [0, 0], bf = v.baseFrequency ?? 0.02, seme = Math.floor((v.seed ?? 1) + 1e-4), sc = v.displaceScale ?? 0;
  switch (tipo) {
    case 'directional-blur': return [['feGaussianBlur', {in: 'SourceGraphic', stdDeviation: `${sd[0]} ${sd[1]}`, edgeMode: 'none'}]];
    case 'displace': return [['feTurbulence', {type: 'fractalNoise', baseFrequency: bf, numOctaves: 2, seed: seme, result: 'rumore'}],
      ['feDisplacementMap', {in: 'SourceGraphic', in2: 'rumore', scale: sc, xChannelSelector: 'R', yChannelSelector: 'G'}]];
    case 'grain': return [['feTurbulence', {type: 'fractalNoise', baseFrequency: bf, numOctaves: 1, seed: seme, stitchTiles: 'stitch', result: 'rumore'}],
      ['feColorMatrix', {in: 'rumore', type: 'saturate', values: 0}]];
    case 'chromatic': { // aberrazione cromatica: canale rosso spostato di +shift, blu di -shift (px), verde fermo
      const sh = v.shift ?? 0, m = (r, g, b) => `${r} 0 0 0 0  0 ${g} 0 0 0  0 0 ${b} 0 0  0 0 0 1 0`;
      return [['feColorMatrix', {in: 'SourceGraphic', type: 'matrix', values: m(1, 0, 0), result: 'r'}],
        ['feOffset', {in: 'r', dx: sh, dy: 0, result: 'r2'}],
        ['feColorMatrix', {in: 'SourceGraphic', type: 'matrix', values: m(0, 1, 0), result: 'g'}],
        ['feColorMatrix', {in: 'SourceGraphic', type: 'matrix', values: m(0, 0, 1), result: 'b'}],
        ['feOffset', {in: 'b', dx: -sh, dy: 0, result: 'b2'}],
        ['feBlend', {in: 'r2', in2: 'g', mode: 'screen', result: 'rg'}],
        ['feBlend', {in: 'rg', in2: 'b2', mode: 'screen'}]];
    }
    case 'posterize': { // Posterize di After Effects: v.levels livelli per canale (statico)
      const n = Math.max(2, Math.round(v.levels ?? 8)), t = Array.from({length: n}, (_, k) => +(k / (n - 1)).toFixed(4)).join(' ');
      return [['feComponentTransfer', {in: 'SourceGraphic'}, [['feFuncR', {type: 'discrete', tableValues: t}], ['feFuncG', {type: 'discrete', tableValues: t}], ['feFuncB', {type: 'discrete', tableValues: t}]]]];
    }
    case 'threshold': { // CC Threshold: bianco sopra la soglia di luminanza v.threshold (0..1), nero sotto
      const s = Math.min(1, Math.max(0, v.threshold ?? 0.5)), t = Array.from({length: 100}, (_, k) => (k / 100 < s ? 0 : 1)).join(' ');
      return [['feColorMatrix', {in: 'SourceGraphic', type: 'matrix', values: '0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0', result: 'luma'}],
        ['feComponentTransfer', {in: 'luma'}, [['feFuncR', {type: 'discrete', tableValues: t}], ['feFuncG', {type: 'discrete', tableValues: t}], ['feFuncB', {type: 'discrete', tableValues: t}]]]];
    }
    case 'pixelate': { // Mosaic: blocchi di v.blockSize px (statico): campiona il pixel centrale di ogni blocco e lo espande
      const b = Math.max(2, Math.round(v.blockSize ?? 20)), m = b / 2;
      return [['feFlood', {x: m - 0.5, y: m - 0.5, width: 1, height: 1, result: 'punto'}],
        ['feComposite', {in: 'punto', width: b, height: b, result: 'cella'}],
        ['feTile', {in: 'cella', result: 'griglia'}],
        ['feComposite', {in: 'SourceGraphic', in2: 'griglia', operator: 'in', result: 'campione'}],
        ['feMorphology', {in: 'campione', operator: 'dilate', radius: m}]];
    }
    default: throw new Error(`filtro sconosciuto: ${tipo}`);
  }
}
/** Valori correnti delle tracce di un filtro al fotogramma f. */
export function statoFiltro(R, id, f) {
  const s = statoElemento(R, id, f), v = {};
  for (const k of ['stdDeviation', 'displaceScale', 'baseFrequency', 'seed', 'shift']) if (s[k]) v[k] = s[k].valore;
  return v;
}
/** Testo visibile per chars (macchina da scrivere) e counter (contatore numerico). */
export function testoCampionato(el, s, tr = {}) {
  if (s.counter) { const d = tr.decimals ?? 0; return `${tr.prefix ?? ''}${Number(s.counter.valore).toFixed(d)}${tr.suffix ?? ''}`; }
  if (s.chars) return [...(el.testo || '')].slice(0, Math.round(s.chars.valore)).join('');
  return el.testo;
}

/** Stile di base per tipo di elemento (identico nei due motori). */
export function stileBase(el) {
  const base = {
    frame: {position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'},
    mask: {overflow: 'hidden', display: 'inline-block', lineHeight: 1.1},
    text: {display: 'inline-block', whiteSpace: 'pre', lineHeight: 1.1},
    'text-split': {display: 'inline-block', whiteSpace: 'pre', lineHeight: 1.1},
    shape: {display: 'block', flexShrink: 0},
    repeater: {position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', transformStyle: 'preserve-3d'},
    // gruppo = Null di After Effects: contenitore a tutto quadro, i figli ereditano trasformazioni e prospettiva 3D
    group: {position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', transformStyle: 'preserve-3d'},
    grain: {position: 'absolute', inset: 0, pointerEvents: 'none'},
    image: {display: 'block', flexShrink: 0, backgroundSize: 'cover', backgroundPosition: 'center'},
    svg: {display: 'block', overflow: 'visible', flexShrink: 0},
    'svg-text': {}, // testo SVG dentro un elemento svg: posizione e stile dagli attributi (x, y, fontSize, fill, stroke…)
    path: {},
  }[el.type] || {};
  // Ordine dei livelli come in After Effects: ogni elemento è posizionato e ha z-index pari alla sua posizione nell'elenco, così un figlio
  // absolute non copre più i fratelli successivi (CSS disegna i posizionati sopra i non posizionati). Lo stile della spec può sovrascrivere.
  return {position: 'relative', zIndex: el.ordine ?? 0, ...base, ...el.stile};
}

/** Variabili del pannello HyperFrames generate dai parametri della spec. */
export function variabiliHyperframes(spec) {
  return Object.entries(spec.parameters).map(([id, p]) => {
    const v = {id, label: p.label || id, default: p.default};
    if (p.type === 'integer' || p.type === 'number') Object.assign(v, {type: 'number', min: p.min, max: p.max, step: p.type === 'integer' ? 1 : p.step ?? 0.01});
    else if (p.type === 'enum') Object.assign(v, {type: 'enum', options: p.options.map((o) => ({value: o, label: o}))});
    else if (p.type === 'easing') Object.assign(v, {type: 'enum', options: (p.suggested || [p.default]).map((o) => ({value: o, label: o}))});
    else if (p.type === 'color') v.type = 'color';
    else if (p.type === 'boolean') v.type = 'boolean';
    else v.type = 'string';
    return v;
  });
}
