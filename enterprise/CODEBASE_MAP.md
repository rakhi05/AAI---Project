# Codebase Map: Enterprise RAG System (AI @ AAI)

Welcome to the central codebase map for the **Enterprise RAG System**. This guide provides an organized directory of all files in the project to make it easy to locate and understand each component.

---

## 📂 Project Directory Structure

```text
enterprise/
├── Dockerfile & Docker Compose Configs (Containerization)
├── setup_enterprise_rag.bat & .sh (Deployment orchestration)
├── upload_circulars.py (Data ingestion utility)
├── backend/
│   ├── main.py (FastAPI entrypoint)
│   ├── auth.py, database.py, models.py, config.py (Backend core)
│   ├── routers/ (API route handlers)
│   │   ├── auth.py, chat.py, documents.py, ocr.py, search.py, etc.
│   ├── services/ (Business logic & AI integrations)
│   │   ├── llm_service.py, weaviate_service.py, routing_service.py, ocr_ablation.py
│   └── tasks/ (Background workers)
│       └── pdf_processor.py (Celery ingestion tasks)
└── frontend/
    ├── package.json & tsconfig.json (Frontend configs)
    └── src/
        ├── App.tsx (React Router & Layout)
        └── pages/ (User Interface views)
            ├── Home.tsx, Chat.tsx, Documents.tsx, OcrAblation.tsx, etc.
```

---

## 🛠️ Infrastructure & Orchestration Configs

These files orchestrate the containerized services (FastAPI, React, Celery, Weaviate, PostgreSQL, Redis) and manage environment setup:

