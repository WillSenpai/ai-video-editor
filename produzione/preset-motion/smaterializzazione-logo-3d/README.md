# Smaterializzazione logo 3D · preset

Versione 1.0 · 19 novembre 2026 · motore **HyperFrames** · origine: `produzione/claude-code-s1-hyperframes/` (scena 1 di Claude Code).

Un logo estruso in 3D con dissolvenza d'ingresso, spinta in avanti lenta e **smaterializzazione vera**: il solido si consuma per frammenti con un fronte irregolare e granuloso, e da ogni frammento che sparisce si stacca una particella. Le particelle (circa 140.000 in tre strati: granelli, scie allungate nel moto, bagliore) seguono un flusso turbolento verso l'alto a destra e si spengono entro una vita breve. Tutto è funzione pura del tempo: ricerca avanti e indietro identica, nessun clock proprio.

Riferimento visivo: il tutorial «Particle Transition in After Effects» (7 Minute AE Tutorials), analizzato con la skill `eyes`. Ho preso i principi (erosione a grani, pennacchio denso di particelle fini allungate dal moto, nucleo luminoso che si dirada), non risorse del video.

## Contenuto

| File | A cosa serve |
|---|---|
| `preset.json` | Manifest: parametri con valori predefiniti, clip richiesti, formule di tempo, stato di verifica |
| `logo3d.js` | Il modulo: `createLogo(canvas, svgText, opzioni)` → `{draw(ms, fasi), ...}` |
| `esempio/index.html` | Composizione minima funzionante, con le Variabili già dichiarate |
| `anteprima/` | Fotogrammi di riferimento (dissolvenza d'ingresso e smaterializzazione) |

## Come usarlo in un progetto HyperFrames

1. Copia `logo3d.js` in `lib/` del progetto. Servono anche `lib/three/` (Three.js: `three.module.js`, `three.core.js`, `addons/loaders/SVGLoader.js`) e `lib/gsap.min.js`: stanno in `produzione/claude-code-s1-hyperframes/lib/`.
2. Parti da `esempio/index.html`: porta nel tuo `index.html` l'import map, lo stile di `#logo`, il canvas `#logo` (clip), il blocco `<script type="module">` e le Variabili di `data-composition-variables`.
3. Sostituisci la sagoma nel `<svg id="brand">` (vedi vincoli).
4. Collega i due cue: gli id `w-e` (spinta in avanti) e `w-dipende` (inizio smaterializzazione) devono essere clip della tua timeline. Spostarli sposta le fasi del logo.
5. Imposta `data-duration` del clip a `inizio smaterializzazione + durata/1,08 + vita` (con i valori predefiniti 5,1 s se la smaterializzazione parte a 3,59 s).

## Parametri (pannello Variabili, gruppo 11 nella scena d'origine)

| Id | Tipo | Predefinito | Intervallo | Effetto |
|---|---|---|---|---|
| `cRame` | colore | `#D97757` | | Colore del logo e dei granelli a metà vita |
| `dLogoIn` | numero (s) | 0,15 | 0-2 | Durata della dissolvenza d'ingresso, da 0 a 100% |
| `eLogoIn` | elenco | `none` (lineare) | easing GSAP | Easing della dissolvenza d'ingresso |
| `pDiss` | numero (s) | 0,85 | 0,3-4 | Tempo in cui il solido si consuma |
| `pVita` | numero (s) | 0,7 | 0,2-4 | Vita di ogni particella dopo il distacco |
| `pIntens` | numero | 1 | 0-2,5 | Luminosità delle particelle |
| `pScie` | numero | 1 | 0-4 | Lunghezza delle scie |
| `pVento` | numero | 1 | 0-2,5 | Forza del vento e della turbolenza |
| `pQualita` | elenco | `Media` | Bassa, Media, Alta | Particelle: 47.000, 140.000 o 280.000 |

Fine delle particelle = inizio smaterializzazione + `pDiss`/1,08 + `pVita`. Il moto si adatta alla durata scelta: accorciare la vita non rallenta né deforma i vortici, li rende più veloci.

## Vincoli e avvertenze

- **Sagoma:** `viewBox` 24×24, un tracciato con `fill-rule`/`clip-rule` `evenodd` per i fori. Il centro è cablato a (12; 12,5) in `logo3d.js` (`scatter` e il gruppo `inner`): per un logo con un altro centro vanno cambiate quelle costanti. Il preset non è stato provato con altre sagome.
- **Il fronte va da destra verso sinistra e il vento verso l'alto a destra**, pensati per un testo sotto il logo. Per invertire, cambia il segno in `dissolveThr` e la direzione in `flow`.
- **Opacità 0 al fotogramma 0:** la miniatura del video è vuota (avviso `first_frame_empty` di `hyperframes check`). È voluto.
- **Particelle additive:** su fondi chiari restano visibili ma diventano rosso-arancio, senza alone; su fondi scuri brillano.
- **WebGL:** serve la GPU del browser di render; il render software è stato provato solo su fotogrammi singoli.

## Verifiche eseguite (alla creazione del preset)

- `hyperframes check` sulla scena d'origine: `ok: true`, 0 errori, contrasto 15/15.
- Fotogrammi controllati a vista in più giri (in `anteprima/`); la composizione `esempio/` è stata assemblata con i file di questo preset e provata con `check` e `snapshot` (esito in `preset.json`).
- Rumore simplex 3D: Ian McEwan, Ashima Arts (MIT), variante di Stefan Gustavson. Three.js: MIT.

## Non verificato

Fluidità e ritmo del movimento in riproduzione (i fotogrammi fissi non li mostrano), render MP4 completo e suo tempo, altre sagome, altri rapporti d'aspetto, uso nell'app HyperFrames del pannello Variabili con questo preset.
