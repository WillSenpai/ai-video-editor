# Piano: scelta automatica della musica (08/12/2026)

Decisioni di William, 08/12/2026:
- **Un brano per ogni parte del video.** Il sistema divide il video in parti dove il copione cambia argomento e sceglie il brano in autonomia (punto 4).
- **Si parte dalla ricerca per somiglianza:** un catalogo locale di brani analizzati, interrogato a partire dai brani di riferimento di William.
- **Nessuna versione senza musica per TikTok.**

Il piano tiene conto delle falle trovate facendo l'avvocato del diavolo (08/12). Principio: il calcolo serve a togliere lavoro noioso (cercare, scartare, tagliare, regolare il volume), il giudizio resta a William e ai suoi riferimenti.

## Fasi

### 1. Catalogo e somiglianza (costruito l'08/12/2026)
- Il catalogo è l'**archivio audio esistente**: schede di tipo `music` in `archivio/schede`, originali in `archivio/originali`. Non c'è un secondo catalogo.
- `scarica_musica.py scarica` importa da solo ogni brano scaricato: licenza `youtube-free-credit`, credito e link come prova.
- Impronte CLAP (`laion/clap-htsat-unfused`, su CPU; `larger_clap_music` con transformers 5.23 dà vettori di testo tutti uguali): finestre di 10 s ogni 5 s più la media, in `archivio/impronte/<sha256>.npz`. Si calcolano una volta per brano, la seconda volta si leggono dalla cache.
- Comandi (`audio.py`, Python di uv):
  - `musica-analizza`: calcola le impronte dei brani nuovi;
  - `simili <assetId|titolo|file> [--da s --a s]`: il punteggio è la finestra più vicina, perché per una parte del video serve un tratto del brano;
  - `cerca-musica "frase"`: CLAP capisce l'inglese, quindi le parole italiane comuni vengono tradotte (DIZIONARIO in `audiosys/somiglianza.py`).
- Codice in `audiosys/somiglianza.py`. Test con impronta finta (`AUDIOSYS_EMBEDDER=stub`).

