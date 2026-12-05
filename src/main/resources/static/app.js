const state = { reports: [], filter: 'ALL', search: '', caseFilter: 'ALL', credentials: null, role: null };

const map = L.map('map', { zoomControl: true }).setView([13.0827, 80.2707], 11);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap contributors', maxZoom: 19
}).addTo(map);
let markers = [];

const statusColor = { SAFE: '#2a9563', SPOILED: '#ce5048', REVIEW: '#dc8a2f' };

async function loadReports() {
  const [reports, summary, alerts] = await Promise.all([
    fetch('/api/reports').then(r => r.json()),
    fetch('/api/reports/summary').then(r => r.json()),
    fetch('/api/alerts').then(r => r.json())
  ]);
  state.reports = reports.sort((a,b) => (b.reportedAt || '').localeCompare(a.reportedAt || ''));
  document.querySelector('#totalCount').textContent = summary.total;
  document.querySelector('#safeCount').textContent = summary.safe;
  document.querySelector('#spoiledCount').textContent = summary.spoiled;
  document.querySelector('#reviewCount').textContent = summary.underReview;
  document.querySelector('#alertBadge').textContent = alerts.length;
  document.querySelector('#navAlertBadge').textContent = alerts.length;
  document.querySelector('#openAlertCount').textContent = alerts.length;
  document.querySelector('#affectedSchoolCount').textContent = new Set(alerts.map(r => r.schoolName)).size;
  document.querySelector('#unresolvedCount').textContent = state.reports.filter(r => r.caseStatus !== 'RESOLVED').length;
  render();
  renderAlerts(alerts);
  renderPageReports();
  renderPageAlerts(alerts);
  renderSchools();
}

function visibleReports() {
  return state.reports.filter(report =>
    (state.filter === 'ALL' || report.status === state.filter) &&
    (state.caseFilter === 'ALL' || (report.caseStatus || 'REPORTED') === state.caseFilter) &&
    (!state.search || `${report.schoolName} ${report.mealName} ${report.district}`.toLowerCase().includes(state.search.toLowerCase()))
  );
}

function render() {
  const visible = visibleReports();
  renderMarkers(visible);
  renderList(visible);
  renderTable(visible);
}

function renderMarkers(reports) {
  markers.forEach(marker => map.removeLayer(marker));
  markers = [];
  reports.forEach(report => {
    if (!report.latitude || !report.longitude) return;
    const color = statusColor[report.status] || '#5279a8';
    const icon = L.divIcon({
      className: '',
      html: `<div class="marker-pin" style="background:${color}"><i></i></div>`,
      iconSize: [22,22], iconAnchor: [11,22]
    });
    const marker = L.marker([report.latitude, report.longitude], { icon }).addTo(map);
    marker.bindPopup(`<strong>${escapeHtml(report.schoolName)}</strong><br>${escapeHtml(report.mealName)} · <b>${report.status}</b><br><button class="popup-detail" data-id="${report.id}">View report</button>`);
    marker.on('popupopen', event => event.popup.getElement().querySelector('.popup-detail')?.addEventListener('click', () => showDetail(report)));
    markers.push(marker);
  });
}

function renderList(reports) {
  const list = document.querySelector('#reportList');
  list.innerHTML = reports.slice(0, 8).map(report => `
    <article class="report-item" data-id="${report.id}">
      <div class="report-avatar">${initials(report.schoolName)}</div>
      <div><strong>${escapeHtml(report.schoolName)}</strong><span>${escapeHtml(report.mealName)} · ${escapeHtml(report.district)}</span></div>
      <span class="status ${report.status}">${report.status === 'REVIEW' ? 'REVIEW' : report.status}</span>
    </article>`).join('') || '<p style="padding:14px;color:#66736d;font-size:12px">No reports match this filter.</p>';
}

