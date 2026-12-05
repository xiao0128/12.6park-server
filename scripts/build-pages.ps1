# Build a static package for GitHub Pages (ASCII-only script; Chinese text lives in pages_readme.py)
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)

$node = "C:\Users\21439\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
$py   = "C:\Users\21439\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe"
$next = "node_modules\next\dist\bin\next"
$pass = "20041028"
$basePath = "/12.6-"   # GitHub 仓库名，仓库页地址是 https://<user>.github.io/12.6-/
$bak  = Join-Path (Split-Path (Get-Location) -Parent) "_api_bak_pages"

Write-Host "[1/6] move API routes aside (static site has no server) ..."
if (Test-Path $bak) { Remove-Item $bak -Recurse -Force }
New-Item -ItemType Directory -Force -Path $bak | Out-Null
Move-Item "app\api" (Join-Path $bak "api")
# robots.ts 也不支持静态导出，先挪走
if (Test-Path "app\robots.ts") { Move-Item "app\robots.ts" (Join-Path $bak "robots.ts") }
# 后台是纯服务端页面，静态站不要
if (Test-Path "app\admin") { Move-Item "app\admin" (Join-Path $bak "admin") }

try {
  Write-Host "[2/6] building static site ..."
  $env:STATIC_EXPORT = "1"
  $env:NEXT_PUBLIC_STATIC = "1"
  $env:NEXT_PUBLIC_PARK_PASSWORD = $pass
  $env:NEXT_PUBLIC_BASE_PATH = $basePath
  Remove-Item ".next" -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item "out" -Recurse -Force -ErrorAction SilentlyContinue
  & $node $next build
  if ($LASTEXITCODE -ne 0) { throw "build failed" }
} finally {
  Write-Host "[3/6] restore API routes ..."
  if (Test-Path "app\api") { Remove-Item "app\api" -Recurse -Force }
  Move-Item (Join-Path $bak "api") "app\api"
  if (Test-Path (Join-Path $bak "robots.ts")) { Move-Item (Join-Path $bak "robots.ts") "app\robots.ts" }
  if (Test-Path (Join-Path $bak "admin")) { Move-Item (Join-Path $bak "admin") "app\admin" }
  Remove-Item $bak -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item Env:STATIC_EXPORT, Env:NEXT_PUBLIC_STATIC, Env:NEXT_PUBLIC_PARK_PASSWORD, Env:NEXT_PUBLIC_BASE_PATH -ErrorAction SilentlyContinue
}

if (-not (Test-Path "out")) { throw "out/ not generated" }

Write-Host "[4/6] copying uploads into static output ..."
$upOut = Join-Path "out" "api\uploads"
New-Item -ItemType Directory -Force -Path $upOut | Out-Null
if (Test-Path "data\uploads") { Copy-Item "data\uploads\*" $upOut -Recurse -Force }

Write-Host "[5/6] adding GitHub Pages files ..."
New-Item -ItemType File -Force -Path "out\.nojekyll" | Out-Null
if (Test-Path "out\index.html") { Copy-Item "out\index.html" "out\404.html" -Force }
& $py "scripts\prefix_assets.py" "$basePath"
& $py "scripts\pages_readme.py"

Write-Host "[6/6] zipping ..."
Remove-Item "游乐园-GitHubPages.zip" -Force -ErrorAction SilentlyContinue
Compress-Archive -Path "out\*" -DestinationPath "游乐园-GitHubPages.zip" -Force

$size = [math]::Round((Get-Item "游乐园-GitHubPages.zip").Length / 1MB, 1)
Write-Host ""
Write-Host "DONE: 游乐园-GitHubPages.zip ($size MB)"
