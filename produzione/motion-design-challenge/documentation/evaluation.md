# Valutazione

Griglia del brief: estetica 20%, complessità 15%, fluidità 15%, originalità 15%, composizione 10%, timing 10%, transizioni 10%, pulizia 5%.
Voti dati da me dopo aver guardato gli MP4 di prova (fotogrammi chiave e fogli di contatto) e i controlli automatici di `lib/verifica.mjs`
(formato, differenza tra fotogrammi consecutivi, fotogrammi fermi). Non sono giudizi esterni: servono a orientare le correzioni.

| Concept | Est. | Compl. | Fluid. | Orig. | Comp. | Timing | Trans. | Pul. | **Totale** | Nota |
|---|---|---|---|---|---|---|---|---|---|---|
| B01 Memphis Geometry | 9 | 8 | 8 | 8 | 8 | 9 | 9 | 8 | **8,4** | Memphis vero: ombre piene, ricomposizione a piastrelle e onda a domino. |
| B02 Optical Illusion | 8 | 8 | 7 | 8 | 9 | 8 | 8 | 8 | **7,95** | Op-art forte; strisce sottili ad alto contrasto molto dense (differenza mediana 40), da guardare a schermo intero. |
| B03 Paper Cutout | 8 | 8 | 8 | 7 | 7 | 8 | 8 | 8 | **7,75** | Quinte di carta e sipario pop-up; la grana della carta è appena percepibile. |
| B04 Pop Art Halftone | 8 | 8 | 8 | 8 | 8 | 8 | 8 | 8 | **8,0** | Retini veri a tre griglie e zoom del retino come transizione. |
| B05 Swiss Experimental Grid | 8 | 8 | 8 | 8 | 9 | 9 | 8 | 9 | **8,25** | Rigore svizzero, misure reali in didascalia, tre impaginazioni. |
| B06 Organic Fluid Shapes | 8 | 7 | 8 | 7 | 8 | 8 | 8 | 8 | **7,7** | Liquido credibile con campo di colore unico; la massa fusa al centro resta piccola. |
| B07 Neo Brutalism | 8 | 7 | 8 | 8 | 8 | 9 | 8 | 8 | **7,95** | Brutale e leggibile: blur di velocità, scossa, lampo; composizione un po' affollata in basso. |
| B08 Gradient Waves | 7 | 7 | 9 | 6 | 8 | 8 | 8 | 8 | **7,5** | Pulito ma è il 2D più convenzionale (onde al tramonto); il cerchio che ridipinge è il momento migliore. |
| B09 Neo Bauhaus | 9 | 8 | 8 | 9 | 9 | 9 | 9 | 9 | **8,7** | La generazione Truchet dell'hero è il miglior momento della serie 2D. |
| B10 Glitch Poster | 9 | 8 | 7 | 9 | 8 | 8 | 8 | 8 | **8,2** | Risograph convincente; il rumore a 15 fps è voluto ma appare come fotogrammi ripetuti. |
| B11 Generative Line Art | 9 | 8 | 8 | 8 | 8 | 8 | 8 | 8 | **8,2** | Campo di flusso e mandala a 32 copie, ricco e originale. |
| B12 Retro Futurism | 8 | 8 | 8 | 6 | 8 | 8 | 8 | 8 | **7,7** | Synthwave ben fatto (ray-cast esatto dell'half-pipe), ma il genere è molto visto. |
| A01 Liquid Chrome / Iridescent World | 8 | 8 | 8 | 7 | 7 | 8 | 8 | 9 | **7,8** | Cromo iridescente pulito; il fondo resta povero e nell'hero l'anello svuota il centro. |
| A02 Fluid Gradient Mesh | 8 | 7 | 8 | 7 | 8 | 8 | 8 | 8 | **7,7** | Setoso e stratificato; il più vicino a un gradiente decorativo, fusione molto veloce (picchi di differenza a 3,4 s). |
| A03 Glass Refraction Universe | 8 | 9 | 8 | 8 | 7 | 7 | 7 | 8 | **7,85** | Dispersione e spettro convincenti; il fondale è un po' fangoso, lo spettro è guidato a mano (dichiarato). |
| A04 Fractal Tunnel | 8 | 9 | 7 | 8 | 8 | 8 | 8 | 8 | **8,0** | Menger con ricomposizione a caleidoscopio forte; pareti vicine piatte, molto movimento (differenza mediana 13,9). |
| A05 Digital Glitch Dimension | 7 | 8 | 7 | 7 | 7 | 8 | 8 | 7 | **7,35** | Il glitch è energico ma il fondo è vuoto e il monolite troppo semplice: è il concept 3D più debole. |
| A06 Kinetic Silk Ribbons | 9 | 8 | 8 | 8 | 8 | 8 | 8 | 9 | **8,25** | Raso anisotropo e nodo torico molto riusciti; il nastro oro passa davanti alla camera. |
| A07 Particle Explosion | 8 | 8 | 9 | 8 | 8 | 8 | 8 | 8 | **8,15** | Esplosione, icosaedro di polvere e nebulosa finale; colori un po' rosati nell'hero. |
| A08 Topographic Wavefield | 8 | 8 | 9 | 8 | 8 | 8 | 8 | 8 | **8,15** | Isolinee eleganti; il rilievo 3D è meno evidente di quanto previsto. |
| A09 Inflatable 3D Geometry | 8 | 8 | 9 | 7 | 8 | 9 | 8 | 9 | **8,15** | Look da product shot pastello, squash e spinta leggibili; fisica coreografata, non simulata. |
| A10 Volumetric Light Dimension | 8 | 8 | 8 | 7 | 8 | 8 | 8 | 8 | **7,85** | Fasci volumetrici e incrocio d'hero; resta vicino all'immaginario da palco. |

Media: **7,98**. Sotto 8: B02, B03, B06, B07, B08, B12, A01, A02, A03, A05, A10.

## Controlli automatici (tutti gli MP4)
- Formato: 1920 × 1080, 30 fps, H.264, 7,0 s, 210 fotogrammi per tutti i 22.
- «Picchi» di `verifica.mjs` = cambiamenti grandi tra due fotogrammi. Li ho guardati uno per uno: corrispondono a movimenti voluti (slam, glitch, wipe, lampo, scatti a 12-15 fps), non a scatti di render. L'unico scatto vero trovato (A01 v1.0, inizio dell'esplosione) è stato corretto in v1.1.
- Determinismo (seconda passata in ordine inverso) verificato su A02 (PSNR 83-94 dB) e A04 (identico).

## Correzioni consigliate per arrivare a 8 dove manca
- A05: fondo con profondità (pannelli e luce volumetrica), monolite meno banale.
- B08 e B12: più originalità (B08 un elemento grafico non da tramonto, B12 una variazione del genere).
- A01, A02: fondo più ricco; A02 fusione più lenta.
