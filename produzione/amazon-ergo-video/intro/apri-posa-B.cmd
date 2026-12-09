@echo off
rem Apre in Blender il personaggio fermo nella posa B attuale (senza animazione), pronto da ritoccare a mano.
rem La prima volta (o con "apri-posa-B.cmd nuova") rigenera il file dalla posa salvata in posa-B-william.json.
setlocal
set "QUI=%~dp0"
set "BL=%QUI%..\..\..\strumenti\blender\blender-4.4.3-windows-x64\blender.exe"
set "OUT=%QUI%posa-B-modifica"
if /i "%~1"=="nuova" if exist "%OUT%" rmdir /s /q "%OUT%"
if not exist "%OUT%\personaggio-3d-B.blend" (
  echo Preparo il personaggio nella posa B attuale, circa un minuto...
  set "POSA=B"
  set "POSA_B_FILE=%QUI%posa-B-william.json"
  set "STILE=artwork"
  set "RAGGIO_CUBO=0.08"
  "%BL%" -b -P "%QUI%personaggio-3d.py" -- "%OUT%" > "%QUI%posa-B-modifica.log" 2>&1
)
if not exist "%OUT%\personaggio-3d-B.blend" ( echo Errore: guarda posa-B-modifica.log & pause & exit /b 1 )
start "" "%BL%" "%OUT%\personaggio-3d-B.blend"
