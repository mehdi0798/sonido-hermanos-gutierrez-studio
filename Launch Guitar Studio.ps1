$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectRoot

Write-Host '============================================================' -ForegroundColor DarkYellow
Write-Host '  SONIDO - Hermanos Gutierrez 3D Electric Guitar Studio' -ForegroundColor Yellow
Write-Host '============================================================' -ForegroundColor DarkYellow

if (-not (Test-Path (Join-Path $ProjectRoot 'node_modules'))) {
  Write-Host 'Installing dependencies...' -ForegroundColor Cyan
  npm install
}

if (-not (Test-Path (Join-Path $ProjectRoot 'dist\index.html'))) {
  Write-Host 'Building studio bundle...' -ForegroundColor Cyan
  npm run build
}

$Port = 4173
$Url = "http://localhost:$Port/"

Write-Host "Starting local studio server at $Url ..." -ForegroundColor Green
$Server = Start-Process -FilePath 'cmd.exe' -ArgumentList "/c npx vite preview --port $Port --strictPort" -WorkingDirectory $ProjectRoot -WindowStyle Hidden -PassThru

Start-Sleep -Seconds 2

# Open in a dedicated frameless desktop app window (Edge or Chrome), falling back to default browser
$AppBrowsers = @(
  "$env:ProgramFiles (x86)\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "$env:LocalAppData\Google\Chrome\Application\chrome.exe"
)

$Launched = $false
foreach ($Browser in $AppBrowsers) {
  if (Test-Path $Browser) {
    Start-Process -FilePath $Browser -ArgumentList "--app=$Url --window-size=1440,920"
    $Launched = $true
    break
  }
}

if (-not $Launched) {
  Start-Process $Url
}

Write-Host "SONIDO Studio is running at $Url" -ForegroundColor Green
Write-Host 'Press Enter in this window when you are done to stop the local studio server.' -ForegroundColor Gray
[void](Read-Host)

if ($Server -and -not $Server.HasExited) {
  Stop-Process -Id $Server.Id -Force -ErrorAction SilentlyContinue
}
