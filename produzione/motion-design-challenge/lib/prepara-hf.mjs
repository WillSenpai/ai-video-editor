// Prepara un concept HyperFrames: copia nella sua cartella lib/ (three r187, kit3d, easing, gsap) e hyperframes.json.
// Uso: node lib/prepara-hf.mjs <cartella_concept>
// La sorgente è la build della libreria motion-knowledge (stessi file di tutte le tecniche 3D): niente duplicati divergenti.
import { cpSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const QUI = dirname(fileURLToPath(import.meta.url));
const WS = resolve(QUI, '..', '..', '..');
const SORGENTE = join(WS, 'motion-knowledge', 'library', 'techniques', 'forma-procedurale-3d', 'hyperframes', 'lib');
const dest = resolve(process.argv[2]);
if (!existsSync(SORGENTE)) throw new Error('manca la build della libreria: ' + SORGENTE);
mkdirSync(join(dest, 'lib'), { recursive: true });
cpSync(SORGENTE, join(dest, 'lib'), { recursive: true });
cpSync(join(QUI, 'hf'), join(dest, 'lib'), { recursive: true });   // moduli condivisi della challenge (glsl, grana…)
if (!existsSync(join(dest, 'hyperframes.json'))) writeFileSync(join(dest, 'hyperframes.json'), JSON.stringify({ name: dest.split(/[\\/]/).pop() }, null, 2));
console.log('lib pronta in', join(dest, 'lib'));
