from deepface import DeepFace
import numpy as np
import base64
import cv2

def get_embedding(image_path):
    embedding = DeepFace.represent(img_path=image_path, model_name="Facenet", enforce_detection=False)
    return embedding[0]['embedding']

def base64_to_image(base64_str, save_path):
    if "," in base64_str:
        base64_str = base64_str.split(",")[1]
    img_data = base64.b64decode(base64_str)
    np_arr = np.frombuffer(img_data, np.uint8)
    image = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    cv2.imwrite(save_path, image)
    return save_path
