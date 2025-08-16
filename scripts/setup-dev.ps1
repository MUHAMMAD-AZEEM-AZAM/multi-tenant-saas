# Multi-Tenant SaaS Development Setup Script for Windows
# This script sets up the local development environment

param(
    [switch]$WithDocker,
    [switch]$SkipInstall
)

Write-Host "🚀 Setting up Multi-Tenant SaaS Development Environment" -ForegroundColor Green
Write-Host "=================================================" -ForegroundColor Green

# Check Node.js version
Write-Host "📋 Checking Node.js version..." -ForegroundColor Yellow
$nodeVersion = node --version 2>$null
if (-not $nodeVersion) {
    Write-Host "❌ Node.js not found. Please install Node.js 20+ from https://nodejs.org" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Node.js version: $nodeVersion" -ForegroundColor Green

# Check npm version
$npmVersion = npm --version 2>$null
Write-Host "✅ npm version: $npmVersion" -ForegroundColor Green

# Install dependencies if not skipping
if (-not $SkipInstall) {
    Write-Host "📦 Installing root dependencies..." -ForegroundColor Yellow
    npm install
    
    Write-Host "📦 Installing API dependencies..." -ForegroundColor Yellow
    Set-Location apps/api
    npm install
    Set-Location ../..
    
    Write-Host "✅ Dependencies installed successfully!" -ForegroundColor Green
}

# Setup environment files
Write-Host "⚙️ Setting up environment files..." -ForegroundColor Yellow
if (-not (Test-Path "apps/api/.env")) {
    Copy-Item "apps/api/.env.example" "apps/api/.env"
    Write-Host "✅ Created apps/api/.env from template" -ForegroundColor Green
} else {
    Write-Host "ℹ️ apps/api/.env already exists" -ForegroundColor Cyan
}

# Create directories
Write-Host "📁 Creating necessary directories..." -ForegroundColor Yellow
$directories = @(
    "apps/api/uploads",
    "apps/api/logs",
    "apps/api/temp"
)

foreach ($dir in $directories) {
    if (-not (Test-Path $dir)) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
        Write-Host "✅ Created directory: $dir" -ForegroundColor Green
    }
}

# Docker setup if requested
if ($WithDocker) {
    Write-Host "🐳 Setting up Docker services..." -ForegroundColor Yellow
    
    # Check if Docker is available
    $dockerVersion = docker --version 2>$null
    if (-not $dockerVersion) {
        Write-Host "❌ Docker not found. Please install Docker Desktop" -ForegroundColor Red
        exit 1
    }
    Write-Host "✅ Docker version: $dockerVersion" -ForegroundColor Green
    
    # Start Docker Compose services
    Write-Host "🚀 Starting PostgreSQL and Redis..." -ForegroundColor Yellow
    docker-compose up -d postgres redis
    
    Write-Host "⏳ Waiting for services to be ready..." -ForegroundColor Yellow
    Start-Sleep -Seconds 10
    
    # Check if services are running
    $postgresRunning = docker-compose ps postgres | Select-String "Up"
    $redisRunning = docker-compose ps redis | Select-String "Up"
    
    if ($postgresRunning) {
        Write-Host "✅ PostgreSQL is running on port 5432" -ForegroundColor Green
    } else {
        Write-Host "⚠️ PostgreSQL might not be ready yet" -ForegroundColor Yellow
    }
    
    if ($redisRunning) {
        Write-Host "✅ Redis is running on port 6379" -ForegroundColor Green
    } else {
        Write-Host "⚠️ Redis might not be ready yet" -ForegroundColor Yellow
    }
} else {
    Write-Host "ℹ️ Skipping Docker setup. To use Docker, run with -WithDocker flag" -ForegroundColor Cyan
    Write-Host "ℹ️ Make sure PostgreSQL and Redis are running locally:" -ForegroundColor Cyan
    Write-Host "   - PostgreSQL: localhost:5432" -ForegroundColor Cyan
    Write-Host "   - Redis: localhost:6379" -ForegroundColor Cyan
}

Write-Host ""
Write-Host "🎉 Development environment setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Update apps/api/.env with your database credentials" -ForegroundColor White
Write-Host "2. Run 'npm run dev:api' to start the development server" -ForegroundColor White
Write-Host "3. Visit http://localhost:3001/api/docs for API documentation" -ForegroundColor White
Write-Host ""

if ($WithDocker) {
    Write-Host "Docker services:" -ForegroundColor Yellow
    Write-Host "- PostgreSQL: localhost:5432 (admin/admin123 via pgAdmin at http://localhost:8080)" -ForegroundColor White
    Write-Host "- Redis: localhost:6379 (GUI at http://localhost:8081)" -ForegroundColor White
    Write-Host "- To stop services: docker-compose down" -ForegroundColor White
    Write-Host ""
}
