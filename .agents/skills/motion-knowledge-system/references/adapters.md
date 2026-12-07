# Adapter Remotion e HyperFrames

Entrambi leggono la stessa spec risolta da `runtimes/shared/motionspec.mjs` e usano le stesse funzioni di easing (`runtimes/shared/easing.mjs`).

## Remotion (4.0.542, `node_modules` del workspace)
- `runtimes/remotion/MotionSpecComposition.tsx`:
  - `MotionSpecComposition({spec, params})` campiona `statoElemento` a ogni `useCurrentFrame()`, senza tempo reale né casualità;
  - `RecipeComposition`.
- `runtimes/remotion/index.tsx` registra da solo (con `require.context`) una composizione per ogni spec, ogni `tests/*.params.json` (`<slug>--<nome>`) e ogni ricetta (`recipe--<slug>`).
- Uso: `npx remotion still motion-knowledge/runtimes/remotion/index.tsx <compId> out.png --frame=N`. Si lancia dalla radice del workspace, perché `remotion` si risolve da `AI Video Editor/node_modules`.
- Per usarlo in una produzione: `import {MotionSpecComposition} from '<percorso>/motion-knowledge/runtimes/remotion/MotionSpecComposition'` + `import spec from '.../motion-spec.json'`.

## HyperFrames (0.9.34 + GSAP 3.15.1)
- `runtimes/hyperframes/gsap-adapter.mjs`:
  - `costruisciDom` crea gli elementi;
  - `aggiungiTween` traduce ogni segmento in `tl.to(...)` con `ease: funzione` (curva identica a Remotion) su una timeline `paused`;
  - `montaTecnica` e `montaRicetta`.
- `scripts/build-hyperframes.mjs` genera progetti autonomi:
  - `index.html` con la spec incorporata;
  - `data-composition-variables` creati dai parametri (pannello Variabili);
  - `lib/` con le copie di GSAP e dei moduli.
- I file in `lib/` sono generati: si modificano le sorgenti e si rigenera.
- Ricette: un clip per livello. L'adapter legge `data-start` del clip, quindi spostare il clip nella timeline sposta i segmenti.
- Controlli:
  - `npx hyperframes check <dir> --json`;
  - `npx hyperframes snapshot <dir> --at=0.5 --no-end`.
- Non eseguire `npx hyperframes events` (telemetria).

## Differenze note tra i motori
- Font: Arial Black (di sistema) appare uguale nei due motori. Un font web va caricato in entrambi e verificato con `anteprime.mjs`.
- Pixel: SSIM misurato da 0,9968 a 1 sui casi attuali. La differenza è antialiasing: Remotion fa uno screenshot Chrome del fotogramma, HyperFrames uno snapshot al tempo esatto.
- `em` nello stile di un contenitore (es. padding della maschera) si riferisce al **suo** font-size: se il testo ha `fontSize` da parametro, dallo anche al contenitore. Un errore di questo tipo tagliava i discendenti in `masked-text-reveal` v1.0.0.
- HyperFrames `check` segnala come informazione `text_box_overflow` quando il testo è fuori dalla maschera: è voluto.
- Forme e SVG (dal 19/11/2026):
  - `shape` è un `div`; `svg` e `path` sono creati con `createElementNS` in HyperFrames e come JSX in Remotion.
  - `trim` in Remotion è uno stile CSS (`strokeDasharray`/`strokeDashoffset`).
  - In HyperFrames è un tween degli **attributi** SVG (`attr` di GSAP). Come proprietà CSS, GSAP non applicava l'offset negativo e il tratto si cancellava dalla parte sbagliata.
  - Lo SSIM era comunque 0,9979: guarda sempre i fogli.
- Il tratteggio SVG riparte a ogni `M`: un solo sotto-tracciato per i path con `trim`.
- Non supportati dagli adapter: canvas, three.js, WebGL. Per i preset 3D esistenti si usano i loro moduli in `produzione/preset-motion/`.

- **Sfondi e sovrapposizioni:** un elemento con `position: absolute` viene disegnato SOPRA i fratelli non posizionati, qualunque sia l'ordine nel documento. Uno sfondo assoluto dentro un gruppo copre il testo: dargli `zIndex: -1` (il gruppo è un contesto di impilamento). Trovato nel lotto 1 di Bart_VFX: due spec avevano un foglio completamente vuoto con SSIM 1,0000, perché i due motori concordavano nel non disegnare nulla.
- **Maschera a forma libera (`maskPath`):** un tracciato SVG (spazio 1080x1920 della composizione, `maskViewBox` per cambiarlo) usato come maschera alfa tramite `mask-image` con un data URI SVG; `maskFeather` = sfocatura gaussiana del bordo in px, `maskInvert` = regola evenodd sul rettangolo intero. I keyframe sono tracciati con la stessa struttura e si interpolano come `d`. In HyperFrames richiede il campionatore (in `PROPRIETA_CAMPIONATE`). Provato il 23/11: SSIM 0,998-0,9999 tra i motori con pannello a colore piatto; con un gradiente il rumore di fondo del dithering abbassa lo SSIM a 0,994 senza che la maschera differisca. Una maschera per elemento.
- **Ripetitore (`repeater`):** N copie di un riquadro (`count`); `style` è lo stile della copia, ogni copia è `position:absolute; inset:0; margin:auto` e ha il proprio stato (come le lettere di un `text-split`). Tracce con `step`: valore della copia i = valore + passo × i (numeri e vettori), `stagger` per il ritardo. Sono nel campionatore solo se la traccia lo richiede; i tween GSAP ricevono il valore già incrementato (`conPasso`). Provato con `hypnotic-repeater-ellipses`: SSIM ≥ 0,9995.
- **Testo per lettera (26/11):** `staggerOrder` sulla traccia (`normal`, `random` con `seed`, `reverse`, `center`, `edges`) = Randomize Order; `step` anche sul singolo keyframe e `stepOrigin: "center"` = Tracking di un paragrafo centrato; `scaleX`/`scaleY` = scala non uniforme (non insieme a `scale` sullo stesso elemento). Esempio: `tracking-collapse-reveal`.
- **Testo SVG (`svg-text`, 27/11):** figlio di un `svg`; `attrs.percorso` + traccia `startOffset` (%) = testo lungo un tracciato (`<textPath>`); `fill: none` + `stroke` + traccia `dash` (px visibili) = contorni delle lettere che si disegnano, ogni contorno dal suo inizio. Entrambe nel campionatore. Esempi: `testo-lungo-percorso`, `contorno-luminoso-bagliori`.
