# Stili combinati: 20 concept grafici per il motion design

Richiesta di William del 30/11/2026: 16 combinazioni date e 4 originali (C17-C20), 1920 × 1080, composizioni a più livelli con un elemento principale e 5-8 secondari animabili separatamente. Costruiti con il metodo della challenge (HyperFrames: SVG, canvas 2D, GLSL, Three.js; Blender Cycles per C07 e C11), 7 s a 60 fps, quattro fasi ciascuno.

| # | Stile | Combinazione | Motore | Voto |
|---|---|---|---|---|
| C01 | Grid Brutal | Neo-Brutalism × Swiss Design | HyperFrames, SVG + Archivo Black / Inter / JetBrains Mono | 8.5 |
| C02 | Chrome Millennium | Y2K × Futurismo Digitale | HyperFrames + Three.js r187 | 8.0 |
| C03 | Error 404 Paradise | Vaporwave × Neo-Brutalism | HyperFrames, SVG con filtri | 8.5 |
| C04 | Cut & Print | Paper Cutout × Editorial Design | HyperFrames, SVG con filtri | 8.5 |
| C05 | Liquid Retina | Op Art × Psychedelic | HyperFrames, shader GLSL su quad | 8.0 |
| C06 | Neo-Kyoto Works | Technical Blueprint × Cyberpunk | HyperFrames, SVG con filtri | 8.5 |
| C07 | Plastilina Milano | Memphis × 3D Clay | Blender 4.4 Cycles | 8.5 |
| C08 | La Porta del Giorno | Maximalist Collage × Surrealismo | HyperFrames, SVG con pattern e filtri | 8.0 |
| C09 | Val Generativa | Generative Art × Topographic Design | HyperFrames, canvas 2D | 8.5 |
| C10 | BOOM! | Comic Pop Art × 3D Typography | HyperFrames + Three.js r187 | 8.5 |
| C11 | Monoliti in Levitazione | Brutalist Architecture × Surrealismo | Blender 4.4 Cycles | 8.0 |
| C12 | Ebru | Ink Marbling × Liquid Motion | HyperFrames, shader GLSL su quad | 9.0 |
| C13 | Ritmo / Forma | Risograph × Experimental Typography | HyperFrames, canvas 2D | 8.5 |
| C14 | Piazza Iso | Isometric World × Memphis | HyperFrames, SVG con proiezione isometrica calcolata | 8.0 |
| C15 | Materia | Luxury Editorial × Abstract 3D | HyperFrames + Three.js r187 + impaginazione HTML | 8.5 |
| C16 | RAW//DATA | Glitch Art × Digital Brutalism | HyperFrames, canvas 2D | 8.0 |
| C17 | Metropoli | Art Déco × Neon Sci-Fi | HyperFrames, SVG con filtri di bagliore | 8.5 |
| C18 | Girandola | Origami × Kinetic Geometry | HyperFrames + Three.js r187 | 8.5 |
| C19 | Onda XIX | Ukiyo-e × Flat Vector | HyperFrames, SVG | 9.0 |
| C20 | Rosone | Stained Glass × Voronoi generativo | HyperFrames, shader GLSL a quad | 9.0 |

Media provvisoria: **8.43/10**. Tutti i render passano la verifica (formato, 420 fotogrammi, 0 scatti isolati tranne C02, motivato sotto).

## C01 · Grid Brutal

**Combinazione:** Neo-Brutalism × Swiss Design  
**Motore:** HyperFrames, SVG + Archivo Black / Inter / JetBrains Mono (scena.mjs)  
**Render:** `combo-backgrounds/C01-brutal-swiss/renders/prova-v1.0.mp4` · anteprima `previews/C01-hero.png`

**Palette:** carta `#eeebe3` · nero `#111111` · rosso `#e8321e` · giallo `#ffd900` · blu `#2346ff`

**Composizione:** Griglia svizzera a 12 colonne; il numerale «07» gigante a sinistra, tagliato da una finestra e attraversato da una barra rossa; a destra moduli brutalisti (bordo 5 px, ombra piena) allineati alle colonne.

**Elemento principale:** numerale 07 → 08 in un rullo mascherato

**Elementi secondari:**
  - scheda indice gialla
  - blocco blu con freccia
  - etichetta mono
  - codice a barre con scansione
  - bollino rosso con testo su percorso
  - regole rosse
  - banda a scacchi in scorrimento
  - crocini di registro

**Potenziale di animazione:** ogni modulo è un gruppo SVG separato (posizione, dimensione, ombra); numerale, bollino, banda e regole sono livelli indipendenti

**Fasi:**
- **introduzione** (0.00–1.10 s): le colonne si tracciano, il numerale sale nella finestra, i moduli cadono sul loro posto e aprono l'ombra
- **sviluppo** (1.10–3.45 s): barra rossa che attraversa, regole che si disegnano, scansione del codice a barre, bollino che gira, banda che scorre
- **hero** (3.45–4.70 s): il rullo porta 07 a 08 mentre tutti i moduli si riallineano su una nuova impaginazione (expo.inOut sfalsato) e le ombre si allungano
- **conclusione** (4.70–7.00 s): impaginazione B ferma, la scheda dice 08/12, bollino e banda continuano

**Tecniche:** griglia modulare con un'unica funzione di layout interpolata; rullo di cifre in clipPath; ombre piene animate; testo su percorso; trim delle regole; banda a scacchi in loop

**Voto:** 8.5/10 · il rullo di cifre è il momento più forte; la griglia potrebbe avere una seconda ricomposizione

## C02 · Chrome Millennium

**Combinazione:** Y2K × Futurismo Digitale  
**Motore:** HyperFrames + Three.js r187 (scena.mjs)  
**Render:** `combo-backgrounds/C02-y2k-futurism/renders/prova-v1.1.mp4` · anteprima `previews/C02-hero.png`

**Palette:** lilla `#c7b8ff` · azzurro `#9fd8ff` · rosa `#ff7ad9` · argento `#e8ecf4` · viola `#7a5cff`

