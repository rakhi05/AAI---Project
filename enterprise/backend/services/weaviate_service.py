import weaviate
from weaviate.util import generate_uuid5
from sentence_transformers import SentenceTransformer
from config import get_settings
from typing import List, Dict, Any, Optional
import logging

logger = logging.getLogger(__name__)
settings = get_settings()

class WeaviateService:
    def __init__(self):
        self.client = weaviate.Client(settings.WEAVIATE_URL)
        
        # Limit PyTorch CPU threads for SentenceTransformer if MPS is available
        import torch
        if torch.backends.mps.is_available():
            logger.info("Setting PyTorch CPU threads to 1 for SentenceTransformer on MPS")
            torch.set_num_threads(1)
            
        self.embedding_model = SentenceTransformer(settings.EMBEDDING_MODEL)
        self.class_name = settings.WEAVIATE_CLASS_NAME
        self._ensure_schema()
    
    def _ensure_schema(self):
        """Ensure the DocumentChunk class exists in Weaviate"""
        schema = {
            "class": self.class_name,
            "description": "Document chunks with embeddings",
            "vectorizer": "none",  # We provide our own embeddings
            "properties": [
                {"name": "text", "dataType": ["text"]},
                {"name": "source_pdf", "dataType": ["string"]},
                {"name": "page_number", "dataType": ["string"]},
                {"name": "document_id", "dataType": ["int"]},
                {"name": "chunk_type", "dataType": ["string"]},  # 'text' or 'table'
                {
                    "name": "metadata",
                    "dataType": ["object"],
                    "nestedProperties": [
                        {"name": "page", "dataType": ["int"]},
                        {"name": "source", "dataType": ["text"]}
                    ]
                },
            ]
        }
        
        try:
            if not self.client.schema.exists(self.class_name):
                self.client.schema.create_class(schema)
                logger.info(f"Created Weaviate class: {self.class_name}")
        except Exception as e:
            logger.error(f"Error creating schema: {e}")
    
    def add_chunks(self, chunks: List[Dict[str, Any]], document_id: int) -> bool:
        """Add document chunks to Weaviate"""
        try:
            with self.client.batch as batch:
                batch.batch_size = 100
                
                for i, chunk in enumerate(chunks):
                    # Generate embedding
                    embedding = self.embedding_model.encode(chunk['text'], normalize_embeddings=True)
                    
                    # Create data object
                    data_object = {
                        "text": chunk['text'],
                        "source_pdf": chunk.get('source_pdf', ''),
                        "page_number": str(chunk.get('page_number', '')),
                        "document_id": document_id,
                        "chunk_type": chunk.get('type', 'text'),
                        "metadata": chunk.get('metadata', {})
                    }
                    
                    # Generate UUID based on content to avoid duplicates
                    uuid = generate_uuid5(f"{document_id}_{i}_{chunk['text'][:100]}")
                    
                    batch.add_data_object(
                        data_object=data_object,
                        class_name=self.class_name,
                        vector=embedding.tolist(),
                        uuid=uuid
                    )
            
            logger.info(f"Added {len(chunks)} chunks for document {document_id}")
            return True
            
        except Exception as e:
            logger.error(f"Error adding chunks to Weaviate: {e}")
            return False
    
    def search(
        self, 
        query: str, 
        top_k: int = 5, 
        document_ids: Optional[List[int]] = None
    ) -> List[Dict[str, Any]]:
        """Search for similar chunks"""
        try:
            # Generate query embedding
            query_embedding = self.embedding_model.encode(query, normalize_embeddings=True)
            
            # Build where filter if document_ids specified
            where_filter = None
            if document_ids:
                where_filter = {
                    "operator": "Or",
                    "operands": [
                        {"path": ["document_id"], "operator": "Equal", "valueInt": doc_id}
                        for doc_id in document_ids
                    ]
                }
            
            # Perform vector search
            result = (
                self.client.query
                .get(self.class_name, ["text", "source_pdf", "page_number", "document_id", "metadata { page source }"])
                .with_near_vector({"vector": query_embedding.tolist()})
                .with_limit(top_k)
                .with_additional(["certainty", "distance"])
            )
            
            if where_filter:
                result = result.with_where(where_filter)
            
            result = result.do()
            
            if "errors" in result:
                logger.error(f"Weaviate query returned errors: {result['errors']}")
            
            # Parse results
            chunks = result.get("data", {}).get("Get", {}).get(self.class_name, []) or []
            
            formatted_results = []
            for chunk in chunks:
                additional = chunk.get("_additional", {})
                formatted_results.append({
                    "text": chunk.get("text", ""),
                    "source_pdf": chunk.get("source_pdf", ""),
                    "page_number": chunk.get("page_number", ""),
                    "document_id": chunk.get("document_id", 0),
                    "metadata": chunk.get("metadata", {}),
                    "score": additional.get("certainty", 0),
                    "distance": additional.get("distance", 0)
                })
            
            return formatted_results
            
        except Exception as e:
            logger.error(f"Error searching Weaviate: {e}")
            return []
    
    def delete_document_chunks(self, document_id: int) -> bool:
        """Delete all chunks for a document"""
        try:
            where_filter = {
                "path": ["document_id"],
                "operator": "Equal",
                "valueInt": document_id
            }
            
            result = self.client.batch.delete_objects(
                class_name=self.class_name,
                where=where_filter
            )
            
            logger.info(f"Deleted chunks for document {document_id}")
            return True
            
        except Exception as e:
            logger.error(f"Error deleting chunks: {e}")
            return False
    
    def get_document_count(self, document_id: int) -> int:
        """Get number of chunks for a document"""
        try:
            result = (
                self.client.query
                .aggregate(self.class_name)
                .with_fields("meta { count }")
                .with_where({
                    "path": ["document_id"],
                    "operator": "Equal",
                    "valueInt": document_id
                })
                .do()
            )
            
            count = result.get("data", {}).get("Aggregate", {}).get(self.class_name, [{}])[0].get("meta", {}).get("count", 0)
            return count
            
        except Exception as e:
            logger.error(f"Error getting document count: {e}")
            return 0

    def get_document_chunks(self, document_id: int) -> List[Dict[str, Any]]:
        """Get all chunks for a document sorted by page_number"""
        try:
            where_filter = {
                "path": ["document_id"],
                "operator": "Equal",
                "valueInt": document_id
            }
            
            result = (
                self.client.query
                .get(self.class_name, ["text", "source_pdf", "page_number", "chunk_type", "metadata { page source }"])
                .with_where(where_filter)
                .with_limit(1000)  # Safe high limit
                .do()
            )
            
            chunks = result.get("data", {}).get("Get", {}).get(self.class_name, []) or []
            
            # Sort chunks by page number
            def get_page(chunk):
                try:
                    return int(chunk.get("page_number", "0"))
                except ValueError:
                    return 0
                    
            chunks.sort(key=get_page)
            return chunks
        except Exception as e:
            logger.error(f"Error fetching chunks from Weaviate: {e}")
            return []

# Singleton instance
_weaviate_service = None

def get_weaviate_service() -> WeaviateService:
    global _weaviate_service
    if _weaviate_service is None:
        _weaviate_service = WeaviateService()
    return _weaviate_service
