param(
    [Parameter(Mandatory = $true)]
    [string]$SceneArchive,
    [Parameter(Mandatory = $true)]
    [string]$PythonHome,
    [Parameter(Mandatory = $true)]
    [string]$ProgressScript,
    [Parameter(Mandatory = $true)]
    [string]$ScenePreprocessor,
    [Parameter(Mandatory = $true)]
    [string]$OverlayPages
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
Add-Type -AssemblyName System.Windows.Forms

function Wait-ForObsToClose {
    while (Get-Process -Name 'obs64', 'obs32' -ErrorAction SilentlyContinue) {
        $result = [System.Windows.Forms.MessageBox]::Show(
            'OBS Studio is running. Close OBS, then select Retry to continue importing the RLI scene collection.',
            'RLI Overlay Controller Setup',
            [System.Windows.Forms.MessageBoxButtons]::RetryCancel,
            [System.Windows.Forms.MessageBoxIcon]::Warning
        )

        if ($result -ne [System.Windows.Forms.DialogResult]::Retry) {
            throw 'OBS Studio must be closed before the scene collection can be imported.'
        }
    }
}

function Get-NativeExitCode {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Executable,
        [Parameter(Mandatory = $true)]
        [AllowEmptyCollection()]
        [string[]]$Arguments,
        [string]$StandardOutputPath,
        [string]$StandardErrorPath,
        [switch]$ShowWindow
    )

    $startParameters = @{
        FilePath = $Executable
        Wait = $true
        PassThru = $true
        WindowStyle = if ($ShowWindow) { 'Normal' } else { 'Hidden' }
    }
    if ($Arguments.Count -gt 0) {
        $quotedArguments = foreach ($argument in $Arguments) {
            '"' + ($argument -replace '(\\*)"', '$1$1\"' -replace '(\\+)$', '$1$1') + '"'
        }
        $startParameters.ArgumentList = $quotedArguments -join ' '
    }
    if ($StandardOutputPath) {
        $startParameters.RedirectStandardOutput = $StandardOutputPath
    }
    if ($StandardErrorPath) {
        $startParameters.RedirectStandardError = $StandardErrorPath
    }

    $process = Start-Process @startParameters

    return $process.ExitCode
}

function Write-InstallStage {
    param([Parameter(Mandatory = $true)][string]$Message)

    $temporaryStatusFile = "$statusFile.tmp"
    Set-Content -LiteralPath $temporaryStatusFile -Value $Message -Encoding UTF8
    Move-Item -LiteralPath $temporaryStatusFile -Destination $statusFile -Force
    $timestamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
    Add-Content -LiteralPath $logFile -Value "[$timestamp] $Message" -Encoding UTF8
    Write-Host "[$timestamp] $Message"
}

function Write-InstallProgress {
    param([Parameter(Mandatory = $true)][string]$Message)

    $temporaryStatusFile = "$statusFile.tmp"
    Set-Content -LiteralPath $temporaryStatusFile -Value $Message -Encoding UTF8
    Move-Item -LiteralPath $temporaryStatusFile -Destination $statusFile -Force
    $timestamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
    Add-Content -LiteralPath $logFile -Value "[$timestamp] $Message" -Encoding UTF8
    Write-Host $Message
}

