# AI Video Editor: istruzioni per Claude Code

Valgono anche `AGENTS.md` (produzione video, approvazione prima di ogni render) e `../CLAUDE.md` (graphify).

**Ogni nuovo video segue `produzione/studio-video/WORKFLOW.md`** (idea e approvazioni dalla pagina «Studio video» da telefono, voce generata con `voce_studio.py`).

## Motion design
- Per qualsiasi animazione o motion graphics usa la skill `motion-knowledge-system` (vault `motion-knowledge/`).
- **Cerca prima di implementare:** `node motion-knowledge/scripts/cerca.mjs "<cosa deve fare l'animazione>"`. Riusa o fai varianti delle tecniche esistenti; preferisci quelle con stato `validated`/`implemented` nel motore richiesto. Non duplicare con un altro nome.
- Dopo una modifica alla libreria: `node motion-knowledge/scripts/aggiorna.mjs` (indice, validazione, test, grafo, prova di recupero). Una tecnica non è archiviata se la prova di recupero non la trova.
- Verifica sempre il risultato con immagini (`node motion-knowledge/scripts/anteprime.mjs <compId>`, `npx hyperframes check`). Non dichiarare validato ciò che hai solo compilato.

## HyperFrames: timeline sempre separata (regola di William, 24/11/2026)
- In ogni progetto HyperFrames **tutti gli elementi stanno separati nella timeline**: testi, griglie, emoji, sfondi e anche l'audio. Voce, musica ed effetti sonori sono ognuno un proprio `<audio>` su una propria traccia, mai un unico `master.wav` mixato.
- Corsie: una per la voce, una per la musica, una per gli effetti (un clip per effetto, su una seconda corsia solo dove si sovrappongono). I volumi, i fade e il ducking si scrivono sul clip (`data-volume`, `data-fade-in/out`, `data-automation`), così William può modificarli nel Studio.
- Il mix di riferimento (`audio-plan.json`, FFmpeg) resta lo strumento per misurare loudness e true peak e per gli stem; la timeline HyperFrames usa gli stem separati.
- Dopo ogni render lancia `node verifica-render.mjs` (in `ore-libere-hf`, incluso in `npm run render`): errore fuori da -14 ± 1 LUFS o sopra -1 dBTP. I volumi si calcolano in `build.mjs` dalle misure (`audio-livelli.mjs`); una voce mono in stereo misura +3 dB. Lo stesso script tiene in `renders/` solo le ultime due versioni delle prove (`prova-vX.Y[-web].mp4`): nomina sempre così i render di prova.

## Suoni ed errori audio (regola di William, 07/12/2026)
- **Effetti sonori: solo il pacchetto UR.FASTEDITOR di William** (`produzione/sistema-audio/config/politica-audio.json`). Niente altre fonti; se nessun suono del pacchetto va bene, silenzio.
- **Eccezione scelta da William (08/12/2026):** mouse click, typing, contatore dei numeri, riser metallico e whoosh cinematici vengono **soltanto** dai 7 video YouTube che ha indicato. Sono in `produzione/sistema-audio/suoni-youtube/` e in `politica-audio.json` (`soloPacchetto.altreFonti`). Per tutti gli altri ruoli restano i suoni del pacchetto già scelti. Le sostituzioni le decide William. Meme e armi solo con il criterio di tono (skill `audio-production`).
- **Prima** di lavorare sull'audio di un progetto: `produzione\sistema-audio\audio.cmd lezioni --progetto <nome>` (regole, alt, errori recenti). Un **alt** non è un divieto: ferma il lavoro finché non si ragiona e si registra la decisione con `audio.cmd ragiona`.
- **Gancio dei primi secondi** (William, 08/12/2026): i primi 4 s, fino al primo colpo forte, devono tenere chi scorre: suono al fotogramma 0, un effetto su ogni momento e parola chiave, più forti (+3 dB). Il planner lo fa da solo (zona gancio); dettagli nella skill `audio-production`.
- **Ogni** errore su voce registrata o suoni (commento di William, controllo automatico o trovato da te) va registrato subito con `audio.cmd errore`, per categoria e sottocategoria; a fine progetto `audio.cmd chiudi-progetto`.

