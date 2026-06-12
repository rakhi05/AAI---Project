from celery import Celery
from config import get_settings

settings = get_settings()

celery_app = Celery(
    "rag_worker",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=["tasks.pdf_processor"]
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=3600,  # 1 hour max for PDF processing
    worker_prefetch_multiplier=1,  # Process one task at a time per worker
    task_routes={
        "tasks.pdf_processor.*": {"queue": "pdf_processing"}
    }
)
