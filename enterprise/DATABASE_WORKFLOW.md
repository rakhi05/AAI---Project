# Exhaustive Database Architecture & Workflow Documentation

This document provides an in-depth, production-ready specification of the **Enterprise RAG System (AI @ AAI)** database architecture. It details the schema layouts, relational dependencies, vector structures, step-by-step transactions, and production-grade optimization recommendations.

---

## 1. Architectural Overview & Hybrid Storage Philosophy

To deliver high-performance semantic search with bulletproof audit trails, the system implements a **hybrid database model**:

```
                  ┌──────────────────────────────┐
                  │        Client Browser        │
                  └──────────────┬───────────────┘
                                 │ HTTP / JSON
                                 ▼
                  ┌──────────────────────────────┐
                  │       FastAPI Backend        │
                  └──────────────┬───────────────┘
                                 │
         ┌───────────────────────┼───────────────────────┐
         │ Relational Writes     │ Semantic Search       │ Enqueue Tasks
         ▼                       ▼                       ▼
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   PostgreSQL    │     │    Weaviate     │     │      Redis      │
│ (Metadata/Auth) │     │ (Vector Chunks) │     │  (Celery Queue) │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

### Why use a Hybrid Database Model?
1.  **Transactional Integrity (PostgreSQL):** Relational databases are designed for ACID compliance. User credentials, billing/role scopes, chat logs, and task statuses must remain strictly consistent and relational.
2.  **Dense Retrieval (Weaviate):** Standard databases are poor at searching concepts. Weaviate indices store 384-dimensional floating-point vectors representing semantic meaning, allowing users to query "What are the rules for flight safety?" and matching paragraphs that discuss "aviation precautions" even without exact keyword matches.
3.  **Job Orchestration (Redis):** PDF parsing and OCR computation can take minutes. Redis works as an in-memory queue broker to offload heavy lifting to Celery without locking the API database.

---

## 2. PostgreSQL Relational Schema Specification

PostgreSQL stores users, chat sessions, individual message history, document metadata, and background celery statuses.

### Entity-Relationship Diagram (ERD)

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

    users ||--o{ conversations : "initiates"
    users ||--o{ documents : "uploads"
    conversations ||--o{ messages : "contains"
    documents ||--|| processing_tasks : "spawns"
```

### Detailed Table Definitions

#### A. Table: `users`
Tracks user credentials and administrative access levels.
*   `id` (Integer, PK): Auto-incrementing unique user identifier.
*   `email` (String, Unique Index, Nullable=False): Login username.
*   `hashed_password` (String, Nullable=False): BCrypt-encrypted pass key.
*   `full_name` (String, Nullable=True): Display name.
*   `is_active` (Boolean, Default=True): Allows suspending accounts.
*   `is_admin` (Boolean, Default=False): Grants CMS editing and bulk control rights.
*   `created_at` (DateTime, Default=UTC): User creation timestamp.

#### B. Table: `conversations`
Represents an individual chat session container initiated by a user.
*   `id` (Integer, PK): Auto-incrementing unique thread identifier.
*   `user_id` (Integer, FK -> `users.id`): Links to the owning user.
*   `title` (String, Nullable=True): Thread title (usually auto-extracted from the first message).
*   `document_ids` (JSON, Nullable=True): A list of integer IDs representing the documents this chat is scoped to search against.
*   `created_at` / `updated_at` (DateTime): Audit timestamps. `updated_at` is updated automatically on new messages.

#### C. Table: `messages`
The log of questions asked and answers returned.
*   `id` (Integer, PK): Auto-incrementing unique message identifier.
*   `conversation_id` (Integer, FK -> `conversations.id`): Associated conversation thread.
*   `role` (String, Nullable=False): Role flag, either `'user'` or `'assistant'`.
*   `content` (Text, Nullable=False): Raw text payload (with thinking tags parsed out for frontend layout).
*   `sources` (JSON, Nullable=True): An audit array of cited vector chunks from Weaviate:
    ```json
    [
      {
        "text": "Chunk text paragraph...",
        "source": "manual_101.pdf",
        "page": 14,
        "score": 0.892
      }
    ]
    ```
*   `created_at` (DateTime): Creation timestamp.

