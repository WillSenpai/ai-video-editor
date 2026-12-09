"""Test unitari e d'integrazione del sistema audio. Eseguire con:  audio-test.cmd  (oppure python -m unittest)
Usano un archivio temporaneo: il catalogo reale non viene toccato."""
from __future__ import annotations

import os
import shutil
import stat
import sys
import tempfile
import unittest
from fractions import Fraction
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE))
sys.path.append(str(HERE.parent / "audio-pipeline" / ".deps"))

import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402

from audiosys import core, licensing, mix, registry, search, timeline  # noqa: E402

SR = core.SR


def synth_click(path: Path, lead: float = 0.05, dur: float = 0.4, freq: float = 1800.0, seed: int = 0):
    """SFX sintetico: silenzio iniziale noto, poi un transiente netto con coda."""
    n = int(dur * SR)
    x = np.zeros(n, np.float32)
    s = int(lead * SR)
    t = np.arange(n - s) / SR
    x[s:] = (0.8 * np.sin(2 * np.pi * (freq + seed * 37) * t) * np.exp(-t * 25)).astype(np.float32)
    sf.write(path, x, SR, subtype="PCM_24")
    return path


class Base(unittest.TestCase):
    solo_pacchetto = False   # i test storici usano suoni sintetici senza pacchetto

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="audiosys-test-"))
        self.arch = self.tmp / "archivio"
        # politica e registro di apprendimento temporanei: quelli reali non vengono toccati
        pol = core.read_json(core.CONFIG / "politica-audio.json")
        pol["soloPacchetto"]["attivo"] = self.solo_pacchetto
        pol["soloPacchetto"]["pack"] = "pacchetto-test"
        pol["soloPacchetto"]["altreFonti"] = []
        core.write_json(self.tmp / "politica.json", pol)
        self._env = {k: os.environ.get(k) for k in ("AUDIOSYS_POLITICA", "AUDIOSYS_APPRENDIMENTO", "AUDIOSYS_MOMENTI", "AUDIOSYS_PARTI")}
        core.write_json(self.tmp / "parti.json", core.read_json(core.CONFIG / "parti-musica.json"))
        os.environ["AUDIOSYS_PARTI"] = str(self.tmp / "parti.json")
        core.write_json(self.tmp / "momenti.json", core.read_json(core.CONFIG / "momenti-musica.json"))
        os.environ["AUDIOSYS_MOMENTI"] = str(self.tmp / "momenti.json")
        os.environ["AUDIOSYS_POLITICA"] = str(self.tmp / "politica.json")
        os.environ["AUDIOSYS_APPRENDIMENTO"] = str(self.tmp / "apprendimento")

    def tearDown(self):
        for k, v in self._env.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v
        for p in self.tmp.rglob("*"):
            try:
                p.chmod(stat.S_IWRITE | stat.S_IREAD)
            except OSError:
                pass
        shutil.rmtree(self.tmp, ignore_errors=True)

    def add(self, name, lic="CC0-1.0", status="verified", **kw):
        f = synth_click(self.tmp / f"{name}.wav", dur=kw.pop("dur", 0.4), seed=len(name) + kw.pop("seed", 0))
        ev = [{"type": "test", "url": None, "date": "2026-11-23", "note": "test"}] if status == "verified" else []
        return registry.import_file(f, type=kw.pop("type", "sfx"), title=name, license=lic, license_status=status,
                                    evidence=ev, archive=self.arch, **kw)


class TestLicensing(Base):
    def test_pending_review_internal_only(self):
        a = self.add("pop leggero", lic="Pixabay-Content-License", status="pending_review", tags=["pop"])["card"]
        self.assertTrue(licensing.verify_license(a, "internal_test")["ok"])
        self.assertTrue(licensing.verify_license(a, "review_preview")["ok"])
        r = licensing.verify_license(a, "commercial_publish")
        self.assertFalse(r["ok"])
        self.assertIn("licenseStatus=pending_review", r["reasons"][0])

    def test_verified_cc0_commercial_ok_and_nc_blocked(self):
        a = self.add("whoosh", tags=["whoosh"])["card"]
        self.assertTrue(licensing.verify_license(a, "commercial_publish")["ok"])
        b = self.add("nc", lic="CC-BY-NC-4.0", attribution_text="x by y", seed=3)["card"]
        r = licensing.verify_license(b, "commercial_publish")
        self.assertFalse(r["ok"])
        self.assertTrue(any("commercial=prohibited" in x for x in r["reasons"]))

    def test_attribution_required_without_text_blocks(self):
        a = self.add("by", lic="CC-BY-4.0", seed=5)["card"]
        self.assertFalse(licensing.verify_license(a, "commercial_publish")["ok"])

    def test_unknown_permission_values(self):
        p = licensing.permissions_for("licenza-strana")
        self.assertEqual(p["commercial"], "unknown")
        self.assertIsNone(p["attributionRequired"])

    def test_verified_without_evidence_invalid(self):
        f = synth_click(self.tmp / "x.wav")
        with self.assertRaises(ValueError):
            registry.import_file(f, type="sfx", license="CC0-1.0", license_status="verified", archive=self.arch)


class TestRegistry(Base):
    def test_import_dedup_immutable_rebuild_integrity(self):
        r1 = self.add("click ui", tags=["click", "ui"])
        self.assertEqual(r1["status"], "imported")
        card = r1["card"]
        store = registry.store_path(card, self.arch)
        self.assertEqual(core.sha256_file(store), card["file"]["sha256"])
        self.assertFalse(os.access(store, os.W_OK), "l'originale deve essere in sola lettura")
        # stessa sorgente copiata altrove: duplicato, nuova posizione registrata
        copy = self.tmp / "copia" / "click.wav"
        copy.parent.mkdir()
        shutil.copy(self.tmp / "click ui.wav", copy)
        r2 = registry.import_file(copy, type="sfx", archive=self.arch)
        self.assertEqual(r2["status"], "duplicate")
        self.assertEqual(r2["assetId"], card["assetId"])
        self.assertEqual(len(registry.get(card["assetId"], self.arch)["locations"]), 2)
        # durata misurata
        self.assertAlmostEqual(card["file"]["durationSeconds"], 0.4, places=2)
        self.assertAlmostEqual(card["timing"]["transientSeconds"], 0.05, delta=0.002)
        # ricostruzione dell'indice dalle schede
        self.assertEqual(registry.rebuild_index(self.arch)["indexed"], 1)
        self.assertEqual(registry.find_by_sha(card["file"]["sha256"], self.arch)["assetId"], card["assetId"])
        # integrità: alterazione rilevata
        store.chmod(stat.S_IWRITE | stat.S_IREAD)
        store.write_bytes(store.read_bytes() + b"x")
        self.assertEqual(registry.integrity_check(self.arch)["problems"][0]["problem"], "checksum diverso")

    def test_dry_run_writes_nothing(self):
        f = synth_click(self.tmp / "d.wav")
        r = registry.import_file(f, type="sfx", dry_run=True, archive=self.arch)
        self.assertEqual(r["status"], "dry-run")
        self.assertFalse((self.arch / "schede").exists())

    def test_reject_non_audio_and_bad_type(self):
        t = self.tmp / "a.txt"
        t.write_text("x")
        with self.assertRaises(ValueError):
            registry.import_file(t, type="sfx", archive=self.arch)
        with self.assertRaises(ValueError):
            registry.import_file(synth_click(self.tmp / "b.wav"), type="video", archive=self.arch)

    def test_path_traversal_guard(self):
        with self.assertRaises(ValueError):
            core.safe_child(self.tmp, "..", "fuori.wav")


