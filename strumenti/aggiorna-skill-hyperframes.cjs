// Aggiorna le skill HyperFrames del progetto e quelle globali, poi riporta cosa è cambiato.
// Uso: node strumenti/aggiorna-skill-hyperframes.cjs
// Non lancia `npx hyperframes events` (telemetria) e non tocca le skill che non vengono da skills-lock.json.
// Le skill «internal» (motion-doctrine, cut-the-curve, seam-craft) non sono installabili con `skills`: si riscaricano a mano
// dal repository heygen-com/hyperframes (.agents/skills/), vedi ORIGINE.md nella loro cartella.
const {spawnSync} = require('child_process');
const path = require('path');
const radice = path.resolve(__dirname, '..');
// Solo queste skill: `update` senza nomi aggiornerebbe TUTTE le skill globali (altre fonti, più di 20).
const NOMI = ['hyperframes', 'hyperframes-cli', 'hyperframes-registry', 'media-use', 'remotion-to-hyperframes'];
const esegui = (etichetta, args, cwd) => {
  console.log(`\n== ${etichetta}`);
  const r = spawnSync('npx', ['-y', 'skills', ...args], {cwd, stdio: 'inherit', shell: true});
  if (r.status !== 0) console.log(`(uscita ${r.status})`);
  return r.status === 0;
};
const a = esegui('Skill del progetto', ['update', 'hyperframes', 'media-use'], radice);
const b = esegui('Skill globali', ['update', '-g', ...NOMI], radice);
console.log(`\nProgetto: ${a ? 'ok' : 'errore'} · Globali: ${b ? 'ok' : 'errore'}`);
process.exit(a && b ? 0 : 1);
