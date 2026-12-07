// Pagine vere dell'Apple Store con movimenti di camera, evidenziatore e cursore (William, 02/12/2026).
// Le pagine sono catture statiche in formato telefono (../pagine-vere/cattura.mjs e mcp-borsa.js): 430 px CSS a densità 4.
// Qui diventano una finestra alta FIN px in cima al video; la camera è un tween GSAP (x, y, scale) sull'immagine,
// i riquadri del JSON di cattura dicono dove inquadrare, dove sottolineare e dove clicca il cursore. Tutto è funzione
// del tempo della timeline (determinismo del render).
import fs from 'node:fs';
import path from 'node:path';

export const FIN = 1350;              // altezza della finestra della pagina (sotto: fondo carta e caption)
const LARGH = 430;                    // larghezza CSS della pagina catturata

export function creaPagine({G, regia, f3, W, C, DIR, SORGENTE}) {
  const K = W / LARGH;                // px video per px CSS a zoom 1
  const CX = W / 2, CY = FIN / 2;
  const leggi = (nome) => JSON.parse(fs.readFileSync(path.join(SORGENTE, nome + '.json'), 'utf8'));
  const copia = (nome) => {
    fs.mkdirSync(path.join(DIR, 'assets/pagine'), {recursive: true});
    const da = path.join(SORGENTE, nome + '.png'), a = path.join(DIR, 'assets/pagine', nome + '.png');
    if (!fs.existsSync(a) || fs.statSync(a).mtimeMs < fs.statSync(da).mtimeMs) fs.copyFileSync(da, a);
    return `assets/pagine/${nome}.png`;
  };
  // unione dei rettangoli di una sottostringa (più righe) → {x, y, w, h}
  const unisci = (r) => {
    const rr = Array.isArray(r) ? r : [r];
    const x = Math.min(...rr.map((q) => q.x)), y = Math.min(...rr.map((q) => q.y));
    return {x, y, w: Math.max(...rr.map((q) => q.x + q.w)) - x, h: Math.max(...rr.map((q) => q.y + q.h)) - y};
  };
  const centro = (r) => { const u = unisci(r); return [u.x + u.w / 2, u.y + u.h / 2]; };

  /**
   * Una pagina nel video. spec:
   *  id, a, b, nome (file in pagine-vere senza estensione)
   *  cam: [[t, cx, cy, zoom, durata?]]   punto della pagina (px CSS) al centro della finestra; la prima è lo stato iniziale
   *  evid: [[t, rettangoli, 'giallo'|'rosso']]  evidenziatore sotto le parole (si muove con la pagina)
   *  clic: [[t, rettangolo]]             il cursore va sul centro del rettangolo e clicca (la camera deve essere ferma)
   *  foglio: {nome, t, clic: [[t, rettangolo]]}  finestra che sale dal basso (stato «piano»), coordinate proprie
   *  entraDa: [x, y]                     da dove entra il cursore (px video)
   */
  function PAGINA(s) {
    const pg = leggi(s.nome), src = copia(s.nome), y0 = pg._clip.y0, hImg = pg._clip.h * K;
    const stato = (cx, cy, z) => {
      let x = CX - cx * K * z, y = CY - (cy - y0) * K * z;
      x = Math.min(0, Math.max(W - W * z, x)); y = Math.min(0, Math.max(FIN - hImg * z, y));
      return {x: f3(x), y: f3(y), s: f3(z)};
    };
    const cams = s.cam.map(([t, cx, cy, z, d = 0.7]) => ({t, d, ...stato(cx, cy, z)}));
    const camA = (t) => cams.filter((c) => c.t <= t + 1e-6).at(-1) ?? cams[0];     // stato a fine mossa
    const aSchermo = (t, [px, py]) => { const c = camA(t); return [c.x + px * K * c.s, c.y + (py - y0) * K * c.s]; };
    const evidHTML = (s.evid ?? []).map(([, r, col], i) => (Array.isArray(r) ? r : [r]).map((q, j) =>
      `<i id="${s.id}-e${i}-${j}" class="pg-evid ${col === 'rosso' ? 'rosso' : ''}" style="left:${f3(q.x * K - 8)}px;top:${f3((q.y - y0) * K - 5)}px;width:${f3(q.w * K + 16)}px;height:${f3(q.h * K + 10)}px"></i>`).join('')).join('');
    const foglio = s.foglio ? `<img id="${s.id}-foglio" class="pg-foglio" src="${copia(s.foglio.nome)}" alt="" style="width:${W}px">` : '';
    G(s.id, s.a, s.b, `<div class="pg-fin"><div id="${s.id}-drift" class="pg-drift"><div id="${s.id}-cam" class="pg-cam"><img src="${src}" alt="" style="width:${W}px;height:${f3(hImg)}px">${evidHTML}</div>` +
      `${foglio}<div id="${s.id}-cur" class="pg-cur"><svg viewBox="0 0 40 52" width="58" height="75"><path d="M3 3 L3 44 L14 34 L22 50 L29 47 L21 31 L36 31 Z" fill="${C.inchiostro}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg></div>` +
      `<i id="${s.id}-onda" class="pg-onda"></i></div></div><div class="pg-sito">apple.com/it · 2 dicembre 2026</div>`, 'pg', `height:${FIN}px`);
    const cam = `#${s.id}-cam`;
    // la camera: stato iniziale con una piccola spinta d'ingresso, poi le mosse; la deriva lenta tiene viva l'immagine
    const spinta = f3(Math.max(0.12, Math.min(0.5, (cams[1] ? cams[1].t - cams[1].d : s.b) - s.a - 0.02)));   // finisce prima della prima mossa
    regia.push(`tl.fromTo('${cam}', {x: ${cams[0].x}, y: ${cams[0].y}, scale: ${f3(cams[0].s * 1.06)}}, {x: ${cams[0].x}, y: ${cams[0].y}, scale: ${cams[0].s}, duration: ${spinta}, ease: 'power3.out'}, ${f3(s.a)});`);
    cams.slice(1).forEach((c) => regia.push(`tl.to('${cam}', {x: ${c.x}, y: ${c.y}, scale: ${c.s}, duration: ${c.d}, ease: 'power3.inOut'}, ${f3(c.t - c.d)});`));
    regia.push(`tl.fromTo('#${s.id}-drift', {scale: 1}, {scale: 1.025, duration: ${f3(s.b - s.a)}, ease: 'none'}, ${f3(s.a)});`);
    (s.evid ?? []).forEach(([t, r], i) => regia.push(`tl.fromTo('[id^="${s.id}-e${i}-"]', {scaleX: 0}, {scaleX: 1, duration: 0.28, ease: 'power2.out', stagger: 0.12}, ${f3(t - 0.05)});`));
    // cursore: arco morbido (x e y con curve diverse), pressione e onda sul clic
    const clic = [...(s.clic ?? []).map(([t, r]) => [t, aSchermo(t, centro(r))]), ...(s.foglio?.clic ?? []).map(([t, r]) => [t, [centro(r)[0] * K, centro(r)[1] * K + 70]])].sort((p, q) => p[0] - q[0]);
    if (clic.length) {
      const cur = `#${s.id}-cur`, onda = `#${s.id}-onda`;
      let [px, py] = s.entraDa ?? [W + 80, FIN - 120], tp = Math.max(s.a + 0.15, clic[0][0] - 1.0);
      regia.push(`tl.set('${cur}', {x: ${px}, y: ${py}, opacity: 1}, ${f3(s.a)});`);
      for (const [t, [x, y]] of clic) {
        const via = Math.max(tp, t - 0.75), d = f3(Math.max(0.25, t - 0.08 - via));
        regia.push(`tl.to('${cur}', {x: ${f3(x - 6)}, duration: ${d}, ease: 'power2.inOut'}, ${f3(via)});`,
          `tl.to('${cur}', {y: ${f3(y - 6)}, duration: ${d}, ease: 'sine.inOut'}, ${f3(via)});`,
          `tl.to('${cur} svg', {scale: 0.84, duration: 0.07, yoyo: true, repeat: 1, ease: 'power2.out', transformOrigin: '8% 8%'}, ${f3(t)});`,
          `tl.fromTo('${onda}', {x: ${f3(x - 60)}, y: ${f3(y - 60)}, scale: 0.2, opacity: 0.7}, {scale: 1.3, opacity: 0, duration: 0.45, ease: 'power2.out', immediateRender: false}, ${f3(t)});`);
        tp = t + 0.12; px = x; py = y;
      }
    }
    if (s.foglio) {
      regia.push(`tl.fromTo('#${s.id}-foglio', {y: ${FIN + 40}}, {y: 70, duration: 0.38, ease: 'power3.out'}, ${f3(s.foglio.t)});`);
      if (s.foglio.fine) regia.push(`tl.set('#${s.id}-foglio', {opacity: 0}, ${f3(s.foglio.fine)});`);
    }
    regia.push(`tl.fromTo('#${s.id} .pg-sito', {opacity: 0, y: -16}, {opacity: 1, y: 0, duration: 0.3, ease: 'power2.out'}, ${f3(s.a + 0.1)});`);
    return {pg, K, stato, aSchermo};
  }
  // inquadra un blocco di testo intero: centro del blocco e zoom tale che stia tutto nella larghezza (con margine)
  const inquadra = (rr, zMax = 1.6, margine = 44) => { const u = unisci([].concat(...rr.map((r) => (Array.isArray(r) ? r : [r])))); return [u.x + u.w / 2, u.y + u.h / 2, f3(Math.max(1, Math.min(zMax, LARGH / (u.w + 2 * margine))))]; };
  return {PAGINA, leggi, unisci, centro, inquadra, K};
}

