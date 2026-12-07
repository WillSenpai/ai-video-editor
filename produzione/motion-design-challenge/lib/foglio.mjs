// Foglio di contatto: node lib/foglio.mjs <cartella_png> <uscita.jpg> [colonne=4] [larghezza_cella=640]
// Mette in griglia tutti i PNG della cartella (ordine alfabetico) con il numero di fotogramma sovrimpresso.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const [dir, out, colArg = '4', cellArg = '640'] = process.argv.slice(2);
const file = readdirSync(dir).filter(f => /\.png$/i.test(f)).sort();
if (!file.length) { console.error('nessun PNG in', dir); process.exit(1); }
const col = Math.min(+colArg, file.length), righe = Math.ceil(file.length / col), cella = +cellArg;
const args = ['-v', 'error', '-y'];
file.forEach(f => args.push('-i', join(dir, f)));
let filtro = '';
file.forEach((f, i) => {
  const n = f.replace(/\D/g, '');
  filtro += `[${i}:v]scale=${cella}:-2,setsar=1,format=rgb24,drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='${n}':x=10:y=10:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.55[c${i}];`;
});
filtro += file.map((_, i) => `[c${i}]`).join('') + `concat=n=${file.length}:v=1:a=0,tile=${col}x${righe}:padding=4:color=0x202020[o]`;
args.push('-filter_complex', filtro, '-map', '[o]', '-frames:v', '1', '-q:v', '3', out);
execFileSync('ffmpeg', args, { stdio: 'inherit' });
console.log('foglio:', out, `(${file.length} fotogrammi)`);
