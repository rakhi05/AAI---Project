from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

# Auth Models
class UserCreate(BaseModel):
    email: str
    password: str
    full_name: Optional[str] = None

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: int
    email: str
    full_name: Optional[str]
    is_active: bool
    is_admin: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

# Document Models
class DocumentUpload(BaseModel):
    filename: str
    document_id: int

class DocumentResponse(BaseModel):
    id: int
    filename: str
    original_filename: str
    status: str
    chunk_count: int
    created_at: datetime
    processed_at: Optional[datetime]
    progress: Optional[int] = 0
    status_text: Optional[str] = ""
    
    class Config:
        from_attributes = True

class ProcessingStatus(BaseModel):
    document_id: int
    status: str
    progress: int
    error_message: Optional[str]

# Chat Models
class MessageCreate(BaseModel):
    content: str

class MessageResponse(BaseModel):
    id: int
    role: str
    content: str
    sources: Optional[List[Dict[str, Any]]]
    created_at: datetime
    
    class Config:
        from_attributes = True

class ConversationCreate(BaseModel):
    title: Optional[str] = "New Conversation"
    document_ids: Optional[List[int]] = []

class ConversationResponse(BaseModel):
    id: int
    title: str
    document_ids: Optional[List[int]]
    created_at: datetime
    updated_at: datetime
    messages: Optional[List[MessageResponse]] = []
    
    class Config:
        from_attributes = True

class ChatRequest(BaseModel):
    message: str
    conversation_id: Optional[int] = None
    document_ids: Optional[List[int]] = []
    model: Optional[str] = None
    thinking_mode: Optional[str] = "auto"

class ChatResponse(BaseModel):
    message: MessageResponse
    sources: List[Dict[str, Any]]

# Search Models
class SearchRequest(BaseModel):
    query: str
    top_k: int = Field(default=5, ge=1, le=20)
    document_ids: Optional[List[int]] = []

class SearchResult(BaseModel):
    text: str
    source: str
    page: Optional[str]
    score: float
    metadata: Dict[str, Any]

class SearchResponse(BaseModel):
    results: List[SearchResult]
    query: str
