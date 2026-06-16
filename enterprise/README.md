# Enterprise RAG System (AI @ AAI)

A production-ready, privacy-focused, sovereign Retrieval-Augmented Generation (RAG) platform built with open-source components for the **Airports Authority of India (AAI)**. It enables secure search, synthesis, and interaction with internal aviation circulars, guidelines, policy manuals, and standard operating procedures (SOPs) on-premise without external API dependency.

---

## 1. System Overview

### Core Capabilities
* **Intelligent Chat Assistant**: Live streaming RAG interface citing exact page numbers and metadata sources.
* **Semantic Routing & Thinking Mode**: Automatically detects complex queries and routes them to a Chain-of-Thought (CoT) reasoning model inside `<think>` tags.
* **High-Fidelity Document Processing**: Asynchronous pipeline using Celery and Redis to perform digital text extraction, EasyOCR text detection, and Table Transformer layout/table structures parsing.
* **OCR Ablation Lab**: Comparative benchmarking interface to evaluate EasyOCR, Table Transformer, Nougat (LaTeX Math), and Surya (OCR Layout) side-by-side on any document page.
* **Admin CMS Features**: Built-in landing page editor enabling authorized administrators to update corporate content dynamically.

---

## 2. Technology Stack & Ports

### Component Stack
* **Frontend**: React (18.2), TypeScript (5.3), TailwindCSS (3.3), Axios, React Markdown, React Router DOM.
* **Backend**: FastAPI (0.109), Uvicorn, SQLAlchemy (2.0) ORM.
* **AI/ML Processing**: sentence-transformers (all-MiniLM-L6-v2), transformers (Table Transformer, Nougat), EasyOCR, PyMuPDF, PyTorch.
* **Inference Server**: vLLM (`vllm/vllm-openai`) with OpenAI-compatible API, or local Ollama.
* **Databases & Queues**: Weaviate (1.24) Vector DB, PostgreSQL (15) Relational DB, Redis (7) Message Broker/Backend.
* **Load Balancer**: Nginx.

### Port Mapping
| Service | Internal Port | External Port | Protocol | Purpose |
|---|---|---|---|---|
| **Nginx (Load Balancer)** | 80 | 80 | HTTP | Entry point (Routes `/api/` to backend, `/` to frontend) |
| **React Frontend** | 80 | 3001 | HTTP | User Interface (Docker container) |
| **FastAPI Backend** | 8000 | 8000 | HTTP | Backend API server |
| **vLLM / Ollama** | 8000 | 8001 | HTTP | LLM Inference API |
| **Weaviate DB** | 8080 | 8085 | HTTP | Vector Database (Embeddings) |
| **PostgreSQL DB** | 5432 | 5432 | TCP | Relational Database (Metadata / Chat history) |
| **Redis** | 6379 | 6379 | TCP | Celery Broker / Cache |

---

## 3. Directory Structure

```
enterprise/
├── docker-compose.yml            # Main Docker Compose configuration
├── docker-compose.gpu.yml        # NVIDIA GPU override (native vLLM)
├── docker-compose.external.yml   # External LLM override (uses Ollama on host)
├── setup_enterprise_rag.sh       # Automated installation helper script (Linux/macOS)
├── setup_enterprise_rag.bat      # Automated setup/installation script (Windows)
├── upload_circulars.py           # CLI bulk-uploader for AAI circular dataset
├── .env                          # Current active environment variables
├── .env.example                  # Environment configuration template
├── uploads/                      # Shared PDF upload storage directory
├── data/                         # Persistent datasets
├── nginx/
│   └── nginx.conf                # Nginx reverse proxy configuration
├── backend/                      # FastAPI REST service & database models
│   ├── main.py                   # API routes and router handlers
│   ├── database.py               # SQL database configuration & schemas
│   ├── auth.py                   # JWT security & user dependencies
│   ├── config.py                 # Pydantic Settings
│   ├── celery_app.py             # Celery worker application configuration
│   ├── services/                 # Business logic modules (LLM, Weaviate, Router, OCR)
│   └── tasks/
│       └── pdf_processor.py      # Celery asynchronous PDF processing worker
└── frontend/                     # React web application code
    ├── nginx.conf                # In-container Nginx SPA configuration
    ├── package.json              # NPM dependencies
    └── src/                      # React pages, contexts, components
```

---

## 4. Key Workflows

