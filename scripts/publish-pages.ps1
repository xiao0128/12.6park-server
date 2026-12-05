# Publish an incremental update for GitHub Pages (ASCII-only script)
# 1) rebuild static export  2) compress media  3) diff with last publish -> update zip
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

$node = "C:\Users\21439\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
$py   = "C:\Users\21439\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe"
$next = "node_modules\next\dist\bin\next"
$bak  = Join-Path (Split-Path (Get-Location) -Parent) "_api_bak_pages"

Write-Host "[1/4] building static site ..."
if (Test-Path $bak) { Remove-Item $bak -Recurse -Force }
New-Item -ItemType Directory -Force -Path $bak | Out-Null
Move-Item "app\api" (Join-Path $bak "api")
if (Test-Path "app\robots.ts") { Move-Item "app\robots.ts" (Join-Path $bak "robots.ts") }
if (Test-Path "app\admin") { Move-Item "app\admin" (Join-Path $bak "admin") }

try {
  $env:STATIC_EXPORT = "1"
  $env:NEXT_PUBLIC_STATIC = "1"
  $env:NEXT_PUBLIC_PARK_PASSWORD = "20041028"
  $env:NEXT_PUBLIC_BASE_PATH = "/12.6-"
  Remove-Item ".next" -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item "out" -Recurse -Force -ErrorAction SilentlyContinue
  & $node $next build
  if ($LASTEXITCODE -ne 0) { throw "build failed" }
} finally {
  if (Test-Path "app\api") { Remove-Item "app\api" -Recurse -Force }
  Move-Item (Join-Path $bak "api") "app\api"
  if (Test-Path (Join-Path $bak "robots.ts")) { Move-Item (Join-Path $bak "robots.ts") "app\robots.ts" }
  if (Test-Path (Join-Path $bak "admin")) { Move-Item (Join-Path $bak "admin") "app\admin" }
  Remove-Item $bak -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item Env:STATIC_EXPORT, Env:NEXT_PUBLIC_STATIC, Env:NEXT_PUBLIC_PARK_PASSWORD, Env:NEXT_PUBLIC_BASE_PATH -ErrorAction SilentlyContinue
}

Write-Host "[2/4] copying and compressing media ..."
$upOut = Join-Path "out" "api\uploads"
New-Item -ItemType Directory -Force -Path $upOut | Out-Null
if (Test-Path "data\uploads") { Copy-Item "data\uploads\*" $upOut -Recurse -Force }
& $py "scripts\optimize_pages_media.py" | Select-Object -Last 1

Write-Host "[3/4] applying path prefix ..."
& $py "scripts\prefix_assets.py" "/12.6-"
New-Item -ItemType File -Force -Path "out\.nojekyll" | Out-Null
if (Test-Path "out\index.html") { Copy-Item "out\index.html" "out\404.html" -Force }

Write-Host "[4/4] diffing with last publish ..."
& $py "scripts\make_update.py"

Write-Host ""
Write-Host "DONE. Unzip 更新包-*.zip and drag the files into the GitHub repo."
Write-Host ""
