@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   CivilBook Cloudflare Workers 배포 시작
echo ============================================
call npx wrangler deploy
echo.
echo 완료되었습니다. 창을 닫으셔도 됩니다.
pause
