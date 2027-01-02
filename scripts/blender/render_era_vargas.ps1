param(
  [Parameter(Mandatory=$true)][string]$Blender,
  [Parameter(Mandatory=$true)][string]$Ffmpeg,
  [switch]$EncodeOnly
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$scratch = Join-Path $env:TEMP 'medusa-vargas'
$frames = Join-Path $scratch 'frames'
$encode = Join-Path $scratch 'encode'
New-Item -ItemType Directory -Force -Path $frames,$encode | Out-Null
function Invoke-Ffmpeg([string[]]$Arguments) {
  & $Ffmpeg -y -nostdin -nostats -loglevel error @Arguments
  if ($LASTEXITCODE -ne 0) { throw "FFmpeg failed with exit code $LASTEXITCODE" }
}
Push-Location $root
try {
  foreach ($year in @(1930,1942,1945)) {
    if (-not $EncodeOnly) {
      & $Blender -b -t 12 --python-exit-code 1 -P scripts/blender/era_vargas_historica.py -- $year $frames
      if ($LASTEXITCODE -ne 0) { throw "Blender failed for $year" }
    }
    $sequence = Join-Path $encode "seq-$year"
    New-Item -ItemType Directory -Force -Path $sequence | Out-Null
    for ($i=0; $i -lt 8; $i++) {
      $source = Join-Path $frames ('{0}_{1:D4}.png' -f $year,(1+2*$i))
      if (-not (Test-Path -LiteralPath $source)) { throw "Missing frame $source" }
      Copy-Item -LiteralPath $source -Destination (Join-Path $sequence ('{0:D3}.png' -f $i)) -Force
    }
    $pattern = Join-Path $sequence '%03d.png'
    $clip = Join-Path $encode "$year.mp4"
    $filter = 'tpad=stop_mode=clone:stop_duration=0.75,minterpolate=fps=12:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1'
    Invoke-Ffmpeg @('-framerate','2','-i',$pattern,'-vf',$filter,'-t','4','-an','-c:v','libx264','-threads','4','-crf','19','-pix_fmt','yuv420p',$clip)
  }
  foreach ($pair in @(@(1930,1942),@(1942,1945))) {
    $a,$b = $pair
    $last = Join-Path $encode "last-$a.png"
    $first = Join-Path $encode "first-$b.png"
    Invoke-Ffmpeg @('-ss','3.8','-i',(Join-Path $encode "$a.mp4"),'-frames:v','1',$last)
    Invoke-Ffmpeg @('-i',(Join-Path $encode "$b.mp4"),'-frames:v','1',$first)
    $transition = Join-Path $encode "transition-$a-$b.mp4"
    Invoke-Ffmpeg @('-loop','1','-framerate','12','-i',$last,'-loop','1','-framerate','12','-i',$first,
      '-filter_complex_threads','2','-filter_complex',"[0:v][1:v]blend=all_expr='A*(1-T)+B*T':shortest=1",
      '-t','1','-r','12','-an','-c:v','libx264','-threads','4','-crf','19','-pix_fmt','yuv420p',$transition)
  }
  $parts = @('1930','transition-1930-1942','1942','transition-1942-1945','1945')
  $list = Join-Path $encode 'concat.txt'
  $lines = foreach ($part in $parts) { "file '$((Join-Path $encode "$part.mp4").Replace('\','/'))'" }
  [System.IO.File]::WriteAllLines($list, [string[]]$lines, (New-Object System.Text.UTF8Encoding($false)))
  $video = Join-Path $root 'public/lessons/humanas/era-vargas.mp4'
  $poster = Join-Path $root 'public/lessons/humanas/era-vargas.jpg'
  Invoke-Ffmpeg @('-f','concat','-safe','0','-i',$list,'-c','copy','-movflags','+faststart',$video)
  Invoke-Ffmpeg @('-i',$video,'-frames:v','1','-q:v','3',$poster)
  foreach ($sample in @(@('1930','1'),@('1942','6'),@('1945','11'))) {
    $year,$time = $sample
    $thumb = Join-Path $root "public/lessons/humanas/vargas-$year.jpg"
    Invoke-Ffmpeg @('-ss',$time,'-i',$video,'-frames:v','1','-vf','scale=480:270','-q:v','3',$thumb)
  }
  Write-Output "Created $video"
} finally { Pop-Location }
