@echo off
setlocal
for %%i in ("%~dp0..\..") do set "PRJ=%%~fi"

echo [Coro Salud IA] Iniciando API Express (watch, puerto 18504) y Angular dev server...
echo [Coro Salud IA] Sin MongoDB local? usa "npm run dev:memory" en backend (base temporal con datos demo).
start "Coro Salud API" cmd /k "cd /d "%PRJ%\backend" && npm run dev"
timeout /t 3 /nobreak >nul
start "Coro Salud Web" cmd /k "cd /d "%PRJ%\frontend" && npm start"
timeout /t 6 /nobreak >nul
start "" http://localhost:4200

echo.
echo API:  http://localhost:18504/api/health
echo Web:  http://localhost:4200  (proxy /api y /socket.io hacia 18504)
echo Cierra las dos ventanas para detener el stack.
endlocal