function Download-File {
    param(
        [Parameter(Mandatory = $true)][string]$Uri,
        [Parameter(Mandatory = $true)][string]$OutFile,
        [Parameter(Mandatory = $true)][string]$Description
    )

    $request = [System.Net.HttpWebRequest]::Create($Uri)
    $request.Method = 'GET'
    $request.UserAgent = 'RLI-Overlay-Controller-Installer'
    $request.Timeout = 30000
    $request.ReadWriteTimeout = 30000

    $response = $null
    $inputStream = $null
    $outputStream = $null
    $downloadSucceeded = $false
    try {
        Write-InstallStage "$Description (connecting...)"
        $response = $request.GetResponse()
        $inputStream = $response.GetResponseStream()
        $outputStream = [System.IO.File]::Open(
            $OutFile,
            [System.IO.FileMode]::Create,
            [System.IO.FileAccess]::Write,
            [System.IO.FileShare]::None
        )

        $buffer = New-Object byte[] 65536
        [long]$downloadedBytes = 0
        [long]$totalBytes = $response.ContentLength
        $lastReportedPercent = -1

        while (($bytesRead = $inputStream.Read($buffer, 0, $buffer.Length)) -gt 0) {
            $outputStream.Write($buffer, 0, $bytesRead)
            $downloadedBytes += $bytesRead

            if ($totalBytes -gt 0) {
                $percent = [int](($downloadedBytes * 100) / $totalBytes)
                if ($percent -ge ($lastReportedPercent + 5)) {
                    $lastReportedPercent = $percent
                    $downloadedMb = [Math]::Round($downloadedBytes / 1MB, 1)
                    $totalMb = [Math]::Round($totalBytes / 1MB, 1)
                    Write-InstallProgress "$Description $percent% ($downloadedMb of $totalMb MB)"
                }
            }
            else {
                $downloadedMb = [Math]::Round($downloadedBytes / 1MB, 1)
                Write-InstallProgress "$Description ($downloadedMb MB downloaded)"
            }
        }

        if ($totalBytes -ge 0 -and $downloadedBytes -ne $totalBytes) {
            throw "$Description ended early: received $downloadedBytes of $totalBytes bytes."
        }

        $downloadSucceeded = $true
    }
    catch {
        throw "$Description failed: $($_.Exception.Message)"
    }
    finally {
        if ($outputStream) {
            $outputStream.Dispose()
        }
        if ($inputStream) {
            $inputStream.Dispose()
        }
        if ($response) {
            $response.Dispose()
        }
        if (-not $downloadSucceeded) {
            Remove-Item -LiteralPath $OutFile -Force -ErrorAction SilentlyContinue
        }
    }
}

function Start-InstallProgress {
    param([string]$ScriptPath, [string]$StatusPath)

    $quotedArguments = foreach ($argument in @(
        '-NoProfile',
        '-ExecutionPolicy',
        'Bypass',
        '-WindowStyle',
        'Hidden',
        '-File',
        $ScriptPath,
        '-StatusFile',
        $StatusPath
    )) {
        '"' + ($argument -replace '(\\*)"', '$1$1\"' -replace '(\\+)$', '$1$1') + '"'
    }

    $process = Start-Process `
        -FilePath (Join-Path $PSHOME 'powershell.exe') `
        -ArgumentList ($quotedArguments -join ' ') `
        -PassThru `
        -WindowStyle Hidden
    Start-Sleep -Milliseconds 500
    if ($process.HasExited) {
        throw 'The setup progress window could not be started.'
    }

    return $process
}

function Invoke-NativeCommand {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Executable,
        [Parameter(Mandatory = $true)]
        [AllowEmptyCollection()]
        [string[]]$Arguments,
        [Parameter(Mandatory = $true)]
        [string]$Description
    )

    $outputPath = Join-Path $env:TEMP ('RLI-command-' + [Guid]::NewGuid().ToString('N') + '.out')
    $errorPath = Join-Path $env:TEMP ('RLI-command-' + [Guid]::NewGuid().ToString('N') + '.err')
    try {
        $exitCode = Get-NativeExitCode `
            -Executable $Executable `
            -Arguments $Arguments `
            -StandardOutputPath $outputPath `
            -StandardErrorPath $errorPath
        if ($exitCode -ne 0) {
            $diagnostics = @()
            if (Test-Path -LiteralPath $outputPath) {
                $diagnostics += Get-Content -LiteralPath $outputPath -Tail 30
            }
            if (Test-Path -LiteralPath $errorPath) {
                $diagnostics += Get-Content -LiteralPath $errorPath -Tail 30
            }
            $details = ($diagnostics -join [Environment]::NewLine).Trim()
            if ($details) {
                throw "$Description failed with exit code $exitCode.`n$details"
            }
            throw "$Description failed with exit code $exitCode."
        }
    }
    finally {
        Remove-Item -LiteralPath $outputPath, $errorPath -Force -ErrorAction SilentlyContinue
    }
}

