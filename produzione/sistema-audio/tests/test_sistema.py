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
        core.write_json(self.tmp / "politica.json", pol)
        self._env = {k: os.environ.get(k) for k in ("AUDIOSYS_POLITICA", "AUDIOSYS_APPRENDIMENTO")}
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
    return {"revision": "t", "width": 1080, "height": 1920, "scenes": [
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


if __name__ == "__main__":
    unittest.main(verbosity=2)
