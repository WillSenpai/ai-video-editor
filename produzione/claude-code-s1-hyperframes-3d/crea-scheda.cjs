// Ricostruisce scheda.json da index.html (tempi dei clip) e dalle parole del montaggio. Uso: node produzione/claude-code-s1-hyperframes/crea-scheda.cjs
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..') + '/';
const html = fs.readFileSync(root + 'claude-code-s1-hyperframes/index.html', 'utf8');
const words = Object.fromEntries(JSON.parse(fs.readFileSync(root + 'claude-code-s1-motion-v2/words.json', 'utf8')).map(w => [w.id, w]));
const blocks = Object.fromEntries(JSON.parse(fs.readFileSync(root + 'claude-code-s1-motion-v3/cue-map.json', 'utf8')).blocks.map(b => [b.el, b]));

const attr = (tag, name) => { const m = tag.match(new RegExp(' ' + name + '="([^"]*)"')); return m ? m[1] : undefined; };
const rows = [...html.matchAll(/<div id="(w-[a-z]+)" class="clip word"[^>]*>/g)].map(m =>
  [m[0], m[1], attr(m[0], 'data-text'), attr(m[0], 'data-start'), attr(m[0], 'data-duration'), attr(m[0], 'data-track-index'), attr(m[0], 'data-swap')]);
const ms = s => Math.round(parseFloat(s) * 1000);
const n = i => String(i + 1).padStart(2, '0');
const cues = [], events = [], text = [];
rows.forEach((m, i) => {
  const [, id, t, start, dur, lane, swap] = m;       // m[0] e il tag intero
  const key = id.replace(/^w-/, '');
  const blk = Object.values(blocks).find(b => b.text === t);
  const cueEnd = Math.max(...blk.words.map(w => words[w].end));
  cues.push({id: 'S1-C' + n(i), text: t, start_ms: ms(start), end_ms: cueEnd, source: 'estimated'});
  events.push({id: 'S1-E' + n(i), cue: 'S1-C' + n(i), technique: 'rivelazione', target: t, start_ms: ms(start), end_ms: ms(start) + 300});
  if (swap) events.push({id: 'S1-E' + n(i) + 's', cue: 'S1-C' + n(i), technique: 'enfasi', target: t, start_ms: ms(swap), end_ms: ms(swap) + 280,
    sync_reason: 'Cambio di font, colore e dimensione sul passaggio di significato, dopo l\'ingresso della parola.'});
  text.push({id: 'S1-T' + n(i), text: t, start_ms: ms(start), end_ms: ms(start) + ms(dur)});
});
const scheda = {
  revision: 'claude-code-s1-hyperframes', width: 540, height: 960,
  scenes: [{
    id: 'S1', start_ms: 0, end_ms: 9230, family: 'tipografia',
    objective: 'Aprire con la domanda, dissolvere il logo sul «dipende» e passare alla domanda successiva.',
    composition: 'Titolo in alto, logo 3D al centro, domanda a blocchi sotto il logo, caption in basso; sfondo a campi, fluidi, forme e filtro.',
    acceptance: 'Ogni parola entra sul proprio cue, i testi restano nell\'area sicura e leggibili sul fondo del momento.',
    cues, events, text,
  }],
};
fs.writeFileSync(root + 'claude-code-s1-hyperframes/scheda.json', JSON.stringify(scheda, null, 2));
console.log('cue', cues.length, 'eventi', events.length, 'testi', text.length);
