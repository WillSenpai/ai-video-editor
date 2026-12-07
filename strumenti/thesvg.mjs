#!/usr/bin/env node
// Icone di interfaccia di theSVG (MIT, 1.189 icone × 7 stili) scaricate in produzione/risorse/svg/thesvg/.
//   node strumenti/thesvg.mjs cerca "<parola>"              → nomi, tag e categorie che corrispondono
//   node strumenti/thesvg.mjs estrai <nome> <stile> [colore] → stampa l'SVG (currentColor sostituito dal colore, se dato)
//   node strumenti/thesvg.mjs stili                          → elenca gli stili
// Licenze e regole sui loghi di marchi: produzione/risorse/svg/thesvg/LEGGIMI.md
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../produzione/risorse/svg/thesvg');
const STILI = ['outline', 'glass', 'duotone', 'offset', 'fill', 'glass-outline', 'depth'];
const [cmd, a, b, c] = process.argv.slice(2);
const manifest = () => JSON.parse(fs.readFileSync(path.join(DIR, 'ui-icons.json'), 'utf8'));
const stile = (s) => JSON.parse(fs.readFileSync(path.join(DIR, 'ui-looks', `${s}.json`), 'utf8'));

if (cmd === 'stili') console.log(STILI.join('\n'));
else if (cmd === 'cerca' && a) {
  const m = manifest(), q = a.toLowerCase();
  // il manifest elenca le icone nei set; ogni voce ha almeno slug, e di solito tag e categoria
  const voci = [];
  const visita = (x) => { if (Array.isArray(x)) x.forEach(visita); else if (x && typeof x === 'object') { if (x.slug) voci.push(x); else Object.values(x).forEach(visita); } };
  visita(m);
  const trovate = voci.filter((v) => JSON.stringify(v).toLowerCase().includes(q));
  for (const v of trovate.slice(0, 60)) console.log(`${v.slug}${v.tags ? '  · ' + [].concat(v.tags).slice(0, 6).join(', ') : ''}`);
  console.log(`${trovate.length} icone`);
} else if (cmd === 'estrai' && a && b) {
  if (!STILI.includes(b)) { console.error(`stile sconosciuto: ${b} (${STILI.join(', ')})`); process.exit(2); }
  const svg = stile(b)[a];
  if (!svg) { console.error(`icona sconosciuta: ${a}`); process.exit(2); }
  process.stdout.write(c ? svg.replaceAll('currentColor', c) : svg);
} else { console.error('uso: node strumenti/thesvg.mjs cerca "<parola>" | estrai <nome> <stile> [colore] | stili'); process.exit(2); }