class TestSearch(Base):
    def test_parse_natural_language(self):
        p = search.parse_query("whoosh morbido di mezzo secondo")
        self.assertEqual(p["concepts"], ["whoosh"])
        self.assertEqual(p["intensity"], "low")
        self.assertEqual(p["duration"], 0.5)
        q = search.parse_query("impact cinematografico non aggressivo")
        self.assertIn("impact", q["concepts"])
        self.assertIn("cinematic", q["concepts"])
        self.assertEqual(q["excludeIntensity"], "high")
        self.assertEqual(search.parse_query("click 120 ms")["duration"], 0.12)

    def test_local_ranking_respects_intensity(self):
        self.add("whoosh soft", tags=["whoosh"], intensity="low")
        self.add("whoosh hard", tags=["whoosh"], intensity="high", seed=9)
        self.add("click", tags=["click"], intensity="low", seed=11)
        res = search.search_local("whoosh morbido", archive=self.arch)
        self.assertEqual(res[0]["title"], "whoosh soft")
        self.assertNotIn("click", [r["title"] for r in res])


class TestTime(unittest.TestCase):
    def test_ntsc_frames_exact(self):
        fps = timeline.parse_fps("30000/1001")
        self.assertEqual(timeline.frame_to_seconds(30, fps), Fraction(1001, 1000))
        self.assertEqual(timeline.frame_to_sample(30, fps), 48048)

    def test_no_cumulative_error_one_hour(self):
        fps = timeline.parse_fps("30000/1001")
        frames = 107892  # ~1 h a 29,97
        exact = Fraction(frames * 1001, 30000) * SR
        self.assertEqual(timeline.frame_to_sample(frames, fps), round(exact))
        # somma ingenua in float per confronto: l'errore esiste, il nostro calcolo no
        acc = 0.0
        for _ in range(frames):
            acc += 1001 / 30000
        self.assertNotEqual(round(acc * SR), 0)
        self.assertLessEqual(abs(timeline.frame_to_sample(frames, fps) - float(exact)), 0.5)

    def test_ms_to_frame(self):
        self.assertEqual(timeline.ms_to_frame(1000, Fraction(30)), 30)
        self.assertEqual(timeline.ms_to_frame(1001, Fraction(30000, 1001)), 30)


def scene(events):
    return {"revision": "t", "width": 1080, "height": 1920, "gancio": {}, "scenes": [
        {"id": "S1", "start_ms": 0, "end_ms": 10000, "objective": "", "composition": "", "family": "", "acceptance": "",
         "cues": [{"id": "C", "text": "x", "start_ms": 0, "end_ms": 10, "source": "demo"}], "events": events}]}


def ev(i, ms, tech="rivelazione"):
    return {"id": f"E{i}", "cue": "C", "technique": tech, "target": "t", "start_ms": ms, "end_ms": ms + 300}


