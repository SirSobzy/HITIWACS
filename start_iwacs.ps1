# IWACS Master Startup Script
# Run this from a PowerShell terminal to launch all services

Write-Host ">> [IWACS] Initializing Intelligent Web Access Control System..." -ForegroundColor Cyan

Write-Host ">> [IWACS] Recycling system processes..." -ForegroundColor Gray
Stop-Process -Name "python" -ErrorAction SilentlyContinue
Stop-Process -Name "mitmweb" -ErrorAction SilentlyContinue
Stop-Process -Name "node" -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

# 1. Start Backend API
Write-Host ">> [IWACS] Launching Backend API on Port 5000..." -ForegroundColor Green
Start-Process -FilePath "python.exe" -ArgumentList "-m wsgi" -WorkingDirectory "$PSScriptRoot\iwacs_backend" -WindowStyle Normal

# 2. Start IWACS Proxy Engine (MITMWeb)
Write-Host ">> [IWACS] Launching Proxy Engine on Port 8080 (Web UI: 8081)..." -ForegroundColor Yellow
$mitmPath = "C:\Users\user\AppData\Local\Programs\Python\Python310\Scripts\mitmweb.exe"
Start-Process -FilePath $mitmPath -ArgumentList "--set block_global=false --ssl-insecure -s site_blocker.py -p 8080 --web-port 8081 --no-web-open-browser" -WorkingDirectory "$PSScriptRoot\iwacs_backend" -WindowStyle Normal

# 3. Start Frontend Console
Write-Host ">> [IWACS] Launching Administration Console on Port 5173..." -ForegroundColor Blue
Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm run dev -- --port 5173 --host 0.0.0.0" -WorkingDirectory "$PSScriptRoot\iwacs_frontend" -WindowStyle Normal

Write-Host "`n>> [IWACS] SYSTEM ONLINE" -ForegroundColor Cyan
Write-Host ">> Dashboard: http://localhost:5173"
Write-Host ">> Traffic Inspector: http://localhost:8081"
Write-Host ">> Backend API: http://localhost:5000"
