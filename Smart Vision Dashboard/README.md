# 🎯 Smart Vision Dashboard

A real-time AI-powered vision system with face recognition, object detection, attendance logging, and scene narration.

---

## 🚀 Quick Start (Without Docker)

### Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Open browser → http://localhost:5173

---

## 🐳 Quick Start (With Docker)

```bash
docker-compose up --build
```

Open browser → http://localhost:5173

---

## ✨ Features

| Feature | Description |
|---|---|
| 👤 Face Detection | Detects faces in real-time using Haar Cascades |
| 🧠 Face Recognition | Identifies registered faces using FaceNet embeddings |
| 📦 Object Detection | Detects 80+ objects using YOLOv8 |
| 📋 Attendance Logging | Auto-logs first seen / last seen timestamps |
| 🎯 Zone Counting | Counts people/objects in a defined zone |
| 🚨 Alert System | Alerts when unknown person stays > 10 seconds |
| 🗣️ Scene Narration | AI narrates the scene using Groq LLM |
| ⚡ Multi-threading | Background inference threads for smooth performance |

---

## 📁 Project Structure

smart-vision-dashboard/
├── frontend/
│   └── src/
│       ├── App.jsx
│       └── hooks/useWebcam.js
├── backend/
│   ├── main.py
│   ├── object_detection.py
│   ├── face_embeddings.py
│   ├── identity_matching.py
│   ├── known_faces.py
│   ├── attendance.py
│   ├── centroid_tracker.py
│   └── requirements.txt
├── Dockerfile.backend
├── Dockerfile.frontend
├── docker-compose.yml
└── README.md

---

## 📦 Tech Stack

- **Frontend:** React, Vite
- **Backend:** FastAPI, Python
- **AI Models:** YOLOv8 (Ultralytics), FaceNet (DeepFace)
- **CV:** OpenCV, Haar Cascades
- **LLM:** Groq (LLaMA 3.3)
- **DevOps:** Docker, Docker Compose

---

## 👨‍💻 Developed by Pinaki Mishra
**Internship Project — Secudosoft**