# Ricerca e valutazione delle risorse motion

13 novembre 2026. La ricerca confronta descrizioni e documentazione pubblica; non certifica sicurezza, qualità o integrazione delle risorse. Selezione per approfondimento, non installazione. Non eseguire script di repository senza verificarli.

| Risorsa | Valutazione e dipendenze |
|---|---|
| [GSAP Skills](https://github.com/greensock/gsap-skills) | Priorità alta: core, timeline e performance sono direttamente pertinenti a HyperFrames, che usa GSAP. ScrollTrigger e interazioni web non sono automaticamente utili per il video. Licenza del repository MIT; verificare separatamente eventuali componenti e licenze runtime. |
| [LottieFiles Motion Design](https://github.com/LottieFiles/motion-design-skill) | Priorità alta: principi di timing, easing e coreografia applicabili oltre l'interfaccia. MIT; non implica che tutte le animazioni Lottie siano già compatibili con il progetto. |
| [Three.js Skills](https://github.com/CloudAI-X/threejs-skills) | Facoltativa per scene 3D; richiede strumenti e collaudo WebGL/render deterministico, prestazioni e asset. Repository MIT. Non introdurre 3D solo perché disponibile. |
| [Design DNA](https://github.com/zanwei/design-dna) | Utile per analisi sistematica di immagini e interfacce; adattare le conclusioni a video e creare un'identità originale. I suoi script di misurazione hanno dipendenze Node separate. |
| [Genjutsu](https://github.com/AThevon/genjutsu) | Fonte di idee per direzione e interazioni; principale destinazione Claude e UI. Il progetto avverte che installare soltanto il repository può escludere moduli: non adottare senza verificare compatibilità Codex, dipendenze e istruzioni. |
| [HyperFrames Animation](https://www.skills.sh/jakeschincariol/video-production-skills/hyperframes-animation) | Candidato per ampliare repertorio di scene, transizioni e tecniche, complementare alla skill HyperFrames già presente. Verificare versione e riferimenti prima dell'uso. |
| [HyperFrames Video Beats](https://www.skills.sh/nateherkai/hyperframes-video-pipeline/hyperframes-video-beats) | Candidato per progettare interventi grafici sul parlato; orientato anche a video con persona in camera, quindi adattare al formato effettivo. |

`find-skills` è stato consultato e la ricerca del catalogo ha individuato questi candidati. Nessuna nuova skill è stata installata; HyperFrames e Remotion risultano già disponibili nel progetto/ambiente. Prima di un'installazione verificare contenuto completo, provenienza, compatibilità, licenze, conflitti e modifiche. Le risorse per UI non vanno considerate equivalenti a istruzioni di produzione video.

## Nuovi riferimenti TikTok: stato

### Approfondimento del 13 novembre 2026

I file completi sono stati esaminati con un campionamento visivo regolare di **un fotogramma al secondo per tutta la durata** (57, 50 e 64 immagini, rispettivamente); le tavole di contatto sono in `riferimenti/revisione-1fps/`. Questa è un'analisi dell'intera durata, non la visione di ogni singolo fotogramma: eventi più rapidi di un secondo possono sfuggire. Il parlato completo è stato elaborato localmente con faster-whisper small, lingua rilevata inglese; le trascrizioni con tempi e parole sono in `trascrizioni-riferimenti/riferimento-1.json` (viralex), `riferimento-2.json` (mr..unionn), `riferimento-3.json` (kevinqvd). Sono automatiche e non verificate all'ascolto; ad esempio possono alterare nomi di prodotti o tralasciare parole.

La traccia audio completa di ciascun file è stata decodificata e misurata: viralex −10,9 LUFS, picco vero −0,4 dBFS; mr..unionn −14,3 LUFS, −0,3 dBFS; kevinqvd −15,9 LUFS, +1,7 dBFS. Questi sono valori del mix, non descrivono musica, effetti o qualità della voce. Non è stato effettuato un ascolto umano né una verifica della sincronizzazione.

**Tentativi di analisi audiovisiva:** Gemini 3.7 Flash e 3.8 Flash hanno restituito HTTP 503 per sovraccarico; 3.5 Flash Lite ha restituito lo stesso errore su una prova. Gemini 2.5 Flash ha restituito HTTP 404 per l'account. Il 3.1 Flash Lite non supporta la modalità video agentica usata da watch, ma una chiamata diretta al medesimo modello con l'audio estratto, senza modalità agentica, ha ottenuto risposta per tutti e tre i file. Nessuna configurazione permanente è stata modificata. I tentativi watch riportano l'eliminazione dei file caricati su Google; nella chiamata diretta l'audio era incluso nella richiesta, non caricato nella Files API. Il modello ha elaborato audio, non immagini: qualunque sua affermazione sui contenuti visivi non è prova visiva. Il 503 di watch rimane irrisolto.

### Osservazioni per l'intera durata campionata

- **viralex, 57,2 s:** 00:00–00:05 apertura marrone/arancio con riquadro e avatar; 00:06–00:13 fondo chiaro, testi progressivi, finestre di codice e pose diverse; 00:14–00:25 passaggi numerati e schermate; 00:26–00:43 sequenze di riquadri, etichette e checklist; 00:44–00:57 schema, indicazioni finali e invito all'azione. Il passaggio a punti visto in altri fotogrammi è troppo rapido per dedurne la durata da questo campionamento. L'ASR descrive uno strumento di analisi dei reel: verificare i nomi propri prima di riusarli.
- **mr..unionn, 49,6 s:** 00:00–00:04 titolo e miniature che si compongono su fondo avorio; 00:05–00:14 finestra scura, esempio illustrato e codice; 00:15–00:25 miniature e scene illustrate diverse; 00:26–00:33 schermata di montaggio e sovrapposizioni; 00:34–00:42 contatori e insieme di miniature; 00:43–00:49 invito finale. Il parlato automatico segue questa struttura generale, ma la precisione parola per parola è da riascoltare.
- **kevinqvd, 64,0 s:** 00:00–00:07 confronto affiancato fra riprese; 00:08–00:26 persona reale, titoli e composizioni dimostrative; 00:27–00:40 schermate e operazioni; 00:41–00:54 alternanza tra riprese e interfacce; 00:55–01:04 esempi e chiusura. L'ASR riconosce una spiegazione di strumenti e procedura: confrontare i nomi con le schermate e ascoltare prima di citarli.

**Applicazione alla guida:** alternare composizioni e scale in funzione dei concetti, usare testo e miniature quando chiariscono, e scegliere personaggio, riprese o finestre solo se servono. I riferimenti mostrano approcci differenti; nessuno impone una formula unica.

Primo passaggio: i tre video sono stati scaricati tramite l'estensione già presente in Chrome. `watch` ha caricato i file pubblici su Gemini, che ha risposto HTTP 503; il report dichiara la cancellazione dei file caricati dopo la risposta. La prima analisi locale usava 12 fotogrammi per mr..unionn, 11 per viralex.aii e 12 per kevinqvd; la copertura era disomogenea. L'approfondimento riportato sopra amplia il campionamento e aggiunge le trascrizioni automatiche.

- [mr..unionn](https://www.tiktok.com/@mr..unionn/video/7705296685081316629): tra circa 00:04 e 00:45, fondo caldo molto chiaro, nero e arancio, combinazione di caratteri marcati e corsivi, miniature in ventaglio, schermate e riquadri illustrati; un piccolo personaggio ricorrente compare in più scene. I fotogrammi mostrano composizioni diverse, non dimostrano da soli la traiettoria delle animazioni.
- [viralex.aii](https://www.tiktok.com/@viralex.aii/video/7705871110277025056): apertura con fondo marrone/arancio, figura illustrata e riquadro; attorno a 00:06 e 00:44 compaiono successioni di griglie a punti, seguite da fondo chiaro, brevi testi e pose differenti del personaggio. I campioni suggeriscono un passaggio a punti; durata e dinamica precise non sono state misurate.
- [kevinqvd](https://www.tiktok.com/@kevinqvd/video/7706644044352359693): apertura con due riprese affiancate e titolo misto sans/serif; nei campioni successivi si alternano persona reale, schermate e testi su fondi chiari o scuri. I fotogrammi non permettono di stabilire montaggio esatto o rapporto tra suono e immagini.

La guida usa queste osservazioni come spunti, non come istruzioni da copiare. Le quattro fonti precedenti sono documentate in [stile.md](flusso-produzione/stile.md). Per i download futuri usare Chrome, secondo la preferenza di William; non estrarre cookie del browser senza sua richiesta esplicita.
