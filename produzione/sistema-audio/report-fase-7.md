# FASE 7: Agenti e conoscenza (parziale)

## Realizzato
- **Skill `audio-production`.** Il file è `.claude/skills/audio-production/SKILL.md`; la copia per Codex in `.agents/skills/audio-production/` è manuale, perché `aggiorna.mjs` sincronizza solo motion-knowledge-system.
  - Copre vincoli, flusso, principi e come registrare ciò che si impara.
  - È una sola skill, non una per sottocategoria.
- **Agente audio.** Ho aggiunto una riga a `.codex/agents/audio_video.toml` che rimanda alla skill e a LEGGIMI. Copia di sicurezza in `produzione/sistema-audio/backup-audio_video.toml`; il TOML è valido.
- **Agenti, Paperclip e repertorio.** Non ho creato nuovi agenti. Non ho aggiornato le istruzioni dell'agente Paperclip «Audio e voce», che stanno sul server Paperclip.
- **Vault.** Ho aggiunto 4 note: `audio-sync-transiente-frame`, `audio-densita-sfx-silenzio`, `audio-ducking-voce-prima`, `audio-loudness-master-misura`.
  - Sono collegate a `cut-sync-at-motion-peak`.
  - `aggiorna.mjs` è tutto verde, e `cerca.mjs` trova ogni nota come primo risultato per domande in linguaggio naturale.
  - Commit locale `e3af13b` con le sole 4 note.
  - Non ho incluso `index.json` né il grafo: sono stati rigenerati, ma contengono note di un altro lavoro in corso, non ancora committate.
  - Il catalogo degli asset resta fuori dal vault.
- **Graphify del workspace.** `strumenti\graphify.cmd update .` era ancora in esecuzione in background a fine sessione: completamento non confermato.

## Non implementato
- Il ciclo di feedback per ogni produzione: registro di scelte e scarti, promozione delle regole con prove raccolte.
- Le preferenze globali o di progetto revocabili.
- I nodi Graphify specifici dell'audio, per esempio evento → tecnica → asset → licenza.
