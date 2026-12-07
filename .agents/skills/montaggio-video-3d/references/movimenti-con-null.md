# Movimenti di camera con i null

Il cuore del video (23:55-53:40). Il metodo vale per qualunque camera, perché la camera si rende figlia di un null e si anima il null.

## 1. Perché i null

- Se la camera è figlia di un null, **tipo di camera e preset smettono di contare**: si controlla tutto dal null (26:21-28:40). Un null si sposta, ruota e scala come un punto di interesse mobile.
- Se invece si anima direttamente la camera, serve decidere il tipo (un nodo o due nodi) come in `camera-3d-after-effects.md`.
- Creare un null: clic destro nella timeline → *New* → *Null Object*; oppure menu *Layer* → *New*; oppure `Ctrl+Alt+Shift+Y`; oppure un clic sul pannello degli strumenti di movimento (25:26-25:53). **Il null deve essere 3D** (25:53).
- *Create Orbit Null* (clic destro sulla camera → *Camera* → *Create Orbit Null*, 36:52): crea il null già collegato e posizionato al centro. Per il video è la via più rapida.

## 2. Regola d'oro: un null per ogni movimento (29:07)

Ogni movimento (zoom su un elemento, spostamento a destra, discesa, zoom out) ha **il suo null**. Perché:

1. si possono **sovrapporre i keyframe** di movimenti consecutivi: il secondo parte prima che il primo finisca, quindi non c'è mai una fermata nel mezzo;
2. ogni movimento si regola da solo senza rompere gli altri;
3. si evitano movimenti noiosi, tutti uguali.

Procedura per aggiungere un movimento (32:21-35:04, ripetuta nel video):

1. Duplica il null (`Ctrl+D`).
2. `U` per vedere i keyframe. **Elimina il primo keyframe** (la posizione di partenza viene dal null precedente).
3. **Sovrapponi** il primo keyframe del nuovo null all'ultimo del precedente (alcuni fotogrammi prima della fine, vedi §4).
4. Fai diventare il nuovo null **figlio** del precedente (parentela a catena): i movimenti si sommano.
5. Posiziona il cursore sul nuovo keyframe e crea il movimento (spostamento, zoom con la posizione Z, rotazione).
6. Applica la **stessa velocità** a entrambi i keyframe (§3).
7. Riguarda dall'inizio (`Spazio`).

Catena finale tipica (7-8 null in fila): il primo porta la camera, il secondo si aggiunge a sinistra, e così via fino allo zoom out finale.

## 3. Editor del grafico e «stessa velocità» (30:02-32:21)

