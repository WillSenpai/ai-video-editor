# Repertorio di motion design

Una tavolozza di possibilità, non una scaletta obbligatoria. Prima scegliere significato e inquadratura, poi la tecnica. Usare HyperFrames per composizioni video e timeline GSAP compatibili con il suo rendering; non assumere che interazioni web, Lottie o WebGL funzionino nel render senza prova locale.

| Tecnica | Quando può servire | Esempio e attenzione |
|---|---|---|
| Tipografia cinetica | Enfasi su contrasto o definizione | Una parola cambia peso quando cambia il significato; testo leggibile prima che scompaia. |
| Maschera e reveal | Scoprire progressivamente | Una superficie rivela un contesto nascosto; evitare di tagliare sottotitoli. |
| Trasformazione di forma | Collegare due concetti | Una scatola diventa un edificio; mantenere chiaro cosa rappresenta. |
| Match cut visivo | Unire scene con forma o posizione | Un cerchio diventa una moneta; non introdurre un rapporto causale inesistente. |
| Composizione modulare | Mostrare relazioni | Elementi si aggregano o separano; non ripetere sempre la stessa griglia. |
| Cambio di scala | Spostare attenzione dal generale al dettaglio | Entrare in un documento per leggere una singola decisione; evitare zoom gratuiti. |
| Parallasse 2D | Creare profondità | Piani illustrati scorrono a velocità diverse; verificare bordi e leggibilità. |
| Camera virtuale | Seguire un percorso narrativo | Una panoramica attraversa un mercato illustrato; mantenere fluidità e punto d'interesse. |
| Disegno di percorso | Spiegare un processo | Una traccia segue una consegna; non simulare dati reali. |
| Grafico animato | Mostrare dati o tendenze quando pertinenti | Una curva si costruisce con etichette; distinguere valori reali e illustrazione. |
| Taglio, wipe, dissolvenza | Indicare una relazione o svolta | Una forma passa tra due scene; scegliere durata per il parlato, non per automatismo. |
| Sovrapposizione e profondità | Mostrare contesto e dettaglio | Primo piano e sfondo si separano; non competere con i sottotitoli. |
| Illustrazione articolata | Rendere tangibile un processo | Macchinari o oggetti cambiano funzione; usare risorse originali. |
| Personaggio illustrato | Aggiungere punto di vista | Avatar reagisce a un evento; facoltativo, senza inventare somiglianza. |
| Ambiente e oggetti 3D | Spiegare spazio o volume | Camera attraversa oggetti economici stilizzati; testare carico, luci e coerenza. |
| Particelle controllate | Rappresentare flussi | Oggetti convergono verso una destinazione; evitare rumore e casualità non riproducibile. |
| Lottie/SVG | Animare illustrazioni vettoriali | Un'icona articolata racconta un passaggio; verificare compatibilità e licenza. |
| Texture e compositing | Creare atmosfera | Collage leggero con materiali originali; non sacrificare contrasto. |

## Qualità del movimento

Usare anticipazione, accelerazione e decelerazione, tempi sfalsati, continuità e arresti intenzionali quando appropriato. Variare durata e intensità secondo contenuto, non una ricetta fissa. Registrare nel progetto i punti di sincronizzazione e controllarli sulla voce. In HyperFrames ogni stato deve essere riproducibile al tempo richiesto; evitare animazioni dipendenti da scroll, orologio o casualità non controllata. Collaudare ogni tecnica nuova con un breve render prima di adottarla.

## Tecniche in prova V2

Rivelazione tipografica, propagazione di una modifica e trasformazione fra stati sono tecniche candidate. Consulta produzione/motion-system per il prototipo. Scegliere geometria, tempi e curve in base all'azione narrativa e alla caption. Registrare l'esito prima di promuovere una tecnica al repertorio stabile.

## Cataloghi integrati da AI Editing.zip

- Skill [montaggio-video-3d](../.agents/skills/montaggio-video-3d/SKILL.md): metodo della camera 3D con null e keyframe sovrapposti (tutorial «The ONLY Video You NEED About (3D CAMERA) In After Effects»), con modulo Three.js ed esempio HyperFrames provati.
- [Preset motion](preset-motion/README.md), libreria dei preset riutilizzabili (cartella autosufficiente per preset, con manifest, esempio provato e anteprime). Preset: [smaterializzazione del logo 3D](preset-motion/smaterializzazione-logo-3d/README.md), e per i testi [particelle con wipe](preset-motion/testo-particelle-wipe/README.md), [scorrimento con sfocatura](preset-motion/testo-scorrimento-sfocatura/README.md), [casella adattiva](preset-motion/testo-casella-adattiva/README.md), [burst pop](preset-motion/testo-burst-pop/README.md).
- [Freefield, catalogo completo](repertorio-motion-freefield/CATALOGO.md), [indice JSON](repertorio-motion-freefield/catalogo.json), [ricette](repertorio-motion-freefield/RICETTE.md). Snapshot `f3d32ce2e3128c58bb2fe38c8942edf87cdb2e4c`. Le 77 opzioni eseguibili comprendono camere, look, correzioni ed effetti locali. Quattro transizioni sono disponibili a parte. Le altre voci conservano le informazioni del preset, incluse quelle per funzioni generative esterne.
- [Lemo-Opuscar, catalogo completo](repertorio-lemo-opuscar/CATALOGO.md), [indice JSON](repertorio-lemo-opuscar/catalogo.json), [guida e licenze](repertorio-lemo-opuscar/LEGGIMI.md). Snapshot `3a7132b996be0241c1ea0ab180d519f06e6f10b6`. Scegliere la scheda coerente con il brief, poi leggere STYLE, DEMO e i crediti. Verificare dipendenze, risorse e condizioni specifiche di codice, font, asset e marchi prima di adattare singoli elementi al formato verticale e al motore scelto.

Per ogni scelta riportare nella scheda scena ID, commit, intervallo, cue della registrazione e motivo. Per una ricetta Freefield verificare l'ID con `hasRecipe`. Campionare `sampleMotion` o `sampleTransition` usando [timeline.mjs](repertorio-motion-freefield/timeline.mjs). In HyperFrames passare a `progressAt` il tempo della composizione e i limiti del cue in secondi. In Remotion usare `progressAtFrame(frame, fps, start, end)` con il frame locale alla stessa composizione dei cue. Per camera o transizioni applicare i risultati a gruppi separati, mantenere le caption su un piano leggibile e verificare il comportamento a velocità normale e dopo un salto diretto al cue.

I cataloghi sono disponibili per tutte le produzioni. Verificare le singole tecniche sulla scena e nel confronto tra temi previsto dalla V2. Usare anteprime HTML prima dell'approvazione. L'esportazione segue [revisione-prima-export.md](flusso-produzione/revisione-prima-export.md).