function Get-VcRuntimeRegistration {
    $baseKey = [Microsoft.Win32.RegistryKey]::OpenBaseKey(
        [Microsoft.Win32.RegistryHive]::LocalMachine,
        [Microsoft.Win32.RegistryView]::Registry64
    )
    try {
        $runtimeKey = $baseKey.OpenSubKey('SOFTWARE\Microsoft\VisualStudio\14.0\VC\Runtimes\x64')
        if (-not $runtimeKey) {
            return $null
        }

        try {
            return [pscustomobject]@{
                Installed = ($runtimeKey.GetValue('Installed') -eq 1)
                Version = $runtimeKey.GetValue('Version')
            }
        }
        finally {
            $runtimeKey.Dispose()
        }
    }
    finally {
        $baseKey.Dispose()
    }
}

function Get-NativeSystemDirectory {
    $sysnativeDirectory = Join-Path $env:windir 'Sysnative'
    if ([IntPtr]::Size -eq 4 -and (Test-Path -LiteralPath $sysnativeDirectory -PathType Container)) {
        return $sysnativeDirectory
    }

    return [Environment]::GetFolderPath('System')
}

function Test-VcRuntimeInstalled {
    $runtime = Get-VcRuntimeRegistration
    if (-not $runtime -or -not $runtime.Installed) {
        return $false
    }

    $systemDirectory = Get-NativeSystemDirectory
    $requiredDlls = @('msvcp140.dll', 'vcruntime140.dll', 'vcruntime140_1.dll')
    $missingDlls = @()
    foreach ($dll in $requiredDlls) {
        if (-not (Test-Path -LiteralPath (Join-Path $systemDirectory $dll) -PathType Leaf)) {
            $missingDlls += $dll
        }
    }

    if ($missingDlls.Count -gt 0) {
        return $false
    }

    return $true
}

function Install-VcRuntime {
    param([string]$DownloadDirectory)

    if (Test-VcRuntimeInstalled) {
        return
    }

    $installerPath = Join-Path $DownloadDirectory 'vc_redist.x64.exe'
    Download-File `
        -Uri 'https://aka.ms/vs/17/release/vc_redist.x64.exe' `
        -OutFile $installerPath `
        -Description 'Downloading Microsoft Visual C++ runtime'

    $signature = Get-AuthenticodeSignature -FilePath $installerPath
    if ($signature.Status -ne [System.Management.Automation.SignatureStatus]::Valid -or
        $signature.SignerCertificate.Subject -notmatch 'Microsoft Corporation') {
        throw 'The downloaded Microsoft Visual C++ Redistributable did not pass signature verification.'
    }

    $installArguments = @('/install', '/quiet', '/norestart')

    Write-InstallStage 'Installing or repairing Microsoft Visual C++ runtime...'
    Invoke-InstallerWithRetry `
        -Executable $installerPath `
        -Arguments $installArguments `
        -Description 'Microsoft Visual C++ Redistributable installation'

    if (-not (Test-VcRuntimeInstalled)) {
        $runtimeRegistration = Get-VcRuntimeRegistration
        $version = if ($runtimeRegistration) { $runtimeRegistration.Version } else { 'not registered' }
        $systemDirectory = Get-NativeSystemDirectory
        $missingDlls = @('msvcp140.dll', 'vcruntime140.dll', 'vcruntime140_1.dll') |
            Where-Object { -not (Test-Path -LiteralPath (Join-Path $systemDirectory $_) -PathType Leaf) }
        $missingList = $missingDlls -join ', '
        throw "The Microsoft Visual C++ Redistributable completed, but its x64 runtime is incomplete (version: $version; missing: $missingList; checked: $systemDirectory)."
    }
}

