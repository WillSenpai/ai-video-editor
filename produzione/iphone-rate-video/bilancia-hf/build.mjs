// Scena della bilancia per il reel iPhone a rate (William, 02/12/2026): «la rata da 68,29 € pesa meno di 1.639 €».
// Due usi:
//   node build.mjs          → index.html completo (tela 3D + scritte + audio), per le prove della scena da sola
//   SOLO3D=1 node build.mjs → index.html con la sola tela 3D: si renderizza in renders/bilancia-3d.mp4 e il reel lo monta
//                             come clip video; scritte e suoni li aggiunge il reel con pezzi(offset), elemento per elemento
// Tempi condivisi in tempi.mjs; ogni suono è un clip <audio> separato (regola delle tracce separate).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as TT from './tempi.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const f3 = (x) => +x.toFixed(3);
export const D = TT.D;

export const CSS = `
  .bil-tit { position: absolute; left: 0; width: 1080px; text-align: center; color: #141414; font-family: 'Archivo Black', sans-serif; }
  .bil-riga { overflow: hidden; padding: 4px 0; }
  .bil-r { display: inline-block; opacity: 0; }
  .bil-eti { font-size: 30px; letter-spacing: 0.32em; color: rgba(20,20,20,0.72); text-shadow: 0 0 18px rgba(255,250,240,0.95), 0 0 6px rgba(255,250,240,0.9); }
  .bil-val { font-size: 92px; line-height: 1; text-shadow: 0 0 26px rgba(255,250,240,0.95), 0 0 10px rgba(255,250,240,0.9), 0 6px 18px rgba(0,0,0,0.18); }
  .bil-medio { font-size: 76px; } .bil-fonte { font-size: 26px; font-family: Arial, sans-serif; font-weight: 700; color: rgba(20,20,20,0.66); text-shadow: 0 0 14px rgba(255,250,240,0.95); }
  .bil-rosso { color: #d3343b; } .bil-oro { color: #8f5f16; }
  #bil-cont { position: absolute; left: 0; top: 200px; width: 1080px; text-align: center; color: #141414; opacity: 0; font-family: 'Archivo Black', sans-serif; }
  #bil-cont .bil-eti { display: block; margin-bottom: 8px; }
  #bil-cont .bil-riga2 { display: flex; justify-content: center; align-items: baseline; gap: 14px; text-shadow: 0 0 26px rgba(255,250,240,0.95), 0 0 10px rgba(255,250,240,0.9); }
  #bil-cont .bil-box { position: relative; display: block; width: 170px; height: 130px; font-size: 124px; line-height: 130px; }
  #bil-cont .bil-num { position: absolute; left: 0; top: 0; width: 170px; text-align: right; opacity: 0; transform-origin: 85% 55%; }
  #bil-cont .bil-di { display: block; width: 130px; text-align: left; font-size: 56px; color: rgba(20,20,20,0.55); }
  #bil-t3 .bil-linea { width: 560px; height: 4px; margin: 18px auto 0; background: #b8862f; transform-origin: 50% 50%; }`;

/**
 * Pezzi della scena spostati di `off` secondi (0 nella pagina della scena, l'inizio dell'inserto nel reel).
 * base = percorso degli asset della bilancia visto dalla pagina che li usa; traccia = prima corsia libera.
 * → {scritte (div clip), regia (righe GSAP), audio (clip <audio>), corsie}
 */
