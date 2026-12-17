@echo off
setlocal
for %%i in ("%~dp0..\..") do set "PRJ=%%~fi"

echo [Coro Salud IA] 1/2 Construyendo frontend Angular hacia backend\public...
cd /d "%PRJ%\frontend"
call npm run build
if errorlevel 1 goto :error

echo [Coro Salud IA] 2/2 Iniciando servidor unico Express en http://localhost:18504 ...
cd /d "%PRJ%\backend"
start "" http://localhost:18504
node app.js
goto :eof

:error
echo [Coro Salud IA] La compilacion fallo. Revisa los mensajes anteriores.
exit /b 1
