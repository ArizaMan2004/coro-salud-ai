@echo off
setlocal
for %%i in ("%~dp0..\..\..") do set "PRJ=%%~fi"

echo [Coro Salud] 1/3 Construyendo frontend Angular hacia backend\public...
cd /d "%PRJ%\frontend"
call npm run build
if errorlevel 1 goto :error

echo [Coro Salud] 2/3 Compilando API NestJS...
cd /d "%PRJ%\backend\api"
call npm run build
if errorlevel 1 goto :error

echo [Coro Salud] 3/3 Iniciando servidor unico en http://localhost:3001 ...
start "" http://localhost:3001
node dist\main.js
goto :eof

:error
echo [Coro Salud] La compilacion fallo. Revisa los mensajes anteriores.
exit /b 1
