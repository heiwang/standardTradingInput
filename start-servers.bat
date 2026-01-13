@echo off
echo =========================================
echo  Standard Trading Delivery System
echo =========================================
echo.
echo Starting Backend Server (Port 3000)...
start "Backend Server" cmd /k "cd backend && npm start"
echo.
echo Waiting 3 seconds...
timeout /t 3 /nobreak > nul
echo.
echo Starting Frontend Server (Port 3001)...
start "Frontend Server" cmd /k "cd frontend && npm start"
echo.
echo =========================================
echo  Servers Starting!
echo =========================================
echo.
echo Backend:  http://localhost:3000
echo Frontend: http://localhost:3001
echo.
echo The frontend will open automatically in your browser.
echo.
echo To stop servers: Close the command windows
echo =========================================
pause
