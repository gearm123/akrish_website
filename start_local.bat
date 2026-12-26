@echo off
rem Starts the local database and the dev server if they are not running, then opens the site.
rem Stops nothing. Each runs in its own minimised window; closing that window stops it.
setlocal
cd /d "%~dp0"

call :listening 5433
if errorlevel 1 start "AKRISH database" /min cmd /k npm run db
call :wait 5433 || (set "PROBLEM=The database did not start. See the AKRISH database window." & goto :failed)

call :listening 3000
if errorlevel 1 start "AKRISH dev server" /min cmd /k npm run dev -- --port 3000
call :wait 3000 || (set "PROBLEM=The dev server did not start. See the AKRISH dev server window." & goto :failed)

echo Waiting for the site...
curl -s -L --max-time 180 http://localhost:3000 | findstr /i "akrish" >nul
if errorlevel 1 (set "PROBLEM=Port 3000 is not showing this site. Another program may be using it." & goto :failed)
start "" http://localhost:3000
exit /b 0

:failed
echo %PROBLEM%
pause
exit /b 1

:wait
for /l %%i in (1,1,60) do (
  call :listening %1 && exit /b 0
  ping -n 2 127.0.0.1 >nul
)
exit /b 1

:listening
netstat -ano | findstr /r /c:":%1 .*LISTENING" >nul
exit /b
