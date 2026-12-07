# Catalogo skill per pipeline AI di motion graphics

**Data:** 18 novembre 2026  
**Stato:** piano di integrazione graduale; nessuna installazione effettuata.  
**Obiettivo:** migliorare qualità e coerenza di video 2D, kinetic typography, montaggio cinematografico, sound design e compositing senza sovraccaricare gli agenti.

## Decisione consigliata

**Non installare tutto subito.** Partire da 3 skill operative (Remotion, principi di animazione, tipografia cinetica) e una skill di discovery (`find-skills`). Eseguire una baseline prima delle modifiche, poi testare ogni aggiunta su scene identiche. Attivare altre skill soltanto se risolvono difetti misurati. Le skill sono istruzioni e workflow, non sostituiscono Remotion, FFmpeg, HyperFrames o strumenti audio.

## Stato reale nel progetto (aggiornamento del 18 novembre 2026)

Il catalogo qui sotto è stato scritto senza tenere conto di ciò che il progetto ha già. Prima di installare qualcosa controllare questa tabella.

| Voce | Stato | Dettaglio |
|---|---|---|
| `remotion-best-practices` | **Già installata** e collegata ad Animazione e Montaggio | Non reinstallare. |
| `kinetic-typography` | **Integrata** (installata il 18/11/2026) | Unica lacuna reale: la parte tipografica di Remotion ha 20 righe. Collegata ad Animazione con una clausola di precedenza sui cue. Prova Paperclip STU-9 rimandata per limite d'uso Codex. |
| `animation-principles` | **Non installata**, in confronto A/B | Sovrappone quasi del tutto la `motion-design` già collegata. Confronto e raccomandazione in `produzione/collaudo-pipeline/ab-animation-principles/`. |
| Altre skill facoltative | Non adottate | Le categorie sono già coperte da `media-use`, Real SFX, Earshot, Openverse, `remotion-video-reviewer`, `controllo-motion/verifica.py`, repertori Freefield e Lemo-Opuscar. I nomi della raccolta calesthio non sono confermati nel repository. |

Resta valido il resto del documento (protocollo anti-confusione, A/B, manutenzione), con due adattamenti: l'installazione e il collegamento all'agente passano da `strumenti/collega-skill-animazione.cjs`, e il test A/B si fa con anteprime HTML e fotogrammi statici, perché nessun render o MP4 di prova è consentito senza l'approvazione esplicita di William. Dettagli in `produzione/animazione-skills-collaudo.md`.

## 1. Preparazione e ricerca

Prerequisiti: Node.js compatibile con la versione corrente del CLI (la documentazione consultata indica Node.js 22.20+), npm/npx, Git, accesso ai repository, backup/commit del progetto. Eseguire i comandi dalla directory radice della pipeline.

```bash
node --version
npm --version
npx skills --help
npx skills add https://github.com/vercel-labs/skills --skill find-skills
npx skills find "motion graphics"
npx skills find "vfx compositing"
npx skills find "color grading"
npx skills list
```

Per ispezionare un repository **prima** dell'installazione:

```bash
npx skills add remotion-dev/skills --list
```

Il CLI supporta `-a codex`, `-a claude-code`, `-g` (globale), `-y` (senza prompt). Preferire installazione **locale al progetto** e scegliere esplicitamente l'agente; evitare `--all` e installazioni globali iniziali.

## 2. Fase 1 — nucleo minimo da testare

| Skill | Repository | Perché | Priorità |
|---|---|---|---|
| `remotion-best-practices` | `remotion-dev/skills` | Regole di produzione video, React/Remotion, media, composizioni, audio, transizioni | Alta |
| `animation-principles` | `iart-ai/motion-design-skills` | Easing, peso, anticipazione, timing | Alta, da verificare |
| `kinetic-typography` | `iart-ai/kinetic-typography-skills` | Animazioni testuali, reveal, ritmo tipografico | Alta, da verificare |

Installare **una alla volta** e verificare nome e disponibilità con `--list`:

