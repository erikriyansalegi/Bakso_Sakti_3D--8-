# jalankan.ps1 - server lokal (HttpListener, dukung Range untuk audio) + unduh Three.js r160 sekali saja, lalu buka browser.
$ErrorActionPreference = 'Stop'
try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch { }
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root
$ver = '0.160.0'
$cdn = "https://cdn.jsdelivr.net/npm/three@$ver"
$files = @(
 'build/three.module.js',
 'examples/jsm/postprocessing/EffectComposer.js','examples/jsm/postprocessing/RenderPass.js','examples/jsm/postprocessing/ShaderPass.js','examples/jsm/postprocessing/UnrealBloomPass.js',
 'examples/jsm/postprocessing/Pass.js','examples/jsm/postprocessing/MaskPass.js','examples/jsm/postprocessing/OutputPass.js',
 'examples/jsm/shaders/CopyShader.js','examples/jsm/shaders/LuminosityHighPassShader.js','examples/jsm/shaders/FXAAShader.js','examples/jsm/shaders/OutputShader.js')
Write-Host '== Bakso Sakti - Preview 3D ==' -ForegroundColor Yellow
foreach ($f in $files) {
  $dest = Join-Path $root ('lib/three/' + $f)
  if (-not (Test-Path $dest)) {
    New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null
    try { Write-Host "Mengunduh $f ..."; Invoke-WebRequest -UseBasicParsing -Uri "$cdn/$f" -OutFile $dest }
    catch { Write-Host "Gagal mengunduh $f (akan memakai CDN di browser): $($_.Exception.Message)" -ForegroundColor Red; if (Test-Path $dest) { Remove-Item $dest -Force } ; break }
  }
}
$all = $true; foreach ($f in $files) { if (-not (Test-Path (Join-Path $root ('lib/three/' + $f)))) { $all = $false } }
if ($all) { Set-Content -Path (Join-Path $root 'lib/three/ok.txt') -Value 'ok' } else { Write-Host 'Three.js lokal belum lengkap; browser akan memakai CDN (butuh internet).' -ForegroundColor Yellow }
$mime = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.json'='application/json'; '.mp3'='audio/mpeg'; '.wav'='audio/wav'; '.srt'='text/plain; charset=utf-8'; '.svg'='image/svg+xml'; '.png'='image/png'; '.css'='text/css' }
$port = 8765; $listener = $null
foreach ($p in 8765..8785) { try { $l = New-Object System.Net.HttpListener; $l.Prefixes.Add("http://localhost:$p/"); $l.Start(); $listener = $l; $port = $p; break } catch { } }
if (-not $listener) { Write-Host 'Tidak ada port kosong.' -ForegroundColor Red; exit 1 }
$page = $(if ($all) { 'index.html' } else { 'index_cdn.html' })
$url = "http://localhost:$port/$page"
Write-Host "Server jalan di $url  (tutup jendela ini untuk berhenti)" -ForegroundColor Green
Start-Process $url
while ($listener.IsListening) {
  $ctx = $listener.GetContext(); $req = $ctx.Request; $res = $ctx.Response
  try {
    $rel = [Uri]::UnescapeDataString($req.Url.AbsolutePath.TrimStart('/')); if ($rel -eq '') { $rel = 'index.html' }
    $path = [IO.Path]::GetFullPath((Join-Path $root $rel))
    if (-not $path.StartsWith($root) -or -not (Test-Path $path -PathType Leaf)) { $res.StatusCode = 404; $res.Close(); continue }
    $ext = [IO.Path]::GetExtension($path).ToLower(); $res.ContentType = $(if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' })
    $res.Headers.Add('Accept-Ranges','bytes'); $res.Headers.Add('Cache-Control','no-cache')
    $fs = [IO.File]::Open($path, 'Open', 'Read', 'ReadWrite'); $len = $fs.Length; $start = 0; $end = $len - 1
    $rh = $req.Headers['Range']
    if ($rh -and $rh -match 'bytes=(\d*)-(\d*)') { if ($Matches[1] -ne '') { $start = [int64]$Matches[1] }; if ($Matches[2] -ne '') { $end = [int64]$Matches[2] } elseif ($Matches[1] -eq '') { $end = $len - 1 }; if ($end -ge $len) { $end = $len - 1 }; $res.StatusCode = 206; $res.Headers.Add('Content-Range', "bytes $start-$end/$len") }
    $count = $end - $start + 1; $res.ContentLength64 = $count; $fs.Seek($start, 'Begin') | Out-Null
    $buf = New-Object byte[] 65536; $left = $count
    while ($left -gt 0) { $n = $fs.Read($buf, 0, [int][Math]::Min($buf.Length, $left)); if ($n -le 0) { break }; $res.OutputStream.Write($buf, 0, $n); $left -= $n }
    $fs.Close()
  } catch { } finally { try { $res.Close() } catch { } }
}
