param(
  [Parameter(Mandatory=$true)][string]$Blender,
  [Parameter(Mandatory=$true)][string]$Ffmpeg,
  [string[]]$Scenes = @('urbanizacao','era-vargas','socializacao','tectonica','industrializacao','contratualismo','estratificacao')
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$scratch = Join-Path $env:TEMP 'medusa-humanas-renders'
New-Item -ItemType Directory -Path $scratch -Force | Out-Null
$env:MEDUSA_RENDER_COMPACT = '1'
Push-Location $root
try {
  foreach ($name in $Scenes) {
    if ($name -eq 'era-vargas') {
      & (Join-Path $PSScriptRoot 'render_era_vargas.ps1') -Blender $Blender -Ffmpeg $Ffmpeg
      continue
    }
    $raw = Join-Path $scratch "$name-raw.mp4"
    $out = Join-Path $root "public/lessons/humanas/$name.mp4"
    & $Blender -b -t 12 --python-exit-code 1 -P scripts/blender/humanas_cinematic.py -- $name $raw
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $raw) -or (Get-Item -LiteralPath $raw).Length -lt 1000) {
      throw "Render failed: $name"
    }
    $filter = 'tpad=stop_mode=clone:stop_duration=0.75,minterpolate=fps=12:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1'
    if ($name -eq 'urbanizacao') { $filter += ',eq=saturation=1.15:contrast=1.03:brightness=0.005' }
    & $Ffmpeg -y -nostdin -nostats -loglevel error -i $raw -vf $filter -t 4 -an -c:v libx264 -threads 4 -crf 20 -pix_fmt yuv420p -movflags +faststart $out
    if ($LASTEXITCODE -ne 0) { throw "Encoding failed: $name" }
    $poster = Join-Path $root "public/lessons/humanas/$name.jpg"
    & $Ffmpeg -y -loglevel error -ss 1.5 -i $out -frames:v 1 -q:v 3 $poster
    if ($LASTEXITCODE -ne 0) { throw "Poster failed: $name" }
    Write-Output "Completed $name"
  }
} finally {
  Pop-Location
}