### 2. Canali fidati e crescita del catalogo (costruito l'08/12/2026)
- Comandi: `scarica_musica.py esplora <canale> --max N` legge il canale, filtra per durata (1-8 min), titoli esclusi e parole chiave e scarica i brani migliori; `scarica_musica.py importa <cartella>` reimporta quelli già scaricati. I brani vanno in `musica/catalogo/<canale>/`.
- `config/canali-musica.json`: canali da cui cercare per primi (Infraction, MOKKA (https://www.youtube.com/@MokkaMusic), Kevin MacLeod, i migliori di BreakingCopyright), con il modello di credito di ciascuno.
- Si risale sempre all'artista originale, perché i canali che ricaricano brani altrui vanno evitati.
- Partendo da un riferimento, il sistema scarica i brani dello stesso canale e delle sue playlist, li analizza e li ordina per somiglianza.
- Nel catalogo si annota l'esito della pubblicazione (reclamo, audio silenziato, tutto ok). Un brano con problemi scende in classifica.

### 3. Filtri contro gli errori evidenti (non servono a ordinare)
- Scartano un brano se:
  - ha voce cantata (separatore di tracce, per esempio Demucs);
  - è troppo corto per la parte;
  - copre la voce in modo estremo (energia del brano contro quella della voce di William, nella banda del parlato).
- Nessun brano viene promosso perché ha i «numeri giusti».

### 4. Divisione in parti e scelta del brano (criterio deciso da William, costruito l'08/12/2026)
- **Il brano cambia quando il copione cambia argomento**, per riprendere l'attenzione (William). Tutto in automatico: `audiosys/parti.py`, regole in `config/parti-musica.json`, comando `audio.py parti --voce --parole [--momenti] --riferimento <brano> --out dati/parti-musica.json`.
- **Dove:** ogni confine tra due frasi riceve un punteggio dato da quattro segnali:
  - **cambio di argomento:** distanza semantica fra i 12 s di testo prima e dopo, modello multilingue `paraphrase-multilingual-MiniLM-L12-v2` su CPU;
  - **pausa voluta:** la voce montata ha pause corte, quindi la pausa vale solo come punto in più;
  - **ripartenza della voce:** energia e intonazione salgono dopo il confine;
  - **frase gancio:** «Ma», «Ecco», «Cioè», «Facci caso», «Ora», una domanda.
- **Limiti:**
  - parti da 15 a 45 s;
  - al massimo una parte ogni 30 s e 4 in tutto;
  - niente cambi negli ultimi 8 s;
  - niente cambi a meno di 4 s da una spinta, salvo coincidere con il suo inizio: lì il brano nuovo fa da spinta.

  Una parte oltre 45 s si spezza nel suo punto migliore anche sotto soglia, perché lo stesso tema detto a lungo stanca comunque.
- **Quale brano:** somiglianza CLAP col riferimento del video, sul tratto che copre la parte senza loop. Poi:
  - il brano deve essere diverso dal precedente (somiglianza < 0,93);
  - l'energia deve andare nel verso della parte (su se c'è il climax o ci sono più spinte, giù se la parte è calma);
  - si preferisce il crescendo sul climax e si scartano i tratti che entrano quasi muti;
  - contano lo storico dei giudizi e la penalità se il brano è stato usato negli ultimi 3 video (`usage` delle schede).

  Per ogni parte escono i primi 3 brani con il motivo.
- **Passaggio:**
  - il brano nuovo entra sul suo primo battito;
  - il vecchio sfuma in 0,4 s, oppure si ferma secco se la pausa è ≥ 0,8 s.

  Ogni brano è un clip separato nella corsia musica con il proprio `data-automation`.
- **Miglioramento:**
  - `cambio-mancato` abbassa `sogliaCambio`, `cambio-sbagliato` la alza, `troppi-cambi` allunga `parteMinS` (passo 10%, storico P00x annullabile);
  - `audio.py confronta-parti` legge dove William ha spostato i clip di musica nello Studio.
- **Prova sul reel iPhone:** cambi a 69,4 s («LA PRIMA:», contro il 1:07 scelto a mano), a 96,7 s («Apple questo lo sa benissimo», il cambio di argomento più forte) e a 117,3 s.
  - A 45 s il tema non cambia, cambia la scena (il carrello): qui il sistema e la scelta a mano divergono.
  - Prova d'ascolto: `iphone-rate-video/audio/musica/prova-cambi-brano.mp3` (80-120 s).

### 5. Montaggio automatico
- Il brano si taglia sui cambi di sezione, non sulle singole battute, che con la musica orchestrale o ambient vengono rilevate male.
- Dove il sistema non è sicuro, usa una dissolvenza e lo segnala.
- Il volume è una **curva nel tempo** (`audiosys/momenti.py`, regole in `config/momenti-musica.json`, costruito l'08/12/2026):
  - **Sotto la voce:** il brano sta `distanzaVoceDb` (18 dB) sotto la voce **nella banda del parlato (1-4 kHz)**, misurata per ogni brano (`livello_base`).
  - **Respiro:** nelle pause di almeno 0,4 s la musica sale di 3,5 dB.
  - **Parti senza voce:** sale di 9 dB (inserti, chiusura, pause lunghe).
  - **Spinta:** sui momenti importanti la musica sale **al massimo di +3 dB sotto la voce** (decisione di William), con una salita di 3 s.
  - **Climax:** spinta più un «vuoto» di 0,7 s prima della frase, a -14 dB.
  - **Prima il brano, poi il volume:** si sceglie il tratto del brano in modo che il suo crescendo cada sul climax.
  - Il controllo finale -14 ± 1 LUFS / -1 dBTP non cambia.
- **Momenti riconosciuti in automatico, senza intervento di William:** per ogni frase della voce montata si misurano energia, intonazione (pyin) e velocità come z-score rispetto al video. Una frase diventa spinta se energia e intonazione sono entrambe sopra 1 deviazione standard, oppure se apre un capitolo dopo una pausa. Il climax è la frase più forte dell'ultimo terzo. Al massimo una spinta ogni 20 s, nessuna nei primi 3 s.
  - Comando: `audio.py momenti --voce <voce> --parole <json> --capitoli ... --out dati/momenti-musica.json`.
  - Nella timeline la curva va nel `data-automation` del clip della musica (`momenti.automazione`).
- Clip separati nella timeline, uno per parte, con i crediti in `dati/descrizione-fonti.md`.

### 6. Verifica e apprendimento
- Prima del render William riceve un confronto di al massimo un minuto, con i passaggi tra i brani sotto la sua voce.
- Nuova categoria «musica» nel registro degli errori audio. Il profilo dei gusti di William è scritto in parole: lui può leggerlo e correggerlo.
- Regola di varietà: lo stesso brano non torna prima di N video.
- **Miglioramento automatico (costruito l'08/12/2026):**
  - **Categoria `musica` nel registro degli errori:** spinta-mancata, spinta-sbagliata, troppo-alta, troppo-bassa, vuoto-fuori-posto, brano-sbagliato, passaggio-brusco.
  - **Le regole si correggono da sole:** ogni errore musicale con contesto (z-score della frase, dB) sposta le soglie in `config/momenti-musica.json`. Il passo massimo è il 10% per regola e per progetto, sempre dentro min/max, e ogni modifica finisce nello storico (`audio.py regole-musica`, `--annulla R00x`).
  - **Correzioni implicite dallo Studio:** `audio.py confronta-studio` confronta la curva generata con il `data-automation` che William ha lasciato. Spinte tolte o aggiunte e spostamenti di volume diventano errori trovati dallo «studio».
  - **Alt:** come per i suoni, lo stesso errore musicale in 2 progetti fa nascere un alt.
  - **Brani:** `audio.py suono <assetId> approvato|bocciato|mai` vale anche per i brani; la somiglianza li fa salire o li esclude.
  - **Visibilità:** `andamento` mostra gli errori di musica e le spinte corrette nello Studio; `chiudi-progetto` elenca le regole cambiate.

## Profilo iniziale dei gusti (dalle scelte del 07/12/2026, reel iPhone)
- Video che svela una «trappola» commerciale, tono informativo con ironia:
  - apertura cupa e curiosa da Halloween, orchestrale («Halloween Cinematic», Infraction);
  - indagine con circo inquietante, cioè un contrasto ironico («Creepy», Bensound);
  - tensione finale cupa («Dark Fog», MacLeod).

## Falle note e come sono coperte
| Falla | Copertura |
|---|---|
| Le indicazioni automatiche tendono al cliché | Brani di riferimento al posto degli aggettivi, più un'alternativa di contrasto |
| Le misure non dicono se un brano è giusto | Le misure servono solo come filtri; l'ordine lo danno la somiglianza e le scelte passate |
| Molto rumore nella ricerca su YouTube | Canali fidati, artista originale, esito della pubblicazione |
| Battute rilevate male nella musica orchestrale | Tagli sulle sezioni, con dissolvenze segnalate |
| Un volume fisso non va bene per tutti i brani | Livello calcolato sulla voce |
| Pochi dati e rischio di video tutti uguali | Profilo leggibile e regola di varietà |
| Il testo non è la voce | Analisi della voce registrata |
| Troppi ascolti per William | Un confronto breve |
