// Crea index.html per un concept 2D (SVG/canvas) montato con lib/monta2d.mjs:
// node lib/pagina2d.mjs <cartella_concept> "<titolo>" [durata_s=7]
// I font OFL della challenge sono dichiarati con @font-face (Inter, Archivo Black, JetBrains Mono, EB Garamond).
import { writeFileSync } from 'node:fs';
import { join, basename, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [dir, titolo, durArg = '7'] = process.argv.slice(2);
const D = +durArg, chiave = basename(dir).slice(0, 3).toLowerCase();
const html = `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<title>${titolo}</title>
<style>
  @font-face { font-family: 'Inter'; font-weight: 400; src: url('lib/fonts/Inter-400.woff2') format('woff2'); }
  @font-face { font-family: 'Inter'; font-weight: 700; src: url('lib/fonts/Inter-700.woff2') format('woff2'); }
  @font-face { font-family: 'Archivo Black'; src: url('lib/fonts/ArchivoBlack-Regular.ttf') format('truetype'); }
  @font-face { font-family: 'JetBrains Mono'; src: url('lib/fonts/JetBrainsMono-400.woff2') format('woff2'); }
  @font-face { font-family: 'EB Garamond'; font-weight: 400; src: url('lib/fonts/EBGaramond-400.woff2') format('woff2'); }
  @font-face { font-family: 'EB Garamond'; font-weight: 700; src: url('lib/fonts/EBGaramond-700.woff2') format('woff2'); }
  html, body { margin: 0; background: #000; }
  #root { position: relative; width: 1920px; height: 1080px; overflow: hidden; }
  #scena { position: absolute; inset: 0; }
  #scena > svg, #scena > canvas { position: absolute; inset: 0; width: 1920px; height: 1080px; display: block; }
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${D}" data-width="1920" data-height="1080" data-fps="60">
  <div id="scena" class="clip" data-timeline-label="${titolo}" data-start="0" data-duration="${D}" data-track-index="1"></div>
</div>
<script src="lib/gsap.min.js"></script>
<script type="importmap">{"imports":{"three":"./lib/three/three.module.js","three/addons/":"./lib/three/addons/"}}</script>
<script type="module">
  import { monta } from './lib/monta2d.mjs';
  import costruisci from './scena.mjs';
  const D = ${D};
  window.__timelines = window.__timelines || {};
  window.__timelines['main'] = gsap.timeline({paused: true}).set({}, {}, D);
  monta({chiave: '${chiave}', durata: D, costruisci: () => costruisci({D, w: 1920, h: 1080, root: document.getElementById('scena'), lib: './lib'})});
</script>
</body>
</html>
`;
writeFileSync(join(dir, 'index.html'), html);
execFileSync('node', [join(dirname(fileURLToPath(import.meta.url)), 'prepara-hf.mjs'), dir], { stdio: 'inherit' });
