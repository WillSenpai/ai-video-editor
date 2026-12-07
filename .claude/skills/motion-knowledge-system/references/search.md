# SEARCH: trovare ciò che esiste

1. **Riformula nel lessico tecnico.** La ricerca confronta parole, non significati: sei tu a portare la semantica. Traduci la richiesta nei termini del motion design (es. «parola che sale da sotto un bordo» → «testo maschera reveal entrata»; «scritta che compare una lettera alla volta» → «lettere stagger sequenza»).
   - Se i risultati sono deboli, prova 2-3 formulazioni diverse, in italiano e in inglese.
   - Misura del limite (`verifica-recupero.mjs`): le parafrasi senza parole chiave vengono trovate in 0-1 casi su 3, a seconda di quante voci condividono le stesse parole.
2. `node motion-knowledge/scripts/cerca.mjs "<intento>" [--motore remotion|hyperframes] [--json]`
   - Combina Graphify (nodi iniziali di `graphify query --no-doc-demotion` sul grafo del vault) e `index.json` (keywords, nome, categoria). Ogni risultato mostra il punteggio di entrambi i canali.
   - Se Graphify non è disponibile, lo script lo dichiara e usa solo l'indice: non bloccarti.
3. Per i candidati, leggi **solo** la nota (`techniques/<slug>.md`), sezioni 12-15 e 18-19, e la spec se devi adattarla.
4. Riporta all'utente: nome e id, stato per motore, limiti, anteprime (`previews/*/foglio.jpg`), se è un riferimento (`reference_only`, preset in `produzione/preset-motion/`) e i file.
5. Relazioni tipizzate (REQUIRES, COMPOSABLE_WITH, ALTERNATIVE_TO, …): stanno in `motion-knowledge/index.json` → `relazioni`. Graphify le vede solo come link non tipizzati.
6. Domande sul codice della libreria: `strumenti\graphify.cmd query "<domanda>" --graph motion-knowledge/graphify-out/graph.json`; per le note aggiungi `--no-doc-demotion`.
