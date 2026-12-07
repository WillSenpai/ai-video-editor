// Borsa vera (sessione del Playwright MCP, contesto da telefono 430 px a densità 4 con i cookie della sessione).
// Solo lettura: ricarica la borsa, nasconde chat e barra fissa, scatta i due ritagli e misura i riquadri.
async (page) => {
  const OUT = 'C:/Users/William Casotto/AI Video Editor/produzione/iphone-rate-video/pagine-vere/';
  let p = null;
  for (const c of page.context().browser().contexts()) for (const q of c.pages()) if (q.viewportSize()?.width === 430) p = q;
  if (!p) return 'pagina da telefono non trovata';
  const parole = (cerca) => p.evaluate((cerca) => {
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
}, cerca);
  await p.goto('https://www.apple.com/it/shop/bag', {waitUntil: 'domcontentloaded'}); await p.waitForTimeout(5000);
  await p.addStyleTag({content: '[class*="chat" i], [id*="chat" i], [class*="stickybar" i], [class*="sticky-bar" i] { visibility: hidden !important; }'});
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 600) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(100); }
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1500);
  const R = {altezza: await p.evaluate(() => document.documentElement.scrollHeight)};
  R.alto = await parole({totale: 'Il totale della tua shopping bag è € 1.698,00.', custodia: 'Custodia MagSafe in silicone per iPhone 18 Pro Max - Borgogna', tanCustodia: 'TAN fisso 10,83%', tanCustodiaRiga: 'Paga con TAN fisso 10,83% per 12 mesi', p59: '€ 59,00', iphone: 'iPhone 18 Pro Max 256GB', tanIphone: 'TAN fisso 0%', tanIphoneRiga: 'Paga con TAN fisso 0% per 24 mesi', rata6829: '€ 68,29 al mese', rata7350: '€ 73,50 al mese', inclusi: 'interessi inclusi', dovuto: 'Totale dovuto: € 1.701,52', esplora: 'Esplora tutte le opzioni di finanziamento', smartlineFin: 'finanziamento flessibile con Findomestic'});
  R.fondo = await parole({offerte: 'Offerte attuali per i tuoi acquisti con Smart Line', smartline: ['Smart Line', 0], linea: 'Smart Line è una linea di credito privativa a tempo indeterminato', limite: '€ 5.000', taeg: 'TAEG 15,93%', promo: '2027-01-12', esempio: 'Esempio rappresentativo di acquisto con Findomestic'});
  const yf = Math.max(0, (R.fondo.linea?.[0]?.y ?? 5450) - 700);
  await p.screenshot({path: OUT + 'borsa-con-custodia.png', clip: {x: 0, y: 0, width: 430, height: 3400}, fullPage: true});
  await p.screenshot({path: OUT + 'borsa-righe-piccole.png', clip: {x: 0, y: yf, width: 430, height: 2600}, fullPage: true});
  R.clipAlto = {y0: 0, h: 3400}; R.clipFondo = {y0: yf, h: 2600};
  return R;
}
