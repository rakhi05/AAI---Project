#!/usr/bin/env python3
import os
import sys
import json
import argparse
import urllib.parse
import io
import requests

def main():
    parser = argparse.ArgumentParser(description="Upload PDFs from circular-data.json to the RAG Document Library.")
    parser.add_argument("--json-file", default="../circular-data.json", help="Path to circular-data.json")
    parser.add_argument("--base-url", default="http://localhost:8000", help="Base URL of the FastAPI backend")
    parser.add_argument("--email", default="admin@company.com", help="Admin email for login/registration")
    parser.add_argument("--password", default="securepass123", help="Admin password for login/registration")
    parser.add_argument("--limit", type=int, default=None, help="Limit the number of documents to upload (for testing)")
    parser.add_argument("--skip", type=int, default=0, help="Skip the first N records")
    args = parser.parse_args()

    # 1. Read JSON file
    json_path = args.json_file
    if not os.path.exists(json_path):
        # Fallback lookups
        if os.path.exists("circular-data.json"):
            json_path = "circular-data.json"
        elif os.path.exists("enterprise/circular-data.json"):
            json_path = "enterprise/circular-data.json"
        else:
            # Check parent directory
            parent_dir_json = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "circular-data.json")
            if os.path.exists(parent_dir_json):
                json_path = parent_dir_json
            else:
                print(f"Error: JSON file '{args.json_file}' not found.")
                sys.exit(1)

    print(f"Loading circulars from '{json_path}'...")
    try:
        with open(json_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception as e:
        print(f"Error reading JSON file: {e}")
        sys.exit(1)

    # 2. Login or Register
    print(f"Authenticating with backend at {args.base_url}...")
    headers = {}
    try:
        login_resp = requests.post(f"{args.base_url}/auth/login", json={
            "email": args.email,
            "password": args.password
        })
        if login_resp.status_code == 200:
            token = login_resp.json().get("access_token")
            headers["Authorization"] = f"Bearer {token}"
            print("Successfully logged in.")
        else:
            print("Login failed. Attempting to register admin user...")
            register_resp = requests.post(f"{args.base_url}/auth/register", json={
                "email": args.email,
                "password": args.password,
                "full_name": "Admin User"
            })
            if register_resp.status_code == 200:
                print("Registration successful. Logging in...")
                login_resp = requests.post(f"{args.base_url}/auth/login", json={
                    "email": args.email,
                    "password": args.password
                })
                token = login_resp.json().get("access_token")
                headers["Authorization"] = f"Bearer {token}"
                print("Successfully logged in.")
            else:
                print(f"Error: Authentication failed (Status: {register_resp.status_code}, Detail: {register_resp.text})")
                sys.exit(1)
    except Exception as e:
        print(f"Error connecting to backend: {e}")
        print("Please make sure your FastAPI backend is running.")
        sys.exit(1)

    # 3. Gather PDF links
    links_to_process = []
    for item in data:
        # Check both english and hindi links
        for key in ["english_pdf_link", "hindi_pdf_link"]:
            url = item.get(key)
            if url and url.strip():
                links_to_process.append({
                    "url": url.strip(),
                    "title": item.get("title", "Untitled Circular"),
                    "circular_no": item.get("circular_no", "N/A"),
                    "date": item.get("date", "N/A")
                })

    total_links = len(links_to_process)
    print(f"Found {total_links} total PDF link(s) in circular data.")

    # Slice links based on skip and limit
    start_idx = args.skip
    end_idx = start_idx + args.limit if args.limit is not None else total_links
    links_to_process = links_to_process[start_idx:end_idx]

    if not links_to_process:
        print("No links to process in the specified range.")
        return

    print(f"Processing {len(links_to_process)} document(s) (Range: {start_idx} to {end_idx})...")

    success_count = 0
    fail_count = 0

    for i, doc in enumerate(links_to_process, start=1):
        url = doc["url"]
        filename = os.path.basename(urllib.parse.urlparse(url).path)
        if not filename or not filename.lower().endswith(".pdf"):
            filename = f"circular_{filename}.pdf" if filename else "circular.pdf"

        print(f"\n[{i}/{len(links_to_process)}] Downloading: {filename}...")
        print(f"  URL: {url}")
        
        try:
            # Download file
            dl_resp = requests.get(url, timeout=30)
            if dl_resp.status_code != 200:
                print(f"  Failed to download PDF. HTTP Status: {dl_resp.status_code}")
                fail_count += 1
                continue
            
            file_data = io.BytesIO(dl_resp.content)
            print("  Download complete. Uploading to RAG system...")

            # Upload file
            files = {'file': (filename, file_data, 'application/pdf')}
            upload_resp = requests.post(
                f"{args.base_url}/documents/upload", 
                files=files, 
                headers=headers,
                timeout=60
            )

            if upload_resp.status_code == 200:
                print(f"  Successfully uploaded document record!")
                success_count += 1
            else:
                print(f"  Upload failed. HTTP Status: {upload_resp.status_code}, Detail: {upload_resp.text}")
                fail_count += 1
        except Exception as e:
            print(f"  Error: {e}")
            fail_count += 1

    print("\n" + "="*40)
    print("Process Complete!")
    print(f"Successfully uploaded: {success_count}")
    print(f"Failed to upload: {fail_count}")
    print("="*40)

if __name__ == "__main__":
    main()
