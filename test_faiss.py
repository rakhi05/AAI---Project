import os
os.environ["OMP_NUM_THREADS"] = "1"
import faiss
import numpy as np
import concurrent.futures

d = 64
index = faiss.IndexFlatL2(d)
index.add(np.random.random((100, d)).astype('float32'))

def search_faiss():
    query = np.ascontiguousarray(np.random.random((1, d)).astype('float32'))
    distances, indices = index.search(query, 5)
    return indices

print("Starting multithreaded faiss search...")
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
    futures = [executor.submit(search_faiss) for _ in range(10)]
    for future in concurrent.futures.as_completed(futures):
        future.result()
print("Success!")
