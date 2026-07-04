import os
import fitz  # PyMuPDF
from pdf2image import convert_from_path
import easyocr
from transformers import pipeline
from PIL import Image
# Hotfix for EasyOCR compatibility with newer Pillow versions
Image.ANTIALIAS = Image.Resampling.LANCZOS
import logging
from celery_app import celery_app
from config import get_settings
from services.weaviate_service import get_weaviate_service
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from database import Document, ProcessingTask
from typing import List, Dict, Any
import json

logger = logging.getLogger(__name__)
settings = get_settings()

# Initialize models (lazy load in worker)
_ocr_readers = {}
_table_detectors = {}

def get_ocr(device: str = "cpu"):
    global _ocr_readers
    if device not in _ocr_readers:
        import torch
        if device == "mps" and torch.backends.mps.is_available():
            logger.info("Setting PyTorch CPU threads to 1 for MPS drive compatibility (EasyOCR)")
            torch.set_num_threads(1)
        gpu_flag = device in ["cuda", "mps"]
        logger.info(f"Initializing EasyOCR Reader in task (gpu={gpu_flag}, device={device})...")
        reader = easyocr.Reader(['en'], gpu=gpu_flag)
        
        # Verify that it loaded on the requested device if possible
        if gpu_flag and reader.device == "cpu":
            if device == "cuda" and not torch.cuda.is_available():
                logger.warning("CUDA is not available. EasyOCR falling back to CPU.")
            elif device == "mps" and not torch.backends.mps.is_available():
                logger.warning("MPS is not available. EasyOCR falling back to CPU.")
                
        _ocr_readers[device] = reader
    return _ocr_readers[device]

def get_table_detector(model_name: str = None, device: str = "cpu"):
    global _table_detectors
    if not model_name:
        model_name = "microsoft/table-transformer-detection"
    
    cache_key = (model_name, device)
    if cache_key in _table_detectors:
        return _table_detectors[cache_key]
    
    if model_name in ["easyocr", "nougat"]:
        _table_detectors[cache_key] = model_name
        return model_name

    if model_name == "surya":
        try:
            import surya
            _table_detectors[cache_key] = "surya"
            return "surya"
        except ImportError:
            logger.warning("surya-ocr package is not installed. Falling back to default Table Transformer.")
            model_name = "microsoft/table-transformer-detection"
            # Update cache key for fallback
            cache_key = (model_name, device)
            if cache_key in _table_detectors:
                return _table_detectors[cache_key]
        
    try:
        import torch
        if device == "mps" and torch.backends.mps.is_available():
            logger.info("Setting PyTorch CPU threads to 1 for MPS drive compatibility (Table Transformer)")
            torch.set_num_threads(1)
        if device == "cpu":
            pipeline_device = -1
        elif device == "cuda":
            pipeline_device = "cuda" if torch.cuda.is_available() else -1
            if pipeline_device == -1:
                logger.warning("CUDA is not available. Table Transformer falling back to CPU.")
        elif device == "mps":
            pipeline_device = "mps" if torch.backends.mps.is_available() else -1
            if pipeline_device == -1:
                logger.warning("MPS is not available. Table Transformer falling back to CPU.")
        else:
            pipeline_device = -1
            
        logger.info(f"Loading table detection model {model_name} in task on {device} (pipeline_device={pipeline_device})...")
        detector = pipeline(
            "object-detection",
            model=model_name,
            device=pipeline_device
        )
        _table_detectors[cache_key] = detector
        return detector
    except Exception as e:
        logger.error(f"Failed to load table detection model {model_name} on {device}: {e}. Falling back to default.")
        default_model = "microsoft/table-transformer-detection"
        default_cache_key = (default_model, device)
        if default_cache_key in _table_detectors:
            return _table_detectors[default_cache_key]
        try:
            import torch
            if device == "mps" and torch.backends.mps.is_available():
                logger.info("Setting PyTorch CPU threads to 1 for MPS drive compatibility (Table Transformer fallback)")
                torch.set_num_threads(1)
            if device == "cpu":
                pipeline_device = -1
            elif device == "cuda":
                pipeline_device = "cuda" if torch.cuda.is_available() else -1
            elif device == "mps":
                pipeline_device = "mps" if torch.backends.mps.is_available() else -1
            else:
                pipeline_device = -1
                
            detector = pipeline(
                "object-detection",
                model=default_model,
                device=pipeline_device
            )
            _table_detectors[default_cache_key] = detector
            return detector
        except Exception as ex:
            logger.error(f"Failed to load default table transformer model: {ex}")
            return None

