$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Drawing

$sourcePath = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\..\Images\rli_logo.png"))
$targetPath = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\..\Images\rli_logo.ico"))
$temporaryPath = "$targetPath.tmp"
$source = [System.Drawing.Image]::FromFile($sourcePath)
$bitmap = New-Object System.Drawing.Bitmap(
    256,
    256,
    [System.Drawing.Imaging.PixelFormat]::Format32bppArgb
)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$pngStream = New-Object System.IO.MemoryStream

try {
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $graphics.DrawImage($source, 0, 0, 256, 256)
    $bitmap.Save($pngStream, [System.Drawing.Imaging.ImageFormat]::Png)

    $pngBytes = $pngStream.ToArray()
    $iconStream = New-Object System.IO.MemoryStream
    $writer = New-Object System.IO.BinaryWriter($iconStream)
    try {
        $writer.Write([UInt16]0)
        $writer.Write([UInt16]1)
        $writer.Write([UInt16]1)
        $writer.Write([byte]0)
        $writer.Write([byte]0)
        $writer.Write([byte]0)
        $writer.Write([byte]0)
        $writer.Write([UInt16]1)
        $writer.Write([UInt16]32)
        $writer.Write([UInt32]$pngBytes.Length)
        $writer.Write([UInt32]22)
        $writer.Write($pngBytes)
        [System.IO.File]::WriteAllBytes($temporaryPath, $iconStream.ToArray())
    } finally {
        $writer.Dispose()
        $iconStream.Dispose()
    }

    Move-Item -LiteralPath $temporaryPath -Destination $targetPath -Force
    Write-Output "Prepared 256x256 application icon at $targetPath"
} finally {
    $pngStream.Dispose()
    $graphics.Dispose()
    $bitmap.Dispose()
    $source.Dispose()
}
