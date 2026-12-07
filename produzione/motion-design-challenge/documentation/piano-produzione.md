# Piano — Motion Design Challenge (22 background 2D/3D, 1920×1080)

## Context
William chiede un portfolio di 22 background animati (10 in 3D, 12 in 2D), di livello da studio, ciascuno con una propria direzione artistica e quattro fasi (introduzione, sviluppo, hero moment, chiusura in loop), più uno showcase complessivo. Il master prompt nomina After Effects, Blender e Remotion, ma chiede di verificare prima l'ambiente. Il lavoro serve anche ad arricchire la libreria `motion-knowledge`: ogni tecnica nuova va archiviata e deve essere recuperabile.

## Verifica dell'ambiente: risultati e criticità
| Strumento | Stato | Conseguenza |
|---|---|---|
| After Effects | **Non installato** (William ha scelto di non reinstallarlo). `Adobe After Effects 2026` è vuota; la cartella 2025 contiene solo `Plug-ins/Presets/Scripts`, senza `AfterFX.exe` né `aerender.exe` | Niente `.aep`. Ricreo shape layer, Repeater, Trim Paths, track matte ed espressioni in HyperFrames (SVG, GSAP, canvas, GLSL) |
| Remotion | Escluso per decisione di William (27/11) | Non lo uso |
| HyperFrames + Three.js r187 (`kit3d.mjs`) + GSAP adapter | Funzionanti | Motore per tutti i 2D, per i 3D procedurali e per lo showcase |
| Blender 4.4.3 portatile, Cycles OptiX (RTX 5060 8 GB) | Funzionante, circa 2,4 s a fotogramma nel profilo «veloce» (misurato su 1080×1920) | Motore per i 3D con trasporto della luce reale: rifrazione, caustiche, volumetrie, simulazioni |
| FFmpeg | Presente | Codifica, controlli tecnici e fogli di anteprima |

Trappole già note, da rispettare negli script Blender: in `-b` le mesh si creano con `bpy.data.meshes.new` + `from_pydata`, mai con `bpy.ops.mesh.primitive_*`; i nodi hanno nomi italiani, quindi si svuota `node_tree.nodes` e si ricrea. In Three.js: niente `Math.random`, `requestAnimationFrame` o timer, ma solo `kit.casuale(seme)` e uno stato funzione di `t`; luci e materiali fissi nel tempo; il vetro ha bisogno di un fondo da rifrangere.

Il workspace non è un repository git, quindi lavoro in una cartella nuova senza toccare i progetti esistenti.

## Pipeline
- **Cartella:** `produzione/motion-design-challenge/` con `3d-backgrounds/A01…A10`, `2d-backgrounds/B01…B12`, `showcase/`, `previews/`, `renders/`, `references/` e `documentation/` (`creative-direction.md`, `technical-notes.md`, `evaluation.md`).
- **Impostazioni modificabili:** `config.json` alla radice (larghezza, altezza, fps, durata predefinita, profilo Blender). Ogni concept può sovrascriverle nel proprio `concept.json`, che contiene anche palette, fasi con tempi, seme, parametri e punteggio.
- **Concept HyperFrames:** cartella indipendente con `index.html` e `scena.mjs` (Three.js) oppure `scena.js` (SVG/GSAP/canvas). Librerie condivise in `produzione/motion-design-challenge/lib/`: le copio da `kit3d.mjs` e dal GSAP adapter, non le duplico con un altro nome. Il render avviene con `npx hyperframes render`.
- **Concept Blender:** script `scena.py` parametrico, stesso schema di `strumenti/blender/galleria.py` (argomenti, `BL_PROFILO`, rilevamento della GPU). Salva anche il `.blend` come master modificabile e produce PNG, codificati poi in MP4 H.264 con FFmpeg.
- **Prima di ogni concept** cerco nella libreria con `node motion-knowledge/scripts/cerca.mjs "…"` e riuso le tecniche esistenti: `chromatic-aberration`, `glitch-displacement`, `corridoio-3d-volumetrico-webgl`, `forma-procedurale-3d`, `crt-tv-look`, `sfondo-mesh-grana-profondita` e altre.

