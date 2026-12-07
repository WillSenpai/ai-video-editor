param([switch]$VerificaSoltanto)
$ErrorActionPreference = 'Stop'
$paperclipUrl = 'http://127.0.0.1:3101'
$paperclipCompany = '25ba55d9-1e63-4b9e-a0c2-586f16581337'
try {
    # A persistent hidden WSL command keeps the already installed user service alive.
    # The Linux lock prevents duplicate keep-alive processes on repeated clicks.
    Start-Process -FilePath 'wsl.exe' -ArgumentList @('-d','Ubuntu','-u','william','--','/home/william/.local/bin/paperclip-windows-session') -WindowStyle Hidden | Out-Null
    $paperclipReady = $false
    for ($paperclipAttempt = 0; $paperclipAttempt -lt 75; $paperclipAttempt++) {
        try {
            $paperclipHealth = Invoke-RestMethod -Uri "$paperclipUrl/api/health" -TimeoutSec 2
            $paperclipCompanies = @(Invoke-RestMethod -Uri "$paperclipUrl/api/companies" -TimeoutSec 2)
            if ($paperclipHealth.status -eq 'ok' -and $paperclipCompany -in $paperclipCompanies.id) {
                $paperclipReady = $true
                break
            }
        } catch { }
        Start-Sleep -Seconds 1
    }
    if (-not $paperclipReady) { throw 'Il team Studio Video William non risponde sulla porta 3101. Nessuna altra istanza verrà aperta.' }
    if ($VerificaSoltanto) { Write-Output 'OK: Studio Video William disponibile su http://127.0.0.1:3101'; exit 0 }
    $paperclipChrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
    if (Test-Path -LiteralPath $paperclipChrome) {
        Start-Process -FilePath $paperclipChrome -ArgumentList "--app=$paperclipUrl/"
    } else { Start-Process $paperclipUrl }
} catch {
    if ($VerificaSoltanto) { Write-Error $_.Exception.Message; exit 1 }
    Add-Type -AssemblyName PresentationFramework
    [System.Windows.MessageBox]::Show($_.Exception.Message, 'Avvio Paperclip') | Out-Null
    exit 1
}
