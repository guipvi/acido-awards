# ===================== DEPLOY NA VPS (PowerShell) =====================
# Cole este bloco no PowerShell DA VPS.

Set-Location "C:\inetpub\wwwroot\acido-awards"   # ajuste o caminho da VPS
# ou: Set-Location "$env:USERPROFILE\acido-awards"

if (-not (Test-Path .git)) {
    git clone https://github.com/guipvi/acido-awards.git .
}

if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
}

docker compose up -d --build
Start-Sleep -Seconds 15

$response = Invoke-WebRequest -Uri "http://localhost:4000" -UseBasicParsing -TimeoutSec 10 -ErrorAction SilentlyContinue
if ($response -and $response.StatusCode -eq 200) {
    Write-Host "`n✅ Ácido Awards está no ar em http://localhost:4000`n" -ForegroundColor Green
    Write-Host "🔧 Painel de mock: http://localhost:4000/mock`n" -ForegroundColor Green
} else {
    Write-Warning "`n⚠️ Não conseguiu acessar http://localhost:4000`n"
    Write-Host "   Veja logs: docker compose logs -f app`n"
}
