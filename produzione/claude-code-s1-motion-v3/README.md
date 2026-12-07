# Claude Code · scena 1 · motion V3 (tipografia cinetica)

> **Superata il 18 novembre 2026** da `../claude-code-s1-hyperframes/` (timeline con ogni elemento distinto, parametri modificabili, sfondo animato). Questa versione Remotion resta come riferimento e non viene più mantenuta, per non avere due sorgenti della stessa scena.

18 novembre 2026. 540×960, 100 fps, 00:00.000–00:09.230. Prova isolata: **nessun render video né esportazione**, solo fotogrammi statici. Voce, mix e tempi invariati; la V2 non è stata modificata.

## Cosa cambia rispetto alla V2

Logo estruso, dissoluzione in particelle, sfondo e camera restano quelli della V2 (`../claude-code-s1-motion-v2/particle-opening.tsx`, importato). Cambia la tipografia:

- Il testo è fatto di **blocchi** (una parola o un gruppo), ciascuno legato a un cue di `words.json`; «Claude» e «Code» sono blocchi distinti. Nessuna animazione per lettera.
- **Reveal a maschera** (tecnica robusta di `kinetic-typography`): il blocco sale da sotto la propria linea di base e esce verso l'alto, con stagger di 40 ms nelle uscite.
- **Gerarchia**: titolo 70 px; domanda 50 px; «migliore» e «persone?» in corsivo serif color rame con una spinta del 3 %; **«Dipende»** diventa una parola eroe da 76 px che entra mentre il logo si dissolve. Il resto della risposta, «da cosa devi farci.», sta come caption nella zona inferiore (y 746).
- Easing e durate: curva (0.2, 0, 0, 1), 300 ms (360 ms per la parola eroe), da `motion-design`. Il confronto con `animation-principles` resta aperto.
- Tutto è funzione pura del tempo locale: nessun clock indipendente, nessun GSAP, nessuna animazione CSS temporale.

| Blocco | Cue | Parola |
|---|---|---|
| Claude | 00:00.120 | P001 |
| Code | 00:00.310 | P002 |
| È · davvero | 00:00.650 · 00:00.830 | P003 · P004 |
| la · **migliore** · IA? | 00:01.130 · 00:01.290 · 00:01.570 | P005 · P006 · P007-P008 |
| **Dipende** | 00:03.590 | P011 |
| da cosa · devi · farci. | 00:03.970 · 00:04.170 · 00:04.390 | P012 · P013 · P014 |
| Perché interessa · a tante · **persone?** | 00:05.550 · 00:06.290 · 00:06.630 | P019 · P022 · P023 |

Il mapping completo, con uscite e note, è in `cue-map.json`. Il testo a schermo riassume il concetto pronunciato («la» per «una», «IA» per «intelligenza artificiale», «interessa» per «interessante»); le note di ogni scarto sono nel file.

## Come vederla

Fotogrammi: `contact-sheet.png` e `stills/frame-<ms>.png` (0,30 · 0,90 · 1,40 · 2,00 · 3,30 · 3,70 · 4,50 · 6,00 · 7,00 s). Per scorrere la scena con la voce, in Remotion Studio (anteprima locale, nessun file scritto):

```powershell
npx remotion studio produzione/claude-code-s1-motion-v3/index.tsx
```

## Verifiche eseguite

- Remotion `still` con il Chrome di sistema e WebGL: tutti i fotogrammi si generano e il logo 3D compare.
- Render riproducibile: lo stesso fotogramma (2,00 s) prodotto due volte è identico byte per byte.
- `controllo-motion/verifica.py` su `scheda.json`: codice 0, 14 cue stimati, 14 eventi, **0 errori, 0 avvisi**. Le aree dei testi non sono dichiarate (`text_blocks_with_box: 0`), quindi collisioni e aree sicure **non** sono controllate dallo script.
- Ispezione visiva dei fotogrammi: un primo giro mostrava la gamba del logo che toccava «davvero» a 3,30 s e i resti del logo che sfioravano «Dipende» a 4,50 s. Righe spostate (domanda a y 548 e 608, parola eroe a y 556) e fotogrammi rigenerati. Un secondo giro ha trovato piccoli trattini sotto le righe a 6,00 e 7,00 s (punte dei blocchi non ancora entrati che sporgevano dalla maschera): ora i blocchi sono nascosti fuori dalla loro finestra di vita e la corsa della maschera è 125 %.

## Non verificato

Ascolto e sincronismo con la voce, fluidità del movimento (i fotogrammi fissi non lo mostrano), leggibilità su un telefono reale, e ogni istante diverso dai 9 fotogrammi campionati. I tempi dei cue sono **stimati**. Il montaggio può spostare la caption «da cosa devi farci.» in base alle proprie regole. Nessuna approvazione per render o esportazione: serve lo storyboard completo e il consenso di William (`revisione-prima-export.md`).
