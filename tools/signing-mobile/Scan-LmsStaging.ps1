[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$ExpectedTrivyVersion,
    [string]$OutputDirectory,
    [string]$TrivyPath = 'trivy',
    [string]$ArtifactPath,
    [string]$CacheDirectory = (Join-Path $env:LOCALAPPDATA 'AuthShield-Staging\trivy\cache')
)

$ErrorActionPreference = 'Stop'
$repositoryRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
if (-not $OutputDirectory) { $OutputDirectory = Join-Path $repositoryRoot 'reports\staging-security' }
$outputPath = [IO.Path]::GetFullPath($OutputDirectory)
New-Item -ItemType Directory -Force -Path $outputPath | Out-Null
$results = [Collections.Generic.List[object]]::new()
$exitCode = 2
try {
    $null = Get-Command $TrivyPath -ErrorAction Stop
    $versionText = (& $TrivyPath --version | Out-String)
    if ($LASTEXITCODE -ne 0) { throw 'Unable to read installed Trivy version.' }
    $versionText | Set-Content -LiteralPath (Join-Path $outputPath 'trivy-version.txt') -Encoding utf8
    if ($versionText -notmatch ('(?m)^Version:\s*' + [Regex]::Escape($ExpectedTrivyVersion) + '\s*$')) {
        throw 'Installed Trivy version differs from the version explicitly approved for this runner.'
    }
    $defaultJar = Join-Path $repositoryRoot 'secure-app\target\authshield-secure-1.0.0.jar'
    $jarPath = $(if ($ArtifactPath) { [IO.Path]::GetFullPath($ArtifactPath) } else { $defaultJar })
    $releaseRoot = [IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'AuthShield-Signing-Mobile-Staging\releases'))
    if ($jarPath -cne $defaultJar) {
        $parent = Split-Path -Parent $jarPath
        $releaseHash = Split-Path -Leaf $parent
        if (-not $jarPath.StartsWith($releaseRoot + '\', [StringComparison]::OrdinalIgnoreCase) -or $releaseHash -notmatch '^[a-f0-9]{64}$' -or (Split-Path -Leaf $jarPath) -cne 'authshield-secure-1.0.0.jar') {
            throw 'Only the worktree JAR or a private SHA-pinned staging release may be scanned.'
        }
        if ((Get-FileHash -LiteralPath $jarPath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $releaseHash) {
            throw 'Private release path and actual artifact SHA256 differ.'
        }
    }
    $artifactDirectory = Split-Path -Parent $jarPath
    if (-not (Test-Path -LiteralPath $jarPath)) { throw 'Build the secure JAR before scanning dependencies.' }
    $artifactHashBefore = (Get-FileHash -LiteralPath $jarPath -Algorithm SHA256).Hash.ToLowerInvariant()
    $frontendDirectory = 'lms-frontend'
    $scopes = @(
        # Trivy intentionally disables JAR detection in fs mode; rootfs scans the built archive.
        @{ name = 'secure-backend-dependencies'; command = 'rootfs'; path = $artifactDirectory; scanners = 'vuln' },
        @{ name = 'secure-backend-source'; command = 'fs'; path = (Join-Path $repositoryRoot 'secure-app\src'); scanners = 'secret,misconfig' },
        @{ name = 'secure-frontend'; command = 'fs'; path = (Join-Path $repositoryRoot $frontendDirectory); scanners = 'vuln,secret,misconfig' },
        @{ name = 'mobile-android-source'; command = 'fs'; path = (Join-Path $repositoryRoot 'mobile-android-v3\app\src'); scanners = 'secret,misconfig' },
        @{ name = 'mobile-flutter-source'; command = 'fs'; path = (Join-Path $repositoryRoot 'mobile-flutter-v3\lib'); scanners = 'secret,misconfig' },
        @{ name = 'mobile-android-tooling'; command = 'fs'; path = (Join-Path $repositoryRoot 'mobile-android-v3\tool'); scanners = 'secret,misconfig' },
        @{ name = 'mobile-flutter-tooling'; command = 'fs'; path = (Join-Path $repositoryRoot 'mobile-flutter-v3\tool'); scanners = 'secret,misconfig' },
        @{ name = 'staging-tooling'; command = 'fs'; path = (Join-Path $repositoryRoot 'tools\signing-mobile'); scanners = 'secret,misconfig' }
    )
    foreach ($scope in $scopes) {
        $report = Join-Path $outputPath ($scope.name + '.json')
        $log = Join-Path $outputPath ($scope.name + '.log')
        # A missing vulnerability database or failed download is a failed scan, never CLEAN.
        $savedPreference = $ErrorActionPreference
        try {
            $ErrorActionPreference = 'Continue'
            & $TrivyPath $scope.command --cache-dir $CacheDirectory --disable-telemetry --scanners $scope.scanners --severity 'HIGH,CRITICAL' --exit-code 1 --list-all-pkgs --format json --output $report --skip-dirs node_modules $scope.path *> $log
            $code = $LASTEXITCODE
        } finally { $ErrorActionPreference = $savedPreference }
        $packageCount = 0
        if (Test-Path -LiteralPath $report) {
            $payload = Get-Content -LiteralPath $report -Raw | ConvertFrom-Json
            foreach ($target in $payload.Results) { $packageCount += @($target.Packages).Where({ $null -ne $_ }).Count }
        }
        if ($scope.name -eq 'secure-backend-dependencies' -and $packageCount -eq 0) {
            $code = 2
            'Dependency coverage failed: scanner identified no packages inside the built JAR.' | Add-Content -LiteralPath $log
        }
        $results.Add([pscustomobject]@{ scope = $scope.name; command = $scope.command; exitCode = $code; packagesIdentified = $packageCount; report = $report; log = $log })
    }
    $artifactHashAfter = (Get-FileHash -LiteralPath $jarPath -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($artifactHashAfter -ne $artifactHashBefore) { throw 'The built JAR changed during scanning; scan evidence is stale.' }
    $exitCode = $(if (@($results | Where-Object exitCode -ne 0).Count -eq 0) { 0 } else { 1 })
} catch {
    $results.Add([pscustomobject]@{ scope = 'scanner-availability'; exitCode = 2; error = $_.Exception.Message })
    Write-Error $_ -ErrorAction Continue
} finally {
    [ordered]@{
        checkedAtUtc = [DateTime]::UtcNow.ToString('o')
        expectedTrivyVersion = $ExpectedTrivyVersion
        artifactSha256 = $artifactHashBefore
        artifactPath = $jarPath
        frontendDirectory = $frontendDirectory
        commandExitCode = $exitCode
        checks = @($results.ToArray())
        note = 'Only real Trivy executions are recorded. No independent review or release approval is implied. A missing scanner, database, build or version mismatch fails this command.'
    } | ConvertTo-Json -Depth 7 | Set-Content -LiteralPath (Join-Path $outputPath 'summary.json') -Encoding utf8
}
exit $exitCode
