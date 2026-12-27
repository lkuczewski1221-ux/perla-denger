# Perla Dangerous — Zero-Install Local Web Server for Windows
# Uses built-in .NET TcpListener (no Python, no Node.js, no admin rights required)

param(
  [int]$PreferredPort = 8765
)

$ErrorActionPreference = 'Stop'
$RootDir = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

$MimeTypes = @{
  '.html' = 'text/html; charset=utf-8'
  '.htm'  = 'text/html; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.mjs'  = 'application/javascript; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.gif'  = 'image/gif'
  '.svg'  = 'image/svg+xml'
  '.ico'  = 'image/x-icon'
  '.wav'  = 'audio/wav'
  '.mp3'  = 'audio/mpeg'
  '.ogg'  = 'audio/ogg'
  '.webp' = 'image/webp'
}

# If Perla Dangerous is already running on PreferredPort, just open the browser!
try {
  $probe = New-Object System.Net.Sockets.TcpClient
  $iar = $probe.BeginConnect('127.0.0.1', $PreferredPort, $null, $null)
  if ($iar.AsyncWaitHandle.WaitOne(250, $false) -and $probe.Connected) {
    $probe.Close()
    Write-Host "Gra juz dziala! Otwieram przegladarke..." -ForegroundColor Green
    Start-Process "http://127.0.0.1:$PreferredPort/"
    Start-Sleep -Seconds 2
    exit 0
  }
  $probe.Close()
} catch {
  # Port not open yet — proceed to start server
}

# Bind to PreferredPort (or next available port in 8765..8795)
$Listener = $null
$Port = $PreferredPort
for ($p = $PreferredPort; $p -le ($PreferredPort + 30); $p++) {
  try {
    $tryListener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $p)
    $tryListener.Start(128)
    $Listener = $tryListener
    $Port = $p
    break
  } catch {
    if ($tryListener) {
      try { $tryListener.Stop() } catch {}
    }
  }
}

if (-not $Listener) {
  Write-Host "BLAD: Nie udalo sie uruchomic lokalnego serwera na portach $PreferredPort-$($PreferredPort+30)." -ForegroundColor Red
  Read-Host "Nacisnij Enter, aby zamknac"
  exit 1
}

$Url = "http://127.0.0.1:$Port/"
Clear-Host
Write-Host "============================================================" -ForegroundColor Yellow
Write-Host "              PERLA DANGEROUS - GRA URUCHOMIONA!            " -ForegroundColor Yellow
Write-Host "============================================================" -ForegroundColor Yellow
Write-Host ""
Write-Host "  Adres gry:  $Url" -ForegroundColor Cyan
Write-Host ""
Write-Host "  1. Przegladarka otworzy sie automatycznie za chwile." -ForegroundColor Green
Write-Host "  2. NIE ZAMYKAJ tego okna podczas grania!" -ForegroundColor White
Write-Host "  3. Kiedy skonczysz grac, po prostu zamknij to okno (X)." -ForegroundColor Gray
Write-Host ""
Write-Host "============================================================" -ForegroundColor Yellow

# Launch default browser (Edge / Chrome / Firefox)
Start-Process $Url

function Send-HttpResponse {
  param(
    [System.IO.Stream]$Stream,
    [int]$StatusCode,
    [string]$StatusText,
    [string]$ContentType,
    [byte[]]$Body
  )
  $header = "HTTP/1.1 $StatusCode $StatusText`r`n" +
            "Content-Type: $ContentType`r`n" +
            "Content-Length: $($Body.Length)`r`n" +
            "Cache-Control: no-cache`r`n" +
            "Connection: close`r`n`r`n"
  $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
  $Stream.Write($headerBytes, 0, $headerBytes.Length)
  if ($Body.Length -gt 0) {
    $Stream.Write($Body, 0, $Body.Length)
  }
  $Stream.Flush()
}

try {
  while ($true) {
    $client = $Listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 2000
      $client.SendTimeout = 4000
      $stream = $client.GetStream()
      $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)

      $requestLine = $reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($requestLine)) {
        continue
      }

      # Drain HTTP request headers until blank line
      while ($true) {
        $hdr = $reader.ReadLine()
        if ($null -eq $hdr -or $hdr -eq '') { break }
      }

      $parts = $requestLine.Split(' ')
      if ($parts.Length -lt 2) {
        Send-HttpResponse -Stream $stream -StatusCode 400 -StatusText 'Bad Request' -ContentType 'text/plain' -Body ([System.Text.Encoding]::UTF8.GetBytes('Bad Request'))
        continue
      }

      $rawTarget = $parts[1]
      $qIdx = $rawTarget.IndexOf('?')
      if ($qIdx -ge 0) { $rawTarget = $rawTarget.Substring(0, $qIdx) }

      $relPath = [System.Uri]::UnescapeDataString($rawTarget).TrimStart('/')
      if ([string]::IsNullOrEmpty($relPath)) { $relPath = 'index.html' }

      # Prevent directory traversal outside game folder
      $relPath = $relPath -replace '/', '\'
      $fullPath = [System.IO.Path]::GetFullPath((Join-Path $RootDir $relPath))
      if (-not $fullPath.StartsWith($RootDir, [System.StringComparison]::OrdinalIgnoreCase)) {
        Send-HttpResponse -Stream $stream -StatusCode 403 -StatusText 'Forbidden' -ContentType 'text/plain' -Body ([System.Text.Encoding]::UTF8.GetBytes('Forbidden'))
        continue
      }

      if (Test-Path -LiteralPath $fullPath -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
        $mime = if ($MimeTypes.ContainsKey($ext)) { $MimeTypes[$ext] } else { 'application/octet-stream' }
        $bytes = [System.IO.File]::ReadAllBytes($fullPath)
        Send-HttpResponse -Stream $stream -StatusCode 200 -StatusText 'OK' -ContentType $mime -Body $bytes
      } else {
        $notFound = [System.Text.Encoding]::UTF8.GetBytes('Not Found')
        Send-HttpResponse -Stream $stream -StatusCode 404 -StatusText 'Not Found' -ContentType 'text/plain' -Body $notFound
      }
    } catch {
      # Ignore individual disconnected browser sockets
    } finally {
      try { $client.Close() } catch {}
    }
  }
} finally {
  try { $Listener.Stop() } catch {}
}
