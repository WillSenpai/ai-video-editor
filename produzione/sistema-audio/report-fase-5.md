# FASE 5: Voce e mix

Esito: **implementato e testato sul piano tecnico. Manca ancora l'ascolto umano.** Il mix è una prova tecnica e non è approvato.

## Fixture (dichiarate)
- **Voce:** copia dei primi 25 s di `claude-code-cinema-voce-v3/voce-montata.m4a`, salvata come `fixture/voce-estratto-25s.wav` (mono, 48 kHz, 24 bit).
  - L'originale ha SHA-256 `5e06d5fa…8ad1` identico prima e dopo il lavoro.
  - All'import: SNR stimato 28,1 dB, rumore di fondo -49,9 dBFS, -26,9 LUFS, true peak -0,4 dBTP, 0 campioni in clipping.
- **Musica:** un letto generato con `aevalsrc`, non musica reale.
- **Effetti:** 3 Pixabay in `pending_review` e 1 Kenney verificato.

## Catena di elaborazione (unico motore: FFmpeg)
- **Voce:** passa-alto a 80 Hz e un `acompressor` leggero (rapporto 2,5).
  - Il de-esser è disponibile ma spento.
  - DeepFilterNet non è stato applicato in questa prova: resta il passaggio A/B separato in `audio-pipeline/voice_ab.py`.
- **Musica:**
  - fade in di 1 s e fade out di 2,5 s;
  - -14 dB, con +3 dB fra 9,0 e 9,6 s;
  - ducking a inviluppo sulle finestre rilevate dal VAD: riduzione di 10 dB, attacco 0,12 s, mantenimento 0,15 s, rilascio 0,45 s, finestre vicine unite.
- **Effetti:** posizionati con `adelay` in campioni.
- **Somma:** tutte le tracce entrano in `amix normalize=0`, poi in un limiter di sicurezza. Ne escono il premaster e gli stem.
- **Master:** guadagno lineare più limiter a 192 kHz, ripetuto finché la loudness è entro ±0,2 LU; uscita a 48 kHz e 24 bit.
  - Prima avevo usato `loudnorm` a due passaggi, ma passava alla modalità dinamica perché con l'ingresso a -25,25 LUFS e true peak -6,9 quella lineare non era possibile. L'ho sostituito.

## Misure sul file esportato (`prove/e2e-fixture/master.wav`)
| Controllo | Valore | Obiettivo | Esito |
|---|---|---|---|
| Loudness integrata (ebur128) | -16,1 LUFS | -16 ±1 | ok |
| Loudness integrata (pyloudnorm) | -16,16 LUFS | scarto ≤ 0,5 | ok |
| True peak | -2,0 dBTP | ≤ -1 | ok |
| Campioni in clipping | 0 | 0 | ok |
| Riduzione del ducking (stem musica rispetto alla copia non abbassata) | 10,0 dB | ≥ 4 | ok |
| Voce sopra la musica | 13,2 dB | ≥ 10, euristico | ok |
| LRA | 4,2 LU | — | — |

- **Durata:** 25,0027 s, contro i 25 s previsti. Il riempimento viene da `asetnsamples=256` sul bus musica.
- **Ducking:** la prima misura, fuori dal parlato contro dentro, era fallita perché il parlato copriva il 94% del tempo. L'ho corretta confrontando con `stem_music_dry`.

## Test
- `test_render_mix_generated_signals`: voce sintetica a raffiche, 3 finestre rilevate, `automaticPass`, riduzione 9 ±1,5 dB, stem presenti.
- `test_duck_expression_values`: valori dell'inviluppo corretti.

## Da verificare all'ascolto
- **Picchi limitati:** il limiter li riduce di circa 4 dB (+9 dB di guadagno). Vanno ascoltati gli attacchi della voce.
- **Bilanciamento:** effetti e musica sono stati provati solo con il letto sintetico.
- **Pompaggio:** con un parlato così fitto il ducking interviene di continuo. Si può provare una riduzione minore o un sidechain.

## Uscite
In `prove/e2e-fixture/`:
- master, premaster e stem (voce, musica, musica non abbassata, effetti);
- `audio-plan.json`, `piano-sfx.json`, `scena-demo.json`, `voce-finestre.json`, `musica-candidati.json`, `report-tecnico.json`;
- `crediti-review_preview.json`, con `exportAllowed` vero;
- `crediti-commercial_publish.json`, con `exportAllowed` falso perché blocca i 3 Pixabay.

Nessun MP4.
