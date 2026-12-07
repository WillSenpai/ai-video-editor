# Guida di stile per video e motion graphics

Usa questa guida per sviluppare concept, storyboard e produzioni future nella pipeline video. Il risultato deve spiegare un’idea attraverso immagini in movimento, avere un’identità visiva riconoscibile e mantenere un audio energico e selettivo.

## Regole da applicare a ogni concept

- **Dai una funzione a ogni movimento.** Usa l’animazione per introdurre un’idea, mostrare un cambiamento, collegare due stati o guidare lo sguardo. Attribuisci a ogni scena un punto focale principale.
- **Scegli un soggetto legato al tema.** Parti da un simbolo, una caratteristica del prodotto, un dato o un’interfaccia che lo spettatore possa riconoscere. Fai evolvere quel soggetto durante il montaggio. Evita il cerchio o altre forme generiche come motivo centrale quando il tema offre un segno più significativo.
- **Costruisci il video in motion graphics a schermo intero.** Genera grafica, animazioni, compositing, musica ed effetti in codice. Usa SVG, loghi, interfacce e altri asset di progetto come input quando servono al concept.
- **Fai coincidere gesto e conseguenza.** Il cursore, il taglio, l’apertura di una separazione e la variazione del contatore devono risultare coerenti nello stesso fotogramma dell’azione.
- **Riserva gli effetti sonori ai punti cardine.** Scegli effetti diversi per azioni diverse. La musica sostiene il ritmo tra un accento e il successivo. Per spot tech e imprenditoriali, preferisci una base elettronica energica da lancio di prodotto.

Durata, formato, palette, tipografia, BPM e densità degli effetti si decidono in base alla destinazione e al contenuto.

## Dal concept allo storyboard

1. **Apri con una promessa visiva.** Nelle prime battute mostra l’oggetto, il problema o il risultato che dà un motivo per continuare a guardare. Fai leggere l’idea principale anche a volume spento.
2. **Mostra la causa e il risultato.** Quando presenti un prodotto, rendi visibili il punto di partenza, il gesto che cambia qualcosa e il nuovo stato. Una demo può mostrare un dato che si aggiorna, una funzione che si attiva o un elemento che si trasforma.
3. **Sviluppa lo stesso motivo.** Fai ricomparire un elemento riconoscibile con ruoli diversi. Può passare da soggetto 3D a immagine dentro un nastro, da volume a tasselli o da dato a gesto d’interfaccia. Mantieni un dettaglio visivo in comune tra i passaggi.
4. **Alterna energia e lettura.** Stringi il ritmo nei passaggi di montaggio e dai una tenuta ai titoli, ai dati, alla prova di prodotto e al cartello finale. Lascia alla chiusura il tempo per riconoscere marchio, risultato o CTA.
5. **Annota l’intenzione di ogni scena.** Nello storyboard indica cosa si deve capire, cosa si muove, dove guardare, quale evento cambia lo stato e cosa collega la scena successiva. Segna un cue audio solo se l’evento merita enfasi.

## Direzione artistica

Usa il contrasto editoriale per l’apertura, le forme generative per mostrare una trasformazione e la demo di prodotto per mostrarne l’effetto. Scegli il registro che serve al contenuto di ciascuna scena.

| Elemento | Regola di stile |
|---|---|
| Colore | Definisci un fondo, un colore dominante e un accento con una funzione. Assegna lo stesso colore allo stesso stato quando il significato resta uguale. Usa forti cambi cromatici per un passaggio leggibile. |
| Tipografia | Usa una gerarchia breve. Un sans-serif pesante funziona per headline, una famiglia pulita per interfacce e numeri, un serif corsivo per un accento editoriale coerente. Nei contatori usa cifre tabulari quando serve stabilità. |
| Composizione | Dai priorità a silhouette, headline, dato o azione. Usa griglie, texture, linee tecniche e cornici quando aiutano a leggere forma, posizione o ritmo. |
| Logo e identità | Usa il vettoriale corretto del progetto. Se lo estrudi in 3D, preserva contorno, proporzioni e spazi negativi riconoscibili. Orienta luci, smussi e inquadratura per mantenere leggibile il marchio nei momenti decisivi. |
| Materiali e luce | Scegli finiture coerenti con il soggetto. Riflessi, ombre, speculari e luce di bordo devono aiutare a distinguere i piani. Lega i riflessi al movimento e alla prospettiva dell’oggetto. |
| Camera virtuale | Usa push-in, pull-back, rotazione o parallasse per svelare informazioni o dare profondità. Stabilisci un’inquadratura leggibile prima di chiedere allo spettatore di leggere testo, cifre o UI. |