**Composizione:** Cielo pastello a gradiente verticale; al centro una stella cromata a quattro punte circondata da anelli in orbita; attorno bolle iridescenti, sfera wireframe, CD e scintille a profondità diverse.

**Elemento principale:** stella cromata a quattro punte estrusa e smussata

**Elementi secondari:**
  - tre anelli cromati in orbita
  - 11 bolle di vetro iridescenti
  - sfera wireframe
  - CD iridescente
  - 26 scintille a croce
  - cielo a gradiente

**Potenziale di animazione:** ogni oggetto 3D è separato (stella, anelli, bolle, sfera, CD, scintille) con trasformazioni proprie

**Fasi:**
- **introduzione** (0.00–1.20 s): la stella entra ruotando da piccola (back.out), gli anelli si aprono, le bolle compaiono una dopo l'altra
- **sviluppo** (1.20–3.50 s): anelli su orbite inclinate a velocità diverse, bolle che salgono e ondeggiano, CD e sfera che girano
- **hero** (3.50–4.60 s): la stella fa un giro completo con pop di scala, le bolle scoppiano in un'esplosione di scintille, la camera passa nell'anello
- **conclusione** (4.60–7.00 s): le bolle rinascono con back.out sfalsato, tutto torna a fluttuare

**Tecniche:** shape con curve quadratiche estrusa e smussata; cromo e iridescenza fisica (MeshPhysical iridescence, transmission); orbite inclinate; sprite additivi a croce; camera che attraversa un anello

**Voto:** 8.0/10 · nell'hero la camera passa dentro l'anello: un salto di 4,7 su 1,8 a 4,33 s (oggetto vicino alla camera), percepibile solo a fotogramma singolo

## C03 · Error 404 Paradise

**Combinazione:** Vaporwave × Neo-Brutalism  
**Motore:** HyperFrames, SVG con filtri (scena.mjs)  
**Render:** `combo-backgrounds/C03-vapor-brutal/renders/prova-v1.0.mp4` · anteprima `previews/C03-hero.png`

**Palette:** rosa `#ff9bd2` · teal `#53ecd5` · lavanda `#b69cff` · giallo `#fff275` · viola `#3a1f6e` · nero `#120f1a`

**Composizione:** Tramonto vaporwave (sole a bande, pavimento a scacchi in prospettiva, palme) incorniciato da finestre di sistema brutaliste con bordo 6 px e ombra piena; la finestra della colonna a destra, il caricamento a sinistra.

**Elemento principale:** colonna dorica di marmo pastello nella finestra «colonna_dorica.obj»

**Elementi secondari:**
  - sole a bande che sale
  - pavimento a griglia che scorre verso la camera
  - due palme che ondeggiano
  - nove finestre d'errore
  - finestra di caricamento con percentuale
  - cursore
  - cielo a gradiente

**Potenziale di animazione:** ogni finestra è un gruppo separato (posizione, scala, ombra); sole, pavimento, palme, colonna e cursore sono livelli indipendenti

**Fasi:**
- **introduzione** (0.00–1.20 s): il sole sale, la finestra della colonna cade con back.out, compare il caricamento
- **sviluppo** (1.20–3.40 s): le finestre d'errore compaiono una dopo l'altra (back.out), il caricamento si riempie, le scanalature scorrono (finta rotazione del cilindro)
- **hero** (3.40–5.00 s): le finestre d'errore si allineano in cascata, poi collassano verso il centro mentre la finestra della colonna si espande quasi a tutto schermo
- **conclusione** (5.00–7.00 s): la colonna davanti al tramonto dentro la finestra grande; il cursore arriva e clicca la X

**Tecniche:** marmo con feTurbulence colorato; volume cilindrico finto con gradiente e scanalature compresse ai bordi; pavimento prospettico procedurale; sole a bande in clipPath; finestre brutaliste con ombra piena; cascata e collasso sfalsati

**Voto:** 8.5/10 · la cascata di finestre d'errore è leggibile e ironica; il busto è statico

## C04 · Cut & Print

**Combinazione:** Paper Cutout × Editorial Design  
**Motore:** HyperFrames, SVG con filtri (scena.mjs)  
**Render:** `combo-backgrounds/C04-paper-editorial/renders/prova-v1.1.mp4` · anteprima `previews/C04-hero.png`

**Palette:** tavolo `#2b3045` · carta `#f3ede2` · inchiostro `#1d2a44` · vermiglio `#e4572e` · ocra `#e0a43a` · salvia `#8fae9a` · rosa `#e9a6a1`

**Composizione:** Doppia pagina di rivista su un tavolo blu notte, con coriandoli di carta ai lati; a sinistra il capolettera A e il titolo, a destra strisce strappate, citazione fissata col nastro e dischi impilati.

**Elemento principale:** capolettera «A» in tre strati di carta che si separano

**Elementi secondari:**
  - titolo serif in due righe
  - colonne di testo che si scrivono
  - tre strisce di carta strappata
  - citazione con nastro adesivo
  - dischi di carta impilati
  - numeri di pagina
  - coriandoli sul tavolo
  - seconda doppia pagina «Strati»

**Potenziale di animazione:** ogni strato del capolettera, ogni striscia, la citazione, il nastro, i dischi e la pagina che gira sono gruppi separati

**Fasi:**
- **introduzione** (0.00–0.90 s): il libro si posa sul tavolo, il capolettera si separa in strati, le strisce si srotolano
- **sviluppo** (0.90–3.40 s): il testo si scrive riga per riga, la citazione cade inclinata e il nastro la fissa, i dischi si impilano
- **hero** (3.45–4.75 s): la pagina destra gira attorno alla piega con ombra e scopre la seconda doppia pagina
- **conclusione** (4.75–7.00 s): nella nuova doppia pagina i dischi concentrici crescono e il testo si scrive; i coriandoli fluttuano

**Tecniche:** grana di carta (feTurbulence + feDiffuseLighting); bordi strappati (feDisplacementMap); ombre portate per strato; girata di pagina con scaleX attorno alla piega; testo come righe che si allungano (trim); capolettera in parallasse a strati

**Voto:** 8.5/10 · la pagina che si volta è credibile dopo la correzione del retro

## C05 · Liquid Retina

