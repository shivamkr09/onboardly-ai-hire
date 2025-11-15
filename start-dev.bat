@echo off
echo ================================
echo Onboardly AI Interview Platform
echo ================================
echo.
echo Starting Backend Server...
echo.

cd server
start "Backend Server" cmd /k "npm run dev"
cd ..

timeout /t 2 /nobreak >nul

echo.
echo Starting Frontend Application...
echo.

start "Frontend Dev Server" cmd /k "npm run dev"

echo.
echo ================================
echo Both servers are starting!
echo ================================
echo.
echo Backend:  http://localhost:3001
echo Frontend: http://localhost:5173
echo.
echo Press any key to close this window...
pause >nul
