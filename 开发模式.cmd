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
  echo 没有找到 Node.js，请先安装 Node 18+。
  pause
  exit /b 1
)

echo.
echo   开发模式（改代码会自动刷新）： http://localhost:3210
echo.
start "" http://localhost:3210
"%NODE_EXE%" "node_modules\next\dist\bin\next" dev -p 3210
pause
