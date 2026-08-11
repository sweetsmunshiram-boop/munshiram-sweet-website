# =========================================================
# MUNSHIRAM PWA — Generate App Icons (PowerShell / .NET)
# Creates brand-colored (maroon/gold "M") PNG icons:
#   icons/icon-192.png
#   icons/icon-512.png
#   icons/apple-touch-icon.png (180x180)
# =========================================================

Add-Type -AssemblyName System.Drawing

$colors = @{
  maroon = [System.Drawing.Color]::FromArgb(255, 122, 31, 31)
  gold   = [System.Drawing.Color]::FromArgb(255, 212, 175, 55)
  cream  = [System.Drawing.Color]::FromArgb(255, 255, 248, 231)
}

function New-Icon {
  param(
    [int]$Size,
    [string]$Path
  )

  $bmp = New-Object System.Drawing.Bitmap($Size, $Size)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

  # Background: gold gradient
  $rect = New-Object System.Drawing.Rectangle(0, 0, $Size, $Size)
  $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $rect,
    $colors.gold,
    $colors.maroon,
    45.0
  )
  $g.FillRectangle($bgBrush, $rect)

  # Gold border ring
  $borderThickness = [int]($Size * 0.06)
  $borderPen = New-Object System.Drawing.Pen($colors.gold, $borderThickness)
  $pad = [int]($Size * 0.04)
  $g.DrawEllipse($borderPen, $pad, $pad, $Size - 2*$pad, $Size - 2*$pad)

  # Inner maroon circle
  $innerPad = [int]($Size * 0.14)
  $innerRect = New-Object System.Drawing.Rectangle($innerPad, $innerPad, $Size - 2*$innerPad, $Size - 2*$innerPad)
  $maroonBrush = New-Object System.Drawing.SolidBrush($colors.maroon)
  $g.FillEllipse($maroonBrush, $innerRect)

  # Letter "M" in gold (centered)
  $fontSize = [int]($Size * 0.52)
  $font = New-Object System.Drawing.Font("Georgia", $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $goldBrush = New-Object System.Drawing.SolidBrush($colors.gold)
  $text = "M"
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
  $g.DrawString($text, $font, $goldBrush, $rect, $sf)

  # Cleanup
  $g.Dispose()
  $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()

  Write-Host "Generated $Path"
}

# Ensure icons directory exists
$dir = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) "icons"
if (!(Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }

New-Icon -Size 192  -Path (Join-Path $dir "icon-192.png")
New-Icon -Size 512  -Path (Join-Path $dir "icon-512.png")
New-Icon -Size 180  -Path (Join-Path $dir "apple-touch-icon.png")

Write-Host "All icons generated successfully."
