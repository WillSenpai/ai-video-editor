// Cattura le pagine fonte del reel Ergo in formato telefono (430 px CSS, densità 4): <nome>.png, .txt (testo visibile)
// e .json (riquadri delle frasi in cerca.json). Uso: CHROME=<chrome.exe> node cattura.mjs [nome]
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require = createRequire('C:/Users/William Casotto/AI Video Editor/telegram-emoji-dl/package.json');
const {chromium, devices} = require('playwright');
const OUT = fileURLToPath(new URL('.', import.meta.url));
const PAROLE = fs.readFileSync(OUT + 'parole.js', 'utf8').split('\n').filter((r) => !r.startsWith('//')).join('\n');
const CERCA = fs.existsSync(OUT + 'cerca.json') ? JSON.parse(fs.readFileSync(OUT + 'cerca.json', 'utf8')) : {};
const PAGINE = [
  {nome: 'hf-ergo', url: 'https://huggingface.co/Amazon-FMR/Ergo'},
  {nome: 'hf-licenza', url: 'https://huggingface.co/Amazon-FMR/Ergo/blob/main/LICENSE.md'},
  {nome: 'amazon-ergo', url: 'https://www.aboutamazon.com/amazon-ergo'},
].filter((p) => !process.argv[2] || p.nome === process.argv[2]);
const b = await chromium.launch({executablePath: process.env.CHROME});
const ctx = await b.newContext({...devices['iPhone 15 Pro Max'], deviceScaleFactor: 4, locale: 'en-US'});
const p = await ctx.newPage();
for (const a of PAGINE) {
  await p.goto(a.url, {waitUntil: 'domcontentloaded', timeout: 90000});
  await p.waitForTimeout(7000);
  for (const t of ['Reject All', 'Reject all', 'Decline', 'Do not consent', 'Accept only essential cookies']) for (const f of p.frames()) { const l = f.getByRole('button', {name: t, exact: true}).first(); if (await l.count().catch(() => 0)) { await l.click({timeout: 3000}).catch(() => {}); await p.waitForTimeout(1200); } }
  await p.addStyleTag({content: `[id*="cookie" i],[class*="cookie" i],[id*="consent" i],[class*="consent" i],[class*="sticky" i],[class*="newsletter" i]{display:none!important}`});
  // le immagini pigre si caricano scorrendo
  const alt = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < Math.min(alt, 16000); y += 700) { await p.evaluate((yy) => scrollTo(0, yy), y); await p.waitForTimeout(150); }
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1200);
  fs.writeFileSync(OUT + a.nome + '.txt', await p.evaluate(() => document.body.innerText));
  const r = await p.evaluate(`(${PAROLE})(${JSON.stringify(CERCA[a.nome] || {})})`);
  const h = Math.min(await p.evaluate(() => document.documentElement.scrollHeight), 14000);
  await p.screenshot({path: OUT + a.nome + '.png', clip: {x: 0, y: 0, width: 430, height: h}, fullPage: true});
  fs.writeFileSync(OUT + a.nome + '.json', JSON.stringify({url: a.url, catturata: new Date().toISOString(), parole: r, _clip: {y0: 0, h}}, null, 1));
  console.log(a.nome, h, Object.entries(r).map(([k, v]) => `${k}:${v && v[0] ? v[0].y : 'NO'}`).join(' '));
}
await b.close();
