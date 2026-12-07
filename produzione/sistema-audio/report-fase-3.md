# FASE 3: Intelligenza musicale (minima)

Esito: **parziale**. Analisi e classifica funzionano su segnali di cui conosco la risposta. Manca un set di musica reale autorizzata.

## Realizzato
- **Analisi musicale** (`analysis.musical`, librosa 0.11, che funziona su questa macchina). Restituisce:
  - BPM, raffinato con l'intervallo medio fra il primo e l'ultimo beat;
  - griglia dei beat e onset;
  - centroide spettrale;
  - inviluppo dell'energia in 8 segmenti;
  - tonalità secondo il profilo di Krumhansl, con un valore di confidenza.
  - Tutti i valori sono marcati `estimated`.
- **Suggerimento musica** (`recommend_music`). Elenca più candidati con punteggio, motivazioni e avvisi. Tiene conto di:
  - mood ed energia;
  - BPM, accettando anche metà e doppio tempo;
  - durata;
  - voce cantata;
  - licenza.
  - Non ha generi predefiniti.
- **Automazione dell'intensità** nel mix: +3 dB al cambio di sezione nella prova.

## Test
| Caso | Atteso | Risultato |
|---|---|---|
| Click generato | 120 BPM | superato (prima della correzione: 117,45) |
| Letto generato | 100 BPM | 99,93 (tempogramma 99,38) |
| Tonalità di un accordo La-Do-Mi | La minore | **sbagliata: «E min»**. La stima resta solo indicativa |

## Musica nel catalogo
- Nel catalogo c'è solo il letto generato per i test.
- **Kenney Music Jingles:** sono stinger di meno di un secondo e la loro pagina non è stata verificata.
- **Incompetech, Pixabay, Mixkit, Jamendo, YouTube Audio Library, MOTE-MEDIA, open-lofi:** import manuale, condizioni da verificare.

## Non implementato
- Segmentazione strutturale.
- Downbeat.
- Loop sulla frase musicale.
- Crossfade fra brani: il grafo supporta più brani, ma non è testato.
- Profili creativi e preferenze revocabili.
