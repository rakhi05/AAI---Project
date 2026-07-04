# Project Run Commands & Architecture Reference

This document lists the standard Docker Compose commands to start, stop, restart, or clean the RAG application service stack, along with a high-level component layout.

---

## 🚀 Running the Project

Navigate to the project folder first:
```powershell
cd "C:\Users\Prateek\Desktop\AAI\AAI-RAG-VLLMTEST-BRANCH-vllmtest\enterprise"
```

### 1. Build and Start (First-Time Setup)
To build all images and start the services in the background:
```powershell
docker compose up -d --build
```

### 2. Standard Start (Subsequent Runs)
To start services in the background:
```powershell
docker compose up -d
```
To run services in the foreground (showing logs):
```powershell
docker compose up
```

### 3. Restart Services
To restart all running containers:
```powershell
docker compose restart
```

### 4. Stop Services
To stop running containers:
```powershell
docker compose down
```

### 5. Fresh Start (Wipe Data & Re-build)
To stop, delete all databases, persistent volumes, and start fresh:
```powershell
docker compose down -v
docker compose up -d --build
```

---

## 🌐 Network Ports Quick Reference

* **React Frontend**: [http://localhost:3001](http://localhost:3001)
* **Nginx Reverse Proxy**: [http://localhost](http://localhost) (port 80)
* **FastAPI Backend API**: [http://localhost:8000](http://localhost:8000)
* **Weaviate DB**: [http://localhost:8085](http://localhost:8085)
* **PostgreSQL**: Port 5432
* **Redis Task Broker**: Port 6379

---

## 📐 System Architecture Diagram

```text
                  ┌────────────────────────────────────────┐
                  │           Nginx (Port 80 Proxy)        │
                  └───────────────────┬────────────────────┘
                                      │
               ┌──────────────────────┴──────────────────────┐
               ▼                                             ▼
┌──────────────────────────────┐              ┌──────────────────────────────┐
│  React Frontend (Port 3001)  │              │  FastAPI Backend (Port 8000) │
└──────────────────────────────┘              └──────────────┬───────────────┘
                                                             │
                  ┌─────────────────┬────────────────────────┼────────────────────────┐
                  ▼                 ▼                        ▼                        ▼
         ┌────────────────┐ ┌────────────────┐      ┌────────────────┐      ┌────────────────┐
         │   PostgreSQL   │ │    Weaviate    │      │  Celery Worker │      │      vLLM      │
         │ (Metadata/Auth)│ │ (Vector Store) │      │ (PDF Ingestion)│      │  (Inference)   │
         └────────────────┘ └────────────────┘      └────────┬───────┘      └────────────────┘
                                                             │
                                                             ▼
                                                    ┌────────────────┐
                                                    │     Redis      │
                                                    │ (Task Broker)  │
                                                    └────────────────┘
```
