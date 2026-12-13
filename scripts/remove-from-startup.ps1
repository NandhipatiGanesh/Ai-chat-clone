# Removes "Fallen" from Windows Startup.
$link = Join-Path ([Environment]::GetFolderPath("Startup")) "Fallen.lnk"
if (Test-Path $link) { Remove-Item $link; "Removed $link" } else { "Fallen is not in Startup." }
