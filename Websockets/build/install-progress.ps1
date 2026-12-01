param(
    [Parameter(Mandatory = $true)]
    [string]$StatusFile
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$form = New-Object System.Windows.Forms.Form
$form.Text = 'RLI Overlay Controller Setup'
$form.Size = New-Object System.Drawing.Size(520, 165)
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = [System.Windows.Forms.FormBorderStyle]::FixedDialog
$form.MaximizeBox = $false
$form.MinimizeBox = $false
$form.ControlBox = $false
$form.TopMost = $false

$label = New-Object System.Windows.Forms.Label
$label.Location = New-Object System.Drawing.Point(18, 18)
$label.Size = New-Object System.Drawing.Size(470, 48)
$label.Text = 'Preparing OBS scene setup...'
$form.Controls.Add($label)

$progress = New-Object System.Windows.Forms.ProgressBar
$progress.Location = New-Object System.Drawing.Point(18, 78)
$progress.Size = New-Object System.Drawing.Size(470, 22)
$progress.Style = [System.Windows.Forms.ProgressBarStyle]::Marquee
$progress.MarqueeAnimationSpeed = 25
$form.Controls.Add($progress)

$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 500
$timer.Add_Tick({
    if (-not (Test-Path -LiteralPath $StatusFile)) {
        return
    }

    $status = (Get-Content -LiteralPath $StatusFile -Raw -ErrorAction SilentlyContinue).Trim()
    if ($status -eq 'Setup finished.') {
        $timer.Stop()
        $form.Close()
        return
    }

    if ($status) {
        $label.Text = $status
        if ($status.StartsWith('OBS Studio setup is opening.')) {
            $form.Hide()
        }
        elseif (-not $form.Visible) {
            $form.Show()
            $form.Activate()
        }
    }
})
$timer.Start()

[System.Windows.Forms.Application]::Run($form)
$timer.Dispose()
$form.Dispose()
