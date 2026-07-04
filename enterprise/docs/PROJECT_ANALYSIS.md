# PROJECT_ANALYSIS.md — Enterprise RAG System (AAI)

> **Generated:** 2026-06-09 | **Branch:** `vllmtest` | **Analyst:** Principal Software Architect / Senior Technical Analyst
> **Scope:** Exhaustive, evidence-based analysis of every file and component. No assumptions; only observable facts.

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Project Overview](#2-project-overview)
3. [Business Problem & Solution](#3-business-problem--solution)
4. [Technology Stack](#4-technology-stack)
5. [Repository Structure Analysis](#5-repository-structure-analysis)
6. [Architecture Overview](#6-architecture-overview)
7. [Frontend Analysis](#7-frontend-analysis)
8. [Backend Analysis](#8-backend-analysis)
9. [Database Analysis](#9-database-analysis)
10. [API Analysis](#10-api-analysis)
11. [Authentication & Authorization Analysis](#11-authentication--authorization-analysis)
12. [Workflow Analysis](#12-workflow-analysis)
13. [Data Flow Analysis](#13-data-flow-analysis)
14. [Infrastructure Analysis](#14-infrastructure-analysis)
15. [Security Analysis](#15-security-analysis)
16. [Performance Analysis](#16-performance-analysis)
17. [Dependency Analysis](#17-dependency-analysis)
18. [Code Quality Assessment](#18-code-quality-assessment)
19. [Scalability Assessment](#19-scalability-assessment)
20. [User Role Analysis](#20-user-role-analysis)
21. [Risk Assessment](#21-risk-assessment)
22. [AI/ML Analysis](#22-aiml-analysis)
23. [Architecture Diagrams](#23-architecture-diagrams)
24. [Sequence Diagrams](#24-sequence-diagrams)
25. [Component Interaction Diagrams](#25-component-interaction-diagrams)
26. [SWOT Analysis](#26-swot-analysis)
27. [Project Strengths](#27-project-strengths)
28. [Project Weaknesses](#28-project-weaknesses)
29. [Improvement Opportunities (Documentation Only)](#29-improvement-opportunities-documentation-only)
30. [Final Technical Evaluation](#30-final-technical-evaluation)

---

## 1. Executive Summary

The **Enterprise RAG System** (branded internally as **AI @ AAI**) is a production-ready, sovereign, privacy-first Retrieval-Augmented Generation (RAG) platform purpose-built for the **Airports Authority of India (AAI)**. It enables AAI personnel to securely search, analyze, and interact with large repositories of aviation circulars, manuals, policy documents, and standard operating procedures (SOPs) using state-of-the-art open-source AI — all running entirely on-premise with no external API calls.

**Key capabilities at a glance:**

| Capability | Implementation |
|---|---|
| Intelligent Document Q&A | Semantic RAG pipeline with vLLM streaming |
| Multi-model OCR with Ablation | EasyOCR + Table Transformer + Nougat + Surya |
| Thinking Mode (Chain of Thought) | Semantic Routing → `<think>` tag-based CoT |
| Asynchronous Document Processing | Celery + Redis task queue |
| Sovereign AI (No external APIs) | Self-hosted vLLM, Weaviate, all HuggingFace models |
| Multi-tenant Ready | User-scoped documents and conversations |
| Real-time Streaming | Server-Sent Events / StreamingResponse |
| OCR Ablation Lab | Side-by-side model comparison for research |
| Admin Content Management | Landing page editor for admin users |

---

## 2. Project Overview

| Attribute | Value |
|---|---|
| **Project Name** | Enterprise RAG System / AI @ AAI |
| **Repository Branch** | `vllmtest` |
| **Version** | 1.0.0 |
| **Organization** | Airports Authority of India (AAI) |
| **Architecture Style** | Microservices (Docker Compose orchestration) |
| **Primary Language** | Python (backend), TypeScript/React (frontend) |
| **License** | MIT |
| **Primary Entry Points** | `http://localhost:3000` (UI), `http://localhost:8000` (API), `http://localhost:80` (Nginx proxy) |

### Core Application Pages

| Page | Route | Access |
|---|---|---|
| Landing / Mission | `/` | Public |
| Login | `/login` | Public |
| Register | `/register` | Public |
| Chat Assistant | `/chat`, `/chat/:conversationId` | Authenticated |
| Document Library | `/documents` | Authenticated |
| OCR Ablation Lab | `/ocr-ablation` | Authenticated |

---

## 3. Business Problem & Solution

### Problem Statement

The Airports Authority of India manages thousands of aviation regulatory documents — circulars, SOPs, flight operation manuals, safety guidelines — spread across multiple formats and filing systems. Personnel must manually search these documents to find answers, leading to:

- Slow information retrieval
- Risk of misinterpreting regulations
- Inability to synthesize cross-document insights
- Dependence on external AI services that raise data sovereignty concerns

### Solution

A fully self-hosted, enterprise RAG platform that:

1. **Ingests** PDF documents through multimodal OCR
2. **Indexes** content in a vector database for semantic search
3. **Serves** an intelligent chat assistant that cites exact source pages
4. **Routes** complex queries to a "Thinking Mode" for chain-of-thought reasoning
5. **Benchmarks** OCR model performance through a comparative ablation interface

### Core Value Proposition

- **Zero data exfiltration** — all inference stays within the organization's infrastructure
- **Multi-model OCR** — handles both digital PDFs and scanned/image-based documents
- **Source-attributed answers** — every response cites specific document pages
- **Research-grade ablation tooling** — enables AI teams to compare and improve OCR pipelines

---

## 4. Technology Stack

### Frontend

| Technology | Version | Purpose |
|---|---|---|
| React | 18.2.0 | UI framework |
| TypeScript | 5.3.3 | Type-safe JavaScript |
| TailwindCSS | 3.3.6 | Utility-first styling |
| React Router DOM | 6.20.1 | Client-side routing |
| Axios | 1.6.2 | HTTP client (API calls) |
| React Markdown | 9.0.1 | Markdown rendering for AI responses |
| React Hot Toast | 2.4.1 | Toast notifications |
| HeroIcons React | 2.0.18 | Icon library |
| date-fns | 3.0.0 | Date formatting |
| react-scripts | 5.0.1 | CRA build toolchain |

### Backend

| Technology | Version | Purpose |
|---|---|---|
| Python | 3.10 | Runtime |
| FastAPI | 0.109.0 | Async REST API framework |
| Uvicorn | 0.27.0 | ASGI server (4 workers in production) |
| SQLAlchemy | 2.0.25 | ORM for PostgreSQL |
| Pydantic | 2.5.3 | Data validation / request models |
| Pydantic-Settings | 2.1.0 | Type-safe configuration from `.env` |
| python-jose | 3.3.0 | JWT token creation and verification |
| bcrypt | 4.1.2 | Password hashing |
| Celery | 5.3.6 | Distributed task queue |
| openai | 1.10.0 | OpenAI-compatible client for vLLM |
| httpx | 0.26.0 | Async HTTP client (Ollama pull) |

### AI / ML Stack

| Technology | Version | Purpose |
|---|---|---|
| sentence-transformers | 2.2.2 | Text embeddings for retrieval |
| transformers | 4.37.0 | HuggingFace models (Table Transformer, Nougat) |
| EasyOCR | 1.7.0 | Optical Character Recognition |
| PyMuPDF (fitz) | 1.23.8 | PDF rendering and digital text extraction |
| pdf2image | 1.17.0 | PDF-to-image conversion |
| Pillow | 10.2.0 | Image manipulation |
| NumPy | 1.26.3 | Numerical operations |
| torch | 2.1.2 | Deep learning runtime |
| timm | 0.9.12 | Vision model support (Table Transformer) |
| beautifulsoup4 | 4.12.3 | HTML parsing (Surya output) |
| surya-ocr | Optional | Layout-aware OCR (must install manually) |

### Inference

| Technology | Purpose |
|---|---|
| vLLM (`vllm/vllm-openai`) | High-throughput LLM serving (OpenAI-compatible API) |
| Ollama (external, optional) | Alternative local LLM backend |

### Databases & Storage

| Technology | Version | Purpose |
|---|---|---|
| PostgreSQL | 15-alpine | Relational data (users, docs, chats, tasks) |
| Weaviate | 1.24.0 | Vector database for document embeddings |
| Redis | 7-alpine | Celery broker + task result backend |
| Local Filesystem | — | Uploaded PDFs + OCR output logs |

### Infrastructure

| Technology | Purpose |
|---|---|
| Docker + Docker Compose | Service orchestration |
| Nginx | Reverse proxy, API prefix routing, streaming support |
| HuggingFace Hub | Model downloads (token-gated) |

---

## 5. Repository Structure Analysis

```
enterprise/
├── .env                          # Active environment config (HF_TOKEN, JWT_SECRET, vLLM model)
├── .env.example                  # Template for environment variables
├── README.md                     # Quick-start guide with component table
├── WORKFLOW.md                   # Detailed workflow documentation with Mermaid diagrams
├── docker-compose.yml            # Main orchestration (8 services)
├── docker-compose.gpu.yml        # Override: enables NVIDIA GPU for vLLM
├── docker-compose.external.yml   # Override: disables vLLM (use host Ollama)
├── setup_enterprise_rag.sh       # Automated setup shell script
├── upload_circulars.py           # CLI tool to bulk-upload AAI circulars from JSON
│
├── backend/
│   ├── Dockerfile                # Backend API image (python:3.10-slim, 4 uvicorn workers)
│   ├── Dockerfile.worker         # Celery worker image (same base, different CMD)
│   ├── requirements.txt          # 33 Python dependencies (pinned versions)
│   ├── .dockerignore             # Excludes __pycache__, *.pyc etc.
│   ├── main.py                   # FastAPI app + ALL 30+ route handlers (1288 lines)
│   ├── config.py                 # Pydantic Settings: all env vars with defaults
│   ├── database.py               # SQLAlchemy models + engine + session factory
│   ├── auth.py                   # JWT auth: bcrypt verify, token create/decode, deps
│   ├── models.py                 # Pydantic request/response schemas (111 lines)
│   ├── celery_app.py             # Celery app factory + task routing config
│   ├── reset_weaviate_schema.py  # Utility to wipe and re-create Weaviate schema
│   ├── test_routing.py           # Unit test for semantic routing classification
│   ├── services/
│   │   ├── llm_service.py        # LLMService: OpenAI-compat streaming + Ollama pull
│   │   ├── weaviate_service.py   # WeaviateService: embed, store, search, delete chunks
│   │   ├── routing_service.py    # SemanticRoutingService: cosine-sim thinking mode router
│   │   └── ocr_ablation.py       # OCR model lazy-loaders: EasyOCR, Table Transformer, Nougat, Surya
│   └── tasks/
│       └── pdf_processor.py      # Celery task: PDF OCR -> chunk -> embed -> Weaviate (574 lines)
│
├── frontend/
│   ├── Dockerfile                # Frontend image (Node build -> Nginx serve)
│   ├── nginx.conf                # In-container Nginx for SPA serving
│   ├── package.json              # npm dependencies
│   ├── tsconfig.json             # TypeScript configuration
│   ├── tailwind.config.js        # Tailwind theme extensions
│   ├── postcss.config.js         # PostCSS plugin config
│   └── src/
│       ├── index.tsx             # React DOM root mount
│       ├── index.css             # Global styles (23KB, Tailwind + custom)
│       ├── App.tsx               # Router + AuthProvider wrapper
│       ├── react-app-env.d.ts    # CRA type declarations
│       ├── api/
│       │   └── client.ts         # Axios instance + auth interceptors + all API modules
│       ├── context/
│       │   └── AuthContext.tsx   # Global auth state (user, token, login, logout)
│       ├── components/
│       │   └── Layout.tsx        # Shell with sidebar nav, dark mode, admin controls
│       └── pages/
│           ├── Landing.tsx       # Mission page with editable content (admin) — 50KB
│           ├── Chat.tsx          # Chat interface with streaming, thinking mode — 33KB
│           ├── Documents.tsx     # Document library with upload/status/delete — 21KB
│           ├── OcrAblation.tsx   # OCR model comparison lab — 39KB
│           ├── Login.tsx         # Login form with JWT handling
│           └── Register.tsx      # Registration form
│
├── nginx/
│   └── nginx.conf                # Outer Nginx: routes /api/ -> backend, / -> frontend
│
├── data/                         # Persistent dataset storage (empty initially, mounted RO)
├── uploads/                      # PDF upload storage (shared between API and worker)
└── upload_circulars.py           # Root-level bulk upload utility for AAI circulars
```

### File Size Highlights (Complexity Indicators)

| File | Size | Significance |
|---|---|---|
| `frontend/src/pages/Landing.tsx` | 50,753 bytes | Most complex page — admin editing, AAI branding |
| `backend/main.py` | 53,441 bytes | All API routes in a single monolithic file |
| `frontend/src/pages/OcrAblation.tsx` | 39,087 bytes | Rich interactive OCR comparison lab |
| `frontend/src/pages/Chat.tsx` | 33,379 bytes | Streaming chat with thinking mode rendering |
| `backend/tasks/pdf_processor.py` | 25,200 bytes | Full OCR pipeline with multi-model support |
| `frontend/src/index.css` | 23,823 bytes | Extensive custom styling layer |
| `backend/services/ocr_ablation.py` | 15,232 bytes | Lazy model initializers for 4 OCR engines |
| `backend/services/llm_service.py` | 13,824 bytes | Streaming + Ollama pull logic |

---

## 6. Architecture Overview

### High-Level System Architecture

The system follows a **microservices architecture** orchestrated by Docker Compose. There are 8 distinct services.

```mermaid
graph TD
    User(("User"))

    subgraph "Entry Layer"
        Nginx["Nginx Reverse Proxy Port 80"]
    end

    subgraph "Application Layer"
        Frontend["React Frontend Port 3001"]
        Backend["FastAPI Backend Port 8000 4 workers"]
        Worker["Celery Worker PDF Processing"]
    end

    subgraph "Data Layer"
        Postgres[("PostgreSQL 15 Port 5432")]
        Weaviate[("Weaviate 1.24 Port 8085")]
        Redis[("Redis 7 Port 6379")]
        FS["File System /uploads"]
    end

    subgraph "Inference Layer"
        vLLM["vLLM Server Port 8001"]
    end

    subgraph "ML Models In-process"
        SentTransform["SentenceTransformers all-MiniLM-L6-v2"]
        EasyOCR["EasyOCR ResNet+LSTM"]
        TableT["Table Transformer microsoft detection"]
        Nougat["Nougat facebook/nougat-small"]
    end

    User --> Nginx
    Nginx --> Frontend
    Nginx --> Backend
    Backend --> Postgres
    Backend --> Weaviate
    Backend --> Redis
    Backend --> vLLM
    Backend --> SentTransform
    Redis <-->|"Task Queue"| Worker
    Worker --> EasyOCR
    Worker --> TableT
    Worker --> SentTransform
    Worker --> Weaviate
    Worker --> Postgres
    Worker --> FS
    Backend --> FS
```

### Service Port Map

| Service | Internal Port | External Port | Protocol |
|---|---|---|---|
| Nginx | 80 | 80 | HTTP |
| Frontend | 80 | 3001 | HTTP |
| Backend (FastAPI) | 8000 | 8000 | HTTP |
| vLLM | 8000 | 8001 | HTTP (OpenAI-compat) |
| PostgreSQL | 5432 | 5432 | TCP |
| Weaviate | 8080 | 8085 | HTTP |
| Redis | 6379 | 6379 | TCP |
| Celery Worker | — | — | Internal only |

---

## 7. Frontend Analysis

### Routing Structure

```
/ (Public)              -> Landing.tsx
/login (Public)         -> Login.tsx
/register (Public)      -> Register.tsx
/chat (Auth Required)   -> Layout.tsx > Chat.tsx
/chat/:id (Auth)        -> Layout.tsx > Chat.tsx (with conversationId)
/documents (Auth)       -> Layout.tsx > Documents.tsx
/ocr-ablation (Auth)    -> Layout.tsx > OcrAblation.tsx
```

Routes are managed by `react-router-dom` v6. Protected routes are wrapped in `<Layout />`, which handles authentication state checking. No explicit route guard component exists — auth state is read from context.

### Pages

#### `Landing.tsx` (50KB)
- AAI mission statement, value pillars, and navigation cards
- **Admin-only feature**: Inline content editing — admin users can click fields to edit mission text, pillar titles/descriptions, and card text via `POST /landing`
- Displays four themed "pillar" cards: Airspace & Safety Excellence, Operational Intelligence, Circulars & Regulatory Hub, Next-Gen Aviation Systems
- Custom AAI color palette (emerald, cyan, amber, sky tones)
- Animated entry effects

#### `Chat.tsx` (33KB)
- Full chat interface with conversation sidebar
- **Thinking Mode rendering**: Parses `<think>...</think>` tags from streaming response, renders them as a collapsible "Reasoning" panel with distinct styling
- **Model selector**: Dropdown to switch between configured LLM backends (`rnj-1-instruct`, `gemma-4`, `sarvam-2b`, plus default vLLM)
- **Thinking mode toggle**: `on` / `off` / `auto` (semantic routing)
- **Document scoping**: User can select which documents to query against
- **Source citations**: Each assistant message shows collapsible source cards with source PDF name, page number, and relevance score
- **Ollama pull progress**: If a model is not loaded, the UI streams download progress from the `[PULL_START/PROGRESS/END]` control markers
- Streaming text decoded via `ReadableStream` / `TextDecoder`
- Markdown rendering via `react-markdown`

#### `Documents.tsx` (21KB)
- Upload PDFs with drag-and-drop / file picker
- **OCR model selector**: Choose which table detection model to use for processing
- **Device selector**: cpu / cuda / mps (Apple Silicon)
- **Real-time progress bar**: Polls `/documents/{id}/status` to show Celery progress (0-100%)
- **Status tracking**: Shows `pending` -> `processing` -> `completed` / `failed`
- **Actions**: Delete individual documents, delete all, stop processing, stop all
- Extracted text viewer: Opens a modal with the OCR'd text per document
- PDF viewer: Inline iframe using `/documents/{id}/pdf` with Bearer token in query param

#### `OcrAblation.tsx` (39KB)
- Select a processed document and page number
- Side-by-side comparison of 4 OCR models: Table Transformer + EasyOCR, EasyOCR Only, Nougat (Math OCR), Surya (Layout OCR)
- **Overlay visualization**: Renders extracted text blocks as bounding-box overlays on the rendered page image
- Shows latency, block count, character count per model
- Table detection bounding boxes rendered differently
- Streaming progress via event-stream from `/ocr/ablate`

#### `Login.tsx` / `Register.tsx`
- Standard form components
- Call `AuthContext.login()` / `AuthContext.register()`
- Token stored in `localStorage`

### State Management

| State | Location | Mechanism |
|---|---|---|
| Auth (user, token) | `AuthContext` | React Context + `localStorage` |
| Chat history | `Chat.tsx` local state | `useState` |
| Document list | `Documents.tsx` local state | `useState` + polling |
| Landing content | `Landing.tsx` local state | `useState` + API |
| Notifications | Global | `react-hot-toast` |

### Design System

- **Framework**: TailwindCSS 3 with custom theme extensions in `tailwind.config.js`
- **Dark mode**: System class-based (`.dark:` variants throughout)
- **Color palette**: Aviation-themed — emerald greens, cyan blues, amber accents
- **Icons**: HeroIcons React
- **Typography**: Tailwind default (system font stack)
- **Animations**: Tailwind transition utilities + custom CSS in `index.css` (23KB)

### Component Architecture

```
App.tsx
├── AuthProvider (Context)
├── Router
│   ├── Landing (/)
│   ├── Login (/login)
│   ├── Register (/register)
│   └── Layout (/chat, /documents, /ocr-ablation)
│       ├── Sidebar nav
│       ├── Dark mode toggle
│       ├── Admin badge
│       └── <Outlet /> -> Chat | Documents | OcrAblation
```

### API Client Architecture (`client.ts`)

| Module | Methods |
|---|---|
| `documentsApi` | `list`, `upload`, `delete`, `deleteAll`, `getStatus`, `stop`, `stopAll`, `getExtractedText`, `getPageCount`, `getOcr` |
| `conversationsApi` | `list`, `get`, `create`, `addMessage` |
| `chatApi` | `send` (streaming via `fetch` + `ReadableStream`) |
| `landingApi` | `get`, `save` |
| `ocrApi` | `ablate`, `getDevices`, `installModel` |

Two Axios interceptors:
1. **Request**: Attaches `Bearer ${token}` from `localStorage`
2. **Response**: On 401, clears token and redirects to `/login`

---

## 8. Backend Analysis

### Application Entry Point (`main.py`)

The entire FastAPI application is contained in a single `main.py` (1,288 lines). This is a **monolithic router pattern** — all endpoint handlers are defined directly, without separate router modules.

**Application Setup:**
- FastAPI with `title`, `description`, `version` metadata
- CORS middleware: `allow_origins=["*"]` (wildcard — intended for development, flagged in security section)
- Startup event: Calls `init_db()`, creates upload directory, promotes `lakshay7k@gmail.com` to admin on first start

### Services Layer

#### `LLMService` (`services/llm_service.py`)

| Feature | Implementation |
|---|---|
| Client | `openai.AsyncOpenAI` with configurable `base_url` (vLLM or Ollama) |
| Docker URL translation | Replaces `localhost` with `host.docker.internal` when inside Docker |
| Model aliasing | `MODEL_MAP` dict: `rnj-1-instruct` -> `rnj-1`, `gemma-4` -> `gemma4:31b`, `sarvam-2b` -> `gaganyatri/sarvam-2b-v0.5` |
| Streaming | `async for chunk in response` with delta `reasoning_content` + `content` field handling |
| Thinking mode | Injects `<think>` / `</think>` tags around `reasoning_content` field |
| Auto-pull | If model not found (404), auto-calls Ollama `/api/pull` with streaming progress |
| Temperature | Fixed at `0.1` (low for factual precision) |
| Max tokens | `1024` per response |

#### `WeaviateService` (`services/weaviate_service.py`)

| Feature | Implementation |
|---|---|
| Connection | `weaviate.Client(settings.WEAVIATE_URL)` — v3 client |
| Embedding model | `SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")` — 384-dimensional |
| Schema | Auto-creates `DocumentChunk` class with `text`, `source_pdf`, `page_number`, `document_id`, `chunk_type`, `metadata` |
| Vectorizer | `"none"` — custom embeddings provided externally |
| Batch insert | Batch size 100 with UUID5 deduplication |
| Vector search | `near_vector` query with optional `where` filter by `document_id` list |
| Similarity metric | Cosine (certainty returned) |
| MPS fix | Sets `torch.set_num_threads(1)` when Apple Silicon MPS is detected |
| Singleton | `_weaviate_service` global with `get_weaviate_service()` factory |

#### `SemanticRoutingService` (`services/routing_service.py`)

A **lightweight semantic classifier** that decides whether a query needs "Thinking Mode" (Chain of Thought reasoning).

| Feature | Implementation |
|---|---|
| Method | Cosine similarity (dot product of L2-normalized embeddings) |
| Embedding model | Reuses the same `SentenceTransformer` instance from `WeaviateService` |
| Reference utterances | 13 "complex reasoning" examples + 13 "simple fact-retrieval" examples |
| Classification | Computes avg similarity of top-3 matches for each class |
| Decision rule | `reasoning_sim > simple_sim OR reasoning_sim > 0.42` |
| Default on failure | Always returns `True` (fail-safe: enable thinking mode) |
| Precomputation | Reference embeddings computed once at service init |

#### `OCRAblation` (`services/ocr_ablation.py`)

Lazy-load factory functions for 4 OCR model families:

| Model | Function | Library |
|---|---|---|
| EasyOCR | `get_easyocr(device)` | `easyocr` |
| Table Transformer | `get_table_detector(model_name, device)` | HuggingFace `pipeline` |
| Nougat | `get_nougat_model(device)` / `get_nougat_processor()` | `transformers.VisionEncoderDecoderModel` |
| Surya | `get_surya_predictors(device)` | `surya` (optional) |

Each has a per-device in-memory cache (dict). GPU/MPS thread-count fixes applied.

### Celery Task (`tasks/pdf_processor.py`)

The `process_pdf_task` Celery task is the backbone of document ingestion.

**Progress stages:**

| Progress % | Stage |
|---|---|
| 10% | Starting extraction |
| 30% | Extracting content from PDF |
| 30-60% | Per-page processing (scaled linearly) |
| 65% | Grouping content into chunks |
| 80% | Indexing in vector database |
| 100% | Completed |

**Extraction logic (per page):**
1. Check for pre-existing ablation results in `{pdf_path}_ocr_raw.json` -> reuse if found
2. Try PyMuPDF native digital text extraction (> 20 chars threshold)
3. Fall back to OCR: EasyOCR + Table Transformer (or configured model)

**Chunking strategy (`group_content_to_blocks`):**
- Groups OCR blocks into chunks of up to 5 items
- Table detection triggers a flush of the current group
- Each chunk carries `source_pdf`, `page_number`, and `metadata`

**Configuration:**
- `task_time_limit=3600` (1 hour max)
- `worker_prefetch_multiplier=1` (one task at a time)
- `max_retries=3` with 60-second countdown
- Routes to `pdf_processing` queue

### Business Logic Highlights

1. **Admin auto-promotion**: On startup and registration, the email `lakshay7k@gmail.com` is hardcoded to receive admin status — a developer convenience that is a production security concern.

2. **OCR reuse from ablation**: If a user runs the OCR Ablation Lab on a document page, the results are cached to `{file_path}_ocr_raw.json`. When the Celery worker later processes the same document, it reads these cached results instead of re-running OCR — an intelligent optimization.

3. **Streaming response control markers**: The LLM service uses special string tokens (`[PULL_START:...]`, `[PULL_PROGRESS:N]`, `[PULL_END]`, `[PULL_ERROR:...]`) embedded in the stream to communicate model download progress to the frontend. These are stripped before saving to the database.

4. **OCR output logs**: Both a structured JSON (`_ocr_output.json`) and a human-readable text file (`_ocr_output.txt`) are saved alongside each uploaded PDF for auditing.

### Middleware

| Middleware | Configuration |
|---|---|
| CORS | Origins: `["*"]`, credentials: `true`, all methods/headers |
| Streaming | `StreamingResponse` with `media_type="text/plain"` for chat, `"text/event-stream"` for OCR ablation |
| Error handling | `HTTPException` with JSON detail; try-except blocks with `logger.error` throughout |

---

## 9. Database Analysis

### Database: PostgreSQL

**Connection string:** `postgresql://raguser:ragpassword@postgres:5432/ragdb`
**Pool configuration:** `pool_size=20`, `max_overflow=10`, `pool_timeout=30`

### Schema — Entity Relationship

```mermaid
erDiagram
    users {
        int id PK
        string email UK
        string hashed_password
        string full_name
        bool is_active
        bool is_admin
        datetime created_at
    }

    conversations {
        int id PK
        int user_id FK
        string title
        json document_ids
        datetime created_at
        datetime updated_at
    }

    messages {
        int id PK
        int conversation_id FK
        string role
        text content
        json sources
        datetime created_at
    }

    documents {
        int id PK
        string filename
        string original_filename
        string file_path
        int file_size
        string mime_type
        string status
        text error_message
        int chunk_count
        datetime processed_at
        int created_by FK
        datetime created_at
    }

    processing_tasks {
        int id PK
        int document_id FK
        string celery_task_id UK
        string status
        int progress
        json result
        datetime created_at
        datetime completed_at
    }

    users ||--o{ conversations : "has many"
    conversations ||--o{ messages : "has many"
    users ||--o{ documents : "created by"
    documents ||--|| processing_tasks : "has one"
```

### Table Details

#### `users`
| Column | Type | Notes |
|---|---|---|
| `id` | Integer PK | Auto-increment |
| `email` | String UNIQUE | Login identifier |
| `hashed_password` | String | bcrypt hash |
| `full_name` | String | Optional display name |
| `is_active` | Boolean | Default `true` |
| `is_admin` | Boolean | Default `false` |
| `created_at` | DateTime | UTC |

#### `conversations`
| Column | Type | Notes |
|---|---|---|
| `id` | Integer PK | Auto-increment |
| `user_id` | Integer FK -> users | Tenant scoping |
| `title` | String | Auto-set from first 50 chars of message |
| `document_ids` | JSON | List of `int` document IDs in scope |
| `created_at` / `updated_at` | DateTime | `onupdate` trigger on `updated_at` |

#### `messages`
| Column | Type | Notes |
|---|---|---|
| `id` | Integer PK | Auto-increment |
| `conversation_id` | Integer FK -> conversations | |
| `role` | String | `"user"` or `"assistant"` |
| `content` | Text | Full message content (stripped of control markers) |
| `sources` | JSON | List of `{text, source, page, score}` citations |

#### `documents`
| Column | Type | Notes |
|---|---|---|
| `status` | String | `pending` -> `processing` -> `completed` / `failed` |
| `chunk_count` | Integer | Number of Weaviate chunks created |
| `file_path` | String | Absolute path on disk |
| `created_by` | Integer FK -> users | Owner reference |

#### `processing_tasks`
| Column | Type | Notes |
|---|---|---|
| `celery_task_id` | String UNIQUE | Celery AsyncResult ID |
| `progress` | Integer | 0-100 |
| `result` | JSON | `{status_text: "..."}` at minimum |

### Database: Weaviate (Vector Store)

**Class name:** `DocumentChunk`
**Vectorizer:** `none` (custom embedding vectors provided)

| Property | Weaviate Type | Purpose |
|---|---|---|
| `text` | `text` | Chunked document content |
| `source_pdf` | `string` | Original PDF file path |
| `page_number` | `string` | Page number as string |
| `document_id` | `int` | FK linkage to PostgreSQL |
| `chunk_type` | `string` | `"text"` or `"table"` |
| `metadata.page` | `int` | Page integer |
| `metadata.source` | `text` | Filename |

**UUID generation:** `generate_uuid5(f"{document_id}_{chunk_index}_{text[:100]}")` — deterministic, prevents duplicates on re-indexing.

### Database: Redis

**Role:** Dual-purpose:
1. **Celery broker** — Task message queue (`pdf_processing` queue)
2. **Celery result backend** — Stores `AsyncResult` state and progress metadata

No application-level caching (e.g., session storage) beyond Celery usage.

---

## 10. API Analysis

### Complete Endpoint Inventory

#### Health

| Method | Endpoint | Auth | Description | Response |
|---|---|---|---|---|
| `GET` | `/health` | None | Service liveness check | `{"status": "healthy"}` |

#### Authentication

| Method | Endpoint | Auth | Inputs | Outputs |
|---|---|---|---|---|
| `POST` | `/auth/register` | None | `{email, password, full_name}` | `UserResponse` |
| `POST` | `/auth/login` | None | `{email, password}` | `{access_token, token_type}` |
| `GET` | `/auth/me` | Bearer | — | `UserResponse` |

#### Documents

| Method | Endpoint | Auth | Inputs | Outputs |
|---|---|---|---|---|
| `POST` | `/documents/upload` | Bearer | `file` (PDF), `table_model?`, `device?` | `DocumentResponse` |
| `GET` | `/documents` | Bearer | — | `List[DocumentResponse]` |
| `DELETE` | `/documents` | Bearer | — | `{message}` (bulk delete) |
| `POST` | `/documents/stop-all` | Bearer | — | `{message}` |
| `GET` | `/documents/{id}` | Bearer | `id` path | `DocumentResponse` |
| `GET` | `/documents/{id}/status` | Bearer | `id` path | `{document_id, document_status, chunk_count, celery_status, progress, error_message}` |
| `DELETE` | `/documents/{id}` | Bearer | `id` path | `{message}` |
| `GET` | `/documents/{id}/pdf` | Bearer or `?token=` | `id` path | `FileResponse` (PDF stream) |
| `GET` | `/documents/{id}/extracted-text` | Bearer | `id` path | `{document_id, filename, status, chunks, ocr_raw}` |
| `GET` | `/documents/{id}/page-count` | Bearer | `id` path | `{page_count}` |
| `POST` | `/documents/{id}/stop` | Bearer | `id` path | `{message}` |

#### OCR Ablation

| Method | Endpoint | Auth | Inputs | Outputs |
|---|---|---|---|---|
| `POST` | `/ocr/ablate` | Bearer | `{document_id, page_number, device, table_model}` | `StreamingResponse` (JSON-lines progress) |
| `GET` | `/ocr/devices` | Bearer | — | `{devices: ["cpu", "cuda", "mps"]}` |
| `POST` | `/ocr/install-model` | Bearer | `{model_name, device}` | `{status, message}` |

#### Chat

| Method | Endpoint | Auth | Inputs | Outputs |
|---|---|---|---|---|
| `POST` | `/chat` | Bearer | `ChatRequest` | `StreamingResponse` (text/plain) |

`ChatRequest` fields:
- `message: str` — user's query
- `conversation_id?: int` — attach to existing conversation
- `document_ids?: List[int]` — scope retrieval to specific docs
- `model?: str` — LLM model alias
- `thinking_mode?: str` — `"on"` / `"off"` / `"auto"` (default: `"auto"`)

#### Conversations

| Method | Endpoint | Auth | Inputs | Outputs |
|---|---|---|---|---|
| `POST` | `/conversations` | Bearer | `{title, document_ids}` | `ConversationResponse` |
| `GET` | `/conversations` | Bearer | — | `List[ConversationResponse]` (user-scoped) |
| `GET` | `/conversations/{id}` | Bearer | `id` path | `ConversationResponse` + messages |
| `POST` | `/conversations/{id}/messages` | Bearer | `{content}` | `MessageResponse` |

#### Search (Debug)

| Method | Endpoint | Auth | Inputs | Outputs |
|---|---|---|---|---|
| `POST` | `/search` | Bearer | `{query, top_k, document_ids}` | `SearchResponse` |

#### Landing Page (Admin CMS)

| Method | Endpoint | Auth | Inputs | Outputs |
|---|---|---|---|---|
| `GET` | `/landing` | None | — | Landing content JSON |
| `POST` | `/landing` | Bearer + Admin | Content dict | `{status, message}` |

---

## 11. Authentication & Authorization Analysis

### JWT Configuration

| Parameter | Value |
|---|---|
| Algorithm | `HS256` |
| Secret | Configurable via `JWT_SECRET` env var (256-bit hex in `.env`) |
| Expiration | 24 hours (configurable `JWT_EXPIRATION_HOURS`) |
| Transport | `Authorization: Bearer <token>` header; also `?token=` query param for PDF streaming |
| Storage | `localStorage` in browser |

### Dependency Chain

Every protected endpoint uses FastAPI's `Depends(get_current_active_user)`:

```
HTTPBearer -> credentials.credentials (token)
    -> verify_token(token) -> decode JWT -> extract email
    -> db.query(User).filter(email) -> check is_active
    -> return User object
```

Admin endpoints additionally use `Depends(get_current_admin_user)`:
```
get_current_active_user -> check is_admin -> 403 if not admin
```

### Security Boundaries

| Boundary | Enforcement |
|---|---|
| Document deletion | Creator OR admin only |
| Landing page edits | Admin only |
| Conversation isolation | `Conversation.user_id == current_user.id` filter on all queries |
| Document upload | Any authenticated user |
| Document listing | All authenticated users see all documents (NOT user-scoped) |
| OCR ablation | Any authenticated user |

> **Note:** Document listing is global — any logged-in user can see all uploaded documents, regardless of who uploaded them. Only deletion is ownership-gated.

---

## 12. Workflow Analysis

### Document Ingestion Workflow

```
1. User uploads PDF via Documents page
2. POST /documents/upload (multipart)
3. Backend saves file to /uploads/{timestamp}_{filename}
4. Document record created with status="pending"
5. process_pdf_task.delay() -> Celery task queued in Redis
6. ProcessingTask record created with celery_task_id
7. Frontend polls /documents/{id}/status every N seconds
8. Worker picks up task:
   a. Checks for cached OCR results (_ocr_raw.json)
   b. Iterates pages: try digital text -> fall back to OCR
   c. Groups content into chunks
   d. Generates embeddings (SentenceTransformers)
   e. Batch-inserts into Weaviate
9. Document status updated to "completed"
10. chunk_count written to PostgreSQL
```

### Chat Query Workflow

```
1. User types message in Chat page
2. POST /chat {message, conversation_id?, document_ids?, model?, thinking_mode?}
3. Backend gets/creates Conversation record
4. User message saved to messages table
5. WeaviateService.search(message, top_k=5, document_ids?) -> top-5 chunks
6. SemanticRoutingService.predict_requires_reasoning(message):
   - "auto" mode: computes cosine similarity -> True/False
   - "on" mode: always True
   - "off" mode: always False
7. LLMService.generate_response_stream():
   - Formats system prompt with retrieved context
   - If thinking_enabled: appends Chain-of-Thought instruction
   - Streams tokens from vLLM API
   - Wraps reasoning_content in <think>...</think> tags
8. StreamingResponse yields tokens to frontend
9. Frontend renders tokens in real-time
10. On stream end:
    - Control markers stripped from content
    - assistant Message saved with sources array
    - Conversation.updated_at refreshed
```

### OCR Ablation Workflow

```
1. User selects document + page number in Ablation Lab
2. POST /ocr/ablate {document_id, page_number, device, table_model}
3. Backend opens PDF, renders page at 100 DPI
4. For each OCR model (Table Transformer, EasyOCR, Nougat, Surya):
   a. Run model, capture blocks + tables + latency
   b. Yield progress JSON over event-stream
5. Results cached to {pdf_path}_ocr_raw.json
6. Compact results saved as _ocr_ablation_output.json + .txt logs
7. process_pdf_task.delay() re-triggered to re-index with latest results
8. Frontend receives final data, renders overlay visualizations
```

---

## 13. Data Flow Analysis

### Document Ingestion Data Flow

```mermaid
graph LR
    PDF["PDF File"] -->|"Upload"| API["FastAPI /documents/upload"]
    API -->|"Save"| FS["/uploads/"]
    API -->|"Queue Task"| Redis["Redis Queue"]
    Redis --> Worker["Celery Worker"]
    Worker -->|"Open page"| PyMuPDF["PyMuPDF Digital Text?"]
    PyMuPDF -->|"Yes more than 20 chars"| DirectText["Direct Text Blocks"]
    PyMuPDF -->|"No scanned"| EasyOCR["EasyOCR Text Extraction"]
    EasyOCR --> TableDet["Table Transformer Table Detection"]
    DirectText --> Chunker["Chunk Grouper up to 5 blocks per chunk"]
    TableDet --> Chunker
    Chunker --> Embedder["SentenceTransformers 384-dim vectors"]
    Embedder -->|"Batch insert 100"| Weaviate["Weaviate DocumentChunk class"]
    Weaviate --> Done["Status completed chunk_count saved"]
    Done --> Postgres["PostgreSQL documents table"]
```

### Query / RAG Data Flow

```mermaid
graph LR
    Q["User Query"] --> Route["SemanticRouter Cosine Similarity"]
    Route -->|"thinking=True"| CoT["Chain-of-Thought System Prompt"]
    Route -->|"thinking=False"| Standard["Standard System Prompt"]
    Q --> Embed["SentenceTransformers Query Embedding"]
    Embed --> VSearch["Weaviate near_vector top-5"]
    VSearch --> Chunks["Context Chunks text source page score"]
    CoT --> LLM["vLLM Ollama /v1/chat/completions"]
    Standard --> LLM
    Chunks --> LLM
    LLM -->|"think tags plus answer"| Stream["StreamingResponse text/plain"]
    Stream --> FE["React Frontend Markdown + Thinking panel"]
    LLM -->|"After stream"| DB["PostgreSQL messages + sources saved"]
```

---

## 14. Infrastructure Analysis

### Startup Dependency Chain

```
postgres (healthy) ──┐
redis (started) ─────┼──> backend
weaviate (started) ──┘
                      └──> celery-worker

backend ─────────────┐
frontend ────────────┴──> nginx
```

### Docker Compose Variants

| File | Purpose |
|---|---|
| `docker-compose.yml` | Default: vLLM runs on CPU (suitable for testing) |
| `docker-compose.gpu.yml` | Override: NVIDIA GPU for vLLM (`--dtype half`, 4096 context, 90% GPU mem) |
| `docker-compose.external.yml` | Override: Disables vLLM container (0 replicas) for use with host Ollama |

**Usage pattern:**
```bash
# GPU mode:
docker-compose -f docker-compose.yml -f docker-compose.gpu.yml up -d

# External LLM:
docker-compose -f docker-compose.yml -f docker-compose.external.yml up -d
```

### Dockerfile Analysis

**Backend (`Dockerfile`)**:
- Base: `python:3.10-slim`
- System deps: `poppler-utils`, `libgl1`, `libglib2.0-0`, `libsm6`, `libxext6`, `libxrender-dev`, `libgomp1`
- CMD: `uvicorn main:app --host 0.0.0.0 --port 8000 --workers 4`

**Worker (`Dockerfile.worker`)**:
- Identical base and system deps as backend
- CMD: `celery -A celery_app worker --loglevel=info --concurrency=1 -Q pdf_processing`
- Concurrency of 1 = processes one PDF at a time (avoids OOM from parallel model loading)

### Volumes

| Volume | Purpose |
|---|---|
| `postgres_data` | PostgreSQL data persistence |
| `weaviate_data` | Weaviate vector index persistence |
| `redis_data` | Redis data persistence |
| `./data:/app/data:ro` | Read-only dataset mount for backend + worker |
| `./uploads:/app/uploads` | PDF upload storage (shared between backend and worker) |
| `~/.cache/huggingface` | HuggingFace model cache persistence |

### Nginx Routing

**Outer Nginx** (`nginx/nginx.conf`):
- `client_max_body_size 50M` — matches `MAX_FILE_SIZE_MB=50` in config
- `/api/` -> proxied to `host.docker.internal:8000` (strips `/api` prefix)
- `/` -> proxied to `frontend:80`
- `proxy_buffering off` + `proxy_read_timeout 86400` — essential for long SSE streams

### CI/CD

**No CI/CD pipeline is defined in this repository.** There is no `.github/workflows/`, `.gitlab-ci.yml`, `Jenkinsfile`, or equivalent. A `setup_enterprise_rag.sh` shell script is present for manual setup automation.

### Environment Configuration

| Variable | Default | Required |
|---|---|---|
| `DATABASE_URL` | `postgresql://raguser:ragpassword@localhost:5432/ragdb` | Yes |
| `WEAVIATE_URL` | `http://localhost:8080` | Yes |
| `REDIS_URL` | `redis://localhost:6379/0` | Yes |
| `VLLM_URL` | `http://localhost:8001/v1` | Yes |
| `VLLM_MODEL` | `meta-llama/Llama-2-7b-chat-hf` | Yes |
| `JWT_SECRET` | `your-secret-key-change-in-production` | **Critical** |
| `HF_TOKEN` | `None` | Yes (for gated models) |
| `EMBEDDING_MODEL` | `sentence-transformers/all-MiniLM-L6-v2` | No |
| `JWT_EXPIRATION_HOURS` | `24` | No |
| `MAX_FILE_SIZE_MB` | `50` | No |

---

## 15. Security Analysis

### Authentication Strengths

| Strength | Detail |
|---|---|
| bcrypt password hashing | `bcrypt.hashpw` with `bcrypt.gensalt()` — industry standard |
| JWT with expiry | 24-hour expiration, HS256 algorithm |
| Active user check | `is_active` flag checked on every request |
| Per-user conversation scoping | `WHERE user_id = current_user.id` enforced |
| Creator-or-admin deletion | Document deletion gated on ownership or admin role |

### Security Risks

| Risk | Severity | Location | Detail |
|---|---|---|---|
| CORS wildcard | **High** | `main.py:50` | `allow_origins=["*"]` allows any origin to call the API with credentials |
| Hardcoded admin email | **High** | `main.py:63,87` | `lakshay7k@gmail.com` permanently promoted to admin — developer backdoor |
| JWT in localStorage | **Medium** | `AuthContext.tsx` | XSS-vulnerable storage; HttpOnly cookies would be more secure |
| PDF token in query string | **Medium** | `/documents/{id}/pdf?token=` | JWT transmitted in URL — logged in server logs, browser history |
| vLLM no auth by default | **Medium** | `config.py:21` | `VLLM_API_KEY="not-needed"` — vLLM port 8001 exposed without authentication |
| Weaviate anonymous access | **Medium** | `docker-compose.yml:27` | `AUTHENTICATION_ANONYMOUS_ACCESS_ENABLED=true` on Docker network |
| No input sanitization | **Low** | Various | User-supplied `model_name` passed directly to HuggingFace pipeline |
| No rate limiting | **Low** | `main.py` | No rate limiting on auth endpoints — brute-force possible |

### Data Protection

- All document data stays on-premise (no external API calls for inference)
- File uploads stored in `/uploads` with timestamp-prefixed filenames
- No client-side encryption
- OCR logs written to disk alongside PDFs — contain extracted sensitive text

---

## 16. Performance Analysis

### Bottlenecks

| Bottleneck | Location | Impact |
|---|---|---|
| OCR Processing | `pdf_processor.py` | CPU-bound; high latency for large PDFs |
| Nougat model | `ocr_ablation.py` | VisionEncoderDecoder — very slow on CPU (minutes per page) |
| Model loading latency | All OCR services | First request loads models into memory; subsequent requests use cache |
| SentenceTransformer embed | `weaviate_service.py` | Inline in API process; blocks request while embedding query |
| Sequential page processing | `pdf_processor.py` | Pages processed one by one; no parallel extraction |

### Optimization Observations

| Optimization | Detail |
|---|---|
| Lazy model loading | OCR models initialized on first use, cached in module-level dicts |
| Digital text fast-path | Pages with >20 chars of digital text skip OCR entirely |
| OCR result caching | Ablation results saved to JSON; reused during re-processing |
| Weaviate batch insert | Batch size 100 reduces round-trips |
| UUID5 deduplication | Re-indexing same content produces same UUIDs — no duplicates |
| Worker concurrency=1 | Prevents OOM from multiple large model loads |
| MPS thread count fix | `torch.set_num_threads(1)` for Apple Silicon compatibility |

### Resource Requirements

| Component | RAM Minimum | RAM Recommended |
|---|---|---|
| Llama-2-7B (CPU) | 16GB | 32GB |
| Llama-2-7B (GPU fp16) | 8GB VRAM | 16GB VRAM |
| EasyOCR + Table Transformer | 4GB | 8GB |
| Nougat | 2GB | 4GB |
| Weaviate | 1GB | 4GB |
| PostgreSQL + Redis | 512MB | 1GB |

---

## 17. Dependency Analysis

### Backend Dependencies (Pinned)

| Package | Version | Category | Purpose |
|---|---|---|---|
| fastapi | 0.109.0 | Core | Web framework |
| uvicorn[standard] | 0.27.0 | Core | ASGI server |
| sqlalchemy | 2.0.25 | Database | ORM |
| psycopg2-binary | 2.9.9 | Database | PostgreSQL adapter |
| alembic | 1.13.1 | Database | Migrations (installed, not configured in code) |
| weaviate-client | 3.26.2 | Vector DB | Weaviate Python client v3 |
| sentence-transformers | 2.2.2 | ML | Text embeddings |
| transformers | 4.37.0 | ML | HuggingFace Transformers |
| torch | 2.1.2 | ML | PyTorch runtime |
| easyocr | 1.7.0 | ML/OCR | OCR engine |
| PyMuPDF | 1.23.8 | PDF | PDF rendering |
| pdf2image | 1.17.0 | PDF | PDF-to-image (wraps poppler) |
| Pillow | 10.2.0 | Image | Image manipulation |
| celery | 5.3.6 | Async | Task queue |
| redis | 5.0.1 | Cache/Queue | Redis Python client |
| python-jose[cryptography] | 3.3.0 | Auth | JWT implementation |
| bcrypt | 4.1.2 | Auth | Password hashing |
| pydantic | 2.5.3 | Validation | Data validation |
| pydantic-settings | 2.1.0 | Config | Settings from env |
| openai | 1.10.0 | LLM | OpenAI-compat client for vLLM |
| httpx | 0.26.0 | HTTP | Async HTTP for Ollama pull |
| timm | 0.9.12 | ML | Vision model backbone |
| tqdm | 4.66.1 | UX | Progress bars |
| huggingface-hub | 0.25.2 | ML | Model download |
| beautifulsoup4 | 4.12.3 | Parsing | HTML from Surya output |
| surya-ocr | Optional | ML/OCR | Layout-aware OCR (commented out) |
| reportlab | 4.0.8 | PDF | PDF generation (installed, no usage found in reviewed code) |
| pypdf | 4.0.0 | PDF | PDF parsing (installed, no usage found in reviewed code) |

### Frontend Dependencies

| Package | Version | Purpose |
|---|---|---|
| react | 18.2.0 | UI framework |
| react-dom | 18.2.0 | DOM rendering |
| react-router-dom | 6.20.1 | Routing |
| typescript | 5.3.3 | Type checking |
| tailwindcss | 3.3.6 | CSS framework |
| axios | 1.6.2 | HTTP client |
| react-markdown | 9.0.1 | Markdown rendering |
| react-hot-toast | 2.4.1 | Toast notifications |
| @heroicons/react | 2.0.18 | Icons |
| date-fns | 3.0.0 | Date formatting |

### Critical Package Notes

- **`alembic` is installed but no migrations exist** — schema is managed by `Base.metadata.create_all()` on startup, which is not suitable for production schema evolution.
- **`reportlab` and `pypdf`** are installed but no usage was found in the reviewed codebase — possibly unused legacy dependencies.
- **`surya-ocr`** is commented out in `requirements.txt` — must be installed manually for Surya ablation mode.
- **`weaviate-client` v3** — the project uses the v3 Python client. Weaviate has since released v4 with breaking API changes.

---

## 18. Code Quality Assessment

### Organization

| Metric | Rating | Notes |
|---|---|---|
| Backend structure | 3/5 | `services/` and `tasks/` are well-separated; but `main.py` (1288 lines) is a monolith |
| Frontend structure | 4/5 | Clean `pages/`, `components/`, `api/`, `context/` separation |
| Type safety | 4/5 | Pydantic models on backend; TypeScript on frontend |
| Configuration | 4/5 | Centralized in `config.py` with Pydantic Settings |
| Error handling | 3/5 | `HTTPException` used consistently; broad `except Exception` in many places |
| Logging | 3/5 | `logging.getLogger(__name__)` in each module; no structured logging format |

### Maintainability Observations

**Strengths:**
- Singleton pattern for services (lazy init, module-level globals) ensures shared state
- Pydantic models keep API contracts explicit and self-documenting
- FastAPI's OpenAPI auto-documentation at `/docs` is available
- Docker Compose makes the full stack reproducible
- Clear separation of Celery worker from API server

**Weaknesses:**
- `main.py` at 1,288 lines should be split into FastAPI routers (`APIRouter`)
- Admin email is hardcoded (`lakshay7k@gmail.com`) — must be removed for production
- No database migrations (Alembic configured but no migration files)
- Broad `except Exception` blocks in Celery task (retries on all errors including permanent failures)
- `print()` statement in `llm_service.py:76` alongside `logging` — inconsistent

### Testing

**Observed test file:** `backend/test_routing.py` — tests the `SemanticRoutingService` classification. No other test files were found. There is no test framework configuration (pytest.ini, etc.). Coverage is minimal.

---

## 19. Scalability Assessment

### Horizontal Scaling

| Service | Horizontal Scale | Notes |
|---|---|---|
| FastAPI Backend | Ready | Stateless; can run multiple replicas behind load balancer |
| Celery Worker | Ready | Scale by increasing `replicas` in docker-compose |
| Nginx | Ready | Stateless proxy |
| Redis | Limited | Single node; Redis Cluster needed for high availability |
| PostgreSQL | Limited | Single node; needs PgBouncer + read replicas for scale |
| Weaviate | Limited | Single node; Weaviate Cluster for distributed search |
| vLLM | Ready | Tensor parallelism across multiple GPUs supported |

### Kubernetes Readiness

The README mentions `kubectl apply -f k8s/` but **no `k8s/` directory exists in the repository**. Kubernetes manifests have not been implemented.

---

## 20. User Role Analysis

### Roles

| Role | Definition | Assignment |
|---|---|---|
| **Anonymous** | Unauthenticated visitor | Default |
| **Authenticated User** | Registered and logged-in | On login |
| **Admin** | `is_admin=True` in database | Hardcoded email or manual DB update |

### Permission Matrix

| Feature / Endpoint | Anonymous | Authenticated User | Admin |
|---|---|---|---|
| View Landing Page | Yes | Yes | Yes |
| Register / Login | Yes | Yes | Yes |
| View all documents | No | Yes | Yes |
| Upload document | No | Yes | Yes |
| Delete own document | No | Yes | Yes |
| Delete any document | No | No | Yes |
| Delete all documents | No | Yes (own only) | Yes (all) |
| Stop processing | No | Yes | Yes |
| View conversations | No | Yes (own only) | Yes (own only) |
| Chat / Query | No | Yes | Yes |
| Run OCR Ablation | No | Yes | Yes |
| Install OCR model | No | Yes | Yes |
| Edit Landing Page | No | No | Yes |

---

## 21. Risk Assessment

### Technical Risks

| Risk | Probability | Impact | Description |
|---|---|---|---|
| `main.py` monolith complexity | High | Medium | 1,288-line file will become increasingly difficult to maintain |
| No database migrations | High | High | Schema changes require manual intervention or data loss |
| OCR model OOM crashes | Medium | High | Large PDFs with Nougat on CPU may exceed available RAM |
| Weaviate v3 -> v4 migration | Medium | High | weaviate-client v3 is deprecated; v4 has breaking changes |
| Missing k8s manifests | High | Medium | README promises Kubernetes deployment; no manifests exist |
| Celery retry on all exceptions | Medium | Low | Permanent failures (corrupt PDF) will retry 3 times |

### Security Risks

| Risk | Probability | Impact | Description |
|---|---|---|---|
| CORS wildcard in production | High | High | Any origin can call the API |
| Hardcoded admin email | High | High | Developer backdoor; must be removed |
| vLLM port exposed without auth | Medium | High | Direct LLM API access bypasses application auth |
| JWT in localStorage | Medium | Medium | Vulnerable to XSS attacks |
| Real credentials in `.env` | High | High | HF_TOKEN and JWT_SECRET should never be committed to version control |

### Operational Risks

| Risk | Probability | Impact | Description |
|---|---|---|---|
| HuggingFace API rate limits | Medium | Medium | Model downloads fail if rate-limited |
| Large PDF timeouts | Medium | Medium | 1-hour Celery limit may not suffice for very large PDFs |
| No health monitoring | High | Medium | No Prometheus, Grafana, or alerting configured |
| No backup strategy | High | High | No documented backup for PostgreSQL or Weaviate data |
| No CI/CD pipeline | High | Medium | No automated testing or deployment |

---

## 22. AI/ML Analysis

### Models Used

| Model | Type | Source | Use Case |
|---|---|---|---|
| `sentence-transformers/all-MiniLM-L6-v2` | Sentence encoder | HuggingFace | Query + document chunk embeddings (384-dim) |
| `microsoft/table-transformer-detection` | Object detection | HuggingFace | Table region detection in PDF page images |
| `facebook/nougat-small` | VisionEncoderDecoder | HuggingFace | Scientific/mathematical document OCR |
| EasyOCR (ResNet + LSTM) | OCR | EasyOCR library | General-purpose text extraction |
| Surya OCR | Layout-aware OCR | surya-ocr | Layout detection + text recognition |
| vLLM-served LLM (default: Llama-2-7B) | LLM | HuggingFace (configurable) | Chat response generation |
| Ollama models (optional) | LLM | Ollama registry | Alternative inference backends |

### Model Aliases (LLM Service)

| Alias (UI-facing) | Resolved Model |
|---|---|
| `rnj-1-instruct` | `rnj-1` |
| `gemma-4` | `gemma4:31b` |
| `sarvam-2b` | `gaganyatri/sarvam-2b-v0.5` |

### Inference Pipeline

```mermaid
graph TD
    A["User Query"] --> B["SentenceTransformer all-MiniLM-L6-v2 Encode query to 384-dim vector"]
    B --> C["Weaviate near_vector search top_k=5"]
    C --> D["Retrieved Chunks with cosine similarity scores"]
    D --> E["SemanticRouter Cosine sim vs reference utterances"]
    E -->|"Complex"| F["Thinking Mode Prompt think tags in system message"]
    E -->|"Simple"| G["Standard Prompt"]
    F --> H["vLLM API /v1/chat/completions stream=True"]
    G --> H
    D --> H
    H --> I["Streaming Token Generator reasoning_content wrapped in think tags"]
    I --> J["Frontend Markdown + Thinking Panel"]
```

### OCR Ablation Framework

The system provides a **model ablation lab** — a comparative evaluation framework for OCR model performance on aviation documents.

| Model | Strength | Weakness |
|---|---|---|
| Table Transformer + EasyOCR | Best for mixed text+table documents | Slow on CPU; two-step pipeline |
| EasyOCR Only | Fastest for pure text pages | Misses table structures |
| Nougat | Best for mathematical/scientific notation | Very slow CPU inference; generates synthetic bboxes |
| Surya | Best layout understanding; HTML-aware | Optional install; heaviest dependency |

### Embedding Space

- **Dimension:** 384
- **Normalization:** L2-normalized (`normalize_embeddings=True`)
- **Similarity:** Cosine similarity (dot product of normalized vectors)
- **Routing threshold:** 0.42 (configurable in `routing_service.py`)

---

## 23. Architecture Diagrams

### Full System Architecture

```mermaid
graph TD
    User(("AAI Personnel")) --> Nginx["Nginx Port 80 routes /api/ to backend and / to frontend"]
    Nginx --> FE["React Frontend TypeScript + Tailwind Port 3001"]
    Nginx --> BE["FastAPI Backend Python 3.10 Port 8000 4 Uvicorn Workers"]
    BE --> PG[("PostgreSQL 15 Users / Docs / Conversations / Messages / Processing Tasks")]
    BE --> WV[("Weaviate 1.24 DocumentChunk class 384-dim vectors")]
    BE --> RD[("Redis 7 Celery Broker Result Backend")]
    BE --> LLM["vLLM / Ollama OpenAI-compat API Port 8001"]
    RD <-->|"Task Queue"| CW["Celery Worker pdf_processing queue Concurrency 1"]
    CW --> OCR["EasyOCR + Table Transformer + Nougat + Surya"]
    CW --> ST["SentenceTransformers all-MiniLM-L6-v2"]
    CW --> WV
    CW --> PG
    BE --> ST2["SentenceTransformers query encoding"]
    BE --> SR["SemanticRouter Cosine similarity Thinking mode decision"]
    LLM <-->|"Model download"| HF["HuggingFace Hub gated token"]
    OCR <-->|"Model download"| HF
```

---

## 24. Sequence Diagrams

### User Authentication Flow

```mermaid
sequenceDiagram
    participant U as User Browser
    participant F as React
    participant N as Nginx
    participant B as FastAPI
    participant D as PostgreSQL

    U->>F: Enter email + password Submit
    F->>N: POST /api/auth/login
    N->>B: POST /auth/login stripped prefix
    B->>D: SELECT * FROM users WHERE email=?
    D-->>B: id email hashed_password is_active is_admin
    B->>B: bcrypt.checkpw plain hashed = True
    B->>B: jwt.encode sub email exp now+24h JWT_SECRET
    B-->>F: access_token
    F->>F: localStorage.setItem token access_token
    F->>B: GET /api/auth/me
    B-->>F: id email full_name is_active is_admin
    F-->>U: Redirect to /documents
```

### Document Upload & Processing Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant B as FastAPI
    participant FS as File System
    participant RD as Redis
    participant CW as Celery Worker
    participant WV as Weaviate
    participant PG as PostgreSQL

    U->>F: Select PDF Upload
    F->>B: POST /documents/upload multipart
    B->>FS: Save to /uploads/timestamp_filename
    B->>PG: INSERT INTO documents status=pending
    B->>RD: process_pdf_task.delay doc_id file_path
    B->>PG: INSERT INTO processing_tasks celery_task_id
    B-->>F: DocumentResponse doc_id status=pending
    F->>F: Start polling /documents/id/status every 2s

    loop Celery processing
        RD->>CW: Dequeue task
        CW->>PG: UPDATE documents SET status=processing
        loop Per page
            CW->>CW: Try digital text extraction PyMuPDF
            CW->>CW: EasyOCR + table detection if scanned
            CW->>PG: UPDATE progress 30 to 60 percent
        end
        CW->>CW: Group blocks into chunks
        CW->>CW: SentenceTransformer.encode chunks
        CW->>WV: batch.add_data_object 100 per batch
        CW->>PG: UPDATE documents SET status=completed chunk_count=N
        CW->>PG: UPDATE processing_tasks SET progress=100
    end

    F->>B: GET /documents/id/status
    B-->>F: status=completed chunk_count=N progress=100
    F-->>U: Document ready for querying
```

### Chat / RAG Streaming Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant B as FastAPI
    participant SR as SemanticRouter
    participant WV as Weaviate
    participant LLM as vLLM

    U->>F: Type message Send
    F->>B: POST /chat message conversation_id document_ids thinking_mode=auto
    B->>B: Get or Create Conversation record
    B->>B: Save user Message to PostgreSQL
    B->>WV: near_vector search message embedding top_k=5
    WV-->>B: text source_pdf page_number score x5
    B->>SR: predict_requires_reasoning message
    SR->>SR: encode message cosine sim vs REASONING and SIMPLE utterances
    SR-->>B: True needs CoT or False simple
    B->>LLM: POST /v1/chat/completions messages stream=true temperature=0.1
    loop Token streaming
        LLM-->>B: chunk.choices[0].delta reasoning_content or content
        B->>B: Wrap reasoning in think tags
        B-->>F: yield token
        F->>F: Append to display buffer
        F-->>U: Render token in real-time
    end
    B->>B: Strip control markers from full_response
    B->>B: Save assistant Message + sources to PostgreSQL
    B->>B: Update conversation.updated_at
```

---

## 25. Component Interaction Diagrams

### Backend Service Dependencies

```mermaid
graph LR
    main["main.py FastAPI App"] --> auth["auth.py JWT + bcrypt"]
    main --> config["config.py Pydantic Settings"]
    main --> database["database.py SQLAlchemy Models"]
    main --> models["models.py Pydantic Schemas"]
    main --> llm["services/llm_service.py"]
    main --> weaviate["services/weaviate_service.py"]
    main --> routing["services/routing_service.py"]
    main --> pdf["tasks/pdf_processor.py"]
    main --> celery_a["celery_app.py"]
    routing --> weaviate
    pdf --> weaviate
    pdf --> ocr_ab["services/ocr_ablation.py"]
    llm --> config
    weaviate --> config
    pdf --> config
    auth --> config
    auth --> database
```

### Frontend Component Hierarchy

```mermaid
graph TD
    index["index.tsx ReactDOM.render"] --> App["App.tsx"]
    App --> AuthProv["AuthContext AuthProvider"]
    App --> Router["BrowserRouter"]
    Router --> Landing["Landing.tsx /"]
    Router --> Login["Login.tsx /login"]
    Router --> Register["Register.tsx /register"]
    Router --> Layout["Layout.tsx /chat /documents /ocr-ablation"]
    Layout --> Chat["Chat.tsx /chat"]
    Layout --> Docs["Documents.tsx /documents"]
    Layout --> OCR["OcrAblation.tsx /ocr-ablation"]
    AuthProv --> client["api/client.ts Axios instance + interceptors"]
    client --> documentsApi["documentsApi"]
    client --> conversationsApi["conversationsApi"]
    client --> chatApi["chatApi"]
    client --> landingApi["landingApi"]
    client --> ocrApi["ocrApi"]
```

---

## 26. SWOT Analysis

### Strengths

- Fully sovereign — no external AI API calls
- Multi-model OCR ablation framework
- Semantic routing for adaptive reasoning (thinking mode)
- Real-time streaming chat interface
- Asynchronous document processing with progress tracking
- Source-attributed AI responses with page citations
- GPU / CPU / MPS flexible deployment
- OCR result caching and reuse across ablation and ingestion
- Admin CMS for landing page customization
- Ollama auto-pull for missing models

### Weaknesses

- `main.py` monolith (1,288 lines, all routes in one file)
- No database migrations (Alembic installed but unused)
- CORS wildcard (`allow_origins=["*"]`) in production
- Hardcoded admin email (`lakshay7k@gmail.com`) as developer backdoor
- No CI/CD pipeline or automated test suite
- JWT stored in `localStorage` (XSS risk)
- Kubernetes manifests referenced in README but not implemented
- Document listing is not user-scoped (all users see all documents)
- No rate limiting on authentication endpoints

### Opportunities

- Kubernetes deployment for enterprise-scale horizontal scaling
- Role-based access control at department level
- Multilingual OCR for Hindi aviation circulars
- Batch document ingestion UI with folder upload
- Audit logging for regulatory compliance
- Document versioning and update tracking
- API versioning (`/v1/` prefix) for forward compatibility
- Model fine-tuning on AAI domain-specific data
- Prometheus + Grafana monitoring stack

### Threats

- ML library version drift (PyTorch, HuggingFace Transformers)
- Weaviate v3 client deprecated; v4 has breaking API changes
- HuggingFace token expiry or rotation risk
- OOM crashes with large scanned PDFs on Nougat
- vLLM model compatibility issues with newer Llama versions
- Redis single point of failure
- No data backup or disaster recovery plan
- Performance degradation as document corpus grows without index optimization

---

## 27. Project Strengths

1. **Sovereign AI Architecture**: The most significant strength — all inference (LLM, OCR, embeddings) runs entirely on-premise. Zero data leaves the organization's infrastructure. This is critical for a government aviation authority handling sensitive operational documents.

2. **Intelligent Semantic Routing**: The `SemanticRoutingService` is an elegant, cost-efficient solution. Instead of always using expensive chain-of-thought reasoning, it classifies query complexity using embedding cosine similarity and activates thinking mode only when necessary.

3. **OCR Ablation Framework**: A research-grade capability rarely found in enterprise RAG systems. The ability to benchmark 4 different OCR models side-by-side on the same document page, with bounding-box overlays and latency metrics, enables continuous model improvement without architectural changes.

4. **OCR Result Reuse**: The caching mechanism (`_ocr_raw.json`) that allows ablation results to feed back into the main indexing pipeline is a well-designed optimization — preventing redundant model inference.

5. **Streaming Architecture**: Real-time token streaming from vLLM to the browser via FastAPI `StreamingResponse` and browser `ReadableStream` provides a premium UX with no artificial delays.

6. **Flexible Deployment Profiles**: Three Docker Compose configurations (CPU, GPU, external LLM) make the system deployable across diverse hardware environments from developer laptops to production GPU servers.

7. **Hybrid PDF Extraction**: The intelligent fallback (digital text -> OCR) in `pdf_processor.py` is pragmatic — processing digitally-encoded PDFs at near-zero cost while reserving expensive OCR for scanned pages only.

---

## 28. Project Weaknesses

1. **Monolithic `main.py`**: All 30+ API endpoints in a single 1,288-line file. FastAPI `APIRouter` should be used to split routes into `routers/auth.py`, `routers/documents.py`, `routers/chat.py`, etc.

2. **No Database Migration System**: Alembic is installed but zero migration files exist. The `Base.metadata.create_all()` approach will not handle schema changes in production without data loss.

3. **Hardcoded Admin Identity**: The email `lakshay7k@gmail.com` is permanently embedded in the source code as an admin. This is a development shortcut that constitutes a security vulnerability in production.

4. **Wildcard CORS**: `allow_origins=["*"]` allows any website to make authenticated requests to the API from a user's browser. Must be restricted to known origins.

5. **No Test Coverage**: Only one test file (`test_routing.py`) was found. No integration tests, no end-to-end tests, no test configuration.

6. **No CI/CD Pipeline**: Without automated testing and deployment, code changes require manual verification and deployment steps.

7. **Missing Kubernetes Manifests**: The README explicitly states `kubectl apply -f k8s/` but no `k8s/` directory exists.

8. **Document Visibility**: All authenticated users can view all uploaded documents (`db.query(Document).all()` with no user filter). Privacy isolation between users is not enforced for reads.

---

## 29. Improvement Opportunities (Documentation Only)

> **This section is documentation-only. No code changes have been made or are being proposed for immediate implementation.**

### Architecture
- Split `main.py` into FastAPI `APIRouter` modules per domain (`auth`, `documents`, `chat`, `ocr`, `conversations`, `landing`)
- Add Alembic migration files for the current schema; enable migration-based schema evolution
- Implement Kubernetes manifests (Deployments, Services, PVCs, ConfigMaps) to fulfill the README promise
- Restrict CORS to known frontend origins for production deployment

### Security
- Remove hardcoded admin email — make admin promotion an environment variable or a one-time CLI command
- Implement `HttpOnly` cookie-based token storage instead of `localStorage` to prevent XSS-based token theft
- Add rate limiting on `/auth/login` and `/auth/register` (e.g., using `slowapi`)
- Restrict vLLM port (`8001`) to the Docker internal network only
- Enable Weaviate authentication for production

### Reliability
- Add a backup strategy for PostgreSQL (`pg_dump`) and Weaviate (snapshot export)
- Configure health monitoring with Prometheus exporters and Grafana dashboards
- Implement dead-letter queue in Celery for permanently-failed tasks

### Testing
- Add pytest suite with fixtures for FastAPI, SQLAlchemy, and Weaviate
- Add integration tests for the full RAG pipeline
- Implement pre-commit hooks for linting and type checking
- Add CI/CD pipeline (GitHub Actions) to run tests on each commit

### Features
- User-scoped document visibility (add `WHERE created_by = current_user.id` to document listings)
- API versioning — prefix all routes with `/v1/` for forward compatibility
- Structured audit logging — log document access and deletions to a separate audit table

---

## 30. Final Technical Evaluation

### Overall Assessment

| Dimension | Score | Rationale |
|---|---|---|
| **Architecture Design** | 8/10 | Clean microservices separation; excellent async processing; OCR ablation is innovative |
| **AI/ML Pipeline** | 9/10 | State-of-the-art: semantic routing, multi-model OCR, CoT reasoning, sovereign inference |
| **Backend Code Quality** | 6/10 | Pydantic + FastAPI used well; `main.py` monolith is the major drag |
| **Frontend Code Quality** | 8/10 | TypeScript, clean context, streaming properly handled; pages are feature-rich |
| **Database Design** | 7/10 | Well-normalized relational schema; no migrations is a significant gap |
| **Security Posture** | 5/10 | bcrypt + JWT are solid; CORS wildcard, hardcoded admin, localStorage tokens are critical gaps |
| **Infrastructure** | 8/10 | Docker Compose is reproducible and multi-profile; no CI/CD is missing |
| **Scalability** | 7/10 | Stateless backend + Celery scale well; databases are single-node |
| **Documentation** | 8/10 | README + WORKFLOW.md are comprehensive; inline code comments are minimal |
| **Testing** | 2/10 | Essentially no test coverage |

### **Overall Technical Score: 6.8 / 10**

### Verdict

The Enterprise RAG System is a **technically ambitious and functionally sophisticated platform** that successfully solves a real enterprise problem with modern, open-source AI. Its most notable achievements are:

- A genuinely **sovereign AI architecture** with no external API dependencies
- An innovative **OCR ablation framework** that enables continuous model evaluation
- An elegant **semantic routing engine** that adaptively applies chain-of-thought reasoning
- A mature **asynchronous document processing pipeline** with progress tracking

The system is **ready for internal pilot use** but requires targeted hardening before full production deployment. The three highest-priority items before production go-live are:

1. **Remove the hardcoded admin email** and restrict CORS to known origins
2. **Implement database migrations** via Alembic
3. **Add a minimal test suite** for the RAG pipeline and authentication flow

For a government pilot, internal prototype, or hackathon demonstration, this system demonstrates exceptional technical depth and clear domain alignment with AAI's operational needs. For a public-facing or highly-regulated production environment, the security and reliability gaps must be addressed first.

---

*This document was generated by an exhaustive, evidence-based analysis of all source files in the `enterprise/` directory.*
*All conclusions are derived directly from code observation. No assumptions were made about undocumented behavior.*

*Generated: 2026-06-09 | Analyst: Antigravity — Principal Software Architect*
