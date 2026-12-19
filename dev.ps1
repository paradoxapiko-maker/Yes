#!/usr/bin/env pwsh
# B2N Development Server Launcher
# Detta skript startar utvecklingsservern från rätt katalog

Write-Host "🚀 Startar B2N ShopNow utvecklingsserver..." -ForegroundColor Cyan
Write-Host ""

$shopnowPath = Join-Path $PSScriptRoot "shopnow"

if (-not (Test-Path $shopnowPath)) {
    Write-Host "❌ Fel: shopnow-mappen hittades inte!" -ForegroundColor Red
    Write-Host "Förväntad sökväg: $shopnowPath" -ForegroundColor Yellow
    exit 1
}

if (-not (Test-Path (Join-Path $shopnowPath "package.json"))) {
    Write-Host "❌ Fel: package.json hittades inte i shopnow-mappen!" -ForegroundColor Red
    exit 1
}

Write-Host "📁 Katalog: $shopnowPath" -ForegroundColor Green
Write-Host "🌐 Server kommer att starta på: http://localhost:3000" -ForegroundColor Green
Write-Host ""

Set-Location $shopnowPath
npm run dev
