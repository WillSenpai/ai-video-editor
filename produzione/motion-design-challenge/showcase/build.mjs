// Showcase della Motion Design Challenge (muto, 1920 × 1080, 60 fps). Uso: node showcase/build.mjs  ·  SHOWCASE_SET=stili per i 20 stili combinati
// Copia gli MP4 di prova più recenti e i fotogrammi hero in assets/, genera index.html (clip video tagliati con
// data-media-start, transizioni GSAP diverse, etichette delle tecniche) e storyboard.md con i tempi mm:ss.mmm
// per l'approvazione di William prima dell'export finale.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const R = path.resolve(DIR, '..');
// SHOWCASE_SET=stili: showcase dei 20 stili combinati (combo-backgrounds) nel progetto showcase-stili/
const STILI = process.env.SHOWCASE_SET === 'stili';
const OUT = STILI ? path.join(R, 'showcase-stili') : DIR;
const f3 = (n) => Math.round(n * 1000) / 1000;
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(3).padStart(6, '0')}`;
const INTRO = 3.6, SEG = 3.5, TR = 0.5, OUTRO = 5.0;

const concetti = (STILI ? ['combo-backgrounds'] : ['3d-backgrounds', '2d-backgrounds']).flatMap((d) => fs.readdirSync(path.join(R, d)).sort().map((n) => path.join(R, d, n)));
// SHOWCASE_PARZIALE=1: salta i concept senza render (solo per collaudare il montaggio)
const daUsare = concetti.filter((c) => !process.env.SHOWCASE_PARZIALE || (fs.existsSync(path.join(c, 'renders')) && fs.readdirSync(path.join(c, 'renders')).some((f) => f.endsWith('.mp4'))));
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
const C = daUsare.map((c, i) => {
  const cj = JSON.parse(fs.readFileSync(path.join(c, 'concept.json'), 'utf8'));
  const prove = fs.readdirSync(path.join(c, 'renders')).filter((f) => /^prova-v[\d.]+\.mp4$/.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (!prove.length) throw new Error('manca il render di ' + cj.id);
  fs.copyFileSync(path.join(c, 'renders', prove.at(-1)), path.join(OUT, 'assets', `${cj.id}.mp4`));
  fs.copyFileSync(path.join(R, 'previews', `${cj.id}-hero.png`), path.join(OUT, 'assets', `${cj.id}-hero.png`));
  const hero = cj.fasi.find((f) => f.nome.startsWith('hero')) || cj.fasi[2];
  const mid = (hero.da + hero.a) / 2;
  const mediaStart = f3(Math.min(Math.max(mid - 1.9, 0.2), 7 - (SEG + TR) - 0.05));
  const start = f3(INTRO + i * SEG - TR);                 // il primo parte 0,5 s prima: riempie la cornice dell'intro
  const dur = f3(SEG + TR);
  const col = Object.values(cj.palette).flat().find((x) => typeof x === 'string' && x.startsWith('#') && x !== '#000000') || '#ffffff';
  return { ...cj, prova: prove.at(-1), mediaStart, start, dur, col, n: i + 1, tags: cj.tecniche.slice(0, 2).map((t) => t.split('(')[0].trim()) };
});
const N = C.length, COL = STILI ? 5 : 6;
const TITOLO = STILI ? 'Stili Combinati' : 'Motion Design Challenge';
const SOTTO = STILI ? `${N} STILI COMBINATI · 16 COPPIE + 4 ORIGINALI · 1920 × 1080 · 60 FPS` : `${N} BACKGROUND · 10 IN 3D · 12 IN 2D · 1920 × 1080 · 60 FPS`;
const dim = (c) => STILI ? (/three|blender/i.test(c.motore) ? '3D' : '2D') : (c.id.startsWith('A') ? '3D' : '2D');
const TOT = f3(INTRO + C.length * SEG + OUTRO - TR);
const TIPI = ['iris', 'wipe', 'push', 'split', 'zoom', 'fette', 'diagonale'];
// scelte motivate: il glitch entra con il taglio glitch, l'esplosione con lo zoom, il vetro con l'iride…
const PREF = STILI ? { C16: 'fette', C05: 'iris', C10: 'zoom', C04: 'wipe', C20: 'iris', C13: 'split', C17: 'diagonale', C02: 'zoom' } : { A05: 'fette', B10: 'fette', A07: 'zoom', A03: 'iris', A04: 'zoom', B05: 'wipe', B07: 'push', B09: 'split', B02: 'iris', A08: 'diagonale' };
C.forEach((c, i) => { c.trans = i === 0 ? 'cornice' : PREF[c.id] || TIPI[i % TIPI.length]; });

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const video = C.map((c, i) => `    <div class="seg" id="s${i}" style="z-index:${10 + i}"><video id="v${i}" class="clip media" src="assets/${c.id}.mp4" muted playsinline data-start="${c.start}" data-duration="${c.dur}" data-media-start="${c.mediaStart}" data-track-index="${10 + i}" data-timeline-label="${c.id} · ${esc(c.titolo)} (${c.trans})"></video></div>`).join('\n');
const etichette = C.map((c, i) => `    <div class="lab" id="l${i}"><div class="lab-in"><span class="id">${c.id} · ${String(c.n).padStart(2, '0')}/${N} · ${dim(c)}</span><span class="tit">${esc(c.titolo)}</span><span class="tag">${c.tags.map(esc).join('  ·  ')}</span></div></div>`).join('\n');
const tessere = C.map((c, i) => `      <div class="tess" id="t${i}" style="background-image:url(assets/${c.id}-hero.png)"></div>`).join('\n');

const html = `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<title>${TITOLO} · Showcase</title>
<style>
  @font-face { font-family: 'Inter'; font-weight: 400; src: url('lib/fonts/Inter-400.woff2') format('woff2'); }
  @font-face { font-family: 'Inter'; font-weight: 700; src: url('lib/fonts/Inter-700.woff2') format('woff2'); }
  @font-face { font-family: 'JetBrains Mono'; src: url('lib/fonts/JetBrainsMono-400.woff2') format('woff2'); }
  html, body { margin: 0; background: #000; }
  #root { position: relative; width: 1920px; height: 1080px; overflow: hidden; background: #07070a; font-family: Inter; color: #f2efe8; }
  .seg { position: absolute; inset: 0; will-change: clip-path, transform; }
  .seg video { position: absolute; inset: 0; width: 1920px; height: 1080px; object-fit: cover; }
  .barra { position: absolute; top: 0; bottom: 0; width: 70px; z-index: 60; opacity: 0; }
  .lab { position: absolute; left: 72px; bottom: 64px; z-index: 70; overflow: hidden; padding: 4px 0; }
  .lab-in { display: flex; flex-direction: column; gap: 6px; background: rgba(7,7,10,0.55); padding: 14px 20px 16px; backdrop-filter: blur(6px); border-left: 3px solid #f2efe8; }
  .id { font-family: 'JetBrains Mono'; font-size: 17px; letter-spacing: 1px; opacity: 0.8; }
  .tit { font-weight: 700; font-size: 44px; letter-spacing: -0.5px; line-height: 1; }
  .tag { font-family: 'JetBrains Mono'; font-size: 17px; opacity: 0.85; }
  #intro { position: absolute; inset: 0; z-index: 5; display: flex; align-items: center; justify-content: center; }
  #linea { position: absolute; left: 50%; top: 50%; height: 2px; width: 0; background: #f2efe8; transform: translate(-50%, -50%); }
  #tit { position: absolute; left: 0; right: 0; top: 380px; text-align: center; overflow: hidden; height: 140px; }
  #tit span { display: inline-block; font-weight: 700; font-size: 118px; letter-spacing: -3px; }
  #sub { position: absolute; left: 0; right: 0; top: 590px; text-align: center; font-family: 'JetBrains Mono'; font-size: 24px; letter-spacing: 3px; opacity: 0; }
  #cont { position: absolute; right: 72px; top: 56px; font-family: 'JetBrains Mono'; font-size: 20px; z-index: 80; letter-spacing: 2px; }
  #cornice { position: absolute; z-index: 9; border: 2px solid #f2efe8; left: 50%; top: 50%; width: 0; height: 0; transform: translate(-50%, -50%); opacity: 0; }
  #outro { position: absolute; inset: 0; z-index: 90; background: #07070a; opacity: 0; }
  #mosaico { position: absolute; left: ${STILI ? 250 : 72}px; right: ${STILI ? 250 : 72}px; top: 150px; display: grid; grid-template-columns: repeat(${COL}, 1fr); gap: 10px; }
  .tess { aspect-ratio: 16 / 9; background-size: cover; background-position: center; opacity: 0; }
  #fine { position: absolute; left: 72px; bottom: 70px; font-weight: 700; font-size: 64px; letter-spacing: -1.5px; opacity: 0; }
  #fine small { display: block; font-family: 'JetBrains Mono'; font-weight: 400; font-size: 20px; letter-spacing: 2px; margin-top: 10px; opacity: 0.8; }
  #nero { position: absolute; inset: 0; background: #000; z-index: 100; opacity: 0; }
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${TOT}" data-width="1920" data-height="1080" data-fps="60">
  <div id="intro"><div id="linea"></div><div id="tit"><span>${TITOLO}</span></div><div id="sub">${SOTTO}</div></div>
  <div id="cornice"></div>
${video}
  <div class="barra" id="barra"></div>
${etichette}
  <div id="cont">00 / ${N}</div>
  <div id="outro">
    <div id="mosaico">
${tessere}
    </div>
    <div id="fine">${N} / ${N}<small>BLENDER CYCLES · THREE.JS · GLSL · SVG · CANVAS — HYPERFRAMES</small></div>
  </div>
  <div id="nero"></div>
</div>
<script src="lib/gsap.min.js"></script>
<script>
  const C = ${JSON.stringify(C.map((c) => ({ id: c.id, start: c.start, dur: c.dur, trans: c.trans, col: c.col, n: c.n })))};
  const tl = gsap.timeline({ paused: true });
  const q = (s) => document.querySelector(s);
  // introduzione: linea, titolo a maschera, sottotitolo, poi la linea diventa la cornice del primo clip
  tl.to('#linea', { width: 1240, duration: 0.8, ease: 'expo.inOut' }, 0.15);
  tl.from('#tit span', { yPercent: 105, duration: 0.9, ease: 'expo.out' }, 0.6);
  tl.to('#sub', { opacity: 1, duration: 0.6, ease: 'power2.out' }, 1.2);
  tl.to('#sub', { letterSpacing: '6px', duration: 1.6, ease: 'sine.inOut' }, 1.2);
  tl.to(['#tit span'], { yPercent: -105, duration: 0.45, ease: 'power3.in' }, 2.4);
  tl.to('#sub', { opacity: 0, duration: 0.35, ease: 'sine.inOut' }, 2.4);
  tl.to('#linea', { opacity: 0, duration: 0.25, ease: 'sine.inOut' }, 3.0);
  tl.set('#cornice', { width: 1240, height: 2 }, 3.0);
  tl.to('#cornice', { opacity: 1, duration: 0.2, ease: 'sine.out' }, 3.0);
  tl.to('#cornice', { height: 698, width: 1240, duration: 0.35, ease: 'expo.out' }, 3.05);
  tl.fromTo('#s0', { clipPath: 'inset(35.4% 17.7% 35.4% 17.7%)', opacity: 0 }, { clipPath: 'inset(17.7% 17.7% 17.7% 17.7%)', opacity: 1, duration: 0.4, ease: 'power3.out', immediateRender: true }, 3.1);
  tl.fromTo('#s0', { clipPath: 'inset(17.7% 17.7% 17.7% 17.7%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.55, ease: 'expo.inOut', immediateRender: false }, 3.6);   // fromTo: il valore calcolato «inset(17.7%)» non si interpola
  tl.to('#cornice', { width: 1920, height: 1080, opacity: 0, duration: 0.55, ease: 'expo.inOut' }, 3.6);
  // transizioni in entrata (il clip i entra sopra il clip i-1)
  C.forEach((c, i) => {
    const s = '#s' + i, t = c.start, d = 0.5;
    if (i === 0) return;
    const prev = '#s' + (i - 1);
    switch (c.trans) {
      case 'iris': tl.fromTo(s, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', duration: d, ease: 'power3.inOut', immediateRender: false }, t); break;
      case 'wipe':
        tl.fromTo(s, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: d, ease: 'expo.inOut', immediateRender: false }, t);
        tl.fromTo('#barra', { left: -70, opacity: 1, backgroundColor: c.col }, { left: 1920, duration: d, ease: 'expo.inOut', immediateRender: false }, t);
        tl.set('#barra', { opacity: 0 }, t + d); break;
      case 'push':
        tl.fromTo(s, { xPercent: 100 }, { xPercent: 0, duration: d, ease: 'expo.inOut', immediateRender: false }, t);
        tl.fromTo(prev, { xPercent: 0 }, { xPercent: -35, duration: d, ease: 'expo.inOut', immediateRender: false }, t);
        tl.set(prev, { xPercent: 0 }, t + d + 0.01); break;
      case 'split': tl.fromTo(s, { clipPath: 'inset(0% 50% 0% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: d, ease: 'power3.inOut', immediateRender: false }, t); break;   // expo.out apriva il 21% al primo fotogramma
      case 'zoom': tl.fromTo(s, { scale: 1.35, opacity: 0, filter: 'blur(24px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: d, ease: 'power3.out', immediateRender: false }, t); break;
      case 'fette':   // apertura orizzontale dal centro con scorrimento: continua, nessuno scatto
        tl.fromTo(s, { clipPath: 'inset(50% 0% 50% 0%)', x: 60 }, { clipPath: 'inset(0% 0% 0% 0%)', x: 0, duration: d, ease: 'expo.inOut', immediateRender: false }, t);
        break;
      case 'diagonale': tl.fromTo(s, { clipPath: 'polygon(0% 0%, 0% 0%, 0% 0%, 0% 0%)' }, { clipPath: 'polygon(0% 0%, 200% 0%, 100% 100%, -100% 100%)', duration: d, ease: 'power3.inOut', immediateRender: false }, t); break;
    }
  });
  // etichette e contatore
  C.forEach((c, i) => {
    const l = '#l' + i + ' .lab-in', t0 = c.start + (i ? 0.45 : 1.1), t1 = c.start + c.dur - 0.35;
    tl.set(l, { yPercent: 110 }, 0);
    tl.fromTo(l, { yPercent: 110 }, { yPercent: 0, duration: 0.45, ease: 'expo.out', immediateRender: false }, t0);
    tl.fromTo(l, { yPercent: 0 }, { yPercent: 110, duration: 0.3, ease: 'expo.in', immediateRender: false }, t1);
    tl.set('#cont', { textContent: String(c.n).padStart(2, '0') + ' / ${N}' }, c.start + (i ? 0.25 : 0.9));
  });
  // chiusura: mosaico dei 22 fotogrammi hero, poi «${N} / ${N}» e nero
  const tOut = ${f3(INTRO + C.length * SEG - TR)};
  tl.to('#outro', { opacity: 1, duration: 0.4, ease: 'power2.inOut' }, tOut);
  tl.to('#cont', { opacity: 0, duration: 0.3 }, tOut);
  C.forEach((c, i) => tl.fromTo('#t' + i, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.6)', immediateRender: true }, tOut + 0.25 + (i % ${COL}) * 0.05 + Math.floor(i / ${COL}) * 0.12));
  tl.fromTo('#fine', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', immediateRender: true }, tOut + 1.6);
  tl.to('#nero', { opacity: 1, duration: 0.7, ease: 'power2.in' }, ${f3(TOT - 0.75)});
  tl.set({}, {}, ${TOT});
  window.__timelines = window.__timelines || {};
  window.__timelines['main'] = tl;
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(OUT, 'index.html'), html);

// storyboard per l'approvazione dell'export finale
let sb = `# Showcase · storyboard per l'approvazione (muto, ${mmss(TOT)})\n\nGenerato da \`showcase/build.mjs\`. Ogni modifica a questo storyboard dopo l'approvazione la invalida.\n\n| Inizio | Fine | Elemento | Sorgente | Transizione in entrata | Testi a schermo |\n|---|---|---|---|---|---|\n`;
sb += `| ${mmss(0)} | ${mmss(INTRO + 0.6)} | Introduzione: linea, titolo a maschera, sottotitolo, la linea diventa la cornice del primo clip | grafica HTML | — | «${TITOLO}» · «${SOTTO}» |\n`;
C.forEach((c) => {
  sb += `| ${mmss(c.start)} | ${mmss(c.start + c.dur)} | ${c.id} ${c.titolo} | ${c.id}.mp4 (${c.prova}) da ${c.mediaStart.toFixed(3)} s | ${c.trans} | «${c.id} · ${String(c.n).padStart(2, '0')}/${N} · ${dim(c)}» · «${c.titolo}» · «${c.tags.join('  ·  ')}» · contatore «${String(c.n).padStart(2, '0')} / ${N}» |\n`;
});
sb += `| ${mmss(INTRO + C.length * SEG - TR)} | ${mmss(TOT)} | Chiusura: mosaico ${COL} × ${Math.ceil(N / COL)} dei ${N} fotogrammi hero, titolo, dissolvenza al nero | previews/*-hero.png | dissolvenza | «${N} / ${N}» · «BLENDER CYCLES · THREE.JS · GLSL · SVG · CANVAS — HYPERFRAMES» |\n`;
sb += `\nAudio: nessuno (showcase muto, decisione di William del 28/11/2026).\n`;
fs.writeFileSync(path.join(R, 'documentation', STILI ? 'storyboard-showcase-stili.md' : 'storyboard-showcase.md'), sb);
console.log('showcase:', C.length, 'clip ·', mmss(TOT));