## Motion graphics e montaggio

- **Easing.** Imposta entrate che decelerano verso la posizione finale, movimenti di attraversamento con accelerazione e frenata graduali e una tenuta quando conta la lettura. Usa overshoot solo se caratterizza il materiale o l’interazione.
- **Tipografia cinetica.** Usa maschere, reveal progressivi, scorrimenti o cambi di peso mirati. Conserva allineamento e baseline alla fine del movimento. Modula la velocità in base a lunghezza e importanza del testo.
- **Pattern e tasselli.** Usa stagger per distanza, diagonale o gruppo. Fai propagare costruzione, colore o altezza secondo una direzione leggibile. Lascia vedere il risultato della trasformazione.
- **3D, deformazione e particelle.** Quando un soggetto si scompone, fai partire i frammenti dalla sua geometria e mantieni una direzione chiara. Quando si ricompone, dai ai pezzi una destinazione riconoscibile. Usa profondità e finitura selettivamente.
- **Transizioni.** Collega le scene attraverso forma, direzione, posizione, colore o significato. Riserva tagli netti e picchi di energia ai passaggi da enfatizzare. Tieni la transizione subordinata al contenuto che introduce.
- **Varietà.** Alterna composizioni piane, movimento di camera, materiali e ritmo tipografico secondo il concept. Riduci gli effetti sovrapposti quando competono per la stessa attenzione.

### Timeline, interfacce e sincronizzazione

Quando un cursore, un marker o un gesto provoca un cambio di stato, usa **un solo evento definito in fotogrammi** per calcolare posizione, azione, feedback e dati. Calcola cursore e contenuto nello stesso sistema di coordinate prima di applicare lo scorrimento, la scala o la rotazione della timeline.

| Elemento | Comportamento al fotogramma dell’evento |
|---|---|
| Cursore | Raggiunge la coordinata dell’azione con una traiettoria fluida. Durante un passaggio di taglio avanza senza salti o riavvolgimenti. |
| Clip e separazione | La divisione appare sotto il cursore e resta nel punto in cui è avvenuta. L’apertura può assestarsi nei fotogrammi successivi. Il contenuto mantiene posizione e continuità nei due segmenti. |
| Contatore, stato o icona | Cambia nella stessa immagine in cui l’azione diventa visibile. Deriva il valore dagli eventi eseguiti o dallo stato effettivo. |
| Feedback sonoro, se previsto | Usa il tempo dello stesso evento. Adatta l’inviluppo o la coda al gesto che stai enfatizzando. |

Per una sequenza di tagli, una struttura minima è questa.

```text
fotogramma_assoluto = inizio_scena + fotogramma_evento
posizione_taglio = posizione_cursore(fotogramma_evento)
tagli_visibili = eventi con fotogramma_evento <= fotogramma_corrente
contatore = numero di clip risultanti dai tagli visibili
```

Verifica il fotogramma prima dell’evento, quello in cui avviene e quello dopo. Controlla l’assestamento e il passaggio successivo. Su una timeline con più tracce, verifica l’allineamento dopo la trasformazione visiva. Applica lo stesso metodo a slider, progressi, contatori, grafici e rivelazioni di dati.

## Musica, effetti e mix

**Musica.** Per contenuti tech e imprenditoriali, costruisci una base elettronica propulsiva, con cassa definita, basso ritmico e synth puliti. Modula arrangiamento e densità tra apertura, sviluppo, prova e chiusura. Una breve riduzione della base può dare spazio a un evento importante. **128 BPM** è un riferimento utile per uno short dinamico, da adattare al montaggio.

