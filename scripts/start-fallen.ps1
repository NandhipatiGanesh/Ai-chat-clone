# Starts Fallen on this PC and opens it in the browser.
#   1. Makes sure Ollama is running (starts the Ollama app if not).
#   2. Builds the app if the code changed since the last build.
#   3. Starts the app in the background on http://localhost:3333.
#   4. Opens the browser.
# Run it with start-fallen.cmd (double-click), or at sign-in from the Startup folder.
param([switch]$NoBrowser)

$ErrorActionPreference = "Continue"
$Root = Split-Path -Parent $PSScriptRoot
$Port = 3333
$Url = "http://localhost:$Port"
$Logs = Join-Path $Root "logs"
New-Item -ItemType Directory -Force $Logs | Out-Null
$Log = Join-Path $Logs "start-fallen.log"
function Write-Log($text) { "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')  $text" | Add-Content $Log }

function Test-Url($address) {
  try { Invoke-WebRequest $address -UseBasicParsing -TimeoutSec 3 | Out-Null; return $true } catch { return $false }
}

Set-Location $Root
Write-Log "Starting Fallen from $Root"

# 1. Ollama
if (-not (Test-Url "http://localhost:11434/api/version")) {
  $app = Join-Path $env:LOCALAPPDATA "Programs\Ollama\ollama app.exe"
  if (Test-Path $app) { Start-Process $app } else { Start-Process ollama -ArgumentList "serve" -WindowStyle Hidden }
  Write-Log "Started Ollama"
  for ($i = 0; $i -lt 30 -and -not (Test-Url "http://localhost:11434/api/version"); $i++) { Start-Sleep 1 }
}

# Already running? Just open it.
if (Test-Url "$Url/login") {
  Write-Log "Fallen is already running"
  if (-not $NoBrowser) { Start-Process $Url }
  exit 0
}

# 2. Build when the code changed (or there is no build yet).
$head = (git rev-parse HEAD 2>$null) + (git status --porcelain 2>$null | Out-String)
$stamp = Join-Path $Root ".next\fallen-build-stamp.txt"
$built = if (Test-Path $stamp) { Get-Content $stamp -Raw } else { "" }
if (-not (Test-Path (Join-Path $Root ".next\BUILD_ID")) -or $built -ne $head) {
  Write-Log "Building (code changed)..."
  # Through cmd: Node can print a harmless error while exiting on Windows,
  # which PowerShell would treat as a failure. Success = a fresh BUILD_ID.
  if (-not (Test-Path (Join-Path $Root "node_modules"))) { cmd /c "npm install >> `"$Log`" 2>&1" }
  $buildId = Join-Path $Root ".next\BUILD_ID"
  $before = if (Test-Path $buildId) { (Get-Item $buildId).LastWriteTime } else { [datetime]::MinValue }
  cmd /c "npm run build >> `"$Log`" 2>&1"
  if (-not (Test-Path $buildId) -or (Get-Item $buildId).LastWriteTime -le $before) {
    Write-Log "Build failed, see above"; exit 1
  }
  Set-Content $stamp $head -NoNewline
}

# 3. Start the app in the background (no window).
Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm run start -- -p $Port >> `"$Logs\server.log`" 2>&1" `
  -WorkingDirectory $Root -WindowStyle Hidden
for ($i = 0; $i -lt 60 -and -not (Test-Url "$Url/login"); $i++) { Start-Sleep 1 }
if (-not (Test-Url "$Url/login")) { Write-Log "App did not start, see logs\server.log"; exit 1 }
Write-Log "Fallen is running at $Url"

# 4. Browser
if (-not $NoBrowser) { Start-Process $Url }
