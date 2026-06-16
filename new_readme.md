# AAI-RAG Deployment Guide

This guide provides step-by-step instructions for setting up and deploying the AAI-RAG application, a Retrieval-Augmented Generation (RAG) system utilizing local Large Language Models (LLMs) via Ollama.

## Prerequisites
- **Python 3.10+** (Conda is recommended for environment management)
- **Ollama** installed on your system (for running local LLMs)
- **Hugging Face Account** (for downloading the table detection model)

---

## 1. Install and Setup Ollama
Ollama is used to run local language models efficiently.

1. Download and install Ollama from [ollama.ai](https://ollama.ai).
2. Start the Ollama application.
3. Open your terminal and pull the language model specified in your `.env` file (e.g., `llama3.2`):
   ```bash
   ollama pull llama3.2
   ```

## 2. Set Up the Python Environment
It is highly recommended to use a virtual environment to manage dependencies. 

1. Create a Conda environment:
   ```bash
   conda create -n aai-rag python=3.10 -y
   ```
2. Activate the environment:
   ```bash
   conda activate aai-rag
   ```
3. Install the required dependencies:
   ```bash
   pip install -r requirements.txt
   ```

## 3. Environment Configuration
The application relies on environment variables for configuration. Create a `.env` file in the root directory (if not already present) and populate it with the following:

```ini
# Ollama Configuration
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2

# Hugging Face Token 
# Required for downloading the table detection model (microsoft/table-transformer-detection)
# Generate a token here: https://huggingface.co/settings/tokens
HF_TOKEN=your_hugging_face_token_here
```

## 4. Prepare Your Data
The system requires PDFs to ingest and index.
1. Create a directory named `data` in the root of the project:
   ```bash
   mkdir data
   ```
2. Place all the PDF documents you want to query inside this `data/` folder.

## 5. Running the Application

### Option A: Streamlit UI (Recommended)
The easiest way to interact with the AAI-RAG system is via its web interface.

1. Start the Streamlit server:
   ```bash
   streamlit run app.py
   ```
2. Open the provided Local URL (usually `http://localhost:8501`) in your browser. The app will automatically process the PDFs in the `data/` directory, build the FAISS vector index, and present a chat interface.

### Option B: Command Line Interface (CLI)
You can also run queries directly from your terminal.

1. To process the documents and query them:
   ```bash
   python main.py data/ --query "Your question goes here"
   ```
2. If you add new documents and need to rebuild the index, append the `--reindex` flag:
   ```bash
   python main.py data/ --query "Your question goes here" --reindex
   ```

## 6. Hardware Acceleration
- **Apple Silicon (M1/M2/M3)**: The code will automatically detect and utilize the Mac Metal Performance Shaders (MPS) to hardware-accelerate embeddings, OCR, and table detection. OpenMP multithreading is also configured out-of-the-box to prevent FAISS segmentation faults.
- **NVIDIA GPUs**: CUDA will be utilized automatically if PyTorch detects a compatible device.