**Combinazione:** Op Art × Psychedelic  
**Motore:** HyperFrames, shader GLSL su quad (scena.mjs)  
**Render:** `combo-backgrounds/C05-op-psychedelic/renders/prova-v1.0.mp4` · anteprima `previews/C05-hero.png`

**Palette:** arancio `#ff6a13` · magenta `#ff1f8e` · acido `#b7ff1a` · viola `#5b1ad6` · crema `#fff3d6` · notte `#14051f`

**Composizione:** Campo a tutto quadro di strisce concentriche a cinque lobi attorno al centro, deformate come liquido; sei lenti dal bordo crema orbitano a distanze diverse.

**Elemento principale:** bersaglio a cinque lobi al centro, che pulsa

**Elementi secondari:**
  - sei lenti che ruotano e invertono il pattern
  - bordi crema delle lenti
  - raggi radiali
  - palette che cicla
  - vignetta
  - grana

**Potenziale di animazione:** ogni lente è un parametro (posizione, raggio, rotazione interna) animabile da sola; warp, zoom e ciclo colore sono controlli globali

**Fasi:**
- **introduzione** (0.00–1.20 s): il campo si apre a iride dal centro, le lenti compaiono una dopo l'altra (back.out)
- **sviluppo** (1.20–3.40 s): il warping cresce, le lenti orbitano su ellissi diverse in versi opposti, i colori ciclano
- **hero** (3.40–5.40 s): il campo si scioglie (warp forte), le lenti confluiscono in una lente grande che ingrandisce il centro
- **conclusione** (5.40–7.00 s): il warping cala, le lenti tornano in orbita, il pattern torna concentrico

**Tecniche:** strisce con antialias fwidth; domain warping con rumore simplex; lenti come regioni con trasformazione e inversione del campo; ciclo di palette; rivelazione a iride

**Voto:** 8.0/10 · molto ipnotico; a schermo piccolo il moiré può affaticare

## C06 · Neo-Kyoto Works

**Combinazione:** Technical Blueprint × Cyberpunk  
**Motore:** HyperFrames, SVG con filtri (scena.mjs)  
**Render:** `combo-backgrounds/C06-blueprint-cyber/renders/prova-v1.0.mp4` · anteprima `previews/C06-hero.png`

**Palette:** fondo `#0b2a55` · griglia `#3d6aa8` · linea `#dfeaff` · ciano `#18f0ff` · magenta `#ff2bd1` · giallo `#ffe14d`

**Composizione:** Tavola tecnica su griglia a due passi: turbina a iride al centro-sinistra con quote e richiami, ingranaggi in colonna a destra, dati scorrevoli al bordo, cartiglio in basso a sinistra, striscia di pericolo.

**Elemento principale:** turbina a iride in 5 strati (anello, 12 pale, anello medio, mozzo, perno)

**Elementi secondari:**
  - quote e richiami con etichette
  - tre ingranaggi
  - colonna di dati esadecimali
  - mirino HUD
  - cartiglio
  - striscia di pericolo in scorrimento
  - griglia a due passi

**Potenziale di animazione:** ogni strato della turbina, ogni quota, ogni ingranaggio, il mirino e le colonne di dati sono gruppi separati

**Fasi:**
- **introduzione** (0.00–1.20 s): il disegno si traccia a linee (trim sfalsato), compaiono cartiglio e dati
- **sviluppo** (1.20–3.50 s): le pale girano, le quote si disegnano, gli ingranaggi si accendono, il mirino insegue e aggancia il mozzo
- **hero** (3.50–5.20 s): vista esplosa: gli strati si separano lungo l'asse in prospettiva e il blueprint si accende in neon ciano e magenta con bagliore
- **conclusione** (5.20–7.00 s): il pezzo si ricompone (back.inOut), il neon resta acceso al 65%

**Tecniche:** trim path su tutte le linee; vista esplosa con trasformazione isometrica; colore e bagliore interpolati (feGaussianBlur animato); testo su dati che scorre; pattern a strisce in scorrimento

**Voto:** 8.5/10 · il passaggio da progetto a neon con colore interpolato è morbido

## C07 · Plastilina Milano

**Combinazione:** Memphis × 3D Clay  
**Motore:** Blender 4.4 Cycles (scena.py)  
**Render:** `combo-backgrounds/C07-memphis-clay/renders/prova-v1.0.mp4` · anteprima `previews/C07-hero.png`

**Palette:** rosa `#ff7eb3` · giallo `#ffd23f` · blu `#3a6bff` · verde `#32c48d` · arancio `#ff8a3d` · viola `#8a5cff` · azzurro `#7fd6ff` · nero `#1d1630` · fondo `#ffe9d6`

**Composizione:** Studio pesca a pois viola (fondale curvo); al centro lo squiggle rosa sospeso, attorno a terra le forme Memphis in plastilina; vista tre quarti dall'alto con profondità di campo leggera.

**Elemento principale:** squiggle di plastilina rosa che si contorce

**Elementi secondari:**
  - sfera blu
  - prisma triangolare verde
  - anello arancio
  - pillola viola
  - cilindro a righe azzurro e nero
  - zigzag giallo
  - sette puntini neri in orbita
  - studio a pois

**Potenziale di animazione:** ogni forma è un oggetto separato con posizione, scala e rotazione proprie; squiggle e zigzag sono tubi a percorso parametrico

**Fasi:**
- **introduzione** (0.00–1.20 s): lo squiggle si srotola, le forme cadono una dopo l'altra (0,12 s) con rimbalzo e squash
- **sviluppo** (1.20–3.50 s): lo squiggle ondeggia (onda che corre lungo il tubo), lo zigzag scorre, le forme ruotano piano, i puntini orbitano
- **hero** (3.50–4.60 s): le forme saltano ad arco e si scambiano di posto in sequenza, con squash a molla all'atterraggio; lo squiggle si inarca
- **conclusione** (4.60–7.00 s): assestamento smorzato, la camera si stabilizza

**Tecniche:** plastilina: Principled ruvido + sottosuperficie + sheen + bump a impronta (wave distorta + rumore); tubo procedurale su percorso animato (coordinate aggiornate in place); salto parabolico + molla smorzata; studio a pois con Voronoi; righe procedurali sul cilindro

