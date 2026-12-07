@echo off
rem Sistema audio: usa il Python 3.11 di uv (il launcher della .venv e' bloccato dal controllo applicazioni).
rem Le librerie sono in ..\audio-pipeline\.deps (aggiunte da audio.py).
set PYTHONIOENCODING=utf-8
"%APPDATA%\uv\python\cpython-3.11-windows-x86_64-none\python.exe" "%~dp0audio.py" %*
