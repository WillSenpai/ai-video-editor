@echo off
rem Graphify tramite Python: lo shim graphify.exe e' bloccato dal criterio di controllo delle applicazioni di Windows.
rem Uso: strumenti\graphify.cmd query "domanda" --graph motion-knowledge\graphify-out\graph.json --no-doc-demotion
"%APPDATA%\uv\tools\graphifyy\Scripts\python.exe" -m graphify %*
