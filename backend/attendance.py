import json, os
from datetime import datetime

ATTENDANCE_FILE = "attendance.json"

if not os.path.exists(ATTENDANCE_FILE):
    with open(ATTENDANCE_FILE, "w") as f:
        json.dump({}, f)

def log_attendance(name):
    with open(ATTENDANCE_FILE, "r") as f:
        attendance = json.load(f)
    today = datetime.now().strftime("%Y-%m-%d")
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    if today not in attendance:
        attendance[today] = {}
    if name not in attendance[today]:
        attendance[today][name] = {"first_seen": now, "last_seen": now}
    else:
        attendance[today][name]["last_seen"] = now
    with open(ATTENDANCE_FILE, "w") as f:
        json.dump(attendance, f, indent=4)
    return attendance[today][name]

def get_attendance(date=None):
    with open(ATTENDANCE_FILE, "r") as f:
        attendance = json.load(f)
    if date:
        return attendance.get(date, {})
    return attendance
