const express = require('express');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Data store ----------
function seedData() {
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  const people = [
    { id: 'STU-001', code: 'STU-001', name: 'Aarav Sharma', type: 'student', createdAt: new Date().toISOString() },
    { id: 'STU-002', code: 'STU-002', name: 'Priya Nair', type: 'student', createdAt: new Date().toISOString() },
    { id: 'EMP-001', code: 'EMP-001', name: 'Rahul Verma', type: 'employee', createdAt: new Date().toISOString() },
    { id: 'EMP-002', code: 'EMP-002', name: 'Sneha Reddy', type: 'employee', createdAt: new Date().toISOString() }
  ];
  const attendance = [];
  // Seed a few days in the current month for a useful first report
  const days = [1, 2, 3, 4, 5];
  const statuses = ['present', 'present', 'late', 'present', 'absent'];
  people.forEach((person, pi) => {
    days.forEach((day, di) => {
      const date = `${month}-${String(day).padStart(2, '0')}`;
      if (date <= today) {
        attendance.push({
          id: `${person.code}-${date}`,
          personCode: person.code,
          personName: person.name,
          type: person.type,
          date,
          status: statuses[(pi + di) % statuses.length],
          method: 'manual',
          markedAt: new Date().toISOString()
        });
      }
    });
  });
  return { people, attendance };
}

function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    const data = seedData();
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    return data;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const data = JSON.parse(raw);
    if (!Array.isArray(data.people) || !Array.isArray(data.attendance)) {
      throw new Error('Invalid data shape');
    }
    return data;
  } catch (err) {
    const data = seedData();
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    return data;
  }
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

let db = loadData();

// ---------- Validation helpers ----------
const VALID_TYPES = ['student', 'employee'];
const VALID_STATUSES = ['present', 'absent', 'late'];

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function isValidMonth(value) {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

function normalizeCode(value) {
  return typeof value === 'string' ? value.trim().toUpperCase() : '';
}

// ---------- Routes ----------
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'attendance-system',
    people: db.people.length,
    attendanceRecords: db.attendance.length,
    timestamp: new Date().toISOString()
  });
});

// People
app.get('/api/people', (req, res) => {
  const { type, search } = req.query;
  let people = [...db.people];
  if (type) {
    if (!VALID_TYPES.includes(type)) {
      return res.status(400).json({ error: 'type must be student or employee' });
    }
    people = people.filter((p) => p.type === type);
  }
  if (search) {
    const q = String(search).toLowerCase();
    people = people.filter(
      (p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)
    );
  }
  res.json({ count: people.length, people });
});

app.post('/api/people', (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const type = typeof req.body.type === 'string' ? req.body.type.trim().toLowerCase() : '';
  const code = normalizeCode(req.body.code || req.body.id || '');

  if (!name || name.length < 2) {
    return res.status(400).json({ error: 'name is required and must be at least 2 characters' });
  }
  if (!VALID_TYPES.includes(type)) {
    return res.status(400).json({ error: 'type must be student or employee' });
  }
  if (!code || !/^[A-Z0-9][A-Z0-9-_]{1,30}$/.test(code)) {
    return res.status(400).json({ error: 'code/id is required (2-31 chars, letters, numbers, hyphen, underscore)' });
  }
  if (db.people.some((p) => p.code === code)) {
    return res.status(409).json({ error: `code ${code} already exists` });
  }

  const person = { id: code, code, name, type, createdAt: new Date().toISOString() };
  db.people.push(person);
  saveData(db);
  res.status(201).json({ person });
});

app.get('/api/people/:code', (req, res) => {
  const code = normalizeCode(req.params.code);
  const person = db.people.find((p) => p.code === code);
  if (!person) return res.status(404).json({ error: 'person not found' });
  res.json({ person });
});

