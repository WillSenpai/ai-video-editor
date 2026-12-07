# Repertorio Lemo-Opuscar per AI Video Editor

Il pacchetto contiene lo snapshot completo dei file versionati del repository, con 100 schede di stile e un catalogo per categorie originali, sottocategorie d’uso e tipologie di codice. Apri CATALOGO.md per consultarlo oppure catalogo.json per usarlo dagli agenti. Il JSON conserva i metadati originali e aggiunge percorsi, ID e impronte SHA-256.

## Integrazione

1. Estrai questa cartella sotto produzione/ e collega CATALOGO.md dal tuo repertorio-motion.md.
2. Il regista sceglie un ID lemo/<slug>, legge la relativa STYLE.md e definisce le scene sui cue della tua voce.
3. L’animatore copia nella cartella della produzione i moduli della demo utili e le risorse referenziate, mantenendo i percorsi relativi. Le demo hanno architetture differenti. Per ciascuna, consulta DEMO.md e i relativi script prima di avviarla.
4. Usa sorgenti/TECHNIQUE.md e sorgenti/core/ per rendering e audio. La conversione in componenti Remotion o sottocomposizioni HyperFrames richiede un adattamento per il singolo motore.
5. Verifica font, asset, formato verticale e sincronizzazione nella tua scena prima dell’export.

I sorgenti sono stati copiati e verificati byte per byte. Le demo non sono state renderizzate o convertite in un’unica API. I video distribuiti solo nelle release e le risorse scaricate dagli script richiedono il recupero indicato dalle guide originali. Nel pacchetto trovi i file effettivamente versionati, compresi strumenti e configurazioni.

## Attribuzione e licenze

Lemo-Opuscar by Lemomo (LemoLab)
https://github.com/lemomo-ai/lemo-opuscar

Il codice originale è MIT. I documenti sono CC BY-NC 4.0 con un permesso aggiuntivo per realizzare i propri film, anche commerciali, e conservare stili personalizzati. Distribuzione delle guide dentro prodotti o servizi commerciali richiede la licenza prevista dall’autore. Leggi sorgenti/LICENSE, sorgenti/REUSE.toml, sorgenti/LICENSES/ e i CREDITS di ogni demo per l’ambito preciso e le eccezioni su asset, personaggi, marchi e tracce vocali.

Memphis Diorama è di EianLu. Crayon World 3D è di 2nd1st. I sorgenti e le guide originali sono conservati senza modifiche. L’indice e questa guida d’integrazione sono aggiunte editoriali.
