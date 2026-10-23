# ExpenseMate brand asset generator
#
# Source artwork : brand/app-logo.jpeg  (1254x1254, white background)
# Outputs        : client/public/logo*.png
#
# The source artwork is a vertically stacked lockup:
#   band 1 -> icon glyph
#   band 2 -> "ExpenseMate" wordmark (near-black "Expense" + green "Mate")
#   band 3 -> small-caps tagline
#
# This script detects those bands, crops them apart and emits:
#   logo-icon.png              icon glyph on a square white canvas
#   logo-wordmark-on-dark.png  wordmark recoloured for dark backgrounds
#   logo-wordmark-on-light.png wordmark for light backgrounds
#   favicon.png                512x512 icon
#   logo.png                   complete artwork, cropped to content
#
# Run:  powershell -ExecutionPolicy Bypass -File brand/generate-assets.ps1

param(
  [string]$Source = (Join-Path $PSScriptRoot 'app-logo.jpeg'),
  [string]$OutDir = (Join-Path (Split-Path $PSScriptRoot -Parent) 'client\public')
)

Add-Type -AssemblyName System.Drawing

$INK_THRESHOLD = 244   # luminance below this counts as content
$ALPHA_HI      = 250   # luminance at/above this is fully transparent
$ALPHA_LO      = 200   # luminance at/below this is fully opaque

function Get-Lum([System.Drawing.Color]$c) {
  return 0.299 * $c.R + 0.587 * $c.G + 0.114 * $c.B
}

function Get-ContentBands([System.Drawing.Bitmap]$bmp) {
  $h = $bmp.Height
  $w = $bmp.Width
  $rows = New-Object int[] $h
  for ($y = 0; $y -lt $h; $y++) {
    $s = 0
    for ($x = 0; $x -lt $w; $x++) {
      if ((Get-Lum ($bmp.GetPixel($x, $y))) -lt $INK_THRESHOLD) { $s++ }
    }
    $rows[$y] = $s
  }

  $inkRows = @()
  for ($y = 0; $y -lt $h; $y++) { if ($rows[$y] -gt 0) { $inkRows += $y } }
  if ($inkRows.Count -eq 0) { throw 'no content detected in source artwork' }

  $bands = @()
  $start = $inkRows[0]
  $prev = $inkRows[0]
  for ($i = 1; $i -lt $inkRows.Count; $i++) {
    $y = $inkRows[$i]
    if ($y - $prev -gt 3) { $bands += ,@($start, $prev); $start = $y }
    $prev = $y
  }
  $bands += ,@($start, $prev)
  return ,$bands
}

function Get-BBox([System.Drawing.Bitmap]$bmp, [int]$y0, [int]$y1) {
  $minX = $bmp.Width; $maxX = -1; $minY = $bmp.Height; $maxY = -1
  for ($y = $y0; $y -le $y1; $y++) {
    for ($x = 0; $x -lt $bmp.Width; $x++) {
      if ((Get-Lum ($bmp.GetPixel($x, $y))) -lt $INK_THRESHOLD) {
        if ($x -lt $minX) { $minX = $x }
        if ($x -gt $maxX) { $maxX = $x }
        if ($y -lt $minY) { $minY = $y }
        if ($y -gt $maxY) { $maxY = $y }
      }
    }
  }
  return @($minX, $minY, $maxX, $maxY)
}

# Copy a region, converting the white background to alpha and optionally
# recolouring dark neutral pixels (the "Expense" half of the wordmark).
function Export-Cutout($src, $rect, $outPath, [bool]$recolourForDark) {
  $w = $rect[2] - $rect[0] + 1
  $h = $rect[3] - $rect[1] + 1
  $dst = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

  for ($y = 0; $y -lt $h; $y++) {
    for ($x = 0; $x -lt $w; $x++) {
      $c = $src.GetPixel($rect[0] + $x, $rect[1] + $y)
      $lum = Get-Lum $c

      if ($lum -ge $ALPHA_HI) {
        $dst.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, $c.R, $c.G, $c.B))
        continue
      }
      if ($lum -le $ALPHA_LO) { $a = 255 } else { $a = 255 - [int](($lum - $ALPHA_LO) * 255 / ($ALPHA_HI - $ALPHA_LO)) }

      $r = $c.R; $g = $c.G; $b = $c.B
      if ($recolourForDark) {
        $mx = [Math]::Max($r, [Math]::Max($g, $b))
        $mn = [Math]::Min($r, [Math]::Min($g, $b))
        $sat = if ($mx -gt 0) { ($mx - $mn) / $mx } else { 0 }
        if ($lum -lt 150 -and $sat -lt 0.35) { $r = 248; $g = 250; $b = 252 }
      }

      $dst.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($a, $r, $g, $b))
    }
  }

  $dst.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $dst.Dispose()
  Write-Output ("  wrote {0}  ({1}x{2})" -f (Split-Path $outPath -Leaf), $w, $h)
}