#### D. Table: `documents`
Tracks document assets uploaded to the system filesystem.
*   `id` (Integer, PK): Auto-incrementing document ID.
*   `filename` (String): Unique system name saved to storage (prefixed with timestamps).
*   `original_filename` (String): User's original file upload name.
*   `file_path` (String): Local absolute storage path.
*   `file_size` (Integer): Bytes count.
*   `mime_type` (String): File type (PDF restriction enforced).
*   `status` (String): Core state machine status: `'pending'`, `'processing'`, `'completed'`, or `'failed'`.
*   `error_message` (Text): Stack traces if parsing fails.
*   `chunk_count` (Integer): Total Weaviate indices spawned.
*   `processed_at` (DateTime): Ingestion completion timestamp.
*   `created_by` (Integer, FK -> `users.id`): File uploader.
*   `created_at` (DateTime): File creation timestamp.

#### E. Table: `processing_tasks`
Monitors Celery async workers and records ingestion progress.
*   `id` (Integer, PK): Auto-incrementing database task primary key.
*   `document_id` (Integer, FK -> `documents.id`): Associated document file.
*   `celery_task_id` (String, Unique Index): Unique UUID identifier returned by Celery.
*   `status` (String, Default='pending'): Queue state.
*   `progress` (Integer, Default=0): 0 to 100 integer representing the parsing progress.
*   `result` (JSON, Nullable=True): Log responses, model usage, or warnings.
*   `created_at` / `completed_at` (DateTime): Task execution timestamps.

---

## 3. Weaviate Semantic Vector Schema Specification

Weaviate stores high-dimensional embeddings and executes fast cosine similarity searches.

### Class Schema: `DocumentChunk`

```
┌────────────────────────────────────────────────────────────────┐
│                   Weaviate: DocumentChunk                       │
├────────────────────────────────────────────────────────────────┤
│  UUID (Deterministic UUID5)                                    │
│  Vector (384-dimensional float array)                          │
├────────────────────────────────────────────────────────────────┤
│  text (dataType: "text")                                       │
│  source_pdf (dataType: "string")                               │
│  page_number (dataType: "string")                              │
│  document_id (dataType: "int")                                 │
│  chunk_type (dataType: "string") -> "text" | "table"           │
│  metadata (dataType: "object")                                 │
│    ├── page (dataType: "int")                                  │
│    └── source (dataType: "text")                               │
└────────────────────────────────────────────────────────────────┘
```

*   **Class Identifier:** `DocumentChunk`
*   **Vectorization Configuration:** `none`. The backend generates embeddings locally and passes the vector arrays directly to bypass Weaviate internal vectorizers.
*   **Deduplication:** Utilizes `UUID5` hashes based on `f"{document_id}_{chunk_index}_{text[:100]}"` to prevent indexing duplication if processing runs multiple times.

---

## 4. Ingestion Data Flow Architecture (Step-by-Step)

The diagram below details the database state changes and processing stages that occur when a PDF is uploaded.

```
[ User UI ] 
    │ 
    │ 1. Uploads PDF (POST /documents/upload)
    ▼
[ FastAPI Backend ]
    │
    ├─► 2. Writes PDF file to local disk (./uploads)
    │
    ├─► 3. Write Document record to PostgreSQL (status='pending')
    │      │
    │      ▼
    │   [ PostgreSQL: documents table ]
    │
    ├─► 4. Triggers background worker via Redis
    │      │
    │      ▼
    │   [ Redis: pdf_processing queue ] ──► [ Celery Worker ]
    │                                              │
    ├─► 5. Write task metadata to PostgreSQL       │ 6. Updates Postgres status='processing'
    │      │                                       ├─► [ PostgreSQL: processing_tasks ]
    │      ▼                                       │
    │   [ PostgreSQL: processing_tasks table ]     │ 7. Extracts PDF contents
    │                                              │    (PyMuPDF / EasyOCR / nougat)
    ▼                                              │
[ Returns 202 Accepted to UI ]                     │ 8. Generates 384d Embeddings
                                                   │    (sentence-transformers)
                                                   │
                                                   ├─► 9. Batch Vector Insertion
                                                   │      │
                                                   │      ▼
                                                   │   [ Weaviate: DocumentChunk ]
                                                   │
                                                   └─► 10. Update states to 'completed'
                                                          │
                                                          ├─► [ PostgreSQL: documents ]
                                                          └─► [ PostgreSQL: processing_tasks ]
```

