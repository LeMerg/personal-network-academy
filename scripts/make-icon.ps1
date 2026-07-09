# Génère build/icon.ico (256x256, PNG embarqué) à partir du motif du favicon.
Add-Type -AssemblyName System.Drawing

$size = 256
$bmp = New-Object System.Drawing.Bitmap($size, $size)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

# Fond arrondi sombre
$bg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 11, 15, 25))
$radius = 56
$rectPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$rectPath.AddArc(0, 0, $radius * 2, $radius * 2, 180, 90)
$rectPath.AddArc($size - $radius * 2, 0, $radius * 2, $radius * 2, 270, 90)
$rectPath.AddArc($size - $radius * 2, $size - $radius * 2, $radius * 2, $radius * 2, 0, 90)
$rectPath.AddArc(0, $size - $radius * 2, $radius * 2, $radius * 2, 90, 90)
$rectPath.CloseFigure()
$g.FillPath($bg, $rectPath)

# Liens du graphe
$pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 79, 70, 229), 13)
$pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$g.DrawLine($pen, 128, 96, 70, 168)
$g.DrawLine($pen, 128, 96, 186, 168)
$g.DrawLine($pen, 92, 178, 164, 178)

# Nœuds
$indigo = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 129, 140, 248))
$green = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 52, 211, 153))
$cyan = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 34, 211, 238))
$g.FillEllipse($indigo, 100, 44, 56, 56)
$g.FillEllipse($green, 40, 150, 56, 56)
$g.FillEllipse($cyan, 160, 150, 56, 56)

$g.Dispose()

# PNG en mémoire puis conteneur ICO (une seule entrée 256px PNG)
$ms = New-Object System.IO.MemoryStream
$bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
$png = $ms.ToArray()
$bmp.Dispose()

$header = [byte[]](0, 0, 1, 0, 1, 0)
$entry = New-Object byte[] 16
$entry[4] = 1
$entry[6] = 32
[BitConverter]::GetBytes([int]$png.Length).CopyTo($entry, 8)
[BitConverter]::GetBytes([int]22).CopyTo($entry, 12)

$out = New-Object byte[] ($header.Length + $entry.Length + $png.Length)
$header.CopyTo($out, 0)
$entry.CopyTo($out, 6)
$png.CopyTo($out, 22)
[IO.File]::WriteAllBytes((Join-Path $PSScriptRoot "..\build\icon.ico"), $out)
Write-Output "build/icon.ico généré ($($out.Length) octets)"