class TestPlanner(Base):
    def setUp(self):
        super().setUp()
        self.w1 = self.add("whoosh uno", tags=["whoosh"], intensity="low")["assetId"]
        self.w2 = self.add("whoosh due", tags=["whoosh"], intensity="low", seed=4)["assetId"]
        self.imp = self.add("impact soft", tags=["impact"], intensity="low", seed=7)["assetId"]

    def test_density_repeat_silence_pins(self):
        sc = scene([ev(1, 1000), ev(2, 1200), ev(3, 3000), ev(4, 5000, "dissolvenza"), ev(5, 7000)])
        p = timeline.plan(sc, fps=30, archive=self.arch, usage="commercial_publish")
        self.assertEqual(timeline.validate_plan(p), [])
        c = {x["visualEventId"]: x for x in p["cues"]}
        self.assertEqual(c["E1"]["audioRole"], "sfx")
        self.assertEqual(c["E2"]["audioRole"], "silence")          # a 0,2 s dal precedente
        self.assertIn("densità", c["E2"]["reason"])
        self.assertNotEqual(c["E3"]["assetId"], c["E1"]["assetId"])  # nessuna ripetizione entro 8 s
        self.assertEqual(c["E4"]["audioRole"], "silence")          # fade lento: silenzio deliberato
        # correzione di un solo evento senza rifare la produzione
        p2 = timeline.plan(sc, fps=30, archive=self.arch, pins={"E5": self.imp}, disabled=("E3",))
        c2 = {x["visualEventId"]: x for x in p2["cues"]}
        self.assertEqual(c2["E5"]["assetId"], self.imp)
        self.assertEqual(c2["E3"]["audioRole"], "silence")
        self.assertEqual(c2["E1"]["assetId"], c["E1"]["assetId"])   # il resto invariato

    def test_gancio(self):
        # nella zona gancio la densità è più permissiva, il volume più alto, e non conta per i secondi dopo
        sc = scene([ev(1, 0), ev(2, 300), ev(3, 700), ev(4, 1100), ev(5, 1500), ev(6, 1900), ev(7, 4200), ev(8, 5000)])
        p = timeline.plan(sc, fps=30, archive=self.arch)
        sc["gancio"] = {"fino_ms": 2500, "minGapSeconds": 0.2, "maxPerTenSeconds": 12, "gainDb": 3}
        p2 = timeline.plan(sc, fps=30, archive=self.arch)
        c = {x["visualEventId"]: x for x in p2["cues"]}
        dens = lambda q: [x for x in q["cues"] if "densità" in x.get("reason", "")]
        self.assertTrue(dens(p))                                    # senza gancio la densità zittisce
        self.assertEqual(dens(p2), [])                              # con il gancio no (archivio di prova: 3 suoni)
        self.assertTrue(c["E1"]["gancio"])
        self.assertNotIn("gancio", c["E7"])                         # dopo il gancio la finestra di 10 s riparte
        cs = {x["visualEventId"]: x for x in p["cues"]}
        self.assertEqual(c["E1"]["gainDb"], cs["E1"]["gainDb"] + 3)
        # senza la chiave «gancio» vale il gancio predefinito (primi 4 s, regole-sfx.json)
        del sc["gancio"]
        p3 = timeline.plan(sc, fps=30, archive=self.arch)
        c3 = {x["visualEventId"]: x for x in p3["cues"]}
        self.assertTrue(c3["E1"].get("gancio"))
        self.assertNotIn("gancio", c3["E8"])

    def test_voice_safety(self):
        sc = scene([ev(1, 2000, "sezione"), ev(2, 6000)])
        p = timeline.plan(sc, fps=30, archive=self.arch, voice_windows=[[1.5, 3.0], [5.5, 7.0]])
        c = {x["visualEventId"]: x for x in p["cues"]}
        self.assertEqual(c["E1"]["audioRole"], "silence")      # impatto non voice-safe sul parlato
        self.assertTrue(c["E2"]["overSpeech"])
        self.assertEqual(c["E2"]["gainDb"], -18 - 6)            # attenuazione extra sotto la voce

    def test_e09_no_long_loud_fallback(self):
        """E09: con il whoosh corto escluso per ripetizione, non si ripiega su un whoosh lungo e forte."""
        self.arch = self.tmp / "archivio-e09"   # solo whoosh: nessun ripiego corto di altro tipo
        self.add("whoosh uno", tags=["whoosh"], intensity="low")
        self.add("whoosh due", tags=["whoosh"], intensity="low", seed=4)
        lungo = self.add("whoosh cinematic", tags=["whoosh"], intensity="high", dur=5.5, seed=30)["assetId"]
        medio = self.add("whoosh lungo morbido", tags=["whoosh"], intensity="low", dur=3.0, seed=31)["assetId"]
        # tre ingressi di testo ravvicinati ma oltre minGap: w1 e w2 si esauriscono, poi resta solo il lungo
        p = timeline.plan(scene([ev(1, 1000), ev(2, 2000), ev(3, 3000)]), fps=30, archive=self.arch)
        self.assertEqual(timeline.validate_plan(p), [])
        usati = {x.get("assetId") for x in p["cues"]}
        self.assertNotIn(lungo, usati)          # intensità high su evento low, 5,5 s
        self.assertNotIn(medio, usati)          # 3 s > 3 × 0,6 s previsti
        silenzi = [x for x in p["cues"] if x["audioRole"] == "silence"]
        self.assertTrue(silenzi, [(x["visualEventId"], x.get("assetId")) for x in p["cues"]])
        self.assertTrue(any("intensità" in d or "durata" in d for s in silenzi for d in s.get("discarded", [])))

    def test_license_filter(self):
        self.add("whoosh pending", tags=["whoosh"], intensity="low", lic="Pixabay-Content-License", status="pending_review", seed=21)
        p = timeline.plan(scene([ev(1, 1000), ev(2, 4000), ev(3, 7000)]), fps=30, archive=self.arch,
                          usage="commercial_publish")
        for c in p["cues"]:
            if c["audioRole"] == "sfx":
                self.assertEqual(registry.get(c["assetId"], self.arch)["licensing"]["licenseStatus"], "verified")


class TestSyncRender(Base):
    def test_transient_lands_on_frame(self):
        """Integrazione planner → FFmpeg: il transiente cade sul frame visivo con errore < 1 ms."""
        aid = self.add("click sync", tags=["click", "ui"], intensity="low")["assetId"]
        fps = "30000/1001"
        p = timeline.plan(scene([ev(1, 1234, "zoom")]), fps=fps, archive=self.arch,
                          pins={"E1": aid})
        cue = [c for c in p["cues"] if c["audioRole"] == "sfx"][0]
        plan = {"durationSeconds": 3, "sfx": [{"assetId": aid, "startSample": cue["startSample"], "gainDb": 0}]}
        args, graph, outs = mix.build_graph(plan, self.arch)
        cmd = ["ffmpeg", "-y", "-v", "error", *args, "-filter_complex", graph]
        for name, lab in outs.items():
            cmd += ["-map", f"[{lab}]", "-c:a", "pcm_f32le", str(self.tmp / f"{name}.wav")]
        r = core.run(cmd)
        self.assertEqual(r.returncode, 0, r.stderr)
        y = core.decode(self.tmp / "stem_sfx.wav")
        a = np.abs(y)
        detected = np.flatnonzero(a >= a.max() * 0.25)[0] / SR
        expected = float(timeline.frame_to_seconds(cue["frame"], timeline.parse_fps(fps)))
        self.assertLess(abs(detected - expected), 0.001, f"rilevato {detected}, atteso {expected}")


class TestMusic(Base):
    def test_bpm_known_click_track(self):
        from audiosys import analysis
        f = self.tmp / "click120.wav"
        r = core.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
                      "aevalsrc='0.8*sin(2*PI*1000*t)*exp(-mod(t,0.5)*60)':s=48000:d=20", str(f)])
        self.assertEqual(r.returncode, 0, r.stderr)
        bpm = analysis.musical(f)["bpm"]
        self.assertTrue(abs(bpm - 120) / 120 < 0.02 or abs(bpm - 60) / 60 < 0.02 or abs(bpm - 240) / 240 < 0.02, bpm)

    def test_duck_expression_values(self):
        e = mix.duck_expression([[1.0, 2.0]], 12, 0.1, 0.0, 0.5)
        g = 10 ** (-12 / 20)
        for t, want in ((0.0, 1.0), (1.5, g), (2.25, 1 - (1 - g) * 0.5), (3.0, 1.0)):
            # eval solo sull'espressione generata dal nostro codice (test), mai su input esterni
            got = eval(e.replace("clip", "_clip"), {"t": t, "min": min, "max": max,
                                                    "_clip": lambda v, a, b: max(a, min(b, v))})
            self.assertAlmostEqual(got, want, places=3)


