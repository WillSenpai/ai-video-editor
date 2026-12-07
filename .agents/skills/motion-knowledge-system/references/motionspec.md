# MotionSpec 1.0

Schema: `motion-knowledge/schema/motionspec.schema.json`. Validatore: `motion-knowledge/scripts/valida.mjs`, che controlla lo schema, la semantica e i `validation.checks`. Esempio completo: `library/techniques/masked-text-reveal/motion-spec.json`.

## Campi
| Campo | Contenuto |
|---|---|
| `schemaVersion`, `id` (`motion-NNN`), `slug`, `name`, `category`, `version` | identità |
| `canvas` | `width`, `height`, `fps`, `aspectRatio` |
| `duration` | fotogrammi interi o `{"param": "durationInFrames"}` (parametro `integer`) |
| `parameters` | `{id: {type, default, label, min, max, step, unit, options, suggested}}`; tipi: `string`, `integer`, `number`, `boolean`, `enum`, `color`, `easing` |
| `elements` | `{id, type, parent, text, style, attrs, split}`; tipi: `frame`, `mask`, `text`, `text-split`, `shape` (div: larghezza, altezza, colore, `borderRadius`), `svg` (attributo `viewBox`), `path` (attributi `d`, `stroke`, `strokeWidth`, `fill`, `strokeLinecap`…; `pathLength` = 1 automatico) |
| `tracks` | `{element, property, unit, stagger, enabledBy, keyframes: [{t, value, easing}]}` |
| `playback` | `reverseWhen: {param, equals}` + `reverseEasing`: la fase out è l'inverso temporale |
| `states`, `constraints`, `requires`, `validation.checks` | comportamento iniziale e finale, vincoli, dipendenze (slug), asserzioni |

## Valori
- `t` è il tempo normalizzato 0-1 sulla durata (sulla durata della singola lettera se c'è `stagger`). Viene convertito in **fotogrammi interi** con `Math.round`.
- Un valore può essere un numero, `[x, y]` o un riferimento: `{"param": "p"}`, `{"param": "p", "scale": k}`, `{"param": "distance", "direction": "direction"}` (vettore di partenza: up → `[0, +d]`), `{"param": "fontSize", "unit": "px"}`, `{"param": "forma", "map": {"cerchio": "M…", …}}` (solo su enum: la `map` deve coprire tutte le opzioni, e vale anche per i valori dei keyframe).
- Proprietà: `translate` (`%` del box o `px`), `opacity`, `scale`, `rotate` (gradi), `blur` (px), `trim` (`[inizio, fine]` in 0..1, solo su `path`: Trim Paths di After Effects).
- Su un `path` sono ammessi solo `trim` e `opacity`; i movimenti vanno sull'`svg`. Un `path` con `trim` deve avere un solo sotto-tracciato (un solo `M`).
- Easing: nomi GSAP (`power1-4`, `sine`, `expo`, `circ`, `back`, `bounce` con `.in`, `.out`, `.inOut`), `cubic-bezier(...)`, `spring(z)`. L'easing sta sul keyframe d'**arrivo** del segmento.
- Fase out: i keyframe sono invertiti nel tempo e ogni segmento usa `reverseEasing` (o lo specchio esatto della curva).

## Durata e fotogrammi
Si segue la convenzione di After Effects: una durata di D fotogrammi occupa i fotogrammi `0..D-1`. Una tecnica di 30 fotogrammi a 30 fps dura quindi esattamente 1 s: Remotion registra `durationInFrames = D`, HyperFrames usa `data-duration = D/fps`. `t = 1` cade sul fotogramma `D-1` (con lo stagger, sull'ultimo della finestra di ciascun figlio). Nei check, `"frame": "end"` indica `D-1`. Una ricetta può far partire un segmento al fotogramma `start + D` del precedente.
- **`maskPath`** (proprietà di traccia): maschera a forma libera. `value` = tracciato SVG (stringa che inizia con M, stesso numero di comandi e punti in tutti i keyframe); campi di traccia opzionali `maskFeather` (px), `maskInvert` (bool, anche {param}), `maskViewBox` [w,h]. Vedi la tecnica `freeform-mask-reveal`.
- **`repeater`** (tipo di elemento) e **`step`** (campo di traccia): vedi `adapters.md`. `count` = numero di copie (intero o {param}); `step` = incremento per copia di una traccia su un repeater o un text-split; `checks` con `child: 0 | "last"`.
