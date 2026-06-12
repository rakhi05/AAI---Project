import numpy as np
import logging
from typing import List
from services.weaviate_service import get_weaviate_service

logger = logging.getLogger(__name__)

# Representative utterances for semantic routing decisions
REASONING_UTTERANCES = [
    # Complex analysis, comparisons, synthesis
    "Compare the revenue growth of X and Y over the last three years.",
    "Analyze the financial tables in this document and summarize the key trends.",
    "Perform a step-by-step calculation of the debt-to-equity ratio.",
    "What are the primary differences between the old policy and the new policy?",
    "Explain the logical implication of section 4 under these specific conditions.",
    "Synthesize the findings from all the reports.",
    "Summarize the pros and cons of the proposed merger based on the document.",
    # Coding, logic, debugging
    "Debug this code block and explain why it causes a memory leak.",
    "Write a Python script to parse these PDF tables.",
    "How does this algorithm work step-by-step?",
    "Is there any contradiction between section A and section B?",
    # Deep reasoning/math
    "Solve this mathematical formula from the text.",
    "Trace the decision flow of the approval process described."
]

SIMPLE_UTTERANCES = [
    # Greetings & simple chat
    "Hi, how are you?",
    "Hello assistant.",
    "Thanks for the help.",
    "Who are you?",
    # Basic fact retrieval & definition lookup
    "What is the title of the document?",
    "Define EBITDA.",
    "Who is the author of this report?",
    "What is the date of publication?",
    "Where is the head office located?",
    "Tell me the name of the CEO.",
    "Show me the PDF source name.",
    "How many pages are in this PDF?",
    "List the documents available in the system."
]

class SemanticRoutingService:
    def __init__(self):
        self.weaviate_service = get_weaviate_service()
        self.embedding_model = self.weaviate_service.embedding_model
        
        # Precompute reference embeddings
        logger.info("Initializing Semantic Router for Thinking Mode...")
        self.reasoning_embeddings = self.embedding_model.encode(
            REASONING_UTTERANCES, normalize_embeddings=True
        )
        self.simple_embeddings = self.embedding_model.encode(
            SIMPLE_UTTERANCES, normalize_embeddings=True
        )
        logger.info("Semantic Router reference embeddings precomputed successfully.")

    def predict_requires_reasoning(self, query: str, threshold: float = 0.42) -> bool:
        """
        Determines whether a query requires step-by-step reasoning (thinking mode)
        using semantic embedding similarity against reference utterances.
        """
        try:
            # 1. Encode query
            query_embedding = self.embedding_model.encode(query, normalize_embeddings=True)
            
            # 2. Compute cosine similarities (since vectors are normalized, dot product is cosine similarity)
            reasoning_sims = np.dot(self.reasoning_embeddings, query_embedding)
            simple_sims = np.dot(self.simple_embeddings, query_embedding)
            
            # 3. Calculate metrics: average of top-3 similarities to represent match quality
            top_k = min(3, len(reasoning_sims))
            avg_reasoning_sim = float(np.mean(sorted(reasoning_sims, reverse=True)[:top_k]))
            avg_simple_sim = float(np.mean(sorted(simple_sims, reverse=True)[:top_k]))
            
            # 4. Make a semantic decision
            # We prefer thinking mode if reasoning similarity is higher or meets a baseline threshold
            decision = avg_reasoning_sim > avg_simple_sim or avg_reasoning_sim > threshold
            
            logger.info(
                f"Semantic Router Decision for '{query[:40]}...': "
                f"Reasoning Sim: {avg_reasoning_sim:.3f}, Simple Sim: {avg_simple_sim:.3f} -> "
                f"Requires Thinking: {decision}"
            )
            return decision
        except Exception as e:
            logger.error(f"Error in Semantic Router: {e}. Defaulting to True for safety.")
            return True

_routing_service = None

def get_routing_service() -> SemanticRoutingService:
    global _routing_service
    if _routing_service is None:
        _routing_service = SemanticRoutingService()
    return _routing_service