**Voto:** 8.5/10 · plastilina con impronte credibile in Cycles; meno elementi secondari rispetto agli altri

## C08 · La Porta del Giorno

**Combinazione:** Maximalist Collage × Surrealismo  
**Motore:** HyperFrames, SVG con pattern e filtri (scena.mjs)  
**Render:** `combo-backgrounds/C08-collage-surreal/renders/prova-v1.0.mp4` · anteprima `previews/C08-hero.png`

**Palette:** cielo `#ffb85c` · corallo `#ff6f59` · sabbia `#f2d0a4` · verde `#2f9e7a` · rosso `#e2342b` · blu `#2140a8` · notte `#0e1440` · oro `#f5c23c`

**Composizione:** Collage di ritagli con ombre da carta incollata: cielo al tramonto con raggi a strisce, deserto a scacchi, al centro una porta in piedi; attorno scala a pois, nuvole a retino, pesce volante, orologio molle, scala a pioli, timbri.

**Elemento principale:** porta verde con cornice a righe, in piedi nel deserto

**Elementi secondari:**
  - scala sospesa a pois
  - tre nuvole a retino con bordo strappato
  - pesce volante
  - orologio che si scioglie
  - scala a pioli verso la luna
  - tre timbri
  - raggi che ruotano
  - luna

**Potenziale di animazione:** ogni ritaglio è un gruppo separato con posizione, rotazione e scala; porta (anta e cornice), vano notturno e luna sono livelli indipendenti

**Fasi:**
- **introduzione** (0.00–1.20 s): i ritagli vengono «incollati» uno dopo l'altro (scivolano con una piccola rotazione e back.out)
- **sviluppo** (1.20–3.40 s): il pesce attraversa il cielo, le nuvole viaggiano, i raggi ruotano, l'orologio comincia a colare
- **hero** (3.40–5.00 s): la porta si spalanca e dietro c'è la notte: il vano si allarga a tutto il quadro portando con sé la luna
- **conclusione** (5.00–7.00 s): il mondo è diventato notte; i ritagli restano, la luna sale, l'orologio è sciolto

**Tecniche:** pattern SVG come texture di carta (righe, pois, scacchi, retino, stelle); ombre da carta incollata; bordi strappati (feDisplacementMap); apertura in prospettiva (scala + skew sul cardine); maschera che si espande (clipPath); morph del percorso (orologio che cola)

**Voto:** 8.0/10 · composizione ricca; la porta nel cielo potrebbe aprirsi con più profondità

## C09 · Val Generativa

**Combinazione:** Generative Art × Topographic Design  
**Motore:** HyperFrames, canvas 2D (scena.mjs)  
**Render:** `combo-backgrounds/C09-generative-topo/renders/prova-v1.0.mp4` · anteprima `previews/C09-hero.png`

**Palette:** fondo `#0f1b2d` · teal `#2e8076` · sabbia `#ecd6a0` · isoipse `#e8c98a` · maestre `#ffe7b0` · torrente `#4fd1ff` · sentiero `#ff5d8f`

**Composizione:** Carta topografica a tutto quadro vista dall'alto, con tinta ipsometrica morbida; massiccio a sinistra, nuova vetta a destra, sentiero in diagonale, legenda in alto a sinistra e rosa dei venti in basso a destra.

**Elemento principale:** campo di isoipse generative (30 livelli, maestre ogni 5)

**Elementi secondari:**
  - tinta ipsometrica
  - torrente di 260 particelle che scende il pendio
  - sentiero tratteggiato con escursionista e anello d'onda
  - quote delle cime con contatore
  - rosa dei venti
  - reticolo e coordinate
  - legenda

**Potenziale di animazione:** campo, isoipse, tinta, torrente, sentiero, quote, rosa e legenda sono livelli disegnati separatamente; il rilievo è un controllo (nuova vetta, increspatura)

**Fasi:**
- **introduzione** (0.00–1.40 s): le isoipse e la tinta si rivelano dal massiccio verso fuori, compaiono legenda e rosa
- **sviluppo** (1.40–3.40 s): il rilievo evolve lentamente (rumore nel tempo), il torrente scorre, il sentiero si disegna con l'escursionista
- **hero** (3.40–4.80 s): sorge una nuova vetta: le curve si addensano, un'increspatura ad anelli si propaga, il torrente devia, la quota conta fino a 2.800
- **conclusione** (4.80–7.00 s): l'increspatura si spegne, l'escursionista raggiunge la cima

**Tecniche:** marching squares a ogni fotogramma; tinta ipsometrica da griglia piccola ingrandita con interpolazione; particelle che seguono il gradiente (integrazione deterministica per vita); tratteggio in scorrimento (lineDashOffset); campana gaussiana + onda radiale smorzata nel campo

**Voto:** 8.5/10 · tinte ipsometriche e marching squares danno una carta vera

## C10 · BOOM!

**Combinazione:** Comic Pop Art × 3D Typography  
**Motore:** HyperFrames + Three.js r187 (testo3d del kit, toon) (scena.mjs)  
**Render:** `combo-backgrounds/C10-comic-3dtype/renders/prova-v1.0.mp4` · anteprima `previews/C10-hero.png`

**Palette:** giallo `#ffd60a` · rosso `#ff2e2e` · blu `#1f6bff` · ciano `#3fd6ff` · magenta `#ff3fa4` · carta `#fff6dc` · nero `#111111`

**Composizione:** Vignetta a tutto quadro con cornice nera: raggi gialli e rossi con retino ciano, stella esplosiva crema al centro, «BOOM!» 3D davanti; «POW» e «ZAP» negli angoli opposti, punti esclamativi in orbita.

**Elemento principale:** «BOOM!» estrusa lettera per lettera, toon a 3 toni con contorno nero

**Elementi secondari:**
  - stella esplosiva 3D
  - «POW» 3D
  - «ZAP» 3D
  - sei punti esclamativi in orbita
  - raggi in rotazione
  - retino a punti
  - linee cinetiche
  - cornice della vignetta

