import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';

const pilot = new URL('./pilot/', import.meta.url);
const variant = new URL('./apertura-camera/', import.meta.url);
await mkdir(variant, { recursive: true });
const source = await readFile(new URL('index.html', pilot), 'utf8');
const section = /(<section id="s1"[^>]+>).*?<\/section>/s;
if (!section.test(source)) throw new Error('Scena s1 assente');

const style = `
#s1 .opening-camera { position:absolute; inset:0; transform-origin:50% 46%; }
#s1 .opening-card { position:absolute; inset:620px 105px auto; }
#s1 .opening-rule { height:5px; width:135px; background:#b74c29; margin:0 0 32px; transform-origin:left; }
#s1 .opening-name { margin:0; font:800 136px/.95 "Arial",sans-serif; letter-spacing:-.075em; }
#s1 .opening-claude { display:block; }
#s1 .opening-code { display:block; color:#b74c29; }
#s1 .opening-question { margin:26px 0 0; font: italic 72px/1.05 Georgia,serif; }
#s1 .opening-question span { display:block; }
#s1 .opening-answer { display:flex; align-items:center; gap:18px; margin-top:42px; font:750 40px/1.1 "Arial",sans-serif; }
#s1 .opening-answer::before { content:""; display:block; width:12px; height:12px; background:#b74c29; }
`;
const mark = `<div class="opening-camera"><div class="opening-card">
  <div class="opening-rule"></div>
  <h1 class="opening-name"><span class="opening-claude">Claude</span><span class="opening-code">Code</span></h1>
  <p class="opening-question"><span class="opening-lead">È davvero</span><span class="opening-end">il migliore?</span></p>
  <div class="opening-answer">DIPENDE DAL COMPITO</div>
</div></div>`;
const motion = `
MotionSystem.reveal(tl, '#s1 .opening-rule', {at:0.69,axis:'x',distance:0,duration:.34});
MotionSystem.reveal(tl, '#s1 .opening-claude', {at:0.69,axis:'x',distance:20,duration:.35});
MotionSystem.reveal(tl, '#s1 .opening-code', {at:1.21,axis:'x',distance:20,duration:.28});
tl.from('#s1 .opening-lead',{opacity:0,duration:.25},1.55);
tl.from('#s1 .opening-end',{opacity:0,duration:.25},2.19);
tl.fromTo('#s1 .opening-camera',{scale:.93,y:38},{scale:1.1,y:-56,duration:3.8,ease:'power2.inOut'},.69);
tl.from('#s1 .opening-answer',{opacity:0,duration:.35},4.49);
`;
const html = source
  .replace(section, (_, start) => start + mark + '</section>')
  .replace('</style>', style + '</style>')
  .replace(/^(?:tl\.(?:from|to)|MotionSystem\.reveal)\(tl, '#s1[^\r\n]*|^tl\.(?:from|to)\('#s1[^\r\n]*/gm, '')
  .replace("window.__timelines['main']=tl;", motion + "\nwindow.__timelines['main']=tl;");
await writeFile(new URL('index.html', variant), html);
for (const name of ['gsap.min.js', 'voce.m4a', 'motion.js', 'hyperframes.json']) {
  await copyFile(new URL(name, pilot), new URL(name, variant));
}
const pilotPreview = await readFile(new URL('preview.html', pilot), 'utf8');
const previewScript = pilotPreview.slice(pilotPreview.lastIndexOf('<script>'));
const preview = html
  .replace('<script src="gsap.min.js">','<script>window.__timelines={}</script><script src="gsap.min.js">')
  .replace('data-composition-id=', 'data-preview-id=');
await writeFile(new URL('preview.html', variant), preview + previewScript);
await writeFile(new URL('meta.json', variant), JSON.stringify({ id: 'claude-code-apertura-camera', name: 'Claude Code · Apertura camera' }));