---

## 5. Chat Retrieval & Context Injection Workflow

The sequence diagram below traces how user prompts query Weaviate and log transactional states in PostgreSQL.

```mermaid
sequenceDiagram
    autonumber
    participant Client as Client Browser
    participant API as FastAPI Backend
    participant Postgres as PostgreSQL
    participant Weaviate as Weaviate Vector Store
    participant LLM as LLM Inference Server

    Client->>API: POST /chat (query, conversation_id, document_ids)
    
    rect rgb(240, 248, 255)
        Note over API, Postgres: 1. Fetch Chat Context History
        API->>Postgres: SELECT * FROM messages WHERE conversation_id = X ORDER BY created_at
        Postgres-->>API: Chat History array (List of queries & answers)
    end

    rect rgb(245, 245, 245)
        Note over API, Weaviate: 2. Semantic Context Retrieval
        API->>API: Embed user query into 384d float array
        API->>Weaviate: Query class DocumentChunk nearVector={...} filters={document_id IN [...]}
        Weaviate-->>API: Returns Top-K matching chunks (text, source_pdf, page, similarity score)
    end

    rect rgb(255, 240, 245)
        Note over API, LLM: 3. Answer Streaming
        API->>API: Compile Prompts (System Prompt + History + Semantic Context + Query)
        API->>LLM: Stream completions (HTTP StreamingResponse)
        LLM-->>API: Yield answer tokens
        API-->>Client: Yield Server-Sent Events (SSE)
    end

    rect rgb(240, 255, 240)
        Note over API, Postgres: 4. Log Persistence
        API->>Postgres: INSERT INTO messages (conversation_id, role='user', content=query)
        API->>Postgres: INSERT INTO messages (conversation_id, role='assistant', content=answer, sources=JSON)
        API->>Postgres: UPDATE conversations SET updated_at = NOW() WHERE id = X
    end
```

---

## 6. Authentication & Signup Database Workflows

This section outlines how user accounts are registered, verified, and secured at the database layer during the Signup and Login phases.

### A. Signup (Registration) Flow
Creates a new record in the PostgreSQL `users` table while securing passwords.

```mermaid
sequenceDiagram
    autonumber
    participant User as User (Browser)
    participant API as FastAPI Backend
    participant Postgres as PostgreSQL (users table)

    User->>API: POST /auth/register (email, password, full_name)
    API->>Postgres: SELECT id FROM users WHERE email = input_email
    alt Email already exists
        Postgres-->>API: User record found
        API-->>User: 400 Bad Request ("Email already registered")
    else Email is unique
        Postgres-->>API: No record found
        API->>API: Hash password using BCrypt (Salt + Unicode block)
        API->>API: Check if email is in ADMIN_EMAILS config
        API->>Postgres: INSERT INTO users (email, hashed_password, full_name, is_admin)
        Postgres-->>API: User record committed
        API-->>User: 200 OK (UserResponse JSON - excludes password)
    end
```

1.  **Deduplication Check:** When the signup form is submitted, the API queries PostgreSQL's `users` table to ensure the email is unique. If a record matches, registration is aborted.
2.  **Password Security:** The user's plain-text password is encrypted via the **BCrypt** hashing algorithm (`bcrypt.hashpw`), creating a secure cryptographic salt to safeguard passwords against database breach vulnerabilities.
3.  **Role Classification:** The uploader's email is cross-referenced with `ADMIN_EMAILS` defined in configuration setting. If a match occurs, the `is_admin` column is set to `True` (giving access to site configuration modifications).
4.  **Database Commit:** The row is written to PostgreSQL.

### B. Login & Session Token Verification
Authenticates user login data against saved databases and issues signed session JWT tokens.

```mermaid
sequenceDiagram
    autonumber
    participant User as User (Browser)
    participant API as FastAPI Backend
    participant Postgres as PostgreSQL (users table)

    User->>API: POST /auth/login (email, password)
    API->>Postgres: SELECT * FROM users WHERE email = input_email
    alt User not found
        Postgres-->>API: No record found
        API-->>User: 401 Unauthorized ("Incorrect email or password")
    else User record exists
        Postgres-->>API: Returns user record with hashed_password
        API->>API: Verify password using BCrypt comparison (bcrypt.checkpw)
        alt Password verification fails
            API-->>User: 401 Unauthorized
        else Password verification succeeds
            API->>API: Sign JSON Web Token (JWT) using JWT_SECRET (sub = email)
            API-->>User: 200 OK (access_token, token_type = "bearer")
        end
    end
```

