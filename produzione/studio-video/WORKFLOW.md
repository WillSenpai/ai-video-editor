# Workflow video: dall'idea all'export

Versione 1, 09/12/2026. È il manuale unico del flusso: ogni video passa da queste nove fasi, nell'ordine.
William decide in tre punti (script, revisione, export); tutto il resto lo faccio io e lo verifico prima di passarglielo.
Sostituisce `produzione/flusso-produzione/` (COME-USARE, pipeline-video-v2), che resta solo come storico.

**Pagina da telefono:** «Studio video», https://claude.ai/artifact/RsbnDh3xJNLPp8J7krdrFa (privata di William).
Sorgente `studio-video/pagina/index.html`, slug `c96bf336-8bd9-47ee-b5da-11d29d869bc1`.

## Mappa

| # | Fase | Chi | Entra | Esce | Strumenti |
|---|---|---|---|---|---|
| 1 | Idea | William | pagina, scheda Idea | `progetti/<pid>` nel db | pagina |
| 2 | Script | io → **William approva** | idea | `script.md`, scheda Script | skill `copywriting-vocal-delivery`, `copywriting`, manuale Ariele |
| 3 | Voce | io | script approvato | `voce/voce-montata.wav` + parole | `voce_studio.py` (Voice Studio, «Voce Video») |
| 4 | Caption | io | voce montata | `dati/caption.json` | `prepara_caption.py` |
| 5 | Visivi | io | voce + caption | progetto `hf/` | skill `hyperframes`, `motion-knowledge-system` |
| 6 | Audio | io | timeline | musica + effetti su tracce separate | skill `audio-production`, `audio.cmd` |
| 7 | Revisione | io → **William approva** | anteprima | fotogrammi chiave + voce nella pagina | `revisione.py` |
| 8 | Export | io, dopo l'ok | revisione approvata | MP4 verificato | `npm run render`, `verifica-render.mjs` |
| 9 | Chiusura | io | MP4 | descrizione, registri, pulizia | `audio.cmd chiudi-progetto` |

Il db della pagina (collezioni `progetti` e `note`) è la fonte delle decisioni di William; la cartella del video è la fonte del lavoro.
A ogni fase aggiorno `fase` nel documento del progetto e `video.json` nella cartella.

## Il db della pagina

- `progetti/<pid>`: `titolo`, `fase` (`idea` · `script` · `voce` · `montaggio` · `revisione` · `export` · `pubblicato`), `creato`, `aggiornato` (ms),
  `idea` {testo, pubblico, durata, tono, fonti, stile, note},
  `script` {versione, testo, durata_stimata, parole, fonti:[{titolo,url}], stato, nota_william},
  `revisione` {versione, durata, voce, fotogrammi:[{id,t,scena,img,didascalia}], stato, nota_william}.
  `stato`: `da-leggere`/`da-guardare` → William mette `approvato` o `modifiche` (con nota).
- `note/<id>`: `progetto`, `fase`, `rif` (fotogramma o tipo), `testo`, `creato`, `stato` (`nuova` → io metto `fatta`), `risposta` (la mia, breve).
- Leggere: `db_list progetti`, `db_list note` (filtro per `progetto`). Scrivere: `db_write` `merge` con `ifVersion` dalla lettura.
- Immagini e audio non stanno nel db: sono file della pagina in `v/<pid>/` (`publish_files`, modo patch, con `base_version` da `get_artifact`).
- Quando William dice «ho scritto l'idea» / «ho messo le note», o all'inizio di ogni sessione su un video, leggo prima il db.

## 1. Idea

William compila la scheda Idea. Poi:
1. `python produzione/studio-video/nuovo_video.py <pid> "<titolo>"` → `produzione/<pid>/` dal modello (`studio-video/modello`).
2. Copio l'idea in `idea.md`. Se manca qualcosa di decisivo (per esempio il dato centrale) lo chiedo con una nota nella pagina, non in chat.

## 2. Script

