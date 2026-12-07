# Confronto: skill HyperFrames (HeyGen) contro le nostre skill di motion

Fonte: repository `heygen-com/hyperframes` (Apache 2.0), letto il 19 novembre 2026: `skills/hyperframes/references/motion.md`, `.agents/skills/motion-doctrine`, `cut-the-curve`, `seam-craft`. Confrontate con `motion-design`, `kinetic-typography` e `montaggio-video-3d`. Letto il testo; **non provato** in un video del progetto.

## Cosa HyperFrames ha e noi no

| Tema | Regola HyperFrames | Stato da noi |
|---|---|---|
| Taglio tra scene | Taglia al picco di velocità, stessa direzione e verso su entrambi i lati; uscita `power4.in` + entrata `power4.out`, spostamento ~12% del quadro, ~0,6 s | Avevamo solo il principio (video 3D). Ora in `montaggio-video-3d` con rimando a `cut-the-curve` |
| Segno di Z | Spinta in avanti sul taglio → entrata che cresce (0,75→1); allontanamento → entrata che si rimpicciolisce. Vietato incrociarli | Mancava. Aggiunto a `montaggio-video-3d` |
| Sfocatura per dimensione | 10 px sul testo, 18-20 px a pieno quadro (motion.md: 6-12 e 15-20) | Mancava |
| Moto a vuoto | Vietati respiro, galleggiamento, pulsazioni come riempitivo; ogni fase ha una «rotta» (reveal a tempo, camera con intento, UI viva, azione, cursore) | Mancava. La scena 1 usava `respiro`: corretto (default «ferma») |
| Stillness before climax | Pausa di 0,3-0,75 s tra azione e risultato | Mancava |
| Uscite | 40-50% più corte delle entrate; entrata fino a ~800 ms | `motion-design`: «entrate 30-50% più lunghe»: coerente |
| Molle | Nominate per rapporto di smorzamento: 1 non rimbalza, 0,7-0,85 premium, 0,4-0,6 giocoso | Mancava |
| Titoli | Un titolo atterrato resta fermo; 4-9% dell'altezza; una parola in accento; permanenza 0,5 s + 0,3 s per parola, ultima riga ≥2 s | Parziale |
| Cascata di arrivo | Opacità binaria, Y dal basso, 60-80 px per parole pesanti / 40-50 normali / 30-48 leggere; durata 0,16-0,20 / 0,13-0,16 / 0,10-0,13 s; easing `power4.out` | Mancava |
| Curva «nudge» | Spostamento di gruppo in tre tempi: `power3.in` 10% in 20%, lineare 65% in 18%, `power4.out` 25% in 62% | Mancava |
| Stagger | Lettere un fotogramma, parole 60-120 ms, elenchi 40-80 ms | `kinetic-typography`: parole 40-70 ms, lettere 20-40 ms (più lente) |
| Verifica | `keyframes --shot`, `snapshot --range/--against`, asserzioni `*.motion.json` verificate da `check` | Facciamo `snapshot --at` a mano |
| Sfondo del master | `#root` opaco per evitare il flash bianco sui tagli sovrapposti | Già così (`#0b0909`) |

## Divergenze e punti da decidere

- **Filtri colore sul fondo:** HyperFrames vuole grade, grana e blur su footage solo con `media-treatment`. Noi usiamo i look Freefield con `backdrop-filter` sul fondo (non è footage): da tenere, annotato.
- **Dissolvenze:** la dottrina vieta le dissolvenze tra scene (taglia a metà movimento). La scena 1 usa dissolvenze incrociate tra i filtri di sfondo (0,4 s) e un wipe dei campi: non sono tagli tra scene, ma da rivedere con questo criterio.
- **Easing vietati:** `bounce.out`, `elastic.out`; ammesso `back.out(1.4-1.7)`. La nostra scena offre `back.out(1.4)`: ok.
- **Ricorrenza di transizioni:** usarne 2-3 per film e ripeterle.
- **Pro e telemetria:** `reverse-any-video` e `style-sampling` sono Pro; `events --skill` non eseguito.

## Cosa ho cambiato

- `montaggio-video-3d/SKILL.md`: sezione «Tagli tra scene» (regola del segno di Z, sfocatura, parametri), rimando a `cut-the-curve` e `motion-doctrine`; ricetta `ferma`; avviso sul `respiro`.
- `motion-design/SKILL.md` e `kinetic-typography/SKILL.md`: sezione «Integrazione HyperFrames» in coda, solo aggiunte, senza toccare il testo originale.
- Scena 1 (`claude-code-s1-hyperframes-3d`): quinto movimento di camera di default «ferma».
