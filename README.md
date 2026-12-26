<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:050807,50:0a2e22,100:2dffb3&height=220&section=header&text=ATTENDANCE%20SYSTEM&fontSize=52&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Attendance%20System%20-%20QR%20check-in%2C%20monthly%20reports%2C%20Node.js%20backend&descAlignY=60&descSize=16" width="100%"/>

[![Typing SVG](https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=700&size=20&duration=2200&pause=600&color=2DFFB3&center=true&vCenter=true&width=760&lines=Add%20students%20and%20employees%20with%20name%2C%20type%20%28student%2Femployee;Mark%20attendance%20as%20present%2C%20absent%2C%20or%20late%20for%20any%20date;QR%20code%20per%20person%2C%20generated%20with%20the%20qrcode%20npm%20package)](https://github.com/mithaighar-toufiq/attendance-system)

![Language](https://img.shields.io/badge/Web-2dffb3?style=for-the-badge)
![Stars](https://img.shields.io/github/stars/mithaighar-toufiq/attendance-system?style=for-the-badge&color=ffd700)
![Built by](https://img.shields.io/badge/Built%20by-MITHAIGHAR%20TOUFIQ-black?style=for-the-badge)

</div>

---

Attendance System - QR check-in, monthly reports, Node.js backend

## Features

| Feature | Details |
|---|---|
| **Feature** | Add students and employees with name, type (student/employee), and ID/code |
| **Feature** | Mark attendance as present, absent, or late for any date |
| **Feature** | QR code per person, generated with the qrcode npm package |
| **QR check-in page section** | QR check-in page section: paste or type a code or scanned QR payload to mark present |
| **Feature** | Monthly report with present, late, absent, total marked days, and percentage per person |
| **Feature** | Dashboard summary for the selected date |
| **Feature** | Search and filter by type |
| **Feature** | JSON file store in data.json, auto-created with seed data on first run |

## How It Works

```mermaid
flowchart LR
    A[User] --> B[Attendance System]
    B --> C[Core Features]
    C --> D[Result]
```

---

## Project Details

# Attendance System

A dark professional attendance dashboard for students and employees, with QR code check-in and monthly percentage reports. Node.js and Express backend, plain HTML/CSS/JavaScript frontend, JSON file storage.

Built by MITHAIGHAR TOUFIQ

## Features

- Add students and employees with name, type (student/employee), and ID/code
- Mark attendance as present, absent, or late for any date
- QR code per person, generated with the `qrcode` npm package
- QR check-in page section: paste or type a code or scanned QR payload to mark present
- Monthly report with present, late, absent, total marked days, and percentage per person
- Dashboard summary for the selected date
- Search and filter by type
- JSON file store in `data.json`, auto-created with seed data on first run
- Real REST API with validation and proper error responses
- `GET /health` endpoint

## Run

```bash
npm install
npm start
```

Then open http://localhost:3000

To use a different port:

```bash
PORT=4000 npm start
```

## How to use

1. Add a person with a unique code, for example `STU-003` or `EMP-003`.
2. Pick a date and click Present, Absent, or Late next to each person.
3. Click Show QR to view that person's QR code. Print it or keep it on a phone.
4. At check-in, scan the QR with any scanner app and paste the payload into the QR Check-In box, or simply type the code. The person is marked present for that date.
5. Pick a month in the Monthly Report section to see percentages. Percentage is `(present + late) / total marked days in the month`.

Seed data includes 2 students and 2 employees with a few attendance records in the current month, so the report is useful immediately. Delete `data.json` and restart to re-seed clean data.

## API

| Method | Route | Description |
| --- | --- | --- |
| GET | `/health` | Service status, counts, timestamp |
| GET | `/api/people?type=student&search=aarav` | List people, optional filter/search |
| POST | `/api/people` | Add person: `{ "name": "...", "type": "student", "code": "STU-003" }` |
| GET | `/api/people/:code` | Get one person |
| DELETE | `/api/people/:code` | Delete person and their attendance |
| GET | `/api/people/:code/qr` | QR data URL and payload for a person |
| GET | `/api/attendance?date=YYYY-MM-DD` | List attendance, optional date/code/status filters |
| POST | `/api/attendance` | Mark attendance: `{ "code": "STU-001", "status": "present", "date": "YYYY-MM-DD" }` |
| POST | `/api/attendance/bulk` | Mark many: `{ "date": "YYYY-MM-DD", "entries": [{ "code": "STU-001", "status": "late" }] }` |
| POST | `/api/checkin` | QR/code check-in, marks present: `{ "code": "STU-001" }` or QR JSON payload |
| GET | `/api/reports/monthly?month=YYYY-MM` | Monthly report with percentage per person |
| GET | `/api/summary?date=YYYY-MM-DD` | Dashboard counts for a date |

Validation examples: missing name, invalid type, duplicate code (409), invalid status, invalid date, and unknown code (404) all return JSON errors.

## Project structure

```text
attendance-system/
  server.js
  package.json
  data.json          (auto-created on first run, gitignored)
  public/
    index.html
    style.css
    app.js
  README.md
```

## Tech

- Node.js, Express
- qrcode (QR generation)
- HTML, CSS, vanilla JavaScript
- JSON file storage, no database setup needed

Built by MITHAIGHAR TOUFIQ

---

<div align="center">

### Built by MITHAIGHAR TOUFIQ

Founder, TOUSI — Agentic AI Ecosystem

[GitHub](https://github.com/mithaighar-toufiq) · [X](https://x.com/Toufiq_ts)

</div>