## Art direction dei 22 concept
Durata 6-8 s a 30 fps. Ogni concept ha un hero moment diverso.

### 3D (Gruppo 1: A1-A4; Gruppo 2: A5-A10)
| # | Motore | Costruzione | Hero moment |
|---|---|---|---|
| A1 Liquid Chrome | Blender Cycles | Metaball e mesh suddivisa con displacement a rumore animato; cromo a film sottile per l'iridescenza; ambiente di strisce emissive viola, ciano, magenta e arancio; dolly in avvicinamento | La goccia si divide in tre gocce che si riuniscono in un toro (morph) |
| A2 Fluid Gradient Mesh | HyperFrames Three.js con shader | 4 lamine traslucide con displacement di rumore nel vertex shader e gradiente che scorre; ogni livello ha un ritmo proprio | Le lamine si fondono in un'unica superficie e poi si sfogliano |
| A3 Glass Refraction | Blender Cycles | Prismi e sfere di vetro; dispersione con tre BSDF vetro (un IOR per canale R, G, B); caustiche MNEE; profondità di campo; carrello tra i prismi | Un fascio di luce attraversa il prisma e apre lo spettro sul pavimento |
| A4 Fractal Tunnel | HyperFrames GLSL raymarching | Frattale KIFS/Menger con fold animati, camera fly-through, motion blur per accumulo di sotto-fotogrammi | Il numero di fold cresce e il tunnel sboccia in un caleidoscopio |
| A5 Digital Glitch | Three.js + pass di post-processing | Monolite geometrico; shader con pixel sorting, separazione RGB, spostamento a blocchi e scanline; glitch su una griglia ritmica | Il monolite si frammenta in voxel e si ricompone |
| A6 Kinetic Silk | Blender Cycles | Nastri come curve estruse, Curve modifier lungo percorsi, onda di deformazione, satin anisotropico, motion blur | Un nastro attraversa la camera; poi i nastri si intrecciano in un nodo |
| A7 Particle Explosion | Three.js Points (circa 60.000) | Simulazione deterministica a passo fisso calcolata in fase di build (esplosione, turbolenza, attrattori); scie con posizioni precedenti; profondità di campo con sprite | Le particelle si condensano in un icosaedro e poi si dissolvono |
| A8 Topographic Wavefield | Three.js linee | Curve di livello (marching squares su un campo d'altezza a onde) in strati sovrapposti | Un'onda solleva le linee in un rilievo 3D, che poi si riappiattisce |
| A9 Inflatable Geometry | Blender (cloth con pressione + collisioni, sim cotta) | Forme gonfiabili lucide che cadono, rimbalzano e si urtano; squash and stretch fisico | Una forma si gonfia e spinge via le altre |
| A10 Volumetric Light | Blender Cycles volume | Volume scatter, spot che spazzano la scena, griglia prospettica emissiva, pulviscolo, glare del compositor | I fasci si accendono in sequenza e si incrociano mentre la camera attraversa la griglia |

### 2D (Gruppo 3: B1-B4; Gruppo 4: B5-B8; Gruppo 5: B9-B12), tutti in HyperFrames
| # | Costruzione | Hero moment |
|---|---|---|
| B1 Memphis | Forme SVG; squiggle con trim path (`stroke-dashoffset`); ingressi elastici sfalsati; grana carta | Il caos si incastra di colpo in un pattern a piastrelle |
| B2 Optical Illusion | Op-art in GLSL (moiré concentrico, onde alla Riley), bianco e nero con un accento | Gli anelli si invertono in un tunnel illusorio a spirale |
| B3 Paper Cutout | Livelli SVG con bordi irregolari (feTurbulence), texture carta, ombre legate alla profondità, parallax | La scena si apre come un libro pop-up e i livelli si staccano |
| B4 Pop Art Halftone | Retino in GLSL guidato dalle forme animate, Ben-Day, esplosione a stella | I punti esplodono in una stella che fa da wipe |
| B5 Swiss Grid | Griglia modulare in CSS, blocchi, fasce tipografiche, controlli «null» in JS | L'intera griglia si rimescola (FLIP) in una nuova composizione |
| B6 Organic Fluid | Path SVG in morph (interpolazione a punti uguali), filtro gooey per le fusioni, gradienti animati | Le forme si fondono in una massa unica e poi si separano |
| B7 Neo Brutalism | Bordi spessi, ombre piene, entrate violente con blur direzionale, keyframe tenuti, overshoot | Blocchi in collisione, impatto e assestamento a pila |
| B8 Gradient Waves | Onde SVG stratificate con gradienti che scorrono e maschere | Una cresta attraversa lo schermo e ricolora tutto |
| B9 Neo Bauhaus | Primitive su griglia, quarti di cerchio che ruotano, linee con trim path, incastri | Cascata di rotazioni delle tessere che genera una struttura nuova |
| B10 Glitch Poster | Poster tipografico in canvas; separazione RGB da stampa riso, slit-scan, spostamento a blocchi (diverso da A5: editoriale e piatto) | Il poster si taglia a strisce e si ricompone |
| B11 Generative Line Art | Migliaia di linee in canvas (flow field, armonografo) disegnate progressivamente | Le linee si intrecciano in un mandala simmetrico, che poi si deforma |
| B12 Retro Futurism | Griglia prospettica in scorrimento, sole a bande, glow neon, texture VHS (riusa `crt-tv-look`) | La griglia si piega in un tunnel e il sole si eclissa |

## Standard di animazione (applicati a ciascun concept)
- Quattro fasi con tempi scritti in `concept.json`, verificabili sui fotogrammi.
- Niente easing lineare salvo i movimenti continui di camera; overlap con stagger e follow-through; un solo punto focale per volta.
- La chiusura riporta la scena allo stato iniziale quando il loop è possibile: lo stato è funzione periodica di `t` oppure il primo e l'ultimo fotogramma coincidono.

## Decisioni di William (28/11/2026)
- Niente After Effects: i master sono HyperFrames (HTML/JS) e Blender (`.blend` e `.py`).
- **Un ok per gruppo** per gli MP4 di prova.
- Showcase **muto**.

## Esecuzione per gruppi (con i punti di approvazione)
Ogni gruppo passa per due fasi.

**Fase A, senza approvazione.** Per ciascun concept del gruppo:
1. cerco nella libreria;
2. scrivo la direzione artistica in `concept.json` e `creative-direction.md`;
3. costruisco la scena;
4. renderizzo i fotogrammi chiave a piena risoluzione (inizio, 25 %, hero, fine, più le transizioni di fase);
5. correggo e assegno un punteggio provvisorio.

A fine gruppo preparo il **foglio del gruppo** (`previews/gruppo-N.jpg`) e un artifact privato con fotogrammi, fasi e punteggi. Poi **mi fermo e aspetto l'ok di William.**

**Fase B, dopo l'ok.** Renderizzo gli MP4 di prova nominati `prova-vX.Y.mp4`, tenendo solo le ultime due versioni, e verifico i video. Il punteggio definitivo va in `evaluation.md`. Un concept sotto 8/10 si rifà. Archivio le tecniche nella libreria con stato `implemented`: diventano `validated` solo quando William approva il render. Poi passo al gruppo successivo.

**Export finale e showcase:** prima presento uno storyboard visuale completo, con ogni segmento, transizione ed etichetta e i tempi `mm:ss.mmm`. Esporto solo dopo l'approvazione esplicita. Ogni modifica successiva invalida il consenso.

## Rischi tecnici e come li gestisco
- **Tempi Blender:** il 2,4 s a fotogramma è stato misurato su una scena senza caustiche, quindi non vale per tutti. Per ogni concept Blender faccio un benchmark su un fotogramma prima di scegliere campioni e risoluzione. A3 (caustiche MNEE e dispersione a tre IOR) e A10 (volume scatter) usano un profilo dedicato `BL_PROFILO=vetro` / `volume` con più rimbalzi di trasmissione e volume e un denoiser più forte. Se serve, A10 usa il volume solo dentro un cubo limitato, non nel mondo. Se un fotogramma supera circa 15 s, riduco i campioni o semplifico e lo segnalo.
- **A7, 60.000 particelle con seek fuori ordine:** in fase di build integro la simulazione a passo fisso (1/120 s) da `t = 0` con il seme fisso e salvo in memoria un fotogramma chiave ogni 10, circa 21 × 720 KB. A ogni seek riparto dalla chiave precedente e integro fino a `t`, così l'immagine è identica in qualunque ordine. La doppia passata in ordine inverso lo verifica.
- **A9, cloth con pressione in `-b` (concept più a rischio):** imposto il modificatore Cloth con pressione e le collisioni via `bpy.data` e cuoco la simulazione con `point_cache` (`bpy.ops.ptcache.bake` con override del contesto). Prima provo un caso minimo con una sfera e un pavimento in 30 fotogrammi. **Alternativa:** squash and stretch con shape key e lattice animati da curve a molla calcolate nello script (rimbalzi, collisioni coreografate, overshoot). Se uso l'alternativa, lo dichiaro nella documentazione.
- **A1, metaball:** in `-b` si creano con `bpy.data.metaballs.new`; li converto in mesh solo se serve il displacement.

## Showcase
Progetto HyperFrames `showcase/` a 1920×1080, circa 90 s:
- intro cinematografica di circa 4 s;
- 22 segmenti da circa 3,5 s, ciascuno con un'etichetta discreta delle tecniche;
- transizioni diverse e motivate tra i concept (match cut di forma, wipe col colore del concept successivo, push di camera, glitch cut, iris…);
- chiusura pulita, senza watermark.

I clip sono gli MP4 definitivi. Lo showcase è **muto**, per decisione di William, quindi niente tracce audio né verifica di loudness. Il render parte solo dopo l'approvazione dello storyboard.

## Archiviazione nella libreria
Per ogni tecnica nuova che non esiste già (dispersione a tre IOR, KIFS raymarching, contour marching squares, cloth a pressione, halftone shader, slit-scan, flow field, FLIP grid…):
- tecnica in `motion-knowledge/techniques/`, con `engine: three` o adapter GSAP;
- per le tecniche Blender, nota di conoscenza con il percorso dello script.

Poi eseguo `node motion-knowledge/scripts/aggiorna.mjs`: la prova di recupero deve trovarle. Alla fine lancio `strumenti\graphify.cmd update .` in background e rigenero il vault con `graphify-obsidian.py`.

## Verifica
- `npx hyperframes check` e la doppia passata di determinismo (`anteprime.mjs`) sui concept HyperFrames.
- `ffprobe`: 1920×1080, 30 fps, H.264, durata 5-8 s.
- Fluidità: differenza media tra fotogrammi consecutivi con FFmpeg, per trovare picchi o fotogrammi fermi non voluti.
- Loop: differenza tra il primo e l'ultimo fotogramma.
- Ispezione visiva dei fotogrammi di inizio, centro, hero e fine a piena risoluzione: artefatti, elementi fuori campo, banding, rumore Cycles.
- `evaluation.md` con la griglia pesata del brief, punteggi motivati e onesti, problemi residui dichiarati.

## Deliverable per concept
MP4, sorgente (`index.html` e `scena.*` oppure `scena.py` e `.blend`), anteprima statica (PNG del fotogramma hero e foglio di contatto), voce in `technical-notes.md` (tecniche, strumenti, dipendenze), direzione artistica, punteggio.