def save_ocr_output_logs(pdf_path: str, pages_data: List[Dict[str, Any]]):
    """Save structured JSON and readable text OCR logs to disk for each processed PDF"""
    try:
        json_path = f"{pdf_path}_ocr_output.json"
        txt_path = f"{pdf_path}_ocr_output.txt"
        
        # 1. Save structured JSON
        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(pages_data, f, indent=2, ensure_ascii=False)
        logger.info(f"Saved OCR structured JSON output log to {json_path}")
        
        # 2. Save human-readable text log
        with open(txt_path, "w", encoding="utf-8") as f:
            f.write(f"=== OCR EXTRACTION LOGS ===\n")
            f.write(f"File: {os.path.basename(pdf_path)}\n")
            f.write(f"Total Pages: {len(pages_data)}\n\n")
            
            for page in pages_data:
                page_num = page.get("page_number", 0)
                content = page.get("content", [])
                
                f.write(f"--- Page {page_num} ---\n")
                if not content:
                    f.write("[Empty or no content extracted]\n\n")
                    continue
                    
                for idx, block in enumerate(content):
                    b_type = block.get("type", "plain_text")
                    conf = block.get("confidence", 1.0)
                    bbox = block.get("bbox", [])
                    text = block.get("text", "").strip()
                    
                    if b_type == "table":
                        f.write(f"[Block #{idx+1}] Type: Table, Confidence: {conf:.2f}\n")
                        f.write(f"Bounding Box: {bbox}\n")
                        extracted_text = block.get("extracted_text_list", [])
                        if extracted_text:
                            f.write(f"Table Content:\n{extracted_text}\n")
                        else:
                            f.write("Table Content: [Empty or not parsed]\n")
                    else:
                        f.write(f"[Block #{idx+1}] Type: Text, Confidence: {conf:.2f}\n")
                        if text:
                            f.write(f"Text:\n{text}\n")
                        else:
                            f.write("Text: [Empty]\n")
                    f.write("\n")
                f.write("\n")
                
        logger.info(f"Saved OCR readable text log to {txt_path}")
    except Exception as e:
        logger.error(f"Failed to save OCR logs for {pdf_path}: {e}")

def sort_ocr_blocks(blocks: List[Dict], page_width: float) -> List[Dict]:
    """Sort text blocks to preserve column order in multi-column layouts"""
    if not blocks:
        return []
    
    if not page_width or page_width <= 0:
        return sorted(blocks, key=lambda b: min(pt[1] for pt in b["bbox"]))
        
    def get_bounds(bbox):
        xs = [pt[0] for pt in bbox]
        ys = [pt[1] for pt in bbox]
        return min(xs), max(xs), min(ys), max(ys)
        
    mid_x = page_width / 2.0
    left_boundary = mid_x - (page_width * 0.05)
    right_boundary = mid_x + (page_width * 0.05)
    
    left_count = 0
    right_count = 0
    crossing_count = 0
    
    for b in blocks:
        xmin, xmax, _, _ = get_bounds(b["bbox"])
        if xmax <= right_boundary:
            left_count += 1
        elif xmin >= left_boundary:
            right_count += 1
        else:
            crossing_count += 1
            
    is_double_column = (left_count > 2 and right_count > 2 and 
                        (left_count + right_count) > 2 * crossing_count)
                        
    if not is_double_column:
        # Sort top-to-bottom, left-to-right
        return sorted(blocks, key=lambda b: (min(pt[1] for pt in b["bbox"]), min(pt[0] for pt in b["bbox"])))
        
    headers = []
    footers = []
    left_col = []
    right_col = []
    
    # Estimate min/max vertical coordinates to determine page height boundaries
    ys = []
    for b in blocks:
        _, _, ymin, ymax = get_bounds(b["bbox"])
        ys.extend([ymin, ymax])
    min_y = min(ys) if ys else 0
    max_y = max(ys) if ys else 1000
    page_height = max_y - min_y
    
    header_limit = min_y + (page_height * 0.12)
    footer_limit = max_y - (page_height * 0.12)
    
    for b in blocks:
        xmin, xmax, ymin, ymax = get_bounds(b["bbox"])
        
        # Header/Footer check
        if ymax < header_limit and (xmax - xmin) > page_width * 0.5:
            headers.append(b)
        elif ymin > footer_limit and (xmax - xmin) > page_width * 0.5:
            footers.append(b)
        # Column checks
        elif xmax <= mid_x + (page_width * 0.05):
            left_col.append(b)
        elif xmin >= mid_x - (page_width * 0.05):
            right_col.append(b)
        else:
            center_x = (xmin + xmax) / 2.0
            if center_x < mid_x:
                left_col.append(b)
            else:
                right_col.append(b)
                
    headers_sorted = sorted(headers, key=lambda b: (min(pt[1] for pt in b["bbox"]), min(pt[0] for pt in b["bbox"])))
    footers_sorted = sorted(footers, key=lambda b: (min(pt[1] for pt in b["bbox"]), min(pt[0] for pt in b["bbox"])))
    left_sorted = sorted(left_col, key=lambda b: min(pt[1] for pt in b["bbox"]))
    right_sorted = sorted(right_col, key=lambda b: min(pt[1] for pt in b["bbox"]))
    
    return headers_sorted + left_sorted + right_sorted + footers_sorted

