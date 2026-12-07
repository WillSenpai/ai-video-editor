// Cattura le pagine prodotto vere dell'Apple Store per il reel (William, 02/12/2026: «metti le pagine vere con i movimenti
// di camera e il cursore fluido»). Formato telefono 430 px a densità 4 (PNG da 1720 px di larghezza): la camera si muove
// in HyperFrames sugli stati catturati qui. Per ogni stato: <nome>.png (ritaglio della pagina) e <nome>.json (riquadri in
// px CSS della pagina, _clip = tratto ritagliato). Nasconde solo l'avatar della chat e la barra fissa dei prezzi.
// La borsa (borsa-con-custodia, borsa-righe-piccole) si cattura dal browser del Playwright MCP con mcp-borsa.js:
// Apple non accetta modifiche alla borsa da un browser automatico nuovo (risponde 404).
// Uso: CHROME=<chrome.exe> node cattura.mjs
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require = createRequire('C:/Users/William Casotto/AI Video Editor/telegram-emoji-dl/package.json');
const {chromium, devices} = require('playwright');
import {fileURLToPath} from 'node:url';
const OUT = fileURLToPath(new URL('.', import.meta.url));

const b = await chromium.launch({executablePath: process.env.CHROME});
const ctx = await b.newContext({...devices['iPhone 15 Pro Max'], deviceScaleFactor: 4, locale: 'it-IT'});
const p = await ctx.newPage();
const NASCONDI = `[class*="chat" i], [id*="chat" i], [class*="stickybar" i], [class*="sticky-bar" i] { visibility: hidden !important; }`;
const pulisci = async () => {
  await p.addStyleTag({content: NASCONDI});
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 600) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(80); }
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1500);
};
const box = (cerca) => p.evaluate((cerca) => {
  const out = {};
  const norm = (e) => (e.innerText || e.getAttribute?.('aria-label') || '').replace(/\s+/g, ' ');
  for (const [k, txt] of Object.entries(cerca)) {
    const [testo, n] = Array.isArray(txt) ? txt : [txt, 0];
    const els = [...document.querySelectorAll('body *')].filter((e) => e.offsetParent !== null && norm(e).includes(testo) && ![...e.children].some((c) => norm(c).includes(testo)));
    els.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
    const e = els[n];
    if (e) { const r = e.getBoundingClientRect(); out[k] = {x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height), t: norm(e).slice(0, 90)}; } else out[k] = null;
  }
  out._altezza = document.documentElement.scrollHeight;
  return out;
}, cerca);
const scatta = async (nome, y0, y1, cerca) => {
  const r = await box(cerca);
  const h = Math.min(y1, r._altezza) - y0;
  await p.screenshot({path: OUT + nome + '.png', clip: {x: 0, y: y0, width: 430, height: h}, fullPage: true});
  r._clip = {y0, h};
  fs.writeFileSync(OUT + nome + '.json', JSON.stringify(r, null, 1));
  console.log(nome, JSON.stringify(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v && v.y !== undefined ? v.y : v]))));
  return r;
};
const bottone = async (nome) => { const l = p.getByRole('button', {name: nome, exact: true}).first(); const r = await l.boundingBox(); const sy = await p.evaluate(() => scrollY); return r && {x: Math.round(r.x), y: Math.round(r.y + sy), w: Math.round(r.width), h: Math.round(r.height), t: nome}; };
const PAROLE = fs.readFileSync(OUT + 'parole.js', 'utf8').split('\n').filter((r) => !r.startsWith('//')).join('\n');
const parole = (cerca) => p.evaluate(`(${PAROLE})(${JSON.stringify(cerca)})`);
const aggiungiParole = (nome, cerca) => parole(cerca).then((r) => { const f = OUT + nome + '.json', j = JSON.parse(fs.readFileSync(f, 'utf8')); j.parole = r; fs.writeFileSync(f, JSON.stringify(j, null, 1)); console.log(nome, 'parole', JSON.stringify(r)); });
const clic = async (sel) => { const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await l.click({force: true}); await p.waitForTimeout(1500); };

