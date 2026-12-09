// Mix di riferimento dalla timeline: legge i clip <audio> di index.html (inizio, durata, volume, fade) e li somma con FFmpeg,
// senza normalizzare, così la loudness misurata è quella che avrà il render. Uscita: renders/mix-riferimento.mp3 (+ .wav).
// Uso: node mix-riferimento.mjs   (prova tecnica, non approvata: serve a William per ascoltare prima del render)
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
const dur = +/data-composition-id="main"[^>]*data-duration="([\d.]+)"/.exec(html)[1];
const att = (tag, k) => (new RegExp(`${k}="([^"]*)"`).exec(tag) || [])[1];
const clip = [...html.matchAll(/<audio [^>]*>/g)].map(([t]) => ({src: att(t, 'src'), a: +att(t, 'data-start'), d: +att(t, 'data-duration'),
  vol: +(att(t, 'data-volume') ?? 1), fi: +(att(t, 'data-fade-in') ?? 0), fo: +(att(t, 'data-fade-out') ?? 0)}));
const arg = ['-v', 'error', '-y'], filtri = [];
clip.forEach((c, i) => {
  arg.push('-i', path.join(DIR, c.src));
  let f = `[${i}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${c.d},asetpts=PTS-STARTPTS,volume=${c.vol}`;
  if (c.fi) f += `,afade=t=in:d=${c.fi}`;
  if (c.fo) f += `,afade=t=out:st=${Math.max(0, c.d - c.fo).toFixed(3)}:d=${c.fo}`;
  f += `,adelay=${Math.round(c.a * 1000)}:all=1[a${i}]`;
  filtri.push(f);
});
filtri.push(`${clip.map((_, i) => `[a${i}]`).join('')}amix=inputs=${clip.length}:normalize=0:duration=longest,atrim=0:${dur}[out]`);
fs.mkdirSync(path.join(DIR, 'renders'), {recursive: true});
const WAV = path.join(DIR, 'renders/mix-riferimento.wav'), MP3 = path.join(DIR, 'renders/mix-riferimento.mp3');
let r = spawnSync('ffmpeg', [...arg, '-filter_complex', filtri.join(';'), '-map', '[out]', '-c:a', 'pcm_s16le', WAV], {encoding: 'utf8'});
if (r.status) throw new Error(r.stderr);
r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', WAV, '-c:a', 'libmp3lame', '-b:a', '192k', MP3], {encoding: 'utf8'});
if (r.status) throw new Error(r.stderr);
const m = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', WAV, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], {encoding: 'utf8'});
const j = JSON.parse(/\{[^{}]*"input_i"[^{}]*\}/s.exec(m.stderr)[0]);
const ok = Math.abs(+j.input_i + 14) <= 1 && +j.input_tp <= -1;
console.log(`${clip.length} clip, ${dur} s → ${path.relative(DIR, MP3)}: ${j.input_i} LUFS, ${j.input_tp} dBTP ${ok ? 'ok' : 'FUORI LIMITE (-14 ± 1 LUFS, max -1 dBTP)'}`);
process.exitCode = ok ? 0 : 1;
