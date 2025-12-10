# PowerShell script to create simple placeholder icons
# Run this in the project directory

$iconsDir = "assets\icons"
if (-not (Test-Path $iconsDir)) {
    New-Item -ItemType Directory -Path $iconsDir -Force | Out-Null
}

# Create simple colored square icons using .NET
Add-Type -AssemblyName System.Drawing

function Create-Icon {
    param($size, $filename)
    
    $bitmap = New-Object System.Drawing.Bitmap($size, $size)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    
    # Create gradient-like solid color (purple)
    $brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(102, 126, 234))
    $graphics.FillRectangle($brush, 0, 0, $size, $size)
    
    # Add white circle in center
    $whiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $graphics.FillEllipse($whiteBrush, $size * 0.2, $size * 0.2, $size * 0.6, $size * 0.6)
    
    # Save
    $bitmap.Save("$iconsDir\$filename", [System.Drawing.Imaging.ImageFormat]::Png)
    $graphics.Dispose()
    $bitmap.Dispose()
    
    Write-Host "Created $filename"
}

Write-Host "Creating placeholder icons..."
Create-Icon -size 16 -filename "icon-16.png"
Create-Icon -size 48 -filename "icon-48.png"
Create-Icon -size 128 -filename "icon-128.png"
Write-Host "✅ Icons created in $iconsDir"

