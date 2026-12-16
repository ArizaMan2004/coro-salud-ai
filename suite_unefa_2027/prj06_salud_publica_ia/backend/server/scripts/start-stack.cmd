@echo off
setlocal
for %%i in ("%~dp0..\..\..") do set "PRJ=%%~fi"

echo [Coro Salud] 1/2 Construyendo frontend Angular hacia backend\public...
cd /d "%PRJ%\frontend"
call npm run build
if errorlevel 1 goto :error

echo [Coro Salud] 2/2 Iniciando servidor unico Express en http://localhost:3001 ...
cd /d "%PRJ%\backend"
set PORT=3001
start "" http://localhost:3001
node index.js
goto :eof

:error
echo [Coro Salud] La compilacion fallo. Revisa los mensajes anteriores.
exit /b 1