**Potenziale di animazione:** ogni lettera è un perno separato (posizione, rotazione, scala); stella, parole secondarie, esclamativi e fondale sono livelli indipendenti

**Fasi:**
- **introduzione** (0.00–0.90 s): le lettere cadono una per una (0,13 s) con squash all'atterraggio, la stella esplode
- **sviluppo** (0.90–3.50 s): POW e ZAP spuntano, i punti esclamativi entrano in orbita, le lettere oscillano e il gruppo gira
- **hero** (3.50–4.60 s): lampo del retino e le lettere esplodono verso la camera ruotando, la stella si gonfia
- **conclusione** (4.60–7.00 s): le lettere tornano al loro posto con back.out e la parola si ricompone

**Tecniche:** testo 3D per lettera con perno al centro; toon shading a 3 toni (gradientMap); contorno inverted hull spinto lungo le normali; fondale a raggi, retino e linee cinetiche in shader; esplosione per lettera con direzione casuale seminata

**Voto:** 8.5/10 · toon e contorno inverted hull funzionano; molto energico

## C11 · Monoliti in Levitazione

**Combinazione:** Brutalist Architecture × Surrealismo  
**Motore:** Blender 4.4 Cycles (scena.py)  
**Render:** `combo-backgrounds/C11-brutalist-surreal/renders/prova-v1.0.mp4` · anteprima `previews/C11-hero.png`

**Palette:** pesca `#ffc8a2` · lilla `#c9b4f0` · cielo `#8fb3e8` · cemento `#b8b2a8` · sole `#ffd2a0`

**Composizione:** Orizzonte basso su acqua a specchio, cielo pastello; la torre di cemento al centro-destra, l'arco monumentale a sinistra che incornicia il sole, blocchi a sbalzo a destra, la scala verso la porta luminosa all'estrema sinistra, cubi sospesi sopra.

**Elemento principale:** torre di otto piani a finestre ritmate

**Elementi secondari:**
  - arco monumentale
  - tre blocchi a sbalzo
  - cinque cubi sospesi
  - sfera di cemento che si solleva
  - scala di 14 gradini verso una porta luminosa
  - sole
  - acqua a specchio increspata

**Potenziale di animazione:** ogni piano della torre, ogni cubo, la sfera, l'arco, la scala e la porta sono oggetti separati

**Fasi:**
- **introduzione** (0.00–1.20 s): la torre si costruisce piano per piano dall'alto (back.out sfalsato)
- **sviluppo** (1.20–3.40 s): la sfera si solleva, i cubi galleggiano e ruotano, l'acqua si increspa, la camera scivola
- **hero** (3.40–5.30 s): i piani della torre levitano separandosi e ruotando ognuno per conto suo, i cubi salgono, la camera si alza
- **conclusione** (5.30–7.00 s): i piani si riappoggiano uno sull'altro, la scena torna immobile

**Tecniche:** cemento: rumore moltiplicato sul colore + bump fine; acqua a specchio con onde distorte animate (fase); cielo a gradiente sul mondo; piani come oggetti separati con levitazione sfalsata; luce solare radente

**Voto:** 8.0/10 · atmosfera surreale riuscita; a 7 s il render Blender è il più lento

## C12 · Ebru

**Combinazione:** Ink Marbling × Liquid Motion  
**Motore:** HyperFrames, shader GLSL su quad (scena.mjs)  
**Render:** `combo-backgrounds/C12-ink-marbling/renders/prova-v1.0.mp4` · anteprima `previews/C12-hero.png`

**Palette:** indaco `#1d2d6b` · ocra `#e3a23b` · cremisi `#c4283f` · crema `#f4ead6` · teal `#167a7a` · oro `#f2c45a`

**Composizione:** Vasca di marmorizzazione a tutto quadro: bande d'inchiostro sul fondo, un fiore di gocce concentriche al centro, gocce minori ai lati; la composizione diventa un vortice a piuma attorno al centro.

**Elemento principale:** fiore di quattro gocce concentriche (cremisi, crema, ocra, indaco)

**Elementi secondari:**
  - gocce minori teal e ocra
  - bande d'inchiostro di fondo
  - pettine orizzontale
  - due pettini incrociati
  - vortice
  - nuove gocce finali
  - pagliuzze d'oro
  - grana di carta

**Potenziale di animazione:** ogni goccia (posizione, raggio, colore, istante), ogni pettine (ampiezza, passo, direzione) e il vortice sono parametri separati

**Fasi:**
- **introduzione** (0.00–1.40 s): le gocce cadono e si allargano (expo.out) spingendo il pattern che c'è sotto
- **sviluppo** (1.40–3.40 s): una passata di pettine trascina tutto in onde, poi cadono altre tre gocce
- **hero** (3.40–5.20 s): due pettini incrociati e il vortice formano il motivo a piuma attorno al centro
- **conclusione** (5.00–7.00 s): tre nuove gocce concentriche si posano intatte sul motivo; il vortice continua appena

**Tecniche:** marmorizzazione esatta: spostamento radiale delle gocce p' = c + (p−c)·√(1 + r²/|p−c|²) applicato all'inverso; pettini come spostamenti periodici; vortice come rotazione dipendente dal raggio; ordine cronologico delle operazioni rispettato nello shader

**Voto:** 9.0/10 · marmorizzazione matematicamente esatta, il motivo a piuma è il migliore hero del set

## C13 · Ritmo / Forma

**Combinazione:** Risograph × Experimental Typography  
**Motore:** HyperFrames, canvas 2D (scena.mjs)  
**Render:** `combo-backgrounds/C13-riso-type/renders/prova-v1.0.mp4` · anteprima `previews/C13-hero.png`

**Palette:** carta `#f1ece1` · rosa `#ff48b0` · blu `#0078bf` · giallo `#ffe800` · verde `#00a95c`

**Composizione:** Parola gigante a tutta larghezza a metà quadro, ogni lettera in un inchiostro risograph diverso; macchie a retino giallo in alto a destra e blu in basso a sinistra; testo su cerchio, reticolo di «a» e fascia in contorno.

