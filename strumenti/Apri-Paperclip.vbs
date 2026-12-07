Option Explicit
Dim shell, script
Set shell = CreateObject("WScript.Shell")
script = CreateObject("Scripting.FileSystemObject").BuildPath(CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName), "Apri-Paperclip.ps1")
shell.Run "powershell.exe -NoProfile -WindowStyle Hidden -File """ & script & """", 0, False
