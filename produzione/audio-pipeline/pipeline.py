"""Audio pipeline. Each execution owns its outputs and its Real SFX configuration."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import subprocess
import sys
import uuid

ROOT = Path(__file__).resolve().parent


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding="utf-8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("config", type=Path)
    parser.add_argument("--prepare-only", action="store_true")
    parser.add_argument("--approved-render", action="store_true",
                        help="Conferma che William ha approvato questa versione per il render.")
    args = parser.parse_args()
    if not args.prepare_only and not args.approved_render:
        parser.error("Usa --prepare-only fino all’approvazione esplicita di William.")
    config_path = args.config.resolve()
    config = json.loads(config_path.read_text(encoding="utf-8"))
    base = config_path.parent

    def resolve(value):
        return str((base / value).resolve())

    video = resolve(config["video"])
    cues = resolve(config["cues"])
    for name in [video, cues]:
        if not Path(name).is_file():
            raise FileNotFoundError(name)
    events = json.loads(Path(cues).read_text(encoding="utf-8"))
    if not isinstance(events, list):
        raise ValueError("cues deve contenere una lista di eventi.")
    for event in events:
        if not isinstance(event.get("t"), (int, float)) or event["t"] < 0 or not event.get("type"):
            raise ValueError("Ogni cue richiede t >= 0 e type.")
    run = Path(resolve(config.get("output", "runs"))) / uuid.uuid4().hex
    run.mkdir(parents=True)
    real = ROOT / "vendor/real-sfx"
    python = os.environ.get("AUDIO_PIPELINE_PYTHON") or str(
        ROOT / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python"))
    env = os.environ.copy()
    env.update(EARSHOT_THREADS=str(config.get("threads", 2)), OPENBLAS_NUM_THREADS=str(config.get("threads", 2)),
               PYTHONUTF8="1", REAL_SFX_CONFIG=str(run / "real-sfx.json"),
               REAL_SFX_INDEX=str(run / "index.json"), REAL_SFX_STEADY=str(run / "steady.json"))
    libraries = []
    for i, value in enumerate(config.get("libraries", [])):
        path = resolve(value)
        if not Path(path).is_dir():
            raise FileNotFoundError(path)
        libraries.append({"name": f"local-{i}", "path": path, "tier": "main"})
    write_json(run / "real-sfx.json", {"libraries": libraries,
        "uisfx": {"path": str(real / "vendor/node_modules/uisfx"), "default_pack": "studio"},
        "skip_dir_names": [], "index_path": str(run / "index.json")})
    write_json(run / "input.json", config)
    write_json(run / "events.json", events)

    def execute(name, command, cwd=ROOT):
        with (run / (name + ".log")).open("w", encoding="utf-8") as log:
            result = subprocess.run(command, cwd=cwd, env=env, stdout=log, stderr=subprocess.STDOUT)
        if result.returncode:
            raise RuntimeError(f"{name} fallito. Vedi {run / (name + '.log')}")
        return name

    def real_command(script, *options):
        return [python, str(real / "scripts" / script), *map(str, options)]

    print(f"Produzione audio: {run}", flush=True)
    write_json(run / "status.json", {"status": "running"})
    try:
        queries = config.get("queries", [])
        discovery = {"status": "skipped", "reason": "no_queries"}
        with ThreadPoolExecutor(max_workers=3) as pool:
            analysis = pool.submit(execute, "baseline", [python, str(ROOT / "earshot_baseline.py"), video,
                str(run / "baseline.json")])
            index = pool.submit(execute, "index", real_command("build_index.py"), real)
            if queries:
                try:
                    execute("openverse", ["node", str(ROOT / "openverse.mjs"),
                        str(config_path), str(run / "candidates.json")])
                    discovery = {"status": "completed"}
                except RuntimeError:
                    log = (run / "openverse.log").read_text(encoding="utf-8", errors="replace")
                    if "HTTP 403" not in log and "Openverse fallita: 403" not in log:
                        raise
                    discovery = {"status": "unavailable", "http_status": 403,
                                 "fallback": "local_libraries", "log": "openverse.log"}
            write_json(run / "discovery.json", discovery)
            analysis.result()
            index.result()
        if args.prepare_only:
            write_json(run / "status.json", {"status": "prepared", "discovery": discovery})
            return
        if not libraries:
            raise ValueError("Configura almeno una libreria audio prima del mix.")
        execute("cues", real_command("from_cues.py", run / "events.json", "--video", video,
            "--out", run / "cues.json", "--ui", "library"), real)
        execute("mix", real_command("mix.py", run / "cues.json", "--out", run / "film_sfx.mp4", "--voice-safe"), real)
        with ThreadPoolExecutor(max_workers=2) as pool:
            tasks = [
                pool.submit(execute, "real-review", real_command("critique.py",
                    run / "film_sfx_resolved_cues.json", run / "film_sfx_sfx_track.wav"), real),
                pool.submit(execute, "earshot-review", [python, "-m", "earshot", "timeline",
                    str(run / "film_sfx.mp4"), "--out", str(run / "earshot-review.json")]),
            ]
            errors = []
            for future in tasks:
                try:
                    future.result()
                except Exception as error:
                    errors.append(str(error))
            if errors:
                raise RuntimeError("\n".join(errors))
        write_json(run / "status.json", {"status": "rendered_for_review", "human_listening": "pending"})
    except Exception as error:
        write_json(run / "status.json", {"status": "failed", "error": str(error)})
        raise


if __name__ == "__main__":
    main()
