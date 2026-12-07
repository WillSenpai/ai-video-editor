# Dal metodo di After Effects al codice del progetto

Il video insegna After Effects. Qui il metodo è tradotto per i motori del progetto. **Tutto ciò che segue è integrazione mia, non detta nel video**, salvo dove cito un tempo. Il modulo `../modulo/camera3d.js` e l'esempio `../modulo/esempio/index.html` realizzano la traduzione in Three.js e sono stati provati (vedi `SKILL.md`).

## Mappa

| After Effects (video) | Nel codice |
|---|---|
| Camera virtuale, preset in mm | `cameraDaPreset(focale, larghezza, altezza)` → `PerspectiveCamera` con l'angolo orizzontale del preset |
| Camera a un nodo | rotazione e posizione separate sul null/camera (`rotation`, `position`) |
| Camera a due nodi | `camera.lookAt(bersaglio)` ogni fotogramma; si anima solo la posizione (o il bersaglio) |
| Null come punto di controllo | `THREE.Group` padre della camera; in DOM un `<div>` con `transform` |
| Un null per movimento | `CameraRig.aggiungi({...})`: una catena, ogni movimento nel suo gruppo |
| Keyframe sovrapposti | `inizio` del movimento successivo minore di `fine` del precedente |
| Stessa velocità (Flow) | un'unica `easyEase(influenza)` per tutti (opzione `influenza` del rig) |
| Taglio nel punto di massima velocità | `rig.picco(i)` per l'istante; il livello nuovo parte lì |
| Orientamento automatico | `faceCamera(livelli, camera)` ogni fotogramma |
| Sfocatura di movimento | `creaMotionBlur` (canvas WebGL) o `data-motion-blur` di HyperFrames (elementi DOM) |
| Più viste per allineare | un controllo di allineamento: rendering da sopra/lato con una seconda camera, oppure coordinate stampate |

## Camera

- Angolo orizzontale = 2·atan(36 / (2·focale)); in verticale l'angolo si ricava dall'aspetto: `v = 2·atan(tan(h/2) / aspect)`. La composizione è il film: quindi lo stesso preset inquadra la stessa larghezza in 16:9 e in 9:16 (video 11:34).
- Zoom di After Effects = `focale · larghezza / 36` px: è la distanza dalla camera al piano della composizione quando il livello riempie il quadro. Con la camera nel Three.js a distanza `d = larghezzaPiano / (2·tan(h/2))` un piano largo come il quadro lo riempie (`distanzaPerRiempire`).
- Per elementi DOM in 3D (senza WebGL): `perspective: <zoom> px` sul contenitore e `perspective-origin: 50% 50%` riproducono la camera al preset; i livelli si muovono con `translate3d`/`rotate3d`. Da provare caso per caso: i segni di Y e Z sono opposti a quelli di After Effects.
- **Coordinate**: After Effects ha y verso il basso e z in profondità (lontano). Three.js ha y verso l'alto e z verso chi guarda. Le posizioni si convertono con `(x, -y, -z)`. I **segni delle rotazioni vanno verificati con un caso di prova** (ruotare di 90° su Y e guardare dove va il livello): non li ho verificati.
- Camera figlia del primo null; l'ultimo null aggiunto è la radice della catena. Con soli spostamenti l'ordine non conta; con rotazioni sì.

## Easing «influenza»

Il grafico della velocità di After Effects ha maniglie con **influenza** (percentuale). L'easy ease predefinito (`F9`) ha il 33,3% (informazione mia). Il video 3D (TheBlade) chiede la stessa curva su tutti i movimenti (31:26) ma **non dà una percentuale**. L'indicazione «influenza simile in ingresso e in uscita, almeno 70%, fino a 100%» viene da un **altro video**, «4 After Effects Transitions You NEED» (7 Minute AE Tutorials, 2:57-3:54), sul movimento di un Offset: qui la adotto come valore ragionevole, non come regola del video 3D.

- Curva: `cubic-bezier(influenzaUscita, 0, 1 − influenzaIngresso, 1)`. Con 0,8 e 0,8: `cubic-bezier(0.8, 0, 0.2, 1)`.
- CSS: `transition-timing-function: cubic-bezier(0.8, 0, 0.2, 1)`.
- GSAP: una funzione `ease: easyEase(0.8)` (la funzione di `camera3d.js` è una normale funzione `u → v`). Con i metodi nativi si può usare `CustomEase`.
- La velocità massima si ha a metà del movimento quando le due influenze sono uguali.

## Movimenti in HyperFrames

- **Ogni null è un clip della timeline** (`<div class="clip" data-start data-duration data-pos|data-rot|data-scale>`): spostare o accorciare il clip cambia inizio e durata del movimento. È il modo di avere i keyframe visibili e sovrapponibili nella timeline, come nel video.
- Per sovrapporre due movimenti basta che i due clip si sovrappongano nel tempo (corsie diverse).
- Il codice legge `data-start` e `data-duration` dal DOM; non ricopiare i tempi nello script.
- Tutto deve restare funzione del tempo `t` che arriva da `hf-seek`: nessun orologio, nessun `Math.random()` senza seme.

## Sfocatura di movimento

- After Effects: interruttore *Motion Blur* sul livello e sulla composizione; otturatore di 180° predefinito (informazione mia). Il video la attiva su tutti i livelli (44:15).
- HyperFrames: `data-motion-blur="on"` sulla radice, `data-motion-blur-shutter` (0-720°, **predefinito 240**: per eguagliare After Effects impostare 180), `data-motion-blur-samples` (2-64). Agisce sugli **elementi DOM che si muovono**; un canvas WebGL è un solo elemento fermo, quindi non ne viene sfocato.
- Per scene WebGL usare `creaMotionBlur(renderer, scene, camera, {fps, otturatore, campioni})`: fa la media di più rendering dentro l'angolo dell'otturatore. Richiede sfondo opaco (`scene.background`). Il costo cresce con i campioni: 12 bastano per il controllo, 24-32 per un render finale.
- La sfocatura rende il taglio invisibile solo se il taglio cade nel **picco di velocità** (video 43:48-44:15).

## Orientamento e allineamento

- `faceCamera` ruota ogni livello verso la camera alla sua posizione attuale; l'asse «su» resta quello del mondo, quindi con la camera inclinata i livelli appaiono ruotati: è coerente con l'orientamento automatico di After Effects.
- Per controllare l'allineamento di due livelli senza viste multiple: si stampano le coordinate dopo `scene.updateMatrixWorld(true)` o si renderizza una seconda camera dall'alto in un canvas di servizio.

## Controlli prima di consegnare

1. Stessa `influenza` su tutti i movimenti, stessa durata tra movimenti simili (video 45:40).
2. Nessuna fermata tra due movimenti: `inizio` del successivo < `fine` del precedente di almeno 5-10 fotogrammi.
3. Tagli dei livelli **al picco** (`rig.picco`), con sfocatura attiva.
4. Fotogrammi campionati prima, al picco, dopo ogni movimento, con `hyperframes snapshot`.
5. Ricerca avanti e indietro identica (funzione del solo `t`).
6. Il movimento non si valuta dai fotogrammi fermi: va guardato in riproduzione.
