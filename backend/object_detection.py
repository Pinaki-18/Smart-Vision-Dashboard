from ultralytics import YOLO

model = None

def get_model():
    global model
    if model is None:
        model = YOLO('yolov8n.pt')
    return model

def detect_objects(image):
    m = get_model()
    results = m(image, verbose=False)
    objects = []
    for result in results:
        for box in result.boxes:
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            conf = float(box.conf[0])
            cls = int(box.cls[0])
            label = m.names[cls]
            if conf > 0.4:
                objects.append({
                    "label": label,
                    "confidence": round(conf, 2),
                    "x": int(x1), "y": int(y1),
                    "width": int(x2 - x1),
                    "height": int(y2 - y1)
                })
    return objects