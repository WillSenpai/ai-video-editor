---
name: motion-knowledge-system
description: Libreria di tecniche di motion design (vault Obsidian motion-knowledge/) con MotionSpec, implementazioni HyperFrames (anche 3D vero in Three.js), ricerca via Graphify e indice. Usala per qualsiasi animazione o motion graphics da creare, cercare, comporre, migliorare o imparare (tutorial After Effects, video di riferimento, descrizione), prima di scrivere codice di animazione da zero.
---

# Motion Knowledge System

Vault: `motion-knowledge/` (apribile in Obsidian). Prima **cerca e riusa**, poi implementa. Una tecnica non è archiviata finché `verifica-recupero` non la ritrova.

## Modalità (una skill, quattro modi)

| Richiesta | Modo | Riferimento da leggere |
|---|---|---|
| «Impara questa tecnica», tutorial, video, descrizione nuova | LEARN | `references/learn.md` |
| «Quali animazioni ho per…», «trova…» | SEARCH | `references/search.md` |
| Scena, titolo, video da costruire con più tecniche | COMPOSE | `references/compose.md` |
| «Migliora / correggi / varia questa animazione» | IMPROVE | `references/improve.md` |

Leggi solo il riferimento del modo attivo. Formato dei dati: `references/motionspec.md`. Motori: `references/adapters.md`. Controlli e stati: `references/qa.md`. Scene 3D (Three.js): `references/3d.md`.

**Motore unico: HyperFrames** (scelta di William, 27/11/2026). Le tecniche nuove si costruiscono e si controllano solo in HyperFrames; Remotion resta per le tecniche esistenti ma non si aggiorna più e non si usa per i confronti. Il controllo automatico è il **determinismo**: `anteprime.mjs` disegna i fotogrammi due volte, la seconda in ordine inverso, e le due passate devono coincidere.

## Comandi (dalla radice del workspace `AI Video Editor/`)

```bash
node motion-knowledge/scripts/cerca.mjs "domanda in italiano" [--motore remotion|hyperframes]
node motion-knowledge/scripts/aggiorna.mjs [--hf]        # indice, validazione, test, grafo, prova di recupero
node motion-knowledge/scripts/build-hyperframes.mjs       # rigenera i progetti HyperFrames dalle spec
node motion-knowledge/scripts/anteprime.mjs <compId>      # fotogrammi HyperFrames in due passate + controllo di determinismo
```

## Regole non negoziabili

1. **Cerca prima** (`cerca.mjs`): se esiste una tecnica o un preset, adattalo con i parametri o crea una variante (`tests/<nome>.params.json`). Non duplicare con un altro nome.
2. **Una sola matematica**: easing e interpolazioni stanno in `runtimes/shared/`; gli adapter non reimplementano curve.
3. **Stato per motore** (`status_hyperframes`; `status_remotion` solo per le tecniche storiche, `not_implemented` per le 3D). `validated` richiede fotogrammi guardati e determinismo; `production_ready` richiede anche il render video, possibile solo dopo che William approva lo storyboard (AGENTS.md). Una spec che compila non è un'animazione validata.
4. **Niente render MP4** senza approvazione. Anteprime = immagini (`anteprime.mjs`), `hyperframes check`.
5. **Onestà sulle fonti**: non dichiarare di aver visto un video che non hai analizzato (usa la skill `eyes` per vederlo); distingui l'osservato dallo stimato e conserva l'attribuzione.
6. **Graphify** si chiama con `strumenti\graphify.cmd`, oppure tramite gli script: lo shim `graphify.exe` è bloccato da Windows. La ricerca usa `--no-doc-demotion`; se Graphify manca, `cerca.mjs` ripiega sull'indice e lo dichiara.
7. Le note devono avere il titolo `## Ricerca · parole IT e EN` e i titoli `### REQUIRES` / `### RELATED_TO` / … con `[[link]]`: Graphify legge solo titoli e link, non il frontmatter.
8. Skill da affiancare: `motion-design`, `kinetic-typography`, `motion-doctrine`, `cut-the-curve` (regole di stile e tempi), `hyperframes` (API del motore, `references/types/3d.md` per il 3D), `eyes` (analisi dei video).
