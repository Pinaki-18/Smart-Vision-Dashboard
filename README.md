# Smart Vision Dashboard

A full-stack computer vision platform combining real-time face recognition, object detection, and AI-powered scene narration — built as an applied CV/analytics system for retail and surveillance use cases.

## Overview

Smart Vision Dashboard processes live webcam/video feeds to detect and identify people, track objects, log attendance automatically, and generate natural-language scene descriptions using an LLM. It's built with a React frontend and a FastAPI backend, fully containerized with Docker for reproducible deployment.

## Features

- **Face Detection & Recognition** — Real-time face detection with identity recognition using DeepFace/FaceNet embeddings
- **Object Detection** — YOLOv8-based detection for tracking objects and zones within the camera frame
- **Automated Attendance Logging** — Recognized faces are automatically logged with timestamps
- **Multi-threaded Processing** — Frame capture, inference, and UI rendering run on separate threads to keep the dashboard responsive
- **AI Scene Narration** — Groq's LLaMA model generates real-time natural-language descriptions of what's happening in the frame
- **Zone-based Analytics** — Configurable detection zones for counting and monitoring specific areas
- **Live Dashboard** — React-based UI showing live video, identified users, detected objects, and narration feed

## Tech Stack

**Frontend:** React, Vite
**Backend:** FastAPI, Python
**Computer Vision:** OpenCV, YOLOv8 (Ultralytics), DeepFace/FaceNet
**AI/LLM:** Groq LLaMA (scene narration)
**Infra:** Docker, Docker Compose

## Architecture

```
┌─────────────┐      ┌──────────────┐      ┌─────────────────┐
│   Webcam /   │ ───▶ │   FastAPI     │ ───▶ │  YOLOv8 +        │
│   Video Feed │      │   Backend     │      │  DeepFace/FaceNet│
└─────────────┘      └──────────────┘      └─────────────────┘
                              │                       │
                              ▼                       ▼
                      ┌──────────────┐      ┌─────────────────┐
                      │  Groq LLaMA   │      │  Attendance Log  │
                      │  Narration    │      │  (JSON)          │
                      └──────────────┘      └─────────────────┘
                              │
                              ▼
                      ┌──────────────┐
                      │  React        │
                      │  Dashboard    │
                      └──────────────┘
```

## Getting Started

### Prerequisites
- Docker & Docker Compose
- A Groq API key ([console.groq.com](https://console.groq.com))

### Setup

1. Clone the repo
```bash
git clone https://github.com/Pinaki-18/smart-vision-dashboard.git
cd smart-vision-dashboard
```

2. Create a `.env` file in the project root
```
GROQ_API_KEY=your_groq_api_key_here
```

3. Run with Docker Compose
```bash
docker-compose up --build
```

4. Open the dashboard at `http://localhost:5173` (or the port configured in `docker-compose.yml`)

### Running Without Docker

**Backend**
```bash
cd backend
python -m venv venv
venv\Scripts\activate   # Windows
pip install -r requirements.txt
python main.py
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

## Project Structure

```
smart-vision-dashboard/
├── backend/
│   ├── main.py              # FastAPI app, detection pipeline, narration
│   ├── centroid_tracker.py  # Object tracking logic
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Main dashboard UI
│   │   ├── components/
│   │   └── hooks/
│   └── package.json
├── docker-compose.yml
├── Dockerfile.backend
└── Dockerfile.frontend
```

## Notes

This project was built iteratively over several weeks, progressing from basic centroid tracking through object detection, alert systems, and finally AI-powered scene narration — the commit history reflects that build progression.

## License

This project is for educational and portfolio purposes.
