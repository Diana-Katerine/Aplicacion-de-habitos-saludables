@echo off
title Impulso Diario - Servidor Web Local (MySQL)
echo ======================================================
echo   Iniciando Aplicacion de Habitos Saludables
echo   Impulso Diario - http://localhost:3000 (MySQL)
echo ======================================================
echo.

cd /d "%~dp0"

:: 1. Verificar que MySQL (XAMPP) este activo en el puerto 3306
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort 3306 -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
if not %errorlevel%==0 (
  if exist "C:\xampp\mysql\bin\mysqld.exe" (
    echo [INFO] Iniciando servicio MySQL de XAMPP...
    start "XAMPP MySQL" /min "C:\xampp\mysql\bin\mysqld.exe" --defaults-file="C:\xampp\mysql\bin\my.ini"
    timeout /t 4 >nul
  ) else (
    echo [AVISO] Asegurate de iniciar MySQL en XAMPP antes de continuar.
  )
) else (
  echo [OK] Base de datos MySQL activa en puerto 3306
)

:: 2. Si no existe node_modules, instalar dependencias
if not exist "node_modules" (
  echo [INFO] Instalando dependencias por primera vez...
  call npm.cmd install --legacy-peer-deps
)

:: 3. Comprobar si el servidor web en puerto 3000 ya esta escuchando
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 1; exit 0 } catch { exit 1 }"
if %errorlevel%==0 (
  echo [OK] El servidor ya esta activo en http://localhost:3000
  start "" "http://localhost:3000"
  timeout /t 3 >nul
  exit /b 0
)

:: 4. Iniciar el servidor en segundo plano minimizado y abrir el navegador
echo [OK] Encendiendo servidor en http://localhost:3000 ...
start "Servidor Impulso Diario" /min cmd /c "node ./node_modules/tsx/dist/cli.mjs server.ts"

:: Esperar hasta que el servidor responda (maximo 15 segundos)
for /l %%i in (1,1,15) do (
  powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 1; exit 0 } catch { exit 1 }"
  if not errorlevel 1 goto READY
  timeout /t 1 >nul
)

:READY
echo [OK] Aplicativo listo. Abriendo navegador...
start "" "http://localhost:3000"
exit /b 0
