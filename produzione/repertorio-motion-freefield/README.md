# Repertorio motion per AI Video Editor

Il pacchetto raccoglie i preset pubblici di Freefield e implementa in JavaScript e CSS gli effetti adatti all’animazione deterministica. Funziona senza dipendenze npm e senza GPU dedicata. Il catalogo è uno snapshot Freefield del commit [f3d32ce](https://github.com/neuregex/freefield/tree/f3d32ce).

## File

| File | Utilizzo |
|---|---|
| [CATALOGO.md](CATALOGO.md) | Catalogo completo per categoria, app, sottocategoria e tipologia |
| [catalogo.json](catalogo.json) | Indice per gli agenti con ID, campi, valori, stato della ricetta e provenienza |
| [RICETTE.md](RICETTE.md) | 77 opzioni Freefield con ricetta e quattro transizioni scritte per il repertorio |
| [motion.mjs](motion.mjs) e [textures.css](textures.css) | Codice per calcolare lo stile di un fotogramma e applicare texture |
| [anteprima.html](anteprima.html) | Demo verticale con riproduzione, selettore e controllo del progresso |
| [upstream/](upstream/) | 120 manifest sorgente esatti, con parametri, prompt, binding e metadati dei modelli |

Delle **1.059 voci**, 751 sono opzioni creative o operative, 306 sono controlli tecnici e due sono preset del modello. Le 77 ricette coprono i 42 controlli camera, i 16 look Mixed Media, sei correzioni colore e 13 effetti. Le voci con stato `riferimento` conservano il preset sorgente e possono ispirare storyboard o asset. Per esempio, cambi d’identità, deformazioni generative e restyling di filmati richiedono asset preparati o un motore dedicato. I look CSS agiscono su asset già disegnati e le camere CSS simulano il movimento su piani grafici. Per mostrare tutti i lati di un soggetto durante un’orbita serve un asset 3D o una sequenza di viste.

## Anteprima

Dalla cartella estratta:

```sh
python -m http.server 8080 --bind 127.0.0.1
```

Apri [l’anteprima in locale](http://127.0.0.1:8080/anteprima.html). L’interfaccia usa due piani grafici di esempio. Le app e gli asset di produzione possono avere risultati diversi a seconda della composizione e della prospettiva.

## Uso nella pipeline

1. Copia la cartella in `produzione/repertorio-motion-freefield/` e collega `CATALOGO.md` da `produzione/repertorio-motion.md`.
2. Il regista sceglie un ID dal JSON e lo annota nello storyboard con i cue di inizio e fine. Per assegnare un effetto eseguibile all’animatore, usa una voce con `ricetta: "eseguibile"`.
3. L’animatore campiona la ricetta per ogni fotogramma, usando il frame locale di Remotion oppure il tempo della timeline HyperFrames. Nelle ricette camera applica i risultati a livelli distinti e imposta `perspective` sul contenitore.
4. Il revisore controlla l’effetto nell’anteprima di scena. Un look usa `stage` sul contenitore, `asset` sul soggetto e `texture` su un livello separato con l’attributo `data-motion-texture`.

Esempio di storyboard per una scena con *Whip pan*:

```json
{
  "scena": "S03",
  "motion": "cinema-video/moves/10",
  "inizio": 23.3,
  "fine": 24.0,
  "cue_voce": ["cue-18"]
}
```

Esempio di campionamento riutilizzabile:

```javascript
import { sampleMotion, sampleTransition } from './motion.mjs';

const progress = (frame - startFrame) / Math.max(1, endFrame - startFrame);
const foregroundStyle = sampleMotion('cinema-video/moves/10', progress);
const backgroundStyle = sampleMotion('cinema-video/moves/10', progress, {
  layer: 'background',
  depth: 180,
});
const transition = sampleTransition('wipe', progress);
```

Collega gli stili al DOM in HyperFrames oppure passa gli oggetti alle proprietà `style` dei livelli Remotion. `sampleTransition` restituisce gli stili `from` e `to` per due livelli sovrapposti. `hasRecipe(id)` consente di verificare se una voce ha una ricetta. Gli ID numerici seguono l’ordine delle opzioni di questo commit: quando aggiorni Freefield, conserva le associazioni per valore sorgente così da evitare di cambiare l’effetto delle scene esistenti.

## Provenienza

La copia dei manifest include la [licenza MIT di Freefield](LICENSE-Freefield.txt). I file di workflow referenziati dai manifest e gli asset dei modelli non sono inclusi. I manifest servono come sorgente verificabile per i preset.