## Voce: niente pause e niente ripetizioni (regola ferrea di William, 25/11/2026)
- Ogni registrazione di voce passa da `produzione/sistema-audio/voce_montaggio.py` prima del montaggio video: accorcia a 0,10 s ogni pausa più lunga di 0,18 s (silenzi, respiri ed esitazioni fino a 28 dB sotto il parlato) e toglie la prima copia di ogni sequenza di 1-4 parole ripetuta subito dopo.
- Il programma rimisura il file montato e lo ritrascrive: se resta anche una pausa o una ripetizione esce con errore.
- **Pause volute** (William, 02/12/2026): nel copione passato con `--copione` si scrive `[PAUSA 1,5]` tra due parole; lì il silenzio resta lungo esattamente così (accorciato o allungato con silenzio). Tutte le altre pause si tagliano come sempre. **Voci generate con Voice Studio** (William, 09/12/2026): nello script niente parole tra parentesi quadre, né tag né `[PAUSA x]`. **Un video non va in anteprima né in render con una voce che non ha superato questo controllo.**
- La voce parte al **fotogramma 0** del video (William, 26/11/2026): niente secondi muti all'inizio, chi scorre deve sentire subito il parlato. La prima caption è già visibile al primo fotogramma.
- Caption e animazioni usano i tempi della voce montata (`dati/mappa-tempi.json` nei progetti HyperFrames), mai quelli della registrazione intera.

## Caption: leggibili e a tempo con la voce (regola di William, 26/11/2026)
- **Frasi intere, non spezzoni:** ogni caption è una frase di senso compiuto, fino a 2 righe (massimo circa 44 caratteri), mai tagliata a metà di un'espressione («A TEMPO / PIENO» è vietato). I tagli si scrivono a mano in `dati/frasi-caption.txt`, una riga per caption; `prepara_caption.py` li aggancia ai tempi delle parole e si ferma se il testo non corrisponde alla voce.
- **Mai in ritardo:** la caption è leggibile nell'istante in cui parte la prima parola. Compare 0,12 s prima della voce, e fino a 0,5 s prima se la frase è rapida e quella precedente ha tempo in più. Resta fino all'inizio della successiva, senza buchi.
- **Durata e velocità:** almeno 1 s a schermo e non oltre circa 20 caratteri al secondo; se una frase è più rapida si unisce a quella vicina o si riscrive il taglio.
- **Stile After Effects, parola per parola** (William, 26/11/2026): la frase intera compare subito in «fantasma» (opacità circa 38%, così è già leggibile); ogni parola «atterra» quando viene detta (sale, si raddrizza in 3D con `transformPerspective` propria, `back.out`), agganciata ai tempi di `dati/caption.json` (`words`); un evidenziatore arrotondato si apre dietro la parola detta e passa alla successiva (l'ultima lo tiene fino all'uscita); le parole chiave hanno colore arancio, pop più marcato e micro-scossa; uscita a cascata verso l'alto in 0,16 s. Le animazioni non devono mai nascondere una parola già detta.
- **Testo grande e contrastato:** 56 px fino a 20 caratteri, 50 px fino a 34, 46 px oltre. Il colore segue lo sfondo, anche a metà frase (avorio di sera, nero di giorno).
- Prima di consegnare, verifica con le immagini le caption più lunghe (2 righe, nessuna terza riga) e quelle a cavallo dei cambi di sfondo.

## Graphify su questa macchina
- `graphify.exe` è bloccato da un criterio di controllo delle applicazioni di Windows: usa `strumenti\graphify.cmd <comando>`, che chiama Python di uv.
- Grafo della libreria: `motion-knowledge/graphify-out/graph.json`. Per le note usa `--no-doc-demotion`, altrimenti Graphify declassa `.md` e `.json`.
- Grafo del workspace: `graphify-out/` (75.922 nodi, aggiornato il 26/11/2026). Va tenuto aggiornato su tutto il workspace, perché serve a risparmiare token (William): dopo ogni modifica al codice esegui `strumenti\graphify.cmd update .` in background (circa 8 minuti, solo AST, nessun costo API). Da Git Bash chiama `cmd //c "strumenti\graphify.cmd ..."`.
- Vault Obsidian per William: `graphify-obsidian/` (circa 1.900 note, solo produzione/, strumenti/ e script di motion-knowledge), separato dal vault `motion-knowledge`. Rigeneralo dopo ogni aggiornamento del grafo con `strumenti/graphify-obsidian.py`, lanciato dal Python di graphify (vedi la docstring).
