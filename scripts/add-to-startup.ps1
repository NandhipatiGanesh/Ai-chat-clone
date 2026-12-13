# Adds "Fallen" to Windows Startup, so it starts (and opens in the browser)
# each time you sign in. To undo: run remove-from-startup.ps1, or delete
# "Fallen.lnk" from the Startup folder (Win+R, then type shell:startup).
$startup = [Environment]::GetFolderPath("Startup")
$link = Join-Path $startup "Fallen.lnk"
$target = Join-Path $PSScriptRoot "start-fallen.cmd"
$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($link)
$shortcut.TargetPath = $target
$shortcut.WorkingDirectory = Split-Path -Parent $PSScriptRoot
$shortcut.WindowStyle = 7  # start minimised
$shortcut.Description = "Start Fallen AI chat"
$shortcut.Save()
if (Test-Path $link) { "Added: $link -> $target" } else { "Could not create $link" }
