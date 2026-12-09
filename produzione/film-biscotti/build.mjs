// Film «Pasta frolla»: composizione HyperFrames da dati/timeline.json (scritta da `python film.py timeline`).
// Ogni elemento sta su una propria corsia: video (due corsie alternate), cartelli, titoli, dialoghi, musica.
import fs from 'node:fs';

const TL = JSON.parse(fs.readFileSync('dati/timeline.json', 'utf8'));
const f3 = (x) => (+x).toFixed(3);
const W = 1080, H = 1920;
const html = [], regia = [];
const AVORIO = '#f3e6cf', ORO = '#d9b77a';

// ---- apertura
html.push(`      <div id="apertura" class="clip cartello" data-start="0" data-duration="${f3(TL.apertura)}" data-track-index="5" data-timeline-label="Titolo: Pasta frolla">
        <div class="t-pic">un film fatto in casa</div>
        <div id="ap-titolo" class="t-film">PASTA FROLLA</div>
        <div class="filetto"></div>
        <div class="t-data">11 · 10 · 2026</div>
      </div>`);
regia.push(`tl.fromTo('#apertura > *', {opacity: 0, y: 14}, {opacity: 1, y: 0, duration: 1.0, ease: 'power2.out', stagger: 0.25}, 0.25);`,
  `tl.fromTo('#ap-titolo', {scale: 1.07}, {scale: 1, duration: ${f3(TL.apertura)}, ease: 'none'}, 0);`,
  `tl.to('#apertura > *', {opacity: 0, duration: 0.6, ease: 'power1.in'}, ${f3(TL.apertura - 0.7)});`);

// ---- cartelli, clip, dialoghi
let lane = 0, prec = null;
const voci = TL.voci;
voci.forEach((v, i) => {
  if (v.tipo === 'capitolo') {
    const id = `cap-${v.numero}`;
    html.push(`      <div id="${id}" class="clip cartello" data-start="${f3(v.start)}" data-duration="${f3(v.durata)}" data-track-index="5" data-timeline-label="Capitolo ${v.numero}: ${v.titolo}">
        <div class="t-num">${v.numero}</div>
        <div class="t-cap">${v.titolo}</div>
      </div>`);
    regia.push(`tl.fromTo('#${id} > *', {opacity: 0, y: 10}, {opacity: 1, y: 0, duration: 0.7, ease: 'power2.out', stagger: 0.18}, ${f3(v.start + 0.15)});`,
      `tl.to('#${id} > *', {opacity: 0, duration: 0.45, ease: 'power1.in'}, ${f3(v.start + v.durata - 0.5)});`);
    prec = 'cartello';
    return;
  }
  const id = `v${v.clip}`;
  const dopo = voci[i + 1];
  html.push(`      <video id="${id}" class="clip vid" src="clip/${v.clip}.mp4" muted playsinline data-start="${f3(v.start)}" data-duration="${f3(v.durata)}" data-track-index="${1 + lane}" data-timeline-label="${v.tipo} ${v.clip} · ${v.sorgente} ${v.inizio}-${v.fine} s${v.velocita ? ' ×' + v.velocita : ''} · ${v.inquadratura}"></video>`);
  lane = 1 - lane;
  // dissolvenza dal nero dopo un cartello, verso il nero prima di un cartello o della fine
  if (prec === 'cartello' || i === 0) regia.push(`tl.fromTo('#${id}', {opacity: 0}, {opacity: 1, duration: 0.6, ease: 'power1.out'}, ${f3(v.start)});`);
  if (!dopo || dopo.tipo === 'capitolo') regia.push(`tl.to('#${id}', {opacity: 0, duration: ${dopo ? 0.5 : 1.4}, ease: 'power1.in'}, ${f3(v.start + v.durata - (dopo ? 0.5 : 1.4))});`);
  // ponti: leggera spinta in avanti, come un carrello lento
  if (v.tipo === 'ponte') regia.push(`tl.fromTo('#${id}', {scale: 1.0}, {scale: 1.06, duration: ${f3(v.durata)}, ease: 'none'}, ${f3(v.start)});`);
  if (v.tipo === 'dialogo')
    html.push(`      <audio id="a${v.clip}" class="clip" src="audio/d${v.clip}.wav" data-start="${f3(v.start)}" data-duration="${f3(v.durata)}" data-track-index="10" data-volume="1" data-timeline-label="dialogo ${v.clip}"></audio>`);
  prec = v.tipo;
});

