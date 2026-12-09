"""CLI unica del Sistema Intelligente di Produzione Audio. Uscita JSON su stdout.

Uso:  audio.cmd <comando> [opzioni]      (oppure il Python 3.11 di uv con questo file)
Comandi: doctor, import, search, analyze, verify-license, set-license, sources, recommend-sfx,
         recommend-music, plan, render-mix, audit-mix, credits, rebuild-index, integrity, report
"""
from __future__ import annotations

import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEPS = HERE.parent / "audio-pipeline" / ".deps"
for p in (str(HERE), str(DEPS)):
    if p not in sys.path:
        sys.path.insert(0 if p == str(HERE) else len(sys.path), p)

import argparse  # noqa: E402
import json  # noqa: E402


def out(obj):
    sys.stdout.reconfigure(encoding="utf-8")
    print(json.dumps(obj, ensure_ascii=False, indent=2, default=str))


def doctor():
    import shutil
    from audiosys import core, registry
    res = {"python": sys.version.split()[0], "deps": str(DEPS), "ffmpeg": shutil.which("ffmpeg"),
           "ffprobe": shutil.which("ffprobe")}
    for mod in ("numpy", "scipy", "soundfile", "pyloudnorm", "librosa"):
        try:
            m = __import__(mod)
            res[mod] = getattr(m, "__version__", "ok")
        except Exception as e:  # pragma: no cover
            res[mod] = f"ERRORE {type(e).__name__}: {e}"
    r = core.run(["ffmpeg", "-hide_banner", "-filters"])
    res["ffmpegFilters"] = {f: (f" {f} " in r.stdout) for f in
                            ("loudnorm", "ebur128", "sidechaincompress", "alimiter", "adelay", "amix", "acompressor")}
    p = registry.paths()
    res["archive"] = str(p["root"])
    res["assets"] = len(list(p["cards"].glob("*.json"))) if p["cards"].exists() else 0
    res["ogsfxCache"] = (core.CACHE / "ogsfx" / "index.meta.json").exists()
    res["ok"] = all(isinstance(v, str) and not v.startswith("ERRORE") for k, v in res.items()
                    if k in ("numpy", "scipy", "soundfile", "pyloudnorm", "librosa")) and bool(res["ffmpeg"])
    return res