app.delete('/api/people/:code', (req, res) => {
  const code = normalizeCode(req.params.code);
  const index = db.people.findIndex((p) => p.code === code);
  if (index === -1) return res.status(404).json({ error: 'person not found' });
  const [removed] = db.people.splice(index, 1);
  db.attendance = db.attendance.filter((a) => a.personCode !== code);
  saveData(db);
  res.json({ deleted: removed });
});

// QR code per person (data URL + payload). Payload is the code, so any scanner can feed check-in.
app.get('/api/people/:code/qr', async (req, res) => {
  const code = normalizeCode(req.params.code);
  const person = db.people.find((p) => p.code === code);
  if (!person) return res.status(404).json({ error: 'person not found' });
  try {
    const payload = JSON.stringify({ code: person.code, name: person.name, type: person.type, system: 'attendance-system' });
    const qrDataUrl = await QRCode.toDataURL(payload, { width: 320, margin: 2 });
    res.json({ code: person.code, name: person.name, type: person.type, payload, qrDataUrl });
  } catch (err) {
    res.status(500).json({ error: 'failed to generate QR code' });
  }
});

// Attendance
app.get('/api/attendance', (req, res) => {
  const { date, code, status } = req.query;
  let records = [...db.attendance];
  if (date) {
    if (!isValidDate(date)) return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
    records = records.filter((r) => r.date === date);
  }
  if (code) records = records.filter((r) => r.personCode === normalizeCode(code));
  if (status) {
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'status must be present, absent, or late' });
    }
    records = records.filter((r) => r.status === status);
  }
  records.sort((a, b) => b.date.localeCompare(a.date) || a.personName.localeCompare(b.personName));
  res.json({ count: records.length, records });
});

app.post('/api/attendance', (req, res) => {
  const code = normalizeCode(req.body.code || req.body.personCode || '');
  const status = typeof req.body.status === 'string' ? req.body.status.trim().toLowerCase() : '';
  const date = req.body.date || new Date().toISOString().slice(0, 10);

  if (!code) return res.status(400).json({ error: 'code is required' });
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'status must be present, absent, or late' });
  }
  if (!isValidDate(date)) return res.status(400).json({ error: 'date must be YYYY-MM-DD' });

  const person = db.people.find((p) => p.code === code);
  if (!person) return res.status(404).json({ error: 'person not found for code ' + code });

  const existing = db.attendance.find((r) => r.personCode === code && r.date === date);
  if (existing) {
    existing.status = status;
    existing.method = req.body.method === 'qr' ? 'qr' : 'manual';
    existing.markedAt = new Date().toISOString();
    saveData(db);
    return res.json({ record: existing, updated: true });
  }

  const record = {
    id: `${code}-${date}`,
    personCode: code,
    personName: person.name,
    type: person.type,
    date,
    status,
    method: req.body.method === 'qr' ? 'qr' : 'manual',
    markedAt: new Date().toISOString()
  };
  db.attendance.push(record);
  saveData(db);
  res.status(201).json({ record, updated: false });
});

// Bulk mark for a date: { date, entries: [{ code, status }] }
app.post('/api/attendance/bulk', (req, res) => {
  const date = req.body.date || new Date().toISOString().slice(0, 10);
  const entries = req.body.entries;
  if (!isValidDate(date)) return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
  if (!Array.isArray(entries) || entries.length === 0) {
    return res.status(400).json({ error: 'entries must be a non-empty array of {code, status}' });
  }
  const results = [];
  const errors = [];
  entries.forEach((entry) => {
    const code = normalizeCode(entry.code || '');
    const status = typeof entry.status === 'string' ? entry.status.trim().toLowerCase() : '';
    const person = db.people.find((p) => p.code === code);
    if (!person) { errors.push({ code, error: 'person not found' }); return; }
    if (!VALID_STATUSES.includes(status)) { errors.push({ code, error: 'invalid status' }); return; }
    const existing = db.attendance.find((r) => r.personCode === code && r.date === date);
    if (existing) {
      existing.status = status;
      existing.method = 'manual';
      existing.markedAt = new Date().toISOString();
      results.push(existing);
    } else {
      const record = {
        id: `${code}-${date}`, personCode: code, personName: person.name,
        type: person.type, date, status, method: 'manual', markedAt: new Date().toISOString()
      };
      db.attendance.push(record);
      results.push(record);
    }
  });
  saveData(db);
  res.status(errors.length && !results.length ? 400 : 200).json({ date, saved: results.length, records: results, errors });
});

