[CmdletBinding()]
param(
    [string]$JavaHome = 'C:\Users\huyke\.vscode\extensions\redhat.java-1.60.2026121008-win32-x64\jre\25.0.5.1-win32-x86_64',
    [string]$SecretPath = (Join-Path $env:LOCALAPPDATA 'AuthShield-Signing-Mobile-Staging\secrets.json'),
    [int]$Port = 18096
)

$ErrorActionPreference = 'Stop'
$repositoryRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$jarPath = Join-Path $repositoryRoot 'secure-app\target\authshield-secure-1.0.0.jar'
$javaPath = Join-Path $JavaHome 'bin\java.exe'
if (-not (Test-Path -LiteralPath $jarPath)) { throw 'Secure staging JAR missing. Build with Maven package first.' }
if (-not (Test-Path -LiteralPath $javaPath)) { throw 'JDK 25 executable missing. Provide -JavaHome.' }
if (-not (Test-Path -LiteralPath $SecretPath)) { throw 'Create the persistent staging key with Initialize-StagingSecrets.ps1 first.' }
if (Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue) {
    throw "Port $Port is occupied. Preserve the running process and choose another staging port."
}
if (-not $env:AUTHSHIELD_DB_URL -or -not $env:AUTHSHIELD_DB_USER -or -not $env:AUTHSHIELD_DB_PASSWORD) {
    throw 'Set AUTHSHIELD_DB_URL, AUTHSHIELD_DB_USER and AUTHSHIELD_DB_PASSWORD for the dedicated staging database.'
}
if ($env:AUTHSHIELD_DB_URL -cne 'jdbc:mariadb://127.0.0.1:13326/authshield_staging') {
    throw 'Only jdbc:mariadb://127.0.0.1:13326/authshield_staging is allowed by this launcher.'
}
if ($env:AUTHSHIELD_DB_USER -cne 'authshield_sm_app') { throw 'Use the dedicated authshield_sm_app runtime account.' }
function Get-AuthShieldJarDigest {
    param([Parameter(Mandatory=$true)][string]$Path)
    # Works in Windows PowerShell 5.1 even when Get-FileHash is unavailable.
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try {
        $stream = [System.IO.File]::OpenRead($Path)
        try {
            return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-', '').ToLowerInvariant()
        } finally {
            $stream.Dispose()
        }
    } finally {
        $sha.Dispose()
    }
}

$artifactHash = Get-AuthShieldJarDigest -Path $jarPath
$releaseDirectory = Join-Path (Join-Path $env:LOCALAPPDATA 'AuthShield-Signing-Mobile-Staging\releases') $artifactHash
New-Item -ItemType Directory -Force -Path $releaseDirectory | Out-Null
$releaseJar = Join-Path $releaseDirectory 'authshield-secure-1.0.0.jar'
if (Test-Path -LiteralPath $releaseJar) {
    if ((Get-AuthShieldJarDigest -Path $releaseJar) -cne $artifactHash) {
        throw 'Existing immutable release file has a different checksum. Preserve it for inspection; do not overwrite.'
    }
} else {
    # CreateNew never overwrites a JAR already used by another process.
    $sourceStream = [IO.File]::Open($jarPath, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::Read)
    try {
        $releaseStream = [IO.File]::Open($releaseJar, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
        try { $sourceStream.CopyTo($releaseStream) } finally { $releaseStream.Dispose() }
    } finally { $sourceStream.Dispose() }
    if ((Get-AuthShieldJarDigest -Path $releaseJar) -cne $artifactHash) {
        throw 'Source artifact changed while creating the immutable release. Partial release preserved; nothing was launched.'
    }
}
$secrets = Get-Content -LiteralPath $SecretPath -Raw | ConvertFrom-Json
if ([Convert]::FromBase64String($secrets.totpKey).Length -ne 32) { throw 'Persistent TOTP encryption key must contain 32 bytes.' }
$oldKey = $env:AUTHSHIELD_TOTP_KEY
$oldMigrationUser = $env:AUTHSHIELD_MIGRATION_USER
$oldMigrationPassword = $env:AUTHSHIELD_MIGRATION_PASSWORD
try {
    $env:AUTHSHIELD_TOTP_KEY = $secrets.totpKey
    # Migration credentials are deliberately excluded from the long-lived runtime process.
    $env:AUTHSHIELD_MIGRATION_USER = $null
    $env:AUTHSHIELD_MIGRATION_PASSWORD = $null
    Push-Location $releaseDirectory
    try {
        Write-Output ('Launching isolated staging artifact SHA256 ' + $artifactHash + ' from its immutable private release directory.')
        & $javaPath '-Xms64m' '-Xmx192m' '-jar' $releaseJar '--spring.flyway.enabled=false' '--authshield.legacy-grades.read-only=true' '--server.address=127.0.0.1' ("--server.port=$Port")
        if ($LASTEXITCODE -ne 0) { throw "Staging process exited with code $LASTEXITCODE." }
    } finally { Pop-Location }
} finally {
    $env:AUTHSHIELD_TOTP_KEY = $oldKey
    $env:AUTHSHIELD_MIGRATION_USER = $oldMigrationUser
    $env:AUTHSHIELD_MIGRATION_PASSWORD = $oldMigrationPassword
}