**Elemento principale:** «RITMO» → «FORMA», lettere che si stirano

**Elementi secondari:**
  - testo su cerchio rotante
  - fascia con la parola ripetuta in contorno
  - reticolo di 63 «a» che ondeggia
  - due macchie a retino
  - crocini di registro
  - numerazione della tiratura
  - grana di carta

**Potenziale di animazione:** ogni lettera, ogni inchiostro, il cerchio, il reticolo, la fascia e le macchie sono disegnati separatamente

**Fasi:**
- **introduzione** (0.00–0.90 s): le lettere crescono dal basso una per una (back.out), le macchie respirano
- **sviluppo** (0.90–3.40 s): le lettere si stirano a onda, il reticolo di «a» pulsa, la fascia scorre, il cerchio gira
- **hero** (3.40–5.10 s): le lettere diventano barre verticali, sotto lo stiramento «RITMO» si dissolve in «FORMA», poi le lettere tornano con back.out
- **conclusione** (5.10–7.00 s): «FORMA» stampata, tutto il resto continua a muoversi piano

**Tecniche:** un canvas per inchiostro stampato in multiply (risograph); fuori registro per strato; scala non uniforme per lettera (stretch); testo su cerchio; retino procedurale; dissolvenza di parola sotto deformazione

**Voto:** 8.5/10 · multiply e fuori registro rendono il risograph; il cambio RITMO→FORMA in dissolvenza sotto le barre

## C14 · Piazza Iso

**Combinazione:** Isometric World × Memphis  
**Motore:** HyperFrames, SVG con proiezione isometrica calcolata (scena.mjs)  
**Render:** `combo-backgrounds/C14-iso-memphis/renders/prova-v1.1.mp4` · anteprima `previews/C14-hero.png`

**Palette:** fondo `#ffe3ec` · lastra `#fff6ea` · rosa `#ff6fae` · giallo `#ffd23f` · blu `#3a5bff` · verde `#2fc49a` · viola `#8b5cf6` · acqua `#5fd4ff` · nero `#1c1630`

**Composizione:** Piazza isometrica a scacchiera che riempie il quadro; padiglione a gradoni al centro, blocchi e cilindri a motivi Memphis attorno, piscina a sinistra, sentiero tratteggiato circolare, squiggle negli angoli.

**Elemento principale:** padiglione a gradoni che cresce di piani

**Elementi secondari:**
  - sette blocchi con facce a pois, righe, zigzag, griglia
  - due cilindri
  - piscina con onde
  - sentiero tratteggiato
  - pallina che rimbalza lungo il sentiero
  - quattro squiggle sospesi
  - lastrico a scacchiera che si posa

**Potenziale di animazione:** ogni blocco, cilindro, piano del padiglione, la pallina e gli squiggle sono elementi separati con altezza e posizione animabili

**Fasi:**
- **introduzione** (0.00–1.40 s): il lastrico si posa a onda dall'angolo, i blocchi crescono dal suolo uno dopo l'altro, il padiglione si alza
- **sviluppo** (1.40–3.40 s): la pallina percorre il sentiero rimbalzando, la piscina ondeggia, gli squiggle si disegnano e ondeggiano
- **hero** (3.40–4.80 s): il padiglione cresce di tre piani con pop sfalsato e un'onda di salti attraversa i blocchi in diagonale
- **conclusione** (4.80–7.00 s): la piazza si assesta, la camera (scala e traslazione) scivola piano

**Tecniche:** proiezione isometrica calcolata; ordinamento dei pezzi per profondità (x+y); pattern Memphis sulle facce; onda di salti con ritardo dalla diagonale; crescita dal suolo con back.out

**Voto:** 8.0/10 · mondo isometrico pulito; le facce Memphis potrebbero animare il pattern

## C15 · Materia

**Combinazione:** Luxury Editorial × Abstract 3D  
**Motore:** HyperFrames + Three.js r187 + impaginazione HTML (scena.mjs)  
**Render:** `combo-backgrounds/C15-luxury-abstract/renders/prova-v1.0.mp4` · anteprima `previews/C15-hero.png`

**Palette:** avorio `#efe9df` · nero `#0d0c0b` · oro `#d8b36a` · marmo `#f4f1ec` · grigio `#b9b2a6`

**Composizione:** Pagina da rivista di lusso: titolo serif «Materia» con sottotitolo in corsivo oro e didascalia a sinistra, scultura still life nel terzo destro su fondo avorio, numeri di pagina e filetti agli angoli.

**Elemento principale:** sfera d'oro lucidato in due emisferi su piedistallo di marmo

**Elementi secondari:**
  - due lastre di vetro fumé
  - tre anelli d'oro sottili
  - nove perle sospese
  - lama di luce dorata
  - titolo serif con tracking animato
  - sottotitolo in corsivo
  - didascalia
  - filetti e numeri di pagina

**Potenziale di animazione:** emisferi, lastre, anelli, perle, lama e ogni elemento dell'impaginazione (titolo, sottotitolo, filetti, didascalia) sono separati

**Fasi:**
- **introduzione** (0.00–1.20 s): la sfera cresce, le lastre scorrono in posizione, il titolo sale in dissolvenza
- **sviluppo** (1.20–3.45 s): anelli e perle compaiono e orbitano, i filetti si tracciano, la didascalia entra
- **hero** (3.45–5.30 s): le lastre si aprono, la sfera si divide in due emisferi che ruotano, una lama di luce dorata li attraversa, il titolo apre il tracking
- **conclusione** (5.30–7.00 s): gli emisferi si richiudono, le lastre tornano, l'impaginazione si ricompone

**Tecniche:** oro PBR con ambiente softbox; marmo da texture procedurale su canvas; vetro fumé con trasmissione; emisferi separabili; lama di luce additiva; impaginazione HTML sincronizzata alla scena 3D

**Voto:** 8.5/10 · impaginazione e oro PBR eleganti; lama di luce discreta

## C16 · RAW//DATA

**Combinazione:** Glitch Art × Digital Brutalism  
**Motore:** HyperFrames, canvas 2D (scena.mjs)  
**Render:** `combo-backgrounds/C16-glitch-brutal/renders/prova-v1.0.mp4` · anteprima `previews/C16-hero.png`