- Nell'**editor del grafico** (grafico della velocità) la curva alta = movimento veloce, la curva bassa = lento.
  - Veloce all'inizio e lento alla fine: alza la maniglia di partenza, abbassa quella finale.
  - Lento all'inizio e veloce alla fine: l'opposto.
  - **Più veloce al centro**: abbassa entrambe le maniglie alle estremità e porta il picco al centro (la curva classica dell'easy ease con influenza alta).
- `F9` su due keyframe dà l'easy ease predefinito (38:43). Poi si regola la curva.
- **Stessa velocità su tutti i movimenti**: tutti i keyframe che si susseguono devono avere la stessa curva. Con il plugin **Flow** si sceglie una curva, si selezionano i keyframe e si preme *Apply*; si può riapplicare a qualsiasi altro gruppo (31:26-32:21). Senza il plugin: copiare le maniglie nell'editor del grafico (o la stessa influenza in uscita e in entrata, vedi `traduzione-codice.md`).
- Un movimento senza la stessa curva dei precedenti «sembra rotto», anche se i keyframe sono sovrapposti (33:14).

## 4. Sovrapposizione e distanza dei keyframe (33:14-34:09, 45:40)

- Se il movimento B parte quando A è finito, c'è una **fermata** al centro: noia (32:48).
- Sovrapponi il primo keyframe di B con gli ultimi di A di alcuni fotogrammi, in modo che B inizi mentre A decelera. Aumentare la sovrapposizione rende il passaggio ancora più morbido; il video usa circa 30 fotogrammi di distanza tra due keyframe (34:09).
- **Errore da principianti: distanze diverse tra i keyframe** (45:40). Mantieni **la stessa distanza** (stessa durata) tra i keyframe di movimenti simili: il ritmo resta regolare. Il video lo chiama *timing*.

## 5. Tagliare nel punto di massima velocità (41:55-47:03)

Quando un livello deve comparire o sparire durante un movimento:

- **Taglia il livello a metà del movimento**, dove la velocità è massima (con la curva a campana corrisponde al punto centrale tra i due keyframe). Il cambio non si nota perché «tutto è sfocato dal movimento» (43:48-44:15).
- Come: porta il cursore al centro dei keyframe, regola a mano il livello nuovo (posizione X/Y/Z, scala) per dargli il suo posto nel quadro, e usa `Alt+[` per tagliare l'inizio (o `Alt+]` per la fine) al cursore.
- Se il livello è **già nel quadro** (non entra da fuori) si taglia esattamente al centro; se **sta fuori dal quadro** si può tagliare anche prima, dove non si vede (47:58).
- Con la **sfocatura di movimento** attiva la transizione diventa ancora più invisibile (44:15-45:12).

## 6. Mettere un elemento davanti alla camera (39:11, 47:03)

Un livello 3D appena creato si trova dove capita e risponde alla camera. Per posizionarlo:

1. Cursore sul fotogramma dove deve essere visibile, davanti alla camera.
2. `Ctrl+Home` (interpretazione: *Center in View*) lo rimette esattamente davanti alla camera (47:03).
3. Regola scala e posizione X/Y finché è al centro (39:40-40:07: usa le guide e l'editor del grafico per trovare il centro del movimento).
4. Per un testo: *Transform* → *Flip Horizontal* (48:54) se risulta capovolto; ruota il Y se serve.
5. **L'ancora del testo nel suo centro** (51:42-52:09), altrimenti ruota e scala attorno a un punto sbagliato.

## 7. Rotazione finale e zoom (50:46-53:31)

- Per una rotazione su Z: crea un null, fallo figlio del precedente, aggiungi un keyframe di rotazione prima di ruotare e sovrapponilo agli ultimi due.
- **Tenere sulla linea il punto nell'editor del grafico**: non trascinare un punto fuori dalla linea del grafico (53:03). Va lasciato sulla curva.
- Zoom in finale: keyframe sulla scala (`S`), poi stessa velocità degli altri (53:31).
- `N` per chiudere la composizione al cursore.

## 8. Sequenza dell'esercizio del reel (35:31-53:40)

Per replicare il movimento di esempio, nell'ordine in cui compare:

1. Rettangolo senza riempimento, solo contorno, centrato; colore a piacere.
2. Camera 35 mm a un nodo; renderla 3D; *Create Orbit Null*.
3. Primo movimento: `P` e `R` insieme, keyframe di posizione e rotazione all'inizio; dopo 15 fotogrammi, rotazione di X e Y e posizione più vicina e più in basso; poi `F9` e velocità uniforme; allungalo a circa 25 fotogrammi (37:21-38:43).
4. Un cerchio pieno compare nel quadro; renderlo 3D e sistemarlo a mano (39:11).
5. Secondo movimento: duplica il null, elimina il primo keyframe, sovrapponi, rendi figlio; Z in avanti, su, ruota X, indietro un po' (40:34-41:28). Taglia il livello a metà movimento.
6. Terzo movimento: altro null; mostra lo stesso punto dall'altro lato; metti il punto al centro del quadro (42:51-44:15). Abilita la sfocatura di movimento sui livelli (44:15-45:12).
7. Quarto movimento: allontanarsi sull'asse Z e riportare un livello davanti con `Ctrl+Home`, scalarlo (46:07-47:03).
8. Quinto: nuovo cerchio che compare al centro mentre il primo resta; duplicato con `Ctrl+D`, poi `Ctrl+Home` (47:30).
9. Sesto: testo; capovolgerlo se serve; tagliarlo a metà movimento (48:26-49:21).
10. Settimo e ottavo: un'altra riga di testo, poi la rotazione Z e il testo finale; spazio lasciato sopra per l'elastico (50:18-51:42).
11. Zoom in finale sulla scala, velocità uniforme, `N` (53:31).

## 9. Errori citati dal video

| Errore | Cura |
|---|---|
| Camera animata direttamente senza sapere il tipo | Usa un null, oppure scegli un nodo (complesso) o due nodi (semplice) |
| Fermata tra due movimenti | Sovrapponi i keyframe |
| Curve diverse tra movimenti | Stessa velocità su tutti |
| Distanze diverse tra i keyframe | Stessa durata tra i keyframe simili |
| Livelli di profilo o capovolti attorno al null | *Auto-Orient* verso la camera |
| Livello allineato male | Più viste, controlla che l'altro sparisca |
| Taglio visibile | Taglia nel punto di massima velocità, con sfocatura di movimento |
| Punto del grafico fuori dalla linea | Rimettilo sulla linea |
| Preset diventato *Custom* | Scegli di nuovo il preset invece di toccare zoom e angolo a mano |
