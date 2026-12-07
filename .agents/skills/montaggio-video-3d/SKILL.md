---
name: montaggio-video-3d
description: >
  Use when the user asks to design, build or review 3D camera moves in motion graphics or video editing: a virtual 3D camera,
  one-node vs two-node cameras, lens presets (35/50 mm), null-object camera rigs (one null per movement), overlapping keyframes,
  graph-editor easing ("same speed"), cutting layers at the fastest point of a move, motion blur, multi-view alignment of 3D layers,
  auto-orient, or recreating an After Effects 3D camera workflow in HyperFrames, Three.js or Remotion. Also Italian: montaggio 3D,
  camera 3D, movimenti di camera, null, keyframe sovrapposti, sfocatura di movimento. Based on "The ONLY Video You NEED About (3D CAMERA)
  In After Effects" (TheBlade, 54 min), studied with the eyes skill.
---

# Montaggio video 3D con la camera virtuale

Il metodo del video «The ONLY Video You NEED About (3D CAMERA) In After Effects» (TheBlade): cosa decidere, in quale ordine, e come rifarlo nel codice del progetto. Dettagli e tempi del video nei riferimenti; **i numeri e le regole qui sotto sono quelli del video, salvo dove segnato «integrazione»**.

## Quando usarla

- Una scena con livelli piatti messi in profondità e una camera che si muove tra loro (reel, intro, spiegazioni a scene).
- Movimenti di camera concatenati senza fermate, con cambi di livello invisibili.
- Tradurre in HyperFrames, Three.js o Remotion un movimento pensato in After Effects.

Non serve per effetti 2D, per modelli 3D complessi o per riprese reali.

## Le regole in una pagina

1. **La camera è virtuale**: serve a muovere il punto di vista; non va scelta come una camera vera (23:55).
2. **Scegli il tipo solo se animi la camera direttamente.** Un nodo = ruota su se stessa, due nodi = ruota attorno al punto di interesse. Movimenti complessi → un nodo; semplici → due nodi (9:13).
3. **Con un null come padre il tipo non conta**: si anima il null (26:21).
4. **Preset 35 mm o 50 mm** quasi sempre. La focale cambia solo la distanza sull'asse Z; il quadro resta lo stesso (11:34, 14:21).
5. **Scegli il preset invece di toccare zoom e angolo**: sono legati e a mano diventa *Custom* (24:22).
6. **Un null per ogni movimento** (29:07), ogni nuovo null padre del precedente, camera figlia del primo.
7. **Sovrapponi i keyframe**: il movimento B parte prima che A finisca; niente fermata nel mezzo (32:48-34:09).
8. **Stessa velocità su tutti** i movimenti: una sola curva (31:26). Curva alta = veloce. Integrazione: influenza ≥ 70% in ingresso e in uscita.
9. **Stessa distanza tra i keyframe** di movimenti simili (45:40): è il ritmo.
10. **Taglia i livelli al picco di velocità** (41:55-44:15); con la sfocatura di movimento il cambio sparisce.
11. **Livelli 3D e null 3D**, orientamento automatico verso la camera, **più viste** per allineare (14:48-23:01).
12. Ancora del testo nel centro; un livello già nel quadro si taglia al centro, uno fuori quadro anche prima (47:58, 52:09).

## Procedura

1. Decidi composizione e preset (35 mm o 50 mm; verticale per reel, orizzontale per video lunghi, 1:48).
2. Crea i livelli 3D, mettili in profondità con più viste e controlla l'allineamento (`references/camera-3d-after-effects.md` §4-5).
3. Crea la camera e il primo null; camera figlia del null (`Create Orbit Null`, 36:52).
4. Per ogni movimento: duplica il null, tieni un solo keyframe di partenza, sovrapponilo, fallo figlio, crea il movimento, applica la stessa velocità (`references/movimenti-con-null.md` §2-3).
5. Posiziona gli elementi che compaiono: centra in vista, regola, taglia al picco (§5-6).
6. Attiva la sfocatura di movimento, riguarda in riproduzione, correggi le fermate e le curve diverse (§9).

## Nel codice del progetto

| Cosa | Dove |
|---|---|
| Modulo Three.js: preset, easy ease, catena di null, picco, orientamento, sfocatura a otturatore | `modulo/camera3d.js` |
| Esempio HyperFrames: quattro cerchi numerati, quattro movimenti come clip della timeline, taglio al picco | `modulo/esempio/index.html` |
| Anteprima dell'esempio | `modulo/esempio/anteprima.jpg` |
| Mappa After Effects → codice, formule, coordinate, easing, sfocatura | `references/traduzione-codice.md` |

Uso minimo:

```js
import {cameraDaPreset, CameraRig, faceCamera, creaMotionBlur} from './lib/camera3d.js';
const camera = cameraDaPreset(35, 540, 960);               // preset 35 mm
camera.position.set(0, 0, 11);
const rig = new CameraRig(scene, camera, {influenza: 0.8}); // stessa velocità per tutti
rig.aggiungi({inizio: 0.3, fine: 1.2, rotazione: [0, 90, 0]});   // orbita
rig.aggiungi({inizio: 1.0, fine: 1.9, posizione: [0, 1.2, -5]}); // parte prima che l'orbita finisca
const taglioAlPicco = rig.picco(1);                          // dove cambiare un livello
rig.valuta(t); faceCamera(livelli, camera);                  // a ogni hf-seek
```

## Motore di sperimentazione (integrazione, non dal video)