function renderTable(reports) {
  document.querySelector('#reportTable').innerHTML = reports.map(report => `
    <tr data-id="${report.id}"><td><strong>${escapeHtml(report.schoolName)}</strong></td><td>${escapeHtml(report.mealName)}</td>
    <td><span class="status ${report.status}">${report.status}</span></td><td>${escapeHtml(report.district)}</td>
    <td><span class="case-badge ${report.caseStatus || 'REPORTED'}">${report.caseStatus || 'REPORTED'}</span></td><td>${formatTime(report.reportedAt)}</td></tr>`).join('');
}

function renderAlerts(alerts) {
  document.querySelector('#alertList').innerHTML = alerts.length ? alerts.map(report => `
    <article class="alert-item"><div class="alert-icon">!</div><div><strong>${escapeHtml(report.schoolName)}</strong>
    <span>Spoiled ${escapeHtml(report.mealName)} · ${formatTime(report.reportedAt)}</span>
    <button class="resolve-button" data-id="${report.id}">Resolve alert</button></div></article>`).join('') : '<p class="empty-state">No unresolved alerts.</p>';
}

function showDetail(report) {
  document.querySelector('#reportDetail').innerHTML = `<div class="detail-head"><div><p class="eyebrow">School report</p><h2>${escapeHtml(report.schoolName)}</h2></div>
    <button type="button" class="icon-button" id="closeDetail">×</button></div><div class="detail-grid">
    <div><span>Meal</span><strong>${escapeHtml(report.mealName)}</strong></div><div><span>Condition</span><strong class="status ${report.status}">${report.status}</strong></div>
    <div><span>District</span><strong>${escapeHtml(report.district)}</strong></div><div><span>Reported</span><strong>${formatTime(report.reportedAt)}</strong></div>
    <div><span>Reporter</span><strong>${escapeHtml(report.reportedBy)}</strong></div><div><span>Case status</span><strong>${report.caseStatus || 'REPORTED'}</strong></div>
    </div><div class="remarks"><span>Remarks</span><p>${escapeHtml(report.remarks || 'No remarks provided.')}</p></div>
    <button class="primary detail-action" data-id="${report.id}" ${report.caseStatus === 'VERIFIED' ? 'disabled' : ''}>Verify report</button>`;
  document.querySelector('#detailDialog').showModal();
  document.querySelector('#closeDetail').onclick = () => document.querySelector('#detailDialog').close();
  document.querySelector('.detail-action').onclick = () => verifyReport(report.id);
}

async function verifyReport(id) {
  const response = await fetch(`/api/reports/${id}/verify`, { method:'PUT', headers:authHeaders() });
  if (response.ok) { document.querySelector('#detailDialog').close(); await loadReports(); }
  else alert('Sign in as official or admin to verify reports.');
}

function authHeaders() { return state.credentials ? { Authorization:`Basic ${state.credentials}` } : {}; }
function initials(name) { return (name || 'S').split(' ').slice(0,2).map(x => x[0]).join('').toUpperCase(); }
function escapeHtml(value) { const div = document.createElement('div'); div.textContent = value || ''; return div.innerHTML; }
function formatTime(value) { return value ? new Date(value).toLocaleDateString([], { day:'2-digit', month:'short' }) : 'Today'; }

document.querySelector('#searchReports').addEventListener('input', event => { state.search = event.target.value; render(); });
document.querySelector('#caseFilter').addEventListener('change', event => { state.caseFilter = event.target.value; render(); });

document.querySelector('#filters').addEventListener('click', event => {
  const button = event.target.closest('.filter');
  if (!button) return;
  document.querySelectorAll('.filter').forEach(b => b.classList.remove('active'));
  button.classList.add('active');
  state.filter = button.dataset.status;
  render();
});

const dialog = document.querySelector('#reportDialog');
document.querySelector('#openReport').addEventListener('click', () => dialog.showModal());
document.querySelector('#closeReport').addEventListener('click', () => dialog.close());

