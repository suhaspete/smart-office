@echo off
echo ============================================
echo Starting Smart Office Server
echo ============================================
echo.

REM Check if node_modules exists
if not exist "node_modules\" (
    echo Installing dependencies...
    call npm install
    echo.
)

REM Check if client is built
if not exist "client\build\" (
    echo Building client application...
    cd client
    if not exist "node_modules\" (
        call npm install
    )
    call npm run build
    cd ..
    echo.
)

echo Starting server...
echo.
node server.js

pause