Il video insegna il metodo con pochi movimenti; il metodo è un generatore, quindi si possono provare altri movimenti partendo da queste parti:

| Cosa | Dove |
|---|---|
| 16 ricette parametriche (`pushIn`, `pullOut`, `dolly`, `gru`, `pan`, `tilt`, `rollio`, `orbita`, `arco`, `spirale`, `parallasse`, `whip`, `pendolo`, `respiro`, `flyThrough`, `rivela`) con `ampiezza` e `verso` | `modulo/movimenti.js` (`RICETTE`, `ricetta`) |
| Concatenare con sovrapposizione automatica (regola dei keyframe sovrapposti) | `sequenza(inizio, passi)` |
| Varianti con seme (stesso seme, stessi numeri) e proposte da guardare | `variante`, `esplora(inizio, durata, {n, seme})` |
| Annullare l'accumulo: i movimenti non tornano da soli | `ritorno(movimenti, inizio, durata)` |
| Camera a due nodi (punto di interesse) | `guarda(camera, bersaglio)` dopo `rig.valuta` |
| Camera per elementi DOM con `matrix3d`, clip piatti, senza WebGL | `modulo/camera-dom.js` (`CameraDOM`, `aggiungiRicetta`) |

Modo di sperimentare: `esplora` per ottenere proposte → applicale (`applica(rig, p.movimenti)` o `cam.aggiungiRicetta`) → `snapshot` ai tempi di inizio, picco e fine → tieni o scarta con l'occhio → fissa ricetta, seme e ampiezza. Controlla sempre che la camera **ritorni** dove serve (testi tagliati dal quadro sono l'errore tipico: trovato nella scena 1). Aggiungere una ricetta = una funzione `(inizio, durata, opzioni) → [movimento]` in `RICETTE`. Esempio d'uso reale: `produzione/claude-code-s1-hyperframes-3d/`.

## Tagli tra scene (integrazione da HyperFrames, non dal video)

Il video taglia al picco di velocità; HyperFrames (`cut-the-curve`, `motion-doctrine`, installate) dà i numeri: uscita e entrata sono le due metà di una stessa curva (`power4.in` / `power4.out`), spostamento ~12% del quadro, ~0,6 s, stessa direzione prima e dopo il taglio. **Segno di Z:** se la camera spinge in avanti sul taglio, il livello che entra deve crescere (0,75→1); se si allontana, deve rimpicciolirsi (1,25→1): mai incrociarli. Sfocatura di picco: 10 px sul testo, 18-20 px a pieno quadro. **Niente moto a vuoto:** la dottrina vieta respiro e galleggiamento come riempitivo (ricetta `respiro`: solo con una causa; `ferma` è una scelta valida). Non provato in un video del progetto. Confronto completo: `produzione/confronto-motion-hyperframes.md`.

## Verificato e non verificato

- **Verificato** (19 novembre 2026): l'esempio, assemblato in un progetto isolato, passa `hyperframes check` (0 errori); fotogrammi controllati a vista in sei istanti: l'orbita e le prospettive cambiano come previsto, la sfocatura si vede sui livelli veloci, i livelli restano rivolti alla camera. Il cambio «1» → «5» è collocato a `rig.picco(1)` (circa 1,45 s) e i fotogrammi prima (1,43 s) e dopo (1,9 s) sono corretti.
- **Verificato (19 novembre 2026, DOM)**: `camera-dom.js` e `movimenti.js` provati con numeri (inversa della matrice, scala 1 a riposo e 2,33 dopo un push-in a 35 mm; ricette deterministiche) e nella scena 1 (`check` con 0 errori, fotogrammi controllati a vista). **Non verificato**: gli effetti a vista delle ricette diverse da `rivela`, `parallasse`, `whip`, `pullOut`, `respiro`; i segni delle rotazioni su X e Z (convertiti per l'asse y capovolto).
- **Non verificato**: che il cambio sia **invisibile in riproduzione** (un fotogramma fermo non lo mostra), movimento in riproduzione, segni delle rotazioni rispetto ad After Effects, resa con camera a due nodi (non realizzata nel modulo: si ottiene con `lookAt`), costo di render con molti campioni di sfocatura, uso con Remotion.
- **Per far girare l'esempio**: copia `modulo/camera3d.js` in `lib/` di un progetto HyperFrames, insieme a `lib/three/` e `lib/gsap.min.js` (stanno in `produzione/claude-code-s1-hyperframes/lib/`), poi usa `modulo/esempio/index.html` come `index.html`.
- **Dove la trovano gli agenti**: la skill sta in `.agents/skills/` del progetto, cartella letta dagli agenti del progetto (Codex, Paperclip). Claude Code legge le skill in `~/.claude/skills` e `.claude/skills`: per usarla anche lì va copiata in una di queste cartelle.
- **Fonte**: sottotitoli automatici del video; alcuni termini sono corretti per interpretazione (vedi `references/fonte-e-capitoli.md`). Il plugin Flow citato è di terzi e non è necessario.

## Riferimenti

- `references/fonte-e-capitoli.md`: fonte, affidabilità, capitoli con tempi.
- `references/camera-3d-after-effects.md`: tipi di camera, preset e tabella focali, viste, livelli 3D, scorciatoie.
- `references/movimenti-con-null.md`: null, editor del grafico, sovrapposizione, taglio al picco, esercizio del reel passo per passo, errori.
- `references/traduzione-codice.md`: traduzione per HyperFrames, Three.js e Remotion.