document.querySelector('#reportForm').addEventListener('submit', async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target).entries());
  data.latitude = Number(data.latitude);
  data.longitude = Number(data.longitude);
  const response = await fetch('/api/reports', { method:'POST', headers:{...authHeaders(),'Content-Type':'application/json'}, body:JSON.stringify(data) });
  if (response.ok) { dialog.close(); event.target.reset(); await loadReports(); }
  else alert('Sign in as school staff or admin to submit reports.');
});

document.querySelector('#fitMap').addEventListener('click', () => {
  if (markers.length) map.fitBounds(markers.map(marker => marker.getLatLng()), { padding:[30,30], maxZoom:13 });
});

document.querySelector('#exportCsv').addEventListener('click', () => {
  const rows = [['School','Meal','Status','District','Case','Reported By','Remarks'], ...visibleReports().map(r => [r.schoolName,r.mealName,r.status,r.district,r.caseStatus,r.reportedBy,r.remarks])];
  const csv = rows.map(row => row.map(v => `"${String(v || '').replaceAll('"','""')}"`).join(',')).join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type:'text/csv' }));
  link.download = 'safebite-reports.csv';
  link.click();
});

document.querySelector('#openAlerts').onclick = () => document.querySelector('#alertsDialog').showModal();
document.querySelector('#closeAlerts').onclick = () => document.querySelector('#alertsDialog').close();
document.querySelector('#alertList').addEventListener('click', async event => {
  const button = event.target.closest('.resolve-button');
  if (!button) return;
  const response = await fetch(`/api/alerts/${button.dataset.id}/resolve`, { method:'PUT', headers:authHeaders() });
  if (response.ok) await loadReports();
  else alert('Sign in as official or admin to resolve alerts.');
});

document.querySelector('#openLogin').onclick = () => document.querySelector('#loginDialog').showModal();
document.querySelector('#closeLogin').onclick = () => document.querySelector('#loginDialog').close();
document.querySelector('#loginForm').addEventListener('submit', async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target).entries());
  const credentials = btoa(`${data.username}:${data.password}`);
  const response = await fetch('/api/reports', { headers:{Authorization:`Basic ${credentials}`} });
  if (response.ok) {
    state.credentials = credentials; state.role = data.username;
    document.querySelector('#openLogin').textContent = data.username;
    document.querySelector('#loginDialog').close();
  } else alert('Invalid username or password.');
});

document.querySelector('#reportList').addEventListener('click', event => {
  const item = event.target.closest('.report-item');
  if (!item) return;
  const report = state.reports.find(r => String(r.id) === item.dataset.id);
  if (report) showDetail(report);
});

document.querySelector('#reportTable').addEventListener('click', event => {
  const row = event.target.closest('tr[data-id]');
  if (!row) return;
  const report = state.reports.find(r => String(r.id) === row.dataset.id);
  if (report) showDetail(report);
});

function renderPageReports() {
  const search = (document.querySelector('#pageSearchReports')?.value || '').toLowerCase();
  const status = document.querySelector('#pageStatusFilter')?.value || 'ALL';
  const caseStatus = document.querySelector('#pageCaseFilter')?.value || 'ALL';
  const visible = state.reports.filter(r =>
    (!search || `${r.schoolName} ${r.mealName} ${r.district}`.toLowerCase().includes(search)) &&
    (status === 'ALL' || r.status === status) &&
    (caseStatus === 'ALL' || (r.caseStatus || 'REPORTED') === caseStatus)
  );
  document.querySelector('#fullReportTable').innerHTML = visible.map(r => `<tr data-id="${r.id}"><td><strong>${escapeHtml(r.schoolName)}</strong></td><td>${escapeHtml(r.mealName)}</td><td><span class="status ${r.status}">${r.status}</span></td><td>${escapeHtml(r.district)}</td><td><span class="case-badge ${r.caseStatus || 'REPORTED'}">${r.caseStatus || 'REPORTED'}</span></td><td>${formatTime(r.reportedAt)}</td><td><button class="table-action" data-id="${r.id}">View</button></td></tr>`).join('');
}

