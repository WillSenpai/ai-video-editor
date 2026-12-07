# Intro cinematografica del reel Ergo (scene 01-02)

Richiesta di William del 03/12/2026: «The Reveal» e «The Presentation», in 9:16 (1080×1920) a 60 fps. Gli artwork di partenza sono `../immagini/IMG_4421.JPG` (A, braccia lungo i fianchi) e `IMG_4422.JPG` (B, mano aperta con il cubo).

## Pipeline

| Passo | Strumento | File |
|---|---|---|
| 1. Livelli 2D degli artwork | Python + OpenCV (`strumenti/ritaglio/.venv`) | `strumenti/ritaglio/livelli-ergo.py` → `livelli/` |
| 2. Cubo ERGO 3D | Blender 4.4 Cycles (`strumenti/blender`) | `cubo-ergo.py` → `cubo/f0001-f0178.png` (RGBA) + `cubo/cubo-ergo.blend` |
| 3. Composizione e animazione | HyperFrames 0.9.86 | `../hf/intro.mjs` → `../hf/compositions/intro.html` (sotto-composizione `intro`) |
| 4. Montaggio nel reel | HyperFrames | `../hf/build.mjs` (intro 0-6,3 s, poi la scena del download) |

Rigenerare tutto:

```
strumenti/ritaglio/.venv/Scripts/python.exe strumenti/ritaglio/livelli-ergo.py
strumenti/blender/blender-4.4.3-windows-x64/blender.exe -b -P produzione/amazon-ergo-video/intro/cubo-ergo.py -- <cartella>/cubo
cd produzione/amazon-ergo-video/hf && node build.mjs   # ricodifica cubo.webm (VP9 con alpha) se i PNG sono più nuovi
npx --yes hyperframes@0.9.86 render -o renders/prova-vX.Y.mp4 --quality delivery --workers 1
```

## Livelli (`livelli/`, coordinate dell'artwork ingrandito a 1080×1935, ×1,40625)

- `sfondo.png`: il fondo comune ai due artwork (sono allineati al pixel), con il personaggio rimosso e sostituito da foschia scura.
- `busto.png`: il personaggio A senza l'avambraccio destro. `bordo-busto.png` è solo la sua luce arancione di contorno, usata per l'alone della rivelazione.
- `avambraccio.png`: avambraccio e mano di A tagliati al gomito. Il perno è in `allineamento.json` (`gomitoA`).
- `retro.png`: il fianco della giacca dietro l'avambraccio, ricostruito da A (inpaint) solo verso il busto.
- `mano.png`: avambraccio e mano aperta di B, cioè la posa d'arrivo del braccio.
- `nebbia.png`: foschia procedurale a seme fisso.

## Come si muove il braccio (rig a ritagli)

1. Il personaggio A cresce verso la scala di B. Il fattore ×1,45 è misurato sulle orecchie: è il dolly con parallasse.
2. Tra 3,0 e 3,6 s l'avambraccio di A ruota sul gomito con un'anticipazione. L'accorciamento in `scaleY` simula lo scorcio, e il mosso arriva nella fase veloce.
3. A 3,5 s, durante il mosso, la mano aperta di B prende il posto dell'avambraccio e si assesta con un piccolo rimbalzo.
4. Una luce nasce nel palmo durante la salita, poi passa la mano al cubo.

Il volto resta quello degli artwork: nero pieno, mai ritoccato. Non ci sono parti anatomiche inventate: avambraccio e mano vengono dai due artwork.

## Cubo (Blender)

- Struttura: 12 spigoli smussati con strisce emissive, 8 angoli con LED, 6 pannelli di vetro (trasmissione 1, IOR 1,45), un nucleo con fessure luminose e 3 schede con piste.
- Scritta ERGO in Segoe UI Black, appoggiata sul vetro frontale, con un arco arancione sotto.
- Contorno: anelli in orbita, 34 scintille, 110 frammenti che convergono.
- Fasi a tempo con la voce:
  1. frammenti (3,60 s);
  2. struttura (4,04 s);
  3. vetri (4,30 s);
  4. circuiti (4,55 s);
  5. scritta (4,85 s);
  6. impulso su «regala» (5,16 s).
- Render: fondo trasparente, vetro compreso, a 60 fps; seme fisso, quindi niente sfarfallio. Nella fase ferma la differenza media tra fotogrammi è inferiore a 1/255.

## Limiti e scelte da sapere

- **After Effects** non è disponibile in questo ambiente. Le «comp» sono la sotto-composizione HyperFrames (modificabile nel Studio, un livello per elemento) e la scena `.blend`.
- **Upscale:** gli artwork sono 768×1376. Real-ESRGAN è bloccato dai criteri di Windows, quindi sono ingranditi con Lanczos più una leggera nitidezza.
- **Il «sorriso»** sotto ERGO è un arco ispirato all'identità Amazon, senza la freccia del marchio. Il personaggio è una figura simbolica e non viene mai nominato a schermo; l'amministratore delegato di Amazon è Andy Jassy.
- **EXR:** il cubo è consegnato in PNG RGBA a 8 bit, che basta per il compositing in HyperFrames. Per l'EXR multilayer si cambia `file_format` in `cubo-ergo.py`.
