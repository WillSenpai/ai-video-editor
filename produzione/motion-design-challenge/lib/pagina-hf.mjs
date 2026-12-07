// Crea index.html per un concept HyperFrames con scena.mjs (3D/shader su canvas):
// node lib/pagina-hf.mjs <cartella_concept> "<titolo>" [durata_s=7]
// La pagina monta scena.mjs con kit.monta (protocollo hf-seek); poi esegue prepara-hf (lib/ del concept).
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
  html, body { margin: 0; background: #000; }
  #root { position: relative; width: 1920px; height: 1080px; overflow: hidden; }
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${D}" data-width="1920" data-height="1080" data-fps="60">
  <div id="L0" class="clip" data-timeline-label="${titolo}" data-start="0" data-duration="${D}" data-track-index="1" style="position:absolute;inset:0"><canvas id="c3d" width="1920" height="1080" style="display:block;width:100%;height:100%"></canvas></div>
</div>
<script src="lib/gsap.min.js"></script>
<script type="importmap">{"imports":{"three":"./lib/three/three.module.js","three/addons/":"./lib/three/addons/"}}</script>
<script type="module">
  import kit from './lib/kit3d.mjs';
  import costruisci from './scena.mjs';
  const D = ${D};
  window.__timelines = window.__timelines || {};
  window.__timelines['main'] = gsap.timeline({paused: true}).set({}, {}, D);
  kit.monta({chiave: '${chiave}', durata: D, costruisci: () => costruisci({D, w: 1920, h: 1080, canvas: document.getElementById('c3d'), kit, THREE: kit.THREE})});
</script>
</body>
</html>
`;
writeFileSync(join(dir, 'index.html'), html);
execFileSync('node', [join(dirname(fileURLToPath(import.meta.url)), 'prepara-hf.mjs'), dir], { stdio: 'inherit' });