def extract_table_cells_and_format(table_bbox: List[float], inside_blocks: List[Dict]) -> tuple:
    """Group EasyOCR text blocks within a table bounding box into rows and format as a Markdown table"""
    if not inside_blocks:
        return [], []
        
    def get_y_center(b):
        ys = [pt[1] for pt in b["bbox"]]
        return (min(ys) + max(ys)) / 2.0
        
    inside_blocks_sorted = sorted(inside_blocks, key=get_y_center)
    
    heights = []
    for b in inside_blocks_sorted:
        ys = [pt[1] for pt in b["bbox"]]
        heights.append(max(ys) - min(ys))
    avg_height = sum(heights) / len(heights) if heights else 15
    row_threshold = avg_height * 0.8
    
    rows = []
    current_row = []
    current_y_center = None
    
    for b in inside_blocks_sorted:
        y_center = get_y_center(b)
        if not current_row:
            current_row.append(b)
            current_y_center = y_center
        else:
            if abs(y_center - current_y_center) < row_threshold:
                current_row.append(b)
                current_y_center = sum(get_y_center(x) for x in current_row) / len(current_row)
            else:
                rows.append(current_row)
                current_row = [b]
                current_y_center = y_center
    if current_row:
        rows.append(current_row)
        
    markdown_rows = []
    if not rows:
        return [], []
        
    num_cols = max(len(r) for r in rows)
    if num_cols == 0:
        return [], []
        
    sorted_rows = []
    for r in rows:
        sorted_r = sorted(r, key=lambda b: min(pt[0] for pt in b["bbox"]))
        sorted_rows.append([b["text"].replace("|", "\\|") for b in sorted_r])
        
    header_cells = sorted_rows[0]
    if len(header_cells) < num_cols:
        header_cells += [""] * (num_cols - len(header_cells))
    markdown_rows.append("| " + " | ".join(header_cells) + " |")
    
    markdown_rows.append("| " + " | ".join(["---"] * num_cols) + " |")
    
    start_idx = 1 if len(sorted_rows) > 1 else 0
    for r in sorted_rows[start_idx:]:
        cells = r
        if len(cells) < num_cols:
            cells += [""] * (num_cols - len(cells))
        markdown_rows.append("| " + " | ".join(cells) + " |")
        
    return markdown_rows, inside_blocks

