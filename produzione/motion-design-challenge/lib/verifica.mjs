// Verifica tecnica di un MP4 di prova: node lib/verifica.mjs <video.mp4>
// 1) formato: 1920×1080, 30 fps, H.264, durata 5-8 s;
// 2) fluidità: differenza media tra fotogrammi consecutivi (YAVG di tblend=difference) → picchi (scatti) e fermi involontari;
// 3) loop: differenza tra primo e ultimo fotogramma.
// Scrive <video>.verifica.json accanto al video. Esce con 1 se il formato è sbagliato (i picchi sono avvisi: possono essere tagli voluti).
import { execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const FPS = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'config.json'), 'utf8')).fps;

const v = process.argv[2];
const sonda = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries',
  'stream=codec_name,width,height,r_frame_rate,nb_read_frames:format=duration', '-of', 'json', v]).toString());
const s = sonda.streams[0];
const [n, d] = s.r_frame_rate.split('/').map(Number);
const formato = { codec: s.codec_name, larghezza: s.width, altezza: s.height, fps: n / d, fotogrammi: +s.nb_read_frames, durata: +(+sonda.format.duration).toFixed(3) };
const errori = [];
if (formato.codec !== 'h264') errori.push('codec ' + formato.codec);
if (formato.larghezza !== 1920 || formato.altezza !== 1080) errori.push(`risoluzione ${formato.larghezza}×${formato.altezza}`);
if (Math.abs(formato.fps - FPS) > 0.01) errori.push('fps ' + formato.fps + ' (atteso ' + FPS + ')');
if (formato.durata < 4.9 || formato.durata > 8.1) errori.push('durata ' + formato.durata);

const testo = execFileSync('ffmpeg', ['-v', 'error', '-i', v, '-vf', 'scale=480:-2,format=gray,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-', '-f', 'null', '-'], { maxBuffer: 64 << 20 }).toString();
const diff = [...testo.matchAll(/YAVG=([\d.]+)/g)].map((m) => +m[1]);
const ord = [...diff].sort((a, b) => a - b);
const mediana = ord[Math.floor(ord.length / 2)] || 0;
const picchi = [], fermi = [];
diff.forEach((x, i) => {
  if (x > Math.max(6 * mediana, 1.5)) picchi.push({ fotogramma: i + 1, t: +((i + 1) / FPS).toFixed(2), diff: +x.toFixed(2) });
  const vicini = [diff[i - 1], diff[i + 1]].filter((y) => y !== undefined);
  if (x < 0.02 && vicini.length && Math.min(...vicini) > 0.3) fermi.push({ fotogramma: i + 1, t: +((i + 1) / FPS).toFixed(2) });
});
// scatti isolati: un fotogramma che cambia molto più di ENTRAMBI i vicini = discontinuità (non un movimento rapido ma continuo)
const scatti = [];
for (let i = 1; i < diff.length - 1; i++) {
  const x = diff[i], vic = Math.max(diff[i - 1], diff[i + 1]);
  if (x > 3 && x > 2.2 * vic) scatti.push({ fotogramma: i + 1, t: +((i + 1) / FPS).toFixed(3), diff: +x.toFixed(2), vicini: +vic.toFixed(2) });
}
const loop = +execFileSync('ffmpeg', ['-v', 'error', '-i', v, '-vf', `select='eq(n\\,0)+eq(n\\,${formato.fotogrammi - 1})',scale=480:-2,format=gray,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-`, '-fps_mode', 'passthrough', '-f', 'null', '-']).toString().match(/YAVG=([\d.]+)/)?.[1] || 0;
const esito = { video: v, formato, errori, fluidita: { mediana: +mediana.toFixed(3), massimo: +Math.max(...diff).toFixed(2), scatti, picchi, fermi }, differenzaPrimoUltimo: +(+loop).toFixed(2) };
writeFileSync(v.replace(/\.mp4$/, '.verifica.json'), JSON.stringify(esito, null, 2));
console.log(`${errori.length ? 'ERRORE ' + errori.join(', ') : 'formato ok'} · ${formato.fotogrammi} fotogrammi · ${formato.durata} s · diff mediana ${esito.fluidita.mediana}, max ${esito.fluidita.massimo} · SCATTI ${scatti.length}${scatti.length ? ' ' + scatti.map((p) => p.t + 's').join(' ') : ''} · picchi ${picchi.length} · fermi ${fermi.length} · primo/ultimo ${esito.differenzaPrimoUltimo}`);
process.exit(errori.length ? 1 : 0);
