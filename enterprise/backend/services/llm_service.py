import openai
import httpx
from config import get_settings
from typing import List, Dict, Any, AsyncGenerator
import logging

logger = logging.getLogger(__name__)
settings = get_settings()

MODEL_MAP = {
    "rnj-1-instruct": "rnj-1",
    "gemma-4": "gemma4:31b",
    "sarvam-2b": "gaganyatri/sarvam-2b-v0.5",
}

class LLMService:
    def __init__(self):
        import os
        base_url = settings.VLLM_URL
        if os.path.exists('/.dockerenv'):
            # Translate localhost/127.0.0.1 to host.docker.internal inside Docker
            base_url = base_url.replace("localhost", "host.docker.internal").replace("127.0.0.1", "host.docker.internal")
            logger.info(f"Self-healing URL translation inside Docker container: {settings.VLLM_URL} -> {base_url}")
            
        self.base_url = base_url
        self.client = openai.AsyncOpenAI(
            base_url=self.base_url,
            api_key=settings.VLLM_API_KEY
        )
        self.model = settings.VLLM_MODEL
    
    def format_messages(
        self, 
        query: str, 
        retrieved_chunks: List[Dict[str, Any]], 
        chat_history: List[Dict[str, str]] = None,
        thinking_enabled: bool = True
    ) -> List[Dict[str, str]]:
        """Format messages for the LLM"""
        
        # Build context from retrieved chunks
        if not retrieved_chunks:
            context_str = "No relevant information found in the documents."
        else:
            parts = []
            for i, chunk in enumerate(retrieved_chunks):
                src = chunk.get('source_pdf', 'N/A')
                pg = chunk.get('page_number', 'N/A')
                parts.append(f"Chunk {i+1} [Source: {src}, Page: {pg}]: {chunk['text']}")
            context_str = "\n\n".join(parts)
        
        system_message = (
            "You are a helpful AI assistant for an enterprise document search system. "
            "Answer questions based on the provided document context. "
            "The context may contain tables spanning multiple pages. "
            "Synthesize information comprehensively. "
            "If the context doesn't contain the answer, state that clearly."
        )
        if thinking_enabled:
            system_message += (
                "\n\nCRITICAL INSTRUCTION: You must structure your response in two parts. "
                "First, output your internal step-by-step thinking, reasoning, and document analysis process inside <think> and </think> tags. "
                "Second, output your final clear answer outside of the thinking tags."
            )
        system_message += f"\n\nContext:\n{context_str}"
        
        messages = [{"role": "system", "content": system_message}]
        
        # Add chat history
        if chat_history:
            messages.extend(chat_history)
        
        # Add current query
        messages.append({"role": "user", "content": query})
        
        print(f"LLM SERVICE: thinking_enabled={thinking_enabled}, query={query}", flush=True)
        return messages
    
    async def pull_model_if_ollama(self, model_name: str) -> bool:
        """Attempt to pull a model from Ollama registry if the backend is Ollama (non-streaming)"""
        base_url = self.base_url
        if base_url.endswith("/v1"):
            base_url = base_url[:-3]
        elif base_url.endswith("/v1/"):
            base_url = base_url[:-4]
            
        pull_url = f"{base_url}/api/pull"
        logger.info(f"Attempting to pull model '{model_name}' via Ollama API: {pull_url}")
        
        try:
            async with httpx.AsyncClient(timeout=600.0) as client:
                response = await client.post(pull_url, json={"name": model_name, "stream": False})
                if response.status_code == 200:
                    logger.info(f"Successfully pulled model: {model_name}")
                    return True
                else:
                    logger.error(f"Failed to pull model: status_code={response.status_code}, response={response.text}")
        except Exception as e:
            logger.error(f"Error while trying to pull model '{model_name}': {e}")
        return False

    async def pull_model_stream(self, model_name: str) -> AsyncGenerator[str, None]:
        """Pull model from Ollama registry and yield download progress strings"""
        base_url = self.base_url
        if base_url.endswith("/v1"):
            base_url = base_url[:-3]
        elif base_url.endswith("/v1/"):
            base_url = base_url[:-4]
            
        pull_url = f"{base_url}/api/pull"
        logger.info(f"Streaming pull for model '{model_name}' via: {pull_url}")
        
        yield f"[PULL_START:{model_name}]"
        
        try:
            async with httpx.AsyncClient(timeout=600.0) as client:
                async with client.stream("POST", pull_url, json={"name": model_name, "stream": True}) as response:
                    if response.status_code != 200:
                        logger.error(f"Failed to initiate model pull: status_code={response.status_code}")
                        yield "[PULL_ERROR:Failed to initiate download]"
                        return
                    
                    async for line in response.aiter_lines():
                        if not line:
                            continue
                        try:
                            import json
                            data = json.loads(line)
                            if "error" in data:
                                err_msg = data["error"]
                                logger.error(f"Ollama pull error for '{model_name}': {err_msg}")
                                yield f"[PULL_ERROR:{err_msg}]"
                                return
                            status = data.get("status")
                            if status == "downloading":
                                completed = data.get("completed", 0)
                                total = data.get("total", 0)
                                if total > 0:
                                    percent = int((completed / total) * 100)
                                    yield f"[PULL_PROGRESS:{percent}]"
                        except Exception as parse_err:
                            logger.debug(f"Error parsing pull stream line: {parse_err}")
            
            yield "[PULL_END]"
        except Exception as e:
            logger.error(f"Error streaming pull for '{model_name}': {e}")
            yield f"[PULL_ERROR:{str(e)}]"
    
    async def generate_response(
        self, 
        query: str, 
        retrieved_chunks: List[Dict[str, Any]], 
        chat_history: List[Dict[str, str]] = None,
        model: str = None,
        thinking_enabled: bool = True
    ) -> str:
        """Generate a complete response"""
        raw_model = model or self.model
        target_model = MODEL_MAP.get(raw_model, raw_model)
        try:
            messages = self.format_messages(query, retrieved_chunks, chat_history, thinking_enabled)
            
            response = await self.client.chat.completions.create(
                model=target_model,
                messages=messages,
                temperature=0.1,
                max_tokens=1024,
                stream=False
            )
            
            message = response.choices[0].message
            reasoning = getattr(message, "reasoning_content", None)
            content = getattr(message, "content", None) or ""
            
            if reasoning and thinking_enabled:
                return f"<think>\n{reasoning}\n</think>\n\n{content}".strip()
            return content.strip()
            
        except Exception as e:
            err_msg = str(e).lower()
            if "not found" in err_msg or "404" in err_msg or "does not exist" in err_msg or "bad request" in err_msg:
                logger.info(f"Model '{target_model}' not found in model server. Attempting auto-pull...")
                pulled = await self.pull_model_if_ollama(target_model)
                if pulled:
                    try:
                        logger.info(f"Retrying generate_response with newly pulled model: {target_model}")
                        messages = self.format_messages(query, retrieved_chunks, chat_history, thinking_enabled)
                        response = await self.client.chat.completions.create(
                            model=target_model,
                            messages=messages,
                            temperature=0.1,
                            max_tokens=1024,
                            stream=False
                        )
                        message = response.choices[0].message
                        reasoning = getattr(message, "reasoning_content", None)
                        content = getattr(message, "content", None) or ""
                        if reasoning and thinking_enabled:
                            return f"<think>\n{reasoning}\n</think>\n\n{content}".strip()
                        return content.strip()
                    except Exception as retry_err:
                        logger.error(f"Retry failed after successful model pull: {retry_err}")
            
            logger.error(f"Error generating response: {e}")
            return "An error occurred while generating the response."
    
    async def generate_response_stream(
        self, 
        query: str, 
        retrieved_chunks: List[Dict[str, Any]], 
        chat_history: List[Dict[str, str]] = None,
        model: str = None,
        thinking_enabled: bool = True
    ) -> AsyncGenerator[str, None]:
        """Generate a streaming response"""
        raw_model = model or self.model
        target_model = MODEL_MAP.get(raw_model, raw_model)
        try:
            messages = self.format_messages(query, retrieved_chunks, chat_history, thinking_enabled)
            
            response = await self.client.chat.completions.create(
                model=target_model,
                messages=messages,
                temperature=0.1,
                max_tokens=1024,
                stream=True
            )
            
            has_started_thinking = False
            async for chunk in response:
                if not chunk.choices:
                    continue
                delta = chunk.choices[0].delta
                
                # Retrieve content and native reasoning fields
                reasoning = getattr(delta, "reasoning_content", None)
                content = getattr(delta, "content", None)
                
                if reasoning and thinking_enabled:
                    if not has_started_thinking:
                        yield "<think>\n"
                        has_started_thinking = True
                    yield reasoning
                elif content:
                    if has_started_thinking:
                        yield "\n</think>\n\n"
                        has_started_thinking = False
                    yield content
                    
            if has_started_thinking:
                yield "\n</think>\n\n"
                     
        except Exception as e:
            err_msg = str(e).lower()
            if "not found" in err_msg or "404" in err_msg or "does not exist" in err_msg or "bad request" in err_msg:
                logger.info(f"Model '{target_model}' not found in model server during stream. Attempting auto-pull stream...")
                
                # Stream pull progress back to frontend
                async for pull_chunk in self.pull_model_stream(target_model):
                    yield pull_chunk
                    if "[PULL_ERROR" in pull_chunk:
                        return
                
                try:
                    logger.info(f"Retrying generate_response_stream with newly pulled model: {target_model}")
                    messages = self.format_messages(query, retrieved_chunks, chat_history, thinking_enabled)
                    response = await self.client.chat.completions.create(
                        model=target_model,
                        messages=messages,
                        temperature=0.1,
                        max_tokens=1024,
                        stream=True
                    )
                    has_started_thinking = False
                    async for chunk in response:
                        if not chunk.choices:
                            continue
                        delta = chunk.choices[0].delta
                        reasoning = getattr(delta, "reasoning_content", None)
                        content = getattr(delta, "content", None)
                        
                        if reasoning and thinking_enabled:
                            if not has_started_thinking:
                                yield "<think>\n"
                                has_started_thinking = True
                            yield reasoning
                        elif content:
                            if has_started_thinking:
                                yield "\n</think>\n\n"
                                has_started_thinking = False
                            yield content
                            
                    if has_started_thinking:
                        yield "\n</think>\n\n"
                    return
                except Exception as retry_err:
                    logger.error(f"Retry streaming failed after successful model pull: {retry_err}")
            
            logger.error(f"Error generating streaming response: {e}")
            yield "An error occurred while generating the response."

# Singleton instance
_llm_service = None

def get_llm_service() -> LLMService:
    global _llm_service
    if _llm_service is None:
        _llm_service = LLMService()
    return _llm_service