def extract_content_from_pdf(pdf_path: str, table_model: str = None, task_instance = None, document_id: int = None, db = None, device: str = "cpu") -> List[Dict[str, Any]]:
    """Extract text, tables, and OCR content from PDF, using native digital text fallback if available"""
    pages_data = []
    
    # Try to load existing local OCR raw dictionary file if it exists
    ocr_raw_path = f"{pdf_path}_ocr_raw.json"
    ocr_raw_data = {}
    if os.path.exists(ocr_raw_path):
        try:
            with open(ocr_raw_path, "r", encoding="utf-8") as f:
                ocr_raw_data = json.load(f)
            logger.info(f"Loaded existing OCR raw outputs from {ocr_raw_path}")
        except Exception as e:
            logger.error(f"Failed to read OCR raw outputs from {ocr_raw_path}: {e}")
    
    try:
        import numpy as np
        from io import BytesIO
        
        doc = fitz.open(pdf_path)
        num_pages = len(doc)
        logger.info(f"Processing PDF {pdf_path} with {num_pages} pages...")
        
        from tqdm import tqdm
        pbar = tqdm(range(num_pages), desc=f"Processing {os.path.basename(pdf_path)}")
        for page_idx in pbar:
            page_num = page_idx + 1
            pbar.set_description(f"Page {page_num}/{num_pages}")
            
            # Update celery task and database progress
            if task_instance and document_id and db:
                page_progress = 30 + int((page_idx / num_pages) * 30)
                status_text = f"Processing page {page_num}/{num_pages}"
                task_instance.update_state(state='PROGRESS', meta={'progress': page_progress, 'status': status_text})
                
                # Direct DB update
                try:
                    task = db.query(ProcessingTask).filter(ProcessingTask.document_id == document_id).first()
                    if task:
                        task.progress = page_progress
                        if not task.result:
                            task.result = {}
                        task.result = {**task.result, "status_text": status_text}
                        db.commit()
                except Exception as e:
                    logger.error(f"Failed to update db progress in page loop: {e}")
            page_content = []
            
            # Check if there are saved ablation results for this page in the JSON file
            saved_page_data = ocr_raw_data.get(str(page_num))
            if saved_page_data and isinstance(saved_page_data, dict):
                ablation_results = saved_page_data.get("results", {})
                
                # Determine which model results to use
                chosen_model = None
                model_mapping = {
                    "microsoft/table-transformer-detection": "table_transformer",
                    "table_transformer": "table_transformer",
                    "easyocr": "easyocr_only",
                    "easyocr_only": "easyocr_only",
                    "nougat": "nougat",
                    "surya": "surya"
                }
                
                if table_model and table_model in model_mapping:
                    candidate_key = model_mapping[table_model]
                    if ablation_results.get(candidate_key, {}).get("status") == "success":
                        chosen_model = candidate_key
                
                if not chosen_model:
                    # Default sequence: table_transformer, then easyocr_only
                    for key in ["table_transformer", "easyocr_only", "surya", "nougat"]:
                        if ablation_results.get(key, {}).get("status") == "success":
                            chosen_model = key
                            break
                
                if not chosen_model:
                    # Check any other key in ablation results
                    for key, val in ablation_results.items():
                        if isinstance(val, dict) and val.get("status") == "success":
                            chosen_model = key
                            break
                            
                if chosen_model:
                    logger.info(f"Page {page_num}: Using saved OCR results from ablation model '{chosen_model}'")
                    model_data = ablation_results[chosen_model]
                    
                    # Read blocks
                    all_ocr_blocks = []
                    for b in model_data.get("blocks", []):
                        all_ocr_blocks.append({
                            "type": "plain_text",
                            "text": b.get("text", ""),
                            "confidence": float(b.get("confidence", 1.0)),
                            "bbox": b.get("bbox", [])
                        })
                    
                    # Read tables
                    detected_tables = []
                    for t in model_data.get("tables", []):
                        detected_tables.append({
                            "type": "table",
                            "bbox": t.get("bbox", []),
                            "confidence": float(t.get("confidence", 1.0)),
                            "extracted_text_list": t.get("extracted_text_list", [])
                        })
                        
                    # Process table cells reconstruction and layout sorting
                    final_tables = []
                    consumed_indices = set()
                    for table in detected_tables:
                        t_xmin, t_ymin, t_xmax, t_ymax = table["bbox"]
                        table_blocks = []
                        for idx, b in enumerate(all_ocr_blocks):
                            xs = [pt[0] for pt in b["bbox"]]
                            ys = [pt[1] for pt in b["bbox"]]
                            if not xs or not ys:
                                continue
                            b_xmin, b_xmax, b_ymin, b_ymax = min(xs), max(xs), min(ys), max(ys)
                            b_cx = (b_xmin + b_xmax) / 2.0
                            b_cy = (b_ymin + b_ymax) / 2.0
                            
                            if t_xmin <= b_cx <= t_xmax and t_ymin <= b_cy <= t_ymax:
                                table_blocks.append(b)
                                consumed_indices.add(idx)
                                
                        markdown_rows, _ = extract_table_cells_and_format(table["bbox"], table_blocks)
                        table["extracted_text_list"] = markdown_rows
                        final_tables.append(table)
                        
                    remaining_blocks = [b for idx, b in enumerate(all_ocr_blocks) if idx not in consumed_indices]
                    
                    p_obj = doc.load_page(page_idx)
                    p_width = float(p_obj.rect.width) if p_obj else 612.0
                    sorted_remaining = sort_ocr_blocks(remaining_blocks, p_width)
                    
                    def get_ymin(item):
                        if item.get("type") == "table":
                            return item["bbox"][1]
                        else:
                            ys = [pt[1] for pt in item["bbox"]]
                            return min(ys) if ys else 0
                            
                    combined = sorted_remaining + final_tables
                    combined.sort(key=get_ymin)
                    
                    pages_data.append({
                        "page_number": page_num,
                        "source_pdf": pdf_path,
                        "content": combined
                    })
                    continue  # Skip native / OCR logic for this page
            
            page = doc.load_page(page_idx)
            
            # Check for digital text blocks first
            text_blocks = page.get_text("blocks")
            # Filter text blocks (block_type == 0 is text) and make sure it has content
            digital_text_blocks = [b for b in text_blocks if b[6] == 0 and b[4].strip()]
            digital_text_len = sum(len(b[4].strip()) for b in digital_text_blocks)
            
            page_content = []
            
            # If the page contains substantial digital text, extract it directly
            if digital_text_len > 20:
                logger.info(f"Page {page_num}: Found digital text ({digital_text_len} chars). Skipping OCR.")
                for b in digital_text_blocks:
                    x0, y0, x1, y1, text, block_no, block_type = b
                    # Construct a bounding box representation (4 corners clockwise)
                    bbox = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
                    page_content.append({
                        "type": "plain_text",
                        "text": text.strip(),
                        "confidence": 1.0,
                        "bbox": bbox
                    })
            else:
                logger.info(f"Page {page_num}: No substantial digital text found. Initializing and running OCR...")
                # Lazy-load the heavy OCR and table detection models only when we actually encounter a scanned page
                ocr_reader = get_ocr(device)
                table_detector = get_table_detector(table_model, device)
                
                # Render page to a pixmap (image) - using 100 DPI to avoid OOM crashes
                pix = page.get_pixmap(dpi=100)
                img_data = pix.tobytes("png")
                image = Image.open(BytesIO(img_data))
                
                # Convert PIL Image to numpy array for EasyOCR
                image_np = np.array(image)
                
                # Run OCR on the page
                ocr_results = ocr_reader.readtext(
                    image_np,
                    detail=1,
                    paragraph=False,
                    contrast_ths=0.1
                )
                
                # Detect tables
                table_results = []
                if table_detector == "surya":
                    try:
                        from services.ocr_ablation import get_surya_predictor
                        predictor = get_surya_predictor(device)
                        predictions = predictor([image])
                        if predictions:
                            for box in predictions[0].bboxes:
                                if box.label.lower() in ["table"]:
                                    table_results.append({
                                        "box": box.bbox,
                                        "score": box.confidence
                                    })
                    except Exception as e:
                        logger.error(f"Error running Surya layout: {e}")
                elif table_detector in ["easyocr", "nougat"]:
                    table_results = []
                elif table_detector is not None:
                    try:
                        table_results = table_detector(image)
                    except Exception as e:
                        logger.error(f"Error running table detection model: {e}")
                        table_results = []
                
                # Process OCR results
                all_ocr_blocks = []
                for detection in ocr_results:
                    bbox, text, conf = detection[0], detection[1], detection[2]
                    if conf > 0.5 and text.strip():
                        # Convert bbox coords to standard python types if they are numpy/etc
                        serializable_bbox = [[float(coord) for coord in pt] for pt in bbox] if isinstance(bbox, (list, tuple)) else bbox
                        all_ocr_blocks.append({
                            "type": "plain_text",
                            "text": text,
                            "confidence": float(conf),
                            "bbox": serializable_bbox
                        })
                
                # Process detected tables (simplified)
                detected_tables = []
                for table in table_results:
                    if table['score'] > 0.4:
                        box = table['box']
                        if isinstance(box, dict):
                            bbox_coords = [float(box.get('xmin', 0)), float(box.get('ymin', 0)), float(box.get('xmax', 0)), float(box.get('ymax', 0))]
                        elif isinstance(box, (list, tuple)):
                            bbox_coords = [float(coord) for coord in box]
                        else:
                            bbox_coords = box
                        detected_tables.append({
                            "type": "table",
                            "bbox": bbox_coords,
                            "confidence": float(table['score']),
                            "extracted_text_list": []
                        })
                        
                # Perform cell extraction and layout sorting
                final_tables = []
                consumed_indices = set()
                for table in detected_tables:
                    t_xmin, t_ymin, t_xmax, t_ymax = table["bbox"]
                    table_blocks = []
                    for idx, b in enumerate(all_ocr_blocks):
                        xs = [pt[0] for pt in b["bbox"]]
                        ys = [pt[1] for pt in b["bbox"]]
                        if not xs or not ys:
                            continue
                        b_xmin, b_xmax, b_ymin, b_ymax = min(xs), max(xs), min(ys), max(ys)
                        b_cx = (b_xmin + b_xmax) / 2.0
                        b_cy = (b_ymin + b_ymax) / 2.0
                        
                        if t_xmin <= b_cx <= t_xmax and t_ymin <= b_cy <= t_ymax:
                            table_blocks.append(b)
                            consumed_indices.add(idx)
                            
                    markdown_rows, _ = extract_table_cells_and_format(table["bbox"], table_blocks)
                    table["extracted_text_list"] = markdown_rows
                    final_tables.append(table)
                    
                remaining_blocks = [b for idx, b in enumerate(all_ocr_blocks) if idx not in consumed_indices]
                
                page_width = float(pix.width) if pix else 612.0
                sorted_remaining = sort_ocr_blocks(remaining_blocks, page_width)
                
                def get_ymin(item):
                    if item.get("type") == "table":
                        return item["bbox"][1]
                    else:
                        ys = [pt[1] for pt in item["bbox"]]
                        return min(ys) if ys else 0
                        
                combined = sorted_remaining + final_tables
                combined.sort(key=get_ymin)
                
                page_content = combined
                
                # Free up memory immediately
                pix = None
                image = None
                image_np = None
            
            pages_data.append({
                "page_number": page_num,
                "source_pdf": pdf_path,
                "content": page_content
            })
            
        doc.close()
            
    except Exception as e:
        logger.error(f"Error extracting content from {pdf_path}: {e}")
        raise
    
    # Save structured and readable OCR logs for each processed file
    save_ocr_output_logs(pdf_path, pages_data)
    
    return pages_data