// musica e sfx: moltiplicatori di volume (nel reel c'è la voce sopra: musica più bassa, effetti un po' più bassi)
export function pezzi(off = 0, {base = '', traccia = 20, idClip = 'bil-scritte', musica = 1, sfx = 1} = {}) {
  const SFX = JSON.parse(fs.readFileSync(path.join(DIR, 'dati/sfx.json'), 'utf8'));
  const tocchi = ['tocco-1', 'tocco-2', 'tocco-3'];
  // [nome, istante, volume, durata massima, nota]
  const EFF = [
    ['whoosh-a', TT.T_PREZZO - 0.9, 0.42, null, 'camera verso il piatto sinistro, il prezzo comincia a cadere'],
    ['sub', TT.T_PREZZO - 0.05, 0.75, 2.6, 'il piatto sprofonda'],
    ['incudine', TT.T_PREZZO - 0.01, 1.0, null, 'il prezzo tocca il piatto'],
    ['colpo-sordo', TT.T_PREZZO, 0.55, 2.0, 'peso'],
    ['metallo', TT.T_PREZZO + 0.03, 0.22, 2.2, 'il giogo vibra'],
    ['cigolio', TT.T_PREZZO + 0.32, 0.55, 1.6, 'perno del giogo'],
    ['whoosh-b', TT.T_RATA1 - 0.75, 0.38, null, 'camera verso il piatto destro'],
    ['tintinnio', TT.T_RATA1 - 0.01, 0.42, 1.4, 'la prima rata si appoggia'],
    ['whoosh-c', TT.T_RATE[1] + 0.3, 0.3, null, 'la camera sale'],
    ['salita', TT.T_RATE[1] - 0.2, 0.5, TT.T_PARI - TT.T_RATE[1] + 0.25, 'le rate si accumulano'],
    ...TT.T_RATE.slice(1).map((t, i) => [tocchi[i % 3], t - 0.005, f3(0.32 + 0.18 * (i / 22)), null, `rata ${i + 2}`]),
    ['tintinnio', TT.T_PARI - 0.01, 0.3, 1.2, 'ultima rata'],
    ['campana', TT.T_PARI + 0.32, 0.55, null, 'la bilancia è in pari'],
    ['whoosh-b', TT.T_STUDIO - 0.1, 0.3, null, 'la camera si allarga: lo studio'],
    ...TT.T_ACQ.flatMap((t, i) => [['colpo-sordo', t - 0.01, 0.42, 1.2, 'busta ' + (i + 1)], [tocchi[i], t, 0.5, null, 'carta della busta ' + (i + 1)]]),
    ['cigolio', TT.T_ACQ[2] + 0.2, 0.4, 1.4, 'la bilancia passa dalla parte delle rate'],
    ['whoosh-a', TT.T_CIOE - 0.1, 0.36, null, 'la camera scende sulla moneta'],
    ['tintinnio', TT.T_SI - 0.02, 0.5, 1.4, 'sì'],
    ['sub', TT.T_SI - 0.04, 0.45, 1.6, 'sì'],
  ];
  const corsie = [];
  const audio = [
    `<audio id="bil-musica" class="clip" src="${base}assets/audio/musica.wav" data-start="${f3(off)}" data-duration="${D}" data-track-index="${traccia}" data-volume="${f3(0.72 * musica)}" data-timeline-label="bilancia: musica tesa (Dark Fog), estratto"></audio>`,
    ...EFF.sort((a, b) => a[1] - b[1]).map(([k, t, vol, dmax, nota], i) => {
      const s = SFX[k]; if (!s) throw new Error('suono sconosciuto ' + k);
      const dur = f3(Math.min(s.dur, dmax ?? s.dur, D - t));
      let lane = corsie.findIndex((fine) => fine <= t); if (lane < 0) { corsie.push(0); lane = corsie.length - 1; }
      corsie[lane] = t + dur;
      return `<audio id="bil-sfx-${i}" class="clip" src="${base}${s.file}" data-start="${f3(off + t)}" data-duration="${dur}" data-track-index="${traccia + 1 + lane}" data-volume="${f3(Math.min(1, vol * 1.25 * sfx))}" data-timeline-label="bilancia, ${k}: ${nota}"></audio>`;
    }),
  ];
  const regia = [];
  const T = (t) => f3(off + t);
  const entra = (sel, t, extra = '') => regia.push(`tl.fromTo('${sel}', {yPercent: 110, opacity: 0}, {yPercent: 0, opacity: 1, duration: 0.5, ease: 'power4.out'${extra}}, ${T(t)});`);
  const esce = (sel, t) => regia.push(`tl.to('${sel}', {yPercent: -110, opacity: 0, duration: 0.32, ease: 'power3.in'}, ${T(t)});`);
  entra('#bil-t1 .bil-r', TT.T_PREZZO + 0.12); esce('#bil-t1 .bil-r', 3.25);
  entra('#bil-t2 .bil-r', TT.T_RATA1 + 0.15); esce('#bil-t2 .bil-r', TT.T_RATE[1] + 0.45);   // «sembra più leggero»: la rata resta a schermo mentre le prime cadono
  regia.push(`tl.fromTo('#bil-cont', {opacity: 0, y: 30}, {opacity: 1, y: 0, duration: 0.4, ease: 'power3.out'}, ${T(TT.T_RATE[1] + 0.8)});`);
  TT.T_RATE.forEach((t, k) => {
    regia.push(`tl.set('#bil-n${k + 1}', {opacity: 1}, ${T(t)});`, `tl.fromTo('#bil-n${k + 1}', {scale: 1.35}, {scale: 1, duration: 0.18, ease: 'power2.out', immediateRender: false}, ${T(t)});`);
    if (k + 1 < TT.N) regia.push(`tl.set('#bil-n${k + 1}', {opacity: 0}, ${T(TT.T_RATE[k + 1])});`);
  });
  regia.push(`tl.to('#bil-cont', {opacity: 0, y: -20, duration: 0.3, ease: 'power2.in'}, ${T(TT.T_PARI + 0.55)});`);
  regia.push(`tl.set('#bil-t3 .bil-linea', {scaleX: 0}, ${T(0)});`);
  entra('#bil-t3 .bil-r', TT.T_PARI + 0.75, ', stagger: 0.12');
  regia.push(`tl.fromTo('#bil-t3 .bil-linea', {scaleX: 0}, {scaleX: 1, duration: 0.6, ease: 'expo.out'}, ${T(TT.T_PARI + 0.95)});`);
  const via3 = Math.max(TT.T_PARI + 1.7, TT.T_STUDIO + 0.6);
  esce('#bil-t3 .bil-r', via3); regia.push(`tl.to('#bil-t3 .bil-linea', {scaleX: 0, duration: 0.3, ease: 'power2.in', immediateRender: false}, ${T(via3)});`);
  // «E uno studio americano l'ha misurato»: la fonte resta a schermo finché cadono le buste
  entra('#bil-t4 .bil-r', via3 + 0.4, ', stagger: 0.1'); esce('#bil-t4 .bil-r', TT.T_CIOE + 0.1);
  // «…farti dire sì»
  regia.push(`tl.fromTo('#bil-si', {opacity: 0, scale: 0.4, rotation: -8}, {opacity: 1, scale: 1, rotation: 0, duration: 0.42, ease: 'back.out(2.4)'}, ${T(TT.T_SI - 0.03)});`);
  const contatore = TT.T_RATE.map((t, k) => `<span id="bil-n${k + 1}" class="bil-num">${k + 1}</span>`).join('');
  const scritte = `<div id="${idClip}" class="clip" data-start="${f3(off)}" data-duration="${D}" data-track-index="${traccia + 1 + corsie.length}" data-timeline-label="bilancia: scritte" style="position:absolute;inset:0;z-index:6">
    <div id="bil-t1" class="bil-tit" style="top:210px"><div class="bil-riga"><span class="bil-r bil-eti">IL PREZZO INTERO</span></div><div class="bil-riga"><span class="bil-r bil-val bil-rosso">1.639 €</span></div></div>
    <div id="bil-t2" class="bil-tit" style="top:210px"><div class="bil-riga"><span class="bil-r bil-eti">UNA RATA</span></div><div class="bil-riga"><span class="bil-r bil-val">68,29 €</span></div></div>
    <div id="bil-cont"><span class="bil-eti">RATE</span><span class="bil-riga2"><span class="bil-box">${contatore}</span><span class="bil-di">/ 24</span></span></div>
    <div id="bil-t4" class="bil-tit" style="top:190px"><div class="bil-riga"><span class="bil-r bil-eti">STUDIO USA · NBER 2022</span></div><div class="bil-riga"><span class="bil-r bil-val bil-medio">CHI PAGA A RATE</span></div><div class="bil-riga"><span class="bil-r bil-val bil-medio bil-rosso">SPENDE DI PIÙ</span></div><div class="bil-riga"><span class="bil-r bil-fonte">Di Maggio, Williams, Katz · working paper 30508</span></div></div>
    <div id="bil-si" style="position:absolute;left:0;top:250px;width:1080px;text-align:center;font-family:'Archivo Black',sans-serif;font-size:230px;line-height:1;color:#e5484d;opacity:0;text-shadow:0 0 40px rgba(255,250,240,0.95),0 10px 30px rgba(0,0,0,0.25)">SÌ</div>
    <div id="bil-t3" class="bil-tit" style="top:190px"><div class="bil-riga"><span class="bil-r bil-eti">24 RATE × 68,29 €</span></div><div class="bil-riga"><span class="bil-r bil-val bil-oro">= 1.638,96 €</span></div><div class="bil-linea"></div></div>
  </div>`;
  return {scritte, regia, audio, corsie: corsie.length + 2};
}