### A. Document Ingestion Workflow
1. **Upload**: User drops a PDF into the Document Library UI.
2. **API Receipt**: Backend saves the file in the shared `uploads/` volume and inserts a `Document` record with status `"pending"`.
3. **Queue Task**: Celery task `process_pdf_task` is dispatched to the Redis queue.
4. **Extraction**: The worker reads the PDF page-by-page. If the page is digital text, it is extracted directly. Scanned pages trigger EasyOCR and layout/table transformer models.
5. **Embedding & Indexing**: Text blocks are chunked, embedded via `SentenceTransformer`, and indexed deterministically (UUID5) in Weaviate. The document status shifts to `"completed"`.

```mermaid
graph LR
    PDF[PDF File] --> API[FastAPI Upload]
    API --> FS[Upload Directory]
    API --> Queue[Redis Queue]
    Queue --> Worker[Celery Worker]
    Worker --> Extraction[Digital Text / OCR / Tables]
    Extraction --> Embed[SentenceTransformers]
    Embed --> Weaviate[(Weaviate Vector DB)]
```

### B. Chat & Intent Routing Workflow
1. **Query**: User posts a message in the scoped chat UI.
2. **Intent Detection**: The `SemanticRoutingService` embeds the query and calculates cosine similarity against complex vs. simple reference utterances.
3. **Decide Mode**:
   - **Simple**: Fetches related document chunks from Weaviate and passes them to the LLM for a fast response.
   - **Thinking (Reasoning)**: Formulates a Chain-of-Thought reasoning prompt. The LLM streams the reasoning thoughts inside `<think>...</think>` tags which the React UI displays in a dedicated collapsible container before rendering the final response.

---

## 5. Prerequisites

Before running the application, make sure the following are installed:
* **Docker & Docker Compose**: Ensure Docker Desktop is installed and running on Windows.
* **WSL2 (Windows Subsystem for Linux)**: Required by Docker Desktop on Windows.
* **PowerShell**: Administrator privileges are required to run setup actions and change execution policies.
* **Python 3.10+ & Node.js 18+** *(Only required for local development outside Docker)*.

---

## 6. Environment Configuration (`.env`)

Copy the template `.env.example` into a new `.env` file in the root directory:
```powershell
Copy-Item .env.example .env
```
Ensure the following variables are correctly defined:
* `HF_TOKEN`: Your Hugging Face user access token (Required for downloading layout models and Hugging Face weights).
* `DEPLOY_MODE`: Select `external` (for local Ollama) or `gpu` (for self-hosted GPU-native vLLM).
* `VLLM_URL`: Endpoint of the inference engine (e.g. `http://host.docker.internal:11434/v1` for local Ollama, or `http://vllm:8000/v1` for Docker).
* `VLLM_MODEL`: LLM name (e.g., `llama3.2` for Ollama, or a specific Hugging Face model).
* `JWT_SECRET`: Random hash key for authentication tokens.

---

## 7. Automated Installation & Setup Scripts

We provide automated setup scripts for both Windows (`setup_enterprise_rag.bat`) and Linux/macOS (`setup_enterprise_rag.sh`) to streamline prerequisite checking, configuration setup, docker orchestration, health monitoring, and admin user creation.

---

### A. Linux & macOS Installation (`setup_enterprise_rag.sh`)

For Linux, WSL2, or macOS hosts, use the interactive bash script.

