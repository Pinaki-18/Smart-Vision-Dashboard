from groq import Groq
from object_detection import detect_objects
from centroid_tracker import CentroidTracker
from attendance import log_attendance, get_attendance
from identity_matching import identify_face
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from known_faces import register_face, get_all_known_faces
from face_embeddings import get_embedding, base64_to_image
import os, cv2, numpy as np, base64, shutil, time

app = FastAPI(title="Smart Vision Dashboard API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs("logs", exist_ok=True)
os.makedirs("registration", exist_ok=True)

face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
tracker = CentroidTracker(max_disappeared=20)

frame_count = 0
last_identities = {}
zone = {"x": 100, "y": 100, "width": 400, "height": 300}
unknown_timer = {}
ALERT_THRESHOLD = 10
alerts = []

@app.get("/")
def read_root():
    return {"message": "Smart Vision Dashboard API is running"}

@app.post("/frame")
async def receive_frame(payload: dict):
    global frame_count, last_identities, unknown_timer, alerts
    frame_data = payload.get("frame", "")
    if "," in frame_data:
        frame_data = frame_data.split(",")[1]
    img_data = base64.b64decode(frame_data)
    np_arr = np.frombuffer(img_data, np.uint8)
    image = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    gray = cv2.equalizeHist(gray)
    detected = face_cascade.detectMultiScale(
        gray, scaleFactor=1.1, minNeighbors=4,
        minSize=(60, 60), maxSize=(600, 600)
    )
    frame_count += 1
    rects = [(x, y, w, h) for (x, y, w, h) in detected]
    tracked = tracker.update(rects)
    faces = []
    for i, (x, y, w, h) in enumerate(detected):
        key = f"face_{i}"
        if frame_count % 20 == 0:
            face_crop = image[y:y+h, x:x+w]
            temp_path = f"temp_detect_{i}.jpg"
            cv2.imwrite(temp_path, face_crop)
            identity = identify_face(temp_path)
            last_identities[key] = identity
            if identity["name"] != "Unknown":
                log_attendance(identity["name"])
        identity = last_identities.get(key, {"name": "Unknown", "confidence": 0})
        object_id = list(tracked.keys())[i] if i < len(tracked) else i

        if identity["name"] == "Unknown":
            if key not in unknown_timer:
                unknown_timer[key] = time.time()
            elif time.time() - unknown_timer[key] > ALERT_THRESHOLD:
                alert_msg = f"ALERT: Unknown person detected for more than {ALERT_THRESHOLD} seconds!"
                if alert_msg not in alerts:
                    alerts.append(alert_msg)
        else:
            unknown_timer.pop(key, None)

        faces.append({
            "x": int(x), "y": int(y),
            "width": int(w), "height": int(h),
            "name": identity["name"],
            "confidence": identity["confidence"],
            "id": int(object_id)
        })
    return {"faces": faces}

@app.post("/detect-objects")
async def detect_objects_route(payload: dict):
    frame_data = payload.get("frame", "")
    if "," in frame_data:
        frame_data = frame_data.split(",")[1]
    img_data = base64.b64decode(frame_data)
    np_arr = np.frombuffer(img_data, np.uint8)
    image = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    image = cv2.resize(image, (640, 480))
    objects = detect_objects(image)
    return {"objects": objects}

@app.post("/register-face")
async def register_face_route(name: str, file: UploadFile = File(...)):
    save_path = f"registration/{file.filename}"
    with open(save_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    result = register_face(name, save_path)
    return result

@app.get("/known-faces")
async def get_known_faces_route():
    return get_all_known_faces()

@app.post("/log-attendance")
async def log_attendance_route(payload: dict):
    name = payload.get("name")
    result = log_attendance(name)
    return {"name": name, "attendance": result}

@app.get("/get-attendance")
async def get_attendance_route(date: str = None):
    return get_attendance(date)

@app.post("/set-zone")
async def set_zone(payload: dict):
    global zone
    zone = payload
    return {"message": "Zone updated", "zone": zone}

@app.get("/zone-count")
async def zone_count():
    return {"zone": zone}

@app.get("/alerts")
async def get_alerts():
    global alerts
    current_alerts = alerts.copy()
    alerts = []
    return {"alerts": current_alerts}

@app.post("/narrate-scene")
async def narrate_scene(payload: dict):
    faces = payload.get("faces", [])
    objects = payload.get("objects", [])
    face_desc = []
    for f in faces:
        if f["name"] != "Unknown":
            face_desc.append(f["name"])
        else:
            face_desc.append("an unknown person")
    obj_desc = [o["label"] for o in objects]
    scene = ""
    if face_desc:
        scene += f"People in scene: {', '.join(face_desc)}. "
    if obj_desc:
        scene += f"Objects detected: {', '.join(set(obj_desc))}. "
    if not scene:
        return {"narration": "No activity detected in the scene."}
    client = Groq(api_key="your_groq_api_key_here")
    response = client.chat.completions.create(
        messages=[{
            "role": "user",
            "content": f"In 1-2 sentences describe this office scene naturally: {scene}"
        }],
        model="llama-3.3-70b-versatile"
    )
    return {"narration": response.choices[0].message.content}