// ───────────── pagina della scena (solo quando il file è lanciato direttamente)
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const solo3d = !!process.env.SOLO3D;
  const p = pezzi(0);
  const html = `<!doctype html>
<!-- GENERATO da build.mjs${solo3d ? ' (SOLO3D: solo la tela 3D, per il clip del reel)' : ''}: modificare build.mjs, scena.mjs o tempi.mjs e rigenerare. -->
<html lang="it">
<head>
<meta charset="utf-8">
<title>Bilancia: la rata pesa meno del prezzo</title>
<style>
  html, body { margin: 0; background: #e4d9c9; }
  #root { position: relative; width: 1080px; height: 1920px; overflow: hidden; background: #e4d9c9; }
  #c3d { display: block; width: 1080px; height: 1920px; }${solo3d ? '' : CSS}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${D}" data-width="1080" data-height="1920" data-fps="30">
  <div id="scena3d" class="clip" data-start="0" data-duration="${D}" data-track-index="1" data-timeline-label="bilancia 3D (scena.mjs)" style="position:absolute;left:0;top:0;width:1080px;height:1920px"><canvas id="c3d" width="1080" height="1920"></canvas></div>
  ${solo3d ? '' : p.scritte + '\n  ' + p.audio.join('\n  ')}
</div>
<script src="lib/gsap.min.js"></script>
<script type="importmap">{"imports":{"three":"./lib/three/three.module.js","three/addons/":"./lib/three/addons/"}}</script>
<script type="module">
  import kit from './lib/kit3d.mjs';
  import costruisci from './scena.mjs';
  const D = ${D};
  const tl = gsap.timeline({paused: true});
  ${solo3d ? '' : p.regia.join('\n  ')}
  tl.set({}, {}, D);
  window.__timelines = window.__timelines || {};
  window.__timelines['main'] = tl;
  kit.monta({chiave: 'bilancia', durata: D, costruisci: () => costruisci({D, w: 1080, h: 1920, canvas: document.getElementById('c3d'), kit, THREE: kit.THREE, lib: './lib'})});
</script>
</body>
</html>
`;
  fs.writeFileSync(path.join(DIR, 'index.html'), html);
  console.log(`ok${solo3d ? ' (solo 3D)' : ''}: ${D} s, ${p.audio.length} clip audio, rate ${TT.T_RATE[0]}–${TT.T_PARI} s, buste ${TT.T_ACQ.join(' ')}`);
}