class TestOgsfxOffline(unittest.TestCase):
    @unittest.skipUnless((core.CACHE / "ogsfx" / "index.json").exists(), "indice OGSFX non in cache")
    def test_search_cached_index(self):
        from audiosys import sources
        res = sources.ogsfx_search("click interfaccia", limit=5)
        self.assertTrue(res)
        self.assertTrue(all(r["license"] == "CC0-1.0" for r in res))
        self.assertTrue(all("voiceover" not in r["pack"] for r in sources.ogsfx_search("voce", limit=20)))

    def test_url_allowlist(self):
        from audiosys import sources
        with self.assertRaises(ValueError):
            sources._check_url("http://raw.githubusercontent.com/x")
        with self.assertRaises(ValueError):
            sources._check_url("https://evil.example.com/x.wav")


class TestMixPipeline(Base):
    def test_render_mix_generated_signals(self):
        """Integrazione voce → ducking → mix → loudness → report, con segnali GENERATI (nessuna voce reale)."""
        v, m = self.tmp / "voce-tono.wav", self.tmp / "musica.wav"
        # "voce" sintetica: tono modulato a raffiche 0,5-2 s, 3-5 s, 6-7,5 s
        core.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
                  "aevalsrc='(between(t,0.5,2)+between(t,3,5)+between(t,6,7.5))*0.3*sin(2*PI*220*t)*(0.6+0.4*sin(2*PI*5*t))':s=48000:d=9", str(v)])
        core.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
                  "aevalsrc='0.2*sin(2*PI*110*t)+0.1*sin(2*PI*330*t)':s=48000:d=9", str(m)])
        vid = registry.import_file(v, type="voice", license="generated-test", license_status="verified",
                                   evidence=[{"type": "generated", "url": None, "date": "2026-11-23", "note": "test"}], archive=self.arch)["assetId"]
        mid = registry.import_file(m, type="music", license="generated-test", license_status="verified",
                                   evidence=[{"type": "generated", "url": None, "date": "2026-11-23", "note": "test"}], archive=self.arch)["assetId"]
        sid = self.add("click", tags=["click"])["assetId"]
        from audiosys import analysis
        win = analysis.speech_windows(core.decode(registry.store_path(registry.get(vid, self.arch), self.arch)))
        self.assertEqual(len(win), 3)
        plan = {"durationSeconds": 9, "profile": "preview", "voice": {"assetId": vid},
                "music": [{"assetId": mid, "gainDb": -8, "fadeInSeconds": 0.5, "fadeOutSeconds": 1}],
                "ducking": {"mode": "envelope", "windows": win, "reductionDb": 9},
                "sfx": [{"assetId": sid, "startSample": 48000 * 2, "gainDb": -12}]}
        rep = mix.render_mix(plan, self.tmp / "out", archive=self.arch)
        self.assertTrue(rep["automaticPass"], rep["checks"])
        self.assertAlmostEqual(rep["ducking"]["reductionMeasuredDb"], 9, delta=1.5)
        self.assertEqual(rep["status"], "prova tecnica, non approvata")
        for k in ("stem_voice", "stem_music", "stem_sfx", "master"):
            self.assertTrue((self.tmp / "out" / f"{k}.wav").exists())

    def test_course_options_carve_expander_denoise(self):
        """Opzioni dal corso Envato: incavo EQ sulla musica (misurato), expander e denoise nella catena voce."""
        v, m = self.tmp / "voce.wav", self.tmp / "tono3k.wav"
        core.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
                  "aevalsrc='between(t,1,3)*0.3*sin(2*PI*220*t)+0.002*sin(2*PI*50*t)':s=48000:d=5", str(v)])
        core.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "aevalsrc='0.2*sin(2*PI*3240*t)':s=48000:d=5", str(m)])
        ev = [{"type": "generated", "url": None, "date": "2026-11-23", "note": "test"}]
        vid = registry.import_file(v, type="voice", license="generated-test", license_status="verified", evidence=ev, archive=self.arch)["assetId"]
        mid = registry.import_file(m, type="music", license="generated-test", license_status="verified", evidence=ev, archive=self.arch)["assetId"]
        chain = mix.voice_chain({"highpassHz": 75, "denoiseDb": 8, "expander": True})
        self.assertIn("afftdn=nr=8", chain)
        self.assertIn("agate=", chain)
        levels = {}
        for carve in (0, 5):
            plan = {"durationSeconds": 5, "profile": "preview",
                    "voice": {"assetId": vid, "process": {"highpassHz": 75, "denoiseDb": 8, "expander": True}},
                    "music": [{"assetId": mid, "gainDb": -10, "carveDb": carve}]}
            out = self.tmp / f"out{carve}"
            mix.render_mix(plan, out, archive=self.arch)
            x, _ = sf.read(out / "stem_music.wav")
            levels[carve] = 20 * np.log10(np.sqrt(np.mean(np.square(x[48000:-48000]))))
        self.assertAlmostEqual(levels[0] - levels[5], 5, delta=0.6)


class TestPoliticaPacchetto(Base):
    """Solo il pacchetto di William (07/12/2026); meme e armi con criterio di tono."""
    solo_pacchetto = True

    def setUp(self):
        super().setUp()
        pk = {"kind": "local", "pack": "pacchetto-test"}
        self.mio = self.add("whoosh mio", tags=["whoosh"], intensity="low", source=pk)["assetId"]
        self.altro = self.add("whoosh altrui", tags=["whoosh"], intensity="low", seed=3,
                              source={"kind": "local", "pack": "kenney"})["assetId"]
        self.meme = self.add("meme risata", tags=["meme"], functions=["meme"], intensity="medium", seed=5, dur=1.5,
                             source=pk)["assetId"]
        self.arma = self.add("impact sparo", tags=["impact"], functions=["weapon"], intensity="high", seed=9, dur=1.5,
                             source=pk)["assetId"]

    def test_ricerca_solo_pacchetto(self):
        ids = [r["assetId"] for r in search.search_local("whoosh", type="sfx", archive=self.arch)]
        self.assertIn(self.mio, ids)
        self.assertNotIn(self.altro, ids)

    def test_pin_fuori_pacchetto_bloccato(self):
        with self.assertRaises(ValueError):
            timeline.plan(scene([ev(1, 1000)]), fps=30, archive=self.arch, pins={"E1": self.altro})

    def test_mix_fuori_pacchetto_bloccato(self):
        with self.assertRaises(ValueError):
            mix.build_graph({"durationSeconds": 2, "sfx": [{"assetId": self.altro, "startSample": 0}]}, self.arch)

    def test_meme_solo_ironico_su_battuta(self):
        e = {"id": "E1", "cue": "C", "eventType": "battuta", "target": "t", "start_ms": 1000, "end_ms": 1300}
        p = timeline.plan(scene([e]), fps=30, archive=self.arch)                  # tono informativo
        self.assertEqual(p["cues"][0]["audioRole"], "silence")
        sc = scene([e]); sc["tono"] = "ironico"
        p = timeline.plan(sc, fps=30, archive=self.arch)
        self.assertEqual(p["cues"][0].get("assetId"), self.meme)
        sc["tono"] = "scuola"
        with self.assertRaises(ValueError):
            timeline.plan(sc, fps=30, archive=self.arch, pins={"E1": self.meme})

    def test_arma_una_per_video(self):
        sc = scene([{"id": f"E{i}", "cue": "C", "eventType": "colpo_di_scena", "target": "t", "start_ms": ms,
                     "end_ms": ms + 300} for i, ms in ((1, 1000), (2, 9000))])
        sc["tono"] = "cinematografico"
        p = timeline.plan(sc, fps=30, archive=self.arch, pins={"E1": self.arma})
        self.assertEqual(p["cues"][0]["assetId"], self.arma)
        with self.assertRaises(ValueError):
            timeline.plan(sc, fps=30, archive=self.arch, pins={"E1": self.arma, "E2": self.arma})


