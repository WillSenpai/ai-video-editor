# Stile video di William

Lo stile dei reel di William: regole valide per ogni video, qualunque sia l'argomento. Aggiornato al 30 novembre 2026.

**Legenda:**
- ✅ deciso da William
- 🟡 proposto, in attesa di conferma

---

## 1. Cosa ci rende riconoscibili

1. **3D vero da Blender.** Il protagonista del video è un modello 3D reale (un'auto, un prodotto, un edificio, un oggetto qualsiasi: dipende dall'argomento), animato con una camera che non si ferma mai. Niente immagini ferme. ✅
2. **Le caption restano,** in basso, parola per parola (vedi §5). ✅
3. **Un colore d'accento per ogni video,** scelto in base all'argomento (vedi §4). ✅
4. **Il parlato si anima:** quando non c'è niente da riprendere, le parole e i concetti diventano grafica (vedi §3). ✅

---

## 2. Il testo (copy)

**Velocità:** circa 3,5 parole al secondo, quindi un reel di 60 s ha circa 210 parole. Frasi brevissime, una per riga.

**Struttura:**
1. **Gancio (0-6 s):** due cose che sembrano uguali e un numero preciso che le separa.
2. **Promessa (6-10 s):** «Il motivo?» più il numero dei punti e un aggettivo forte.
3. **Ogni punto:**
   - un nome tecnico;
   - un'affermazione controintuitiva;
   - «Ma allora perché…?»;
   - «Facci caso» con una scena in seconda persona;
   - numeri precisi;
   - una frase che riassume e comincia con «Cioè».
4. **La parte peggiore per ultima:** «E ora arriviamo alla parte peggiore».
5. **Chiusura:** decisa video per video. La domanda al pubblico si usa solo quando lo chiede William. ✅

**Registro:**
- si dà del tu allo spettatore;
- linguaggio parlato;
- pochi aggettivi e molti numeri: euro, anni, percentuali.

**Regole sui fatti:**
- ogni numero viene da una fonte verificata;
- **le fonti vanno nella descrizione del video, non nel video** ✅;
- le opinioni (anche dure) si dicono come opinioni;
- i calcoli d'esempio si dichiarano come esempi.

**Marchi:** si nominano solo per identificare il prodotto. Il video non deve sembrare sponsorizzato.

---

## 3. Immagine

### Fondi
- **Bianco carta (`#f4f1ec`) come base.** Le riprese 3D mostrano solo il modello sul bianco, con l'ombra di contatto, senza pavimento né ambiente. ✅
- **Nero (`#0b0b0e`) per i cambi di capitolo** e per i momenti «cupi» del racconto. Lo stacco bianco ↔ nero segna un nuovo capitolo.

