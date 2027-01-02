param([string]$Destination = "$env:TEMP\medusa-humanas-assets")
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Path $Destination -Force | Out-Null
function Get-VerifiedAsset($Entry, [string]$RelativePath) {
  $target = Join-Path $Destination $RelativePath
  New-Item -ItemType Directory -Path (Split-Path $target) -Force | Out-Null
  if ((Test-Path -LiteralPath $target) -and (Get-FileHash -LiteralPath $target -Algorithm MD5).Hash.ToLowerInvariant() -eq $Entry.md5) { return }
  & curl.exe --fail --location --retry 3 --silent --show-error $Entry.url --output $target
  if ($LASTEXITCODE -ne 0) { throw "Download failed: $RelativePath" }
  if ((Get-FileHash -LiteralPath $target -Algorithm MD5).Hash.ToLowerInvariant() -ne $Entry.md5) { throw "Checksum mismatch: $RelativePath" }
}
foreach ($name in @('asphalt_03','brick_wall_003','concrete_pavement','forest_floor','cobblestone_floor_03')) {
  $files = Invoke-RestMethod "https://api.polyhaven.com/files/$name"
  Get-VerifiedAsset $files.Diffuse.'1k'.jpg "$name.jpg"
  Get-VerifiedAsset $files.nor_gl.'1k'.exr "$name-normal.exr"
}
$tree = (Invoke-RestMethod 'https://api.polyhaven.com/files/tree_small_02').blend.'1k'.blend
Get-VerifiedAsset $tree 'tree_small_02.blend'
foreach ($entry in $tree.include.PSObject.Properties) {
  Get-VerifiedAsset $entry.Value $entry.Name
}
$cars = @{
  'realistic-modern-car'='a60a5a2cef62fb81063937cdadca51d8dce06bd6f2336c466f22bbfd9282a922'
  'silver-sedan-car'='f25096fa940b1ece067017b70fff6d9dff65aa610aabb08c3015b545d4a9c379'
  'city-transit-bus'='61cc50d5a53f04b70873b4048280e19dcd3c07806ef19a7b7fe96adb1ad4b49a'
  'blue-hatchback-car'='24409916c6a5cd556bb79b7624f1913d7b048c54545cd9d3a74c08cecd8f72bc'
  '1930s-black-sedan'='c04f95af07af26bdd7414e443a9b6eea921fbfe87072b93a71d782bf5a388eeb'
}
foreach ($name in $cars.Keys) {
  $target = Join-Path $Destination "$name.glb"
  if (-not (Test-Path -LiteralPath $target)) {
    & curl.exe --fail --location --retry 3 --silent --show-error "https://cdn.mint.gg/owned-artifacts/$($cars[$name])" --output $target
    if ($LASTEXITCODE -ne 0) { throw "Download failed: $name" }
  }
}
Write-Output "Assets verified in $Destination"
