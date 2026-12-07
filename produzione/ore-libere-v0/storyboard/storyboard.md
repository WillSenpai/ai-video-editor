# Storyboard v0 «Quante ore ti restano davvero?», versione senza voce

Composizione: `produzione/ore-libere-v0/remotion/index.tsx`, id `OreLibere`, 1080×1920, 30 fps, 1410 fotogrammi = **00:47.000**. Immagine riassuntiva: `storyboard.jpg` (14 fotogrammi, uno per scena).
Audio: **nessuno** (niente voce, musica o effetti) per scelta di William: «crealo al momento senza testo». Tempi di regia, non sincronizzati a una registrazione.
Tecniche: tutte dalla libreria `motion-knowledge` (stesse spec e stesso motore delle anteprime), tranne la griglia delle 168 ore (su misura, easing condiviso). Emoji: Lottie Telegram locali, in loop.

| # | Inizio–fine | Componente | Testo a schermo (parola per parola) | Tecnica | Emoji |
|---|---|---|---|---|---|
| 1 | 00:00.000–00:03.167 | Gancio | «40 ORE» · «A SETTIMANA» (da 00:00.467) | masked-text-reveal, character-stagger | 💼 |
| 2 | 00:03.167–00:05.833 | Domanda | «QUANTE NE» · «RESTANO?» (da 00:03.433) | masked-text-reveal | 🤔 |
| 3 | 00:05.833–00:08.833 | Griglia 168 blocchi, contatore 1→168 | «ORE IN UNA SETTIMANA» | griglia su misura, number-counter-expression | ⏳ |
| 4 | 00:08.833–00:11.833 | 40 blocchi grigi si spengono, contatore 168→128 | «−40 LAVORO» | griglia, contatore | 💼 |
| 5 | 00:11.833–00:14.833 | 56 blocchi blu si spengono, 128→72 | «−56 SONNO» | griglia, contatore | 😴 |
| 6 | 00:14.833–00:18.833 | 25 blocchi beige si spengono, 72→47 | «−25 TRAGITTO E FACCENDE» | griglia, contatore | ☕ 🏠 |
| 7 | 00:18.833–00:21.833 | I 47 blocchi liberi diventano arancioni | «47» · «ORE LIBERE» | griglia, contatore | 🥳 |
| 8 | 00:21.833–00:24.833 | Fondo notte (passaggio da 00:21.600); 24 ore libere si spengono | «MA LA SERA SEI STANCO» | griglia, cambio di sfondo | 🥱 |
| 9 | 00:24.833–00:27.833 | 11 blocchi tremano e si sgretolano | «E LE NOTIFICHE…» | griglia (tremolio) | 👀 |
| 10 | 00:27.833–00:33.500 | Restano 12 blocchi che pulsano | «ORE PIENE» (luce che attraversa) · «MOLTE MENO» (da 00:29.167) | light-sweep-text, masked-text-reveal | 😌 |
| 11 | 00:33.500–00:37.167 | Ritorno all'avorio; parola barrata | «NON È» · «PIGRIZIA» (barra da 00:34.500) | masked-text-reveal, trim-path-draw | ❌ |
| 12 | 00:37.167–00:41.000 | Tre parole in sequenza | «PERSONE» · «CORPO» (00:38.333) · «IDEE» (00:39.500) | character-stagger | 🙌 💪 💡 |
| 13 | 00:41.000–00:44.333 | Pannello arancione da una macchia, anelli a spirale | «PIÙ ORE LIBERE» | freeform-mask-reveal, hypnotic-repeater-ellipses | 🌞 |
| 14 | 00:44.333–00:47.000 | Domanda finale | «QUANTE ORE PIENE» · «HAI AVUTO?» | masked-text-reveal | 🤔 |

Numeri: 168 − 40 − 56 − 25 = 47 (conto d'esempio; 25 ore di tragitto e faccende è una stima). Le 12 «ore piene» sono una scelta grafica, non un dato.

Limiti noti: nessuna verifica audio (non c'è audio); controllo visivo su 14 fotogrammi fissi, non sulla riproduzione a velocità normale; le emoji Telegram in loop ripartono ogni 3 s.

**Approvazione richiesta prima del render MP4 (AGENTS.md):** stato = in attesa.
