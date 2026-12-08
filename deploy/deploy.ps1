[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$Server,

    [string]$User = 'deploy',

    [string]$RemoteRoot = '/var/www/snow-tree',

    [switch]$RunE2E
)

$ErrorActionPreference = 'Stop'
$AppDir = Resolve-Path (Join-Path $PSScriptRoot '..\app')
$Release = Get-Date -Format 'yyyyMMdd-HHmmss'
$Target = "$User@$Server"
$RemoteRelease = "$RemoteRoot/releases/$Release"

if (-not (Get-Command ssh -ErrorAction SilentlyContinue)) {
    throw 'OpenSSH client is required: ssh was not found.'
}

if (-not (Get-Command scp -ErrorAction SilentlyContinue)) {
    throw 'OpenSSH client is required: scp was not found.'
}

Push-Location $AppDir
try {
    npm ci
    npm run typecheck
    npm run test
    if ($RunE2E) {
        npm run e2e
    } else {
        npm run build
    }

    ssh $Target "mkdir -p '$RemoteRelease'"
    scp -r .\dist\* "${Target}:${RemoteRelease}/"
    ssh $Target "ln -sfn '$RemoteRelease' '$RemoteRoot/current'"

    Write-Host "Release published: $Release"
    Write-Host "Current symlink: $RemoteRoot/current"
    Write-Host 'Reload Nginx or run certbot from the runbook when server config changes.'
} finally {
    Pop-Location
}
