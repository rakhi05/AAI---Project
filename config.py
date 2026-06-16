# config.py
import os
import yaml
import torch
from dotenv import load_dotenv

load_dotenv()

# Load YAML config
CONFIG_FILE = os.path.join(os.path.dirname(__file__), "config.yaml")
with open(CONFIG_FILE, "r") as f:
    _yaml_config = yaml.safe_load(f)

# Auth
HF_TOKEN = os.environ.get("HF_TOKEN", _yaml_config.get("auth", {}).get("hf_token"))
NGROK_AUTH_TOKEN = os.environ.get("NGROK_AUTH_TOKEN", _yaml_config.get("auth", {}).get("ngrok_token"))

# LLM
_llm = _yaml_config.get("llm", {})
LLM_PROVIDER = os.environ.get("LLM_PROVIDER", _llm.get("provider", "ollama"))
LLM_TEMPERATURE = float(os.environ.get("LLM_TEMPERATURE", _llm.get("temperature", 0.1)))
LLM_MAX_NEW_TOKENS = int(os.environ.get("LLM_MAX_NEW_TOKENS", _llm.get("max_new_tokens", 600)))

OLLAMA_BASE_URL = os.environ.get("OLLAMA_BASE_URL", _llm.get("ollama", {}).get("base_url", "http://localhost:11434"))
OLLAMA_MODEL = os.environ.get("OLLAMA_MODEL", _llm.get("ollama", {}).get("model", "phi3:mini"))

OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", _llm.get("openai", {}).get("api_key", ""))
OPENAI_MODEL = os.environ.get("OPENAI_MODEL", _llm.get("openai", {}).get("model", "gpt-4o-mini"))

# Embedding
_embedding = _yaml_config.get("embedding", {})
EMBEDDING_MODEL_NAME = _embedding.get("model_name", "sentence-transformers/all-MiniLM-L6-v2")
_force_device = _yaml_config.get("device")

if _force_device:
    EMBEDDING_DEVICE = _force_device
elif os.environ.get("CUDA_IS_AVAILABLE", "false").lower() == "true":
    EMBEDDING_DEVICE = "cuda"
elif getattr(torch.backends, "mps", None) and torch.backends.mps.is_available():
    EMBEDDING_DEVICE = "mps"
else:
    EMBEDDING_DEVICE = "cpu"

# Models
_models = _yaml_config.get("models", {})
TABLE_DETECTION_MODEL = _models.get("table_detection", "microsoft/table-transformer-detection")
OCR_LANGUAGES = _models.get("ocr_languages", ["en"])

# Retrieval
_retrieval = _yaml_config.get("retrieval", {})
TOP_N_RETRIEVAL = _retrieval.get("top_n", 5)
DEFAULT_INDEX_DIR = _retrieval.get("index_dir", "vector_store")
DEFAULT_INDEX_NAME = _retrieval.get("index_name", "faiss_index")

# Processing
_processing = _yaml_config.get("processing", {})
PDF_TO_IMAGE_DPI = _processing.get("pdf_dpi", 200)
PROCESSED_DATA_DIR = _processing.get("processed_dir", "processed_pdf_data")

# App
_app = _yaml_config.get("app", {})
STREAMLIT_SERVER_PORT = _app.get("streamlit_port", 8501)
LOG_LEVEL = os.environ.get("LOG_LEVEL", _app.get("log_level", "INFO"))
LOG_FORMAT = _app.get("log_format", "%(asctime)s - %(name)s - %(levelname)s - %(message)s")

# --- Startup Checks ---
if LLM_PROVIDER not in ("ollama", "openai", "vllm"):
    print(f"Warning: Unknown LLM_PROVIDER '{LLM_PROVIDER}'. Valid options: ollama, openai, vllm.")

if LLM_PROVIDER == "openai" and not OPENAI_API_KEY:
    print("Warning: LLM_PROVIDER is 'openai' but OPENAI_API_KEY is not set.")

if LLM_PROVIDER == "ollama" and not OPENAI_API_KEY:
    print("Warning: OPENAI_API_KEY is not set. If Ollama fails, there will be no fallback available.")