class TestApprendimento(Base):
    def test_alt_nasce_al_secondo_progetto_e_sale_di_livello(self):
        from audiosys import apprendimento as A
        r = A.registra_errore(progetto="p1", categoria="suoni", sotto="volume-copre-voce", descrizione="whoosh sopra «gratis»", data="2026-12-01")
        self.assertIsNone(r["alt"])
        r = A.registra_errore(progetto="p2", categoria="suoni", sotto="volume-copre-voce", descrizione="hit sopra il prezzo", data="2026-12-02")
        self.assertEqual(r["alt"]["livello"], 1)
        r = A.registra_errore(progetto="p3", categoria="suoni", sotto="volume-copre-voce", descrizione="di nuovo", data="2026-12-03")
        self.assertEqual(r["alt"]["livello"], 2)
        with self.assertRaises(ValueError):
            A.registra_errore(progetto="p1", categoria="suoni", sotto="inventata", descrizione="x")

    def test_alt_scatta_sul_piano_e_va_ragionato(self):
        from audiosys import apprendimento as A
        A.registra_errore(progetto="p1", categoria="suoni", sotto="volume-copre-voce", descrizione="x", crea_alt=True)
        self.add("whoosh uno", tags=["whoosh"], intensity="low")
        p = timeline.plan(scene([ev(1, 2000)]), fps=30, archive=self.arch, voice_windows=[[1.5, 3.0]], progetto="p9")
        # -18 dB + (-6 dB sopra la voce) = -24 dB: sotto la soglia del trigger (-18), nessun alt
        self.assertEqual(p["alt"], [])
        cue = dict(p["cues"][0], gainDb=-12)
        self.assertEqual(A.alt_scattati({"cues": [cue]})[0]["alt"], "A01")
        A.segna_alt_scattati("p9", A.alt_scattati({"cues": [cue]}))
        self.assertEqual(A.chiudi_progetto("p9")["altSenzaRagionamento"], ["A01"])
        with self.assertRaises(ValueError):
            A.ragiona(progetto="p9", alt="A01", decisione="mantenuto", motivo="ok")       # motivo troppo corto
        A.ragiona(progetto="p9", alt="A01", decisione="corretto", motivo="abbassato a -24 dB, la parola resta chiara")
        self.assertEqual(A.chiudi_progetto("p9")["altSenzaRagionamento"], [])

    def test_storico_esclude_e_premia(self):
        from audiosys import apprendimento as A
        a = self.add("whoosh uno", tags=["whoosh"], intensity="low")["assetId"]
        b = self.add("whoosh due", tags=["whoosh"], intensity="low", seed=4)["assetId"]
        A.esito_suono(asset=a, esito="bocciato", progetto="p1", evento="text_enter")
        ids = [r["assetId"] for r in search.search_local("whoosh", type="sfx", archive=self.arch, evento="text_enter")]
        self.assertEqual(ids, [b])
        self.assertIn(a, [r["assetId"] for r in search.search_local("whoosh", type="sfx", archive=self.arch, evento="fast_zoom")])
        A.esito_suono(asset=b, esito="mai", progetto="p1")
        self.assertNotIn(b, [r["assetId"] for r in search.search_local("whoosh", type="sfx", archive=self.arch)])


class TestSomiglianza(Base):
    """Ricerca per somiglianza con l'impronta finta (AUDIOSYS_EMBEDDER=stub): niente download del modello."""

    def setUp(self):
        super().setUp()
        self._emb = os.environ.get("AUDIOSYS_EMBEDDER")
        os.environ["AUDIOSYS_EMBEDDER"] = "stub"

    def tearDown(self):
        if self._emb is None:
            os.environ.pop("AUDIOSYS_EMBEDDER", None)
        else:
            os.environ["AUDIOSYS_EMBEDDER"] = self._emb
        super().tearDown()

    def brano(self, nome, freq, dur=24.0):
        f = self.tmp / f"{nome}.wav"
        r = core.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i",
                      f"sine=frequency={freq}:sample_rate=48000:duration={dur}", str(f)])
        self.assertEqual(r.returncode, 0, r.stderr)
        ev = [{"type": "test", "url": None, "date": "2026-12-08", "note": "test"}]
        return registry.import_file(f, type="music", title=nome, license="generated-test", license_status="verified",
                                    evidence=ev, analyze=False, archive=self.arch)["assetId"]

    def test_brano_simile_prima_di_quello_diverso(self):
        from audiosys import somiglianza as so
        a = self.brano("grave", 110)
        b = self.brano("grave-bis", 116)
        c = self.brano("acuto", 3500)
        res = so.simili(a, archive=self.arch)["risultati"]
        ordine = [r["assetId"] for r in res]
        self.assertEqual(ordine[0], a)                      # un brano somiglia soprattutto a sé stesso
        self.assertLess(ordine.index(b), ordine.index(c))

    def test_impronta_in_cache_e_finestre(self):
        from audiosys import somiglianza as so
        a = self.brano("lungo", 220, dur=31.0)
        card = registry.get(a, self.arch)
        imp = so.impronta(card, self.arch)
        self.assertEqual(list(imp["tempi"]), [0.0, 5.0, 10.0, 15.0, 20.0])
        self.assertTrue((registry.paths(self.arch)["root"] / "impronte" / f"{card['file']['sha256']}.npz").exists())
        self.assertTrue(np.allclose(so.impronta(card, self.arch)["media"], imp["media"]))

    def test_tratto_del_riferimento_e_testo(self):
        from audiosys import somiglianza as so
        a = self.brano("tratto", 300)
        res = so.simili(a, archive=self.arch, da=5, a=20)
        self.assertEqual(res["risultati"][0]["assetId"], a)
        self.assertEqual(so.traduci("cupo e curioso, circo"), "dark e curious playful, circus")
        self.assertEqual(len(so.cerca_testo("cupo", archive=self.arch)["risultati"]), 1)


