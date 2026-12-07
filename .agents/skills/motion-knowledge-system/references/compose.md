# COMPOSE: costruire una scena con più tecniche

1. **Brief.** Elenca i bisogni visivi in ordine di tempo (entrata del titolo, enfasi, transizione…). In un video del progetto, ogni evento ha un cue sulla trascrizione della voce (AGENTS.md: sincronizzazione obbligatoria).
2. **Cerca ogni bisogno** con `cerca.mjs`. Scegli le tecniche implementate nel motore richiesto e annota quelle da creare (→ LEARN, in versione minima).
3. **Dipendenze e conflitti.** Leggi `relazioni` in `index.json`. Due tecniche sullo stesso elemento non possono sovrapporsi nel tempo: un livello = un elemento, con segmenti in sequenza della stessa tecnica (fase in, fase out).
4. **Ricetta.** Scrivi `motion-knowledge/recipes/<slug>.recipe.json`:
   ```json
   {"id": "recipe-00N", "slug": "...", "name": "...", "version": "1.0.0",
    "canvas": {"width": 1080, "height": 1920, "fps": 30}, "durationInFrames": 80, "background": "#0b0909",
    "layers": [{"id": "riga1", "label": "...", "offsetY": -110, "segments": [
      {"technique": "masked-text-reveal", "start": 0, "params": {"text": "...", "background": "transparent"}},
      {"technique": "masked-text-reveal", "start": 64, "params": {"text": "...", "phase": "out", "durationInFrames": 14}}]}]}
   ```
   Regole di tempo (motion-doctrine):
   - il livello successivo parte quando il precedente è al 30-50%;
   - uscite 40-50% più corte;
   - una sola direzione nei tagli;
   - tenuta di una riga: 0,5 s + 0,3 s a parola;
   - easing diversi per ruolo.
5. **Nota.** `recipes/<slug>.md` con `### COMPOSED_OF` e i `[[link]]`, la tabella dei tempi e le ragioni.
6. **Verifica.**
   1. `node motion-knowledge/scripts/aggiorna.mjs --hf`: valida la ricetta (fps, limiti, sovrapposizioni).
   2. `node motion-knowledge/scripts/anteprime.mjs recipe--<slug> --frames ...`: scegli fotogrammi su entrate, tenuta e uscite.
7. **Motore.**
   - Remotion: composizione `recipe--<slug>` in `runtimes/remotion/index.tsx`.
   - HyperFrames: `build/hyperframes/recipe--<slug>/`, con un clip per livello; spostando il clip si spostano i segmenti.
   - In una produzione esistente, importa il componente o il modulo invece di copiare.
