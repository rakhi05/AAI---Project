#!/bin/bash

# Exit immediately if a command exits with a non-zero status.
set -e

echo "======================================"
echo "   AAI-RAG Installation Script"
echo "======================================"

# 1. Create Data Directory
echo "[1/4] Creating data directory..."
mkdir -p data
echo "Data directory created at ./data. (Please place your PDFs here later)"

# 2. Setup .env file
echo "[2/4] Setting up .env file..."
if [ ! -f .env ]; then
    echo "Creating a default .env file..."
    cat <<EOF > .env
# Ollama Configuration
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2

# Hugging Face Token (get from https://huggingface.co/settings/tokens)
# Needed for table detection model
HF_TOKEN=your_hugging_face_token_here
EOF
    echo ".env file created. Please remember to replace 'your_hugging_face_token_here' with your actual HF token."
else
    echo ".env file already exists. Skipping."
fi

# 3. Pull Ollama Model
echo "[3/4] Pulling Ollama Model (llama3.2)..."
if command -v ollama >/dev/null 2>&1; then
    echo "Ollama is installed. Pulling model..."
    ollama pull llama3.2
else
    echo "WARNING: Ollama is not installed or not in your PATH."
    echo "Please install Ollama from https://ollama.ai and run 'ollama pull llama3.2' manually."
fi

# 4. Setup Python Environment via Conda
echo "[4/4] Setting up Conda Environment (aai-rag)..."
if command -v conda >/dev/null 2>&1; then
    # Check if environment already exists
    if conda info --envs | grep -q 'aai-rag'; then
        echo "Conda environment 'aai-rag' already exists. Installing/Updating dependencies..."
    else
        echo "Creating Conda environment 'aai-rag' with Python 3.10..."
        conda create -n aai-rag python=3.10 -y
    fi
    
    echo "Installing dependencies using pip within the conda environment..."
    # We use conda run so we don't have to deal with shell init script sourcing
    conda run -n aai-rag pip install -r requirements.txt
    
    echo "======================================"
    echo "Installation Complete!"
    echo "======================================"
    echo ""
    echo "To start the application, run the following commands:"
    echo "  conda activate aai-rag"
    echo "  streamlit run app.py"
    echo ""
    echo "Don't forget to put your PDF files in the ./data directory and update your HF_TOKEN in the .env file!"
else
    echo "ERROR: Conda is not installed or not in your PATH."
    echo "Please install Miniconda or Anaconda and try again."
    exit 1
fi
