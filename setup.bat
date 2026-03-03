@echo off
echo ========================================
echo   Attendance System with MySQL Setup
echo ========================================
echo.

echo Step 1: Installing dependencies...
call npm install
echo ✅ Dependencies installed
echo.

echo Step 2: Creating database and tables...
node createdb.js
echo.

echo Step 3: Starting server...
echo.
echo ========================================
echo   Server will start at http://localhost:5000
echo   Press Ctrl+C to stop the server
echo ========================================
echo.

npm run dev
pause