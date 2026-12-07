import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.resolve(here, '../../videos/claude-code-hyperframes');
const out = path.join(here, 'pilot');
await mkdir(out, { recursive: true });
let html = await readFile(path.join(source, 'index.html'), 'utf8');

function insertAfter(needle, addition) {
  if (html.split(needle).length !== 2) throw new Error('Struttura sorgente imprevista: ' + needle);
  html = html.replace(needle, needle + addition);
}
insertAfter('<script src="gsap.min.js"></script>', '<script src="motion.js"></script>');
html = html.replace('</style>', `
#s1 .word-claude, #s1 .word-code, #s1 .question-lead, #s1 .question-end {overflow:hidden}
#s3 .page {width:495px;left:104px}
#s3 .trail {position:absolute;left:644px;top:670px;display:grid;gap:20px;width:316px}
#s3 .trail-card {display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;padding:14px 16px;background:#fffefa;border:3px solid #cbbcaa;border-radius:9px;font:700 28px "Arial",sans-serif}
#s3 .trail-track {grid-row:2;grid-column:1 / -1;height:5px;background:#b74c29}
#s3 .trail-result {text-align:right;color:#87401c}
#s6 .correct {padding:12px 20px;background:#f4ddc8;border-left:8px solid #b74c29}
</style>`);
insertAfter('<div class="side-label lab3">CONTROLLA</div>', `
<div class="trail">
  <div class="trail-card step-a"><span>Progetto</span><div class="trail-track"></div><span class="trail-result">Esplora</span></div>
  <div class="trail-card step-b"><span>File</span><div class="trail-track"></div><span class="trail-result">Modifica</span></div>
  <div class="trail-card step-c"><span>Pagina</span><div class="trail-track"></div><span class="trail-result">Controlla</span></div>
</div>`);
html = html.replace(/^tl\.from\('#s1 \.(word-claude|word-code|question-lead|question-end)'[^\r\n]+/gm, '');
html = html.replace(/^tl\.from\('#s3 \.lab[123]'[^\r\n]+/gm, '');
html = html.replace(/<div class="side-label lab[123]">[^<]+<\/div>/g, '');
html = html.replace(/^tl\.from\('#s6 \.(strike|correct)'[^\r\n]+/gm, '');
const marks = `
MotionSystem.reveal(tl, '#s1 .word-claude', {at:0.69});
MotionSystem.reveal(tl, '#s1 .word-code', {at:1.21});
MotionSystem.reveal(tl, '#s1 .question-lead', {at:1.55,axis:'x'});
MotionSystem.reveal(tl, '#s1 .question-end', {at:2.19,axis:'x'});
MotionSystem.propagate(tl, [
  { at:26.77, card:'#s3 .step-a', track:'#s3 .step-a .trail-track', result:'#s3 .step-a .trail-result' },
  { at:27.89, card:'#s3 .step-b', track:'#s3 .step-b .trail-track', result:'#s3 .step-b .trail-result' },
  { at:30.93, card:'#s3 .step-c', track:'#s3 .step-c .trail-track', result:'#s3 .step-c .trail-result' }
]);
tl.to('#s3 .pagehero', {backgroundColor:'#87401c',height:124,duration:.45,ease:'power2.inOut'}, 27.89);
MotionSystem.correction(tl, {at:73.41,strike:'#s6 .strike',replacement:'#s6 .correct'});
`;
insertAfter('window.__timelines[', '');
html = html.replace(/window\.__timelines\[/, marks + 'window.__timelines[');
await writeFile(path.join(out, 'index.html'), html);
for (const file of ['gsap.min.js', 'voce.m4a', 'hyperframes.json']) {
  await copyFile(path.join(source, file), path.join(out, file));
}
await copyFile(path.join(here, 'motion.js'), path.join(out, 'motion.js'));
await writeFile(path.join(out, 'meta.json'), JSON.stringify({ id: 'claude-code-motion-pilot', name: 'Claude Code · confronto motion' }, null, 2));
console.log(out);


