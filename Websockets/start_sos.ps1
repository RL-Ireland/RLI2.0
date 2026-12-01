$ErrorActionPreference = "Stop"
$port = 49322
$address = "127.0.0.1"
$timeoutSeconds = 20

function Test-RelayListening {
    $client = New-Object System.Net.Sockets.TcpClient
    $result = $null
    try {
        $result = $client.BeginConnect($address, $port, $null, $null)
        if (-not $result.AsyncWaitHandle.WaitOne(250)) {
            return $false
        }

        $client.EndConnect($result)
        return $true
    }
    catch {
        return $false
    }
    finally {
        if ($result -ne $null) {
            $result.AsyncWaitHandle.Close()
        }
        $client.Close()
    }
}

if (Test-RelayListening) {
    Write-Output "Overlay WebSocket relay is already listening on port $port."
    exit 0
}

$nodeProcess = Start-Process `
    -FilePath "node" `
    -ArgumentList @("ws-relay.js", "--port", "$port") `
    -WorkingDirectory $PSScriptRoot `
    -PassThru

$deadline = (Get-Date).AddSeconds($timeoutSeconds)
while ((Get-Date) -lt $deadline) {
    $nodeProcess.Refresh()
    if ($nodeProcess.HasExited) {
        throw "The overlay relay exited before opening port $port."
    }

    if (Test-RelayListening) {
        Write-Output "Overlay WebSocket relay is listening on port $port."
        exit 0
    }

    Start-Sleep -Milliseconds 250
}

Stop-Process -Id $nodeProcess.Id -ErrorAction SilentlyContinue
throw "Timed out waiting for the overlay relay to listen on port $port."
