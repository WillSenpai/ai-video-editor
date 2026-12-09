// Prova isolata della scena prezzi (frasi 43-44 del reel): il prezzo si stacca dalla pagina vera e diventa un flusso.
// Tempi relativi a 71.31 s del reel: «dollaro» 0.33, «mandi» 2.04, «tre» 2.69, «risponde» 3.97, fine 4.40.
import fs from 'node:fs';
const C = {avorio: '#f5efe6', accento: '#2f6bff', soldi: '#ff7a1a', nero: '#0b0b0e', inchiostro: '#141414', giallo: '#f2c230'};
const DUR = 4.4, T = {dollaro: 0.33, mandi: 2.04, tre: 2.69, risponde: 3.97};
const f = (n) => +n.toFixed(3);
// pagina larga 1620 px (immagine 1720 px a 4x): fattore 0.942 sui pixel dell'immagine
const K = 1620 / 1720, TOP = 520 - 12056 * K;
const R1 = {x: 124 * K, y: 12056 * K + TOP, w: 754 * K, h: 112 * K}, R3 = {x: 560 * K, y: 12180 * K + TOP, w: 794 * K, h: 112 * K};
const PAD = [16, 24], SC = 1.25;
const centro = (r) => (1080 - (r.w + PAD[1] * 2)) / 2;
const IN = ['un', 'dol', 'laro', 'ogni', 'mil', 'ione', 'di', 'token'];
const OUT = ['tre', 'per', 'ogni', 'mil', 'ione', 'che', 'ti', 'ris', 'pon', 'de'];
const tw = [];
const at = (s) => tw.push(s);

// 1. «dollaro»: la pagina si attenua, la riga $1 si stacca
at(`tl.to('#velo', {opacity: 0.8, duration: 0.45, ease: 'power2.out'}, ${T.dollaro});`);
at(`tl.to('#pagina', {filter: 'blur(7px)', scale: 1.04, duration: 0.6, ease: 'power2.out'}, ${T.dollaro});`);
at(`tl.to('#ev1', {opacity: 0, duration: 0.2}, ${T.dollaro});`);
at(`tl.fromTo('#r1', {x: 0, y: 0, scale: 1, boxShadow: '0 0 0 rgba(0,0,0,0)'}, {x: ${f(centro(R1) - (R1.x - PAD[1]))}, y: ${f(250 - (R1.y - PAD[0]))}, scale: ${SC}, boxShadow: '0 30px 60px rgba(0,0,0,0.45)', duration: 0.55, ease: 'power4.out'}, ${T.dollaro + 0.04});`);
at(`tl.fromTo('#r1 .sott', {scaleX: 0}, {scaleX: 1, duration: 0.25, ease: 'power3.out'}, ${T.dollaro + 0.5});`);
// schema TU -> ERGO
at(`tl.fromTo('#tu', {opacity: 0, x: -60}, {opacity: 1, x: 0, duration: 0.4, ease: 'power4.out'}, ${T.dollaro + 0.35});`);
at(`tl.fromTo('#ergo', {opacity: 0, x: 60}, {opacity: 1, x: 0, duration: 0.4, ease: 'power4.out'}, ${T.dollaro + 0.45});`);
at(`tl.fromTo('#corsia', {scaleX: 0}, {scaleX: 1, duration: 0.4, ease: 'power3.inOut'}, ${T.dollaro + 0.5});`);
IN.forEach((_, i) => {
  const a = T.dollaro + 0.75 + i * 0.19;
  at(`tl.fromTo('#gi${i}', {x: 330, opacity: 0}, {x: 720, duration: 1.0, ease: 'none'}, ${f(a)});`);
  at(`tl.to('#gi${i}', {opacity: 1, duration: 0.12}, ${f(a)});`);
  at(`tl.to('#gi${i}', {opacity: 0, scale: 0.5, duration: 0.14, ease: 'power2.in'}, ${f(a + 0.88)});`);
});
at(`tl.fromTo('#ergo', {scale: 1}, {scale: 1.06, duration: 0.09, yoyo: true, repeat: 7, ease: 'sine.inOut'}, ${f(T.dollaro + 1.7)});`);
// barra «mandi» = 1 unità
at(`tl.fromTo('#b1-riga', {opacity: 0, y: 20}, {opacity: 1, y: 0, duration: 0.3, ease: 'power3.out'}, ${f(T.dollaro + 0.9)});`);
at(`tl.fromTo('#b1', {scaleX: 0}, {scaleX: 1, duration: 0.7, ease: 'power2.out'}, ${f(T.dollaro + 1.1)});`);
at(`tl.fromTo('#v1', {opacity: 0, x: -20}, {opacity: 1, x: 0, duration: 0.25, ease: 'back.out(2)'}, ${f(T.dollaro + 1.7)});`);

