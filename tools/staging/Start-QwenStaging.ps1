[CmdletBinding()]
param(
    [string]$OllamaPath = (Join-Path $env:LOCALAPPDATA 'AuthShield-Staging\ollama\bin\ollama.exe'),
    [string]$ModelsPath = (Join-Path $env:LOCALAPPDATA 'AuthShield-Staging\ollama\models')
)

$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $OllamaPath -PathType Leaf)) {
    throw 'Portable staging Ollama executable missing. Install the verified official release in the separate staging directory.'
}
if (Get-NetTCPConnection -State Listen -LocalPort 11434 -ErrorAction SilentlyContinue) {
    throw 'Port 11434 is occupied. Preserve the running service; do not stop or replace it. Configure a separate staging port deliberately.'
}
$resolvedModelsPath = [IO.Path]::GetFullPath($ModelsPath)
$repositoryRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
if ($resolvedModelsPath.StartsWith($repositoryRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
    throw 'Store downloaded model data outside the Git worktree.'
}
New-Item -ItemType Directory -Force -Path $resolvedModelsPath | Out-Null
$names = @('OLLAMA_HOST', 'OLLAMA_MODELS', 'OLLAMA_NUM_PARALLEL', 'OLLAMA_MAX_LOADED_MODELS')
$previous = @{}
foreach ($name in $names) { $previous[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }
try {
    $env:OLLAMA_HOST = '127.0.0.1:11434'
    $env:OLLAMA_MODELS = $resolvedModelsPath
    $env:OLLAMA_NUM_PARALLEL = '1'
    $env:OLLAMA_MAX_LOADED_MODELS = '1'
    Write-Output 'Starting the isolated staging Ollama service on 127.0.0.1:11434. No existing service is stopped.'
    & $OllamaPath serve
    if ($LASTEXITCODE -ne 0) { throw "Staging Ollama exited with code $LASTEXITCODE." }
} finally {
    foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name, $previous[$name], 'Process') }
}
