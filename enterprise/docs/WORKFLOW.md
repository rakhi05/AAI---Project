# Project Workflow Documentation

## 1. Executive Summary

*   **Project Overview**: The Enterprise RAG System is a production-ready, privacy-focused Retrieval-Augmented Generation (RAG) platform built with open-source components. It enables organizations to securely process, search, and chat with their internal document repositories.
*   **Primary Objectives**:
    *   Provide high-fidelity document parsing (text and tables).
    *   Ensure data sovereignty by using self-hosted open-source models.
    *   Deliver an intelligent chat interface with complex reasoning capabilities.
*   **Key Features**:
    *   **Multimodal OCR**: Advanced extraction of text and tables from PDFs using EasyOCR and Table Transformer.
    *   **Semantic Routing**: Intelligent intent detection to trigger "Thinking Mode" (Chain of Thought) for complex queries.
    *   **Asynchronous Ingestion**: Scalable PDF processing using Celery and Redis.
    *   **Streaming Chat**: Real-time response generation via vLLM.

## 2. System Overview

*   **High-Level Architecture**: A microservices-based architecture composed of a React frontend, a FastAPI backend, a Celery worker for background tasks, and multiple databases (PostgreSQL, Weaviate, Redis).
*   **Major Modules**:
    *   **Frontend**: UI for chat, document management, and OCR testing.
    *   **Backend API**: REST endpoints for auth, document handling, and chat orchestration.
    *   **PDF Processor**: Worker service for heavy-duty OCR and embedding generation.
    *   **Inference Server**: vLLM for high-throughput LLM serving.
*   **Technology Stack**:
    *   **Frontend**: React, TypeScript, Tailwind CSS, Axios.
    *   **Backend**: FastAPI, SQLAlchemy, Pydantic, Python-jose (JWT).
    *   **Processing**: Celery, Redis, EasyOCR, PyMuPDF, Transformers (Table Transformer).
    *   **Data**: PostgreSQL (Metadata), Weaviate (Vectors).
    *   **Inference**: vLLM (Open-source LLM engine).

## 3. Folder Structure Analysis

*   **`backend/`**: Contains the core logic of the system.
    *   **`services/`**: Modular services for LLM, Weaviate, Routing, and OCR Ablation.
    *   **`tasks/`**: Celery tasks for asynchronous PDF processing.
    *   **`main.py`**: API entry point and endpoint definitions.
    *   **`database.py`**: SQLAlchemy models and database configuration.
    *   **`auth.py`**: JWT authentication and permission logic.
*   **`frontend/`**: The React application.
    *   **`src/api/`**: Structured API client for backend communication.
    *   **`src/pages/`**: View components for Chat, Documents, Login, etc.
    *   **`src/context/`**: Authentication state management.
*   **`nginx/`**: Configuration for the Nginx load balancer and reverse proxy.
*   **`data/`**: Persistent storage for internal datasets.
*   **`uploads/`**: Directory for uploaded PDF documents.

## 4. User Journey Workflow

1.  **Onboarding**: User lands on the platform, registers an account, and logs in.
2.  **Document Ingestion**: User navigates to the Documents page and uploads one or more PDFs.
3.  **Wait for Processing**: The system queues the PDFs for background processing (OCR + Chunking + Embedding). User tracks progress in real-time.
4.  **Chat Interaction**: Once processed, the user goes to the Chat page, selects documents, and asks questions.
5.  **Intelligent Reasoning**: For complex questions, the system enters "Thinking Mode," showing its reasoning process before the final answer.
6.  **Review Sources**: User inspects the source citations provided with each AI response.

## 5. Frontend Workflow

*   **UI Flow**: Built with React and Tailwind CSS for a responsive, modern interface.
*   **State Management**: `AuthContext` manages the global authentication state (user info, tokens). Local component state manages chat history and document lists.
*   **Component Communication**: Props and context are used for data flow. `Toaster` provides visual feedback for actions.
*   **Routing**: `react-router-dom` handles navigation between public (Landing, Login) and private (Chat, Documents) routes.

## 6. Backend Workflow

