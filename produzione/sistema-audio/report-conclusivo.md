# Report conclusivo: Sistema audio (23/11/2026)

Salvato dalla sessione principale: il subagente non poteva scrivere i file report-*.md. I report completi per fase sono in `report-fase-1.md` … `report-fase-7.md`; qui la sintesi.

## Completate e testate
Registro (originali immutabili, schede JSON, SQLite ricostruibile, dedup SHA-256, integrità, dry-run); licenze (6 stati, 8 permessi separati, blocco export commerciale); ricerca in linguaggio naturale (catalogo locale, poi indice Open Game SFX in cache, import singolo con checksum); planner (frame→campioni esatti, offset transiente, densità, silenzi motivati, protezione voce, pin/disattivazione cue); transiente al frame < 1 ms nel file mixato; mix FFmpeg (bus, ducking a inviluppo 10 dB, stem, master -16,1 LUFS, -2,0 dBTP, 0 clipping); BPM su segnali noti; 4 note audio nel vault; prova end-to-end solo audio su fixture (voce: copia di 25 s di cinema-voce-v3; musica: letto generato). 24/24 test.

## Parziali / errori aperti
SFXMint bloccato (serve account); altre fonti solo import manuale; nessuna musica reale; tonalità stimata sbagliata; VAD solo a energia; master 25,0027 s; Paperclip e ciclo di feedback non fatti.

## Corretto dopo la prima consegna
Difetto E09 (whoosh-cinematic da 5,5 s su un text_enter morbido): il planner scarta i candidati con intensità lontana due livelli o durata oltre 3× la prevista, altrimenti silenzio motivato. Dettagli in `report-fase-4.md`. La prova in `prove/e2e-fixture/` non è stata rigenerata.

## Non implementate
Dashboard (fase 8); test end-to-end video (bloccato dall'approvazione); segmentazione musicale, downbeat, loop su frase; Chromaprint ed embedding; adapter HyperFrames; logging dedicato.

## Decisioni per William
1. Motore di mix unico: FFmpeg (proposta) o Real SFX.
2. Account SFXMint sì/no.
3. Pagine Kenney lette via WebFetch bastano per `verified`?
4. Fonti dei singoli file Pixabay (3 effetti oggi non pubblicabili).
5. Fonte di musica reale autorizzata.
6. Valori di loudness per piattaforma.
7. Ascolto della prova (circa 4 dB di limitazione sui picchi).
8. Aggiornare le istruzioni dell'agente Paperclip «Audio e voce»?

Criteri di accettazione: 13 su 18 sì; 5 parziali o bloccati (musica reale, tonalità, video esportato, preferenze, logging). I test tecnici superati non significano audio artisticamente riuscito.
