import os
import time
import logging
import base64
import fitz  # PyMuPDF
from PIL import Image
from io import BytesIO
import numpy as np
from typing import Dict, Any

# Ensure Pillow compatibility patch is loaded
Image.ANTIALIAS = Image.Resampling.LANCZOS

logger = logging.getLogger(__name__)

# Lazy initialization helpers per device
_easyocr_readers = {}
_table_detectors = {}
_surya_predictors = {}
_nougat_model = None
_nougat_processor = None

def get_nougat_processor():
    global _nougat_processor
    if _nougat_processor is None:
        from transformers import NougatProcessor
        logger.info("Initializing NougatProcessor...")
        _nougat_processor = NougatProcessor.from_pretrained("facebook/nougat-small")
    return _nougat_processor

def get_nougat_model(device: str = "cpu"):
    global _nougat_model
    if _nougat_model is None:
        from transformers import VisionEncoderDecoderModel
        import torch
        
        if device == "mps" and torch.backends.mps.is_available():
            logger.info("Setting PyTorch CPU threads to 1 for MPS drive compatibility (Nougat)")
            torch.set_num_threads(1)
            
        logger.info(f"Initializing Nougat model on {device}...")
        
        # Load model
        model = VisionEncoderDecoderModel.from_pretrained("facebook/nougat-small")
        
        # Cast to float16 on GPU to conserve memory
        if device in ["cuda", "mps"]:
            model = model.to(device=device, dtype=torch.float16)
        else:
            model = model.to(device=device)
            
        _nougat_model = model
    return _nougat_model

def get_surya_predictors(device: str = "cpu"):
    global _surya_predictors
    if device not in _surya_predictors:
        import surya
        from surya.inference import SuryaInferenceManager
        from surya.layout import LayoutPredictor
        from surya.recognition import RecognitionPredictor
        import torch
        
        if device == "mps" and torch.backends.mps.is_available():
            logger.info("Setting PyTorch CPU threads to 1 for MPS drive compatibility (Surya)")
            torch.set_num_threads(1)
            
        logger.info(f"Initializing Surya Predictors on {device}...")
        
        # Temporarily set TORCH_DEVICE env var to let Surya pick the selected device
        old_device = os.environ.get("TORCH_DEVICE")
        os.environ["TORCH_DEVICE"] = device
        try:
            manager = SuryaInferenceManager()
            layout_pred = LayoutPredictor(manager)
            rec_pred = RecognitionPredictor(manager)
        finally:
            if old_device is not None:
                os.environ["TORCH_DEVICE"] = old_device
            else:
                os.environ.pop("TORCH_DEVICE", None)
                
        _surya_predictors[device] = (layout_pred, rec_pred)
    return _surya_predictors[device]

def get_surya_predictor(device: str = "cpu"):
    return get_surya_predictors(device)[0]

def get_easyocr(device: str = "cpu"):
    global _easyocr_readers
    if device not in _easyocr_readers:
        import easyocr
        import torch
        
        if device == "mps" and torch.backends.mps.is_available():
            logger.info("Setting PyTorch CPU threads to 1 for MPS drive compatibility (EasyOCR ablation)")
            torch.set_num_threads(1)
            
        gpu_flag = device in ["cuda", "mps"]
        logger.info(f"Initializing EasyOCR Reader (gpu={gpu_flag}, device={device})...")
        reader = easyocr.Reader(['en'], gpu=gpu_flag)
        
        # Verify that it loaded on the requested device if possible
        if gpu_flag and reader.device == "cpu":
            if device == "cuda" and not torch.cuda.is_available():
                raise RuntimeError("CUDA is not available in this PyTorch environment.")
            elif device == "mps" and not torch.backends.mps.is_available():
                raise RuntimeError("MPS is not available in this PyTorch environment.")
            else:
                raise RuntimeError(f"Requested device '{device}' could not be initialized by EasyOCR.")
                
        _easyocr_readers[device] = reader
    return _easyocr_readers[device]

def get_table_detector(model_name: str = "microsoft/table-transformer-detection", device: str = "cpu"):
    global _table_detectors
    if model_name in ["easyocr", "nougat"]:
        return model_name
    cache_key = (model_name, device)
    if cache_key not in _table_detectors:
        from transformers import pipeline
        import torch
        
        if device == "mps" and torch.backends.mps.is_available():
            logger.info("Setting PyTorch CPU threads to 1 for MPS drive compatibility (Table Transformer ablation)")
            torch.set_num_threads(1)
            
        if device == "cpu":
            pipeline_device = -1
        elif device == "cuda":
            if not torch.cuda.is_available():
                raise RuntimeError("CUDA is not available in this PyTorch environment.")
            pipeline_device = 0
        elif device == "mps":
            if not torch.backends.mps.is_available():
                raise RuntimeError("MPS is not available in this PyTorch environment.")
            pipeline_device = "mps"
        else:
            pipeline_device = -1
            
        logger.info(f"Loading Table Transformer model '{model_name}' for ablation on {device}...")
        _table_detectors[cache_key] = pipeline(
            "object-detection",
            model=model_name,
            device=pipeline_device
        )
    return _table_detectors[cache_key]

