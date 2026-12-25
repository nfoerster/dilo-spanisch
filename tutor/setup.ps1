# Windows / Unsloth Studio. The default is a read-only check.
# -Install installs the voices. -Deutsch adds only the German coach to an existing setup.
# -Install -Schnell also fetches the 6.74 GB model.
# The separate site credential and the Studio installation are never changed here.
[CmdletBinding()]
param([switch]$Install, [switch]$Schnell, [switch]$Deutsch)

$ErrorActionPreference = 'Stop'
$studio = Join-Path $env:USERPROFILE '.unsloth'
$python = Join-Path $studio 'studio\unsloth_studio\Scripts\python.exe'
$root = Join-Path $env:LOCALAPPDATA 'Dilo'
$voice = Join-Path $root 'stimme'
foreach ($file in @($python, (Join-Path $studio 'studio\unsloth_studio\Scripts\pythonw.exe'), (Join-Path $studio 'llama.cpp\build\bin\Release\llama-server.exe'))) {
    if (!(Test-Path -LiteralPath $file -PathType Leaf)) { throw "Unsloth Studio fehlt oder verwendet einen anderen Pfad. Bitte pruefen: $file" }
}

function Confirm-DiloAsset {
    param([string]$Path, [string]$Url, [string]$Sha, [switch]$AddVoice)
    $name = Split-Path -Leaf $Path
    if (Test-Path -LiteralPath $Path) {
        if ((Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash -ne $Sha) {
            throw "$name weicht von der erwarteten Version ab. Datei bleibt unveraendert."
        }
    } else {
        if (!$Install -and !$AddVoice) { throw "$name fehlt. Zum Herunterladen Setup mit -Install starten." }
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $Path) | Out-Null
        $part = $Path + '.part'
        curl.exe -L --proto '=https' --proto-redir '=https' -f -sS --connect-timeout 30 --retry 4 --retry-delay 4 --speed-time 80 --speed-limit 3000 --continue-at - --output $part $Url
        if ($LASTEXITCODE -ne 0) { throw "Unvollstaendig. Setup erneut starten, um den Download fortzusetzen." }
        if ((Get-FileHash -LiteralPath $part -Algorithm SHA256).Hash -ne $Sha) { throw "Pruefsumme ungueltig: $name.part" }
        Rename-Item -LiteralPath $part -NewName $name
    }
    Write-Output "OK  $name"
}

if ($Install) {
    New-Item -ItemType Directory -Path $voice -Force | Out-Null
    uv pip install --python $python --target (Join-Path $voice 'lib') --only-binary :all: -r (Join-Path $PSScriptRoot 'requirements-voice.txt')
    if ($LASTEXITCODE -ne 0) { throw 'Sprachpakete konnten nicht eingerichtet werden.' }
}
$url = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/es/es_ES/sharvard/medium/es_ES-sharvard-medium.onnx'
Confirm-DiloAsset (Join-Path $voice 'es.onnx.json') ($url+'.json') 'C3D92A576C2FB5AC5120C9FEEB6DD09E6577A564E20C75B91981EE1CEB441A90'
Confirm-DiloAsset (Join-Path $voice 'es.onnx') $url '234DC4CF0FDB53CCB76B9B2C4D7EF1330364762674C1B78C1B62D8608C528A54'
if ($Install -or $Deutsch -or (Test-Path -LiteralPath (Join-Path $voice 'de.onnx'))) {
    $url = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/de/de_DE/thorsten/medium/de_DE-thorsten-medium.onnx'
    Confirm-DiloAsset (Join-Path $voice 'de.onnx.json') ($url+'.json') 'E5BB7410DCBBCC0BE6F4544F6BC66612B315AB5CB3099EC44BB46D860BC7CCA9' -AddVoice:$Deutsch
    Confirm-DiloAsset (Join-Path $voice 'de.onnx') $url 'FD270EB3D1EBF91D763F8A0F949B1B1BEBDFEFAEA18C3AAF8577DD34536E064F' -AddVoice:$Deutsch
} else {
    Write-Output 'Optional: Deutsche Erklaerstimme mit .\tutor\setup.ps1 -Deutsch ergaenzen.'
}
& $python -B -X utf8 -c "import sys; sys.path.insert(0,sys.argv[1]); import piper_tts, lameenc, segno, tkinter, win32job, win32crypt, cryptography; print('OK  Python')" (Join-Path $voice 'lib')
if ($LASTEXITCODE -ne 0) { throw 'Python-Abhaengigkeiten fehlen.' }

if ($Schnell) {
    $url = 'https://huggingface.co/unsloth/Qwen3.5-9B-GGUF/resolve/3885219b6810b007914f3a7950a8d1b469d598a5/Qwen3.5-9B-UD-Q5_K_XL.gguf?download=true'
    Confirm-DiloAsset (Join-Path $root 'modelle\Qwen3.5-9B-UD-Q5_K_XL.gguf') $url '96cf42ddb97f9572410a72b9ed6f2299b1e887ee08da4c2a6c01e897cfa9f673'
}
& $python -B -X utf8 -c @'
import sys
sys.path.insert(0,sys.argv[1])
import unsloth_engine as e
import transcribe, codex_chat, phones
print('OK  Lautmodelle gefunden' if phones.available() else 'Optional: Lautpruefung ueber install-pronunciation.ps1 einrichten.')
print('OK  Whisper Small' if transcribe.available() else 'Optional: Whisper ueber install-whisper.ps1 einrichten.')
print('OK  Codex gefunden (Anmeldung separat)' if codex_chat.executable() else 'Optional: Codex am PC installieren und mit ChatGPT anmelden.')
try:
    e.locate()
    print('OK  Qwen4 35B')
except RuntimeError:
    print('Qwen4 35B fehlt. Fuer den grossen Tutor beide GGUF-Dateien in Studio registrieren.')
    if not e.fast_ready():
        sys.exit('Kein Modell gefunden. Mit -Install -Schnell einrichten oder Qwen4 in Studio registrieren.')
'@ $PSScriptRoot
if ($LASTEXITCODE -ne 0) { throw 'Modellpruefung fehlgeschlagen.' }
if (!(Test-Path -LiteralPath (Join-Path $root 'zugang.dat'))) { Write-Warning 'Der private Sites-Zugang ist auf diesem PC noch nicht eingerichtet.' }