def group_content_to_blocks(pages_data: List[Dict]) -> List[Dict]:
    """Group extracted content into contextual blocks, treating tables as separate blocks"""
    blocks = []
    
    for page_data in pages_data:
        page_content = page_data.get('content', [])
        current_group = []
        
        for item in page_content:
            if item.get('type') == 'table':
                # Flush the current group before starting a table block
                if current_group:
                    text_parts = [
                        i['text'] for i in current_group 
                        if i.get('type') == 'plain_text'
                    ]
                    if text_parts:
                        blocks.append({
                            'text': ' '.join(text_parts),
                            'source_pdf': page_data['source_pdf'],
                            'page_number': page_data['page_number'],
                            'type': 'text',
                            'metadata': {
                                'page': page_data['page_number'],
                                'source': os.path.basename(page_data['source_pdf'])
                            }
                        })
                    current_group = []
                
                # Add table block as its own separate chunk
                extracted_text_list = item.get('extracted_text_list', [])
                if extracted_text_list:
                    table_md = '\n'.join(extracted_text_list)
                    blocks.append({
                        'text': table_md,
                        'source_pdf': page_data['source_pdf'],
                        'page_number': page_data['page_number'],
                        'type': 'table',
                        'metadata': {
                            'page': page_data['page_number'],
                            'source': os.path.basename(page_data['source_pdf'])
                        }
                    })
                continue
                
            current_group.append(item)
            if len(current_group) > 5:
                if current_group:
                    text_parts = [
                        i['text'] for i in current_group 
                        if i.get('type') == 'plain_text'
                    ]
                    if text_parts:
                        blocks.append({
                            'text': ' '.join(text_parts),
                            'source_pdf': page_data['source_pdf'],
                            'page_number': page_data['page_number'],
                            'type': 'text',
                            'metadata': {
                                'page': page_data['page_number'],
                                'source': os.path.basename(page_data['source_pdf'])
                            }
                        })
                    current_group = []
                    
        # Flush remaining items
        if current_group:
            text_parts = [
                i['text'] for i in current_group 
                if i.get('type') == 'plain_text'
            ]
            if text_parts:
                blocks.append({
                    'text': ' '.join(text_parts),
                    'source_pdf': page_data['source_pdf'],
                    'page_number': page_data['page_number'],
                    'type': 'text',
                    'metadata': {
                        'page': page_data['page_number'],
                        'source': os.path.basename(page_data['source_pdf'])
                    }
                })
                
    return blocks