**Effetti.** Componi musica e SFX in codice. Definisci cue leggibili con nome, fotogramma, durata e livello. Seleziona i passaggi che cambiano significato o stato, come una prima apparizione, un incastro, una trasformazione, una conferma o una chiusura. Lascia che gli altri tagli vivano sul ritmo della musica. Varia timbro e inviluppo in base all’azione.

| Cue possibile | Uso |
|---|---|
| `glint` | Accento tonale breve quando la luce rivela un simbolo o un dettaglio. |
| `interlock` | Impulso compatto per elementi che entrano in sede o completano un assemblaggio. |
| `sigh` o `dissolve` | Soffio sintetizzato da rumore filtrato e inviluppo morbido mentre una forma si disperde. |
| `cut` o `precision` | Transiente controllato per un taglio decisivo, un traguardo o una conferma. |
| `whoosh` o `impact` | Passaggio o accento misurato per una transizione importante o l’ingresso del marchio. |

Questi cue sono esempi di sintesi. Prepara la lista per ogni concept. Evita raffiche di click, whoosh ripetuti, alte frequenze pungenti e accenti che competono tra loro.

**Mix.** Tieni musica, SFX e voce su tracce separate quando presenti. Modula il fondo durante parlato o cue importanti e conserva margine sui picchi. Il mix deve risultare energico senza diventare faticoso. Per confrontare revisioni, allinea il volume percepito. Misura LUFS integrati e picco reale sull’MP4 finale. Un master intorno a **−16 LUFS**, con il picco reale intorno a **−3 dBTP**, è un riferimento per spot simili, da adattare alla destinazione e alla presenza di voce. Controlla anche su altoparlante di telefono.

## Applicazione alla pipeline

| Parte | Implementazione |
|---|---|
| Brief e storyboard | Registra pubblico, promessa, prova visiva, motivo ricorrente, struttura, formato, tono musicale e cue selezionati. |
| Scene e montaggio | Salva FPS, fotogrammi degli eventi e parametri dei componenti. Usa Remotion per titoli, dati e componenti riutilizzabili, oppure HyperFrames per composizioni HTML, maschere e interfacce. |
| Vettori e 3D | Parti da SVG per forme riconoscibili. Usa Canvas, WebGL o render procedurale in base a profondità, materiali e numero di istanze. Includi test visivi per silhouette e leggibilità. |
| Audio | Genera tracce e cue con codice. Associa i passaggi audiovisivi alla stessa timeline. |
| Export | Usa FFmpeg per assemblare e verificare il master. Per uno short verticale, **1080 × 1920 a 30 fps** è un punto di partenza. Verifica le aree occupate dai controlli della piattaforma, la leggibilità e la compressione nel contesto di pubblicazione. |

## Controllo prima della consegna

- [ ] L’apertura presenta il soggetto e la promessa. Ogni scena ha un punto focale e una funzione.
- [ ] Il motivo visivo appartiene al tema e guida le trasformazioni. Palette, tipografia e camera aiutano a seguirle.
- [ ] Gesti, tagli, contatori e interfacce sono allineati al fotogramma. Il cursore è fluido e l’azione resta leggibile dopo l’assestamento.
- [ ] I passaggi chiave hanno cue distinti e motivati. La musica porta energia e lascia spazio alla lettura, agli effetti e alla voce quando presente.
- [ ] Il file esportato è stato controllato a schermo intero e nei fotogrammi critici. Il mix è stato verificato sull’export e le immagini si capiscono anche a volume spento.

## Scheda per iniziare un nuovo video

- **Pubblico e obiettivo** — chi deve capire o fare cosa.
- **Promessa e prova** — cosa mostri all’inizio e come lo dimostri.
- **Soggetto visivo** — quale asset o idea torna e come cambia durante le scene.
- **Direzione artistica** — palette, tipografia, profondità e materiali.
- **Eventi per scena** — gesto, fotogramma, risultato e passaggio seguente.
- **Audio e consegna** — energia della musica, cue cardine, formato e controlli.
