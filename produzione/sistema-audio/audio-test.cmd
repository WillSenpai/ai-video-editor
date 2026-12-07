@echo off
rem Esegue i test del sistema audio (archivio temporaneo: il catalogo reale non viene toccato).
"%APPDATA%\uv\python\cpython-3.11-windows-x86_64-none\python.exe" "%~dp0tests\test_sistema.py" %*
