# IMPROVE: migliorare una tecnica esistente

1. **Versione attuale.** Leggi la nota (sezioni 18-20), `motion-spec.json`, i `tests/*.params.json` e le anteprime `previews/*/foglio.jpg`. Copia la cartella `previews/` in `previews/_v<versione>/` prima di rigenerarla: serve per il confronto.
2. **Difetti.** Elencali con fotogramma e motore (es. «f9 HyperFrames: discendenti tagliati»). Distingui i difetti oggettivi (taglio, salto, check falliti) dal giudizio estetico.
3. **Cosa cambiare.**
   - Un parametro nuovo, con default che riproduce il comportamento attuale: versione minore.
   - Comportamento predefinito diverso: versione maggiore, da annotare in «Problemi noti».
   - Una tecnica diversa per scopo: crea una nuova tecnica con `derived_from`, oppure segna la vecchia con `replaced_by` e lo stato `deprecated`. Non cancellarla.
4. **Modifica.** Cambia la spec, o il motore condiviso e **entrambi** gli adapter se tocchi la semantica.
5. **Regressione.**
   1. `node --test motion-knowledge/tests/libreria.test.mjs`: tutti i casi `.params.json` esistenti devono passare.
   2. `anteprime.mjs` sugli stessi compId: confronta con `_v<versione>/` (stessi fotogrammi), e il SSIM tra motori non deve peggiorare.
6. **Versione.**
   - Aggiorna `version` nella spec e nel frontmatter, la tabella della sezione 20 e `updated`.
   - Ricontrolla gli stati per motore: una modifica alla semantica riporta `validated` a `implemented` finché non riguardi i fotogrammi.
7. `node motion-knowledge/scripts/aggiorna.mjs --hf`.
