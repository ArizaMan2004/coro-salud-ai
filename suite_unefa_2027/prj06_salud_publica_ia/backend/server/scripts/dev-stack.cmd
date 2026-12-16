@echo off
setlocal
for %%i in ("%~dp0..\..\..") do set "PRJ=%%~fi"

echo [Coro Salud] Iniciando API NestJS (watch) y Angular dev server...
start "Coro Salud API" cmd /k "cd /d "%PRJ%\backend\api" && npm run start:dev"
timeout /t 3 /nobreak >nul
start "Coro Salud Web" cmd /k "cd /d "%PRJ%\frontend" && npm start"
timeout /t 6 /nobreak >nul
start "" http://localhost:4200

echo.
echo API:  http://localhost:3001/api
echo Web:  http://localhost:4200  (proxy /api y /socket.io hacia 3001)
echo Cierra las dos ventanas para detener el stack.
endlocal
