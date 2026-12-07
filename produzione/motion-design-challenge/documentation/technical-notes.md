# Note tecniche

## Ambiente (verificato il 28/11/2026)
- **After Effects:** non installato (cartelle vuote). William ha scelto HyperFrames + Blender.
- **Remotion:** escluso.
- **Blender:** 4.4.3 portatile, Cycles OptiX su RTX 5060 8 GB.
- **HyperFrames:** 0.9.34, Three.js r187.
- **FFmpeg:** di sistema.

## Strumenti della challenge (`lib/`)
- `bl_comune.py`: impostazione di Cycles dai profili `veloce`, `vetro`, `volume` e `pieno`, che legge `config.json` e `concept.json`. Contiene anche mesh da dati, curve di easing e `rendi()`, che rende fotogrammo per fotogrammo con lo stato funzione di `t`.
  - Variabili: `BL_PROFILO`, `BL_PERC`, `BL_CAMPIONI`, `BL_MASTER=1` (salva il `.blend`).
- `prova-blender.sh <concept> <fotogrammi> <uscita> [perc]`: rende i fotogrammi indicati e crea il foglio di contatto.
- `prepara-hf.mjs <concept>`: copia nella cartella del concept la lib della libreria motion-knowledge (three, kit3d, easing, gsap) e `lib/hf/glsl.mjs`.
- `prova-hf.sh <concept> <t1,t2…> <uscita>`: `hyperframes snapshot --browser-gpu` e foglio di contatto.
- `foglio.mjs`: foglio di contatto con FFmpeg (concat + tile).

## Concept: sorgenti, motore, dipendenze
| # | Sorgente | Motore | Tecniche principali |
|---|---|---|---|
| B01 | `2d-backgrounds/B01-memphis/index.html + scena.mjs (+ lib/)` | HyperFrames, SVG (scena.mjs) | shape layer SVG con ombra piena; trim path (stroke-dashoffset); stagger con back.out |
| B02 | `2d-backgrounds/B02-optical-illusion/index.html + scena.mjs (+ lib/)` | HyperFrames, shader GLSL su quad (scena.mjs) | strisce con antialias fwidth; onda radiale (displacement di fase); XOR anelli × settori (illusione di rotazione) |
| B03 | `2d-backgrounds/B03-paper-cutout/index.html + scena.mjs (+ lib/)` | HyperFrames, SVG con filtri (scena.mjs) | bordi strappati con feTurbulence + feDisplacementMap; grana di carta con feDiffuseLighting moltiplicata; ombre che crescono con la separazione |
| B04 | `2d-backgrounds/B04-pop-art-halftone/index.html + scena.mjs (+ lib/)` | HyperFrames, shader GLSL su quad (scena.mjs) | retino Ben-Day a tre griglie ruotate (0°, 15°, 75°); punti con raggio = √valore e antialias fwidth; stampa in moltiplicazione (CMY) |
| B05 | `2d-backgrounds/B05-swiss-grid/index.html + scena.mjs (+ lib/)` | HyperFrames, SVG + Inter / JetBrains Mono (scena.mjs) | griglia modulare con coordinate reali; un solo controller di layout interpolato (null); wipe di crescita per asse |
| B06 | `2d-backgrounds/B06-organic-shapes/index.html + scena.mjs (+ lib/)` | HyperFrames, SVG con maschera gooey (scena.mjs) | contorno radiale ad armoniche animate (morph continuo); gooey: feGaussianBlur + soglia alfa in feColorMatrix; maschera (track matte) su campo di gradienti animati |
| B07 | `2d-backgrounds/B07-neo-brutalism/index.html + scena.mjs (+ lib/)` | HyperFrames, SVG + Archivo Black (scena.mjs) | posizione e scala con overshoot (back.out forte); motion blur direzionale ∝ velocità (feGaussianBlur anisotropo); camera shake a decadimento esponenziale |
| B08 | `2d-backgrounds/B08-gradient-waves/index.html + scena.mjs (+ lib/)` | HyperFrames, SVG (scena.mjs) | onde come somma di seni a ritmi diversi; cresta viaggiante con ritardo per fascia (overlapping); gradienti per livello con stop animati |
| B09 | `2d-backgrounds/B09-neo-bauhaus/index.html + scena.mjs (+ lib/)` | HyperFrames, SVG (scena.mjs) | griglia modulare con figure primarie; clipPath per tessera (matte); rotazioni a tempo (battute) con back.out |
| B10 | `2d-backgrounds/B10-glitch-poster/index.html + scena.mjs (+ lib/)` | HyperFrames, canvas 2D (scena.mjs) | strati d'inchiostro separati in multiply (risograph); fuori registro come separazione cromatica; displacement a strisce |
| B11 | `2d-backgrounds/B11-generative-line-art/index.html + scena.mjs (+ lib/)` | HyperFrames, canvas 2D (scena.mjs) | campo di flusso da rumore di valore 3D seminato; integrazione delle linee (tracciati procedurali); trim progressivo |
| B12 | `2d-backgrounds/B12-retro-futurism/index.html + scena.mjs (+ lib/)` | HyperFrames, shader GLSL su quad (scena.mjs) | ray-cast analitico su piano/half-pipe (deformazione prospettica esatta); griglia con antialias fwidth (in flusso uniforme); sole a bande procedurali |
| A01 | `3d-backgrounds/A01-liquid-chrome/scena.py (+ .blend master)` | Blender 4.4 Cycles (script scena.py) | metaball a unione morbida; metallo a film sottile (iridescenza fisica); riflessi d'ambiente da pannelli invisibili in camera |
| A02 | `3d-backgrounds/A02-fluid-gradient/index.html + scena.mjs (+ lib/)` | HyperFrames + Three.js r187, shader propri (scena.mjs) | displacement nel vertex shader (simplex a 2 ottave); normali per differenze finite; gradiente a 4 colori ciclico |
| A03 | `3d-backgrounds/A03-glass-refraction/scena.py (+ .blend master)` | Blender 4.4 Cycles, profilo vetro (scena.py) | dispersione con tre BSDF vetro (IOR 1,49/1,52/1,555 per canale); caustiche MNEE dal fascio sui prismi; volume limitato per i raggi visibili |
| A04 | `3d-backgrounds/A04-fractal-tunnel/index.html + scena.mjs (+ lib/)` | HyperFrames + Three.js r187, raymarching GLSL (scena.mjs) | spugna di Menger infinita (formula Quilez) con livelli frazionari; rotazione per livello; settori polari specchiati senza cuciture |
| A05 | `3d-backgrounds/A05-digital-glitch/index.html + scena.mjs (+ lib/)` | HyperFrames + Three.js r187 (InstancedMesh + shader di post su render target) | InstancedMesh di voxel con ritardo per elemento; shader di post: spostamento a bande, macroblocchi, separazione RGB, pixel sort per colonne, blocchi tinti, scanline; glitch temporizzati su griglia ritmica (gaussiane) |
| A06 | `3d-backgrounds/A06-kinetic-silk/scena.py (+ .blend master)` | Blender 4.4 Cycles (scena.py) | linee centrali parametriche con morph treccia → nodo torico; riferimento mobile con torsione; sezione con pieghe animate |
| A07 | `3d-backgrounds/A07-particle-explosion/index.html + scena.mjs (+ lib/)` | HyperFrames + Three.js r187 (Points con vertex shader analitico, UnrealBloom) | particelle in forma chiusa nel vertex shader (deterministiche in qualsiasi ordine); attrazione con ritardo per particella (overlapping); scie con due copie fantasma a t - dt |
| A08 | `3d-backgrounds/A08-topographic-wave/index.html + scena.mjs (+ lib/)` | HyperFrames + Three.js r187 (isolinee nel fragment shader) | isolinee con fract + fwidth (antialias in spazio schermo); curve maestre ogni cinque; rilievo fbm + onde radiali + onda viaggiante nel vertex shader |
| A09 | `3d-backgrounds/A09-inflatable-geometry/scena.py (+ .blend master)` | Blender 4.4 Cycles (scena.py) | superellissoidi parametrici (sfera, cuscino, capsula); caduta libera con stretch proporzionale alla velocità; squash a molla smorzata e rimbalzi in forma chiusa |
| A10 | `3d-backgrounds/A10-volumetric-light/scena.py (+ .blend master)` | Blender 4.4 Cycles, profilo volume + compositor (scena.py) | volume limitato con densità modulata da rumore; spot colorati animati (accensione expo.out sfalsata); griglia procedurale emissiva con onda radiale (tempo da nodo Valore) |

