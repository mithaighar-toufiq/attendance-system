const $ = (id) => document.getElementById(id);
const today = new Date().toISOString().slice(0, 10);
const thisMonth = today.slice(0, 7);

$('markDate').value = today;
$('checkinDate').value = today;
$('reportMonth').value = thisMonth;

let people = [];
let attendanceByCode = {};

function setMsg(id, text, isError) {
  const el = $(id);
  el.textContent = text || '';
  el.className = 'msg' + (isError ? ' error' : '');
}

async function api(path, options) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ('Request failed: ' + res.status));
  return data;
}

async function loadStats() {
  const date = $('markDate').value || today;
  const s = await api('/api/summary?date=' + encodeURIComponent(date));
  const items = [
    ['Total People', s.totalPeople],
    ['Students', s.students],
    ['Employees', s.employees],
    ['Present', s.present],
    ['Absent', s.absent],
    ['Late', s.late],
    ['Unmarked', s.unmarked]
  ];
  $('stats').innerHTML = items.map(([label, value]) =>
    `<div class="stat"><strong>${value}</strong><span>${label}</span></div>`).join('');
}

async function loadPeople() {
  const date = $('markDate').value || today;
  const type = $('filterType').value;
  const search = $('search').value.trim();
  const params = new URLSearchParams();
  if (type) params.set('type', type);
  if (search) params.set('search', search);

  const [peopleData, attendanceData] = await Promise.all([
    api('/api/people?' + params.toString()),
    api('/api/attendance?date=' + encodeURIComponent(date))
  ]);
  people = peopleData.people;
  attendanceByCode = {};
  attendanceData.records.forEach((r) => { attendanceByCode[r.personCode] = r; });

  $('peopleBody').innerHTML = people.length ? people.map((p) => {
    const rec = attendanceByCode[p.code];
    const status = rec ? rec.status : 'none';
    const label = rec ? rec.status + (rec.method === 'qr' ? ' (QR)' : '') : 'not marked';
    return `<tr>
      <td><strong>${escapeHtml(p.code)}</strong></td>
      <td>${escapeHtml(p.name)}</td>
      <td><span class="badge ${p.type}">${p.type}</span></td>
      <td><span class="badge ${status}">${label}</span></td>
      <td><div class="mark-btns">
        <button class="btn-present" data-mark="${p.code}:present">Present</button>
        <button class="btn-absent" data-mark="${p.code}:absent">Absent</button>
        <button class="btn-late" data-mark="${p.code}:late">Late</button>
      </div></td>
      <td><button class="secondary" data-qr="${p.code}">Show QR</button></td>
      <td><button class="danger" data-delete="${p.code}">Delete</button></td>
    </tr>`;
  }).join('') : '<tr><td colspan="7">No people found. Add a student or employee first.</td></tr>';

  document.querySelectorAll('[data-mark]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const [code, status] = btn.dataset.mark.split(':');
      try {
        await api('/api/attendance', {
          method: 'POST',
          body: JSON.stringify({ code, status, date: $('markDate').value || today })
        });
        setMsg('markMsg', code + ' marked ' + status + ' for ' + ($('markDate').value || today));
        await refresh();
      } catch (err) { setMsg('markMsg', err.message, true); }
    });
  });
  document.querySelectorAll('[data-qr]').forEach((btn) => {
    btn.addEventListener('click', () => showQr(btn.dataset.qr));
  });
  document.querySelectorAll('[data-delete]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete ' + btn.dataset.delete + ' and their attendance?')) return;
      try {
        await api('/api/people/' + encodeURIComponent(btn.dataset.delete), { method: 'DELETE' });
        await refresh();
      } catch (err) { setMsg('markMsg', err.message, true); }
    });
  });
}

async function showQr(code) {
  try {
    const data = await api('/api/people/' + encodeURIComponent(code) + '/qr');
    $('qrBox').classList.remove('hidden');
    $('qrTitle').textContent = data.name + ' (' + data.code + ')';
    $('qrImg').src = data.qrDataUrl;
    $('qrPayload').textContent = data.payload;
    $('qrBox').scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (err) { setMsg('checkinMsg', err.message, true); }
}

async function loadReport() {
  const month = $('reportMonth').value || thisMonth;
  const data = await api('/api/reports/monthly?month=' + encodeURIComponent(month));
  $('reportMeta').textContent = 'Month ' + data.month + ' - ' + data.totalDays +
    ' marked day(s). Percentage = (present + late) / total marked days.';
  $('reportBody').innerHTML = data.report.length ? data.report.map((r) => `<tr>
    <td><strong>${escapeHtml(r.code)}</strong></td>
    <td>${escapeHtml(r.name)}</td>
    <td><span class="badge ${r.type}">${r.type}</span></td>
    <td>${r.present}</td><td>${r.late}</td><td>${r.absent}</td><td>${r.totalDays}</td>
    <td><strong>${r.percentage}%</strong><div class="bar"><i style="width:${Math.min(100, r.percentage)}%"></i></div></td>
  </tr>`).join('') : '<tr><td colspan="8">No report data for this month.</td></tr>';
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

async function refresh() {
  await Promise.all([loadStats(), loadPeople(), loadReport()]);
}

$('addForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const data = await api('/api/people', {
      method: 'POST',
      body: JSON.stringify({ name: $('name').value, type: $('type').value, code: $('code').value })
    });
    setMsg('addMsg', 'Added ' + data.person.name + ' (' + data.person.code + ')');
    e.target.reset();
    await refresh();
  } catch (err) { setMsg('addMsg', err.message, true); }
});

$('checkinForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const data = await api('/api/checkin', {
      method: 'POST',
      body: JSON.stringify({ code: $('checkinCode').value, date: $('checkinDate').value || today })
    });
    setMsg('checkinMsg', data.message + ' on ' + data.record.date);
    $('checkinCode').value = '';
    if (($('checkinDate').value || today) === $('markDate').value) await refresh();
    else await loadReport();
  } catch (err) { setMsg('checkinMsg', err.message, true); }
});

$('markDate').addEventListener('change', refresh);
$('filterType').addEventListener('change', loadPeople);
$('search').addEventListener('input', loadPeople);
$('loadReport').addEventListener('click', loadReport);
$('reportMonth').addEventListener('change', loadReport);

refresh().catch((err) => setMsg('markMsg', err.message, true));