// ---- fine
html.push(`      <div id="fine" class="clip cartello" data-start="${f3(TL.fine_clip)}" data-duration="${f3(TL.fine)}" data-track-index="5" data-timeline-label="Fine">
        <div class="t-cap">Fine</div>
        <div class="filetto"></div>
      </div>`);
regia.push(`tl.fromTo('#fine > *', {opacity: 0, y: 10}, {opacity: 1, y: 0, duration: 1.0, ease: 'power2.out', stagger: 0.3}, ${f3(TL.fine_clip + 0.3)});`,
  `tl.to('#fine > *', {opacity: 0, duration: 0.8}, ${f3(TL.totale - 0.9)});`);

// ---- musica (ducking già applicato da film.py, un brano per parte)
TL.musiche.forEach((m, j) => html.push(`      <audio id="musica-${j + 1}" class="clip" src="${m.file}" data-start="${f3(m.start)}" data-duration="${f3(m.durata)}" data-track-index="${11 + j % 2}" data-volume="1" data-timeline-label="musica: ${m.titolo} (Kevin MacLeod, CC BY)"></audio>`));

const out = `<!doctype html>
<html lang="it">
  <head>
    <meta charset="utf-8">
    <title>Pasta frolla</title>
    <script src="lib/gsap.min.js"></script>
    <style>
      @font-face { font-family: 'EB Garamond'; src: url('lib/fonts/EBGaramond-400.woff2') format('woff2'); font-weight: 400; }
      @font-face { font-family: 'EB Garamond'; src: url('lib/fonts/EBGaramond-700.woff2') format('woff2'); font-weight: 700; }
      html, body { margin: 0; background: #000; }
      #root { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: #000; }
      .vid { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; transform-origin: 50% 45%; }
      .cartello { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
        background: radial-gradient(ellipse at 50% 48%, #1a1410 0%, #000 70%); color: ${AVORIO}; font-family: 'EB Garamond', Georgia, serif; text-align: center; }
      .t-film { font-weight: 700; font-size: 92px; letter-spacing: 0.16em; margin-left: 0.18em; line-height: 1.05; }
      .t-pic { font-size: 40px; letter-spacing: 0.32em; margin-left: 0.32em; color: ${ORO}; margin-bottom: 30px; text-transform: lowercase; }
      .t-data { font-size: 40px; letter-spacing: 0.4em; margin-left: 0.4em; color: ${ORO}; }
      .filetto { width: 220px; height: 2px; background: ${ORO}; opacity: 0.8; margin: 34px 0; }
      .t-num { font-size: 58px; letter-spacing: 0.4em; margin-left: 0.4em; color: ${ORO}; margin-bottom: 18px; }
      .t-cap { font-size: 96px; font-weight: 400; letter-spacing: 0.02em; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${f3(TL.totale)}" data-width="${W}" data-height="${H}" data-fps="24">
${html.join('\n')}
    </div>
    <script>
      const tl = gsap.timeline({paused: true});
      ${regia.join('\n      ')}
      window.__timelines = window.__timelines || {};
      window.__timelines['main'] = tl;
    </script>
  </body>
</html>
`;
fs.writeFileSync('index.html', out);
console.log(`ok: ${(TL.totale / 60).toFixed(2)} min, ${voci.filter((v) => v.tipo !== 'capitolo').length} clip, ${TL.musiche.length} brani`);
