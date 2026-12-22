# Run from the repository root after the portable build.
$ErrorActionPreference = 'Stop'
$manifest = Get-Content -LiteralPath 'package.json' -Raw | ConvertFrom-Json
$tag = "v$($manifest.version)"
$platform = "DeepFish-Desktop-Pet-$tag-win-x64"
$artifacts = (Resolve-Path -LiteralPath '.release').Path
$folder = Join-Path $artifacts $platform
$archive = Join-Path $artifacts "$platform.zip"

foreach ($name in @('大肥鱼桌宠.exe','使用说明.txt','DeepFish-LICENSE.txt','MediaPipe-LICENSE.txt',
    'runtime\electron.exe','runtime\resources\app\main.js','runtime\resources\app\rhythm.exe',
    'runtime\resources\app\lib\face.task','runtime\resources\app\lib\hand.task')) {
    if (!(Test-Path -LiteralPath (Join-Path $folder $name) -PathType Leaf)) { throw "Missing $name" }
}
$unexpected = Get-ChildItem -LiteralPath $folder -File -Recurse -Force | Where-Object {
    $_.Name -match '^(daily|position)\.json|^core\.js$|live2dcubismcore|\.moc3$|\.model3\.json$|\.motion3\.json$|^\.env|^\.npmrc$'
}
if ($unexpected) { throw 'Unexpected model, SDK or local data in Windows archive' }

$pack = npm pack --json --ignore-scripts --pack-destination $artifacts | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or $pack.name -ne '@vector-0-225/deepfish-desktop-pet' -or $pack.version -ne $manifest.version) {
    throw 'Invalid npm tarball'
}
$paths = @($pack.files.path)
foreach ($file in @('package.json','scripts/build.cjs','src/main.js','src/rhythm.cpp','licenses/DeepFish-LICENSE.txt','launcher/StartPet.cs')) {
    if ($file -notin $paths) { throw "Missing package file $file" }
}
foreach ($file in $paths) {
    if ($file -notmatch '^(package.json|README.md|(src|scripts|licenses|tests|launcher|docs)/[^/]+\.(css|html|cjs|js|cs|json|cpp|txt))$' -or
        $file -match 'daily\.json|position\.json|core\.js|live2dcubismcore|model3\.json') { throw "Unexpected package file $file" }
}
$tarball = Join-Path $artifacts $pack.filename
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($folder, $archive, [IO.Compression.CompressionLevel]::Optimal, $true, [Text.Encoding]::UTF8)
$zip = [System.IO.Compression.ZipFile]::OpenRead($archive)
try {
    if ($zip.Entries.FullName -notcontains "$platform/大肥鱼桌宠.exe") { throw 'Launcher missing from ZIP' }
    Write-Output "Verified ZIP with $($zip.Entries.Count) files and npm tarball with $($paths.Count) files"
} finally { $zip.Dispose() }
$hashes = foreach ($file in @($archive,$tarball)) {
    (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant() + '  ' + [IO.Path]::GetFileName($file)
}
$hashes | Set-Content -LiteralPath (Join-Path $artifacts 'SHA256SUMS.txt') -Encoding ascii
$hashes
