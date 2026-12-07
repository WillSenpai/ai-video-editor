# Skill operative · agente Animazione

Agente Paperclip: `2714c771-6d25-4db5-8fe6-d022dbff1196`.

Collegate Motion Design (LottieFiles), Remotion Best Practices e GSAP Timeline (GreenSock). GSAP Timeline installata globalmente per Codex; le altre due riutilizzate. Le tre sono disponibili nel progetto e in `~/.agents/skills` dell'utente Ubuntu `william`.

## Verifiche eseguite

- Lettura effettiva da WSL, con hash identici tra copie di progetto e accesso globale.
- Istruzioni dell'agente rilette via API Paperclip dopo il salvataggio.
- File TOML Codex analizzato con `tomllib`; riferimenti alla pipeline controllati sul filesystem.
- [Prova Paperclip STU-7](http://127.0.0.1:3101/STU/issues/STU-7), conclusa dall'agente assegnato: lettura delle tre skill, principio pertinente da ciascuna, coreografia su cue C1/C2/domanda, pseudocodice frame-driven e proposta di controlli avanti/indietro.
- Risultato completo e percorso del backup in [animazione-skills-verifica.json](animazione-skills-verifica.json).

## Limiti

Nessun video o sorgente di produzione modificato o esportato. Il collaudo verifica accesso, istruzioni e progettazione; non dimostra la qualità visiva di un nuovo render. Nessuna registrazione inviata. `graphify query` e `graphify update` sono stati tentati ma bloccati dal controllo applicazioni Windows.

## Manutenzione

`strumenti/collega-skill-animazione.cjs` salva un nuovo backup e aggiorna il solo ruolo Animazione. `strumenti/verifica-skill-animazione.cjs` controlla percorsi e TOML; `strumenti/prova-skill-animazione.cjs` legge l'esito della prova esistente. Non ricreare il task già completato.

Consumo della sola prova Paperclip: 34.740 token input, 1.950 output; durata 63,699 secondi. Costo monetario non disponibile; abbonamento indicato dal servizio. Non include questa conversazione.

## Aggiornamento del 18 novembre 2026 · kinetic-typography

Dall'analisi di `.agents/skills/skill_pipeline_motion_graphics.md`: `remotion-best-practices` era già installata e collegata; `animation-principles` sovrappone quasi del tutto `motion-design`; l'unica lacuna reale era la tipografia cinetica (`remotion-best-practices/rules/text-animations.md` ha 20 righe, solo typewriter e evidenziatore).

- **Installata** `kinetic-typography` (iart-ai, MIT, commit `2b79c81230c6647a344844f9ed53b6fa07f3f1f9`) in `.agents/skills`, solo locale, per Codex (`-a codex`). Audit del CLI: Gen Safe, Socket 0 alert, Snyk Low Risk. `skills-lock.json` aggiornato. Letti per intero SKILL.md, `references/reveal-recipes.md` e gli script del repository (`seek-shot.sh`, `contact-sheet.sh`, `probe-mp4.sh`), che non sono nella cartella installata. Nessuna telemetria né istruzione che sovrascrive il progetto.
- **Clausola di precedenza** nel blocco `MOTION_SKILLS` di `.codex/agents/animazione_video.toml` e nelle istruzioni Paperclip: granularità predefinita riga o parola, un blocco per cue ID; per lettera solo su una parola breve e motivata; solo ricette frame-driven in Remotion; vietati keyframes CSS, requestAnimationFrame, animazioni infinite e GSAP da CDN; SplitText solo da `node_modules/gsap` (3.13 o successivo; il `gsap.min.js` del pilot, 3.15.0, non lo contiene); script della skill non eseguiti; il tetto di 800 ms cede ai cue e alla permanenza minima di 650 ms.
- **Verificato** con `strumenti/verifica-skill-animazione.cjs`: TOML valido, quattro skill con hash identico tra progetto e Ubuntu, percorsi della pipeline presenti. Istruzioni rilette via API: un solo blocco, clausola presente. Sono state dimostrate la configurazione e la leggibilità, non il comportamento dell'agente.
- **Prova Paperclip [STU-9](http://127.0.0.1:3101/STU/issues/STU-9) non eseguita.** Il run è fallito con `provider_quota`: l'abbonamento Codex ha raggiunto il limite d'uso e il servizio indica di riprovare il 20 novembre 2026 alle 22:04. Zero token consumati. Il task resta aperto; Paperclip ha pianificato un controllo automatico che fallirà finché il limite non si azzera. Il comportamento di Animazione con la nuova skill è quindi **ancora da provare**: leggere il commento di STU-9 e controllare che non proponga stagger per lettera senza motivazione e che derivi i ritardi dai cue.
- **Confronto animation-principles e motion-design** in `collaudo-pipeline/ab-animation-principles/` (esiti e scheda di valutazione nel suo README). La skill non è installata nel progetto.

### Modifiche agli strumenti

`collega-skill-animazione.cjs` ora legge il blocco dal TOML, che è l'unica fonte di verità (prima lo rigenerava da un testo incorporato nello script e avrebbe cancellato le modifiche manuali). Include `kinetic-typography` e non ricrea più i collegamenti Ubuntu già corretti, che lasciavano cartelle `*-before-*` duplicate. `verifica-skill-animazione.cjs` controlla anche la nuova skill. Il report precedente, con l'evidenza di STU-7, è in `animazione-skills-verifica-2026-11-17.json`: lo script sovrascrive `animazione-skills-verifica.json`.

**Difetto trovato e corretto.** Lo script non era idempotente: `produzione/x.md` è una sottostringa di `flusso-produzione/x.md`, quindi la seconda esecuzione ha raddoppiato i percorsi (`flusso-produzione/flusso-produzione/…`) in 6 righe delle istruzioni Paperclip di Animazione. Individuato confrontando le istruzioni vive con il backup, ripristinato dal backup più il blocco attuale (0 percorsi doppi, contenuto fuori dal blocco identico al backup) e corretto con un lookbehind più un controllo di collasso. La copia del contenuto errato è nel backup `animazione-skills-backup-2026-11-18T08-08-29-760Z/paperclip-AGENTS.con-percorsi-doppi.md`. Prima di rieseguire lo script, ricordare che sovrascrive il report di verifica (note di STU-9 comprese).

### Note operative

- Ubuntu in WSL si ferma quando non ha sessioni e con lui Paperclip. Per riavviarlo senza aprire Chrome: `powershell -File strumenti\Apri-Paperclip.ps1 -VerificaSoltanto`. Avvia un processo di mantenimento nascosto (`sleep infinity`) che resta attivo fino al riavvio del PC.
- `graphify` non è utilizzabile: la sua configurazione punta a `Python312`, che non esiste (c'è Python 3.15).
