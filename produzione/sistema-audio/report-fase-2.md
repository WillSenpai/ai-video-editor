# FASE 2: Fonti degli effetti sonori

Esito: **parziale, con test reali**. Open Game SFX Index e Openverse funzionano, SFXMint è bloccato, le altre fonti richiedono un import manuale.

## Open Game SFX Index
- **Lettura prima dell'uso.** Ho letto README, LICENSE, SOURCES, ATTRIBUTION e l'albero del repository. Non ho eseguito nessuno script del repository.
- **Indice in cache.** `sources refresh` scarica solo `index.json` (2,5 MB di metadati, 1451 suoni, versione 0.1.1) e registra SHA-256, data e versione in `cache/ogsfx/index.meta.json`.
- **Ricerca.** È scritta da me. Dà più peso a titolo, pacchetto e casi d'uso che ai tag automatici, che sono rumorosi: `card-fan`, per esempio, è taggato «dice».
  - La categoria voiceover è esclusa.
  - Gli URL sono accettati solo da un elenco di host consentiti, con timeout, nuovi tentativi, attesa crescente e limite di dimensione.
- **Download.** Si scarica un file alla volta, verificato con lo `sha256_*` dell'indice; se non coincide viene scartato.
- **Prove di licenza.** Ho letto con WebFetch le pagine Kenney di interface-sounds, impact-sounds, sci-fi-sounds e ui-audio: tutte riportano «Creative Commons CC0». Le ho registrate in `config/fonti.json → packEvidence`.
  - Solo questi 4 pacchetti passano a `verified`; gli altri restano `pending_review`.
  - La sintesi della pagina viene da WebFetch, non dal testo grezzo: se questo basti è una decisione di William.
  - Kenney blocca curl con HTTP 403.
- **Import:** 6 effetti Kenney (select_003, confirmation_003, impactSoft_medium_001, impactSoft_heavy_000, switch16, laserSmall_002), tutti con checksum corretto.

## Openverse
- L'accesso anonimo risponde **HTTP 200**: è cambiato rispetto a LEGGIMI e repertorio, che riportavano 403.
- La ricerca «soft whoosh» restituisce 10 risultati da Freesound. L'URL del file è spesso un'**anteprima** (`cdn.freesound.org/previews/...-hq.mp3`).
- Uso solo i metadati. L'import si fa a mano, dopo aver controllato la pagina d'origine, e l'asset resta `pending_review`.

## Effetti della skill media-use
- Sono 17 file. La licenza Pixabay è dichiarata solo dal `CREDITS.md` della skill, senza pagina d'origine per ogni file, quindi restano `pending_review`.
- Si possono usare nelle anteprime. Il controllo dei crediti li blocca per l'uso commerciale.

## Altre fonti
- **SFXMint:** bloccato. Il download richiede la chiave API di un account (3 download al giorno).
- **Freesound, Mixkit, Pixabay, Sonniss:** solo import manuale.
- **Barty-Bart sound-effects:** non valutato.

## Ricerche di prova
| Richiesta | Primo risultato | Stato |
|---|---|---|
| «click moderno per UI» | interface-sounds_click_002 | verified |
| «impact cinematografico non aggressivo» | impactSoft_medium_000 | — |
| «pop leggero breve» | inventory_bubble3 (OGA) | pending_review |
| «whoosh morbido di mezzo secondo» | swish_3 (OGA, 0,575 s) | pending_review |

Nell'indice non esistono whoosh o riser Kenney con licenza verificata.

## Test
- `TestOgsfxOffline`: ricerca nella cache, tutte le licenze CC0, voiceover escluso, elenco di URL consentiti.
- Dalla CLI: aggiornamento dell'indice, 6 import, dry-run, ricerca Openverse.

## Limiti
- La durata dichiarata dall'indice a volte è sbagliata (45 voci sotto 0,05 s). Il registro la rimisura con ffprobe.
- `popola.py`, rieseguito, scarica di nuovo i file prima di accorgersi del duplicato: conviene confrontare lo SHA atteso prima del download.
- Non c'è un'anteprima integrata.