function Invoke-InstallerWithRetry {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Executable,
        [Parameter(Mandatory = $true)]
        [AllowEmptyCollection()]
        [string[]]$Arguments,
        [Parameter(Mandatory = $true)]
        [string]$Description,
        [switch]$ShowWindow
    )

    while ($true) {
        $exitCode = Get-NativeExitCode `
            -Executable $Executable `
            -Arguments $Arguments `
            -ShowWindow:$ShowWindow
        if ($exitCode -eq 0 -or $exitCode -eq 3010) {
            return
        }
        if ($exitCode -ne 1618) {
            throw "$Description failed with exit code $exitCode."
        }

        $result = [System.Windows.Forms.MessageBox]::Show(
            "Windows Installer is busy with another installation (error 1618), so $Description could not start. Wait for the other installation to finish, then select Retry.",
            'RLI Overlay Controller Setup',
            [System.Windows.Forms.MessageBoxButtons]::RetryCancel,
            [System.Windows.Forms.MessageBoxIcon]::Warning
        )
        if ($result -ne [System.Windows.Forms.DialogResult]::Retry) {
            throw "$Description was cancelled because another Windows Installer operation is still in progress."
        }
    }
}

function Test-ObsInstalled {
    if (Get-Command 'obs64.exe' -CommandType Application -ErrorAction SilentlyContinue) {
        return $true
    }

    $uninstallKeys = @(
        'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*',
        'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*',
        'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'
    )

    foreach ($key in $uninstallKeys) {
        $installedApps = Get-ItemProperty -Path $key -ErrorAction SilentlyContinue
        if ($installedApps | Where-Object { $_.DisplayName -like 'OBS Studio*' } | Select-Object -First 1) {
            return $true
        }
    }

    return $false
}

function Initialize-ObsSceneDirectory {
    $applicationData = [Environment]::GetFolderPath([Environment+SpecialFolder]::ApplicationData)
    if (-not $applicationData) {
        throw 'Could not determine the current user roaming AppData directory for OBS scenes.'
    }

    $scenesDirectory = Join-Path $applicationData 'obs-studio\basic\scenes'
    if (-not (Test-Path -LiteralPath $scenesDirectory -PathType Container)) {
        Write-InstallStage 'Preparing the OBS scene collection folder...'
        New-Item -ItemType Directory -Path $scenesDirectory -Force | Out-Null
    }

    return $scenesDirectory
}

function Get-PrivatePython {
    param(
        [string]$DownloadDirectory,
        [string]$InstallDirectory
    )

    $pythonPath = Join-Path $InstallDirectory 'python.exe'
    $pythonPathFile = Join-Path $InstallDirectory 'python313._pth'
    $sitePackages = Join-Path $InstallDirectory 'Lib\site-packages'
    if (-not (Test-Path -LiteralPath $pythonPath -PathType Leaf) -or
        -not (Test-Path -LiteralPath $pythonPathFile -PathType Leaf)) {
        New-Item -ItemType Directory -Path $InstallDirectory -Force | Out-Null
        $runtimeArchive = Join-Path $DownloadDirectory 'python-3.13.17-embed-amd64.zip'
        Download-File `
            -Uri 'https://www.python.org/ftp/python/3.13.17/python-3.13.17-embed-amd64.zip' `
            -OutFile $runtimeArchive `
            -Description 'Downloading the private Python runtime'

        Add-Type -AssemblyName System.IO.Compression.FileSystem
        Write-InstallStage 'Extracting the private Python runtime...'
        [System.IO.Compression.ZipFile]::ExtractToDirectory($runtimeArchive, $InstallDirectory)
    }

    $pathLines = @(Get-Content -LiteralPath $pythonPathFile)
    $pathLines = @($pathLines | Where-Object { $_ -notmatch '^\s*#?\s*import site\s*$' })
    if ($pathLines -notcontains 'Lib\site-packages') {
        $pathLines += 'Lib\site-packages'
    }
    $pathLines += 'import site'
    Set-Content -LiteralPath $pythonPathFile -Value $pathLines -Encoding ASCII
    New-Item -ItemType Directory -Path $sitePackages -Force | Out-Null

    $pipBootstrap = Join-Path $DownloadDirectory 'get-pip.py'
    Download-File `
        -Uri 'https://bootstrap.pypa.io/get-pip.py' `
        -OutFile $pipBootstrap `
        -Description 'Downloading pip bootstrap'

    Invoke-NativeCommand `
        -Executable $pythonPath `
        -Arguments @($pipBootstrap, '--no-warn-script-location') `
        -Description 'Private Python pip setup'

    return $pythonPath
}

