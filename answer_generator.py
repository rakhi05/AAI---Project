# answer_generator.py
import logging
import config
from openai import OpenAI 

logger = logging.getLogger(__name__)
logging.basicConfig(level=config.LOG_LEVEL, format=config.LOG_FORMAT)
def initialize_llm():
    provider = config.LLM_PROVIDER

    if provider == "ollama":
        logger.info(f"Initializing Ollama LLM: {config.OLLAMA_MODEL} @ {config.OLLAMA_BASE_URL}")
        client = OpenAI(base_url=f"{config.OLLAMA_BASE_URL}/v1", api_key="ollama")
        return client, config.OLLAMA_MODEL

    elif provider == "openai":
        if not config.OPENAI_API_KEY:
            raise ValueError("OPENAI_API_KEY is not set.")
        logger.info(f"Initializing OpenAI LLM: {config.OPENAI_MODEL}")
        client = OpenAI(api_key=config.OPENAI_API_KEY)
        return client, config.OPENAI_MODEL

    elif provider == "vllm":
        logger.info(f"Initializing vLLM: {config.VLLM_MODEL} @ {config.VLLM_BASE_URL}")
        client = OpenAI(base_url=config.VLLM_BASE_URL, api_key=config.VLLM_API_KEY)
        return client, config.VLLM_MODEL

    else:
        raise ValueError(f"Unknown LLM_PROVIDER: '{provider}'. Choose ollama, openai, or vllm.")


def format_prompt(query, retrieved_chunks_data, chat_history=None):
    if not retrieved_chunks_data:
        context_str = "No relevant information found in the documents."
    else:
        parts = []
        for i, chunk in enumerate(retrieved_chunks_data):
            src = chunk['metadata'].get('source_pdf', 'N/A')
            pg  = chunk['metadata'].get('page_number', 'N/A')
            parts.append(f"Chunk {i+1} [Source: {src}, Page: {pg}]:{chunk['text']}")
        context_str = "".join(parts)

    system_message = ("You are a helpful AI assistant. Answer the question based on the following context extracted from relevant documents. "
    "The context may contain tables that span multiple original pages but are now presented as a single merged text. "
    "Synthesize information from the entire provided context to answer comprehensively. If required, refer all the extracted tables before arriving at the answer."
    "If the context does not contain the answer, state that the information is not found in the provided documents.")
    
    # Build messages list
    messages = [{"role": "system", "content": f"{system_message}\n\nContext:\n{context_str}"}]
    
    # Add chat history if provided
    if chat_history:
        messages.extend(chat_history)
    
    # Add current query
    messages.append({"role": "user", "content": query})
    
    return messages


def get_llm_answer(query, retrieved_chunks_data, llm_instance, chat_history=None):
    """
    llm_instance is now a (client, model_name) tuple returned by initialize_llm().
    chat_history is a list of {"role": "user"|"assistant", "content": str} dicts.
    """
    if not query:
        yield "No query provided."
        return
    if llm_instance is None:
        yield "LLM not available."
        return

    client, model = llm_instance
    messages = format_prompt(query, retrieved_chunks_data, chat_history)

    try:
        response = client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=config.LLM_TEMPERATURE,
            max_tokens=config.LLM_MAX_NEW_TOKENS,
            stream=True
        )
        for chunk in response:
            if chunk.choices and chunk.choices[0].delta.content is not None:
                yield chunk.choices[0].delta.content
    except Exception as e:
        logger.error(f"LLM invocation error: {e}", exc_info=True)
        yield "An error occurred while generating an answer."