@echo off
setlocal enabledelayedexpansion

echo =========================================================
echo       Enterprise RAG System - Setup Script (Windows)
echo =========================================================
echo.

:: 1. Check Prerequisites
echo [INFO] Checking prerequisites...

set MISSING_DEPS=
set DOCKER_NOT_RUNNING=

:: Check Docker command
where docker >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Docker is not installed or not in PATH.
    echo         Please download and install Docker Desktop for Windows:
    echo         https://docs.docker.com/desktop/install/windows-install/
    set MISSING_DEPS=1
) else (
    echo [OK] Docker CLI detected.
)

:: Check if Docker daemon is running
docker info >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Docker daemon is not running.
    echo         Please start Docker Desktop on your machine.
    set DOCKER_NOT_RUNNING=1
) else (
    echo [OK] Docker daemon is running.
)

:: Check Python
where python >nul 2>nul
if %errorlevel% neq 0 (
    echo [WARNING] Python is not installed or not in PATH.
    echo           You will not be able to run backend/workers locally outside Docker.
) else (
    echo [OK] Python detected.
)

:: Check Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [WARNING] Node.js/NPM is not installed or not in PATH.
    echo           You will not be able to run local frontend development server natively.
) else (
    echo [OK] Node.js/NPM detected.
)

:: Check Ollama
where ollama >nul 2>nul
if %errorlevel% neq 0 (
    echo [INFO] Ollama is not installed locally on your Windows host.
    echo        If you plan to use 'External/Host Native' mode, download Ollama at:
    echo        https://ollama.com/download
) else (
    echo [OK] Ollama detected.
)

if defined MISSING_DEPS (
    echo.
    echo [ERROR] Missing critical dependencies [Docker]. Setup cannot continue.
    goto :end
)

if defined DOCKER_NOT_RUNNING (
    echo.
    echo [ERROR] Docker daemon is not running. Please start Docker Desktop and run this script again.
    goto :end
)

echo.
echo [SUCCESS] Prerequisites checked.
echo.

:: 2. Check for Reset / Fresh Start
set EXISTING_INSTALLATION=0
if exist .env set EXISTING_INSTALLATION=1
if exist backend\venv set EXISTING_INSTALLATION=1
if exist frontend\node_modules set EXISTING_INSTALLATION=1

if %EXISTING_INSTALLATION% equ 1 (
    echo =========================================================
    echo Existing installation / configuration detected.
    echo =========================================================
    set /p "reset_choice=Do you want to perform a fresh start? This will delete all docker volumes, configuration [.env], local venv and node_modules. (Y/N): "
    if /i "!reset_choice!"=="Y" (
        echo.
        echo [INFO] Cleaning up existing containers, volumes, and files...
        docker compose down -v 2>nul
        if exist .env (
            del /f /q .env
            echo   - Deleted .env configuration
        )
        if exist backend\venv (
            rmdir /s /q backend\venv
            echo   - Deleted backend virtual environment
        )
        if exist frontend\node_modules (
            rmdir /s /q frontend\node_modules
            echo   - Deleted frontend node_modules
        )
        if exist uploads (
            del /f /q uploads\* 2>nul
            echo   - Cleared uploads folder
        )
        echo [SUCCESS] Cleanup finished. Starting fresh installation...
        echo.
    ) else (
        echo [INFO] Proceeding with existing configuration.
    )
)

:: 3. Setup environment configuration
if not exist .env (
    echo =========================================================
    echo Setting up environment configuration
    echo =========================================================
    
    set /p "hf_token=Please enter your HuggingFace Token (required for downloading models): "
    if "!hf_token!"=="" (
        echo [ERROR] HuggingFace Token is required. Setup aborted.
        goto :end
    )
    
    echo.
    echo Select Hardware Deployment Mode:
    echo 1] CPU-only Docker Mode [runs vLLM inside Docker on CPU - slow]
    echo 2] GPU/CUDA Docker Mode [runs vLLM inside Docker with Nvidia GPU]
    echo 3] External/Host Native Mode [highly recommended - connects to host Ollama/vLLM]
    set /p "deploy_choice=Select mode [1-3, default 1]: "
    if "!deploy_choice!"=="" set deploy_choice=1
    
    set deploy_mode=cpu
    set vllm_image=vllm/vllm-openai-cpu:latest-x86_64
    set vllm_url=http://vllm:8000/v1
    set vllm_model=meta-llama/Llama-2-7b-chat-hf
    set vllm_dtype=auto
    set vllm_max_model_len=2048
    
    if "!deploy_choice!"=="2" (
        set deploy_mode=gpu
        set vllm_image=vllm/vllm-openai:latest
        set vllm_dtype=half
        set vllm_max_model_len=4096
        
        set /p "custom_model=Enter vLLM Model Name [default: meta-llama/Llama-2-7b-chat-hf]: "
        if not "!custom_model!"=="" set vllm_model=!custom_model!
    )
    
    if "!deploy_choice!"=="3" (
        set deploy_mode=external
        set vllm_image=alpine:latest
        
        set /p "custom_url=Enter External OpenAI-Compatible URL [default: http://host.docker.internal:11434/v1]: "
        if not "!custom_url!"=="" set vllm_url=!custom_url!
        if "!custom_url!"=="" set vllm_url=http://host.docker.internal:11434/v1
        
        set /p "custom_model=Enter Model Name [default: llama3.2]: "
        if not "!custom_model!"=="" set vllm_model=!custom_model!
        if "!custom_model!"=="" set vllm_model=llama3.2
    )
    
    :: Generate a random JWT secret using PowerShell (without parentheses to avoid syntax errors)
    for /f "tokens=*" %%a in ('powershell -Command "New-Guid | Select-Object -ExpandProperty Guid"') do set jwt_secret=%%a
    
    (
        echo # Hugging Face Token (required for model downloads)
        echo HF_TOKEN=!hf_token!
        echo.
        echo # Deployment Mode (cpu, gpu, or external)
        echo DEPLOY_MODE=!deploy_mode!
        echo.
        echo # vLLM Image Configuration
        echo VLLM_IMAGE=!vllm_image!
        echo.
        echo # LLM Base URL
        echo VLLM_URL=!vllm_url!
        echo.
        echo # vLLM Model Configuration
        echo VLLM_MODEL=!vllm_model!
        echo.
        echo # vLLM dtype parameter
        echo VLLM_DTYPE=!vllm_dtype!
        echo.
        echo # vLLM max model length
        echo VLLM_MAX_MODEL_LEN=!vllm_max_model_len!
        echo.
        echo # JWT Secret (generate a random string for production)
        echo JWT_SECRET=!jwt_secret!
    ) > .env
    
    echo [SUCCESS] .env file created successfully.
    echo.
)