// 1) pagina dell'iPhone: il Pro Max scelto, prezzo in testa
await p.goto('https://www.apple.com/it/shop/buy-iphone/iphone-18-pro', {waitUntil: 'domcontentloaded', timeout: 90000});
await p.waitForTimeout(7000);
await clic('input[name=dimensionScreensize][value="6_9inch"]');
await pulisci();
const _t = await scatta('iphone-testa', 0, 1500, {titolo: 'Acquista iPhone 18 Pro', prezzo: '1.639,00', rata: '68,29 al mese', tan: 'TAN fisso 0%', pillola: 'Pagamento a rate mensili', proMax: 'iPhone 18 Pro Max', modello: 'Modello.'});
await aggiungiParole('iphone-testa', {p1639: '€ 1.639,00', p6829: '€ 68,29 al mese per 24 mesi', tan0: 'TAN fisso 0%', pillola: 'Pagamento a rate mensili', proMax: 'iPhone 18 Pro Max'});
// 2) configurazione completa fino al pulsante «Aggiungi»
await clic('input[name=dimensionColor][value="burgundy"]');
await clic('input[name=dimensionCapacity][value="256gb"]');
await clic('input[name=tradeupinline][value="noTradeIn"]');
await clic('input[data-autom="noapplecare"]');
await pulisci();
const c = await box({colore: 'Colore.'});
const agg = await bottone('Aggiungi');
const cfg = await scatta('iphone-config', Math.max(0, (c.colore?.y ?? 1300) - 120), agg.y + 420, {colore: 'Colore.', borgogna: 'Borgogna', gb256: '256GB', senzaPermuta: 'Senza permuta', senzaAC: 'Senza copertura AppleCare+', riepilogo: 'iPhone 18 Pro Max 256GB'});
cfg.aggiungi = agg; fs.writeFileSync(OUT + 'iphone-config.json', JSON.stringify(cfg, null, 1)); console.log('aggiungi', JSON.stringify(agg));
await aggiungiParole('iphone-config', {borgogna: 'Borgogna', gb256: '256GB', senzaPermuta: 'Senza permuta', senzaAC: 'Senza copertura AppleCare+', fin6829: '€ 68,29 al mese per 24 mesi', nuovo: 'Il tuo nuovo'});
// 3) il piano: «Pagamento a rate mensili ⊕» apre la finestra con le opzioni di finanziamento
await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(800);
const pill = p.getByText('Pagamento a rate mensili').first();
await pill.click({force: true}); await p.waitForTimeout(3500);
await p.addStyleTag({content: NASCONDI});
const dlg = p.locator('[role=dialog], .rc-overlay-popup, .rf-overlay-content').first();
const testoPiano = (await dlg.innerText().catch(() => '')) || '';
fs.writeFileSync(OUT + 'piano.txt', testoPiano);
console.log('PIANO:', testoPiano.replace(/\s+/g, ' ').slice(0, 900));
await p.screenshot({path: OUT + 'piano.png'});
const parPiano = await parole({esplora: 'Esplora le opzioni di finanziamento', smartline: 'Smart Line', findomestic: 'offerta da Findomestic'});
fs.writeFileSync(OUT + 'piano.json', JSON.stringify({...(await box({titolo: 'Paga a rate mensili con il', smartline: 'Il finanziamento flessibile prevede Smart Line', esplora: 'Esplora le opzioni di finanziamento'})), _clip: {y0: 0, h: 932}, parole: parPiano}, null, 1));
// la pagina delle opzioni di finanziamento (il piano)
const esp = p.getByText('Esplora le opzioni di finanziamento').first(); const href = await esp.evaluate((e) => e.closest('a')?.href).catch(() => null); console.log('ESPLORA href', href);
if (href) { await p.goto(href, {waitUntil: 'domcontentloaded', timeout: 90000}); await p.waitForTimeout(6000); await pulisci(); console.log('OPZIONI:', (await p.evaluate(() => document.body.innerText)).replace(/s+/g, ' ').slice(0, 1500)); await scatta('opzioni', 0, 3200, {titolo: ['finanziamento', 0]}); await aggiungiParole('opzioni', {durata: 'Durata concordata', m12: '12 mesi', m24: ['24 mesi', 1], m24b: ['24 mesi', 0], acquista: 'Acquista iPhone', iphone: 'iPhone'}); }
// 4) la custodia proposta nella borsa (pagina prodotto vera)
await p.goto('https://www.apple.com/it/shop/product/mk914zm/a/custodia-magsafe-in-silicone-per-iphone-18-pro-max-borgogna', {waitUntil: 'domcontentloaded', timeout: 90000});
await p.waitForTimeout(7000);
await pulisci();
const cus = await scatta('custodia', 0, 1500, {titolo: 'Custodia MagSafe in silicone per iPhone 18 Pro Max', prezzo: '59,00', colore: 'Colore - Borgogna'});
cus.aggiungi = await bottone('Aggiungi'); fs.writeFileSync(OUT + 'custodia.json', JSON.stringify(cus, null, 1)); console.log('aggiungi custodia', JSON.stringify(cus.aggiungi));
await aggiungiParole('custodia', {p59: '€ 59,00', titolo: 'Custodia MagSafe in silicone per iPhone 18 Pro Max - Borgogna'});
await b.close();
