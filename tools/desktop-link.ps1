# Windows shortcut for the local PC tutor plus the installable Dilo course.
$ErrorActionPreference = 'Stop'
$project = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$desktop = [Environment]::GetFolderPath('Desktop')
if (-not $desktop -or -not (Test-Path -LiteralPath $desktop -PathType Container)) {throw 'Desktop nicht gefunden.'}
$filename = Join-Path $desktop 'Dilo Spanisch.lnk'
$hostPath = Join-Path $env:USERPROFILE '.unsloth\studio\unsloth_studio\Scripts\pythonw.exe'
$panel = Join-Path $project 'tutor\fenster.py'
$icon = Join-Path $project 'tutor\dilo.ico'
foreach ($file in @($hostPath,$panel,$icon,(Join-Path $env:LOCALAPPDATA 'Dilo\zugang.dat'))) {
    if (-not (Test-Path -LiteralPath $file -PathType Leaf)) {throw "Fehlende Datei $file"}
}
$arguments = '-B -X utf8 "' + $panel + '" --lernen'
$wsh = New-Object -ComObject WScript.Shell
$exists = Test-Path -LiteralPath $filename
$link = $wsh.CreateShortcut($filename)
if ($exists -and ($link.TargetPath -ne $hostPath -or $link.Arguments -ne $arguments)) {
    throw 'Eine andere Verknuepfung mit diesem Namen ist bereits vorhanden.'
}
if (-not $exists) {
    $link.TargetPath = $hostPath
    $link.Arguments = $arguments
    $link.WorkingDirectory = $project
    $link.IconLocation = "$icon,0"
    $link.Description = 'Dilo - Spanisch lernen und den lokalen KI-Tutor starten'
    $link.Save()
}
$verified = $wsh.CreateShortcut($filename)
if ($verified.TargetPath -ne $hostPath -or $verified.Arguments -ne $arguments -or $verified.WorkingDirectory -ne $project) {
    throw 'Verknuepfung konnte nicht geprueft werden.'
}
Write-Output "Geprueft $filename"