:: 4. Create directories if missing
if not exist uploads mkdir uploads
if not exist data mkdir data

:: 5. Determine Docker Compose files based on DEPLOY_MODE
set DEPLOY_MODE=cpu
for /f "usebackq tokens=1,2 delims==" %%a in (".env") do (
    if "%%a"=="DEPLOY_MODE" set DEPLOY_MODE=%%b
)

if "%DEPLOY_MODE%"=="gpu" (
    set COMPOSE_CMD=docker compose -f docker-compose.yml -f docker-compose.gpu.yml
) else (
    if "%DEPLOY_MODE%"=="external" (
        set COMPOSE_CMD=docker compose -f docker-compose.yml -f docker-compose.external.yml
    ) else (
        set COMPOSE_CMD=docker compose
    )
)

:: 6. Build and Start Services
echo [INFO] Pulling images, building custom code, and starting services...
echo        This may take several minutes on the first execution...
echo.

%COMPOSE_CMD% pull
%COMPOSE_CMD% up -d --build

if %errorlevel% neq 0 (
    echo [ERROR] Failed to start Docker Compose services.
    goto :end
)

echo.
echo [INFO] Waiting for backend services to become healthy...
echo.

:: Healthcheck loop
set ATTEMPT=1
set MAX_ATTEMPTS=40
:health_loop
powershell -Command "try { $r = Invoke-RestMethod -Uri 'http://localhost:8000/health' -TimeoutSec 2; if ($r.status -eq 'healthy') { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>nul
if %errorlevel% equ 0 (
    goto :health_ok
)
set /a ATTEMPT+=1
if %ATTEMPT% gtr %MAX_ATTEMPTS% (
    echo.
    echo [ERROR] Backend failed to report healthy status. Check backend logs:
    echo         docker compose logs backend
    goto :end
)
powershell -Command "Write-Host -NoNewline '.'"
timeout /t 3 /nobreak >nul
goto :health_loop

:health_ok
echo.
echo [SUCCESS] Services are up and healthy!
echo.

:: 7. Create Admin User
echo =========================================================
echo Create Admin User Account
echo =========================================================
set /p "admin_email=Enter Admin Email: "
if "!admin_email!"=="" (
    echo [INFO] Skipping admin user creation.
    goto :finish
)
set /p "admin_pass=Enter Admin Password: "
if "!admin_pass!"=="" (
    echo [INFO] Skipping admin user creation.
    goto :finish
)
set /p "admin_name=Enter Full Name: "

echo.
echo [INFO] Creating admin user record in database...
powershell -Command "$body = @{ email='%admin_email%'; password='%admin_pass%'; full_name='%admin_name%' } | ConvertTo-Json; try { $r = Invoke-RestMethod -Method Post -Uri 'http://localhost:8000/auth/register' -Body $body -ContentType 'application/json'; Write-Host '[SUCCESS] Admin user created successfully!' } catch { Write-Host '[WARNING] Failed to create user. Detailed response: ' $_.Exception.Message }"

:finish
echo.
echo ╔══════════════════════════════════════════════════════════════╗
echo ║              Enterprise RAG System is Ready!                   ║
echo ╚══════════════════════════════════════════════════════════════╝
echo.
echo Access URLs:
echo   Frontend:    http://localhost
echo   API Docs:    http://localhost:8000/docs
echo   API Base:    http://localhost:8000
echo.
echo Use these docker commands to manage:
echo   View logs:   %COMPOSE_CMD% logs -f
echo   Stop system: %COMPOSE_CMD% down
echo   Restart:     %COMPOSE_CMD% restart
echo.

:end
pause