// 2. «tre»: la riga $3 si stacca e prende il primo piano, il flusso si inverte
at(`tl.to('#r1', {y: '-=150', scale: 1.0, opacity: 0.55, duration: 0.45, ease: 'power3.inOut'}, ${T.tre - 0.05});`);
at(`tl.fromTo('#r3', {x: 0, y: 0, scale: 1, opacity: 0, boxShadow: '0 0 0 rgba(0,0,0,0)'}, {x: ${f(centro(R3) - (R3.x - PAD[1]))}, y: ${f(270 - (R3.y - PAD[0]))}, scale: ${SC}, opacity: 1, boxShadow: '0 30px 60px rgba(0,0,0,0.45)', duration: 0.55, ease: 'power4.out'}, ${T.tre});`);
at(`tl.fromTo('#r3 .sott', {scaleX: 0}, {scaleX: 1, duration: 0.25, ease: 'power3.out'}, ${T.tre + 0.45});`);
at(`tl.to('#flusso-in', {opacity: 0.3, duration: 0.3}, ${T.tre});`);
OUT.forEach((_, i) => {
  const a = T.tre + 0.1 + i * 0.1;
  at(`tl.fromTo('#go${i}', {x: 700, opacity: 0}, {x: 330, duration: 0.6, ease: 'none'}, ${f(a)});`);
  at(`tl.to('#go${i}', {opacity: 1, duration: 0.08}, ${f(a)});`);
  at(`tl.to('#go${i}', {opacity: 0, scale: 0.5, duration: 0.1, ease: 'power2.in'}, ${f(a + 0.5)});`);
});
at(`tl.fromTo('#tu', {scale: 1}, {scale: 1.06, duration: 0.08, yoyo: true, repeat: 9, ease: 'sine.inOut'}, ${f(T.tre + 0.6)});`);
// barra «risponde» = 3 unità, contatore 1 -> 3 sulle tacche
at(`tl.fromTo('#b3-riga', {opacity: 0, y: 20}, {opacity: 1, y: 0, duration: 0.3, ease: 'power3.out'}, ${f(T.tre + 0.15)});`);
at(`tl.fromTo('#b3', {scaleX: 0}, {scaleX: 1, duration: 1.0, ease: 'power2.inOut'}, ${f(T.tre + 0.3)});`);
at(`(() => { const o = {v: 0}; tl.fromTo(o, {v: 0}, {v: 3, duration: 1.0, ease: 'power2.inOut', onUpdate: () => { document.getElementById('n3').textContent = Math.max(1, Math.ceil(o.v - 0.001)); }}, ${f(T.tre + 0.3)}); })();`);
at(`tl.fromTo('#v3', {opacity: 0}, {opacity: 1, duration: 0.15}, ${f(T.tre + 0.35)});`);
at(`tl.fromTo('#v3', {scale: 1.6, rotation: -8}, {scale: 1, rotation: 0, duration: 0.28, ease: 'back.out(3)', immediateRender: false}, ${f(T.tre + 1.3)});`);
at(`tl.fromTo('#schema', {x: 0}, {keyframes: [{x: -10}, {x: 8}, {x: -5}, {x: 0}], duration: 0.22, ease: 'none'}, ${f(T.tre + 1.32)});`);
// caption simulata
at(`tl.set('#cap1', {opacity: 0}, ${T.tre - 0.12}); tl.set('#cap2', {opacity: 1}, ${T.tre - 0.12});`);

const rit = (id, r, src, ev) =>
  `<i id="${ev}" class="ev" style="left:${f(r.x - 6)}px;top:${f(r.y - 2)}px;width:${f(r.w + 12)}px;height:${f(r.h + 4)}px"></i>` +
  `<div id="${id}" class="rit" style="left:${f(r.x - PAD[1])}px;top:${f(r.y - PAD[0])}px"><img src="${src}" alt="" style="width:${f(r.w)}px;height:${f(r.h)}px"><i class="sott"></i></div>`;
