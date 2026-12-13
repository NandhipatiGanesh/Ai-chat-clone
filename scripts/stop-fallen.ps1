# Stops the Fallen app started by start-fallen (Ollama keeps running).
$Port = 3333
$conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if (-not $conn) { "Fallen is not running."; exit 0 }
$conn | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
"Fallen stopped."
