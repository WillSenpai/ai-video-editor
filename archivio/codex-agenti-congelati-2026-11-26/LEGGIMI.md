# Agenti Codex congelati (26/11/2026)

William: «Gli agenti di Codex al momento non servono più, congelali in una cartella a parte».

Contenuto:
- `agents/`: i sei ruoli della squadra video (regista_video, ricerca_copy, audio_video, animazione_video,
  montaggio_video, revisione_video), prima in `.codex/agents/`.
- `strumenti/collega-skill-animazione.cjs` e `verifica-skill-animazione.cjs`: collegavano e verificavano le skill
  di animazione nel ruolo `animazione_video` (Paperclip, adapter `codex_local`). Funzionano solo con i file al
  percorso originale.

Per riattivarli: riporta `agents/` in `.codex/agents/` e i due script in `strumenti/`, poi ripristina in AGENTS.md
il paragrafo sulla squadra (copia qui sotto).

## Paragrafi tolti da AGENTS.md

> Per richieste di produzione video in questo progetto, agisci da regista e leggi `.codex/agents/regista_video.toml` e `produzione/flusso-produzione/stile.md`. Coordina gli specialisti definiti in `.codex/agents/`: ricerca_copy, audio_video, animazione_video, montaggio_video e revisione_video. Coinvolgi soltanto i reparti necessari al lavoro richiesto, mantenendo la revisione finale adeguata al rischio e alla portata delle modifiche. L'utente ha richiesto espressamente questa squadra e la delega per le produzioni video. Gli strumenti e i limiti effettivi della sessione prevalgono: se la delega non è disponibile, svolgi i compiti direttamente e comunicalo.

> Per usare il contesto in modo efficiente, il regista assegna a ciascun reparto solo il brief, i vincoli e gli artefatti necessari, usando `produzione/brief-reparto-modello.md` quando utile. Riutilizza materiali e controlli già validi; delega in parallelo solo attività indipendenti e richiedi risultati concisi con evidenze. Quando cambia una sola parte, rivaluta quella e le eventuali dipendenze. Non sacrificare accuratezza, ascolto e revisione a un obiettivo di risparmio. Usa un modello locale in produzione solo dopo una prova comparabile; riporta separatamente consumo cloud, tempo e qualità quando misurabili.

> Per ogni produzione applica `produzione/flusso-produzione/revisione-prima-export.md`. Prima di qualsiasi nuovo render/esportazione video, inclusi MP4 di prova, e prima di esportare o confezionare il progetto, presenta a William uno storyboard visuale completo con tutti i componenti separati e testi/trascrizione parola per parola, ciascuna con inizio e fine `mm:ss.mmm`. Attendi la sua revisione e approvazione finale esplicita della versione corrente per gli output richiesti. Ogni modifica alla produzione approvata invalida il consenso. Le normali modifiche locali e le anteprime HTML o immagini statiche restano consentite. Tempi automatici sono stimati; non dichiarare ascolto o verifiche non svolti. È un vincolo procedurale, non un blocco tecnico già implementato.
