#!/bin/bash

# Enterprise RAG System Setup Script
# This script automates the deployment of the enterprise RAG system

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
ENTERPRISE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$ENTERPRISE_DIR/.env"
COMPOSE_FILE="$ENTERPRISE_DIR/docker-compose.yml"

# Load environment variable DEPLOY_MODE if .env exists
DEPLOY_MODE="cpu"
if [ -f "$ENV_FILE" ]; then
    if grep -q "^DEPLOY_MODE=" "$ENV_FILE"; then
        DEPLOY_MODE=$(grep -E "^DEPLOY_MODE=" "$ENV_FILE" | cut -d= -f2)
    fi
fi

if [ "$DEPLOY_MODE" = "gpu" ]; then
    COMPOSE_CMD="docker-compose --profile vllm -f docker-compose.yml -f docker-compose.gpu.yml"
elif [ "$DEPLOY_MODE" = "external" ]; then
    COMPOSE_CMD="docker-compose -f docker-compose.yml -f docker-compose.external.yml"
else
    COMPOSE_CMD="docker-compose --profile vllm"
fi

# Logging functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check prerequisites
check_prerequisites() {
    log_info "Checking prerequisites..."
    
    # Check Docker
    if ! command_exists docker; then
        log_error "Docker is not installed. Please install Docker first."
        log_info "Visit: https://docs.docker.com/get-docker/"
        exit 1
    fi
    
    # Check Docker Compose
    if ! command_exists docker-compose; then
        log_error "Docker Compose is not installed. Please install Docker Compose first."
        log_info "Visit: https://docs.docker.com/compose/install/"
        exit 1
    fi
    
    # Check Docker daemon
    if ! docker info >/dev/null 2>&1; then
        log_error "Docker daemon is not running. Please start Docker."
        exit 1
    fi
    
    log_success "All prerequisites met!"
}