* **[docker-compose.yml](file:///c:/Users/Prateek/Desktop/AAI/enterprise/docker-compose.yml)**: The primary Docker Compose configuration orchestrating the RAG multi-container stack.
* **[docker-compose.gpu.yml](file:///c:/Users/Prateek/Desktop/AAI/enterprise/docker-compose.gpu.yml)**: Overlay compose file to enable CUDA/GPU acceleration inside containers.
* **[setup_enterprise_rag.bat](file:///c:/Users/Prateek/Desktop/AAI/enterprise/setup_enterprise_rag.bat)**: Automated setup script for Windows systems, configuring dependencies and starting the Docker containers.
* **[setup_enterprise_rag.sh](file:///c:/Users/Prateek/Desktop/AAI/enterprise/setup_enterprise_rag.sh)**: Setup and deployment script optimized for Linux/macOS environments.
* **[upload_circulars.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/upload_circulars.py)**: Python utility script to automate parsing of `circular-data.json` and uploading raw PDF documents into the vector library.

---

## 🐍 Backend Architecture (`/backend`)

The backend is built with **FastAPI**, **SQLAlchemy/PostgreSQL** for relational metadata, **Weaviate** for semantic vector indices, and **Celery/Redis** for heavy background processing.

### Core Application Layer
* **[backend/main.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/main.py)**: The FastAPI server entrypoint. Sets up CORS, manages startup lifespan events, and mounts all modular sub-routers.
* **[backend/auth.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/auth.py)**: Implements security tokens using JWT (JSON Web Tokens), password hashing (bcrypt), and dependency injection for active user contexts.
* **[backend/database.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/database.py)**: Manages database connections, engine setup, session factories, and SQL schema models (Users, Conversations, Messages, Documents, Tasks).
* **[backend/models.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/models.py)**: Defines Pydantic validation schemas representing request and response payloads for API endpoints.
* **[backend/config.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/config.py)**: Configures global app settings using `pydantic-settings` to load values dynamically from environment variables or `.env`.
* **[backend/celery_app.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/celery_app.py)**: Configures and initializes the Celery tasks instance with Redis as the message broker.
* **[backend/Dockerfile](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/Dockerfile)**: Docker instructions for the primary API backend. Installs GPU system dependencies and PyTorch with CUDA support.
* **[backend/Dockerfile.worker](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/Dockerfile.worker)**: Docker instructions for the Celery background worker, mirroring backend GPU setups.

### API Router Layer (`/backend/routers`)
* **[backend/routers/auth.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/routers/auth.py)**: Handles authentication requests including User Registration (`/auth/register`), Login (`/auth/login`), and Profile fetch (`/auth/me`).
* **[backend/routers/chat.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/routers/chat.py)**: Manages conversation sessions, message histories, and runs the streaming RAG generation loop.
* **[backend/routers/documents.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/routers/documents.py)**: Manages document library actions, PDF uploads, deletes, and provides execution status reports.
* **[backend/routers/ocr.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/routers/ocr.py)**: Manages model configurations and processes file requests in the OCR Ablation Lab.
* **[backend/routers/search.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/routers/search.py)**: Simple search endpoint allowing users to run semantic vector queries directly against Weaviate.
* **[backend/routers/landing.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/routers/landing.py)**: Manages CRUD operations for custom landing page text, saving configurations to `landing_content.json`.

### Business Services Layer (`/backend/services`)
* **[backend/services/weaviate_service.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/services/weaviate_service.py)**: Integrates with Weaviate to create indices, insert vector embeddings, and search matching chunks. Includes local embedding execution via `SentenceTransformer`.
* **[backend/services/llm_service.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/services/llm_service.py)**: Connects to self-hosted vLLM to run query generations. Supports streaming and parsing custom Chain of Thought (`<think>`) structures.
* **[backend/services/routing_service.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/services/routing_service.py)**: Implements semantic query classification (e.g. routing simple greetings, complex RAG requests, or meta-queries).
* **[backend/services/ocr_ablation.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/services/ocr_ablation.py)**: Integrates different OCR engines (EasyOCR, Surya, Nougat) and table detection models to evaluate performance side-by-side.

### Asynchronous Workers (`/backend/tasks`)
* **[backend/tasks/pdf_processor.py](file:///c:/Users/Prateek/Desktop/AAI/enterprise/backend/tasks/pdf_processor.py)**: The core ingestion processor. Parses PDFs, extracts digital/scanned texts and tables, splits text into semantic chunks, and uploads vectors to Weaviate.

---

## ⚛️ Frontend Architecture (`/frontend`)

The frontend is a single-page app (SPA) built with **React**, **TypeScript**, **Tailwind CSS**, and **Vite**.

### Routing & Setup
* **[frontend/src/App.tsx](file:///c:/Users/Prateek/Desktop/AAI/enterprise/frontend/src/App.tsx)**: Sets up navigation routes (React Router) and manages authentication checks across app sections.
* **[frontend/src/index.tsx](file:///c:/Users/Prateek/Desktop/AAI/enterprise/frontend/src/index.tsx)**: App entrypoint that mounts React to the browser DOM.
* **[frontend/src/index.css](file:///c:/Users/Prateek/Desktop/AAI/enterprise/frontend/src/index.css)**: Global CSS stylesheet containing Tailwind utilities and custom page styles.

### User Views & Pages (`/frontend/src/pages`)
* **[frontend/src/pages/Home.tsx](file:///c:/Users/Prateek/Desktop/AAI/enterprise/frontend/src/pages/Home.tsx)**: The Landing page / Mission hub. Displays company pillars, system capability highlights, and features inline text editors for admin users.
* **[frontend/src/pages/Login.tsx](file:///c:/Users/Prateek/Desktop/AAI/enterprise/frontend/src/pages/Login.tsx)**: Secure user sign-in page.
* **[frontend/src/pages/Register.tsx](file:///c:/Users/Prateek/Desktop/AAI/enterprise/frontend/src/pages/Register.tsx)**: Account registration page.
* **[frontend/src/pages/Chat.tsx](file:///c:/Users/Prateek/Desktop/AAI/enterprise/frontend/src/pages/Chat.tsx)**: AI reasoning workspace. Allows users to query ingested documents, view citation source links, and toggle Chain-of-Thought (Thinking Mode) visibility.
* **[frontend/src/pages/Documents.tsx](file:///c:/Users/Prateek/Desktop/AAI/enterprise/frontend/src/pages/Documents.tsx)**: Ingestion control center. Allows users to upload manuals and policy circulars, track ingestion progress, and manage existing documents.
* **[frontend/src/pages/OcrAblation.tsx](file:///c:/Users/Prateek/Desktop/AAI/enterprise/frontend/src/pages/OcrAblation.tsx)**: Ablation research lab interface. Lets users run comparison metrics (Character Error Rate, execution times) for different OCR engines side-by-side.
