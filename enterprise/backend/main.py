from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File, BackgroundTasks, Form, Request, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.security import HTTPBearer
from sqlalchemy.orm import Session
from typing import List, Optional
import os
import shutil
import json
from datetime import datetime
import logging

from config import get_settings
from database import get_db, init_db, SessionLocal, User, Conversation, Message, Document, ProcessingTask
from auth import (
    authenticate_user, 
    create_access_token, 
    get_current_active_user,
    get_current_admin_user,
    get_password_hash
)
from models import (
    UserCreate, UserLogin, UserResponse, Token,
    DocumentResponse, ProcessingStatus,
    ConversationCreate, ConversationResponse,
    MessageCreate, MessageResponse, ChatRequest,
    SearchRequest, SearchResponse, SearchResult
)
from services.weaviate_service import get_weaviate_service
from services.llm_service import get_llm_service
from tasks.pdf_processor import process_pdf_task
from celery.result import AsyncResult
from celery_app import celery_app

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

settings = get_settings()
security = HTTPBearer()

app = FastAPI(
    title="Enterprise RAG API",
    description="Enterprise-grade RAG system with vLLM and Weaviate",
    version="1.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:[0-9]+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup event
@app.on_event("startup")
async def startup_event():
    init_db()
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    db = SessionLocal()
    try:
        admin_emails = [e.strip().lower() for e in settings.ADMIN_EMAILS.split(",")]
        for email in admin_emails:
            user = db.query(User).filter(User.email == email).first()
            if user and not user.is_admin:
                user.is_admin = True
                db.commit()
                logger.info(f"Promoted existing user {email} to admin")
    except Exception as e:
        logger.error(f"Failed to check/promote admin on startup: {e}")
    finally:
        db.close()

# Health check
@app.get("/health")
async def health_check():
    return {"status": "healthy"}

# Auth endpoints
@app.post("/auth/register", response_model=UserResponse)
async def register(user: UserCreate, db: Session = Depends(get_db)):
    """Register a new user"""
    db_user = db.query(User).filter(User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = get_password_hash(user.password)
    admin_emails = [e.strip().lower() for e in settings.ADMIN_EMAILS.split(",")]
    is_admin = user.email.lower() in admin_emails
    new_user = User(
        email=user.email,
        hashed_password=hashed_password,
        full_name=user.full_name,
        is_admin=is_admin
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.post("/auth/login", response_model=Token)
async def login(user: UserLogin, db: Session = Depends(get_db)):
    """Login and get access token"""
    user = authenticate_user(db, user.email, user.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(data={"sub": user.email})
    return {"access_token": access_token}

@app.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_active_user)):
    """Get current user info"""
    return current_user

# Document endpoints
@app.post("/documents/upload", response_model=DocumentResponse)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    table_model: Optional[str] = Form(None),
    device: Optional[str] = Form("cpu"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Upload a PDF document"""
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")
    
    # Save file
    timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
    filename = f"{timestamp}_{file.filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Create document record
    document = Document(
        filename=filename,
        original_filename=file.filename,
        file_path=file_path,
        file_size=os.path.getsize(file_path),
        mime_type=file.content_type,
        status="pending",
        created_by=current_user.id
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    
    import fitz
    import time
    page_count = 1
    try:
        doc = fitz.open(file_path)
        page_count = len(doc)
        doc.close()
    except Exception as e:
        logger.error(f"Failed to read page count for upload: {e}")

    import torch
    if device == "cpu" and torch.cuda.is_available():
        device = "cuda"
    
    # Auto-switch between Local BackgroundTask (<= 2 pages) and Celery Worker (> 2 pages)
    if page_count <= 2:
        logger.info(f"Document has {page_count} page(s). Processing synchronously on the Backend (Computer Service).")
        background_tasks.add_task(process_pdf_task, document.id, file_path, table_model, device)
        
        processing_task = ProcessingTask(
            document_id=document.id,
            celery_task_id=f"local_{document.id}_{int(time.time())}",
            status="processing",
            progress=10
        )
    else:
        logger.info(f"Document has {page_count} page(s). Delegating to Celery Worker (Worker Service).")
        task = process_pdf_task.delay(document.id, file_path, table_model, device)
        
        processing_task = ProcessingTask(
            document_id=document.id,
            celery_task_id=task.id,
            status="pending",
            progress=10
        )

    db.add(processing_task)
    db.commit()
    
    return document

@app.get("/documents", response_model=List[DocumentResponse])
async def list_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """List all documents"""
    documents = db.query(Document).order_by(Document.created_at.desc()).all()
    
    # Enrich documents with progress and status_text from ProcessingTask
    for doc in documents:
        task = db.query(ProcessingTask).filter(ProcessingTask.document_id == doc.id).first()
        progress = 0
        status_text = ""
        if task:
            progress = task.progress or 0
            if task.result and isinstance(task.result, dict):
                status_text = task.result.get("status_text", "")
            elif task.status == "completed":
                status_text = "Completed"
            elif task.status == "failed":
                status_text = "Failed"
            elif task.status == "processing" and not status_text:
                status_text = "Processing..."
                
        doc.progress = progress
        doc.status_text = status_text
        
    return documents

# Bulk delete documents
@app.delete("/documents")
async def delete_all_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Delete all documents"""
    documents = db.query(Document).all()
    weaviate_service = get_weaviate_service()
    
    for doc in documents:
        # Check permissions: only creator or admin can delete
        if doc.created_by != current_user.id and not current_user.is_admin:
            continue
            
        try:
            weaviate_service.delete_document_chunks(doc.id)
        except Exception as e:
            logger.error(f"Failed to delete Weaviate chunks for doc {doc.id}: {e}")
        
        if os.path.exists(doc.file_path):
            try:
                os.remove(doc.file_path)
            except Exception as e:
                logger.error(f"Failed to remove file {doc.file_path}: {e}")
                
        ocr_raw_path = f"{doc.file_path}_ocr_raw.json"
        if os.path.exists(ocr_raw_path):
            try:
                os.remove(ocr_raw_path)
            except Exception as e:
                logger.error(f"Failed to remove ocr_raw file {ocr_raw_path}: {e}")

        # Also revoke any active Celery tasks for this document and delete the processing tasks from the database
        tasks = db.query(ProcessingTask).filter(ProcessingTask.document_id == doc.id).all()
        for task in tasks:
            if task.celery_task_id:
                try:
                    celery_app.control.revoke(task.celery_task_id, terminate=True, signal='SIGKILL')
                except Exception as e:
                    logger.error(f"Failed to revoke task {task.celery_task_id}: {e}")
        
        db.query(ProcessingTask).filter(ProcessingTask.document_id == doc.id).delete(synchronize_session=False)
        db.flush()

        db.delete(doc)
    db.commit()
    return {"message": "All authorized documents deleted successfully"}

# Bulk stop processing
@app.post("/documents/stop-all")
async def stop_all_documents_processing(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Stop processing for all documents in pending or processing status"""
    active_docs = db.query(Document).filter(Document.status.in_(["pending", "processing"])).all()
    
    for doc in active_docs:
        task = db.query(ProcessingTask).filter(ProcessingTask.document_id == doc.id).first()
        if task and task.celery_task_id:
            try:
                celery_app.control.revoke(task.celery_task_id, terminate=True, signal='SIGKILL')
                logger.info(f"Revoked Celery task {task.celery_task_id} for document {doc.id}")
            except Exception as e:
                logger.error(f"Failed to revoke task {task.celery_task_id}: {e}")
        
        doc.status = "failed"
        doc.error_message = "Processing stopped by user."
        
    db.commit()
    return {"message": "All active processing tasks stopped successfully"}

# Individual stop processing
@app.post("/documents/{document_id}/stop")
async def stop_document_processing(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Stop the processing of a document by revoking its Celery task"""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
        
    task = db.query(ProcessingTask).filter(ProcessingTask.document_id == document_id).first()
    if task and task.celery_task_id:
        try:
            celery_app.control.revoke(task.celery_task_id, terminate=True, signal='SIGKILL')
            logger.info(f"Revoked Celery task {task.celery_task_id} for document {document_id}")
        except Exception as e:
            logger.error(f"Failed to revoke task {task.celery_task_id}: {e}")
            
    document.status = "failed"
    document.error_message = "Processing stopped by user."
    db.commit()
    return {"message": "Processing stopped successfully"}

@app.get("/documents/{document_id}", response_model=DocumentResponse)
async def get_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get document details"""
    document = db.query(Document).filter(
        Document.id == document_id
    ).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@app.get("/documents/{document_id}/status")
async def get_document_status(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get document processing status"""
    document = db.query(Document).filter(
        Document.id == document_id
    ).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Get Celery task status
    task = db.query(ProcessingTask).filter(
        ProcessingTask.document_id == document_id
    ).first()
    
    celery_status = None
    progress = 0
    if task and task.celery_task_id:
        if task.celery_task_id.startswith("local_"):
            progress = task.progress or 0
            status_map = {
                "pending": "PENDING",
                "processing": "PROGRESS",
                "completed": "SUCCESS",
                "failed": "FAILURE"
            }
            celery_status = status_map.get(task.status, task.status.upper() if task.status else "PENDING")
        else:
            celery_result = AsyncResult(task.celery_task_id, app=celery_app)
            celery_status = celery_result.status
            if celery_result.info and isinstance(celery_result.info, dict):
                progress = celery_result.info.get('progress', 0)
    
    return {
        "document_id": document_id,
        "document_status": document.status,
        "chunk_count": document.chunk_count,
        "celery_status": celery_status,
        "progress": progress,
        "error_message": document.error_message
    }

@app.delete("/documents/{document_id}")
async def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Delete a document"""
    document = db.query(Document).filter(
        Document.id == document_id
    ).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Only allow deletion by the creator or an admin
    if document.created_by != current_user.id and not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Not authorized to delete this document")
    
    # Also revoke any active Celery tasks for this document and delete the processing tasks from the database
    tasks = db.query(ProcessingTask).filter(ProcessingTask.document_id == document_id).all()
    for task in tasks:
        if task.celery_task_id:
            try:
                celery_app.control.revoke(task.celery_task_id, terminate=True, signal='SIGKILL')
            except Exception as e:
                logger.error(f"Failed to revoke task {task.celery_task_id}: {e}")
                
    db.query(ProcessingTask).filter(ProcessingTask.document_id == document_id).delete(synchronize_session=False)
    db.flush()
    
    # Delete from Weaviate
    weaviate_service = get_weaviate_service()
    weaviate_service.delete_document_chunks(document_id)
    
    # Delete file
    if os.path.exists(document.file_path):
        try:
            os.remove(document.file_path)
        except Exception as e:
            logger.error(f"Failed to remove file {document.file_path}: {e}")
            
    ocr_raw_path = f"{document.file_path}_ocr_raw.json"
    if os.path.exists(ocr_raw_path):
        try:
            os.remove(ocr_raw_path)
        except Exception as e:
            logger.error(f"Failed to remove ocr_raw file {ocr_raw_path}: {e}")
    
    # Delete from DB
    db.delete(document)
    db.commit()
    
    return {"message": "Document deleted successfully"}

@app.get("/documents/{document_id}/pdf")
async def get_document_pdf(
    document_id: int,
    request: Request,
    token: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """Download/Stream the original PDF file of a document"""
    from auth import verify_token
    from fastapi import status
    
    user_email = None
    if token:
        user_email = verify_token(token)
    else:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            bearer_token = auth_header.split(" ")[1]
            user_email = verify_token(bearer_token)
            
    if not user_email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials"
        )
        
    user = db.query(User).filter(User.email == user_email).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User is inactive or not found")

    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    target_path = document.file_path
    if not os.path.exists(target_path):
        fallback_path = os.path.join(settings.UPLOAD_DIR, document.original_filename)
        if os.path.exists(fallback_path):
            target_path = fallback_path
        else:
            raise HTTPException(status_code=404, detail="PDF file not found on disk")
        
    from fastapi.responses import FileResponse
    return FileResponse(
        target_path,
        media_type="application/pdf",
        headers={"Content-Disposition": f"inline; filename={document.original_filename}"}
    )

@app.get("/documents/{document_id}/extracted-text")
async def get_document_extracted_text(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get the corresponding text of the document as decoded by tabular + OCR model"""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
        
    weaviate_service = get_weaviate_service()
    chunks = weaviate_service.get_document_chunks(document_id)
    
    # Also check if raw OCR ablation outputs exist, to return high-fidelity data
    ocr_raw_path = f"{document.file_path}_ocr_raw.json"
    ocr_raw = None
    if os.path.exists(ocr_raw_path):
        try:
            with open(ocr_raw_path, "r", encoding="utf-8") as f:
                ocr_raw = json.load(f)
        except Exception as e:
            logger.error(f"Failed to read ocr_raw file: {e}")
            
    return {
        "document_id": document_id,
        "filename": document.original_filename,
        "status": document.status,
        "chunks": chunks,
        "ocr_raw": ocr_raw
    }

@app.get("/documents/{document_id}/page-count")
async def get_document_page_count(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get the page count of a document"""
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
        
    target_path = document.file_path
    if not os.path.exists(target_path):
        fallback_path = os.path.join(settings.UPLOAD_DIR, document.original_filename)
        if os.path.exists(fallback_path):
            target_path = fallback_path
        else:
            raise HTTPException(status_code=404, detail="PDF file not found on disk")
            
    import fitz
    try:
        doc = fitz.open(target_path)
        page_count = len(doc)
        doc.close()
        return {"page_count": page_count}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read PDF: {str(e)}")

# OCR Ablation endpoint
@app.post("/ocr/ablate")
async def ocr_ablate(
    request_data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Run comparative OCR ablation on a specific document page with live progress streaming"""
    doc_id = request_data.get("document_id")
    page_num = request_data.get("page_number", 1)
    device = request_data.get("device", "cpu")
    import torch
    if device == "cpu" and torch.cuda.is_available():
        device = "cuda"
    table_model = request_data.get("table_model", "microsoft/table-transformer-detection")
    if not doc_id:
        raise HTTPException(status_code=400, detail="document_id is required")

    document = db.query(Document).filter(
        Document.id == doc_id
    ).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
        
    async def progress_generator():
        try:
            import time
            yield json.dumps({"progress": 10, "status": "Loading page and rendering image..."}) + "\n"
            
            import base64
            import fitz
            from PIL import Image
            from io import BytesIO
            import numpy as np
            
            target_path = document.file_path
            if not os.path.exists(target_path):
                fallback_path = os.path.join(settings.UPLOAD_DIR, document.original_filename)
                if os.path.exists(fallback_path):
                    target_path = fallback_path
                else:
                    yield json.dumps({"progress": 100, "status": "Failed", "error": "PDF file not found on disk"}) + "\n"
                    return

            doc = fitz.open(target_path)
            pages_to_process = []
            if page_num == "all":
                pages_to_process = list(range(1, len(doc) + 1))
            else:
                try:
                    p_val = int(page_num)
                    if p_val < 1 or p_val > len(doc):
                        doc.close()
                        yield json.dumps({"progress": 100, "status": "Failed", "error": f"Invalid page number {p_val}"}) + "\n"
                        return
                    pages_to_process = [p_val]
                except ValueError:
                    doc.close()
                    yield json.dumps({"progress": 100, "status": "Failed", "error": f"Invalid page parameter: {page_num}"}) + "\n"
                    return

            total_pages = len(pages_to_process)
            all_page_results = []
            
            ocr_raw_path = f"{target_path}_ocr_raw.json"
            ocr_raw_data = {}
            if os.path.exists(ocr_raw_path):
                try:
                    with open(ocr_raw_path, "r", encoding="utf-8") as f:
                        ocr_raw_data = json.load(f)
                except Exception as e:
                    logger.error(f"Failed to load existing ocr_raw file: {e}")

            for page_idx, p in enumerate(pages_to_process):
                base = int((page_idx / total_pages) * 100)
                w = 1.0 / total_pages
                
                yield json.dumps({
                    "progress": base + int(w * 10), 
                    "status": f"Loading page {p}/{len(doc)} and rendering image..."
                }) + "\n"
                
                page = doc.load_page(p - 1)
                pix = page.get_pixmap(dpi=100)
                img_data = pix.tobytes("png")
                image = Image.open(BytesIO(img_data))
                image_np = np.array(image)
                
                dimensions = {"width": pix.width, "height": pix.height}
                page_image_base64 = base64.b64encode(img_data).decode('utf-8')
                
                results = {}
                
                # Step 1: Table Transformer
                yield json.dumps({
                    "progress": base + int(w * 30), 
                    "status": f"Page {p}: Running Table Transformer + EasyOCR (Model 1/4)..."
                }) + "\n"
                try:
                    from services.ocr_ablation import get_easyocr, get_table_detector
                    t0 = time.time()
                    reader = get_easyocr(device)
                    ocr_results = reader.readtext(image_np, detail=1, paragraph=False, contrast_ths=0.1)
                    
                    blocks = []
                    for detection in ocr_results:
                        bbox, text, conf = detection[0], detection[1], detection[2]
                        if conf > 0.5 and text.strip():
                            blocks.append({
                                "text": text,
                                "confidence": float(conf),
                                "bbox": [[float(coord) for coord in pt] for pt in bbox] if isinstance(bbox, (list, tuple)) else bbox
                            })

                    tables = []
                    if table_model not in ["easyocr", "nougat"]:
                        detector = get_table_detector(table_model, device)
                        table_detections = detector(image)
                        for table in table_detections:
                            if table['score'] > 0.4:
                                box = table['box']
                                if isinstance(box, dict):
                                    bbox_coords = [float(box.get('xmin', 0)), float(box.get('ymin', 0)), float(box.get('xmax', 0)), float(box.get('ymax', 0))]
                                elif isinstance(box, (list, tuple)):
                                    bbox_coords = [float(coord) for coord in box]
                                else:
                                    bbox_coords = box
                                tables.append({
                                    "bbox": bbox_coords,
                                    "confidence": float(table['score'])
                                })

                    t1 = time.time()
                    results["table_transformer"] = {
                        "status": "success",
                        "time_taken_seconds": round(t1 - t0, 3),
                        "block_count": len(blocks),
                        "char_count": sum(len(b["text"]) for b in blocks),
                        "blocks": blocks,
                        "tables": tables
                    }
                except Exception as e:
                    logger.error(f"Ablation Error (Table Transformer on {device}): {e}")
                    results["table_transformer"] = {
                        "status": "error",
                        "error_message": str(e)
                    }
                    
                # Step 2: EasyOCR Only
                yield json.dumps({
                    "progress": base + int(w * 60), 
                    "status": f"Page {p}: Running EasyOCR Only (Model 2/4)..."
                }) + "\n"
                try:
                    from services.ocr_ablation import get_easyocr
                    t0 = time.time()
                    reader = get_easyocr(device)
                    ocr_results = reader.readtext(image_np, detail=1, paragraph=False, contrast_ths=0.1)
                    
                    blocks = []
                    for detection in ocr_results:
                        bbox, text, conf = detection[0], detection[1], detection[2]
                        if conf > 0.5 and text.strip():
                            blocks.append({
                                "text": text,
                                "confidence": float(conf),
                                "bbox": [[float(coord) for coord in pt] for pt in bbox] if isinstance(bbox, (list, tuple)) else bbox
                            })

                    t1 = time.time()
                    results["easyocr_only"] = {
                        "status": "success",
                        "time_taken_seconds": round(t1 - t0, 3),
                        "block_count": len(blocks),
                        "char_count": sum(len(b["text"]) for b in blocks),
                        "blocks": blocks,
                        "tables": []
                    }
                except Exception as e:
                    logger.error(f"Ablation Error (EasyOCR Only on {device}): {e}")
                    results["easyocr_only"] = {
                        "status": "error",
                        "error_message": str(e)
                    }
                    
                # Step 3: Nougat
                yield json.dumps({
                    "progress": base + int(w * 80), 
                    "status": f"Page {p}: Evaluating Nougat Math OCR (Model 3/4)..."
                }) + "\n"
                try:
                    from services.ocr_ablation import get_nougat_processor, get_nougat_model
                    t0 = time.time()
                    processor = get_nougat_processor()
                    model = get_nougat_model(device)
                    
                    # Render a higher DPI page image specifically for Nougat to maximize OCR accuracy
                    import fitz
                    from io import BytesIO
                    from PIL import Image
                    doc_nougat = fitz.open(document.file_path)
                    page_nougat = doc_nougat.load_page(p - 1)
                    pix_nougat = page_nougat.get_pixmap(dpi=150)
                    img_data_nougat = pix_nougat.tobytes("png")
                    image_nougat = Image.open(BytesIO(img_data_nougat))
                    doc_nougat.close()
                    
                    # Preprocess image
                    import torch
                    pixel_values = processor(images=image_nougat, return_tensors="pt").pixel_values
                    if device in ["cuda", "mps"]:
                        pixel_values = pixel_values.to(device=device, dtype=torch.float16)
                    else:
                        pixel_values = pixel_values.to(device=device)
                        
                    # Generate LaTeX math/text content
                    outputs = model.generate(
                        pixel_values,
                        min_length=1,
                        max_new_tokens=1024,
                        bad_words_ids=[[processor.tokenizer.unk_token_id]],
                    )
                    
                    sequence = processor.batch_decode(outputs, skip_special_tokens=True)[0]
                    sequence = processor.post_process_generation(sequence, fix_markdown=True)
                    t1 = time.time()
                    
                    # Parse output into visual paragraph/line blocks with sentence splitting
                    import re
                    blocks = []
                    raw_lines = [line.strip() for line in sequence.split("\n") if line.strip()]
                    lines = []
                    for line in raw_lines:
                        # Split paragraph into sentences to create more and better-distributed layout blocks
                        sentences = re.split(r'(?<=[.!?])\s+', line)
                        for s in sentences:
                            s_strip = s.strip()
                            if s_strip:
                                lines.append(s_strip)
                                
                    for idx, line in enumerate(lines):
                        blocks.append({
                            "text": line,
                            "confidence": 1.0,
                            "bbox": [
                                [15.0, float(15 + idx * 30)],
                                [float(image.width - 15), float(15 + idx * 30)],
                                [float(image.width - 15), float(35 + idx * 30)],
                                [15.0, float(35 + idx * 30)]
                            ]
                        })
                        
                    results["nougat"] = {
                        "status": "success",
                        "time_taken_seconds": round(t1 - t0, 3),
                        "block_count": len(blocks),
                        "char_count": len(sequence),
                        "blocks": blocks,
                        "tables": []
                    }
                except Exception as e:
                    logger.error(f"Ablation Error (Nougat on {device}): {e}")
                    results["nougat"] = {
                        "status": "error",
                        "error_message": str(e)
                    }
                    
                # Step 4: Surya (OCR Layout)
                yield json.dumps({
                    "progress": base + int(w * 90), 
                    "status": f"Page {p}: Running Surya OCR Layout (Model 4/4)..."
                }) + "\n"
                try:
                    from services.ocr_ablation import get_surya_predictors
                    t0 = time.time()
                    _, rec_pred = get_surya_predictors(device)
                    ocr_predictions = rec_pred([image], full_page=True)
                    t1 = time.time()
                    
                    blocks = []
                    tables = []
                    if ocr_predictions and ocr_predictions[0].blocks:
                        from bs4 import BeautifulSoup
                        
                        for idx, block in enumerate(ocr_predictions[0].blocks):
                            lbl = block.label
                            bbox_coords = [float(c) for c in block.bbox]
                            xmin, ymin, xmax, ymax = bbox_coords[0], bbox_coords[1], bbox_coords[2], bbox_coords[3]
                            
                            if lbl.lower() in ["table"]:
                                tables.append({
                                    "bbox": bbox_coords,
                                    "confidence": float(block.confidence) if block.confidence is not None else 1.0
                                })
                            
                            # Parse HTML content to extract plain text
                            text_content = ""
                            if block.html:
                                try:
                                    soup = BeautifulSoup(block.html, "html.parser")
                                    text_content = soup.get_text(separator=" ").strip()
                                except Exception:
                                    import re
                                    text = re.sub(r'<[^>]+>', ' ', block.html)
                                    text_content = re.sub(r'\s+', ' ', text).strip()
                            
                            if not text_content:
                                text_content = f"[{lbl.upper()}] Box" if lbl.lower() in ["picture", "table", "figure", "graphic"] else ""
                            
                            blocks.append({
                                "text": text_content,
                                "confidence": float(block.confidence) if block.confidence is not None else 1.0,
                                "bbox": [
                                    [xmin, ymin],
                                    [xmax, ymin],
                                    [xmax, ymax],
                                    [xmin, ymax]
                                ]
                            })
                            
                    results["surya"] = {
                        "status": "success",
                        "time_taken_seconds": round(t1 - t0, 3),
                        "block_count": len(blocks),
                        "char_count": sum(len(b["text"]) for b in blocks),
                        "blocks": blocks,
                        "tables": tables
                    }
                except Exception as e:
                    logger.error(f"Ablation Error (Surya on {device}): {e}")
                    results["surya"] = {
                        "status": "error",
                        "error_message": str(e)
                    }
                    
                ablation_response = {
                    "page_number": p,
                    "dimensions": dimensions,
                    "page_image": page_image_base64,
                    "results": results
                }
                
                ocr_raw_data[str(p)] = ablation_response
                all_page_results.append(ablation_response)

            doc.close()
            
            try:
                with open(ocr_raw_path, "w", encoding="utf-8") as f:
                    json.dump(ocr_raw_data, f, indent=2)
                logger.info(f"Saved OCR raw outputs for document {doc_id} to {ocr_raw_path}")
            except Exception as e:
                logger.error(f"Failed to save ocr_raw file: {e}")
                
            # Save comparative OCR output logs (.json and .txt)
            try:
                ablation_json_path = f"{target_path}_ocr_ablation_output.json"
                ablation_txt_path = f"{target_path}_ocr_ablation_output.txt"
                
                # 1. Save structured comparative JSON (excluding heavy base64 page images for compact storage)
                compact_results = []
                for p_res in all_page_results:
                    compact_p = {k: v for k, v in p_res.items() if k != "page_image"}
                    compact_results.append(compact_p)
                
                with open(ablation_json_path, "w", encoding="utf-8") as f:
                    json.dump(compact_results, f, indent=2, ensure_ascii=False)
                logger.info(f"Saved comparative OCR JSON ablation output log to {ablation_json_path}")
                
                # 2. Save readable comparative text log
                with open(ablation_txt_path, "w", encoding="utf-8") as f:
                    f.write("=== COMPARATIVE OCR ABLATION LOGS ===\n")
                    f.write(f"File: {os.path.basename(target_path)}\n")
                    f.write(f"Device: {device.upper()}\n")
                    f.write(f"Total Pages Processed: {len(all_page_results)}\n\n")
                    
                    for p_res in all_page_results:
                        p_num = p_res.get("page_number")
                        f.write(f"=========================================\n")
                        f.write(f"--- Page {p_num} ---\n")
                        f.write(f"=========================================\n\n")
                        
                        models = p_res.get("results", {})
                        for model_key, model_data in models.items():
                            model_name = {
                                "table_transformer": "Table Transformer + EasyOCR",
                                "easyocr_only": "EasyOCR Only (No Tables)",
                                "nougat": "Nougat Math/Table OCR",
                                "surya": "Surya OCR Layout"
                            }.get(model_key, model_key.upper())
                            
                            f.write(f"=== Model: {model_name} ===\n")
                            if model_data.get("status") == "error":
                                f.write(f"Status: Error\n")
                                f.write(f"Error Message: {model_data.get('error_message')}\n\n")
                                continue
                                
                            latency = model_data.get("time_taken_seconds", 0)
                            blocks = model_data.get("blocks", [])
                            tables = model_data.get("tables", [])
                            
                            f.write(f"Latency: {latency}s\n")
                            f.write(f"Text Blocks Extracted: {len(blocks)}\n")
                            f.write(f"Tables Detected: {len(tables)}\n\n")
                            
                            if blocks:
                                f.write("--- Extracted Text Blocks ---\n")
                                for idx, block in enumerate(blocks):
                                    conf = block.get("confidence", 1.0)
                                    text = block.get("text", "").strip()
                                    f.write(f"[{idx+1}] [{conf*100:.1f}%] {text}\n")
                                f.write("\n")
                                
                            if tables:
                                f.write("--- Detected Tables ---\n")
                                for idx, table in enumerate(tables):
                                    conf = table.get("confidence", 1.0)
                                    bbox = table.get("bbox", [])
                                    f.write(f"[{idx+1}] [{conf*100:.1f}%] BBox: {bbox}\n")
                                f.write("\n")
                            f.write("-" * 40 + "\n\n")
                            
                logger.info(f"Saved comparative OCR readable text log to {ablation_txt_path}")
            except Exception as e:
                logger.error(f"Failed to save comparative ablation OCR logs: {e}")
                
            process_pdf_task.delay(document.id, target_path, device=device)
            
            final_data = all_page_results if page_num == "all" else all_page_results[0]
            yield json.dumps({"progress": 100, "status": "Completed comparative ablation", "data": final_data}) + "\n"
            
        except Exception as e:
            logger.error(f"In-stream ablation error: {e}")
            yield json.dumps({"progress": 100, "status": "Failed", "error": str(e)}) + "\n"

    return StreamingResponse(progress_generator(), media_type="text/event-stream")

# OCR Devices endpoint
@app.get("/ocr/devices")
async def get_ocr_devices(
    current_user: User = Depends(get_current_active_user)
):
    """Get list of available PyTorch/OCR inference devices"""
    import torch
    devices = ["cpu"]
    if torch.cuda.is_available():
        devices.append("cuda")
    try:
        if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
            devices.append("mps")
    except Exception:
        pass
    return {"devices": devices}


# Custom Model Installation endpoint
@app.post("/ocr/install-model")
async def install_model(
    request_data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Download and cache a user-specified object detection layout/table model from Hugging Face"""
    model_name = request_data.get("model_name")
    device = request_data.get("device", "cpu")
    if not model_name:
        raise HTTPException(status_code=400, detail="model_name is required")
        
    try:
        from transformers import pipeline
        import torch
        
        # Determine device setting
        if device == "cpu":
            pipeline_device = -1
        elif device == "cuda":
            pipeline_device = 0 if torch.cuda.is_available() else -1
            if pipeline_device == -1:
                raise HTTPException(status_code=400, detail="CUDA is selected but not available in PyTorch environment.")
        elif device == "mps":
            pipeline_device = "mps" if torch.backends.mps.is_available() else -1
            if pipeline_device == -1:
                raise HTTPException(status_code=400, detail="MPS is selected but not available in PyTorch environment.")
        else:
            pipeline_device = -1
            
        logger.info(f"Downloading custom model '{model_name}' on device '{device}'...")
        # Pre-load/download the model
        detector = pipeline(
            "object-detection",
            model=model_name,
            device=pipeline_device
        )
        
        # Cache it in both config and memory caches
        from services.ocr_ablation import _table_detectors as service_detectors
        from tasks.pdf_processor import _table_detectors as task_detectors
        
        cache_key = (model_name, device)
        service_detectors[cache_key] = detector
        task_detectors[cache_key] = detector
        
        return {
            "status": "success",
            "message": f"Successfully loaded and cached layout/table detection model '{model_name}' on '{device}'."
        }
    except Exception as e:
        logger.error(f"Failed to load custom model '{model_name}': {e}")
        raise HTTPException(status_code=500, detail=f"Failed to install model '{model_name}': {str(e)}")



# Conversation endpoints
@app.post("/conversations", response_model=ConversationResponse)
async def create_conversation(
    conv: ConversationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Create a new conversation"""
    conversation = Conversation(
        user_id=current_user.id,
        title=conv.title,
        document_ids=conv.document_ids or []
    )
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return conversation

@app.get("/conversations", response_model=List[ConversationResponse])
async def list_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """List all conversations for current user"""
    conversations = db.query(Conversation).filter(
        Conversation.user_id == current_user.id
    ).order_by(Conversation.updated_at.desc()).all()
    return conversations

@app.get("/conversations/{conversation_id}", response_model=ConversationResponse)
async def get_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Get conversation with messages"""
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.user_id == current_user.id
    ).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation

@app.post("/conversations/{conversation_id}/messages", response_model=MessageResponse)
async def add_message(
    conversation_id: int,
    message: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Add a message to conversation (for testing - normally via chat endpoint)"""
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.user_id == current_user.id
    ).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    new_message = Message(
        conversation_id=conversation_id,
        role="user",
        content=message.content
    )
    db.add(new_message)
    conversation.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(new_message)
    return new_message

async def estimate_query_complexity(query: str, model_name: str) -> bool:
    """Use a semantic routing service based on embeddings to evaluate if a query warrants thinking mode"""
    try:
        from services.routing_service import get_routing_service
        routing_service = get_routing_service()
        decision = routing_service.predict_requires_reasoning(query)
        logger.info(f"Semantic Routing decision for query '{query}': {decision}")
        return decision
    except Exception as e:
        logger.error(f"Failed semantic routing classification: {e}. Falling back to reasoning mode enabled.")
        return True


# Chat endpoint
@app.post("/chat")
async def chat(
    request: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """Send a message and get streaming response"""
    
    # Get or create conversation
    if request.conversation_id:
        conversation = db.query(Conversation).filter(
            Conversation.id == request.conversation_id,
            Conversation.user_id == current_user.id
        ).first()
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found")
    else:
        conversation = Conversation(
            user_id=current_user.id,
            title=request.message[:50] + "..." if len(request.message) > 50 else request.message,
            document_ids=request.document_ids or []
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)
    
    # Add user message
    user_message = Message(
        conversation_id=conversation.id,
        role="user",
        content=request.message
    )
    db.add(user_message)
    db.commit()
    
    # Get chat history
    history = []
    for msg in conversation.messages[:-1] if conversation.messages else []:
        history.append({
            "role": msg.role,
            "content": msg.content
        })
    
    # Search for relevant chunks
    weaviate_service = get_weaviate_service()
    document_ids = request.document_ids or conversation.document_ids or []
    chunks = weaviate_service.search(request.message, top_k=5, document_ids=document_ids if document_ids else None)
    
    # Generate streaming response
    llm_service = get_llm_service()
    
    # Resolve thinking mode
    thinking_enabled = True
    if request.thinking_mode == "off":
        thinking_enabled = False
    elif request.thinking_mode == "auto":
        raw_model = request.model or settings.VLLM_MODEL
        from services.llm_service import MODEL_MAP
        target_model = MODEL_MAP.get(raw_model, raw_model)
        thinking_enabled = await estimate_query_complexity(request.message, target_model)
    
    async def generate():
        full_response = ""
        async for chunk in llm_service.generate_response_stream(
            request.message, 
            chunks, 
            history, 
            model=request.model, 
            thinking_enabled=thinking_enabled
        ):
            full_response += chunk
            yield chunk
        
        # Clean control markers from DB content
        import re
        db_content = full_response
        db_content = re.sub(r'\[PULL_START:[^\]]*\]', '', db_content)
        db_content = re.sub(r'\[PULL_PROGRESS:\d+\]', '', db_content)
        db_content = db_content.replace('[PULL_END]', '')
        if '[PULL_ERROR:' in db_content:
            err_match = re.search(r'\[PULL_ERROR:([^\]]+)\]', db_content)
            db_content = f"Failed to pull model: {err_match.group(1)}" if err_match else "Failed to pull model."
        else:
            db_content = re.sub(r'\[PULL_ERROR:[^\]]*\]', '', db_content)

        # Save assistant message after streaming
        assistant_message = Message(
            conversation_id=conversation.id,
            role="assistant",
            content=db_content.strip(),
            sources=[{
                "text": c["text"][:200],
                "source": c["source_pdf"],
                "page": c["page_number"],
                "score": c["score"]
            } for c in chunks]
        )
        db.add(assistant_message)
        conversation.updated_at = datetime.utcnow()
        db.commit()
    
    return StreamingResponse(generate(), media_type="text/plain")

# Search endpoint (for testing/debugging)
@app.post("/search", response_model=SearchResponse)
async def search(
    request: SearchRequest,
    current_user: User = Depends(get_current_active_user)
):
    """Search documents without generating LLM response"""
    weaviate_service = get_weaviate_service()
    results = weaviate_service.search(
        request.query, 
        top_k=request.top_k,
        document_ids=request.document_ids if request.document_ids else None
    )
    
    search_results = [
        SearchResult(
            text=r["text"],
            source=r["source_pdf"],
            page=r["page_number"],
            score=r["score"],
            metadata=r.get("metadata", {})
        )
        for r in results
    ]
    
    return SearchResponse(results=search_results, query=request.query)

# Landing page content endpoints
LANDING_CONTENT_PATH = os.path.join(settings.UPLOAD_DIR, "landing_content.json")

DEFAULT_LANDING_CONTENT = {
    "vision_title": "Our Sovereign Intelligence Mission",
    "vision_description": "AI @ AAI serves as our sovereign digital wing, designed to enhance operational efficiency, airspace safety, and decision-making capabilities across all Airports Authority of India facilities. By uniting advanced open-weight reasoning models with structured policy files, manuals, and operations criteria, we empower our personnel to build a smarter, safer, and more connected aviation ecosystem.",
    "pillars": [
        {
            "title": "Airspace & Safety Excellence",
            "description": "AI-driven reasoning support to ensure absolute safety compliance, hazard identification, and air traffic guidelines alignment.",
            "color": "from-emerald-500/10 to-teal-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
        },
        {
            "title": "Operational Intelligence",
            "description": "Optimizing runway utilization, terminal log analysis, and resource coordination models for airport performance.",
            "color": "from-cyan-500/10 to-teal-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20"
        },
        {
            "title": "Circulars & Regulatory Hub",
            "description": "Instantly parse, index, and query historical policy updates, circulars, and standard operating procedures (SOPs).",
            "color": "from-amber-500/10 to-orange-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
        },
        {
            "title": "Next-Gen Aviation Systems",
            "description": "Empowering our aviation engineers, ground control staff, and officers with sovereign generative AI capabilities.",
            "color": "from-sky-500/10 to-cyan-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20"
        }
    ],
    "chat_card_title": "Launch Chat Assistant",
    "chat_card_description": "Engage with our reasoning AI models to search circulars, synthesize regulations, and analyze document collections.",
    "documents_card_title": "Manage Document Library",
    "documents_card_description": "Upload, process, and ingest circulars, manuals, and compliance PDFs into the sovereign vector database."
}

@app.get("/landing")
async def get_landing_content():
    if os.path.exists(LANDING_CONTENT_PATH):
        try:
            with open(LANDING_CONTENT_PATH, "r") as f:
                return json.load(f)
        except Exception as e:
            logger.error(f"Failed to read landing content: {e}")
    return DEFAULT_LANDING_CONTENT

@app.post("/landing")
async def save_landing_content(
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    # Support both wrapped and raw payloads
    content = payload
    pin = None
    password = None
    
    if "content" in payload:
        content = payload["content"]
        pin = payload.get("pin")
        password = payload.get("password")
        
    from auth import verify_password
    is_verified = False
    
    if pin and pin == settings.ADMIN_PIN:
        is_verified = True
    elif password and verify_password(password, current_user.hashed_password):
        is_verified = True
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Verification credentials (PIN or Password) are required to publish changes."
        )
        
    try:
        os.makedirs(os.path.dirname(LANDING_CONTENT_PATH), exist_ok=True)
        with open(LANDING_CONTENT_PATH, "w") as f:
            json.dump(content, f, indent=2)
        return {"status": "success", "message": "Landing page content saved successfully"}
    except Exception as e:
        logger.error(f"Failed to save landing content: {e}")
        raise HTTPException(status_code=500, detail="Failed to save landing page content")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