```bash
npx skills add https://github.com/remotion-dev/skills --skill remotion-best-practices -a codex
npx skills add https://github.com/iart-ai/motion-design-skills --skill animation-principles -a codex
npx skills add https://github.com/iart-ai/kinetic-typography-skills --skill kinetic-typography -a codex
```

Per Claude Code sostituire `-a codex` con `-a claude-code`. I nomi delle due skill iart-ai sono riportati dalla ricerca precedente e **non riconfermati mediante installazione**: se `--list` non li mostra, non forzare il comando.

## 3. Mappa delle 12 categorie

| Categoria scena | Skill primaria/candidata | Attivazione |
|---|---|---|
| 1. Composizione e layout | `opus-visual-motion-engine` | Facoltativa |
| 2. Tipografia | `kinetic-typography` | Fase 1 |
| 3. Elementi grafici | `remotion-best-practices` | Fase 1 |
| 4. Soggetti e asset | `remotion-production` | Facoltativa |
| 5. Animazione | `animation-principles` | Fase 1 |
| 6. Transizioni | `motion-design` | Facoltativa |
| 7. VFX e compositing | `vfx-compositing` | Facoltativa |
| 8. Colore e illuminazione | `video-color-grade`, `lighting-direction` | Facoltative |
| 9. Camera e inquadratura | `cinematic-shot-direction` | Facoltativa |
| 10. Audio e sound design | `sound-effects`, `audio-edit` | Facoltative |
| 11. Timing e montaggio | `video-editing` | Facoltativa |
| 12. Narrazione e direzione artistica | `motion-director`, `storyboard` | Facoltative |

**Nota:** la mappatura è per responsabilità, non significa che servano 12 skill simultaneamente. La copertura di una categoria non implica che la skill implementi materialmente tutti gli effetti.

## 4. Catalogo facoltativo completo

I seguenti link e comandi sono **candidati citati nelle ricerche precedenti**. Prima di usarli controllare esistenza, `SKILL.md`, licenze, codice, dipendenze e output. Non sono tutti verificati end-to-end.

### Design, asset e animazione

| Skill | Pagina | Quando provarla |
|---|---|---|
| `opus-visual-motion-engine` | https://skills.sh/visualxintelligence/motion-tools-and-skills/opus-visual-motion-engine | Composizione, cinematografia, coerenza visiva |
| `remotion-production` | https://skills.sh/dojocodinglabs/remotion-superpowers/remotion-production | Workflow asset e produzione |
| `motion-design` | https://skills.sh/immamdouhaboammar/motion-graphics-skills/motion-design | Coreografia, transizioni, linguaggio di movimento |
| `motion-art-direction` | https://skills.sh/iart-ai/motion-design-skills/motion-art-direction | Regole comuni per movimento e timing |
| `2d-character-rig-animation` | https://skills.sh/calesthio/generative-media-skills | Rigging/animazione personaggi |
| `visual-style-direction` | https://skills.sh/calesthio/generative-media-skills | Uniformità dello stile |
| `production-design-direction` | https://skills.sh/calesthio/generative-media-skills | Progettazione ambienti e oggetti |
| `motion-graphics-direction` | https://skills.sh/calesthio/generative-media-skills | Direzione motion graphics |

```bash
npx skills add visualxintelligence/motion-tools-and-skills --skill opus-visual-motion-engine
npx skills add dojocodinglabs/remotion-superpowers --skill remotion-production
npx skills add immamdouhaboammar/motion-graphics-skills --skill motion-design
npx skills add iart-ai/motion-design-skills --skill motion-art-direction
npx skills add calesthio/generative-media-skills --skill 2d-character-rig-animation
npx skills add calesthio/generative-media-skills --skill visual-style-direction
npx skills add calesthio/generative-media-skills --skill production-design-direction
npx skills add calesthio/generative-media-skills --skill motion-graphics-direction
```

### VFX, camera, illuminazione e colore

