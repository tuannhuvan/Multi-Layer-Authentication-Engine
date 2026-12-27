function Get-StagingDatabaseSettings {
    $privateRoot = [IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'AuthShield-Signing-Mobile-Staging'))
    $configPath = Join-Path $privateRoot 'database.json'
    if (-not (Test-Path -LiteralPath $configPath)) { throw 'Initialize the new staging instance first.' }
    $settings = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
    if ($settings.schema -ne 'authshield_staging' -or $settings.port -ne 13326 -or $settings.dataDirectory -ne (Join-Path $privateRoot 'mariadb-data') -or $settings.rootClientConfig -ne (Join-Path $privateRoot 'root-client.ini')) { throw 'Refusing a database outside the isolated staging configuration.' }
    if ($settings.migrationUser -ne 'authshield_sm_migrate' -or $settings.appUser -ne 'authshield_sm_app') { throw 'Unexpected staging account names.' }
    return $settings
}
function Invoke-StagingSql {
    param($Settings,[string]$Sql)
    # Defaults file holds credentials outside Git. SQL uses stdin, never a command-line --execute argument.
    $result = $Sql | & $Settings.clientExecutable ("--defaults-extra-file=" + $Settings.rootClientConfig) '--batch' '--skip-column-names' 2>&1
    if ($LASTEXITCODE -ne 0) { throw 'A staging SQL operation failed; output suppressed to avoid exposing credentials.' }
    return $result
}
function Assert-StagingServer {
    param($Settings)
    $result = @(Invoke-StagingSql $Settings 'SELECT @@datadir,@@port;')
    if ($result.Count -ne 1) { throw 'Could not verify the database server identity.' }
    $fields = ([string]$result[0]).Split("`t")
    if ($fields.Count -ne 2) { throw 'Unexpected server identity response.' }
    $actualDirectory = [IO.Path]::GetFullPath($fields[0].Trim()).TrimEnd('\','/')
    $expectedDirectory = [IO.Path]::GetFullPath($Settings.dataDirectory).TrimEnd('\','/')
    if (-not $actualDirectory.Equals($expectedDirectory,[StringComparison]::OrdinalIgnoreCase) -or $fields[1] -ne '13326') { throw 'Refusing SQL: connected server is not the isolated staging instance.' }
}
function ConvertTo-StagingSqlLiteral {
    param([string]$Value)
    return "'" + $Value.Replace('\','\\').Replace("'","''") + "'"
}