**Palette:** carta `#ffffff` · nero `#000000` · link `#0000ee` · visitato `#551a8b` · rosso `#ff0000` · verde `#00ff00` · grigio `#c0c0c0` · giallo `#ffff00`

**Composizione:** Una pagina web grezza a tutto quadro, senza stile: titolo serif enorme, link blu, tabella HTML, pulsanti e campi di sistema, riquadro ASCII, colonna di dati, immagine rotta, scritta che scorre, piè di pagina, barra di scorrimento.

**Elemento principale:** «RAW//DATA» in serif di sistema a 250 px

**Elementi secondari:**
  - link blu sottolineati
  - tabella HTML con stati in errore
  - pulsanti e campo di testo che si compila
  - barra di avanzamento a blocchi
  - riquadro ASCII
  - colonna esadecimale che scorre
  - immagine rotta
  - scritta in scorrimento
  - cursore

**Potenziale di animazione:** ogni elemento della pagina è disegnato separatamente (titolo, tabella, pulsanti, campo, barra, ASCII, immagine rotta, marquee, cursore); crollo, glitch e negativo sono livelli di composizione

**Fasi:**
- **introduzione** (0.00–0.80 s): la pagina è già lì, grezza; il cursore entra
- **sviluppo** (0.80–3.40 s): il campo si compila, la barra avanza; glitch su cinque battiti: strisce trascinate e separazione RGB per differenza
- **hero** (3.40–4.60 s): la pagina crolla: le colonne colano verso il basso stirando la prima riga, poi si rilascia e riparte in negativo
- **conclusione** (4.60–7.00 s): «riavvio del sistema... ok» in negativo, poi la pagina torna bianca e stabile

**Tecniche:** pagina disegnata su canvas separato e ricomposta; colonne che colano con stiramento (smear); datamosh a strisce trascinate; separazione RGB con blend difference; negativo per differenza

**Voto:** 8.0/10 · il crollo a colature è il momento forte; il glitch è volutamente aggressivo (picco di diff 43 nei battiti)

## C17 · Metropoli

**Combinazione:** Art Déco × Neon Sci-Fi  
**Motore:** HyperFrames, SVG con filtri di bagliore (scena.mjs)  
**Render:** `combo-backgrounds/C17-deco-neon/renders/prova-v1.0.mp4` · anteprima `previews/C17-hero.png`

**Palette:** notte `#0a0f2a` · notte2 `#16205a` · oro `#e6c27a` · ciano `#3ff3ff` · magenta `#ff3fd8` · crema `#fff2d6`

**Composizione:** Composizione simmetrica da manifesto Déco: grattacielo a gradoni al centro con guglia e corona, due torri laterali più basse, ventagli negli angoli in basso, chevron in alto, doppia cornice, targa, cielo stellato con navetta.

**Elemento principale:** grattacielo a gradoni con contorni al neon e corona a lame

**Elementi secondari:**
  - raggiera di 24 raggi al neon
  - due torri laterali in linea d'oro
  - ventagli Déco
  - chevron
  - doppia cornice
  - navetta con scia
  - stelle che pulsano
  - targa «Metropoli · MMCXXVI»

**Potenziale di animazione:** ogni linea d'oro, ogni tubo al neon, ogni lama della corona, ogni raggio, la navetta, le stelle e la targa sono elementi separati

**Fasi:**
- **introduzione** (0.00–1.40 s): le linee d'oro si tracciano in sequenza dal basso, la raggiera si allunga
- **sviluppo** (1.40–3.60 s): i tubi al neon si accendono gradone per gradone con rampa morbida, compaiono corona e targa, la navetta entra
- **hero** (3.60–5.20 s): un'onda di luce sale lungo la torre, la corona si apre a ventaglio (back.out), la raggiera pulsa e il bagliore si allarga
- **conclusione** (5.20–7.00 s): il bagliore si assesta, la navetta esce a destra

**Tecniche:** trim path su tracciati SVG (stroke-dashoffset); bagliore neon con feGaussianBlur animato; accensione neon a rampa morbida; onda di luce gaussiana per gradone; apertura a ventaglio per rotazione attorno al perno

**Voto:** 8.5/10 · simmetria Déco e neon a rampa; la corona a ventaglio chiude bene

## C18 · Girandola

**Combinazione:** Origami × Kinetic Geometry  
**Motore:** HyperFrames + Three.js r187 (scena.mjs)  
**Render:** `combo-backgrounds/C18-origami-kinetic/renders/prova-v1.0.mp4` · anteprima `previews/C18-hero.png`

**Palette:** fondo `#efe6d8` · corallo `#ff6b57` · crema `#fbf4e8` · blu `#2d4cc8` · ocra `#f2b33d` · verde `#2c9c7a` · pastelli `#a9b8ee`, `#f6d48f`, `#9fd6c2`

**Composizione:** Girandola di carta al centro, inclinata verso la camera con luce radente; tassellazione di triangoli di carta chiara a tutto quadro; icosaedro blu in alto a sinistra, ottaedro ocra in basso a destra, tetraedri in orbita, aeroplanini che attraversano.

**Elemento principale:** girandola di 8 petali di carta a due facce con cerniere reali

**Elementi secondari:**
  - tassellazione di circa 750 triangoli incernierati
  - icosaedro di carta
  - ottaedro di carta
  - sei tetraedri in orbita
  - tre aeroplanini
  - linee di piega tratteggiate
  - perno centrale

**Potenziale di animazione:** ogni petalo, ogni triangolo, ogni solido e ogni aeroplanino ha la propria cerniera o il proprio percorso

**Fasi:**
- **introduzione** (0.00–1.60 s): la tassellazione si ribalta dal centro verso i bordi, i petali si aprono dal quadrato piegato uno dopo l'altro
- **sviluppo** (1.60–3.50 s): la girandola ruota piano, compaiono le pieghe tratteggiate, i solidi e i tetraedri entrano con back.out, gli aeroplanini planano
- **hero** (3.50–5.00 s): i petali si chiudono a cono mentre la girandola gira di tre quarti, poi si riaprono dall'altro lato; un'onda ribalta i triangoli e scopre il retro pastello
- **conclusione** (5.00–7.00 s): la carta pastello si assesta, la girandola ondeggia in rilievo

