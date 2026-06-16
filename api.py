# api.py

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import logging
import os
import contextlib

import config
import main as main_module
from retriever import retrieve_relevant_chunks
from answer_generator import get_llm_answer

# Setup logging
logger = logging.getLogger("RAGBackendAPI")

@contextlib.asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting up FastAPI Backend, initializing models...")
    main_module.initialize_models()
    yield
    logger.info("Shutting down FastAPI Backend...")

app = FastAPI(title="RAG Backend API", lifespan=lifespan)

class IndexRequest(BaseModel):
    pdf_directory: str = "data"
    force_reindex: bool = False

class ChatRequest(BaseModel):
    query: str
    top_n: int = config.TOP_N_RETRIEVAL

@app.post("/index")
async def index_documents(request: IndexRequest):
    pdf_dir_basename = os.path.basename(os.path.normpath(request.pdf_directory))
    index_storage_path = os.path.join(config.DEFAULT_INDEX_DIR, f"{pdf_dir_basename}_index")
    
    logger.info(f"Triggered re-indexing for {request.pdf_directory} into {index_storage_path}")
    
    index, texts, metadata = main_module.process_and_index_pdfs(
        request.pdf_directory, 
        index_storage_path, 
        request.force_reindex
    )
    if not index:
        raise HTTPException(status_code=500, detail="Failed to create or load FAISS index.")
    
    return {"status": "success", "message": f"Successfully indexed {len(texts)} chunks."}

@app.post("/chat")
async def chat_endpoint(request: ChatRequest):
    pdf_dir_basename = os.path.basename(os.path.normpath("data"))
    index_storage_path = os.path.join(config.DEFAULT_INDEX_DIR, f"{pdf_dir_basename}_index")
    
    from vector_indexer import load_faiss_index
    index, texts, metadata = load_faiss_index(
        index_storage_path, 
        main_module.embedding_model_instance, 
        index_name=config.DEFAULT_INDEX_NAME
    )
    
    if not index or not texts or not metadata:
        raise HTTPException(status_code=400, detail="Index not found. Please call /index first.")
        
    retrieved_data = retrieve_relevant_chunks(
        request.query, 
        index, 
        texts, 
        metadata, 
        main_module.embedding_model_instance, 
        top_n=request.top_n
    )
    
    final_answer = get_llm_answer(request.query, retrieved_data, main_module.llm_instance_global)
    
    return {
        "answer": final_answer,
        "sources": retrieved_data
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
