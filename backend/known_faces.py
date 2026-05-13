import os, json
from face_embeddings import get_embedding

KNOWN_FACES_FILE = "known_faces.json"
REGISTRATION_FOLDER = "registration"

os.makedirs(REGISTRATION_FOLDER, exist_ok=True)

if not os.path.exists(KNOWN_FACES_FILE):
    with open(KNOWN_FACES_FILE, "w") as f:
        json.dump([], f)

def register_face(name, image_path):
    embedding = get_embedding(image_path)
    with open(KNOWN_FACES_FILE, "r") as f:
        known_faces = json.load(f)
    # update if exists
    for face in known_faces:
        if face["name"] == name:
            face["embedding"] = embedding
            with open(KNOWN_FACES_FILE, "w") as f:
                json.dump(known_faces, f, indent=4)
            return {"message": f"{name} updated successfully"}
    known_faces.append({"name": name, "embedding": embedding})
    with open(KNOWN_FACES_FILE, "w") as f:
        json.dump(known_faces, f, indent=4)
    return {"message": f"{name} registered successfully"}

def get_all_known_faces():
    with open(KNOWN_FACES_FILE, "r") as f:
        return json.load(f)
