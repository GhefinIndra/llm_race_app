# PowerShell script to copy files to Hugging Face Space repo
# This script copies only necessary files for deployment

$SOURCE_DIR = "C:\Telkom Indonesia\llm_race_app"
$DEST_DIR = "C:\Users\Ghefin Indra\llm-race"

Write-Host "====================================" -ForegroundColor Cyan
Write-Host "Copying files to HF Space repo..." -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan

# Copy root files
Write-Host "`nCopying root files..." -ForegroundColor Yellow
Copy-Item "$SOURCE_DIR\Dockerfile" -Destination "$DEST_DIR\Dockerfile" -Force
Copy-Item "$SOURCE_DIR\README.md" -Destination "$DEST_DIR\README.md" -Force
Copy-Item "$SOURCE_DIR\.dockerignore" -Destination "$DEST_DIR\.dockerignore" -Force
Copy-Item "$SOURCE_DIR\.env.example" -Destination "$DEST_DIR\.env.example" -Force

# Copy API folder (exclude .venv, __pycache__, venv)
Write-Host "Copying API folder..." -ForegroundColor Yellow
$apiExclude = @('.venv', 'venv', '__pycache__', '*.pyc', '*.pyo', 'configurations')
robocopy "$SOURCE_DIR\api" "$DEST_DIR\api" /E /XD .venv venv __pycache__ configurations /XF *.pyc *.pyo /NFL /NDL /NJH /NJS

# Copy UI folder (exclude node_modules, dist)
Write-Host "Copying UI folder..." -ForegroundColor Yellow
robocopy "$SOURCE_DIR\ui" "$DEST_DIR\ui" /E /XD node_modules dist /NFL /NDL /NJH /NJS

Write-Host "`n====================================" -ForegroundColor Green
Write-Host "Copy completed!" -ForegroundColor Green
Write-Host "====================================" -ForegroundColor Green

# Show summary
Write-Host "`nFiles copied to: $DEST_DIR" -ForegroundColor Cyan
Write-Host "`nNext steps:" -ForegroundColor Yellow
Write-Host "1. cd `"$DEST_DIR`"" -ForegroundColor White
Write-Host "2. git add ." -ForegroundColor White
Write-Host "3. git commit -m `"Initial deployment: React + FastAPI`"" -ForegroundColor White
Write-Host "4. git push" -ForegroundColor White