## Come si rigenera
- Concept Blender: `bash lib/render.sh 3d-backgrounds/<cartella> <versione>` (PNG in frames/, MP4 H.264 CRF 16, .blend master, verifica).
- Concept HyperFrames: stesso comando; dentro usa `npx hyperframes render --browser-gpu`. Anteprima interattiva: `npx hyperframes preview <cartella>`.
- Fotogrammi singoli: `bash lib/prova-blender.sh` o `bash lib/prova-hf.sh`.
- Anteprime statiche: `node lib/anteprime-finali.mjs`. Showcase: `node showcase/build.mjs`, poi render.
- Parametri globali (risoluzione, fps, durata, profilo Blender, codifica) in `config.json`; per concept in `concept.json` (campo `override`).

## Note sui singoli concept
- A01: il pavimento specchio della prima prova è stato tolto (rifletteva i pannelli come blocchi); v1.1 corregge uno scatto all'inizio dell'esplosione (anticipazione + power3.out).
- A03: Blender 4.4 non ha la dispersione nel Principled → tre BSDF vetro (R, G, B) sommate. Lo spettro sono sei spot colorati reali, ma la loro direzione è guidata dalla rotazione del prisma, non calcolata. Uno spot stretto ha la potenza di un punto luce: servono ~10⁵ W. Una sorgente di luce dentro il vetro è bloccata dai raggi d'ombra: va messa fuori.
- A04: con il KIFS libero le stime di distanza si rompevano → spugna di Menger. Il cambio di simmetria sta sotto un lampo (numero di settori non intero = cuciture).
- A07: particelle in forma chiusa invece della simulazione con cache prevista dal piano (stesso risultato, deterministico).
- A09: deformazioni analitiche invece della simulazione cloth prevista come rischio: è l'alternativa dichiarata nel piano.
- B02 e B12: le spirali e i bracci devono avere coefficienti angolari interi (altrimenti cucitura su atan); `fwidth` va chiamato fuori da rami non uniformi (B12 mostrava la griglia invertita).
- B11: il mandala è un caleidoscopio vero (piegatura continua nel settore fondamentale + 32 copie con clip); rimettere i punti nel loro settore spezzava le linee.