function renderPageAlerts(alerts) {
  document.querySelector('#pageAlertList').innerHTML = alerts.length ? alerts.map(r => `<article class="page-alert"><div class="page-alert-icon">!</div><div><span class="eyebrow">Spoiled meal alert</span><h3>${escapeHtml(r.schoolName)}</h3><p>${escapeHtml(r.mealName)} · ${escapeHtml(r.district)} · ${formatTime(r.reportedAt)}</p><small>${escapeHtml(r.remarks || 'No remarks provided.')}</small></div><button class="resolve-button page-resolve" data-id="${r.id}">Resolve case</button></article>`).join('') : '<p class="empty-state">No active food safety alerts.</p>';
}

function renderSchools() {
  const search = (document.querySelector('#schoolSearch')?.value || '').toLowerCase();
  const schools = [...new Map(state.reports.map(r => [r.schoolName, r])).values()].filter(r => !search || `${r.schoolName} ${r.district}`.toLowerCase().includes(search));
  document.querySelector('#schoolCount').textContent = `${schools.length} school${schools.length === 1 ? '' : 's'}`;
  document.querySelector('#schoolGrid').innerHTML = schools.map(r => `<article class="school-card"><div class="school-card-top"><div class="school-avatar">${initials(r.schoolName)}</div><span class="status ${r.status}">${r.status}</span></div><h3>${escapeHtml(r.schoolName)}</h3><p>${escapeHtml(r.district)}</p><div class="school-meta"><span>${escapeHtml(r.mealName)}</span><span>${r.caseStatus || 'REPORTED'}</span></div><button class="table-action school-view" data-id="${r.id}">View latest report</button></article>`).join('');
}

function navigate(view) {
  const target = ['overview','reports','alerts','schools','guidelines','about'].includes(view) ? view : 'overview';
  document.querySelectorAll('.page-view').forEach(page => page.classList.toggle('active-view', page.id === `view-${target}`));
  document.querySelectorAll('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.view === target));
  const titles = {overview:'Overview',reports:'Food reports',alerts:'Active alerts',schools:'Schools',guidelines:'Safety guidance',about:'About SafeBite'};
  document.querySelector('.topbar h1').textContent = titles[target];
  history.replaceState(null, '', `#${target}`);
  if (target === 'overview') setTimeout(() => map.invalidateSize(), 50);
}

document.querySelectorAll('.nav-item').forEach(item => item.addEventListener('click', () => navigate(item.dataset.view)));
document.querySelector('#openReportFromPage')?.addEventListener('click', () => document.querySelector('#reportDialog').showModal());
document.querySelector('#pageSearchReports')?.addEventListener('input', renderPageReports);
document.querySelector('#pageStatusFilter')?.addEventListener('change', renderPageReports);
document.querySelector('#pageCaseFilter')?.addEventListener('change', renderPageReports);
document.querySelector('#schoolSearch')?.addEventListener('input', renderSchools);
document.querySelector('#fullReportTable')?.addEventListener('click', event => { const button = event.target.closest('[data-id]'); if (button) { const report = state.reports.find(r => String(r.id) === button.dataset.id); if (report) showDetail(report); } });
document.querySelector('#schoolGrid')?.addEventListener('click', event => { const button = event.target.closest('[data-id]'); if (button) { const report = state.reports.find(r => String(r.id) === button.dataset.id); if (report) showDetail(report); } });
document.querySelector('#pageAlertList')?.addEventListener('click', async event => { const button = event.target.closest('.page-resolve'); if (!button) return; const response = await fetch(`/api/alerts/${button.dataset.id}/resolve`, {method:'PUT',headers:authHeaders()}); if (response.ok) await loadReports(); else alert('Sign in as official or admin to resolve alerts.'); });

window.addEventListener('hashchange', () => navigate(location.hash.slice(1)));
navigate(location.hash.slice(1) || 'overview');
loadReports().catch(() => document.querySelector('#reportList').innerHTML = '<p style="padding:14px;color:#c94d44">Unable to load reports.</p>');
