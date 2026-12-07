# Collaudo della pipeline V2

## Ciclo economico

Estratto della fase di espansione, 00:17.400–00:23.000 sulla timeline. La base usa la scena HyperFrames esistente. La variante è una prova HTML di tre settori con colori distinti, ispirata all'organizzazione in stazioni di [Assembly-Line Diagram](../repertorio-lemo-opuscar/sorgenti/styles/assembly-line-diagram/STYLE.md), Lemo-Opuscar di Lemomo. Grafica, palette e layout sono originali. La prova usa caratteri di sistema e nessun asset della demo. I settori sono aspetti dell'espansione e il loro ordine segue il racconto.

Da PowerShell, nella cartella del progetto, avvia `python -m http.server 8135 --bind 127.0.0.1`. In Chrome apri [anteprima e storyboard del ciclo economico](http://127.0.0.1:8135/produzione/collaudo-pipeline/ciclo-economico.html). Il server locale serve i moduli JavaScript e la composizione base.

| Movimento | Cue stimato in composizione | Durata animazione | Motivazione |
| --- | --- | --- | --- |
| Freefield f3d32ce, `wipe` | W03 · «producono», 00:17.950 | 460 ms | Porta l'occhio al primo aspetto nominato. |
| Freefield f3d32ce, `wipe` | W07 · «investimenti», 00:19.490 | 450 ms | Evidenzia il secondo aspetto preservando il primo. |
| Freefield f3d32ce, `wipe` | W14 · «l'occupazione», 00:22.170 | 410 ms | Completa la sequenza sul terzo aspetto nominato. |

Voce condivisa: `videos/ciclo-economico-hyperframes/assets/voce.wav`, SHA-256 identico a `public/registrazione-william-ciclo-90.wav`. La timeline HyperFrames inserisce la voce a 00:01.000. I tempi della tabella nell'anteprima derivano dall'ASR con questo offset e sono da confermare all'ascolto. Confronto orientato alla leggibilità e alla comprensione. L'approvazione del video e del progetto rimane a William.

## Claude Code

[Apertura e storyboard](http://127.0.0.1:8135/produzione/collaudo-pipeline/claude-code.html), 00:00.000–00:10.400. Il riferimento A è la versione HyperFrames con avvicinamento. La variante B lascia la cornice ferma e applica `match-scale` di Freefield f3d32ce ai blocchi del titolo, della domanda e della risposta. Stessa registrazione dell’apertura, sottotitoli condivisi tra A e B, grafica HTML/CSS originale.

| Elemento | Inizio cue stimato | Durata animazione |
| --- | --- | --- |
| Claude | 00:00.690 | 340 ms |
| Code | 00:01.210 | 310 ms |
| È davvero | 00:01.550 | 260 ms |
| Il migliore? | 00:02.190 | 370 ms |
| Dipende dal compito | 00:04.490 | 410 ms |

La lettura del movimento e la decisione sul riuso richiedono revisione con audio e giudizio editoriale. Tutti i tempi ASR sono stime.

## Ascolto audio

Apri [Ascolto A/B](audio.html) in Chrome. I due confronti usano i primi 12 secondi di Registrazione in corso.m4a, prima con la registrazione di partenza e poi con rumore rosa aggiunto. I report di DeepFilterNet misurano durata, livelli e allineamento. La scelta del trattato richiede un ascolto dedicato.

## Verifica in Chrome

Viewport mobile 390 × 844, nessuno scorrimento orizzontale e nessuna eccezione JavaScript. Verificati caricamento delle due composizioni base, metadati della voce e visualizzazione della variante B. Il browser è stato eseguito con audio silenziato per il controllo automatizzato: il confronto verifica l'avanzamento della timeline audio e lo stato della grafica, con revisione all'ascolto da completare.

| Estratto | Confronto riproduzione / ricerca | Fotogramma esaminato | Osservazione |
| --- | --- | --- | --- |
| Ciclo economico | 00:19.602 · clip del secondo settore identica | [00:19.730](ciclo-economico-chrome.png) | Titolo e tre settori visibili a 390 px, con investimenti in evidenza. |
| Claude Code | 00:02.292 · scala e opacità della domanda identiche | [00:02.430](claude-code-chrome.png) | Nome su due righe e domanda in un blocco inferiore, senza tagli laterali. |

Controlli pendenti: verifica manuale del tempo del parlato, chiarezza e ritmo sull'intero estratto, confronto sonoro a immagine fissa e decisione editoriale. I fotogrammi sono acquisizioni statiche di anteprima.
