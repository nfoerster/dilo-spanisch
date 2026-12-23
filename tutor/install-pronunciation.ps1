# Windows x64 / CPython 3.13. Does not modify the Unsloth Studio environment.
[CmdletBinding()]
param([switch]$Install, [string]$ModelSource)
$ErrorActionPreference = 'Stop'
$root = Join-Path $env:LOCALAPPDATA 'Dilo\aussprache'
$python = Join-Path $env:USERPROFILE '.unsloth\studio\unsloth_studio\Scripts\python.exe'
if (!(Test-Path -LiteralPath $python -PathType Leaf)) { throw 'Unsloth Studio nicht gefunden.' }
$lib = Join-Path $root 'sherpa-2.0.4'
$assets = @{
    'encoder' = '60f6af003fd024ade3eee6e7cd68f601d503f41cb0119de4d14f2440de5aac1e'
    'decoder' = 'b91e365a213ad4b1a65d121912835c5161264eeecb97855309d5ee1e4035d01c'
    'joiner' = 'edd5093e1cb558901089cb09279323d6c69ce053634c6abd9d9370f0ec0f66a5'
    'model_int8.onnx' = 'ccc9099a2609c587bc0f37530bd4c3e090b8cdcdae51c9a8b0ea9cab0510609c'
    'vocab.json' = 'd732ab2456c0c017930001dc9af0b41b3b93d25b2eb9740bf9d925508d7d87d0'
    'tokens' = 'f163314c4e5d358bdad8317b53b62123e9993cc3932a5828a7834dd1ef867ffa'
}
$base = 'https://huggingface.co/bookbot/sherpa-onnx-zipformer-streaming-robust-es-v0/resolve/84292e7be72913202e1cf857ca76a8ae7cbc5760/'
$second = 'https://huggingface.co/Dayfob/wav2vec2-xlsr-53-espeak-cv-ft-onnx/resolve/a1d9b48992586e2d6c5b31e27bd3124d2a90277d/'
if ($Install) {
    New-Item -ItemType Directory -Force -Path $root | Out-Null
    uv pip install --python $python --target $lib --only-binary :all: --require-hashes -r (Join-Path $PSScriptRoot 'requirements-pronunciation.txt')
    if ($LASTEXITCODE -ne 0) { throw 'Sherpa konnte nicht eingerichtet werden.' }
}
foreach ($key in $assets.Keys) {
    $file = if ($key -eq 'tokens') { 'tokens.txt' } else { $key + '-epoch-80-avg-3-chunk-16-left-128.int8.onnx' }
    $local = if ($key -eq 'tokens') { 'tokens.txt' } else { $key + '.onnx' }
    $uri = $base + $file
    if ($key -in @('model_int8.onnx','vocab.json')) {
        $local = $key
        $uri = $second + $key
    }
    $path = Join-Path $root $local
    if (!(Test-Path -LiteralPath $path -PathType Leaf)) {
        if (!$Install) { throw "Fehlt: $local. Zum Einrichten mit -Install starten." }
        $part = $path + '.part'
        if ($ModelSource -and (Test-Path -LiteralPath (Join-Path $ModelSource $local) -PathType Leaf)) {
            Copy-Item -LiteralPath (Join-Path $ModelSource $local) -Destination $part
        } else {
            curl.exe -L --proto '=https' --proto-redir '=https' -f -sS --connect-timeout 20 --retry 3 --speed-time 45 --speed-limit 2000 --output $part $uri
            if ($LASTEXITCODE -ne 0) { throw "Download fehlgeschlagen: $local" }
        }
        if ((Get-FileHash -LiteralPath $part -Algorithm SHA256).Hash -ne $assets[$key]) { throw "Falsche Pruefsumme: $local" }
        Rename-Item -LiteralPath $part -NewName $local
    }
    if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $assets[$key]) { throw "Abweichende Datei bleibt erhalten: $local" }
    Write-Output "OK  $local"
}
& $python -B -X utf8 -c "import sys; sys.path.insert(0,sys.argv[1]); import sherpa_onnx; print('OK  sherpa-onnx',sherpa_onnx.__version__)" $lib
if ($LASTEXITCODE -ne 0) { throw 'Sherpa ist nicht einsatzbereit.' }
