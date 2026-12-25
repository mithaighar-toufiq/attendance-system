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
