// Anteprime statiche dagli MP4 di prova: node lib/anteprime-finali.mjs [ID…]
// Per ogni concept prende l'ultima prova (renders/prova-v*.mp4), estrae il fotogramma hero (metà della fase «hero»
// in concept.json) in previews/<ID>-hero.png e un foglio di cinque istanti (introduzione, sviluppo, hero, dopo, fine)
// in previews/<ID>-foglio.jpg. Restituisce anche l'elenco per lo showcase.
import { readdirSync, readFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const R = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const filtro = process.argv.slice(2);
const cartelle = ['3d-backgrounds', '2d-backgrounds', 'combo-backgrounds'].flatMap((d) => readdirSync(join(R, d)).map((n) => join(R, d, n)));
mkdirSync(join(R, 'previews'), { recursive: true });
for (const c of cartelle) {
  const id = c.split(/[\\/]/).pop().slice(0, 3);
  if (filtro.length && !filtro.includes(id)) continue;
  const rd = join(c, 'renders');
  if (!existsSync(rd)) { console.log(id, 'nessun render'); continue; }
  const prove = readdirSync(rd).filter((f) => /^prova-v[\d.]+\.mp4$/.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (!prove.length) { console.log(id, 'nessun render'); continue; }
  const mp4 = join(rd, prove.at(-1));
  const cj = JSON.parse(readFileSync(join(c, 'concept.json'), 'utf8'));
  const hero = cj.fasi.find((f) => f.nome.startsWith('hero')) || cj.fasi[2];
  const th = +(((hero.da + hero.a) / 2)).toFixed(2);
  const tempi = [0.3, Math.min(2.4, hero.da - 0.6), th, Math.min(6.2, hero.a + 0.6), 6.9];
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(th), '-i', mp4, '-frames:v', '1', join(R, 'previews', `${id}-hero.png`)]);
  const tmp = join(R, 'previews', `.${id}`); rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp);
  tempi.forEach((t, i) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(t), '-i', mp4, '-frames:v', '1', '-vf', 'scale=640:-2', join(tmp, `${i}.png`)]));
  execFileSync('node', [join(R, 'lib', 'foglio.mjs'), tmp, join(R, 'previews', `${id}-foglio.jpg`), '5', '640'], { stdio: 'ignore' });
  rmSync(tmp, { recursive: true, force: true });
  console.log(id, prove.at(-1), 'hero', th);
}
