@echo off
chcp 65001 >nul
cd /d "%~dp0"

set "NODE_EXE="
where node >nul 2>nul && set "NODE_EXE=node"
if not defined NODE_EXE (
  if exist "%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe" (
    set "NODE_EXE=%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
  )
)
if not defined NODE_EXE (
  echo 没有找到 Node.js，请先安装 Node 18+，或直接运行 pnpm dev。
  pause
  exit /b 1
)

rem 已经开着就不再重复启动
netstat -ano | findstr "LISTENING" | findstr ":3210" >nul 2>nul
if not errorlevel 1 (
  echo   游乐园已经在营业： http://localhost:3210
  start "" http://localhost:3210
  timeout /t 3 >nul
  exit /b 0
)

rem 构建产物缺失或不完整时重新构建
if not exist ".next\BUILD_ID" (
  echo 正在构建，第一次大概要半分钟……
  "%NODE_EXE%" "node_modules\next\dist\bin\next" build
  if errorlevel 1 (
    echo 构建失败，看看上面的报错。
    pause
    exit /b 1
  )
)

echo.
echo   游乐园已开张： http://localhost:3210
echo   按 Ctrl+C 关门。
echo.
start "" http://localhost:3210
"%NODE_EXE%" "node_modules\next\dist\bin\next" start -p 3210
pause