function Install-ObsStudio {
    param([string]$DownloadDirectory)

    Write-InstallStage 'Checking the latest OBS Studio release...'
    $release = Invoke-RestMethod `
        -Uri 'https://api.github.com/repos/obsproject/obs-studio/releases/latest' `
        -Headers @{ 'User-Agent' = 'RLI-Overlay-Controller-Installer' }

    $windowsInstallers = @($release.assets | Where-Object { $_.name -match 'Windows.*Installer.*\.exe$' })
    $installerAsset = $windowsInstallers |
        Where-Object { $_.name -match '(x64|x86_64|64bit)' } |
        Select-Object -First 1

    if (-not $installerAsset) {
        $installerAsset = $windowsInstallers | Select-Object -First 1
    }
    if (-not $installerAsset) {
        throw "The latest OBS Studio release ($($release.tag_name)) has no Windows installer asset."
    }

    $installerPath = Join-Path $DownloadDirectory $installerAsset.name
    Download-File `
        -Uri $installerAsset.browser_download_url `
        -OutFile $installerPath `
        -Description "Downloading OBS Studio $($release.tag_name)"

    if ($installerAsset.digest -match '^sha256:(.+)$') {
        $expectedHash = $Matches[1].ToLowerInvariant()
    }
    else {
        throw 'The latest OBS Studio release does not provide a SHA-256 digest for its installer.'
    }

    $actualHash = (Get-FileHash -Path $installerPath -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actualHash -ne $expectedHash) {
        throw 'The downloaded OBS Studio installer failed its SHA-256 integrity check.'
    }

    Write-InstallStage 'OBS Studio setup is opening. Complete its prompts; RLI setup will continue automatically afterward.'
    Invoke-InstallerWithRetry `
        -Executable $installerPath `
        -Arguments @() `
        -Description 'OBS Studio installation' `
        -ShowWindow
}

$downloadDirectory = Join-Path $env:TEMP ('RLI-setup-' + [Guid]::NewGuid().ToString('N'))
$logDirectory = Join-Path $env:LOCALAPPDATA 'RLI Overlay Controller'
$logFile = Join-Path $logDirectory 'setup.log'
$statusFile = Join-Path $env:TEMP ('RLI-setup-status-' + [Guid]::NewGuid().ToString('N') + '.txt')
$progressProcess = $null

try {
    New-Item -ItemType Directory -Path $logDirectory -Force | Out-Null
    Set-Content -LiteralPath $logFile -Value "RLI Overlay Controller setup started $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" -Encoding UTF8
    Set-Content -LiteralPath $statusFile -Value 'Preparing OBS scene setup...' -Encoding UTF8
    $progressProcess = Start-InstallProgress -ScriptPath $ProgressScript -StatusPath $statusFile

    if (-not (Test-Path -LiteralPath $SceneArchive -PathType Leaf)) {
        throw "The bundled scene archive was not found: $SceneArchive"
    }

    New-Item -ItemType Directory -Path $downloadDirectory | Out-Null
    Write-InstallStage 'Checking that OBS Studio is closed...'
    Wait-ForObsToClose
    Write-InstallStage 'Checking the Microsoft Visual C++ runtime...'
    Install-VcRuntime -DownloadDirectory $downloadDirectory

    $pythonPath = Join-Path $PythonHome 'python.exe'
    if (Test-Path -LiteralPath $pythonPath -PathType Leaf) {
        $pipExitCode = Get-NativeExitCode `
            -Executable $pythonPath `
            -Arguments @('-m', 'pip', '--version')
    }
    else {
        $pipExitCode = 1
    }
    if ($pipExitCode -ne 0) {
        $pythonPath = Get-PrivatePython -DownloadDirectory $downloadDirectory -InstallDirectory $PythonHome
    }

    Write-InstallStage 'Installing OBS Scene Transporter (this may take several minutes)...'
    Invoke-NativeCommand `
        -Executable $pythonPath `
        -Arguments @('-m', 'pip', 'install', '--upgrade', 'obs-scene-transporter') `
        -Description 'OBS Scene Transporter installation'

    if (-not (Test-ObsInstalled)) {
        Install-ObsStudio -DownloadDirectory $downloadDirectory
    }
    if (-not (Test-ObsInstalled)) {
        throw 'OBS Studio could not be found after installation.'
    }

    Write-InstallStage 'Checking that OBS Studio is closed before importing scenes...'
    Wait-ForObsToClose

    $scenesDirectory = Initialize-ObsSceneDirectory
    $preparedArchive = Join-Path $downloadDirectory 'scenes-prepared.zip'
    Write-InstallStage 'Extracting scenes and updating local browser source paths...'
    Invoke-NativeCommand `
        -Executable $pythonPath `
        -Arguments @($ScenePreprocessor, $SceneArchive, $OverlayPages, $preparedArchive) `
        -Description 'OBS scene archive preparation'

    Write-InstallStage "Importing the bundled scene collection into $scenesDirectory (this may take several minutes)..."
    Invoke-NativeCommand `
        -Executable $pythonPath `
        -Arguments @('-m', 'obsscenetransporter', 'import', $preparedArchive) `
        -Description 'OBS scene collection import'
    Write-InstallStage 'Scene import completed successfully.'
}
catch {
    $timestamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
    if ($logFile -and (Test-Path -LiteralPath (Split-Path -Parent $logFile))) {
        Add-Content -LiteralPath $logFile -Value "[$timestamp] ERROR: $($_.Exception.Message)" -Encoding UTF8
    }
    if ($statusFile -and (Test-Path -LiteralPath $statusFile)) {
        Set-Content -LiteralPath $statusFile -Value 'Setup failed. Review the error message.' -Encoding UTF8
    }
    [System.Windows.Forms.MessageBox]::Show(
        "$($_.Exception.Message)`n`nSetup log: $logFile",
        'RLI Overlay Controller Setup',
        [System.Windows.Forms.MessageBoxButtons]::OK,
        [System.Windows.Forms.MessageBoxIcon]::Error
    ) | Out-Null
    exit 1
}
finally {
    if ($statusFile -and (Test-Path -LiteralPath $statusFile)) {
        Set-Content -LiteralPath $statusFile -Value 'Setup finished.' -Encoding UTF8
    }
    if ($progressProcess -and -not $progressProcess.HasExited) {
        $progressProcess.CloseMainWindow() | Out-Null
        if (-not $progressProcess.WaitForExit(2000)) {
            Stop-Process -Id $progressProcess.Id -Force -ErrorAction SilentlyContinue
        }
    }
    if (Test-Path -LiteralPath $downloadDirectory) {
        Remove-Item -LiteralPath $downloadDirectory -Recurse -Force
    }
    Remove-Item -LiteralPath $statusFile -Force -ErrorAction SilentlyContinue
}