const html = `<!doctype html>
<html lang="it"><head><meta charset="UTF-8"><meta name="viewport" content="width=1080, height=1920">
<script src="lib/gsap.min.js"></script>
<style>
  html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #fff; font-family: 'Archivo Black', sans-serif; }
  #scena { position: absolute; inset: 0; overflow: hidden; }
  #pagina { position: absolute; left: 0; top: ${f(TOP)}px; width: 1620px; transform-origin: 540px ${f(520 - TOP)}px; }
  #velo { position: absolute; inset: 0; background: ${C.nero}; opacity: 0; }
  .ev { position: absolute; border-radius: 10px; background: rgba(255,212,0,0.55); mix-blend-mode: multiply; }
  .rit { position: absolute; padding: ${PAD[0]}px ${PAD[1]}px; border-radius: 18px; background: #fff; transform-origin: 50% 50%; z-index: 5; }
  .rit img { display: block; }
  .rit .sott { position: absolute; left: ${PAD[1]}px; bottom: 10px; width: 64px; height: 9px; border-radius: 5px; background: ${C.soldi}; transform-origin: 0 50%; transform: scaleX(0); }
  #schema { position: absolute; left: 0; top: 0; width: 1080px; height: 1360px; z-index: 6; }
  #tu, #ergo { position: absolute; top: 580px; width: 170px; height: 170px; opacity: 0; }
  #tu { left: 130px; } #ergo { left: 745px; top: 545px; width: 240px; height: 240px; }
  .eti { position: absolute; top: 765px; width: 170px; text-align: center; font: 700 30px Arial, sans-serif; color: ${C.avorio}; opacity: 0.75; }
  #corsia { position: absolute; left: 320px; top: 664px; width: 440px; height: 3px; background: repeating-linear-gradient(90deg, rgba(245,239,230,0.35) 0 14px, transparent 14px 26px); transform-origin: 0 50%; }
  .g { position: absolute; left: 0; padding: 6px 14px; border-radius: 20px; font: 700 30px Arial, sans-serif; opacity: 0; white-space: nowrap; }
  #flusso-in .g { top: 612px; background: ${C.avorio}; color: ${C.inchiostro}; }
  #flusso-out .g { background: ${C.soldi}; color: ${C.inchiostro}; }
  .riga { position: absolute; left: 130px; width: 820px; opacity: 0; }
  .riga > span { display: block; font-size: 42px; color: ${C.avorio}; margin-bottom: 14px; }
  .pista { position: relative; height: 40px; border-radius: 12px; background: rgba(245,239,230,0.12); }
  .pista b { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 12px; transform-origin: 0 50%; transform: scaleX(0); }
  .pista .tacca { position: absolute; top: -8px; bottom: -8px; width: 4px; background: ${C.nero}; z-index: 2; }
  .val { position: absolute; right: 0; top: -12px; font-size: 62px; color: ${C.avorio}; opacity: 0; transform-origin: 100% 50%; }
  .cap { position: absolute; left: 70px; top: 1390px; width: 940px; font-size: 50px; line-height: 1.12; color: ${C.avorio}; text-shadow: 0 3px 12px rgba(0,0,0,0.5); z-index: 9; }
</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1080" data-height="1920" data-fps="30">
  <div id="scena" class="clip" data-start="0" data-duration="${DUR}" data-track-index="0" data-track-kind="graphics" data-layout-allow-overlap>
    <img id="pagina" src="assets/pagina.png" alt="">
    <div id="velo"></div>
    ${rit('r1', R1, 'assets/ritaglio-1.png', 'ev1')}
    ${rit('r3', R3, 'assets/ritaglio-3.png', 'ev3').replace(/<i id="ev3"[^>]*><\/i>/, '')}
    <div id="schema">
      <svg id="tu" viewBox="0 0 170 170"><circle cx="85" cy="85" r="80" fill="none" stroke="${C.avorio}" stroke-width="6"/><circle cx="85" cy="66" r="26" fill="${C.avorio}"/><path d="M38 136 Q85 84 132 136" fill="${C.avorio}"/></svg>
      <img id="ergo" src="assets/cubo-ergo.png" alt="Ergo">
      <div class="eti" style="left:130px">TU</div><div class="eti" style="left:780px">AMAZON</div>
      <div id="corsia"></div>
      <div id="flusso-in">${IN.map((t, i) => `<div id="gi${i}" class="g">${t}</div>`).join('')}</div>
      <div id="flusso-out">${OUT.map((t, i) => `<div id="go${i}" class="g" style="top:${i % 2 ? 724 : 676}px">${t}</div>`).join('')}</div>
      <div id="b1-riga" class="riga" style="top:880px"><span>CHE LE MANDI</span><div class="pista"><b id="b1" style="width:273px;background:${C.avorio}"></b></div><div id="v1" class="val">1 $</div></div>
      <div id="b3-riga" class="riga" style="top:1080px"><span>CHE TI RISPONDE</span><div class="pista"><b id="b3" style="width:820px;background:${C.soldi}"></b><i class="tacca" style="left:271px"></i><i class="tacca" style="left:544px"></i></div><div id="v3" class="val" style="color:${C.soldi}"><span id="n3">1</span> $</div></div>
    </div>
    <div id="cap1" class="cap">un dollaro ogni milione di token che le mandi,</div>
    <div id="cap2" class="cap" style="opacity:0">tre per ogni milione che ti risponde.</div>
  </div>
</div>
<script>
  const tl = gsap.timeline({paused: true});
  ${tw.join('\n  ')}
  window.__timelines = window.__timelines || {};
  window.__timelines['main'] = tl;
</script>
</body></html>
`;
fs.writeFileSync(new URL('./index.html', import.meta.url), html);
console.log('ok: index.html', tw.length, 'tween');
