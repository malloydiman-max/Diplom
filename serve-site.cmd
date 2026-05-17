@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo  Сервер: папка с сайтом — %CD%
echo  Откройте в браузере адрес ниже (часто http://localhost:3000)
echo.
npx --yes serve .
