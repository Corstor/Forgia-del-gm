<#
.SYNOPSIS
  Starts Forgia del GM on Windows.
.DESCRIPTION
  If Node.js >= 18 is not installed, downloads a portable copy into .\.node
  (no admin rights needed, nothing is installed system-wide).
#>
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

$NodeMajor    = 22                 # Node.js line to download when none is installed
$MinMajor     = 18                 # Oldest Node.js major version the server supports
$LocalNodeDir = Join-Path $PSScriptRoot '.node'
$Port         = if ($env:PORT) { $env:PORT } else { '8080' }
$Url          = "http://localhost:$Port"

# Returns the major version of the node.exe found on PATH, or 0 if there is none.
function Get-SystemNodeMajor {
    $cmd = Get-Command node.exe -ErrorAction SilentlyContinue
    if (-not $cmd) { return 0 }
    try { return [int](& $cmd.Source -p "process.versions.node.split('.')[0]") } catch { return 0 }
}

# Downloads the latest Node.js $NodeMajor.x zip for this CPU into .\.node,
# checking the SHA-256 published by nodejs.org.
function Install-PortableNode {
    $cpu = if ($env:PROCESSOR_ARCHITEW6432) { $env:PROCESSOR_ARCHITEW6432 } else { $env:PROCESSOR_ARCHITECTURE }
    switch ($cpu) {
        'AMD64' { $arch = 'x64' }
        'ARM64' { $arch = 'arm64' }
        default { throw "Unsupported CPU architecture: $cpu. Install Node.js from https://nodejs.org" }
    }

    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $ProgressPreference = 'SilentlyContinue'   # progress bar makes Invoke-WebRequest very slow on PowerShell 5.1

    $base = "https://nodejs.org/dist/latest-v$NodeMajor.x"
    $sums = (Invoke-WebRequest -Uri "$base/SHASUMS256.txt" -UseBasicParsing).Content
    $line = $sums -split "`n" | Where-Object { $_ -match "node-v[\d.]+-win-$arch\.zip\s*$" } | Select-Object -First 1
    if (-not $line) { throw "No Windows $arch build of Node.js $NodeMajor.x found" }
    $hash, $file = $line.Trim() -split '\s+'

    $tmp = Join-Path ([IO.Path]::GetTempPath()) ("forgia-node-" + [guid]::NewGuid())
    New-Item -ItemType Directory -Path $tmp | Out-Null
    try {
        $zip = Join-Path $tmp $file
        Invoke-WebRequest -Uri "$base/$file" -OutFile $zip -UseBasicParsing
        if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $hash) {
            throw "Checksum mismatch for ${file}: download aborted"
        }
        Expand-Archive -LiteralPath $zip -DestinationPath $tmp -Force
        $extracted = Join-Path $tmp ([IO.Path]::GetFileNameWithoutExtension($file))
        if (Test-Path -LiteralPath $LocalNodeDir) { Remove-Item -LiteralPath $LocalNodeDir -Recurse -Force }
        Move-Item -LiteralPath $extracted -Destination $LocalNodeDir
    }
    finally {
        Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue
    }
}

try {
    # 1. Pick a Node.js: the system one if recent enough, otherwise the portable copy.
    if ((Get-SystemNodeMajor) -ge $MinMajor) {
        Write-Host "Using system Node.js $(& node.exe -v)"
    }
    else {
        if (-not (Test-Path -LiteralPath (Join-Path $LocalNodeDir 'node.exe'))) {
            Write-Host "Node.js $MinMajor+ not found: downloading a portable copy into .\.node ..."
            Install-PortableNode
        }
        $env:Path = "$LocalNodeDir;$env:Path"
        Write-Host "Using portable Node.js $(& node.exe -v)"
    }

    # 2. Install the dependencies the first time. When the frontend is already built (public\) only what the server
    #    needs is installed; otherwise everything, because building the frontend needs Vite.
    $IsBuilt = Test-Path -LiteralPath (Join-Path $PSScriptRoot 'public\index.html')
    if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'node_modules\express'))) {
        Write-Host 'Installing dependencies ...'
        if ($IsBuilt) { & npm.cmd install --omit=dev --no-audit --no-fund } else { & npm.cmd install --no-audit --no-fund }
        if ($LASTEXITCODE -ne 0) { throw 'npm install failed' }
    }

    # 3. Build the frontend if it is not built yet.
    if (-not $IsBuilt) {
        Write-Host 'Building the frontend ...'
        & npm.cmd run build
        if ($LASTEXITCODE -ne 0) { throw 'npm run build failed' }
    }

    # 4. Open the browser shortly after the server starts, then run the server (Ctrl+C to stop).
    Start-Job -ScriptBlock { param($u) Start-Sleep -Seconds 2; Start-Process $u } -ArgumentList $Url | Out-Null
    & node.exe server.js
    if ($LASTEXITCODE -ne 0) { throw "Server exited with code $LASTEXITCODE" }
}
catch {
    Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