# Setup environment file
setup_environment() {
    log_info "Setting up environment configuration..."
    
    if [ -f "$ENV_FILE" ]; then
        log_warning ".env file already exists."
        read -p "Do you want to keep the existing configuration? (y/n): " keep_env
        if [[ $keep_env =~ ^[Yy]$ ]]; then
            log_info "Keeping existing .env file"
            return
        fi
    fi
    
    echo ""
    log_info "Please provide the following configuration values:"
    echo ""
    
    # HuggingFace Token
    echo -e "${YELLOW}HuggingFace Token${NC} (required for downloading models)"
    echo "Get your token at: https://huggingface.co/settings/tokens"
    read -p "HF_TOKEN: " hf_token
    
    while [ -z "$hf_token" ]; do
        log_error "HF_TOKEN is required. Please enter a valid token."
        read -p "HF_TOKEN: " hf_token
    done
    
    # Detect host architecture for CPU mode image tag
    ARCH=$(uname -m)
    if [ "$ARCH" = "arm64" ] || [ "$ARCH" = "aarch64" ]; then
        VLLM_IMAGE_TAG="latest-arm64"
    else
        VLLM_IMAGE_TAG="latest-x86_64"
    fi

    # Hardware Choice
    echo ""
    echo -e "${YELLOW}Hardware Deployment Mode${NC}"
    echo "1) CPU-only Docker Mode (runs vLLM inside Docker on CPU - slow)"
    echo "2) GPU/CUDA Docker Mode (runs vLLM inside Docker with Nvidia GPU/CUDA)"
    echo "3) External/Host Native Mode (highly recommended for macOS Apple Silicon/Metal)"
    echo "   Connects to a native vLLM, Ollama, or LM Studio running on host."
    read -p "Select mode [1]: " deploy_choice
    deploy_choice=${deploy_choice:-1}
    
    # Initialize variables with defaults
    deploy_mode="cpu"
    vllm_image="vllm/vllm-openai-cpu:$VLLM_IMAGE_TAG"
    vllm_url="http://vllm:8000/v1"
    vllm_model="meta-llama/Llama-2-7b-chat-hf"
    vllm_dtype="auto"
    vllm_max_model_len="2048"

    if [ "$deploy_choice" = "2" ]; then
        deploy_mode="gpu"
        vllm_image="vllm/vllm-openai:latest"
        vllm_dtype="half"
        vllm_max_model_len="4096"
        log_info "Selected GPU/CUDA deployment mode."
        
        # Prompt for model name
        echo ""
        echo -e "${YELLOW}vLLM Model${NC} (default: meta-llama/Llama-2-7b-chat-hf)"
        read -p "VLLM_MODEL [meta-llama/Llama-2-7b-chat-hf]: " vllm_model
        vllm_model=${vllm_model:-meta-llama/Llama-2-7b-chat-hf}
    elif [ "$deploy_choice" = "3" ]; then
        deploy_mode="external"
        vllm_image="alpine:latest"
        log_info "Selected External/Host Native mode."
        
        # Prompt for External LLM URL
        echo ""
        echo -e "${YELLOW}External/Host OpenAI-Compatible Base URL${NC}"
        echo "e.g. http://host.docker.internal:8000/v1 (native vLLM) or http://host.docker.internal:11434/v1 (native Ollama)"
        read -p "VLLM_URL [http://host.docker.internal:8000/v1]: " vllm_url
        vllm_url=${vllm_url:-http://host.docker.internal:8000/v1}
        
        # Prompt for Model Name
        echo ""
        echo -e "${YELLOW}LLM Model Name${NC} (e.g. meta-llama/Llama-2-7b-chat-hf, llama3)"
        read -p "VLLM_MODEL [meta-llama/Llama-2-7b-chat-hf]: " vllm_model
        vllm_model=${vllm_model:-meta-llama/Llama-2-7b-chat-hf}
    else
        deploy_mode="cpu"
        log_info "Selected CPU-only Docker mode (detecting architecture: $ARCH)."
        
        # Prompt for model name
        echo ""
        echo -e "${YELLOW}vLLM Model${NC} (default: meta-llama/Llama-2-7b-chat-hf)"
        read -p "VLLM_MODEL [meta-llama/Llama-2-7b-chat-hf]: " vllm_model
        vllm_model=${vllm_model:-meta-llama/Llama-2-7b-chat-hf}
    fi
    
    # JWT Secret
    echo ""
    echo -e "${YELLOW}JWT Secret${NC} (for authentication - will generate random if empty)"
    read -s -p "JWT_SECRET (press enter for random): " jwt_secret
    echo ""
    
    if [ -z "$jwt_secret" ]; then
        jwt_secret=$(openssl rand -hex 32 2>/dev/null || date +%s | sha256sum | base64 | head -c 64)
        log_info "Generated random JWT secret"
    fi
    
    # Create .env file
    cat > "$ENV_FILE" << EOF
# Hugging Face Token (required for model downloads)
HF_TOKEN=$hf_token

# Deployment Mode (cpu, gpu, or external)
DEPLOY_MODE=$deploy_mode

# vLLM Image Configuration
VLLM_IMAGE=$vllm_image

# LLM Base URL
VLLM_URL=$vllm_url

# vLLM Model Configuration
VLLM_MODEL=$vllm_model

# vLLM dtype parameter
VLLM_DTYPE=$vllm_dtype

# vLLM max model length
VLLM_MAX_MODEL_LEN=$vllm_max_model_len

# JWT Secret (generate a random string for production)
JWT_SECRET=$jwt_secret
EOF
    
    # Update COMPOSE_CMD immediately
    DEPLOY_MODE=$deploy_mode
    if [ "$DEPLOY_MODE" = "gpu" ]; then
        COMPOSE_CMD="docker-compose --profile vllm -f docker-compose.yml -f docker-compose.gpu.yml"
    elif [ "$DEPLOY_MODE" = "external" ]; then
        COMPOSE_CMD="docker-compose -f docker-compose.yml -f docker-compose.external.yml"
    else
        COMPOSE_CMD="docker-compose --profile vllm"
    fi

    log_success ".env file created successfully!"
}

# Create required directories
create_directories() {
    log_info "Creating required directories..."
    
    mkdir -p "$ENTERPRISE_DIR/uploads"
    mkdir -p "$ENTERPRISE_DIR/data"
    mkdir -p "$ENTERPRISE_DIR/nginx"
    
    log_success "Directories created!"
}

# Start services
start_services() {
    log_info "Building and starting services..."
    log_info "This may take several minutes on first run..."
    echo ""
    
    cd "$ENTERPRISE_DIR"
    
    # Pull latest images
    log_info "Pulling Docker images..."
    $COMPOSE_CMD pull
    
    # Build and start services
    log_info "Building custom images and starting services..."
    $COMPOSE_CMD up -d --build
    
    log_success "Services started!"
}

# Wait for services to be healthy
wait_for_services() {
    log_info "Waiting for services to be ready..."
    
    local max_attempts=30
    local attempt=1
    
    # Wait for PostgreSQL
    log_info "Checking PostgreSQL..."
    while [ $attempt -le $max_attempts ]; do
        if $COMPOSE_CMD exec -T postgres pg_isready -U raguser -d ragdb >/dev/null 2>&1; then
            log_success "PostgreSQL is ready!"
            break
        fi
        echo -n "."
        sleep 2
        attempt=$((attempt + 1))
    done
    
    if [ $attempt -gt $max_attempts ]; then
        log_error "PostgreSQL failed to start within expected time"
        log_info "Check logs with: $COMPOSE_CMD logs postgres"
        exit 1
    fi
    
    # Wait for backend
    attempt=1
    log_info "Checking Backend API..."
    while [ $attempt -le $max_attempts ]; do
        if curl -s http://localhost:8000/health >/dev/null 2>&1; then
            log_success "Backend API is ready!"
            break
        fi
        echo -n "."
        sleep 2
        attempt=$((attempt + 1))
    done
    
    if [ $attempt -gt $max_attempts ]; then
        log_error "Backend failed to start within expected time"
        log_info "Check logs with: $COMPOSE_CMD logs backend"
        exit 1
    fi
    
    # Wait for Weaviate
    attempt=1
    log_info "Checking Weaviate..."
    while [ $attempt -le $max_attempts ]; do
        if curl -s http://localhost:8085/v1/.well-known/ready >/dev/null 2>&1; then
            log_success "Weaviate is ready!"
            break
        fi
        echo -n "."
        sleep 2
        attempt=$((attempt + 1))
    done
    
    echo ""
    log_success "All services are up and running!"
}

# Create admin user
create_admin_user() {
    echo ""
    log_info "Create Admin User"
    echo "=================="
    
    read -p "Admin Email: " admin_email
    while [ -z "$admin_email" ]; do
        log_error "Email is required"
        read -p "Admin Email: " admin_email
    done
    
    read -s -p "Admin Password: " admin_password
    echo ""
    while [ -z "$admin_password" ]; do
        log_error "Password is required"
        read -s -p "Admin Password: " admin_password
        echo ""
    done
    
    read -p "Full Name: " full_name
    
    log_info "Creating admin user..."
    
    response=$(curl -s -X POST http://localhost:8000/auth/register \
        -H "Content-Type: application/json" \
        -d "{\"email\": \"$admin_email\", \"password\": \"$admin_password\", \"full_name\": \"$full_name\"}" 2>&1)
    
    if echo "$response" | grep -q "id"; then
        log_success "Admin user created successfully!"
    else
        log_warning "User creation response: $response"
    fi
}

# Display access information
show_access_info() {
    local ip_address
    if command_exists ipconfig; then
        # macOS compatibility fallback
        ip_address=$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo "localhost")
    else
        # Linux compatibility fallback
        ip_address=$(hostname -I 2>/dev/null | awk '{print $1}' || echo "localhost")
    fi
    
    echo ""
    echo "╔══════════════════════════════════════════════════════════════╗"
    echo "║              Enterprise RAG System is Ready!                   ║"
    echo "╚══════════════════════════════════════════════════════════════╝"
    echo ""
    echo -e "${GREEN}Access URLs:${NC}"
    echo "  Frontend:    http://localhost:3000"
    echo "  API Docs:    http://localhost:8000/docs"
    echo "  API Base:    http://localhost:8000"
    echo ""
    echo -e "${GREEN}Network Access:${NC}"
    echo "  Frontend:    http://$ip_address:3000"
    echo "  API:         http://$ip_address:8000"
    echo ""
    echo -e "${YELLOW}Useful Commands:${NC}"
    echo "  View logs:   docker-compose logs -f"
    echo "  Stop:        docker-compose down"
    echo "  Restart:     docker-compose restart"
    echo "  Status:      docker-compose ps"
    echo ""
    echo -e "${BLUE}Default Configuration:${NC}"
    echo "  PostgreSQL:  localhost:5432 (raguser/ragpassword)"
    echo "  Redis:       localhost:6379"
    echo "  Weaviate:    localhost:8085"
    echo ""
    echo "═══════════════════════════════════════════════════════════════"
}

