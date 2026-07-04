import sys
import os
import weaviate

# Add parent directory to path so we can import modules
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import SessionLocal, Document, ProcessingTask
from tasks.pdf_processor import process_pdf_task
from config import get_settings
from services.weaviate_service import get_weaviate_service
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("reset_script")

settings = get_settings()

def reset_weaviate_and_reindex():
    # 1. Delete class from Weaviate
    logger.info("Initializing Weaviate client...")
    client = weaviate.Client(settings.WEAVIATE_URL)
    
    class_name = settings.WEAVIATE_CLASS_NAME
    if client.schema.exists(class_name):
        logger.info(f"Deleting existing Weaviate class: {class_name}")
        client.schema.delete_class(class_name)
    
    # 2. Re-create the class schema with the correct data types
    logger.info("Re-creating class schema...")
    weaviate_service = get_weaviate_service() # This will call _ensure_schema() and create the schema properly!
    
    # Verify the schema was created
    schema = client.schema.get(class_name)
    logger.info(f"New schema properties: {[p['name'] + ' (' + p['dataType'][0] + ')' for p in schema.get('properties', [])]}")
    
    # 3. Retrieve all completed or failed documents in Postgres and re-queue them
    db = SessionLocal()
    try:
        documents = db.query(Document).filter(Document.status.in_(["completed", "failed", "processing"])).all()
        logger.info(f"Found {len(documents)} documents to re-process.")
        
        for doc in documents:
            logger.info(f"Re-queueing Document {doc.id} ({doc.original_filename})...")
            # Update doc status in DB
            doc.status = "pending"
            doc.chunk_count = 0
            doc.processed_at = None
            doc.error_message = None
            
            # Queue processing task
            task = process_pdf_task.delay(doc.id, doc.file_path)
            
            # Delete old processing task records for this document
            db.query(ProcessingTask).filter(ProcessingTask.document_id == doc.id).delete()
            
            # Create new task record
            processing_task = ProcessingTask(
                document_id=doc.id,
                celery_task_id=task.id
            )
            db.add(processing_task)
            db.commit()
            logger.info(f"Document {doc.id} queued with Celery task ID: {task.id}")
            
    except Exception as e:
        logger.error(f"Error reset and reindexing: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    reset_weaviate_and_reindex()
