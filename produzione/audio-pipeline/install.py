from pathlib import Path
import os
import subprocess
import sys
import venv
root = Path(__file__).resolve().parent
if sys.version_info < (3, 10):
    raise SystemExit("Serve Python 3.10 o superiore.")
venv.create(root / ".venv", with_pip=True)
python = root / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
subprocess.run([str(python), "-m", "pip", "install", str(root / "vendor/earshot") + "[mcp]"], check=True)
subprocess.run(["npm.cmd" if os.name == "nt" else "npm", "ci"], cwd=root, check=True)
print("Installazione completata. Verifica ffmpeg e ffprobe nel PATH.")