class TestMomentiMusica(Base):
    """Volume dinamico: momenti di spinta riconosciuti dalla voce e curva della musica."""

    def voce(self, frasi_spec):
        """Voce sintetica: per ogni frase (inizio, durata, frequenza, ampiezza) un tono armonico; parole finte."""
        dur = max(a + d for a, d, _, _ in frasi_spec) + 1.0
        y = np.zeros(int(dur * 16000), np.float32)
        parole = []
        for i, (a, d, f, amp) in enumerate(frasi_spec):
            t = np.arange(int(d * 16000)) / 16000
            seg = sum(amp / k * np.sin(2 * np.pi * f * k * t) for k in range(1, 6)).astype(np.float32)
            s0 = int(a * 16000)
            y[s0:s0 + seg.size] += seg
            n = 3
            for j in range(n):
                parole.append({"t": f"p{i}-{j}" + ("." if j == n - 1 else ""), "start": a + d * j / n, "end": a + d * (j + 1) / n})
        f = self.tmp / "voce.wav"
        sf.write(f, y, 16000)
        return f, parole, dur

    def test_picco_noto_diventa_climax(self):
        from audiosys import momenti
        spec = [(0.5 + 3 * i, 2.0, 140, 0.15) for i in range(10)]
        spec[8] = (0.5 + 3 * 8, 2.0, 260, 0.6)          # frase forte e acuta nell'ultimo terzo
        f, parole, dur = self.voce(spec)
        r = momenti.trova(f, parole, durata=dur)
        self.assertEqual(len(r["frasi"]), 10)
        clim = [m for m in r["momenti"] if m["tipo"] == "climax"]
        self.assertEqual(len(clim), 1)
        self.assertAlmostEqual(clim[0]["a"], 24.5, places=1)

    def test_curva_rispetta_limiti(self):
        from audiosys import momenti
        r = momenti.valori()
        parole = [{"t": "a", "start": 1.0, "end": 4.0}, {"t": "b.", "start": 4.6, "end": 8.0},
                  {"t": "c", "start": 12.0, "end": 15.0}]
        mom = [{"tipo": "climax", "a": 12.0, "b": 15.0}]
        c = momenti.curva(mom, parole, 16.0, r)
        self.assertLessEqual(max(momenti.db_a(c, t) for t in np.arange(1.0, 4.0, 0.1)), r["spintaDb"] + 1e-6)
        self.assertLessEqual(max(momenti.db_a(c, t) for t in np.arange(12.0, 15.0, 0.1)), 3.0 + 1e-6)
        self.assertAlmostEqual(momenti.db_a(c, 13.0), r["spintaDb"], places=1)        # spinta piena sul climax
        self.assertLess(momenti.db_a(c, 12.0 - r["vuotoS"] / 2), -4)                  # vuoto prima
        self.assertGreater(momenti.db_a(c, 10.0), r["respiroDb"])                     # parte senza voce
        self.assertAlmostEqual(momenti.db_a(c, 4.3), r["respiroDb"], delta=0.6)       # respiro nella pausa breve
        auto = momenti.automazione(c, -6.0, 1.0, 15.0)
        back = momenti.da_automazione(auto, 1.0, -6.0)
        self.assertAlmostEqual(momenti.db_a(back, 13.0), momenti.db_a(c, 13.0), places=1)

    def test_regole_si_correggono_con_passo_massimo_e_si_annullano(self):
        from audiosys import apprendimento, momenti
        z0 = momenti.valori()["zEnergia"]
        e = apprendimento.registra_errore(progetto="p1", categoria="musica", sotto="spinta-mancata",
                                          descrizione="qui doveva salire", contesto={"zEnergia": 0.5, "zIntonazione": 0.6})
        nuovo = momenti.valori()["zEnergia"]
        self.assertLess(nuovo, z0)
        self.assertGreaterEqual(nuovo, round(z0 * 0.9, 3) - 1e-9)                    # massimo 10% per progetto
        apprendimento.registra_errore(progetto="p1", categoria="musica", sotto="spinta-mancata",
                                      descrizione="ancora", contesto={"zEnergia": 0.5, "zIntonazione": 0.6})
        self.assertGreaterEqual(momenti.valori()["zEnergia"], round(z0 * 0.9, 3) - 1e-9)
        rid = e["regoleCorrette"][0]["id"]
        apprendimento.annulla_regola(rid)
        self.assertAlmostEqual(momenti.valori()["zEnergia"], z0)
        # spinta sbagliata alza la soglia; troppo alta aumenta la distanza
        apprendimento.registra_errore(progetto="p2", categoria="musica", sotto="spinta-sbagliata",
                                      descrizione="salita inutile", contesto={"zEnergia": 1.05, "zIntonazione": 1.5})
        self.assertGreater(momenti.valori()["zEnergia"], z0)
        d0 = momenti.valori()["distanzaVoceDb"]
        apprendimento.registra_errore(progetto="p2", categoria="musica", sotto="troppo-alta", descrizione="copre")
        self.assertGreater(momenti.valori()["distanzaVoceDb"], d0)

    def test_studio_e_alt(self):
        from audiosys import apprendimento, momenti
        frasi = [{"a": 1.0, "b": 3.0, "testo": "uno", "zEnergia": 0.7, "zIntonazione": 0.8},
                 {"a": 6.0, "b": 8.0, "testo": "due", "zEnergia": 1.4, "zIntonazione": 1.3}]
        gen = [{"t": 0.0, "db": 0.0}, {"t": 5.0, "db": 0.0}, {"t": 5.9, "db": 3.0}, {"t": 8.0, "db": 3.0}, {"t": 10.0, "db": 0.0}]
        mod = [{"t": 0.0, "db": 0.0}, {"t": 0.9, "db": 3.0}, {"t": 3.1, "db": 3.0}, {"t": 4.0, "db": 0.0},
               {"t": 5.0, "db": 0.0}, {"t": 10.0, "db": 0.0}]
        res = apprendimento.confronta_studio(progetto="s1", generata=gen, modificata=mod, frasi=frasi,
                                             momenti_=[{"a": 6.0}], registra=False)
        self.assertEqual(sorted(r["sottocategoria"] for r in res), ["spinta-mancata", "spinta-sbagliata"])
        for prog in ("s1", "s2"):
            r = apprendimento.registra_errore(progetto=prog, categoria="musica", sotto="passaggio-brusco", descrizione="taglio")
        self.assertIsNotNone(r["alt"])                                                # 2 progetti: nasce l'alt


