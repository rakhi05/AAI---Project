from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import Optional

class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql://raguser:ragpassword@localhost:5432/ragdb"
    
    # Weaviate
    WEAVIATE_URL: str = "http://localhost:8080"
    WEAVIATE_CLASS_NAME: str = "DocumentChunk"
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    CELERY_BROKER_URL: str = "redis://localhost:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/0"
    
    # vLLM / LLM
    VLLM_URL: str = "http://localhost:8001/v1"
    VLLM_MODEL: str = "meta-llama/Llama-2-7b-chat-hf"
    VLLM_API_KEY: str = "not-needed"
    
    # Embeddings
    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"
    EMBEDDING_DIMENSION: int = 384
    
    # Auth
    JWT_SECRET: str = "your-secret-key-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION_HOURS: int = 24
    
    # Admin Settings
    ADMIN_PIN: str = "8888"
    ADMIN_EMAILS: str = "lakshay7k@gmail.com,admin@aai.aero,editor@aai.aero"
    
    # File Upload
    MAX_FILE_SIZE_MB: int = 50
    UPLOAD_DIR: str = "./uploads"
    
    # HF Token for models
    HF_TOKEN: Optional[str] = None
    
    class Config:
        env_file = ".env"
        extra = "ignore"

@lru_cache()
def get_settings():
    return Settings()
