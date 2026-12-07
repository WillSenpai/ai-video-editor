Option Explicit
Dim shell, result, req, i, ok, chrome
Set shell = CreateObject("WScript.Shell")
result = shell.Run("wsl.exe -d Ubuntu -u william -- systemctl --user start paperclipai.service", 0, True)
ok = False
For i = 1 To 90
  On Error Resume Next
  Set req = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  req.setTimeouts 1000, 1000, 1000, 1000
  req.Open "GET", "http://127.0.0.1:3100/api/health", False
  req.Send
  If Err.Number = 0 Then
    If req.Status = 200 Then ok = True
  End If
  Err.Clear
  On Error GoTo 0
  If ok Then Exit For
  WScript.Sleep 1000
Next
If Not ok Then
  MsgBox "Paperclip non risponde. Verifica che Ubuntu e il servizio siano attivi.", 48, "Paperclip"
  WScript.Quit 1
End If
chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
If CreateObject("Scripting.FileSystemObject").FileExists(chrome) Then
  shell.Run """" & chrome & """ --app=http://127.0.0.1:3100/", 1, False
Else
  shell.Run "http://127.0.0.1:3100/", 1, False
End If
