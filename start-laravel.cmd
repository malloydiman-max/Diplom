@echo off
chcp 65001 >nul
cd /d "%~dp0backend"

where php >nul 2>&1
if errorlevel 1 (
  echo PHP не найден. Установите PHP 8.2+ и добавьте в PATH.
  echo https://windows.php.net/download/
  pause
  exit /b 1
)

where composer >nul 2>&1
if errorlevel 1 (
  echo Composer не найден. Установите: https://getcomposer.org/download/
  pause
  exit /b 1
)

if not exist "vendor\" (
  echo Установка зависимостей Laravel...
  composer install --no-interaction
  if errorlevel 1 pause & exit /b 1
)

if not exist ".env" (
  copy /Y .env.example .env
  php artisan key:generate --ansi
)

if not exist "database\database.sqlite" (
  type nul > database\database.sqlite
)

php artisan migrate --force --ansi
php artisan db:seed --force --ansi

echo.
echo Laravel API: http://127.0.0.1:8000
echo API:         http://127.0.0.1:8000/api/health
echo.
echo Скопируйте backend-config.example.js в backend-config.js в корне сайта.
echo Запустите фронт: serve-site.cmd
echo.
php artisan serve --host=127.0.0.1 --port=8000
