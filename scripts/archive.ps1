$ErrorActionPreference = 'Stop'
$projectRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$outputDir = Join-Path $projectRoot 'artifacts'
New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
$version = '1.0.0-rc.1'
$sourcePath = Join-Path $outputDir "peaktempo-$version-source.zip"
$runtimePath = Join-Path $outputDir "peaktempo-$version-runtime.zip"

# Deliberate allowlist: never walk the parent folder, installed DSH, or user data.
$rootFiles = @('LICENSE','PRIVACY.md','SECURITY.md','CONTRIBUTING.md','PROVENANCE.md','README.md','DEVELOPMENT.md','CHANGELOG.md','.gitignore','.gitattributes','package.json','package-lock.json','tsconfig.json','index.js','cordis.patch.yml','icon.svg')
$sourceDirs = @('src','tests','scripts','locale','dist')
$sourceFiles = @($rootFiles | ForEach-Object { Get-Item -LiteralPath (Join-Path $projectRoot $_) })
foreach ($dir in $sourceDirs) {
    $sourceFiles += @(Get-ChildItem -LiteralPath (Join-Path $projectRoot $dir) -File -Recurse)
}
$sourceEntries = @($sourceFiles | ForEach-Object { $_.FullName.Substring($projectRoot.Length + 1).Replace('\','/') } | Sort-Object)
$runtimeEntries = @(@(
    'package.json','index.js','dist/client.js','cordis.patch.yml','icon.svg','README.md','CHANGELOG.md','LICENSE','PRIVACY.md','SECURITY.md'
) + @(Get-ChildItem -LiteralPath (Join-Path $projectRoot 'locale') -File | ForEach-Object { 'locale/' + $_.Name }) | Sort-Object)

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$fixedTime = [DateTimeOffset]::new(2026, 11, 28, 0, 0, 0, [TimeSpan]::Zero)

function New-AllowlistedZip([string]$archivePath, [string[]]$entries) {
    $stream = [IO.File]::Open($archivePath, [IO.FileMode]::Create)
    try {
        $zip = [IO.Compression.ZipArchive]::new($stream, [IO.Compression.ZipArchiveMode]::Create)
        try {
            foreach ($relative in $entries) {
                $fullPath = [IO.Path]::GetFullPath((Join-Path $projectRoot $relative))
                if (!$fullPath.StartsWith($projectRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { throw "Archive path escaped project: $relative" }
                $file = Get-Item -LiteralPath $fullPath
                if ($file.PSIsContainer) { throw "Archive disallows directories: $relative" }
                if (($file.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) { throw "Archive disallows symlinks: $relative" }
                if ($relative -match '(^|/)(\.git|node_modules|\.env[^/]*|\.cache|artifacts)(/|$)|\.(log|zip|tgz)$') { throw "Excluded archive entry: $relative" }
                if ($file.Length -gt 1MB) { throw "Unexpected large file: $relative" }
                $entry = $zip.CreateEntry($relative, [IO.Compression.CompressionLevel]::Optimal)
                $entry.LastWriteTime = $fixedTime
                $inputStream = [IO.File]::OpenRead($fullPath)
                $entryStream = $entry.Open()
                try { $inputStream.CopyTo($entryStream) } finally { $entryStream.Dispose(); $inputStream.Dispose() }
            }
        } finally { $zip.Dispose() }
    } finally { $stream.Dispose() }
}

function Assert-AllowlistedZip([string]$archivePath, [string[]]$entries) {
    $check = [IO.Compression.ZipFile]::OpenRead($archivePath)
    try {
        $names = @($check.Entries | ForEach-Object { $_.FullName })
        if ($names.Count -ne $entries.Count) { throw "Archive entry count mismatch: $($names.Count) != $($entries.Count)" }
        foreach ($required in $entries) {
            if ($names -notcontains $required) { throw "Missing archive entry: $required" }
        }
        foreach ($entry in $check.Entries) {
            $memory = [IO.MemoryStream]::new()
            $content = $entry.Open()
            try { $content.CopyTo($memory) } finally { $content.Dispose() }
            $original = [IO.File]::ReadAllBytes((Join-Path $projectRoot $entry.FullName))
            if ([Convert]::ToBase64String($memory.ToArray()) -cne [Convert]::ToBase64String($original)) { throw "Archive mismatch: $($entry.FullName)" }
            $text = [Text.Encoding]::UTF8.GetString($memory.ToArray())
            if ($text -match '(?i)sk-[A-Za-z0-9]{20,}|-----BEGIN (RSA |OPENSSH |EC )?PRIVATE KEY-----|C:\\Users\\|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}') { throw "Potential secret or personal path in $($entry.FullName)" }
            # Permit only the maintainer-approved public contact in SECURITY.md.
            # Match the complete address; never exempt other email addresses or secret patterns.
            foreach ($email in [regex]::Matches($text, '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}')) {
                if ($entry.FullName -ceq 'SECURITY.md' -and $email.Value -cmatch '^peaktempo[.]dev@gmail[.]com$') { continue }
                throw "Potential private email address in $($entry.FullName)"
            }
            $memory.Dispose()
        }
    } finally { $check.Dispose() }
}

function Get-Sha256([string]$path) {
    $hashStream = [IO.File]::OpenRead($path)
    $hasher = [Security.Cryptography.SHA256]::Create()
    try { $hash = [BitConverter]::ToString($hasher.ComputeHash($hashStream)).Replace('-','').ToLowerInvariant() }
    finally { $hasher.Dispose(); $hashStream.Dispose() }
    return $hash
}

New-AllowlistedZip $sourcePath $sourceEntries
Assert-AllowlistedZip $sourcePath $sourceEntries
Write-Output "Source: $sourcePath"
Write-Output "Entries: $($sourceEntries.Count); bytes: $((Get-Item -LiteralPath $sourcePath).Length); SHA256: $(Get-Sha256 $sourcePath)"

New-AllowlistedZip $runtimePath $runtimeEntries
Assert-AllowlistedZip $runtimePath $runtimeEntries
if ($runtimeEntries.Count -ne 20) { throw "Runtime package must contain 20 files; found $($runtimeEntries.Count)" }
Write-Output "Runtime: $runtimePath"
Write-Output "Entries: $($runtimeEntries.Count); bytes: $((Get-Item -LiteralPath $runtimePath).Length); SHA256: $(Get-Sha256 $runtimePath)"
