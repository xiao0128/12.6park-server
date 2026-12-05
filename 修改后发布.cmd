@echo off
chcp 936 >nul
cd /d "%~dp0"
echo ============================================
echo   改完内容后，运行我就能生成更新包
echo ============================================
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\publish-pages.ps1"
echo.
echo 更新包已经生成在项目文件夹里（名字是 更新包-日期时间.zip）。
echo 解压后把这些文件拖进 GitHub 仓库的 Upload files 就行。
pause