#### Prerequisites for a New System (macOS / Linux)
1. **Docker Desktop**: Install [Docker Desktop for Mac](https://docs.docker.com/desktop/install/mac-install/) (supports Apple Silicon M1/M2/M3 or Intel). Ensure the Docker daemon is running.
2. **Node.js & npm (v18+)**: Required on the host machine to build the React application bundles before containerization. You can check if they are installed via:
   ```bash
   node -v
   npm -v
   ```
   *(If not installed, run `brew install node` using Homebrew or download it from the official [Node.js site](https://nodejs.org/)).*
3. **User Permissions (Linux only)**: Make sure your user belongs to the `docker` group (e.g., `sudo usermod -aG docker $USER`). On macOS, this is handled automatically by Docker Desktop.

#### Mandatory Frontend Build Step (Required for macOS / New Systems)
Since the compiled React production assets (JavaScript and CSS bundles) are excluded from the git repository via `.gitignore`, you **must compile them locally** on your host machine before building the Docker containers:

1. Open your terminal and navigate to the frontend directory:
   ```bash
   cd "/path/to/enterprise/frontend"
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Generate the build folder:
   ```bash
   npm run build
   ```

#### Usage
1. Navigate back to the `enterprise` root directory:
   ```bash
   cd "/path/to/enterprise"
   ```
2. Grant execute permissions to the script:
   ```bash
   chmod +x setup_enterprise_rag.sh
   ```
3. Run the interactive setup:
   ```bash
   ./setup_enterprise_rag.sh
   ```

#### CLI Administration Options
The script also functions as a lifecycle manager for the application:
* **Stop Services**: `./setup_enterprise_rag.sh --stop`
* **Restart Services**: `./setup_enterprise_rag.sh --restart`
* **View Service Logs**: `./setup_enterprise_rag.sh --logs`
* **Check Container Status**: `./setup_enterprise_rag.sh --status`
* **Reset Database & Config (Destructive)**: `./setup_enterprise_rag.sh --reset`

#### Script Execution Steps:
1. **Prerequisite Checks**: Verifies Docker, Docker Compose, and that the Docker daemon is running.
2. **Environment Configuration**: Prompts for `HF_TOKEN`, hardware choice, and automatically generates a secure random `JWT_SECRET`.
3. **Architecture Detection (for CPU Mode)**: Auto-detects system architecture (`arm64`/`aarch64` vs `x86_64`) to configure the correct Docker image tags (`vllm/vllm-openai-cpu:latest-arm64` or `vllm/vllm-openai-cpu:latest-x86_64`).
4. **Hardware Profile Resolution**: Maps selected deployment mode (CPU, GPU, or External Ollama/LM Studio) to appropriate Docker Compose override files.
5. **Orchestration**: Pulls the required images, builds the custom frontend/backend microservices, and starts them detached.
6. **Health Monitoring**: Polls the health endpoints for PostgreSQL, Backend API (`http://localhost:8000/health`), and Weaviate (`http://localhost:8085/v1/.well-known/ready`) to ensure they are fully ready.
7. **Admin Creation**: Prompts for credentials to register the initial Admin user via a backend API callback.

---

### B. Windows Installation (`setup_enterprise_rag.bat`)

For native Windows host environments, use the interactive Command Prompt/PowerShell batch file.

#### Prerequisites for a New System
1. **Docker Desktop**: Install [Docker Desktop for Windows](https://docs.docker.com/desktop/install/windows-install/) and ensure the WSL2 backend is enabled. Start Docker Desktop and verify it is running.
2. **PowerShell Script Execution Policy**: The setup batch file uses PowerShell internally to generate a random `JWT_SECRET` and check API health. If you are on a new Windows installation, PowerShell script execution is disabled by default. 
   To enable it, open **PowerShell as Administrator** and run:
   ```powershell
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope LocalMachine
   ```
   *Note: If you do not have administrator rights, you can allow execution for your current user scope instead:*
   ```powershell
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   ```

#### Usage
1. Open **Command Prompt (cmd)** or **PowerShell** and navigate to the project directory:
   ```powershell
   cd "C:\Users\Prateek\Desktop\AAI\AAI-RAG-VLLMTEST-BRANCH-vllmtest\enterprise"
   ```
2. Run the batch file:
   ```powershell
   .\setup_enterprise_rag.bat
   ```
   *(Alternatively, you can double-click the `setup_enterprise_rag.bat` file in File Explorer).*

#### Script Execution Steps:
1. **Prerequisite Verification**: Checks for Docker CLI, running Docker daemon, local Python (for local dev warning), Node.js (for local dev warning), and local Ollama (for external mode helper).
2. **Fresh Start / Clean Prompt**: If existing configuration (`.env`), database volumes, or dependency directories (`venv`, `node_modules`, `uploads/`) are detected, it prompts to delete them for a clean install.
3. **Environment Setup**: Prompts for the `HF_TOKEN`, selects the Hardware Deployment mode, and generates a `.env` file using PowerShell to generate a secure random GUID for the `JWT_SECRET`.
4. **Hardware profiles & Orchestration**: Configures correct Docker compose files (`docker-compose.yml`, `docker-compose.gpu.yml`, or `docker-compose.external.yml`) and starts services (`docker compose up -d --build`).
5. **Healthcheck Loop**: Polls the FastAPI health endpoint using PowerShell `Invoke-RestMethod` until it reports `healthy`.
6. **Admin Creation**: Prompts for Admin details and automatically provisions the user account via PowerShell REST invocation to the backend.

---

## 8. Service Lifecycle (Docker Compose)

Open **PowerShell** and navigate to the project directory:

### Start Services (Recommended: External Ollama Mode)
Disables internal heavy GPU vLLM container and routes requests to Ollama running on your Windows host:
```powershell
docker compose -f docker-compose.yml -f docker-compose.external.yml up --build -d
```

### Start Services (GPU/vLLM Mode)
Enables native vLLM container orchestration on local NVIDIA GPUs:
```powershell
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up --build -d
```

### Inspect Container States
```powershell
docker compose ps
```

### Check Logs
* **All logs**:
  ```powershell
  docker compose logs -f
  ```
* **Specific container logs**:
  ```powershell
  docker compose logs -f backend
  docker compose logs -f celery-worker
  docker compose logs -f frontend
  ```

### Stop Services
```powershell
docker compose down
```

### Reset / Clean Database (Fresh Start)
Stops and deletes all persistent volumes (PostgreSQL data, Redis caches, Weaviate vector classes, and uploaded files):
```powershell
docker compose down -v
Remove-Item -Recurse -Force ./uploads/*
```

---

## 9. Local Development Guide (PowerShell)

To run the frontend and backend natively on your Windows host instead of inside Docker:

### Prerequisites: Set Execution Policy
If script execution is disabled on your machine, run the following in an Administrator PowerShell terminal:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process
```

### A. Run Backend Locally
1. **Navigate to the Backend directory**:
   ```powershell
   cd backend
   ```
2. **Create and Activate a Virtual Environment**:
   ```powershell
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   ```
3. **Install Dependencies**:
   ```powershell
   pip install -r requirements.txt
   ```
4. **Set Local Environment Variables (PowerShell)**:
   ```powershell
   $env:DATABASE_URL="postgresql://raguser:ragpassword@localhost:5432/ragdb"
   $env:WEAVIATE_URL="http://localhost:8085"
   $env:REDIS_URL="redis://localhost:6379/0"
   $env:CELERY_BROKER_URL="redis://localhost:6379/0"
   $env:CELERY_RESULT_BACKEND="redis://localhost:6379/0"
   $env:VLLM_URL="http://localhost:11434/v1" # Target your local Ollama port
   $env:VLLM_MODEL="llama3.2"
   $env:JWT_SECRET="51dfe82cbaa3cb04686753b2cb4a2d09280c99758d3ffcf3a8e0d5559a0c4f7d"
   ```
5. **Start FastAPI Uvicorn Server**:
   ```powershell
   uvicorn main:app --reload --port 8000
   ```
6. **Start Celery Worker locally** (in a separate activated PowerShell tab):
   ```powershell
   celery -A celery_app worker --loglevel=info --queues=pdf_processing --concurrency=1
   ```

### B. Run Frontend Locally
1. **Navigate to the Frontend directory**:
   ```powershell
   cd ../frontend
   ```
2. **Install node packages**:
   ```powershell
   npm install
   ```
3. **Start React Development Server**:
   ```powershell
   npm start
   ```
   *Note: React will run on [http://localhost:3002](http://localhost:3002). Axios requests will proxy through the dev server or point to `/api`.*

---

## 10. Bulk Document Ingestion CLI

You can bulk ingest the AAI circular data by running the utility script. This script automatically registers/logs in as an admin user, downloads the PDFs from their remote URLs, and uploads them to the RAG document repository:

```powershell
# Ingest 5 documents for testing
python upload_circulars.py --base-url http://localhost:3001/api --limit 5

# Ingest all records
python upload_circulars.py --base-url http://localhost:3001/api
```

---

## 11. Core API Summary

### Authentication
* `POST /auth/register` - Registers a new user.
* `POST /auth/login` - Returns JWT access token.
* `GET /auth/me` - Details of current authenticated user.

### Document Management
* `POST /documents/upload` - Uploads a PDF with Layout/Table transformer configuration.
* `GET /documents` - Lists metadata of all uploaded documents.
* `GET /documents/{id}/status` - Check Celery ingestion task progress (0-100%).
* `GET /documents/{id}/extracted-text` - Returns parsed text blocks and tables.
* `DELETE /documents/{id}` - Deletes the document metadata, local file, and Weaviate embeddings.

### Conversational Chat
* `POST /chat` - Standard RAG chat assistant endpoint. Streams output tokens.
* `GET /conversations` - Gets list of conversations scoped to the active tenant.
* `GET /conversations/{id}` - Returns historical message transcript of the conversation.
