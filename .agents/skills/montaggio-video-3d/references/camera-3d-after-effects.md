# Camera 3D in After Effects: tipi, preset, viste, livelli

Tutto ciò che segue viene dal video (tempi tra parentesi) salvo dove indicato «integrazione».

## 1. Creare una camera

- Nuova camera: `Ctrl+Shift+Alt+C` (1:48). Si apre la finestra con **tipo** (camera a un nodo o a due nodi) e **preset** (lunghezze focali).
- La finestra spaventa, ma «dopo la spiegazione tutto diventa chiaro»: si decide tipo e preset, il resto dipende da loro (23:55).
- Il video non crea una camera vera: è una camera virtuale, serve a muovere il punto di vista (23:55).

## 2. Un nodo e due nodi (2:16-9:13)

| | Camera a un nodo | Camera a due nodi |
|---|---|---|
| Ruota attorno a | se stessa | un **punto di interesse** (il punto con la linea che parte dalla camera) |
| Come si muove | posizione e orientamento sono proprietà separate: `P` e `R` (insieme: `R` poi `Shift+P`) | muovendo la posizione la camera si sposta **e** ruota, sempre puntata sul punto di interesse |
| Per ottenere lo stesso movimento di prova | due proprietà (orientamento e posizione) | una sola proprietà (posizione), con un solo trascinamento |
| Quando | movimenti complessi e dinamici: più libertà | movimenti semplici e veloci da costruire |

Regola mnemonica del video: **un nodo = ruota su se stessa; due nodi = ruota attorno a qualcosa** (2:16).

Etichettatura (5:58-8:45): colora le camere (giallo = un nodo, rosso = due nodi) e rinominale, così sai quale usi.

## 3. Preset e lunghezza focale (9:13-14:21)

- Preset disponibili nella finestra (parlato): 15, 20, 24, 28, 35, 50, 80, 135, 200 mm (la prima voce, in sottotitolo «50 mm», è con ogni probabilità 15 mm: la camera di prova si chiama «15 millimeters»).
- **Tutti i preset inquadrano lo stesso angolo sullo stesso livello** quando la camera è a posizione 0: il quadro si adatta alla dimensione della composizione, verticale o orizzontale, HD o 4K (11:34).
- Cambiando la lunghezza focale cambia **solo la distanza sull'asse Z**: più la focale è lunga, più la camera sta lontana dal soggetto, e per riempire il fotogramma serve spostarsi di più (prova con 15/35/50/135 mm, 10:08-13:26). I movimenti su X e Y a parità di distanza risultano uguali (13:54).
- **35 mm o 50 mm quasi sempre**: sono facili da controllare e danno l'aspetto naturale a cui l'occhio è abituato (14:21).
- Il preset imposta insieme **zoom, angolo di vista e lunghezza focale**, che sono legati tra loro. Se li si modifica a mano il preset diventa *Custom* e vanno regolati uno per uno: meglio scegliere il preset (24:22-24:50).

Integrazione (non detta nel video, calcolata) per film da 36 mm e composizione larga 1920 px:

| Focale | Angolo di vista | Zoom (px) |
|---|---|---|
| 15 mm | 100,4° | 800 |
| 20 mm | 84,0° | 1066,7 |
| 24 mm | 73,7° | 1280 |
| 28 mm | 65,5° | 1493,3 |
| 35 mm | 54,4° | 1866,7 |
| 50 mm | 39,6° | 2666,7 |
| 80 mm | 25,4° | 4266,7 |
| 135 mm | 15,2° | 7200 |
| 200 mm | 10,3° | 10666,7 |

Formule: angolo = 2·atan(36 / (2·focale)); zoom = focale · larghezza_composizione / 36. L'angolo qui è quello orizzontale.

## 4. Viste e angoli di vista (4:07, 14:48-23:01)

Servono per **vedere** la scena da più lati e allineare i livelli:

- Il layout passa da una vista a due o a quattro viste.
- **Prima di cambiare l'angolo di una vista, selezionala con un clic**: appare la freccia blu sul bordo (17:30). Poi scegli l'angolo (front, top, left, right, back, custom view).
- Con quattro viste: una dalla destra, una dalla sinistra, una dall'alto, una da dietro; se serve una frontale, selezionala e scegli *Front* (18:27).
- **Allineamento**: se due livelli sono sulla stessa linea di vista, selezionando il primo nell'altra vista l'altro scompare (19:21). Se compare, non sono allineati. Con più viste si allinea qualunque livello a qualunque altro.
- Nella vista della camera attiva i livelli 3D si vedono solo se sono livelli 3D (4:07).

## 5. Livelli 3D e utili da ricordare

- Un livello compare nella vista della camera solo se è **3D**; il null deve essere 3D (25:53). Per un livello numero accoppiato a una forma: rendi 3D anche il numero (4:34).
- **Parentela** del numero alla forma, poi nascondere il numero con l'interruttore *Shy* (interpretazione): così si controllano entrambi dal solo livello forma e la timeline resta pulita (3:12-3:39).
- *Title/Action Safe* attivo per vedere il centro e i bordi della composizione (3:12).
- **Orientamento automatico**: selezionare i livelli → clic destro → *Transform* → *Auto-Orient* → *Orient Towards Camera* (21:38). Evita che i livelli ruotando attorno al null si vedano di profilo o capovolti.
- Una guida (righelli `Ctrl+R`, poi trascinare) aiuta a mettere il null esattamente al centro di due livelli (20:43).
- Livelli duplicati con `Ctrl+D`, poi `Ctrl+Shift+]` per portarli in cima (15:16).

## 6. Scorciatoie citate nel video

| Tasto | Azione | Tempo |
|---|---|---|
| `Ctrl+Shift+Alt+C` | nuova camera | 1:48 |
| `Ctrl+Alt+Shift+Y` | nuovo null | 25:53 |
| `P`, `R`, `S` | posizione, orientamento, scala | 4:34, 37:21 |
| `Shift+P` (con `R` aperto) | mostra posizione e rotazione insieme | 5:03 |
| `U` | mostra i keyframe del livello selezionato | 8:45, 33:41 |
| `F9` | easy ease dei keyframe selezionati | 38:43 |
| `Ctrl+D` | duplica | 15:16 |
| `Ctrl+]`, `Ctrl+Shift+]` | porta avanti, porta in cima | 13:54, 15:16 |
| `Alt+[`, `Alt+]` | taglia il livello al cursore (e lo elimina da lì in poi) | 49:21 |
| `Ctrl+Home` | rimette il livello esattamente davanti alla camera (interpretazione: *Center in View*) | 47:03 |
| `N` | chiude la composizione (area di lavoro) al cursore | 21:38, 53:31 |
| `Shift` durante un trascinamento | trascinamento più veloce, a parità di distanza | 5:58 |
| `Ctrl+Z` | annulla | ovunque |
| `Ctrl+A` poi `U` | chiude tutto; poi `U` sul solo livello selezionato mostra i suoi keyframe | 40:34 |