*   **Request Lifecycle**:
    1.  Request hits Nginx (port 80).
    2.  Nginx proxies to FastAPI Backend.
    3.  FastAPI validates the JWT token.
    4.  The controller logic executes, interacting with Databases or Services.
*   **Service Flow**: The backend delegates specific logic to services:
    *   `WeaviateService`: For vector search and storage.
    *   `LLMService`: For interacting with vLLM.
    *   `RoutingService`: For query intent classification.
*   **Business Logic**: Orchestrates the RAG pipeline: Query -> Intent Detection -> Retrieval -> Augmentation -> LLM Generation.

## 7. Database Workflow

*   **Database Structure**:
    *   **PostgreSQL**: Relational schema for Users, Conversations, Messages, and Document metadata.
    *   **Weaviate**: Vector schema for document chunks and their semantic embeddings.
    *   **Redis**: Message broker for Celery and result backend.
*   **Entity Relationships**:
    *   `User` has many `Conversations` and `Documents`.
    *   `Conversation` has many `Messages`.
    *   `ProcessingTask` is linked 1:1 with a `Document`.
*   **CRUD Flow**: Standard SQLAlchemy patterns for relational data; Weaviate Python Client for vector operations.

## 8. API Workflow

*   **API Architecture**: RESTful API design using FastAPI.
*   **Request/Response Flow**:
    *   Synchronous: CRUD operations (e.g., listing documents).
    *   Asynchronous: Document upload (returns status 202, processing happens in background).
    *   Streaming: `/chat` endpoint uses `StreamingResponse` for real-time AI tokens.
*   **Authentication Flow**: Bearer token in the `Authorization` header.
*   **Error Handling**: Centralized exception handling with structured JSON error responses.

## 9. Authentication & Authorization Workflow

*   **Registration**: User provides email/password -> `bcrypt` hashes password -> Record stored in PostgreSQL.
*   **Login**: Credentials verified -> `python-jose` generates a JWT -> Token stored in browser `localStorage`.
*   **Session Management**: `AuthContext` checks token validity on page load; interceptors handle 401 Unauthorized by redirecting to login.
*   **Permission Handling**: `get_current_admin_user` dependency enforces administrative access for specific endpoints.

## 10. Data Flow Diagram Explanation

*   **Source**: PDF files uploaded by the user or pre-existing datasets.
*   **Processing**:
    1.  `pdf_processor.py` extracts text and detects tables.
    2.  Text is chunked and sent to `SentenceTransformers`.
    3.  Vectors and metadata are stored in `Weaviate`.
*   **Storage**: Metadata in PostgreSQL; Vectors in Weaviate; Physical files in `/uploads`.
*   **Output**: Semantic search results and LLM-generated responses with citations.

## 11. Security Workflow

*   **Authentication**: Robust JWT implementation with configurable expiration.
*   **Authorization**: Scoped access to documents and conversations (multi-tenancy ready).
*   **Data Protection**: Password hashing using `bcrypt`; CORS middleware configuration; restricted file system access for Docker containers.
*   **Considerations**: All data stays within the internal network (no external AI API calls).

## 12. Deployment Workflow

*   **Build Process**: Multi-stage Docker builds for both Frontend and Backend to minimize image size.
*   **Deployment Process**: Orchestrated via `docker-compose.yml`. Supports GPU acceleration (`docker-compose.gpu.yml`) or external vLLM (`docker-compose.external.yml`).
*   **Environment Configuration**: Managed via `.env` file; `config.py` uses Pydantic Settings for type-safe configuration.

## 13. Third-Party Integrations

*   **HuggingFace**: For downloading transformer models (OCR, Embeddings, Table Detection).
*   **EasyOCR**: Specialized library for robust text extraction.
*   **vLLM**: External or containerized engine for high-performance inference.

## 14. Error Handling Workflow

*   **Validation**: Pydantic models validate all incoming API payloads.
*   **Exception Handling**: FastAPI `HTTPException` used for predictable API errors; `try-except` blocks in services with detailed logging.
*   **Logging**: Standard Python `logging` with structured output for easier debugging in Docker logs.

## 15. AI/ML Workflow

