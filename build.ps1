$ErrorActionPreference = "Stop"
npm --prefix web install
npm --prefix web run build
Write-Host "Frontend built into web/dist. Start unified server with: .\.venv\Scripts\python.exe run.py"
