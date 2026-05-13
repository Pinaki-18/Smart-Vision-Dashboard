import os, json
import numpy as np
from face_embeddings import get_embedding

KNOWN_FACES_FILE = "known_faces.json"

def cosine_similarity(a, b):
    a, b = np.array(a), np.array(b)
    return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))

def identify_face(image_path, threshold=0.7):
    if not os.path.exists(KNOWN_FACES_FILE):
        return {"name": "Unknown", "confidence": 0}
    with open(KNOWN_FACES_FILE, "r") as f:
        known_faces = json.load(f)
    if not known_faces:
        return {"name": "Unknown", "confidence": 0}
    embedding = get_embedding(image_path)
    best_match, best_score = None, -1
    for face in known_faces:
        score = cosine_similarity(embedding, face["embedding"])
        if score > best_score:
            best_score = score
            best_match = face["name"]
    if best_score >= threshold:
        return {"name": best_match, "confidence": round(float(best_score), 4)}
    return {"name": "Unknown", "confidence": round(float(best_score), 4)}