class TestEsploraCanali(unittest.TestCase):
    def test_candidati_filtra_durata_esclusi_e_parole(self):
        import scarica_musica as sm
        conf = {"escludiTitoli": ["mix", "1 hour"], "durataMin": 60, "durataMax": 480}
        voci = [{"id": "a", "title": "Spooky Dark Halloween", "duration": 120},
                {"id": "b", "title": "Spooky Mix 1 hour", "duration": 3600},
                {"id": "c", "title": "Happy Vlog", "duration": 30},
                {"id": "d", "title": "Dark Cinematic Trailer", "duration": 200},
                {"id": "e", "title": "Corporate Upbeat", "duration": 150},
                {"id": "f", "title": "Spooky Dark Mystery", "duration": 150}]
        gia = {"https://www.youtube.com/watch?v=f"}
        out = sm.candidati(voci, conf, ["spooky", "dark", "halloween", "cinematic"], gia, 5)
        self.assertEqual([v["id"] for v in out], ["a", "d"])     # a ha 3 parole, d 2; b lungo, c corto, e senza parole, f già scaricato


class TestPartiMusica(Base):
    """Dove cambia il brano: cambi di argomento, limiti, correzioni."""

    def setUp(self):
        super().setUp()
        self._emb = os.environ.get("AUDIOSYS_EMBEDDER")
        os.environ["AUDIOSYS_EMBEDDER"] = "stub"

    def tearDown(self):
        if self._emb is None:
            os.environ.pop("AUDIOSYS_EMBEDDER", None)
        else:
            os.environ["AUDIOSYS_EMBEDDER"] = self._emb
        super().tearDown()

    @staticmethod
    def frasi(testi, passo=3.0, pause=None):
        out, t = [], 0.5
        for i, x in enumerate(testi):
            t += (pause or {}).get(i, 0.1)
            out.append({"a": t, "b": t + passo - 0.1, "testo": x, "zEnergia": 0.0, "zIntonazione": 0.0})
            t += passo
        return out

    def test_cambio_sul_cambio_di_argomento(self):
        from audiosys import parti
        a = ["il telefono costa mille euro a rate", "la rata del telefono costa poco", "il telefono a rate sembra economico"] * 4
        b = ["la nonna cucina la pasta al forno", "la pasta della nonna profuma di basilico", "in cucina la nonna canta"] * 4
        fr = self.frasi(a + b, pause={12: 0.9})
        r = parti.dividi(fr, fr[-1]["b"] + 1)
        self.assertEqual(len(r["cambi"]), 1)
        self.assertAlmostEqual(r["cambi"][0]["t"], fr[12]["a"], places=2)

    def test_niente_cambi_se_argomento_uguale_e_limiti(self):
        from audiosys import parti
        fr = self.frasi(["il telefono a rate costa mille euro"] * 8)            # 24 s, tutto uguale
        self.assertEqual(parti.dividi(fr, fr[-1]["b"] + 1)["cambi"], [])
        testi = [f"argomento numero {i} parla di cosa {i} diversa {i}" for i in range(60)]
        fr = self.frasi(testi)                                                    # 180 s, cambia ogni frase
        r = parti.dividi(fr, fr[-1]["b"] + 1)
        v = parti.valori()
        self.assertLessEqual(len(r["parti"]), v["partiMassime"])
        self.assertTrue(all(p["durata"] >= v["parteMinS"] - 1e-6 for p in r["parti"]))

    def test_parte_troppo_lunga_si_spezza_e_spinte_rispettate(self):
        from audiosys import parti
        fr = self.frasi(["il telefono a rate costa mille euro"] * 20 + ["ma la custodia costa interessi"] + ["il telefono a rate costa mille euro"] * 9)
        momenti_ = [{"a": fr[25]["a"], "b": fr[25]["b"], "tipo": "spinta"}]
        r = parti.dividi(fr, fr[-1]["b"] + 1, momenti_)
        self.assertTrue(all(p["durata"] <= parti.valori()["parteMaxS"] + 1e-6 for p in r["parti"]) or len(r["parti"]) == parti.valori()["partiMassime"])
        for c in r["cambi"]:
            m = momenti_[0]
            self.assertFalse(abs(c["t"] - m["a"]) > 0.15 and m["a"] - 4 < c["t"] < m["b"] + 4)

    def test_correzioni_dei_cambi(self):
        from audiosys import apprendimento, parti
        s0 = parti.valori()["sogliaCambio"]
        e = apprendimento.registra_errore(progetto="c1", categoria="musica", sotto="cambio-mancato",
                                          descrizione="qui cambiava discorso", contesto={"punteggio": 0.5})
        self.assertLess(parti.valori()["sogliaCambio"], s0)
        self.assertGreaterEqual(parti.valori()["sogliaCambio"], s0 * 0.9 - 1e-9)
        self.assertTrue(e["regoleCorrette"][0]["id"].startswith("P"))
        apprendimento.annulla_regola(e["regoleCorrette"][0]["id"])
        self.assertAlmostEqual(parti.valori()["sogliaCambio"], s0)
        m0 = parti.valori()["parteMinS"]
        apprendimento.registra_errore(progetto="c1", categoria="musica", sotto="troppi-cambi", descrizione="collage")
        self.assertGreater(parti.valori()["parteMinS"], m0)
        res = apprendimento.confronta_parti(progetto="c2", generati=[{"t": 30.0, "punteggio": 1.2}], studio=[0.0, 50.0],
                                            candidati=[{"t": 50.2, "punteggio": 0.6, "testo": "ma"}], registra=False)
        self.assertEqual(sorted(x["sottocategoria"] for x in res), ["cambio-mancato", "cambio-sbagliato"])
        self.assertEqual(next(x for x in res if x["sottocategoria"] == "cambio-mancato")["contesto"]["punteggio"], 0.6)


