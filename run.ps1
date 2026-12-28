# Starts the whole stack: Postgres (docker compose) -> backend -> frontend. Ctrl+C stops the app.
# Works in Windows PowerShell 5.1 and PowerShell 7.

$ErrorActionPreference = 'Continue'
$root = $PSScriptRoot
$backendDir = Join-Path $root 'backend'
$frontendDir = Join-Path $root 'frontend'
$appUrl = 'http://localhost:4200'
$readyTimeoutSeconds = 600

# PID -> creation time of every process started by this script, including descendants.
$owned = @{}

function Test-PortInUse([int]$Port) {
    $listeners = [System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
    [bool]($listeners | Where-Object { $_.Port -eq $Port })
}

function Assert-PortFree([int]$Port) {
    if (Test-PortInUse $Port) {
        throw "Port $Port is already in use. Stop the process that holds it and run the script again (see RUN.md, Troubleshooting)."
    }
}

# Records descendants while their parents are still known, so that none is lost if a parent exits first.
function Update-OwnedProcesses {
    $all = Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId, CreationDate
    do {
        $added = $false
        foreach ($p in $all) {
            $id = [int]$p.ProcessId
            $parent = [int]$p.ParentProcessId
            # A child cannot be older than its parent; this rejects reused PIDs.
            if (-not $owned.ContainsKey($id) -and $owned.ContainsKey($parent) -and
                $p.CreationDate -ge $owned[$parent].AddSeconds(-1)) {
                $owned[$id] = $p.CreationDate
                $added = $true
            }
        }
    } while ($added)
}

function Stop-OwnedProcesses {
    foreach ($attempt in 1..3) {
        Update-OwnedProcesses
        foreach ($p in Get-CimInstance Win32_Process -Property ProcessId, CreationDate) {
            $id = [int]$p.ProcessId
            if ($owned.ContainsKey($id) -and [math]::Abs(($p.CreationDate - $owned[$id]).TotalSeconds) -lt 1) {
                Stop-Process -Id $id -Force -ErrorAction SilentlyContinue
            }
        }
        Start-Sleep -Milliseconds 500
    }
}

function Start-App([string]$Directory, [string]$Command) {
    $process = Start-Process -FilePath $env:ComSpec -ArgumentList "/d /c $Command <NUL" `
        -WorkingDirectory $Directory -NoNewWindow -PassThru -ErrorAction Stop
    $owned[$process.Id] = $process.StartTime
    $process
}

function Test-BackendUp {
    try {
        (Invoke-RestMethod 'http://localhost:8080/actuator/health' -TimeoutSec 3).status -eq 'UP'
    } catch { $false }
}

function Test-ProxiedPing {
    try {
        (Invoke-RestMethod "$appUrl/api/ping" -TimeoutSec 3).status -eq 'ok'
    } catch { $false }
}

function Wait-Until([scriptblock]$Condition, $Process, [string]$Name) {
    $deadline = (Get-Date).AddSeconds($readyTimeoutSeconds)
    while (-not (& $Condition)) {
        Update-OwnedProcesses
        if ($Process.HasExited) { throw "The $Name stopped during startup. See its output above." }
        if ((Get-Date) -gt $deadline) { throw "The $Name did not respond within $readyTimeoutSeconds seconds." }
        Start-Sleep -Seconds 1
    }
}

$exitCode = 0
Push-Location $root
try {
    foreach ($tool in 'docker', 'node', 'npm') {
        if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { throw "'$tool' was not found on PATH." }
    }
    if (-not $env:JAVA_HOME -and -not (Get-Command java -ErrorAction SilentlyContinue)) {
        throw "No JDK found: set JAVA_HOME or put 'java' on PATH."
    }
    docker info *> $null
    if ($LASTEXITCODE -ne 0) { throw 'The Docker daemon is not reachable. Start Docker Desktop and try again.' }

    Assert-PortFree 8080
    Assert-PortFree 4200

    $dbRunning = [bool](docker compose ps --quiet --status running db)
    if ($dbRunning) {
        Write-Host '==> Postgres is already running; leaving it as it is.'
        docker compose up -d --wait --no-recreate
    } else {
        Assert-PortFree 5432
        Write-Host '==> Starting Postgres...'
        docker compose up -d --wait
    }
    if ($LASTEXITCODE -ne 0) { throw 'Postgres did not become healthy (docker compose up failed).' }

    if (-not (Test-Path (Join-Path $frontendDir 'node_modules'))) {
        Write-Host '==> Installing frontend dependencies (npm install)...'
        Push-Location $frontendDir
        try { npm install } finally { Pop-Location }
        if ($LASTEXITCODE -ne 0) { throw 'npm install failed.' }
    }

    Write-Host '==> Starting the backend...'
    $backend = Start-App $backendDir '.\mvnw.cmd spring-boot:run'
    Wait-Until { Test-BackendUp } $backend 'backend'

    Write-Host '==> Starting the frontend...'
    $frontend = Start-App $frontendDir 'npm start'
    Wait-Until { Test-ProxiedPing } $frontend 'frontend'

    Write-Host ''
    Write-Host "==> READY: $appUrl" -ForegroundColor Green
    Write-Host '    Press Ctrl+C to stop the backend and frontend. Postgres stays up (docker compose down).'
    Write-Host ''

    while (-not $backend.HasExited -and -not $frontend.HasExited) {
        Update-OwnedProcesses
        Start-Sleep -Seconds 2
    }
    throw 'The backend or the frontend stopped unexpectedly. See its output above.'
} catch {
    Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
    $exitCode = 1
} finally {
    if ($owned.Count -gt 0) {
        Write-Host '==> Stopping the backend and frontend...'
        Stop-OwnedProcesses
        Write-Host '==> Stopped.'
    }
    Pop-Location
}
exit $exitCode
