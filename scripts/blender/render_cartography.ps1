param([Parameter(Mandatory=$true)][string]$Blender,[Parameter(Mandatory=$true)][string]$Ffmpeg)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$scratch=Join-Path $env:TEMP ('medusa-cartography-'+[guid]::NewGuid())
New-Item -ItemType Directory -Path $scratch | Out-Null
$frames=Join-Path $scratch 'frames'
& $Blender -b -t 8 --python-exit-code 1 -P (Join-Path $PSScriptRoot 'cartographic_contours.py') -- $frames
if ($LASTEXITCODE -ne 0) {throw 'Blender falhou'}
$i=0
Get-ChildItem -LiteralPath $frames -Filter '*.png' | Sort-Object Name | ForEach-Object {
  Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $scratch ('seq-{0:D3}.png' -f $i)); $i++
}
$output=Join-Path $root 'public/lessons/curvas-nivel.mp4'
& $Ffmpeg -y -loglevel error -framerate 2.75 -i (Join-Path $scratch 'seq-%03d.png') -vf 'tpad=stop_mode=clone:stop_duration=1,minterpolate=fps=12:mi_mode=mci' -t 4.36 -an -c:v libx264 -threads 4 -crf 20 -pix_fmt yuv420p -movflags +faststart $output
if ($LASTEXITCODE -ne 0) {throw 'Codificação falhou'}
& $Ffmpeg -y -loglevel error -ss 2 -i $output -frames:v 1 -q:v 3 (Join-Path $root 'public/lessons/curvas-nivel.jpg')
if ($LASTEXITCODE -ne 0) {throw 'Capa falhou'}
