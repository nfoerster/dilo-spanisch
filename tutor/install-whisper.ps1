# Copy only the pinned whisper.cpp runtime, multilingual model and license files.
# Original program folders and the Studio installation remain untouched.
[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$Quelle)
$ErrorActionPreference='Stop'
$destination=Join-Path $env:LOCALAPPDATA 'Dilo\whisper'
$files=@{
    'ggml-base.dll' = '8D39C07AA87336605B9F635A620DCA54717A05EE469A0A8360A98548C13F79F0'
    'ggml-cpu-alderlake.dll' = 'AD8F82B0844638D32AE3430164253C2959C6CED3DF91DFE537BF4A4659A78192'
    'ggml-cpu-cannonlake.dll' = 'EE77279108CABD969F343D59E1B276CD4865E253FD9A95FF2964A3FFC8DEB1E1'
    'ggml-cpu-cascadelake.dll' = '5FC36128C3FD4BDD9695A15A6FB107F0DDAE8DFDFFF5EBEB2C164CB86FAB6C44'
    'ggml-cpu-haswell.dll' = '4F73242546D21AC9D969D7F0B65B59425B6735F200A282217E4BCDB1241B7412'
    'ggml-cpu-icelake.dll' = '0C81FB0C1EB667D16704DB6769746452204765948E0ACCCF5A4AC0C24D48DE87'
    'ggml-cpu-sandybridge.dll' = '7359322839C10611644A5F4905AE2BF94727F0D75199F7952C0156BBC07428A4'
    'ggml-cpu-skylakex.dll' = '1677C24C9DFC47E78AF1A23151C39D7275198BC6195C6D3C6B303AB845527D48'
    'ggml-cpu-sse42.dll' = '12750CA1F363F89AAC65897EEC07E263F529FD4935D0EE12922663C7904B95E2'
    'ggml-cpu-x64.dll' = 'C693E520294A5C4C664676D32A5ADBD4DD4AFC737ABD7F722299833D46807AD1'
    'ggml-small-q5_1.bin' = 'AE85E4A935D7A567BD102FE55AFC16BB595BDB618E11B2FC7591BC08120411BB'
    'ggml.dll' = '854B3C776BF7B5DFE12DC64206A81FECE241582D49ADFF87346B934E1F006361'
    'openai-license.txt' = 'B5D65A59060E68C4FF940E1EDDFA6F94B2D68FDF58ED7F4DD57721C997E35E9D'
    'whisper-cli.exe' = '5D6DFED3346283B7DEDA6059540903C9FCFFB438BDB9691DBBEF8703215E74AB'
    'whisper-license.txt' = '94F29BBED6A22C35B992C5C6EBF0E7C92F13B836B90F36F461C9CF2F0F1D010D'
    'whisper.dll' = '9B97C86CC0980BF630C673916B2AB7A3F8F591BC8ED59361210D21D111B61E79'
}
function Test-DiloWhisperAsset([string]$path,[string]$hash) {
    if (!(Test-Path -LiteralPath $path -PathType Leaf) -or (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $hash) {
        throw "Fehlende oder abweichende Datei: $path"
    }
}
foreach ($name in $files.Keys) {
    Test-DiloWhisperAsset (Join-Path $Quelle $name) $files[$name]
    $target=Join-Path $destination $name
    if (Test-Path -LiteralPath $target) { Test-DiloWhisperAsset $target $files[$name] }
}
New-Item -ItemType Directory -Force -Path $destination | Out-Null
foreach ($name in $files.Keys) {
    $target=Join-Path $destination $name
    if (!(Test-Path -LiteralPath $target)) {
        [System.IO.File]::Copy((Join-Path $Quelle $name),$target,$false)
        Test-DiloWhisperAsset $target $files[$name]
    }
}
Write-Output 'Dilo: Whisper Small mehrsprachig (Q5_1) und CPU-Laufzeit verifiziert.'