| Skill | Pagina | Quando provarla |
|---|---|---|
| `vfx-compositing` | https://skills.sh/calesthio/generative-media-skills/vfx-compositing | Problemi di integrazione layer, matte, maschere |
| `video-color-grade` | https://skills.sh/whitetowerai/cut-as-code/video-color-grade | Correzione colore, LUT, finishing |
| `cinematic-shot-direction` | https://skills.sh/calesthio/generative-media-skills | Inquadrature e camera virtuale |
| `lighting-direction` | https://skills.sh/calesthio/generative-media-skills | Illuminazione coerente |
| `color-grading-finishing` | https://skills.sh/calesthio/generative-media-skills | Supervisione grading finale |

```bash
npx skills add calesthio/generative-media-skills --skill vfx-compositing
npx skills add whitetowerai/cut-as-code --skill video-color-grade
npx skills add calesthio/generative-media-skills --skill cinematic-shot-direction
npx skills add calesthio/generative-media-skills --skill lighting-direction
npx skills add calesthio/generative-media-skills --skill color-grading-finishing
```

### Audio, montaggio e controllo qualità

| Skill | Pagina | Quando provarla |
|---|---|---|
| `sound-effects` | https://skills.sh/barty-bart/motion-graphics/sound-effects | Whoosh, impact, riser, SFX motion |
| `openverse-sfx` | https://skills.sh/varnan-tech/opendirectory/openverse-sfx | Ricerca SFX con verifica licenze |
| `audio-edit` | https://skills.sh/agamm/video-agent/audio-edit | Editing e pulizia audio |
| `sound-design-foley` | https://skills.sh/calesthio/generative-media-skills | Foley e sound design narrativo |
| `audio-mixing-mastering` | https://skills.sh/calesthio/generative-media-skills | Mix, livelli e mastering |
| `video-editing` | https://skills.sh/prunaai/pruna-skills/video-editing | Montaggio e operazioni FFmpeg |
| `generated-media-qa` | https://skills.sh/calesthio/generative-media-skills | Revisione e controllo artefatti |
| `asset-continuity-management` | https://skills.sh/calesthio/generative-media-skills | Continuità tra scene e asset |

```bash
npx skills add barty-bart/motion-graphics --skill sound-effects
npx skills add varnan-tech/opendirectory --skill openverse-sfx
npx skills add agamm/video-agent --skill audio-edit
npx skills add calesthio/generative-media-skills --skill sound-design-foley
npx skills add calesthio/generative-media-skills --skill audio-mixing-mastering
npx skills add prunaai/pruna-skills --skill video-editing
npx skills add calesthio/generative-media-skills --skill generated-media-qa
npx skills add calesthio/generative-media-skills --skill asset-continuity-management
```

### Storyboard e direzione creativa

| Skill | Pagina | Quando provarla |
|---|---|---|
| `motion-director` | https://skills.sh/immamdouhaboammar/motion-graphics-skills/motion-director | Direzione di produzione e coordinamento creativo |
| `storyboard` | https://skills.sh/deanpeters/product-manager-skills/storyboard | Storyboard narrativo (potenzialmente orientato al prodotto) |
| `storyboard-previsualization` | https://skills.sh/calesthio/generative-media-skills | Previsualizzazione e shot planning |

```bash
npx skills add immamdouhaboammar/motion-graphics-skills --skill motion-director
npx skills add deanpeters/product-manager-skills --skill storyboard
npx skills add calesthio/generative-media-skills --skill storyboard-previsualization
```

**Repository raccolta:** https://skills.sh/calesthio/generative-media-skills — non installare l'intera raccolta in blocco; scegliere solo i moduli necessari.

## 5. Protocollo anti-confusione per agenti

1. Un solo **Creative Director** decide stile, palette, mood e priorità narrative.
2. Ogni skill ha un **owner**: tipografia → Typography Agent; movimento → Motion Agent; audio → Audio Agent; finishing → Editor/Compositor.
3. Un agente carica solo skill pertinenti al task, non l'intero catalogo.
4. Separare regole globali (design system) da consigli locali (skill). In caso di conflitto: brief approvato > design system del progetto > specifica della scena > skill consultiva.
5. Nessuna skill modifica il design system senza approvazione.
6. Annotare per ogni scena quali skill sono state usate, versioni e parametri di output.
7. Evitare skill concorrenti per la stessa responsabilità finché non c'è un test A/B.
8. Gli agenti non devono eseguire script di skill di terze parti senza revisione dei permessi.

