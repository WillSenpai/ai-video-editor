// Suoni della scena della bilancia (William, 02/12/2026): dall'archivio sistema-audio, solo schede con licenza verificata
// (pacchetto UR.FASTEDITOR di William; impactSoft di Kenney, CC0). Ogni suono → assets/sfx/<nome>.wav (48 kHz, silenzio
// iniziale tolto, così l'attacco cade sull'istante del clip). La base musicale è un estratto della «musica tesa» del reel
// (Dark Fog, già in uso a quel punto del video). Uso: node prepara-audio.mjs
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {D as DURATA} from './tempi.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ARCH = path.resolve(DIR, '../../sistema-audio/archivio');
const SCELTI = {
  'incudine': 'Anvil Drop',              // il prezzo pieno che cade sul piatto: pesante, metallico
  'metallo': 'METAL HIT (1)',            // risonanza del giogo che sbatte
  'colpo-sordo': 'Deep solid hit',       // peso sotto l'incudine
  'sub': 'Cinematic Sub Drop - 02',      // il piatto che scende
  'tintinnio': 'Glittering Clink 02',    // una rata leggera che si appoggia
  'tocco-1': 'impactSoft medium 001', 'tocco-2': 'impactSoft medium 002', 'tocco-3': 'impactSoft medium 003', // rate impilate
  'salita': 'Deep riser',                // le rate si accumulano
  'campana': 'Done Bell',                // la bilancia si ferma in pari
  'whoosh-a': 'Page 11 - Whoosh_ Swish Sounds_5', 'whoosh-b': 'Page 11 - Whoosh_ Swish Sounds_4', 'whoosh-c': 'Page 12 - Whoosh_ Swish Sounds_7', // camera
  'cigolio': 'Comical Creaking Sound',   // perno del giogo (molto basso nel mix)
};
const schede = fs.readdirSync(path.join(ARCH, 'schede')).map((f) => JSON.parse(fs.readFileSync(path.join(ARCH, 'schede', f), 'utf8')));
const out = {};
for (const [nome, titolo] of Object.entries(SCELTI)) {
  const s = schede.find((j) => (j.title || '').toLowerCase() === titolo.toLowerCase() && j.licensing?.licenseStatus === 'verified');
  if (!s) throw new Error('scheda non trovata o licenza non verificata: ' + titolo);
  const dst = path.join(DIR, 'assets/sfx', nome + '.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(ARCH, s.file.storePath), '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,afade=t=in:d=0.003', '-ar', '48000', '-ac', '2', dst]);
  const vd = spawnSync('ffmpeg', ['-hide_banner', '-i', dst, '-af', 'volumedetect', '-f', 'null', '-'], {encoding: 'utf8'}).stderr;
  const dur = +(+execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dst]).toString()).toFixed(3);
  out[nome] = {assetId: s.assetId, titolo, file: `assets/sfx/${nome}.wav`, dur, peak: +(/max_volume: (-?[0-9.]+) dB/.exec(vd)?.[1] ?? -3), license: s.licensing.license, source: s.source?.pack || s.source?.creator || ''};
  console.log(nome.padEnd(12), String(dur).padEnd(7), out[nome].peak, 'dB', out[nome].license, '←', titolo);
}
fs.mkdirSync(path.join(DIR, 'dati'), {recursive: true});
fs.writeFileSync(path.join(DIR, 'dati/sfx.json'), JSON.stringify(out, null, 1));
// base musicale: 13 s della musica tesa del reel, con dissolvenze
execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '14', '-t', String(Math.ceil(DURATA + 1)), '-i', path.resolve(DIR, '../hf/assets/audio/musica-tesa.wav'),
  '-af', `volume=16dB,afade=t=in:d=0.6,afade=t=out:st=${Math.ceil(DURATA + 1) - 1.6}:d=1.6`, '-ar', '48000', '-ac', '2', path.join(DIR, 'assets/audio/musica.wav')]);
console.log(`musica: ${Math.ceil(DURATA + 1)} s dalla musica tesa (Dark Fog)`);
