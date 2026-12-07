// Effetti dal pacchetto UR.FASTEDITOR di William (archivio sistema-audio, licenza owned-by-william verificata).
// William, 02/12/2026: «per gli sfx usa gli woosh, swoosh e quelli più diffusi».
// Copia ogni suono in assets/sfx (WAV 48 kHz, silenzio iniziale tolto: l'attacco cade sull'istante del clip),
// misura durata e picco e aggiorna dati/sfx.json. Uso: node importa-sfx.mjs
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ARCH = path.resolve(DIR, '../../sistema-audio/archivio');
// nome nel progetto → titolo della scheda in archivio
const SCELTI = {
  'whoosh-corto-1': '1 - whoosh swoosh - short', 'whoosh-corto-4': '4 - whoosh swoosh - short', 'whoosh-corto-8': '8 - whoosh swoosh - short',
  'whoosh-3': '3 - whoosh swoosh - normal', 'whoosh-cine-1': 'cinematic whoosh 01', 'whoosh-profondo': 'deep whoosh hit',
  'swoosh-1': '1 - swoosh - short', 'swoosh-2': '2 - swoosh - short', 'swoosh-7': '7 - swoosh - short', 'swish-veloce': 'fast swish',
  'pop-bolla': 'bubble-pop-293342', 'clic-mouse': 'click_01', 'cassa': 'dragon-studio-cash-register-kaching-376867',
  'campanello': 'done bell', 'colpo': 'deep solid hit', 'riser': 'deep riser',
};
const schede = fs.readdirSync(path.join(ARCH, 'schede')).map((f) => JSON.parse(fs.readFileSync(path.join(ARCH, 'schede', f), 'utf8')));
const SFX = JSON.parse(fs.readFileSync(path.join(DIR, 'dati/sfx.json'), 'utf8'));
for (const [nome, titolo] of Object.entries(SCELTI)) {
  const s = schede.find((j) => (j.title || "").toLowerCase() === titolo.toLowerCase() && j.licensing?.licenseStatus === 'verified');
  if (!s) throw new Error('scheda non trovata o licenza non verificata: ' + titolo);
  const src = path.join(ARCH, s.file.storePath), out = path.join(DIR, 'assets/sfx', nome + '.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,afade=t=in:d=0.003', '-ar', '48000', '-ac', '2', out]);
  const vd = spawnSync('ffmpeg', ['-hide_banner', '-i', out, '-af', 'volumedetect', '-f', 'null', '-'], {encoding: 'utf8'}).stderr;
  const peak = +(/max_volume: (-?[0-9.]+) dB/.exec(vd)?.[1] ?? -3);
  const dur = +(+execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]).toString()).toFixed(3);
  SFX[nome] = {assetId: s.assetId, file: `assets/sfx/${nome}.wav`, dur, peak, license: s.licensing.license, source: s.source?.pack || ''};
  console.log(nome.padEnd(16), dur, 's', peak, 'dB ←', titolo);
}
fs.writeFileSync(path.join(DIR, 'dati/sfx.json'), JSON.stringify(SFX, null, 1));
