// Riquadri (px CSS della pagina) di sottostringhe esatte del testo visibile: una riga = un rettangolo.
// Si inietta nella pagina; ritorna {chiave: [{x,y,w,h}, ...] | null}. Opzione [testo, n] = n-esima occorrenza.
(cerca) => {
  const nodi = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n, testo = '';
  while ((n = w.nextNode())) {
    const el = n.parentElement;
    if (!el || el.offsetParent === null || getComputedStyle(el).visibility === 'hidden' || /visuallyhidden|a11y/.test(el.className)) continue;
    nodi.push({n, da: testo.length}); testo += n.textContent;
  }
  const trova = (i) => { let k = nodi.length - 1; while (k > 0 && nodi[k].da > i) k--; return [nodi[k].n, i - nodi[k].da]; };
  const norm = (s) => s.replace(/ /g, ' ');
  const T = norm(testo), out = {};
  for (const [k, v] of Object.entries(cerca)) {
    const [s, occ] = Array.isArray(v) ? v : [v, 0];
    let i = -1; for (let o = 0; o <= occ; o++) i = T.indexOf(s, i + 1);
    if (i < 0) { out[k] = null; continue; }
    const r = document.createRange(); const [a, ao] = trova(i), [b, bo] = trova(i + s.length - 1);
    r.setStart(a, ao); r.setEnd(b, bo + 1);
    const righe = [];
    for (const q of r.getClientRects()) {
      if (q.width < 1) continue;
      const y = Math.round(q.top + scrollY), l = righe.find((z) => Math.abs(z.y - y) < 6);
      if (l) { const x2 = Math.max(l.x + l.w, q.right); l.x = Math.min(l.x, Math.round(q.left)); l.w = Math.round(x2 - l.x); l.h = Math.max(l.h, Math.round(q.height)); }
      else righe.push({x: Math.round(q.left), y, w: Math.round(q.width), h: Math.round(q.height)});
    }
    out[k] = righe;
  }
  return out;
}