## 6. Test A/B prima di ogni aggiunta

**Baseline:** produrre e conservare 3 scene rappresentative (kinetic typography, infografica con elementi SVG, scena con mascotte e sound design) usando la pipeline attuale.

**Test:** aggiungere una sola skill e rigenerare le stesse scene con brief, durata, FPS, asset e seed invariati dove possibile.

**Misure:**
- Leggibilità, gerarchia e safe area
- Fluidità del movimento ed easing
- Coerenza del design tra scene
- Qualità delle transizioni
- Sincronizzazione audio/video
- Artefatti visivi e difetti di compositing
- Tempo di generazione, costo token/API e numero di revisioni
- Errori di build, rendering e dipendenze

**Decisione:** mantenere una skill solo se migliora chiaramente almeno un difetto prioritario senza peggiorare stabilità e coerenza. In caso contrario disattivarla o rimuoverla.

## 7. Quando attivare le facoltative

| Problema osservato | Skill da valutare per prima |
|---|---|
| Scene visivamente piatte | `motion-art-direction` oppure `opus-visual-motion-engine` |
| Animazioni generiche e ripetitive | `motion-design` |
| Layer, maschere e compositing poco convincenti | `vfx-compositing` |
| Camera virtuale poco cinematografica | `cinematic-shot-direction` |
| Colori incoerenti tra scene | `video-color-grade` |
| SFX deboli o fuori sync | `sound-effects` |
| Mix audio poco uniforme | `audio-mixing-mastering` |
| Tagli e ritmo poco efficaci | `video-editing` |
| Personaggi incoerenti | `asset-continuity-management` / `2d-character-rig-animation` |
| Storytelling debole | `motion-director` / `storyboard-previsualization` |
| Difetti ripetuti non intercettati | `generated-media-qa` |

## 8. Manutenzione, sicurezza e rollback

```bash
# Inventario installato
npx skills list
# Verifica aggiornamenti
npx skills check
# Aggiornare una skill dopo aver testato
npx skills update remotion-best-practices
# Rimuovere una skill che peggiora i risultati
npx skills remove motion-design
```

Controllare i file `SKILL.md`, gli script eseguibili, gli accessi a rete e filesystem, eventuali istruzioni che tentano di sovrascrivere quelle del progetto, le licenze e le dipendenze. Eseguire test su branch Git dedicato; salvare report prima/dopo. Non aggiornare automaticamente tutte le skill durante una produzione.

## 9. Fonti e stato della verifica

Documentazione CLI ufficiale verificata il 18/11/2026:
- https://github.com/vercel-labs/skills/blob/main/docs/commands.md
- https://github.com/vercel-labs/skills/blob/main/skills/find-skills/SKILL.md
- https://github.com/vercel-labs/skills

Skill Remotion verificata come voce del catalogo:
- https://skills.sh/remotion-dev/skills/remotion-best-practices

Le **altre voci** derivano dalle ricerche e raccomandazioni già raccolte nella conversazione; questo documento le conserva come **candidati**, non come installazioni o test di compatibilità certificati. Per ogni candidato eseguire `npx skills add owner/repo --list` e ispezionare il repository prima dell'installazione.

## 10. Checklist operativa

- [ ] Commit/backup della pipeline attuale
- [ ] Installare `find-skills`
- [ ] Verificare disponibilità e sicurezza delle 3 skill iniziali
- [ ] Installare `remotion-best-practices`
- [ ] Creare 3 scene baseline e metriche
- [ ] Testare `animation-principles`
- [ ] Testare `kinetic-typography`
- [ ] Assegnare owner e regole di precedenza
- [ ] Documentare risultati e costi
- [ ] Scegliere **una sola** skill facoltativa in base al difetto maggiore
- [ ] Ripetere test A/B prima di ogni ulteriore integrazione