// QR / code check-in: accepts plain code or JSON payload from the QR
app.post('/api/checkin', (req, res) => {
  let raw = req.body.code || req.body.payload || '';
  if (typeof raw !== 'string' || !raw.trim()) {
    return res.status(400).json({ error: 'code is required' });
  }
  raw = raw.trim();
  let code = raw;
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      code = parsed.code || '';
    } catch (err) {
      return res.status(400).json({ error: 'invalid QR payload JSON' });
    }
  }
  code = normalizeCode(code);
  const date = req.body.date || new Date().toISOString().slice(0, 10);
  if (!isValidDate(date)) return res.status(400).json({ error: 'date must be YYYY-MM-DD' });

  const person = db.people.find((p) => p.code === code);
  if (!person) return res.status(404).json({ error: 'person not found for code ' + code });

  const existing = db.attendance.find((r) => r.personCode === code && r.date === date);
  if (existing) {
    existing.status = 'present';
    existing.method = 'qr';
    existing.markedAt = new Date().toISOString();
    saveData(db);
    return res.json({ message: `${person.name} checked in as present`, person, record: existing, updated: true });
  }
  const record = {
    id: `${code}-${date}`, personCode: code, personName: person.name,
    type: person.type, date, status: 'present', method: 'qr', markedAt: new Date().toISOString()
  };
  db.attendance.push(record);
  saveData(db);
  res.status(201).json({ message: `${person.name} checked in as present`, person, record, updated: false });
});

// Monthly report with percentage per person
app.get('/api/reports/monthly', (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  if (!isValidMonth(month)) return res.status(400).json({ error: 'month must be YYYY-MM' });

  const recordsInMonth = db.attendance.filter((r) => r.date.startsWith(month));
  const distinctDates = [...new Set(recordsInMonth.map((r) => r.date))].sort();
  const totalDays = distinctDates.length;

  const report = db.people.map((person) => {
    const mine = recordsInMonth.filter((r) => r.personCode === person.code);
    const present = mine.filter((r) => r.status === 'present').length;
    const late = mine.filter((r) => r.status === 'late').length;
    const absent = mine.filter((r) => r.status === 'absent').length;
    const attended = present + late;
    const percentage = totalDays === 0 ? 0 : Math.round((attended / totalDays) * 10000) / 100;
    return {
      code: person.code, name: person.name, type: person.type,
      totalDays, present, late, absent, attended, percentage
    };
  }).sort((a, b) => b.percentage - a.percentage || a.name.localeCompare(b.name));

  res.json({ month, totalDays, dates: distinctDates, report });
});

// Dashboard summary for a date (default today)
app.get('/api/summary', (req, res) => {
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  if (!isValidDate(date)) return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
  const records = db.attendance.filter((r) => r.date === date);
  res.json({
    date,
    totalPeople: db.people.length,
    students: db.people.filter((p) => p.type === 'student').length,
    employees: db.people.filter((p) => p.type === 'employee').length,
    marked: records.length,
    present: records.filter((r) => r.status === 'present').length,
    absent: records.filter((r) => r.status === 'absent').length,
    late: records.filter((r) => r.status === 'late').length,
    unmarked: db.people.length - records.length
  });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found' }));

app.listen(PORT, () => {
  console.log(`Attendance System running at http://localhost:${PORT}`);
  console.log('Built by MITHAIGHAR TOUFIQ');
});