- **Durata minima 2 minuti** (regola di William, 09/12/2026): calcola le parole con il ritmo dell'ultima voce montata (~194 parole/min il 09/12) e tieni margine, circa 420-460 parole.
- **Si scrive caricando sempre le skill** (regola di William, 09/12/2026): `/copywriting` (diagnosi, blocchi, controllo delle formule da AI) per la stesura, poi `/humanizer-zh` per la revisione (fatti, grado di certezza e attribuzioni invariati). Anche `copywriting-vocal-delivery` (modalità generazione). Struttura dei reel: `telegram-emoji-dl/studio-reference/MANUALE-COPY-REEL.md` (gancio-confronto, «Facci caso», «Cioè»); mai frasi di Ariele.
- **Lunghezza:** Ariele parla a ~210 parole/min, ma «Voce Video» via API misurava 137 parole/min a velocità 1,0 e 146 a 1,2 (prova del 09/12/2026, dopo voce_montaggio; la voce di Ergo fatta dall'interfaccia misurava ~188). Finché William non sceglie il ritmo, calcola `durata_stimata` con la velocità misurata sull'ultima voce generata (circa 140 parole per 60 s), non con quella di Ariele.
- Ogni fatto e numero ha una fonte verificata (ricerca web); le fonti vanno nella scheda Script e poi in `descrizione.md`.
- **Lo script nella pagina è esattamente il testo per Voice Studio** (regola di William, 09/12/2026): `script.testo` = contenuto di `voce/voce-studio.txt` carattere per carattere, solo testo: **solo gli accenti dell'ortografia normale** (è, perché, più…): niente accenti tonici aggiunti, che fanno sbagliare la pronuncia («dàvvero» → «zavvero»/«giavvero» in 6 seed su 6; regola di William del 09/12/2026), MAIUSCOLO per l'enfasi, numeri in lettere, blocchi separati da una riga vuota. **Nessuna parola tra parentesi quadre** (né tag di tono né `[PAUSA x]`, regola di William del 09/12/2026: `voce_studio.py` si ferma se ne trova). Mai una versione «pulita» diversa da quella che verrà inviata.
- Consegna: `voce/voce-studio.txt` + `script.md` (fonti e note di regia), poi `db_write` merge `script` con `testo` = voce-studio.txt, `stato: "da-leggere"`, `fase: "script"`. Ogni correzione di William cambia prima `voce-studio.txt`, poi lo stesso testo va nel db.
- Se William chiede modifiche: nuova `versione`, `stato: "da-leggere"`, la nota passa a `fatta` con la mia `risposta`.
- **Fermo qui finché lo script non è `approvato`.**

## 3. Voce (la genero io)

Da script approvato a voce montata, tutto in `produzione/<pid>/voce/`:
1. **Il testo che conta è quello nel db** (William può modificarlo direttamente nella pagina, pulsante «Modifica il testo», dal 09/12/2026: ogni salvataggio alza `script.versione` e mette `modificato_da: "William"` con una nota). Prima di generare leggo `script.testo` dal db e lo scrivo in `voce/voce-studio.txt` così com'è; se ci sono cifre o parole tra quadre glielo segnalo con una nota invece di correggere da solo. Regole del testo: niente parole tra quadre, solo gli accenti dell'ortografia normale, MAIUSCOLO sulle parole da enfatizzare, **numeri sempre in lettere**, blocchi ≤ 60 s separati da una riga vuota. Regole complete nella memoria `script-tag-vocali`.
2. `copione.txt` lo genera `voce_studio.py` da `voce-studio.txt` (stesso testo): non si scrive a mano.
3. `python produzione/sistema-audio/voce_studio.py produzione/<pid>/voce [--velocita 1.1]` (Python di uv), **in background** (`run_in_background`): ogni blocco richiede 30-90 s e un video intero supera il limite di 10 minuti. Si ferma subito se c'è una cifra o una parola tra parentesi quadre; scarta i pezzi di durata fuori scala (il motore a volte allunga una frase di 5 s a 28 s). Avvia il motore se serve, genera ogni blocco con «Voce Video» alla **massima qualità** (regola di William, 09/12/2026: 64 passi di diffusione invece dei 16 predefiniti dell'API, qualità audio «Originale» (32 bit in virgola mobile) per la generazione completa e «Per il montaggio» (24 bit) per i ritocchi di alcune parole o frasi (`--solo-blocchi`), filtro voce di Voice Studio «broadcast» che sistema la voce, e tutti gli altri controlli come negli screenshot di William del 09/12/2026 (elenco nella costante `QUALITA`); costante `QUALITA` nello script, non abbassarla per risparmiare tempo), trascrive, confronta parola per parola, rigenera con altri seed (default 3 tentativi), unisce, passa da `voce_montaggio.py`. Esce con 0 solo se tutto torna.
4. Leggo `rapporto-voce.md`: differenze rimaste, tag letti, durate fuori scala, parole al minuto. Una differenza può essere della trascrizione o della pronuncia: se torna uguale su più seed è quasi certamente pronuncia (prova A/B del 09/12: «dàvvero» con l'accento → «giavvero» in 3 seed su 3, «davvero» senza accento corretto). Se una differenza è reale, prima rigenero quel blocco con altri seed (`--solo-blocchi N --tentativi 6`). Se resta, **non cambio il testo approvato da solo**: scrivo a William una nota nella pagina con la parola, cosa si sente e la modifica che propongo; il testo cambia solo con il suo ok, nella pagina e in `voce-studio.txt` insieme.
   Prove del 09/12/2026 a qualità massima: circa 17 s di calcolo per ogni secondo di voce (un tentativo di un video da 60 s ≈ 17 minuti); la parola in MAIUSCOLO «PERFETTA» è uscita «perpetta» in 3 seed su 3, scritta in minuscolo era giusta al primo tentativo. Se una parola in maiuscolo o accentata torna sbagliata anche con più seed, proponi la modifica a William con una nota nella pagina; senza il suo ok il testo resta quello approvato.
5. Dopo la generazione il motore resta acceso e occupa la GPU: spegnerlo (chiudere il processo `python.exe` di `VoiceStudio-Firmato` con `backend/main.py`) prima di render pesanti, Blender o whisper lunghi.
6. Limite dichiarato: timbro, naturalezza ed emozione non li posso sentire; li giudica William nella fase 7. Ogni errore di voce va registrato con `audio.cmd errore`.

## 4. Caption

`dati/frasi-caption.txt` a mano (frasi intere, ≤ ~44 caratteri, 2 righe), poi `prepara_caption.py` (modello in `produzione/ore-libere-hf/dati/`) aggancia i tempi di `voce/voce-montata.json`. Regole complete in `CLAUDE.md` (sezione Caption).

## 5. Visivi (HyperFrames)

- Skill `hyperframes`; scheletro da `produzione/ore-libere-hf/` o `produzione/amazon-ergo-video/hf/` (`lib/`, `audio-livelli.mjs`, `verifica-render.mjs`, `build.mjs`).
- Ogni animazione: prima `node motion-knowledge/scripts/cerca.mjs "<cosa deve fare>"`, riuso o variante.
- Regole: timeline separata (ogni testo, sfondo, audio su un proprio clip), voce al fotogramma 0, gancio dei primi 4 s, niente «AI slop» (memoria `qualita-motion-livello-ae`), volto di William sempre coperto (i personaggi pubblici si possono mostrare e animare a ritaglio, senza labiale né frasi inventate: William, 09/12/2026), nessuna anatomia inventata.
- Spunti di stile da Dinoctor (stile documentary): timbri, pill di testo, contatori, spotlight, carta e grana, movimenti di camera lenti. Si rifanno in HyperFrames, non si usa Dinoctor per produrre.
- Verifica: `npx hyperframes check` e fotogrammi (`snapshot --at`) prima di mandare qualsiasi cosa.

## 6. Audio

`produzione\sistema-audio\audio.cmd lezioni --progetto <pid>` prima di tutto. Effetti solo dal pacchetto UR.FASTEDITOR (eccezioni in `politica-audio.json`), zona gancio, musica da `scarica_musica.py` / `PIANO-MUSICA.md` con credito in descrizione. Voce, musica ed effetti su tracce separate; il mix di riferimento serve solo a misurare (−14 ± 1 LUFS, ≤ −1 dBTP).

## 7. Revisione (William approva)

1. Scelgo i fotogrammi chiave in `revisione.json` (`[{t, scena, didascalia}]`): gancio, ogni cambio di scena, ogni numero o grafico, le caption più lunghe, il finale. Di solito 8-14. La didascalia dice cosa guardare.
2. `python produzione/studio-video/revisione.py produzione/<pid> --versione N` → `studio-video/pagina/v/<pid>/` (JPEG 540 px, `voce-vN.mp3`, `revisione-vN.json`).
3. `publish_files` dei file nuovi (modo patch), poi `db_write` merge su `progetti/<pid>` con il contenuto di `revisione-vN.json`.
4. Messaggio breve a William con il link. Le sue note arrivano nel db: le applico una per una, scena per scena, e rispondo nella nota (`stato: "fatta"`, `risposta`). Nuova versione = N+1.
5. **Video intero nella pagina** (William, 09/12/2026): render di prova `prova-vX.Y.mp4` (con `verifica-render.mjs`), copia leggera 720×1280 CRF 27 in `pagina/v/<pid>/video-vN.mp4` (sotto 32 MB), `publish_files` e `revisione.video` nel db: la scheda Revisione mostra il lettore «Video intero». L'audio della scheda è il mix (`mix-riferimento.mp3` → `mix-vN.mp3`), non la sola voce.
6. **Nessun export finché `revisione.stato` non è `approvato`.** Un MP4 di prova solo se William lo chiede esplicitamente.

## 8. Export

`npm run render` nel progetto `hf/` (include `verifica-render.mjs`: loudness e true peak). Nomi `prova-vX.Y.mp4`; restano solo le ultime due prove. Se la verifica fallisce si corregge e si rifà, senza dichiarare ok. Poi `fase: "export"` → a pubblicazione fatta `pubblicato`.

## 9. Chiusura

- `descrizione.md`: testo del post, fonti, crediti musicali.
- `audio.cmd chiudi-progetto <pid>`; tecniche nuove archiviate nel vault (`aggiorna.mjs`); `registro.md` aggiornato.
- `strumenti\graphify.cmd update .` in background se ho cambiato codice.
- Il progetto di prova `prova-voce-20261209` nella pagina si può cancellare dal db quando William lo dice.

## Regole che valgono in tutte le fasi

Rispondere in italiano; verificare sempre con immagini e misure, mai dichiarare controlli non fatti; niente render senza ok; niente voce o immagini AI a pagamento senza richiesta; non aggirare il controllo delle app di Windows; volto di William sempre coperto; ogni errore audio in `audio.cmd errore`.
