// Cattura gli articoli citati nella parte «Apple lo sa benissimo» (fonti in ../voce/aggiunta-apple-lo-sa.md):
// MacRumors 29/01/2019 (Cook: permute e rate per l'iPhone) e 9to5Mac 03/05/2024 (Maestri: rate e permute → fascia alta).
// Formato telefono 430 px a densità 4; per ogni articolo <nome>.png (testata + passo citato) e <nome>.json (riquadri delle
// frasi da evidenziare, px CSS della pagina). Uso: CHROME=<chrome.exe> node cattura-articoli.mjs
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require = createRequire('C:/Users/William Casotto/AI Video Editor/telegram-emoji-dl/package.json');
const {chromium, devices} = require('playwright');
const OUT = fileURLToPath(new URL('.', import.meta.url));
const PAROLE = fs.readFileSync(OUT + 'parole.js', 'utf8').split('\n').filter((r) => !r.startsWith('//')).join('\n');

const ARTICOLI = [
  {nome: 'art-2019', url: 'https://www.macrumors.com/2019/01/29/apple-lower-upgrades-explanation', cerca: {titolo: 'Customers Are Holding on to Older iPhones', data: 'Tuesday January 29, 2019', calo: 'lower than expected iPhone sales', permute: "Apple's trade-in program", rate: 'monthly payment options'}},
  {nome: 'art-2024', url: 'https://9to5mac.com/2024/05/03/tim-cooks-comments/', cerca: {titolo: ['Tim Cook', 0], installment: 'installment plans', soglia: 'reduce the affordability threshold', top: 'customers tend to want to buy at the top of the range'}},
];
const b = await chromium.launch({executablePath: process.env.CHROME});
const ctx = await b.newContext({...devices['iPhone 15 Pro Max'], deviceScaleFactor: 4, locale: 'en-US'});
const p = await ctx.newPage();
for (const a of ARTICOLI) {
  await p.goto(a.url, {waitUntil: 'domcontentloaded', timeout: 90000});
  await p.waitForTimeout(6000);
  // banner del consenso: si rifiutano i cookie
  for (const t of ['Reject All', 'Do not consent']) for (const f of p.frames()) { const l = f.getByRole('button', {name: t, exact: true}).first(); if (await l.count().catch(() => 0)) { await l.click({timeout: 3000}).catch(() => {}); await p.waitForTimeout(1500); } }
  // via banner dei cookie, pubblicità e barre fisse (solo per leggibilità; il testo dell'articolo non si tocca)
  await p.addStyleTag({content: `[id*="cookie" i],[class*="cookie" i],[id*="consent" i],[class*="consent" i],[class*="ad-" i],[id*="ad-" i],[class*="advert" i],iframe,[class*="sticky" i],[class*="newsletter" i]{display:none!important}`});
  await p.waitForTimeout(800);
  const testo = await p.evaluate(() => document.body.innerText.slice(0, 6000));
  fs.writeFileSync(OUT + a.nome + '.txt', testo);
  const r = await p.evaluate(`(${PAROLE})(${JSON.stringify(a.cerca)})`);
  const alt = await p.evaluate(() => document.documentElement.scrollHeight);
  const h = Math.min(alt, 3200);
  await p.screenshot({path: OUT + a.nome + '.png', clip: {x: 0, y: 0, width: 430, height: h}, fullPage: true});
  fs.writeFileSync(OUT + a.nome + '.json', JSON.stringify({url: a.url, parole: r, _clip: {y0: 0, h}}, null, 1));
  console.log(a.nome, h, JSON.stringify(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v && v[0] ? v[0].y : null]))));
}
await b.close();