def main(argv=None):
    ap = argparse.ArgumentParser(prog="audio", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    sp.add_parser("doctor")
    a = sp.add_parser("import", help="importa un file locale nel catalogo")
    a.add_argument("file")
    a.add_argument("--type", required=True)
    a.add_argument("--title")
    a.add_argument("--tags", default="")
    a.add_argument("--mood", default="")
    a.add_argument("--intensity")
    a.add_argument("--license", default="unknown")
    a.add_argument("--license-status", default="unknown")
    a.add_argument("--creator")
    a.add_argument("--source-url")
    a.add_argument("--attribution")
    a.add_argument("--evidence-url", help="prova della licenza (pagina del brano o della licenza)")
    a.add_argument("--evidence-note")
    a.add_argument("--dry-run", action="store_true")
    a = sp.add_parser("search")
    a.add_argument("query")
    a.add_argument("--type")
    a.add_argument("--usage")
    a.add_argument("--external", action="store_true", help="cerca anche nell'indice OGSFX in cache")
    a.add_argument("--limit", type=int, default=8)
    a = sp.add_parser("analyze")
    a.add_argument("assetId")
    a.add_argument("--music", action="store_true")
    a = sp.add_parser("verify-license")
    a.add_argument("assetId")
    a.add_argument("usage")
    a = sp.add_parser("set-license")
    a.add_argument("assetId")
    a.add_argument("status")
    a.add_argument("--evidence-url")
    a.add_argument("--note")
    a = sp.add_parser("sources")
    a.add_argument("action", choices=["refresh", "search", "import", "openverse"])
    a.add_argument("arg", nargs="?")
    a.add_argument("--intensity")
    a.add_argument("--tags", default="")
    a.add_argument("--dry-run", action="store_true")
    a = sp.add_parser("recommend-sfx")
    a.add_argument("eventType")
    a.add_argument("--usage", default="review_preview")
    a = sp.add_parser("recommend-music")
    a.add_argument("context", help="file JSON del contesto video")
    a = sp.add_parser("plan")
    a.add_argument("sceneCard")
    a.add_argument("--fps", default="30")
    a.add_argument("--voice-windows", help="JSON con [[inizio,fine],...] del parlato")
    a.add_argument("--pins", help="JSON {visualEventId: assetId}")
    a.add_argument("--disable", default="", help="id eventi visivi separati da virgola")
    a.add_argument("--usage", default="review_preview")
    a.add_argument("--progetto", help="annota gli alt scattati nel registro del progetto")
    a.add_argument("--tavolozza", help="dati/tavolozza.json (audio.py tavolozza): i cue pescano solo da qui")
    a.add_argument("--out")
    a = sp.add_parser("render-mix")
    a.add_argument("audioPlan")
    a.add_argument("outDir")
    a.add_argument("--dry-run", action="store_true")
    a = sp.add_parser("audit-mix")
    a.add_argument("file")
    a.add_argument("--profile", default="preview")
    a = sp.add_parser("credits")
    a.add_argument("audioPlan")
    a.add_argument("--usage", default="commercial_publish")
    sp.add_parser("rebuild-index")
    sp.add_parser("integrity")
    a = sp.add_parser("report")
    a.add_argument("runDir")
    # --- apprendimento: registro errori, alt, storico dei suoni (William, 07/12/2026)
    a = sp.add_parser("lezioni", help="DA LEGGERE PRIMA di lavorare sull'audio: regole ferree, alt, errori recenti")
    a.add_argument("--progetto")
    a.add_argument("--categoria", choices=["voce", "suoni", "musica"])
    a = sp.add_parser("errore", help="registra un errore (voce o suoni)")
    a.add_argument("--progetto", required=True)
    a.add_argument("--categoria", required=True, choices=["voce", "suoni", "musica"])
    a.add_argument("--sotto", required=True, help="sottocategoria (config/categorie-errori.json)")
    a.add_argument("--descrizione", required=True)
    a.add_argument("--trovato-da", default="william", choices=["william", "controllo", "claude", "studio"])
    a.add_argument("--contesto", help="musica: JSON con zEnergia, zIntonazione, deltaDb")
    a.add_argument("--causa")
    a.add_argument("--correzione")
    a.add_argument("--asset")
    a.add_argument("--evento")
    a.add_argument("--data")
    a.add_argument("--alt", action="store_true", help="crea subito l'alt (William lo ha chiesto)")
    a = sp.add_parser("suono", help="esito di un effetto: approvato, bocciato (in un contesto) o mai")
    a.add_argument("assetId")
    a.add_argument("esito", choices=["approvato", "bocciato", "mai"])
    a.add_argument("--progetto", required=True)
    a.add_argument("--evento")
    a.add_argument("--nota")
    a = sp.add_parser("ragiona", help="decisione presa su un alt scattato")
    a.add_argument("--progetto", required=True)
    a.add_argument("--alt", required=True)
    a.add_argument("--decisione", required=True, choices=["corretto", "mantenuto"])
    a.add_argument("--motivo", required=True)
    a.add_argument("--cue")
    a = sp.add_parser("chiudi-progetto")
    a.add_argument("progetto")
    a.add_argument("--nota")
    sp.add_parser("andamento", help="errori per progetto nel tempo")
    a = sp.add_parser("musica-analizza", help="calcola le impronte CLAP dei brani (una volta sola per brano)")
    a.add_argument("--forza", action="store_true")
    a = sp.add_parser("simili", help="brani del catalogo che somigliano all'ascolto a un riferimento")
    a.add_argument("riferimento", help="assetId, parte del titolo o file audio")
    a.add_argument("-n", type=int, default=10)
    a.add_argument("--da", type=float, help="usa solo il tratto del riferimento da questo secondo")
    a.add_argument("--a", type=float, help="... fino a questo secondo")
    a = sp.add_parser("cerca-musica", help="ricerca a parole (CLAP è in inglese: le parole italiane comuni vengono tradotte)")
    a.add_argument("frase")
    a.add_argument("-n", type=int, default=10)
    a = sp.add_parser("regole-musica", help="regole del volume dinamico e loro storico (si correggono da sole)")
    a.add_argument("--annulla", help="id della modifica da annullare (R001...)")
    a = sp.add_parser("momenti", help="momenti di spinta e curva del volume della musica, dalla voce montata")
    a.add_argument("--voce", required=True, help="voce montata (tempi del video)")
    a.add_argument("--parole", required=True, help="JSON con le parole: lista di {t,start,end} o caption.json con words")
    a.add_argument("--durata", type=float)
    a.add_argument("--capitoli", default="", help="inizi dei capitoli in secondi, separati da virgola")
    a.add_argument("--out", help="salva qui (es. dati/momenti-musica.json)")
    a = sp.add_parser("confronta-studio", help="correzioni implicite: curva generata contro data-automation dello Studio")
    a.add_argument("--progetto", required=True)
    a.add_argument("--momenti", required=True, help="dati/momenti-musica.json generato")
    a.add_argument("--html", required=True, help="index.html del progetto HyperFrames")
    a.add_argument("--clip", required=True, help="id del clip musicale")
    a.add_argument("--prova", action="store_true", help="mostra senza registrare")
    a = sp.add_parser("parti", help="dove cambia il brano (cambi di argomento) e quale brano per ogni parte")
    a.add_argument("--voce", required=True)
    a.add_argument("--parole", required=True)
    a.add_argument("--durata", type=float)
    a.add_argument("--riferimento", help="brano o file di riferimento del video: se c'è sceglie anche i brani")
    a.add_argument("--progetto")
    a.add_argument("--momenti", help="dati/momenti-musica.json già calcolato (altrimenti lo calcola)")
    a.add_argument("--out", help="es. dati/parti-musica.json")
    a = sp.add_parser("confronta-parti", help="correzioni implicite: cambi di brano generati contro i clip dello Studio")
    a.add_argument("--progetto", required=True)
    a.add_argument("--parti", required=True, help="dati/parti-musica.json")
    a.add_argument("--html", required=True)
    a.add_argument("--prefisso", default="musica", help="prefisso degli id dei clip di musica")
    a.add_argument("--prova", action="store_true")
    a = sp.add_parser("tavolozza", help="tavolozza dei suoni del video: pochi suoni per ruolo, una famiglia sola")
    a.add_argument("--tono", default="informativo")
    a.add_argument("--musica", nargs="*", default=[], help="brani del video (assetId, titolo o file)")
    a.add_argument("--escludi", nargs="*", default=[])
    a.add_argument("--out", help="es. dati/tavolozza.json")
    args = ap.parse_args(argv)
    if args.cmd == "tavolozza":
        from audiosys import core as _c, tavolozza as tv
        t = tv.crea(args.tono, args.musica, escludi=tuple(args.escludi))
        if args.out:
            _c.write_json(Path(args.out), t)
        return out({"tono": t["tono"], "coesione": t["coesione"], "out": args.out,
                    "ruoli": {k: [f"{x['nome']} ({x['durata']} s; {', '.join(x['motivi'])})" for x in v] for k, v in t["ruoli"].items()}})
    if args.cmd in ("regole-musica", "momenti", "confronta-studio", "parti", "confronta-parti", "tavolozza"):
        from audiosys import core
    if args.cmd == "parti":
        from audiosys import momenti as mo, parti as pa
        par = core.read_json(Path(args.parole))
        if par and isinstance(par, list) and isinstance(par[0], dict) and "words" in par[0]:
            par = [w for c in par for w in c["words"]]
        mom = core.read_json(Path(args.momenti)) if args.momenti else mo.trova(Path(args.voce), par, durata=args.durata)
        durata = args.durata or mom["durata"]
        r = pa.dividi(mom["frasi"], durata, mom["momenti"])
        if args.riferimento:
            r["brani"] = pa.scegli_brani(r["parti"], args.riferimento, args.progetto)
            r["clip"] = pa.clip(r["brani"], r["parti"])
        if args.out:
            core.write_json(Path(args.out), r)
        return out({"cambi": [{k: c[k] for k in ("t", "punteggio", "zSemantica", "pausa", "ripartenza", "gancio", "testo")} for c in r["cambi"]],
                    "parti": [{"n": p["n"], "a": p["a"], "b": p["b"], "spinte": p["spinte"], "climax": p["climax"],
                               "brani": [f"{b['punteggio']:.3f} {b['titolo'][:50]} @{b['tratto']:.0f}s · {', '.join(b['motivi'][1:])}"
                                         for b in (r["brani"][p["n"] - 1]["brani"] if "brani" in r else [])]}
                              for p in r["parti"]], "out": args.out})
    if args.cmd == "confronta-parti":
        import re as _re
        from audiosys import apprendimento as ap_
        gen = core.read_json(Path(args.parti))
        src = Path(args.html).read_text(encoding="utf-8")
        inizi = sorted(float(m) for m in _re.findall(r'<audio[^>]*id="' + _re.escape(args.prefisso) + r'[^"]*"[^>]*data-start="([\d.]+)"', src))
        return out(ap_.confronta_parti(progetto=args.progetto, generati=gen["cambi"], studio=inizi,
                                       candidati=gen["candidati"], registra=not args.prova))
    if args.cmd == "regole-musica":
        from audiosys import apprendimento as ap_, momenti as mo
        if args.annulla:
            return out(ap_.annulla_regola(args.annulla))
        from audiosys import parti as pa
        return out({"momenti": mo.regole_doc(), "parti": pa.regole_doc()})
    if args.cmd == "momenti":
        from audiosys import momenti as mo
        par = core.read_json(Path(args.parole))
        if par and isinstance(par, list) and isinstance(par[0], dict) and "words" in par[0]:
            par = [w for c in par for w in c["words"]]
        cap = [float(x) for x in args.capitoli.split(",") if x.strip()]
        r = mo.trova(Path(args.voce), par, durata=args.durata, capitoli=cap)
        r["curva"] = mo.curva(r["momenti"], par, r["durata"], r["regole"])
        if args.out:
            core.write_json(Path(args.out), r)
        return out({"momenti": [{k: m[k] for k in ("tipo", "a", "b", "testo", "zEnergia", "zIntonazione", "motivo")}
                                for m in r["momenti"]], "frasi": len(r["frasi"]), "punti": len(r["curva"]),
                    "out": args.out})
    if args.cmd == "confronta-studio":
        import html as _html
        import re as _re
        from audiosys import apprendimento as ap_, momenti as mo
        gen = core.read_json(Path(args.momenti))
        src = Path(args.html).read_text(encoding="utf-8")
        tag = _re.search(r'<audio[^>]*id="' + _re.escape(args.clip) + r'"[^>]*>', src)
        if not tag:
            return out({"errore": f"clip {args.clip} non trovato"})
        attr = dict(_re.findall(r'(data-[\w-]+)="([^"]*)"', tag.group(0)))
        if "data-automation" not in attr:
            return out({"errore": "il clip non ha data-automation"})
        auto = json.loads(_html.unescape(attr["data-automation"]))
        inizio = float(attr.get("data-start", 0))
        info = gen.get("automazione", {}).get(args.clip, {})
        mod = mo.da_automazione(auto, inizio, info.get("guadagnoDb", 0.0))
        return out(ap_.confronta_studio(progetto=args.progetto, generata=gen["curva"], modificata=mod,
                                        frasi=[f for f in gen["frasi"] if f["a"] >= inizio], momenti_=gen["momenti"],
                                        registra=not args.prova))
    if args.cmd in ("musica-analizza", "simili", "cerca-musica"):
        from audiosys import somiglianza as so
        if args.cmd == "musica-analizza":
            return out({"analizzati": so.analizza_tutti(forza=args.forza)})
        if args.cmd == "simili":
            return out(so.simili(args.riferimento, n=args.n, da=args.da, a=args.a))
        return out(so.cerca_testo(args.frase, n=args.n))
    if args.cmd in ("lezioni", "errore", "suono", "ragiona", "chiudi-progetto", "andamento"):
        from audiosys import apprendimento as ap_
        if args.cmd == "lezioni":
            return out(ap_.lezioni(args.progetto, args.categoria))
        if args.cmd == "errore":
            return out(ap_.registra_errore(progetto=args.progetto, categoria=args.categoria, sotto=args.sotto,
                                           descrizione=args.descrizione, trovato_da=args.trovato_da, causa=args.causa,
                                           correzione=args.correzione, asset=args.asset, evento=args.evento,
                                           data=args.data, crea_alt=args.alt,
                                           contesto=json.loads(args.contesto) if args.contesto else None))
        if args.cmd == "suono":
            return out(ap_.esito_suono(asset=args.assetId, esito=args.esito, progetto=args.progetto, evento=args.evento,
                                       nota=args.nota))
        if args.cmd == "ragiona":
            return out(ap_.ragiona(progetto=args.progetto, alt=args.alt, decisione=args.decisione, motivo=args.motivo,
                                   cue=args.cue))
        if args.cmd == "chiudi-progetto":
            return out(ap_.chiudi_progetto(args.progetto, args.nota))
        return out(ap_.andamento())

    from audiosys import core, registry
    if args.cmd == "doctor":
        return out(doctor())
    if args.cmd == "import":
        r = registry.import_file(Path(args.file), type=args.type, title=args.title,
                                 tags=[t for t in args.tags.split(",") if t], mood=[m for m in args.mood.split(",") if m],
                                 intensity=args.intensity, license=args.license, license_status=args.license_status,
                                 creator=args.creator, attribution_text=args.attribution,
                                 source={"sourceUrl": args.source_url} if args.source_url else None, dry_run=args.dry_run,
                                 evidence=[{"type": "manual", "url": args.evidence_url, "date": core.now_iso()[:10],
                                            "note": args.evidence_note}] if args.evidence_url else None)
        return out({"status": r["status"], "assetId": r["assetId"]})
    if args.cmd == "search":
        from audiosys.search import search_local
        res = {"local": search_local(args.query, type=args.type, usage=args.usage, limit=args.limit)}
        if args.external or not res["local"]:
            from audiosys import sources
            try:
                res["ogsfx"] = sources.ogsfx_search(args.query, limit=args.limit)
            except FileNotFoundError as e:
                res["ogsfx"] = str(e)
        return out(res)
    if args.cmd == "analyze":
        card = registry.analyze_card(registry.get(args.assetId), music=args.music or None)
        registry.save_card(card)
        return out(card["analysis"])
    if args.cmd == "verify-license":
        from audiosys.licensing import verify_license
        return out(verify_license(registry.get(args.assetId), args.usage))
    if args.cmd == "set-license":
        ev = {"type": "manual", "url": args.evidence_url, "date": core.now_iso()[:10], "note": args.note} if args.evidence_url else None
        return out(registry.set_license(args.assetId, status=args.status, evidence=ev, note=args.note)["licensing"])
    if args.cmd == "sources":
        from audiosys import sources
        if args.action == "refresh":
            return out(sources.ogsfx_refresh())
        if args.action == "search":
            return out(sources.ogsfx_search(args.arg))
        if args.action == "openverse":
            return out(sources.openverse_search(args.arg))
        r = sources.ogsfx_import(args.arg, intensity=args.intensity, tags=[t for t in args.tags.split(",") if t],
                                 dry_run=args.dry_run)
        return out({k: v for k, v in r.items() if k != "card"})
    if args.cmd == "recommend-sfx":
        from audiosys.search import search_local
        from audiosys.timeline import rules
        rule = rules()["eventi"].get(args.eventType)
        if not rule:
            return out({"error": f"evento sconosciuto: {args.eventType}"})
        if not rule.get("query"):
            return out({"eventType": args.eventType, "recommendation": "silenzio", "reason": rule.get("motivo")})
        return out({"eventType": args.eventType, "rule": rule,
                    "candidates": search_local(rule["query"], type="sfx", usage=args.usage, limit=5,
                                               evento=args.eventType)})
    if args.cmd == "recommend-music":
        from audiosys.recommend import recommend_music
        return out(recommend_music(core.read_json(Path(args.context))))
    if args.cmd == "plan":
        from audiosys import timeline
        p = timeline.plan(core.read_json(Path(args.sceneCard)), fps=args.fps,
                          voice_windows=core.read_json(Path(args.voice_windows)) if args.voice_windows else (),
                          pins=core.read_json(Path(args.pins)) if args.pins else None,
                          disabled=tuple(x for x in args.disable.split(",") if x), usage=args.usage,
                          progetto=args.progetto,
                          tavolozza=core.read_json(Path(args.tavolozza)) if getattr(args, "tavolozza", None) else None)
        errs = timeline.validate_plan(p)
        if args.out:
            core.write_json(Path(args.out), p)
        if p["alt"]:
            print("ALT: fermati e ragiona su ogni alt prima del mix (audio.cmd ragiona ...)", file=sys.stderr)
        return out({"errors": errs, **p} if not args.out else
                   {"errors": errs, "summary": p["summary"], "alt": p["alt"], "out": args.out})
    if args.cmd == "render-mix":
        from audiosys.mix import render_mix
        return out(render_mix(core.read_json(Path(args.audioPlan)), Path(args.outDir), dry_run=args.dry_run))
    if args.cmd == "audit-mix":
        from audiosys.mix import audit_mix, profiles
        return out(audit_mix(Path(args.file), profiles()[args.profile]))
    if args.cmd == "credits":
        from audiosys.recommend import credits
        return out(credits(core.read_json(Path(args.audioPlan)), args.usage))
    if args.cmd == "rebuild-index":
        return out(registry.rebuild_index())
    if args.cmd == "integrity":
        return out(registry.integrity_check())
    if args.cmd == "report":
        return out(core.read_json(Path(args.runDir) / "report-tecnico.json"))


if __name__ == "__main__":
    main()