def run_ocr_ablation(file_path: str, page_number: int, device: str = "cpu", table_model: str = "microsoft/table-transformer-detection") -> Dict[str, Any]:
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"File {file_path} not found")

    doc = fitz.open(file_path)
    if page_number < 1 or page_number > len(doc):
        doc.close()
        raise ValueError(f"Invalid page number {page_number}. Document has {len(doc)} pages.")

    # Load page and convert to image at 100 DPI
    page = doc.load_page(page_number - 1)
    pix = page.get_pixmap(dpi=100)
    img_data = pix.tobytes("png")
    image = Image.open(BytesIO(img_data))
    image_np = np.array(image)
    
    dimensions = {"width": pix.width, "height": pix.height}
    doc.close()

    # Base64 encode the original page image to show in the UI
    page_image_base64 = base64.b64encode(img_data).decode('utf-8')

    results = {}

    # 1. EasyOCR + Table Transformer (Default)
    try:
        t0 = time.time()
        reader = get_easyocr(device)
        ocr_results = reader.readtext(image_np, detail=1, paragraph=False, contrast_ths=0.1)
        
        blocks = []
        for detection in ocr_results:
            bbox, text, conf = detection[0], detection[1], detection[2]
            if conf > 0.5 and text.strip():
                blocks.append({
                    "text": text,
                    "confidence": float(conf),
                    "bbox": [[float(coord) for coord in pt] for pt in bbox] if isinstance(bbox, (list, tuple)) else bbox
                })

        tables = []
        if table_model not in ["easyocr", "nougat"]:
            detector = get_table_detector(table_model, device)
            table_detections = detector(image)
            for table in table_detections:
                if table['score'] > 0.4:
                    box = table['box']
                    if isinstance(box, dict):
                        bbox_coords = [float(box.get('xmin', 0)), float(box.get('ymin', 0)), float(box.get('xmax', 0)), float(box.get('ymax', 0))]
                    elif isinstance(box, (list, tuple)):
                        bbox_coords = [float(coord) for coord in box]
                    else:
                        bbox_coords = box
                    tables.append({
                        "bbox": bbox_coords,
                        "confidence": float(table['score'])
                    })

        t1 = time.time()
        results["table_transformer"] = {
            "status": "success",
            "time_taken_seconds": round(t1 - t0, 3),
            "block_count": len(blocks),
            "char_count": sum(len(b["text"]) for b in blocks),
            "blocks": blocks,
            "tables": tables
        }
    except Exception as e:
        logger.error(f"Ablation Error (Table Transformer on {device}): {e}")
        results["table_transformer"] = {
            "status": "error",
            "error_message": str(e)
        }

    # 2. EasyOCR Only
    try:
        t0 = time.time()
        reader = get_easyocr(device)
        ocr_results = reader.readtext(image_np, detail=1, paragraph=False, contrast_ths=0.1)
        
        blocks = []
        for detection in ocr_results:
            bbox, text, conf = detection[0], detection[1], detection[2]
            if conf > 0.5 and text.strip():
                blocks.append({
                    "text": text,
                    "confidence": float(conf),
                    "bbox": [[float(coord) for coord in pt] for pt in bbox] if isinstance(bbox, (list, tuple)) else bbox
                })

        t1 = time.time()
        results["easyocr_only"] = {
            "status": "success",
            "time_taken_seconds": round(t1 - t0, 3),
            "block_count": len(blocks),
            "char_count": sum(len(b["text"]) for b in blocks),
            "blocks": blocks,
            "tables": []
        }
    except Exception as e:
        logger.error(f"Ablation Error (EasyOCR Only on {device}): {e}")
        results["easyocr_only"] = {
            "status": "error",
            "error_message": str(e)
        }

    # 3. Nougat (Math/Table OCR)
    try:
        t0 = time.time()
        processor = get_nougat_processor()
        model = get_nougat_model(device)
        
        # Render a higher DPI page image specifically for Nougat to maximize OCR accuracy
        doc = fitz.open(file_path)
        page = doc.load_page(page_number - 1)
        pix_nougat = page.get_pixmap(dpi=150)
        img_data_nougat = pix_nougat.tobytes("png")
        image_nougat = Image.open(BytesIO(img_data_nougat))
        doc.close()
        
        # Preprocess image
        pixel_values = processor(images=image_nougat, return_tensors="pt").pixel_values
        if device in ["cuda", "mps"]:
            import torch
            pixel_values = pixel_values.to(device=device, dtype=torch.float16)
        else:
            pixel_values = pixel_values.to(device=device)
            
        # Generate LaTeX math/text content
        outputs = model.generate(
            pixel_values,
            min_length=1,
            max_new_tokens=1024,
            bad_words_ids=[[processor.tokenizer.unk_token_id]],
        )
        
        sequence = processor.batch_decode(outputs, skip_special_tokens=True)[0]
        sequence = processor.post_process_generation(sequence, fix_markdown=True)
        t1 = time.time()
        
        # Parse output into visual paragraph/line blocks with sentence splitting
        import re
        blocks = []
        raw_lines = [line.strip() for line in sequence.split("\n") if line.strip()]
        lines = []
        for line in raw_lines:
            # Split paragraph into sentences to create more and better-distributed layout blocks
            sentences = re.split(r'(?<=[.!?])\s+', line)
            for s in sentences:
                s_strip = s.strip()
                if s_strip:
                    lines.append(s_strip)
                    
        for idx, line in enumerate(lines):
            # Create synthetic bounding box coordinates for overlay visualization
            blocks.append({
                "text": line,
                "confidence": 1.0,
                "bbox": [
                    [15.0, float(15 + idx * 30)],
                    [float(image.width - 15), float(15 + idx * 30)],
                    [float(image.width - 15), float(35 + idx * 30)],
                    [15.0, float(35 + idx * 30)]
                ]
            })
            
        results["nougat"] = {
            "status": "success",
            "time_taken_seconds": round(t1 - t0, 3),
            "block_count": len(blocks),
            "char_count": len(sequence),
            "blocks": blocks,
            "tables": []
        }
    except Exception as e:
        logger.error(f"Ablation Error (Nougat on {device}): {e}")
        results["nougat"] = {
            "status": "error",
            "error_message": str(e)
        }

    # 4. Surya (OCR Layout)
    try:
        t0 = time.time()
        _, rec_pred = get_surya_predictors(device)
        ocr_predictions = rec_pred([image], full_page=True)
        t1 = time.time()
        
        blocks = []
        tables = []
        if ocr_predictions and ocr_predictions[0].blocks:
            from bs4 import BeautifulSoup
            
            for idx, block in enumerate(ocr_predictions[0].blocks):
                lbl = block.label
                bbox_coords = [float(c) for c in block.bbox]
                xmin, ymin, xmax, ymax = bbox_coords[0], bbox_coords[1], bbox_coords[2], bbox_coords[3]
                
                if lbl.lower() in ["table"]:
                    tables.append({
                        "bbox": bbox_coords,
                        "confidence": float(block.confidence) if block.confidence is not None else 1.0
                    })
                
                # Parse HTML content to extract plain text
                text_content = ""
                if block.html:
                    try:
                        soup = BeautifulSoup(block.html, "html.parser")
                        text_content = soup.get_text(separator=" ").strip()
                    except Exception:
                        import re
                        text = re.sub(r'<[^>]+>', ' ', block.html)
                        text_content = re.sub(r'\s+', ' ', text).strip()
                
                if not text_content:
                    text_content = f"[{lbl.upper()}] Box" if lbl.lower() in ["picture", "table", "figure", "graphic"] else ""
                
                blocks.append({
                    "text": text_content,
                    "confidence": float(block.confidence) if block.confidence is not None else 1.0,
                    "bbox": [
                        [xmin, ymin],
                        [xmax, ymin],
                        [xmax, ymax],
                        [xmin, ymax]
                    ]
                })
                
        results["surya"] = {
            "status": "success",
            "time_taken_seconds": round(t1 - t0, 3),
            "block_count": len(blocks),
            "char_count": sum(len(b["text"]) for b in blocks),
            "blocks": blocks,
            "tables": tables
        }
    except ImportError:
        results["surya"] = {
            "status": "error",
            "error_message": f"surya-ocr package is not installed in the environment for device '{device}'."
        }
    except Exception as e:
        results["surya"] = {
            "status": "error",
            "error_message": str(e)
        }

    return {
        "page_number": page_number,
        "dimensions": dimensions,
        "page_image": page_image_base64,
        "results": results
    }
