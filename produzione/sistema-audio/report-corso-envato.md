# Corso Envato «How to Edit Audio in Premiere Pro»: cosa è stato appreso (23/11/2026)

**Fonte:** https://www.youtube.com/watch?v=Fg3EvolPrDo (Envato, 5:12:23, sottotitoli manuali, -15,3 LUFS).

**Metodo:** come per Bart_VFX.
- Indicizzazione con `eyes`.
- Trascrizione divisa in 13 blocchi da 25 minuti.
- Estrazione delle tecniche con `claude -p` (Sonnet) in background, un blocco alla volta, con permessi limitati al proprio file.
- Consolidamento manuale delle tecniche in note.

I blocchi e i JSON sono in `fonti/envato-premiere-audio/`, fuori da git: niente trascrizione versionata.

## Numeri
- **193 tecniche estratte**, così distribuite:
  - flusso di lavoro: 40
  - loudness e livelli: 33
  - pulizia del rumore: 22
  - dinamica: 17
  - sincronia: 16
  - EQ: 15
  - mix e ducking: 14
  - dialogo: 12
  - musica: 9
  - riverbero e ambiente: 9
  - export: 3
  - effetti sonori: 3
- **13 note nuove nel vault** `motion-knowledge/knowledge/audio-*.md`, ciascuna con i minuti del corso:
  - `audio-loudness-target-piattaforme`
  - `audio-catena-ordine-elaborazione`
  - `audio-livellare-dialogo-per-clip`
  - `audio-denoise-conservativo`
  - `audio-eq-voce-correttivo`
  - `audio-compressione-expander-voce`
  - `audio-de-esser-sibilanti`
  - `audio-limiter-true-peak-master`
  - `audio-musica-sotto-voce-eq-ducking`
  - `audio-montaggio-musica-battute`
  - `audio-sincronia-deriva-latenza`
  - `audio-click-respiri-riverbero`
  - `audio-monitoraggio-ascolto-ab`
- **Prova di recupero:** ogni nota viene trovata al primo posto e `aggiorna.mjs` è tutto verde.

## Conferme del sistema esistente
Il corso dà gli stessi valori che il sistema già usa:
- ducking della musica di circa 10 dB sotto la voce (il default di 18 dB di Premiere è troppo);
- -14 LUFS per YouTube e -16 per i podcast;
- true peak a -1 dBTP sul master.

## Novità nel codice
Le modifiche sono in `audiosys/mix.py`, sono spente di default e sono coperte dal test `test_course_options_carve_expander_denoise` (25 test su 25 superati).
- **`voice.process.denoiseDb`:** usa `afftdn`, riduzione conservativa. Il corso usa 6-8 dB, mai il massimo; il limite impostato è 12 dB.
- **`voice.process.expander`** (con `expanderThresholdDb`, default -35): usa `agate` con rapporto 1,5:1 e abbassa i silenzi tra le frasi.
- **`music[].carveDb`:** un incavo EQ tra 1,5 e 7 kHz (centro a 3,24 kHz, larghezza 2,2 ottave). Il test misura 5,0 dB di riduzione sullo stem con `carveDb` 5.

## Cosa non si automatizza o manca ancora
- **Richiedono l'ascolto:** lo sweep EQ per trovare le frequenze fastidiose, il dosaggio del de-reverb, la scelta dei respiri da tenere.
- **Non implementati:**
  - livellamento automatico clip per clip sul solo parlato;
  - taglio della musica su frase e downbeat;
  - correzione della deriva e della latenza;
  - `adeclick` nella catena della voce;
  - de-reverb, per cui non c'è uno strumento locale.
- **Monitor, cuffie e trattamento acustico:** sono consigli sull'ambiente d'ascolto, utili a William ma non al codice.
- **Limiti della fonte:** il corso è basato su Premiere e Audition. Le corrispondenze con FFmpeg sono una traduzione mia e i valori sono quelli detti nel corso, non misurati da me.
