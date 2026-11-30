param([int]$Port = 8765, [switch]$NoBrowser)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Runner = $null
$PythonPrefix = @()

$PyLauncher = Get-Command py.exe -ErrorAction SilentlyContinue
if ($PyLauncher) {
    & $PyLauncher.Source -3 --version *> $null
    if ($LASTEXITCODE -eq 0) {
        $Runner = $PyLauncher.Source
        $PythonPrefix = @("-3")
    }
}

if (-not $Runner) {
    $PythonCommand = Get-Command python.exe -ErrorAction SilentlyContinue
    if ($PythonCommand) {
        & $PythonCommand.Source --version *> $null
        if ($LASTEXITCODE -eq 0) { $Runner = $PythonCommand.Source }
    }
}

if (-not $Runner) { throw "Python 3 was not found. Install Python or add py.exe/python.exe to PATH." }

$Server = Join-Path $Root "server.py"
$PythonArguments = @($PythonPrefix) + @($Server, "start", "--port", "$Port", "--page", "lab.html")
if ($NoBrowser) { $PythonArguments += "--no-browser" }
& $Runner @PythonArguments
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