*   **Model Usage**:
    *   `EasyOCR` (ResNet + LSTM) for OCR.
    *   `microsoft/table-transformer-detection` for table identification.
    *   `SentenceTransformers` for text embeddings.
    *   `meta-llama/Llama-2` (or similar) for the chat engine.
*   **Inference Pipeline**: `pdf_processor.py` (Ingestion) -> `weaviate_service.py` (Retrieval) -> `llm_service.py` (Generation).

## 16. End-to-End Workflow

1.  **User Upload**: User uploads a PDF via the UI.
2.  **API Receipt**: Backend saves the file and returns a task ID.
3.  **Background Task**: Celery worker picks up the task, performs OCR, detects tables, and chunks the content.
4.  **Indexing**: Worker generates embeddings and inserts them into Weaviate.
5.  **User Query**: User sends a message in the chat.
6.  **Intent Detection**: Semantic Router decides if the query needs "Thinking Mode".
7.  **Retrieval**: Backend queries Weaviate for the top-k relevant chunks.
8.  **Augmentation**: Prompt is constructed with retrieved context.
9.  **Generation**: vLLM streams the response back to the user.
10. **Persistence**: Message and sources are saved to PostgreSQL.

## 17. Sequence Diagrams

### User Authentication
```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant F as React Frontend
    participant B as FastAPI Backend
    participant D as PostgreSQL

    U->>F: Enter Credentials
    F->>B: POST /auth/login
    B->>D: Query User by Email
    D-->>B: User Record (Hashed Pwd)
    B->>B: Verify Password (bcrypt)
    B-->>F: JWT Access Token
    F->>U: Redirect to Dashboard
```

### API Request Lifecycle (Chat)
```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant B as Backend
    participant R as Routing Service
    participant W as Weaviate
    participant V as vLLM

    U->>F: Send Message
    F->>B: POST /chat (JWT)
    B->>R: Classify Intent
    R-->>B: Reasoning Required: True
    B->>W: Vector Search (Semantic)
    W-->>B: Top-K Context Chunks
    B->>V: Generate Stream (Thinking Prompt)
    V-->>F: Chunked Tokens (Stream)
    F-->>U: Display Real-time Response
```

## 18. Architecture Diagrams

### System Architecture Diagram
```mermaid
graph TD
    User((User)) --> Nginx[Nginx Reverse Proxy]
    Nginx --> Frontend[React Frontend]
    Nginx --> Backend[FastAPI Backend]
    Backend --> Postgres[(PostgreSQL)]
    Backend --> Redis[(Redis)]
    Backend --> Weaviate[(Weaviate Vector DB)]
    Backend --> vLLM[vLLM Inference Server]
    Redis <--> Worker[Celery Worker]
    Worker --> EasyOCR[EasyOCR / Transformers]
    Worker --> Weaviate
    Worker --> Postgres
```

### Data Flow Diagram
```mermaid
graph LR
    PDF[PDF Document] --> Upload[API Upload]
    Upload --> FS[File System]
    Upload --> Queue[Redis Queue]
    Queue --> Worker[Celery Worker]
    Worker --> OCR[OCR / Table Detection]
    OCR --> Embedding[Sentence Transformers]
    Embedding --> VectorDB[Weaviate]
    VectorDB --> Search[Semantic Search]
    Search --> LLM[vLLM Generation]
    LLM --> Output[User Response]
```

## 19. Key Observations

*   **Architectural Strengths**: The separation of the heavy document processing (Worker) from the real-time chat (API) ensures a highly responsive system.
*   **Well-Designed Components**: The `SemanticRoutingService` is a highlight, providing a balance between cost/performance and reasoning depth.
*   **Workflow Insights**: The "OCR Ablation" strategy allows for future-proofing, as different extraction models can be compared and swapped without re-architecting the system.

## 20. Conclusion

The **Enterprise RAG System** is a robust, well-architected platform that effectively bridges the gap between raw document data and intelligent enterprise insights. Its workflow is characterized by high-performance asynchronous processing, intelligent intent detection, and a strong commitment to open-source privacy. This documentation serves as a comprehensive map for developers and stakeholders to understand, maintain, and scale the system.
