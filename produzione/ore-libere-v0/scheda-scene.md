# Scheda di scena: «Quante ore ti restano davvero?» (v0, prima della registrazione)

**Stato:** bozza di regia. I tempi sono **stimati** (circa 2,5 parole al secondo) e verranno sostituiti dai cue della registrazione di William (AGENTS.md: sincronizzazione sulla voce effettiva). Nessun render: prima di qualsiasi MP4 serve lo storyboard completo e l'approvazione esplicita.

**Obiettivo:** chi lavora 40 ore a settimana deve vedere, con un conto semplice, che il tempo libero «pieno» è molto meno di quello che sembra, e che chiederne di più non è un capriccio.
**Pubblico:** dipendenti a tempo pieno, 25-45 anni, su telefono.
**Idea visiva:** la settimana come una **barra di 168 blocchi-ora** che si svuota: ogni voce di spesa toglie blocchi, e quel che resta si «spegne» quando arriva la stanchezza. Emoji animate di Telegram come personaggi di ogni voce.
**Stile:** fondo avorio, testo nero, accento arancione (coerente con `stile.md`); intermezzo scuro per «la sera, quando sei stanco».

| Cue | Testo (parole chiave) | Stima | Visual | Tecnica della libreria (stato) | Emoji Telegram |
|---|---|---|---|---|---|
| C01 | «quaranta ore a settimana» | 00:00.000–00:02.400 | Gancio: «40h» enorme al centro, entra con maschera | `masked-text-reveal` (validated) | 💼 |
| C02 | «quante… per vivere?» | 00:02.400–00:04.800 | «per vivere?» in arancione, sottolineata | `parola-sottolineata` (ricetta, implemented) | 🤔 |
| C03 | «centosessantotto ore» | 00:04.800–00:07.000 | Contatore 0→168 e griglia di 168 blocchi | `number-counter-expression` (implemented) + `bar-chart-repeater` / repeater (validated) | ⏳ |
| C04 | «quaranta di lavoro» | 00:07.000–00:09.200 | 40 blocchi diventano grigi e scorrono via; contatore 168→128 | repeater + `fill-color-change` (validated) | 💼 |
| C05 | «cinquantasei di sonno» | 00:09.200–00:12.400 | 56 blocchi blu scuro; contatore →72 | come C04 | 😴 |
| C06 | «tragitto, spesa, cucinare, pulizie… venticinque» | 00:12.400–00:17.200 | Quattro etichette a scatti, una per parola; 25 blocchi via; contatore →47 | `staggered-bars-timeline` (implemented) | ☕ 🏠 |
| C07 | «circa quarantasette ore. Sembrano tante» | 00:17.200–00:20.000 | «47h» grande, pop morbido | `shape-pop` (validated) | 🥳 |
| C08 | «la sera, quando sei stanco» | 00:20.000–00:23.000 | Passaggio al fondo scuro; metà dei blocchi si spegne | `background-color-flip` (implemented) | 🥱 |
| C09 | «tra una notifica e l'altra» | 00:23.000–00:25.200 | Blocchi che tremano e si sgretolano | `mosaico-pixelazione` o wiggle (validated/implemented) | 👀 |
| C10 | «le ore piene… sono molte meno» | 00:25.200–00:30.000 | Restano pochi blocchi accesi, illuminati | `light-sweep-text` (validated) | 😌 |
| C11 | «non è lavorare meno per pigrizia» | 00:30.000–00:32.600 | «pigrizia» barrata | `trim-path-draw` (validated) | ❌ |
| C12 | «persone, corpo, idee» | 00:32.600–00:37.000 | Tre parole entrano in sequenza, una per cue | `character-stagger` o reveal per parola (validated) | 🙌 💪 💡 |
| C13 | «non sono un lusso… la tua vita succede davvero» | 00:37.000–00:42.400 | La barra si riaccende e si allarga; chiusa con ellissi morbide | `freeform-mask-reveal` + `hypnotic-repeater-ellipses` (validated) | 🌞 |
| C14 | «quante ore piene hai avuto?» | 00:42.400–00:45.500 | Domanda finale, invito a commentare | `masked-text-reveal` (validated) | 🤔 |

## Regole applicate
- Blocchi coordinati per concetto, non animazioni per sillaba (AGENTS.md). Una sola azione principale per cue.
- Gancio entro 3 secondi: il numero «40h» e la domanda aperta, risolta dal conto finale.
- Emoji: Lottie JSON del catalogo Telegram (`telegram-emoji-dl/public/lottie/animated_emoji/`), riprodotte con seek deterministico (`knowledge/lottie-deterministic-seek`). Tutte le 13 indicate sono presenti nel catalogo locale.
- Audio: voce di William; musica ed effetti da scegliere dopo la registrazione (repertorio-audio.md), con licenze annotate.

## Prossimi passi
1. William registra il copione (`copione.md`).
2. Audio: pulizia su copia, trascrizione con tempi parola per parola, montaggio delle ripartenze.
3. Animazione: composizione Remotion con i cue reali; anteprime statiche (consentite) per ogni scena.
4. Storyboard completo con componenti e testi `mm:ss.mmm` → approvazione di William → solo allora render.