### Riprese 3D (Blender)
- **Il modello:** cambia a ogni video secondo l'argomento. Si usa un modello con licenza (es. Sketchfab CC BY), in scala reale e con materiali credibili (vernici, metalli, carbonio, vetro…), luce da HDRI di studio. ✅
- **Movimento:** ogni ripresa è un movimento di camera morbido di 3-5 s (orbita, carrello, avvicinamento). Se la frase dura di più, si rifà la ripresa più lunga invece di tenere un fotogramma fermo.
- **Varietà:** si alternano campi larghi (l'oggetto intero) e primi piani sui dettagli di cui parla lo script.
- **Arrivo di ogni taglio:** una piccola spinta di scala (1,07 → 1 in 0,45 s).

### Parlato animato
Quando non servono riprese (concetti, ragionamenti), il parlato si anima così:
- **Parola al centro:** una parola alla volta, nell'istante in cui viene detta. Nera sul bianco, chiara sul nero, con le parole chiave più grandi e nel colore d'accento. Si usa nei momenti di enfasi; in quei tratti la caption in basso non c'è.
- **Passi numerati:** «1 → 2» collegati da una linea a gradini che si disegna mentre si parla.
- **Concetto reso concreto con un oggetto:** es. una parola coperta da un nastro che la «traveste», poi un timbro.
- **Grafici che raccontano:** barre che crescono una alla volta, un valore che spunta enorme, un bivio con le due strade e la freccia che torna indietro.
- **In arrivo** 🟡:
  - riquadri tratteggiati di selezione attorno agli oggetti;
  - schede prodotto con il prezzo;
  - etichette arrotondate;
  - bolle di chat;
  - numeri barrati e sostituiti.

### Numeri
- **Grandi, che contano verso l'alto** in circa 1 s, con un'etichetta piccola nel colore d'accento sopra.
- **Colore del numero secondo il fondo:** scuro sul bianco, chiaro sul nero o sui primi piani.

### Titoli ed etichette
- **Titoli di capitolo** grandi: entrano dalla sfocatura con un leggero rimpicciolimento; quelli forti nel colore d'accento con una piccola scossa.
- **Etichetta di sezione:** striscia scura con il bordo nel colore d'accento che si apre da sinistra.

### Rifiniture
- Grana leggera su tutto il video (8%, a scatti di 12 al secondo).
- Vignettatura e sfumatura scura sotto le caption **solo** sul nero e sui primi piani; sul bianco il fondo resta pulito.

---

## 4. Colori e carattere

**I colori fissi** (la base di ogni video):

| Ruolo | Valore |
|---|---|
| Fondo chiaro (carta) | `#f4f1ec` |
| Fondo scuro | `#0b0b0e` |
| Testo su chiaro (inchiostro) | `#141414` |
| Testo su scuro (avorio) | `#f5efe6` |
| Secondario | grigio `#9a968f` |

**Il colore d'accento** si sceglie per ogni video in base all'argomento ✅. Lo usano:
- le parole chiave;
- l'evidenziatore delle caption, in una versione più scura;
- le etichette;
- i titoli forti;
- le linee dei diagrammi.

Si fissa all'inizio della produzione (in `build.mjs`, oggetto `C`) e vale per tutto il video. Esempio: nel reel sulla BMW M3 l'accento è arancio `#ff7a2f` (evidenziatore `#e8590c`) e le linee sono gialle `#f2c230`.

**Carattere:**

| Ruolo | Valore |
|---|---|
| Principale | Archivo Black |
| Annotazioni | da scegliere (proposta: un monospaziato tecnico) 🟡 |

---

## 5. Caption

- **Posizione:** in basso, **leggermente alzate** (inizio a 1.390 px su 1.920). ✅
- **Frasi intere,** fino a 2 righe (circa 44 caratteri), mai tagliate a metà di un'espressione.
- **Stile parola per parola:**
  - la frase compare subito in trasparenza (38%);
  - ogni parola «atterra» quando viene detta;
  - un evidenziatore arrotondato nel colore d'accento scorre sulla parola detta;
  - parole chiave nel colore d'accento con una piccola scossa;
  - uscita verso l'alto.
- **Tempi:** mai in ritardo sulla voce (la caption compare 0,12 s prima); almeno 1 s a schermo.
- **Colore secondo il fondo,** anche a metà frase: scuro sul bianco, chiaro sul nero e sui primi piani.
- **Dimensione:** 64 px fino a 20 caratteri, 56 fino a 34, 50 oltre.

---

## 6. Ritmo e montaggio

- **Il ritmo segue la voce:** ogni taglio, numero, titolo e diagramma parte da una parola precisa dello script. Le scene si allungano o si accorciano sull'intonazione della registrazione di William. ✅
- **Mai uno schermo fermo:** si cambia registro ogni 3-6 s (ripresa → parola al centro → grafico → ripresa). Un'inquadratura dura in genere 1,5-3 s.
- **Le parti lunghe senza novità visive vanno animate:** dove si parla di altro mentre si vede la stessa ripresa, si usano il parlato animato o un'altra ripresa. ✅

---

## 7. Audio

- **Voce:**
  - registrata da William e passata da `produzione/sistema-audio/voce_montaggio.py` (via le pause lunghe e le ripetizioni);
  - parte al fotogramma 0.
- **Musica:** solo con licenza. Il credito va nella descrizione del post.
- **Effetti sonori:** solo da fonti umane (Kenney), niente suoni generati con l'AI.
- **Tracce separate in HyperFrames:** voce, musica, un clip per effetto.
- **Livelli:** loudness a −14 LUFS ± 1, true peak sotto −1 dBTP.

---

## 8. Formato e consegna

- **Formato:** 1080×1920 verticale, 30 fps. Durata di riferimento 60 s (circa 210 parole).
- **Prove:** MP4 di prova solo con l'ok di William. Restano solo le ultime due versioni (`prova-vX.Y.mp4` più la copia `-web` compressa).
- **Descrizione del post:**
  - fonti dei dati;
  - crediti dei modelli 3D CC BY;
  - credito della musica.

---

## 9. Come si produce

1. **Script:** con lo schema del §2; i dati si verificano su fonti reali, che vanno nella descrizione.
2. **Modello 3D:** si trova un modello con licenza adatto all'argomento, lo si controlla con `strumenti/blender/ispeziona_modello.py` e lo si porta in scena in scala reale con `kit_blender.py` (`importa_auto` vale per qualsiasi oggetto GLB).
3. **Riprese:** movimenti di camera con `strumenti/blender/reel_bmw_clip.py` (`SFONDO=bianco` per il solo modello), adattati all'oggetto del video.
4. **Montaggio:**
   - `produzione/<video>/hf/build.mjs` genera la pagina HyperFrames: riprese, caption, numeri, diagrammi;
   - `npx hyperframes render` esporta l'MP4.
5. **Controllo:**
   - `npx hyperframes check`;
   - fogli di fotogrammi da guardare;
   - verifica dei crediti e delle fonti nella descrizione.

---

## Da decidere

- 🟡 Il carattere delle annotazioni.
- 🟡 Quali componenti nuovi creare per primi: schede con il prezzo, chat, riquadri tratteggiati, numeri barrati.
- 🟡 La musica di riferimento per i reel.