# Show troubleshooting info
show_troubleshooting() {
    echo ""
    echo "╔══════════════════════════════════════════════════════════════╗"
    echo "║                  Troubleshooting                             ║"
    echo "╚══════════════════════════════════════════════════════════════╝"
    echo ""
    echo "If services fail to start:"
    echo "  1. Check logs: docker-compose logs [service_name]"
    echo "  2. Restart: docker-compose restart"
    echo "  3. Reset: docker-compose down -v && ./setup_enterprise_rag.sh"
    echo ""
    echo "Common issues:"
    echo "  - Port conflicts: Edit docker-compose.yml to change ports"
    echo "  - GPU not available: vLLM will use CPU (slower)"
    echo "  - Memory issues: Ensure 16GB+ RAM available"
    echo ""
    echo "═══════════════════════════════════════════════════════════════"
}

# Main installation flow
main() {
    echo ""
    echo "╔══════════════════════════════════════════════════════════════╗"
    echo "║       Enterprise RAG System - Setup Script                 ║"
    echo "╚══════════════════════════════════════════════════════════════╝"
    echo ""
    
    # Check if we're in the right directory
    if [ ! -f "$COMPOSE_FILE" ]; then
        log_error "docker-compose.yml not found in current directory"
        log_info "Please run this script from the enterprise directory"
        exit 1
    fi
    
    # Run setup steps
    check_prerequisites
    setup_environment
    create_directories
    start_services
    wait_for_services
    create_admin_user
    show_access_info
    show_troubleshooting
    
    log_success "Setup complete! Enjoy your Enterprise RAG System!"
}

