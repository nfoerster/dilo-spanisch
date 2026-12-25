# Optional whisper.cpp runtime for NVIDIA Windows x64. Keep the CPU installation and model unchanged.
[CmdletBinding()]
param([switch]$Install)
$ErrorActionPreference='Stop'
$root=Join-Path $env:LOCALAPPDATA 'Dilo'
if(!(Test-Path -LiteralPath (Join-Path $root 'whisper\ggml-small-q5_1.bin'))){throw 'Whisper Small fehlt.'}
$folder=Join-Path $root 'whisper-gpu-b5907'
$archive=Join-Path $folder 'dilo-b5907-cuda.zip'
$hash='34F872CE724CA1FF0A4AFCA481853E5EE74250F8CB22153E499F953562846039'
$url='https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-win-cuda-12.4.0-x64.zip'
$files=@{
    'cublas64_12.dll'='E40202FE4223C1CD2D2DCE7BEEC59E1ED61C7801BD827309183BE9B50E358F4C'
    'cublasLt64_12.dll'='2A896460BEF60ED57EF32B0875812F355A6984E671D638BB632F5E8C1D7A831F'
    'cudart64_12.dll'='D28E42265DA7462162A54DA6B7A99EA4FA2CAF8139D862BB500DB875D0B32DFC'
    'ggml-base.dll'='B54A7ED111EFFCA72ED1B9B06B826A246441539F05C54077C2358D32201AC25C'
    'ggml-cpu-x64.dll'='62E8F400B01DCABA5A4EC263DFF7D225A290D2B6C487FBB8F180C8788BD409B8'
    'ggml-cuda.dll'='8D3577A656C3CEE098D59F607FEB979F88B92512A7C07D58C928DB40A92FCDFF'
    'ggml.dll'='2F78D9B76139CEC82E8B6E039E5E79167BD3F51382FD69032969B8B0D701FFFE'
    'whisper-cli.exe'='93C50A282A7D332D4F832D37333F9DBDF3C8E9291BA1C1029A37EAD035961E0C'
    'whisper.dll'='C7D9775804955884E1A12BB2CDEFB92D66150E5DDD15FEE9D665737CC380C842'
}
function Test-DiloGpuFiles {
    foreach($name in $files.Keys){
        $path=Join-Path $folder $name
        if(!(Test-Path -LiteralPath $path -PathType Leaf)){return $false}
        if((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $files[$name]){throw "Abweichende Datei: $name"}
    }
    return $true
}
if(!(Test-DiloGpuFiles)){
    if(!$Install){throw 'Zum ersten Einrichten -Install angeben.'}
    if(!(Test-Path -LiteralPath $archive) -or (Get-Item -LiteralPath $archive).Length -lt 735571214){
        if([IO.DriveInfo]::new((Split-Path -Qualifier $root)).AvailableFreeSpace -lt 4GB){throw 'Zu wenig Speicherplatz.'}
        New-Item -Path $folder -ItemType Directory -Force | Out-Null
        curl.exe -L --proto '=https' --proto-redir '=https' -f -sS --connect-timeout 25 --retry 2 --speed-time 45 --speed-limit 3000 --continue-at - --output $archive $url
        if($LASTEXITCODE){throw 'Download unvollstaendig.'}
    }
    if((Get-FileHash -LiteralPath $archive).Hash -ne $hash){throw 'GPU-Paket hat eine andere Pruefsumme.'}
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $package=[IO.Compression.ZipFile]::OpenRead($archive)
    try{
        foreach($name in $files.Keys){
            $entry=$package.GetEntry('Release/'+$name)
            $path=Join-Path $folder $name
            if(!$entry){throw "Paket unvollstaendig: $name"}
            if(!(Test-Path -LiteralPath $path)){
                [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$path,$false)
            }
        }
    }finally{$package.Dispose()}
    if(!(Test-DiloGpuFiles)){throw 'Einrichtung unvollstaendig.'}
}
Write-Output 'Whisper CUDA b5907: OK'
if($Install -and (Test-Path -LiteralPath $archive -PathType Leaf) -and (Get-FileHash -LiteralPath $archive).Hash -eq $hash){
    Remove-Item -LiteralPath $archive
}
