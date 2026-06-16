# Advanced PDF Document RAG & OCR Ablation System

An enterprise-grade Retrieval-Augmented Generation (RAG) and Document Parsing system designed for high-performance PDF processing, table detection, comparative OCR ablation, and semantic search. 

This repository bridges two environments:
1. **Developer CLI & Streamlit Toolkit**: Lightweight scripts for rapid local prototyping and evaluation.
2. **Production Enterprise Stack**: A distributed microservices architecture using React, FastAPI, Weaviate vector database, PostgreSQL, Redis, and Celery asynchronous task queues.

---

## 🚀 Key Features

* **Universal OCR & PDF Parsing**: Handles text-native, hybrid, and scanned image-based PDFs using **EasyOCR** for text recognition and layout boundaries.
* **Comparative OCR Ablation Engine**: A dual-pane workspace enabling side-by-side performance profiling of multiple layouts and text models (**Table Transformer**, **EasyOCR**, **Nougat Math/Table OCR**, and **Surya OCR Layout**).
* **Dynamic Hugging Face Model Installation**: A built-in management interface that lets users specify a custom Hugging Face model repository ID to download, cache, and immediately deploy in standard digestion or ablation.
* **Premium Interactive Split-View Document Reader**: A responsive glassmorphic PDF reader that lets users switch between *continuous document scrolls* and *blockwise structured chunk panels* with matching OCR confidence indicators.
* **Semantic Vector Search**: Powered by **Weaviate** and **SentenceTransformers** for high-precision document chunk embeddings.
* **Distributed Async Architecture**: Redis and Celery handles long-running ingestion, dynamic hardware scaling, and page parsing task queues asynchronously without blocking client requests.
* **Hardware-Aware Acceleration**: Fully compatible with GPU environments, supporting dynamic device targeting across **CPU**, **CUDA (NVIDIA)**, and **MPS (Apple Silicon)**.

---

## 🏗️ Architecture Stack

| Layer | Component | Technology | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend** | UI Shell | React 18, TypeScript, Tailwind CSS | Frosted-glass UI with real-time SSE progress streaming, multi-page layout tabs, and responsive layout sidebars. |
| **API Backend** | Server Gateway | FastAPI, Python 3.10 | Handles API routes, streaming token generation, dynamic model downloads, and task dispatching. |
| **Database** | Metadata Store | PostgreSQL | Manages user authentication (JWT + bcrypt), document indices, chat conversation history, and model cache keys. |
| **Vector Index** | Semantic Memory | Weaviate | Stores chunks, structural layouts, bounding boxes, and embeddings for high-dimensional vector search. |
| **Queue & Cache** | Message Broker | Redis | Operates Celery task queuing and background event caching. |
| **Task Workers** | Processing Queue | Celery (Solo / Multi pool) | Executes offline PDF rendering, chunking, layout/table model evaluation, and index updates. |

---

## 📂 Project Structure

```bash
├── enterprise/
│   ├── backend/                # FastAPI Application Server
│   │   ├── main.py             # App router, SSE progress, and API endpoints
│   │   ├── config.py           # Configuration parameters and settings
│   │   ├── models.py           # SQLAlchemy database schemas
│   │   ├── services/           # OCR ablation wrappers and Weaviate index handlers
│   │   └── tasks/              # Celery task definitions (pdf_processor.py)
│   ├── frontend/               # React SPA Dashboard
│   │   ├── src/pages/          # Chat, Documents, Landing, and OcrAblation views
│   │   ├── src/api/client.ts   # Axios API client bindings
│   │   └── Dockerfile          # Production multi-stage Nginx build configuration
│   ├── nginx/                  # Nginx Reverse Proxy routing (/api and frontend)
│   └── docker-compose.yml      # Multi-container orchestration configurations
│
├── config.py                   # Local CLI configuration settings
├── pdf_parser.py               # Local EasyOCR and table detection modules
├── vector_indexer.py           # Local FAISS index building and loading script
├── retriever.py                # Local search similarity logic
├── answer_generator.py         # Local prompt formatting and LLM completion utility
├── main.py                     # Developer CLI entry point
├── app.py                      # Streamlit UI Playground
└── requirements.txt            # Local Python dependencies
```

---

## 🛠️ Setup & Running

### Option A: Running the Developer CLI / Streamlit App

#### 1. System Prerequisites
Ensure you have `poppler-utils` installed for PDF rendering (`pdf2image`):
* **Linux (Ubuntu/Debian)**: `sudo apt-get update && sudo apt-get install -y poppler-utils`
* **macOS**: `brew install poppler`

#### 2. Local Setup
Create a virtual environment and install requirements:
```bash
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

#### 3. Environment Variables
Create a `.env` file in the root directory:
```env
HF_TOKEN="your_huggingface_api_token"
```

#### 4. Run CLI and Streamlit
* **Run CLI query**:
  ```bash
  python main.py /path/to/pdf_directory --query "What is the main topic?"
  ```
* **Launch Streamlit Web App**:
  ```bash
  streamlit run app.py
  ```

---

### Option B: Deploying the Enterprise Stack (Docker)

#### 1. Configure the Environment
Navigate to the `enterprise/` directory and configure settings:
```bash
cd enterprise
cp .env.example .env
# Set JWT_SECRET, HF_TOKEN, and target hardware device environment settings
```

#### 2. Start Services
Boot the PostgreSQL database, Redis broker, Weaviate vector engine, FastAPI server, Celery worker, and Nginx reverse proxy:
```bash
docker-compose up -d --build
```
* Access the main web dashboard at `http://localhost:3000` (routed via Nginx proxy).
* Explore the interactive FastAPI OpenAPI documentation at `http://localhost:8000/docs`.

---

## 📈 Ablation Model Setup & Ingestion

### Dynamic Model Download
Using the **OCR Ablation screen** under the Left Column sidebar:
1. Input any object-detection repository ID from Hugging Face (e.g., `facebook/detr-resnet-50` or `microsoft/table-transformer-structure-recognition`).
2. Select your device (CPU, CUDA, or MPS) and click **Install Model**.
3. Once completed, select your new model from the **Table / Layout Model** dropdown in the dashboard controls to run evaluation comparisons immediately on your PDF pages!

### Auto-Logging
All output results processed in standard library digestion or comparative ablation are systematically exported to the document volume:
* **Standard Logs**: `{pdf_path}_ocr_output.json` (machine-readable layout) and `{pdf_path}_ocr_output.txt` (structured text content).
* **Ablation Logs**: `{pdf_path}_ocr_ablation_output.json` and `{pdf_path}_ocr_ablation_output.txt` (side-by-side performance logs of all 4 engines).