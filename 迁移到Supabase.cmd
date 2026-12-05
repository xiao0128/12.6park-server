@echo off
chcp 936 >nul
cd /d "%~dp0"
echo ============================================
echo   把本地照片上传到 Supabase（一次性）
echo ============================================
echo.
echo 先去 Supabase -^> Project Settings -^> API 复制两个值：
echo   1. Project URL        （https://xxxx.supabase.co）
echo   2. service_role key   （很长一串，不是 anon key）
echo.
set /p SBURL=粘贴 Project URL: 
if "%SBURL%"=="" goto err
set /p SBKEY=粘贴 service_role key: 
if "%SBKEY%"=="" goto err

set SUPABASE_URL=%SBURL%
set SUPABASE_SERVICE_KEY=%SBKEY%
set SUPABASE_BUCKET=uploads

echo.
echo 开始上传，文件多，等几分钟...
echo.
call node scripts\migrate-to-supabase.mjs
if errorlevel 1 goto fail

echo.
echo ============================================
echo   完成！
echo   下一步：
echo   1. 把这个项目文件夹推到 GitHub（新仓库）
echo   2. Vercel -^> Add New -^> Project -^> 选那个仓库 -^> Import
echo   3. 环境变量里填：
echo        SUPABASE_URL = %SBURL%
echo        SUPABASE_SERVICE_KEY = 你刚才那串
echo        SUPABASE_BUCKET = uploads
echo        PARK_SECRET = 随便一串长随机字符
echo   4. Deploy，等 1-2 分钟
echo   5. 打开 https://你的项目.vercel.app/admin 就是在线后台
echo ============================================
pause
exit /b 0

:err
echo.
echo 没填值，退出。
pause
exit /b 1

:fail
echo.
echo 上传失败了，把上面的报错发我。
pause
exit /b 1
