# Unika Semijoias - Setup Script
# Run: .\setup.ps1

Write-Host "=== Unika Semijoias - Setup ===" -ForegroundColor Cyan

# Check PostgreSQL
$psql = Get-Command psql -ErrorAction SilentlyContinue
if (-not $psql) {
    # Try common PostgreSQL installation paths
    $paths = @(
        "C:\Program Files\PostgreSQL\17\bin",
        "C:\Program Files\PostgreSQL\16\bin",
        "C:\Program Files\PostgreSQL\15\bin"
    )
    foreach ($p in $paths) {
        if (Test-Path "$p\psql.exe") {
            $env:PATH += ";$p"
            Write-Host "PostgreSQL encontrado em: $p" -ForegroundColor Green
            break
        }
    }
}

$psql = Get-Command psql -ErrorAction SilentlyContinue
if (-not $psql) {
    Write-Host "PostgreSQL nao encontrado." -ForegroundColor Red
    Write-Host "Instale em: https://www.postgresql.org/download/windows/"
    Write-Host "Apos instalar, execute este script novamente."
    exit 1
}

Write-Host "PostgreSQL OK" -ForegroundColor Green

# Create database
Write-Host "Criando banco de dados 'unika'..." -ForegroundColor Yellow
psql -U postgres -c "CREATE DATABASE unika;" 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Banco 'unika' ja existe ou erro de conexao (verifique a senha do postgres)." -ForegroundColor Yellow
}

# Copy .env files if not exist
if (-not (Test-Path "apps\web\.env.local")) {
    Copy-Item ".env.example" "apps\web\.env.local"
    Write-Host "Criado apps\web\.env.local" -ForegroundColor Green
}
if (-not (Test-Path "packages\db\.env")) {
    Copy-Item ".env.example" "packages\db\.env"
    Write-Host "Criado packages\db\.env" -ForegroundColor Green
}
if (-not (Test-Path "apps\script\.env")) {
    Copy-Item ".env.example" "apps\script\.env"
    Write-Host "Criado apps\script\.env" -ForegroundColor Green
}

# Run Prisma migration
Write-Host "Executando migracao do banco..." -ForegroundColor Yellow
Set-Location "packages\db"
$env:DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/unika"
npx prisma migrate dev --name init
if ($LASTEXITCODE -ne 0) {
    Write-Host "Erro na migracao. Verifique a DATABASE_URL no packages\db\.env" -ForegroundColor Red
    Set-Location "..\.."; exit 1
}
Write-Host "Migracao concluida!" -ForegroundColor Green

# Seed
Write-Host "Populando banco com dados iniciais..." -ForegroundColor Yellow
npx tsx src/seed.ts
Write-Host "Seed concluido!" -ForegroundColor Green

Set-Location "..\.."
Write-Host ""
Write-Host "=== Setup concluido! ===" -ForegroundColor Cyan
Write-Host "Para iniciar o site: pnpm dev" -ForegroundColor White
Write-Host "Acesse: http://localhost:3000" -ForegroundColor White
Write-Host "Admin:  http://localhost:3000/admin (senha: unika2025)" -ForegroundColor White