# Copy a region verbatim (keeps the white background).
function Export-Opaque($src, $rect, $outPath, [int]$canvasSize) {
  $w = $rect[2] - $rect[0] + 1
  $h = $rect[3] - $rect[1] + 1
  $dst = New-Object System.Drawing.Bitmap($canvasSize, $canvasSize, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

  $g = [System.Drawing.Graphics]::FromImage($dst)
  $g.Clear([System.Drawing.Color]::White)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $scale = [Math]::Min(($canvasSize * 0.86) / $w, ($canvasSize * 0.86) / $h)
  $dw = [int]($w * $scale)
  $dh = [int]($h * $scale)
  $dx = [int](($canvasSize - $dw) / 2)
  $dy = [int](($canvasSize - $dh) / 2)
  $g.DrawImage($src, (New-Object System.Drawing.Rectangle($dx, $dy, $dw, $dh)), $rect[0], $rect[1], $w, $h, [System.Drawing.GraphicsUnit]::Pixel)

  $dst.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $dst.Dispose()
  Write-Output ("  wrote {0}  ({1}x{2})" -f (Split-Path $outPath -Leaf), $canvasSize, $canvasSize)
}

# Copy a region verbatim (keeps the white background) at natural size.
function Export-Crop($src, $rect, $outPath) {
  $w = $rect[2] - $rect[0] + 1
  $h = $rect[3] - $rect[1] + 1
  $dst = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($dst)
  $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $w, $h)), $rect[0], $rect[1], $w, $h, [System.Drawing.GraphicsUnit]::Pixel)
  $dst.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $dst.Dispose()
  Write-Output ("  wrote {0}  ({1}x{2})" -f (Split-Path $outPath -Leaf), $w, $h)
}

$src = New-Object System.Drawing.Bitmap($Source)
Write-Output ("source: {0}  {1}x{2}" -f (Split-Path $Source -Leaf), $src.Width, $src.Height)

$bands = Get-ContentBands $src
Write-Output ("detected {0} content band(s)" -f $bands.Count)

$iconBand  = $bands[0]
$wordBand  = $bands[$bands.Count - 2]
$tagBand   = $bands[$bands.Count - 1]

$iconRect = Get-BBox $src $iconBand[0] $iconBand[1]
$wordRect = Get-BBox $src $wordBand[0] $wordBand[1]
$tagRect  = Get-BBox $src $tagBand[0] $tagBand[1]

# tighten the icon rect to exclude any wordmark bleed, then pad evenly
$iconPad = [int](($iconRect[3] - $iconRect[1] + 1) * 0.06)
$iconRect = @($iconRect[0] - $iconPad, $iconRect[1] - $iconPad, $iconRect[2] + $iconPad, $iconRect[3] + $iconPad)

$wordPad = [int](($wordRect[3] - $wordRect[1] + 1) * 0.10)
$wordRect = @($wordRect[0] - $wordPad, $wordRect[1] - $wordPad, $wordRect[2] + $wordPad, $wordRect[3] + $wordPad)

if (-not (Test-Path $OutDir)) { New-Item -ItemType Directory -Path $OutDir -Force | Out-Null }

Export-Opaque $src $iconRect (Join-Path $OutDir 'logo-icon.png') 512
Export-Opaque $src $iconRect (Join-Path $OutDir 'favicon.png') 512
Export-Cutout $src $wordRect (Join-Path $OutDir 'logo-wordmark-on-dark.png')  $true
Export-Cutout $src $wordRect (Join-Path $OutDir 'logo-wordmark-on-light.png') $false

# complete artwork, cropped to content
$fullRect = @(
  [Math]::Min($iconRect[0], $wordRect[0]),
  [Math]::Min($iconRect[1], $tagRect[1]),
  [Math]::Max($iconRect[2], [Math]::Max($wordRect[2], $tagRect[2])),
  [Math]::Max($iconRect[3], [Math]::Max($wordRect[3], $tagRect[3]))
)
$fullPad = [int](($fullRect[3] - $fullRect[1] + 1) * 0.03)
$fullRect = @($fullRect[0] - $fullPad, $fullRect[1] - $fullPad, $fullRect[2] + $fullPad, $fullRect[3] + $fullPad)
Export-Crop $src $fullRect (Join-Path $OutDir 'logo.png')

$src.Dispose()
Write-Output 'done'
