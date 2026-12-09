@echo off
rem Rifà il gesto A -> B (45 fotogrammi) con la posa salvata in posa-B-william.json e aggiorna il reel (personaggio3d.webm).
rem Non fa il render del video: quello si fa solo dopo l'ok.
setlocal
set "QUI=%~dp0"
set "BL=%QUI%..\..\..\strumenti\blender\blender-4.4.3-windows-x64\blender.exe"
set "POSA=ANIM"
set "POSA_B_FILE=%QUI%posa-B-william.json"
set "STILE=artwork"
set "RAGGIO_CUBO=0.08"
echo Rifaccio il gesto in Blender (qualche minuto)...
"%BL%" -b -P "%QUI%personaggio-3d.py" -- "%QUI%gesto3d-william" > "%QUI%rigenera-gesto.log" 2>&1
findstr /c:"Traceback" "%QUI%rigenera-gesto.log" >nul && ( echo Errore in Blender: guarda rigenera-gesto.log & pause & exit /b 1 )
echo Aggiorno il reel...
cd /d "%QUI%..\hf" && node build.mjs
echo Fatto. Apri l'anteprima nel Studio di HyperFrames per vedere il gesto nuovo.
pause
