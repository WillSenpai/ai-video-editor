import { readFile, writeFile } from 'node:fs/promises';
const entry = new URL('./pilot/index.html', import.meta.url);
let html = await readFile(entry, 'utf8');
html = html.replace('<script src="gsap.min.js">', '<script>window.__timelines={}</script><script src="gsap.min.js">');
html = html.replace('data-composition-id=', 'data-preview-id=');
html += `<script>
const clips = [...document.querySelectorAll('[data-track-index][data-duration]')];
function seek(time) {
  window.__timelines.main.seek(time);
  for (const clip of clips) {
    const start = +clip.dataset.start;
    clip.style.display = time >= start && time < start + +clip.dataset.duration ? '' : 'none';
  }
}
window.addEventListener('message', event => {
  if (event.source === window.parent && Number.isFinite(event.data?.position)) seek(event.data.position);
});
seek(0);
</script>`;
await writeFile(new URL('./pilot/preview.html', import.meta.url), html);
const captions = [...html.matchAll(/<div id="cap\d+" class="cap clip" data-start="([\d.]+)" data-duration="([\d.]+)" data-track-index="8"><span>(.*?)<\/span><\/div>/g)]
  .map(([, start, duration, text]) => ({ start: Number(start), end: Number(start) + Number(duration), text }));
await writeFile(new URL('./pilot/captions.js', import.meta.url),
  'window.PilotCaptions = ' + JSON.stringify(captions).replace(/</g, '\\u003c') + ';\n');