1.  **Verify Password:** On login, the backend fetches the matching user row from PostgreSQL and validates the password by matching the inputted text against the cached BCrypt hash.
2.  **Generate Session Token:** If authentication succeeds, the backend signs a JSON Web Token (JWT) using the `jose.jwt` library, embedding the subject claim (`"sub": user.email`) and an expiration timestamp.
3.  **Request Guard (Dependency Injection):** For subsequent authenticated server operations, the frontend sends the token inside the `Authorization: Bearer <token>` header. The FastAPI dependency `get_current_active_user` decodes the token, queries PostgreSQL to verify the user exists, matches scopes, and validates their `is_active` status before processing endpoints.

---

## 7. Intermediate OCR Caching Strategy

To avoid redundant heavy model computation (VRAM usage), the ingestion pipeline implements a filesystem-based caching layer:
*   **The Cache file:** Generated dynamically as `{pdf_path}_ocr_raw.json` whenever the user runs an ablation test or indexes a page.
*   **Fast-Ingestion Mode:** When the Celery worker triggers a document upload, it checks for this file. If it exists, it reads the coordinate blocks directly rather than loading Nougat or Surya predictors, cutting page extraction time from ~10 seconds to <0.1 seconds.

---

## 8. Advanced Database Enhancement Opportunities (Production Roadmap)

To scale this project to an enterprise level hosting thousands of documents and concurrent users, the following database enhancements are recommended:

### 1. Connection Pooling Layer (PgBouncer)
*   **Concept:** While SQLAlchemy provides connection pooling, spawning multiple FastAPI worker containers will multiply database connections, leading to `too many connections for role` errors.
*   **Enhancement:** Place **PgBouncer** between FastAPI and PostgreSQL. Configure it in `transaction mode` to share a small pool of database connections across hundreds of backend processes.

### 2. Weaviate Multi-Tenancy for Department Isolation
*   **Concept:** Currently, document scoping is handled via search filters: `document_id IN [...]`. As data scales, filtering in large flat indexes gets slow, and any leakage is a security risk.
*   **Enhancement:** Enable **Weaviate Multi-Tenancy** in the schema. When a user uploads a file, it gets assigned to a tenant (e.g., department ID). Searches are conducted inside isolated tenant vector indexes, increasing speed and guaranteeing data security.
    ```json
    "multiTenancyConfig": {
        "enabled": true
    }
    ```

### 3. Semantic Caching with Redis
*   **Concept:** Frequently asked questions (e.g., "What is the security check procedure?") result in identical database queries and expensive GPU LLM generations.
*   **Enhancement:** Set up a **Semantic Cache** (using Redis or GPTCache). When a user submits a query, embed it and search Redis cache vectors. If a similar question exists (certainty > 0.96), return the cached answer immediately. This cuts response times to <10ms and eliminates GPU overhead.

### 4. Database Schema Migrations (Alembic)
*   **Concept:** Modifying tables in SQL (e.g., adding user properties) is impossible using `Base.metadata.create_all` without dropping existing tables and losing production data.
*   **Enhancement:** Integrate **Alembic**. Developers write incremental migration scripts (e.g., `alembic upgrade head`) to roll out relational database changes seamlessly.

---

## 9. Key Code Implementation Patterns

### SQLAlchemy Database Session Lifecycle
The backend uses dependency injection to ensure database sessions open and close reliably:

```python
# database.py L80-85
def get_db():
    db = SessionLocal()
    try:
        yield db  # Sessions are injected into endpoint controllers
    finally:
        db.close() # Ensures DB connection pools clean up automatically
```

### Deterministic Weaviate UUID Generation
Deterministic UUIDs ensure duplicate text chunks do not bloat memory if files are re-processed:

```python
# weaviate_service.py L75-82
from weaviate.util import generate_uuid5

# Generates consistent UUID based on doc ID, index, and text snippet
uuid = generate_uuid5(f"{document_id}_{chunk_index}_{text[:100]}")
```