def update_db_progress(db, document_id: int, progress: int, status_text: str = None, status: str = None):
    try:
        task = db.query(ProcessingTask).filter(ProcessingTask.document_id == document_id).first()
        if task:
            task.progress = progress
            if status:
                task.status = status
            if status_text:
                if not task.result:
                    task.result = {}
                task.result = {**task.result, "status_text": status_text}
            db.commit()
    except Exception as e:
        logger.error(f"Failed to update database progress: {e}")

@celery_app.task(bind=True, max_retries=3)
def process_pdf_task(self, document_id: int, file_path: str, table_model: str = None, device: str = "cpu"):
    """Celery task to process PDF document"""
    import torch
    if device == "cpu" and torch.cuda.is_available():
        logger.info("CUDA is available. Auto-promoting OCR processing device from cpu to cuda.")
        device = "cuda"

    is_celery = self is not None and hasattr(self, "request") and self.request.id is not None

    # Resolve file path compatibility between host and docker container
    if not os.path.exists(file_path):
        basename = os.path.basename(file_path)
        alt_paths = [
            os.path.join("uploads", basename),
            os.path.join("/app/uploads", basename),
            os.path.join("..", "uploads", basename)
        ]
        for alt_path in alt_paths:
            if os.path.exists(alt_path):
                logger.info(f"Translating path from {file_path} to {alt_path}")
                file_path = alt_path
                break

    # Create DB session
    engine = create_engine(settings.DATABASE_URL)
    Session = sessionmaker(bind=engine)
    db = Session()
    
    # Update task status
    if is_celery:
        self.update_state(state='PROGRESS', meta={'progress': 10, 'status': 'Starting extraction'})
    update_db_progress(db, document_id, 10, 'Starting extraction', status="processing")
    
    try:
        # Get document
        document = db.query(Document).filter(Document.id == document_id).first()
        if not document:
            raise ValueError(f"Document {document_id} not found")
        
        # Update status
        document.status = "processing"
        db.commit()
        
        # Extract content
        if is_celery:
            self.update_state(state='PROGRESS', meta={'progress': 30, 'status': 'Extracting content from PDF'})
        update_db_progress(db, document_id, 30, 'Extracting content from PDF')
        pages_data = extract_content_from_pdf(file_path, table_model, task_instance=self if is_celery else None, document_id=document_id, db=db, device=device)
        
        # Group into blocks
        if is_celery:
            self.update_state(state='PROGRESS', meta={'progress': 60, 'status': 'Grouping content into chunks'})
        update_db_progress(db, document_id, 65, 'Grouping content into chunks')
        blocks = group_content_to_blocks(pages_data)
        
        # Add to Weaviate
        if is_celery:
            self.update_state(state='PROGRESS', meta={'progress': 80, 'status': 'Indexing in vector database'})
        update_db_progress(db, document_id, 80, 'Indexing in vector database')
        weaviate_service = get_weaviate_service()
        weaviate_service.delete_document_chunks(document_id)
        success = weaviate_service.add_chunks(blocks, document_id)
        
        if not success:
            raise ValueError("Failed to add chunks to vector database")
        
        # Update document status
        document.status = "completed"
        document.chunk_count = len(blocks)
        document.processed_at = datetime.utcnow()
        db.commit()
        
        # Update task
        if is_celery:
            self.update_state(state='SUCCESS', meta={
                'progress': 100, 
                'status': 'Completed',
                'chunk_count': len(blocks)
            })
        update_db_progress(db, document_id, 100, 'Completed', status="completed")
        
        return {
            'document_id': document_id,
            'chunk_count': len(blocks),
            'status': 'completed'
        }
        
    except Exception as exc:
        logger.error(f"Error processing PDF {document_id}: {exc}")
        
        # Update document status
        document = db.query(Document).filter(Document.id == document_id).first()
        if document:
            document.status = "failed"
            document.error_message = str(exc)
            db.commit()
            
        # Update task status
        update_db_progress(db, document_id, 100, f"Failed: {str(exc)}", status="failed")
        
        # Retry with countdown
        if is_celery:
            self.retry(exc=exc, countdown=60)
        else:
            raise exc
        
    finally:
        db.close()

from datetime import datetime
