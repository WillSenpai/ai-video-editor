// Esplora la pagina d'acquisto Apple in formato telefono: elenca pulsanti e opzioni (solo lettura).
import {createRequire} from 'node:module';
const require = createRequire('C:/Users/William Casotto/AI Video Editor/telegram-emoji-dl/package.json');
const {chromium, devices} = require('playwright');
const b = await chromium.launch({executablePath: process.env.CHROME});
const ctx = await b.newContext({...devices['iPhone 15 Pro Max'], locale: 'it-IT'});
const p = await ctx.newPage();
await p.goto(process.argv[2] || 'https://www.apple.com/it/shop/buy-iphone/iphone-18-pro', {waitUntil: 'domcontentloaded', timeout: 90000});
await p.waitForTimeout(8000);
const r = await p.evaluate(() => [...document.querySelectorAll('button, input[type=radio], label, a')].filter(e => e.offsetParent || e.type === 'radio').map(e => {
  const b = e.getBoundingClientRect(); return `${e.tagName} ${e.type || ''} name=${e.name || ''} val=${e.value || ''} y=${Math.round(b.y + scrollY)} «${(e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 70)}»`;
}).filter(s => /radio|BUTTON|LABEL/.test(s)).slice(0, 120));
console.log(r.join('\n'));
await p.screenshot({path: 'esplora.png'});
await b.close();
