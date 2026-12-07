// Cattura delle pagine vere dell'Apple Store (browser del Playwright MCP, sessione con la borsa reale).
// Formato telefono 430 px a densità 4 (1720 px di larghezza). Per ogni stato: PNG ritagliato + riquadri (px CSS) in JSON.
// Nasconde solo sovrapposizioni fisse (avatar della chat, barra prezzi fissa): il contenuto della pagina resta intatto.
// Si chiama con browser_run_code_unsafe: async (page) => { ... } ; lo STATO da catturare è in globalThis.__stato.
async (page) => {
  const OUT = 'C:/Users/William Casotto/AI Video Editor/produzione/iphone-rate-video/pagine-vere/';
  const fs = require('fs');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setDeviceMetricsOverride', {width: 430, height: 932, deviceScaleFactor: 4, mobile: false});
  const pulisci = () => page.addStyleTag({content: `
    [class*="chat"], [id*="chat"], [class*="Chat"], .rf-bfe-stickybar, .rs-bag-stickybar, [class*="sticky-bar"], [class*="stickybar"] { visibility: hidden !important; }
    .globalnav, #globalnav, #ac-globalnav { position: absolute !important; }
  `});
  const carica = async (url) => {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.waitForTimeout(5000);
    await pulisci();
    // scorre tutta la pagina per caricare le immagini pigre, poi torna in cima
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 700) { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(120); }
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(1200);
  };
  // riquadri: per ogni chiave, il primo elemento il cui testo corrisponde (il più piccolo che lo contiene)
  const riquadri = (cerca) => page.evaluate((cerca) => {
    const out = {};
    for (const [k, [sel, re]] of Object.entries(cerca)) {
      const rx = new RegExp(re);
      const els = [...document.querySelectorAll(sel)].filter((e) => e.offsetParent && rx.test(e.innerText || e.getAttribute('aria-label') || ''));
      els.sort((a, b) => (a.innerText || '').length - (b.innerText || '').length);
      const e = els[0];
      if (e) { const r = e.getBoundingClientRect(); out[k] = {x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height), t: (e.innerText || '').replace(/\s+/g, ' ').slice(0, 90)}; }
    }
    out._altezza = document.documentElement.scrollHeight;
    return out;
  }, cerca);
  const scatta = async (nome, y0, y1, cerca) => {
    const box = await riquadri(cerca);
    const H = Math.min(y1, box._altezza) - y0;
    await page.screenshot({path: OUT + nome + '.png', clip: {x: 0, y: y0, width: 430, height: H}, fullPage: true});
    box._clip = {y0, h: H};
    fs.writeFileSync(OUT + nome + '.json', JSON.stringify(box, null, 1));
    return box;
  };
  return {OUT, carica, scatta, riquadri, pulisci, cdp};
}
