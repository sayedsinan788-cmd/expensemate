$pptxPath = (Resolve-Path "ExpenseMate_Presentation.pptx").Path
$outputDir = Join-Path (Resolve-Path ".").Path "presentation_slides"

if (!(Test-Path $outputDir)) {
    New-Item -ItemType Directory -Path $outputDir | Out-Null
}

$ppt = New-Object -ComObject PowerPoint.Application
try {
    # Open presentation without window (1=read-only, 0=untitled, 0=withwindow false)
    $pres = $ppt.Presentations.Open($pptxPath, 1, 0, 0)
    $slideCount = $pres.Slides.Count
    Write-Host "Total slides in presentation: $slideCount"
    
    for ($i = 1; $i -le $slideCount; $i++) {
        $slide = $pres.Slides.Item($i)
        $imgPath = Join-Path $outputDir ("slide_{0:D2}.png" -f $i)
        $slide.Export($imgPath, "PNG", 1920, 1080)
        Write-Host "Exported Slide $i to $imgPath"
    }
    $pres.Close()
}
finally {
    $ppt.Quit()
    [System.GC]::Collect()
    [System.GC]::WaitForPendingFinalizers()
}
Write-Host "All slides exported successfully."