# Handle command line arguments
case "${1:-}" in
    --help|-h)
        echo "Enterprise RAG System Setup Script"
        echo ""
        echo "Usage: $0 [OPTION]"
        echo ""
        echo "Options:"
        echo "  --help, -h      Show this help message"
        echo "  --stop          Stop all services"
        echo "  --restart       Restart all services"
        echo "  --logs          Show logs from all services"
        echo "  --status        Show service status"
        echo "  --reset         Stop and remove all data (WARNING: Destructive)"
        echo ""
        echo "Without options, runs full setup"
        exit 0
        ;;
    --stop)
        log_info "Stopping services..."
        cd "$ENTERPRISE_DIR" && $COMPOSE_CMD down
        log_success "Services stopped"
        exit 0
        ;;
    --restart)
        log_info "Restarting services..."
        cd "$ENTERPRISE_DIR" && $COMPOSE_CMD restart
        log_success "Services restarted"
        exit 0
        ;;
    --logs)
        cd "$ENTERPRISE_DIR" && $COMPOSE_CMD logs -f
        exit 0
        ;;
    --status)
        cd "$ENTERPRISE_DIR" && $COMPOSE_CMD ps
        exit 0
        ;;
    --reset)
        log_warning "This will delete all data including:"
        log_warning "  - All uploaded documents"
        log_warning "  - All chat history"
        log_warning "  - All user accounts"
        log_warning "  - Vector database contents"
        echo ""
        read -p "Are you sure? Type 'yes' to confirm: " confirm
        if [ "$confirm" = "yes" ]; then
            log_info "Removing all data..."
            cd "$ENTERPRISE_DIR" && $COMPOSE_CMD down -v
            rm -f "$ENV_FILE"
            log_success "All data removed. Run setup again to start fresh."
        else
            log_info "Reset cancelled"
        fi
        exit 0
        ;;
esac

# Run main setup
main
