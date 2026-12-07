# Scena 1 Claude Code · versione con camera 3D

Copia di `claude-code-s1-hyperframes/` (intatta) più: camera 3D (`lib/camera-dom.js`, `lib/movimenti.js` dalla skill `montaggio-video-3d`), burst-pop su «Dipende» e casella adattiva dietro la didascalia (`lib/burst-pop.js`, `lib/casella.js` dalla libreria `preset-motion`).

- **Timeline**: corsie 28-35 = burst, casella, 5 movimenti di camera + rientro. Spostare o accorciare un clip cambia inizio e durata del movimento.
- **Variabili** (pannello): attiva camera, preset focale 24/35/50, ampiezza, influenza, pixel per unità, ricetta di ogni movimento (16), burst e casella.
- **Attenzione**: i movimenti si accumulano; il clip 6 annulla i movimenti 2 e 3. Se cambi ricetta, controlla che i testi restino nel quadro.
- Verifica: `npx hyperframes check`, `npx hyperframes snapshot --at 3.75,4.6,7.0`. Nessun render MP4.