**Tecniche:** pieghe come rotazioni attorno a cerniere (gruppo perno); carta a due facce con FrontSide/BackSide; flat shading con luce radente; onda di ribaltamento radiale; linee tratteggiate di piega

**Voto:** 8.5/10 · le cerniere vere rendono la carta credibile; l'onda sui triangoli scopre il retro pastello

## C19 · Onda XIX

**Combinazione:** Ukiyo-e × Flat Vector  
**Motore:** HyperFrames, SVG (scena.mjs)  
**Render:** `combo-backgrounds/C19-ukiyoe-flat/renders/prova-v2.0.mp4` · anteprima `previews/C19-hero.png`

**Palette:** avorio `#efe3c6` · avorio2 `#f8f0dc` · indaco `#1c2f5c` · cobalto `#2b58a6` · turchese `#3d9caf` · turchese2 `#9ccfca` · sabbia `#dcbd8c` · sabbia2 `#b98a52` · inchiostro `#152140`

**Composizione:** Stampa xilografica reinterpretata: onda monumentale che sale da sinistra e si arriccia verso destra fino a metà quadro, cresta spezzata in artigli di schiuma; nel cavo una barca con i rematori, sul fondo il mare lontano a motivo seigaiha e un monte innevato; tre onde minori in primo piano, mare a fasce con orlo di perle; bokashi in cielo, nuvole piatte, cartigli verticali con sigillo; carta washi, venatura del legno, fuori registro.

**Elemento principale:** onda monumentale a nastro (indaco, cobalto, turchese) con striature avorio e artigli di schiuma ramificati

**Elementi secondari:**
  - pizzo di schiuma nel cavo e perle sul dorso
  - spruzzi
  - mare lontano a seigaiha
  - monte innevato
  - due barche con rematori
  - tre onde in primo piano
  - mare vicino a tre fasce con orlo di perle
  - nuvole piatte
  - bokashi del cielo
  - cartigli e sigillo
  - carta: macchie, fibre washi, venatura

**Potenziale di animazione:** ogni livello è un gruppo con id (cielo, nuvole, monte, mare-lontano, onda-principale, barche, mare-vicino, onde-primo-piano, spruzzi, cartigli, carta); l'onda ha parametri separati per arricciatura e apertura degli artigli

**Fasi:**
- **introduzione** (0.00–1.80 s): l'onda sale dal mare, le fasce si alzano, il monte e le barche emergono, il bokashi si allunga, le nuvole entrano
- **sviluppo** (1.80–3.60 s): la cresta comincia ad arricciarsi, gli artigli si aprono e oscillano, le striature scorrono dentro l'onda, il seigaiha scorre, compaiono i cartigli e il sigillo si timbra
- **hero** (3.60–4.80 s): la cresta si arriccia fino allo sbalzo, gli artigli si aprono con back.out, la schiuma si stacca in spruzzi balistici, la camera spinge
- **conclusione** (4.80–7.00 s): lo sbalzo si rilassa appena, gli spruzzi ricadono, le onde in primo piano continuano ad arricciarsi a turno

**Tecniche:** spina analitica (bezier + spirale a raggio decrescente) con normali per un nastro a larghezza variabile; bande di colore come nastri annidati, striature tratteggiate che scorrono; artigli di schiuma procedurali ramificati con punta a uncino; pattern seigaiha e venatura del legno in clipPath; bordi di stampa con displacement fisso, fuori registro tra le matrici; generatore riusato e scalato per le onde in primo piano

**Voto:** 9.0/10 · v2 sui riferimenti di William: onda monumentale a nastro, artigli di schiuma ramificati, seigaiha, carta e fuori registro; gli artigli potrebbero variare ancora di più

## C20 · Rosone

**Combinazione:** Stained Glass × Voronoi generativo  
**Motore:** HyperFrames, shader GLSL a quad (scena.mjs)  
**Render:** `combo-backgrounds/C20-stained-voronoi/renders/prova-v1.0.mp4` · anteprima `previews/C20-hero.png`

**Palette:** piombo `#14110f` · rubino `#b3122e` · cobalto `#173f9e` · smeraldo `#0f7a4f` · ambra `#e59a1a` · viola `#5b2a86` · luce `#fff2c8`

**Composizione:** Rosone circolare al centro a simmetria 12, circondato da una vetrata a Voronoi libero a tutto quadro; due archi a sesto acuto per lato in piombo; raggi di luce che escono dal rosone; vignetta da navata.

**Elemento principale:** rosone di Voronoi in coordinate polari a 12 spicchi

**Elementi secondari:**
  - vetrata a Voronoi libero con semi che si muovono
  - piombatura che si salda
  - anelli di piombo del rosone
  - archi a sesto acuto
  - raggi di luce
  - grana e bolle del vetro
  - ciclo di colore per cella

**Potenziale di animazione:** saldatura, luce, onda, rotazione del rosone, densità delle celle, raggi e ciclo di colore sono uniform separate

**Fasi:**
- **introduzione** (0.00–1.40 s): la piombatura si stringe da larga e scura a sottile e scopre il vetro, la luce sale
- **sviluppo** (1.40–3.60 s): le celle esterne respirano (semi in movimento), i colori ciclano piano, compaiono i raggi
- **hero** (3.60–5.20 s): il sole passa dietro: un'onda di luce radiale accende le celle, il rosone ruota di uno spicchio e la densità delle celle raddoppia
- **conclusione** (5.20–7.00 s): la densità torna, la luce si assesta, i raggi restano morbidi

**Tecniche:** Voronoi con distanza esatta dal bordo (F2-F1); Voronoi in coordinate polari con piegatura a specchio (simmetria 12); piombatura come soglia sulla distanza dal bordo; onda gaussiana radiale di luce; god rays procedurali per angolo

**Voto:** 9.0/10 · rosone a 12 spicchi con Voronoi polare molto ricco; onda di luce e raddoppio delle celle