class TestTavolozza(Base):
    """Tavolozza: pochi suoni per ruolo, scelti per ruolo (nome e CLAP), una famiglia sola; il piano pesca solo da qui."""

    def setUp(self):
        super().setUp()
        self._emb = os.environ.get("AUDIOSYS_EMBEDDER")
        os.environ["AUDIOSYS_EMBEDDER"] = "stub"
        self.ids = {}
        for k, nome in enumerate(["whoosh a", "whoosh b", "swoosh c", "whoosh d", "pop a", "pop b", "bubble pop c",
                                  "pop d", "hit a", "impact b", "hit c", "hit d", "click a", "click b", "click c", "click d"]):
            self.ids[nome] = self.add(nome, seed=k * 3, dur=0.5)["assetId"]

    def tearDown(self):
        if self._emb is None:
            os.environ.pop("AUDIOSYS_EMBEDDER", None)
        else:
            os.environ["AUDIOSYS_EMBEDDER"] = self._emb
        super().tearDown()

    def test_ruoli_per_nome_e_nessun_doppio(self):
        from audiosys import tavolozza
        t = tavolozza.crea("informativo", archive=self.arch)
        nome = {v: k for k, v in self.ids.items()}
        for x in t["ruoli"]["passaggio"]:
            self.assertRegex(nome[x["assetId"]], "whoosh|swoosh")
        for x in t["ruoli"]["comparsa"]:
            self.assertIn("pop", nome[x["assetId"]])
        for x in t["ruoli"]["impatto"]:
            self.assertRegex(nome[x["assetId"]], "hit|impact")
        tutti = [x["assetId"] for v in t["ruoli"].values() for x in v]
        self.assertEqual(len(tutti), len(set(tutti)))                       # un suono, un solo ruolo
        self.assertNotIn("battuta", t["ruoli"])                             # meme solo con tono ironico

    def test_voti_per_tono_e_ruolo(self):
        from audiosys import apprendimento, tavolozza
        t = tavolozza.crea("informativo", archive=self.arch)
        pop = t["ruoli"]["comparsa"][0]["assetId"]
        apprendimento.esito_suono(asset=pop, esito="bocciato", progetto="t", evento=tavolozza.contesto("cinematografico", "comparsa"))
        st = apprendimento._leggi("storico-suoni.json", {})
        self.assertFalse(tavolozza.giudizio(pop, "informativo", "comparsa", st)[2])      # altrove resta ammesso
        self.assertTrue(tavolozza.giudizio(pop, "cinematografico", "comparsa", st)[2])   # lì è escluso
        self.assertNotIn(pop, [x["assetId"] for x in tavolozza.crea("cinematografico", archive=self.arch)["ruoli"].get("comparsa", [])])
        self.assertEqual(apprendimento.giudizio_storico(pop)[0], 0.0)     # il voto di tavolozza non tocca lo storico generale
        ultimo = t["ruoli"]["passaggio"][-1]["assetId"]
        apprendimento.esito_suono(asset=ultimo, esito="approvato", progetto="t", evento=tavolozza.contesto("informativo", "passaggio"))
        self.assertEqual(tavolozza.crea("informativo", archive=self.arch)["ruoli"]["passaggio"][0]["assetId"], ultimo)

    def test_ruolo_riservato_e_taglio_contatore(self):
        from audiosys import tavolozza
        pol = core.read_json(self.tmp / "politica.json")
        pol["soloPacchetto"]["altreFonti"] = [{"pack": "fonte-test", "ruoli": ["passaggio", "contatore"]}]
        core.write_json(self.tmp / "politica.json", pol)
        yt = self.add("whoosh yt", seed=50, source={"pack": "fonte-test", "path": "youtube/whoosh yt.wav"})["assetId"]
        self.add("riser yt", seed=51, source={"pack": "fonte-test", "path": "youtube/riser yt.wav"})
        cont = self.add("contatore yt", seed=52, dur=3.0, source={"pack": "fonte-test", "path": "youtube/contatore yt.wav"})["assetId"]
        t = tavolozza.crea("informativo", archive=self.arch)
        self.assertEqual([x["assetId"] for x in t["ruoli"]["passaggio"]], [yt])      # solo la fonte scelta, e solo i whoosh
        self.assertEqual([x["assetId"] for x in t["ruoli"].get("contatore", [])], [cont], {k: [x["nome"] for x in v] for k, v in t["ruoli"].items()})
        sc = scene([{**ev(1, 1000, "contatore"), "end_ms": 2000}])
        c = timeline.plan(sc, fps=30, archive=self.arch, tavolozza=t)["cues"][0]
        self.assertEqual(c["eventType"], "counter_run")
        self.assertEqual(c["assetId"], cont)
        self.assertLess(c["lengthSeconds"], 1.2)                                # tagliato alla durata del conteggio
        self.assertGreater(c["fadeOutSeconds"], 0)

    def test_storico_e_piano_con_tavolozza(self):
        from audiosys import apprendimento, tavolozza
        t = tavolozza.crea("informativo", archive=self.arch)
        primo = t["ruoli"]["passaggio"][0]["assetId"]
        apprendimento.esito_suono(asset=primo, esito="mai", progetto="t")
        t2 = tavolozza.crea("informativo", archive=self.arch)
        self.assertNotIn(primo, [x["assetId"] for x in t2["ruoli"]["passaggio"]])   # «mai» esce dalla tavolozza
        sc = scene([ev(1, 1000), ev(2, 4000), ev(3, 7000), ev(4, 9000, "zoom")])
        p = timeline.plan(sc, fps=30, archive=self.arch, tavolozza=t2)
        tav = {x["assetId"] for v in t2["ruoli"].values() for x in v}
        usati = [c["assetId"] for c in p["cues"] if c["audioRole"] == "sfx"]
        self.assertTrue(usati)
        self.assertTrue(set(usati) <= tav)                                  # solo suoni della tavolozza
        t2["ruoli"].pop("passaggio")
        p2 = timeline.plan(sc, fps=30, archive=self.arch, tavolozza=t2)
        self.assertTrue(all(c["audioRole"] == "silence" for c in p2["cues"] if c["eventType"] in ("text_enter", "fast_zoom")))


if __name__ == "__main__":
    unittest.main(verbosity=2)