export const CSS_PAGINE = (C, W) => `
      .pg { overflow: hidden; background: #fff; box-shadow: 0 18px 40px rgba(20,20,20,0.14); }
      .pg-fin { position: absolute; inset: 0; overflow: hidden; }
      .pg-drift { position: absolute; inset: 0; transform-origin: 50% 40%; }
      .pg-cam { position: absolute; left: 0; top: 0; transform-origin: 0 0; will-change: transform; }
      .pg-cam img { display: block; }
      .pg-evid { position: absolute; border-radius: 10px; background: rgba(255, 212, 0, 0.55); mix-blend-mode: multiply; transform-origin: 0% 50%; transform: scaleX(0); }
      .pg-evid.rosso { background: rgba(229, 72, 77, 0.38); }
      .pg-foglio { position: absolute; left: 0; top: 0; border-radius: 36px 36px 0 0; box-shadow: 0 -20px 60px rgba(0,0,0,0.25); transform: translateY(${1500}px); }
      .pg-cur { position: absolute; left: 0; top: 0; opacity: 0; z-index: 5; filter: drop-shadow(0 6px 10px rgba(0,0,0,0.3)); }
      .pg-onda { position: absolute; left: 0; top: 0; width: 120px; height: 120px; border-radius: 50%; border: 6px solid rgba(20,20,20,0.55); opacity: 0; z-index: 4; }
      .pg-sito { position: absolute; left: 36px; top: 36px; padding: 10px 22px 9px; border-radius: 30px; background: rgba(20,20,20,0.78); color: #fff; font: 700 28px Arial, sans-serif; letter-spacing: 0.01em; }`;
