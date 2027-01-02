param([Parameter(Mandatory=$true)][string]$Blender,[Parameter(Mandatory=$true)][string]$Ffmpeg)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$scratch = Join-Path $env:TEMP ('medusa-hydrology-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $scratch | Out-Null
$frames = Join-Path $scratch 'frames'
& $Blender -b -t 8 --python-exit-code 1 -P (Join-Path $PSScriptRoot 'hydrologic_basin.py') -- $frames
if ($LASTEXITCODE -ne 0) { throw 'Blender falhou' }
$index = 0
Get-ChildItem -LiteralPath $frames -Filter '*.png' | Sort-Object Name | ForEach-Object {
  Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $scratch ('seq-{0:D3}.png' -f $index))
  $index++
}
$output = Join-Path $root 'public/lessons/hidrologia-bacia.mp4'
$poster = Join-Path $root 'public/lessons/hidrologia-bacia.jpg'
& $Ffmpeg -y -loglevel error -framerate 1.5 -i (Join-Path $scratch 'seq-%03d.png') -vf 'tpad=stop_mode=clone:stop_duration=1,minterpolate=fps=12:mi_mode=mci' -t 8 -an -c:v libx264 -threads 4 -crf 20 -pix_fmt yuv420p -movflags +faststart $output
if ($LASTEXITCODE -ne 0) { throw 'Codificação falhou' }
& $Ffmpeg -y -loglevel error -ss 3 -i $output -frames:v 1 -q:v 3 $poster
if ($LASTEXITCODE -ne 0) { throw 'Capa falhou' }
