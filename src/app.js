/* ============================================
   Basha Vara — Rent Management App
   Individual Per-Person Tracking
   With Bill Payment System (Khala / WiFi)
   ============================================ */

// ──── SVG Icons ────
const ICONS = {
  chevronLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>`,
  chevronRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
  x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>`,
  arrowRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  history: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20,6 9,17 4,12"/></svg>`,
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

// Payment type labels & icons
const PAY_TYPES = {
  rent: { label: 'Vara', icon: '💵', color: 'var(--success)' },
  khala: { label: 'Khala', icon: '⚡', color: '#D4845A' },
  wifi: { label: 'WiFi', icon: '📶', color: '#6B7FBF' },
};

// ──── State ────
let state = {
  config: null,
  currentMonth: getCurrentMonth(),
  monthData: null,
  view: 'dashboard',
};

const $header = document.getElementById('appHeader');
const $content = document.getElementById('appContent');
const $modalOverlay = document.getElementById('modalOverlay');
const $modal = document.getElementById('modalContent');
const $toast = document.getElementById('toast');
const $toastMsg = document.getElementById('toastMsg');
const $toastIcon = document.getElementById('toastIcon');

// ============================================
//   INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', init);

async function init() {
  try {
    state.config = await window.api.getConfig();
    await loadMonth(state.currentMonth);
    render();
  } catch (err) {
    console.error('Init error:', err);
    $content.innerHTML = `
      <div class="loading-view">
        <p style="color: var(--danger);">Error loading app. Please restart.</p>
        <p style="font-size: 0.8rem; color: var(--text-muted);">${err.message}</p>
      </div>`;
  }
}

// ============================================
//   HELPERS
// ============================================
function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}
function parseMonth(s) { const [y, m] = s.split('-').map(Number); return { year: y, month: m }; }
function formatMonthDisplay(s) { const { year, month } = parseMonth(s); return `${MONTH_NAMES[month - 1]} ${year}`; }
function offsetMonth(s, d) { const { year, month } = parseMonth(s); const dt = new Date(year, month - 1 + d, 1); return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`; }
function ceil(n) { return Math.ceil(n); }

// ============================================
//   DATA OPERATIONS
// ============================================
async function loadMonth(month) {
  state.currentMonth = month;
  state.monthData = await window.api.getMonthData(month);
}

function calculateRoomDues(totalRent) {
  const cfg = state.config;
  const sc = (totalRent - cfg.baseRent) / cfg.serviceChargeDivisor;

  return cfg.rooms.map(room => {
    const ppd = ceil(room.roomRent + room.khalaBill + room.wifi + sc);
    return {
      roomId: room.id,
      roomName: room.name,
      perPersonDue: ppd,
      breakdown: {
        roomRent: room.roomRent,
        khalaBill: room.khalaBill,
        wifi: room.wifi,
        serviceCharge: ceil(sc),
      },
      members: room.members.map(name => ({
        name,
        due: ppd,
        payments: [],
        totalPaid: 0,
        remaining: ppd,
      })),
      roomTotalDue: ceil(ppd * room.members.length),
      roomTotalPaid: 0,
      roomRemaining: ceil(ppd * room.members.length),
    };
  });
}

/**
 * Recalculate all totals.
 * Cash in Hand = ONLY rent payments.
 * Collection = ALL payments (rent + bills).
 * Bills paid = khala + wifi payments (these go to utility companies, not your hand).
 */
function recalculateSummary(data) {
  const cfg = state.config;
  let totalDue = 0;
  let totalRentPaid = 0;   // → Cash in Hand
  let totalBillsPaid = 0;  // → Khala + WiFi payments
  let khalaPaid = 0;
  let wifiPaid = 0;
  let totalWifi = 0;
  let totalKhala = 0;

  for (const room of data.rooms) {
    let roomPaid = 0;
    for (const member of room.members) {
      let rentPaid = 0, billPaid = 0;
      for (const p of member.payments) {
        const type = p.type || 'rent';
        if (type === 'rent') {
          rentPaid += p.amount;
          totalRentPaid += p.amount;
        } else if (type === 'khala') {
          billPaid += p.amount;
          totalBillsPaid += p.amount;
          khalaPaid += p.amount;
        } else if (type === 'wifi') {
          billPaid += p.amount;
          totalBillsPaid += p.amount;
          wifiPaid += p.amount;
        }
      }
      member.totalPaid = rentPaid + billPaid;
      member.remaining = ceil(member.due - member.totalPaid);
      roomPaid += member.totalPaid;
    }
    room.roomTotalPaid = ceil(roomPaid);
    room.roomRemaining = ceil(room.roomTotalDue - roomPaid);
    totalDue += room.roomTotalDue;
  }

  // Use month data breakdown (may have been edited), not config
  for (const room of data.rooms) {
    totalWifi += (room.breakdown.wifi || 0) * room.members.length;
    totalKhala += (room.breakdown.khalaBill || 0) * room.members.length;
  }

  data.summary = {
    totalBashaVara: data.totalRent,
    totalWifi: ceil(totalWifi),
    totalKhala: ceil(totalKhala),
    totalDue: ceil(totalDue),
    totalCollected: ceil(totalRentPaid + totalBillsPaid),
    totalRemaining: ceil(totalDue - totalRentPaid - totalBillsPaid),
    cashInHand: ceil(totalRentPaid),         // ONLY rent payments
    billsPaid: ceil(totalBillsPaid),          // Khala + WiFi
    khalaPaid: ceil(khalaPaid),
    wifiPaid: ceil(wifiPaid),
    khalaTotal: ceil(totalKhala),
    wifiTotal: ceil(totalWifi),
    khalaRemaining: ceil(totalKhala - khalaPaid),
    wifiRemaining: ceil(totalWifi - wifiPaid),
  };
  return data;
}

async function setupMonth(totalRent) {
  const rooms = calculateRoomDues(totalRent);
  const data = { month: state.currentMonth, totalRent, rooms, summary: {} };
  recalculateSummary(data);
  state.monthData = data;
  await window.api.saveMonthData(state.currentMonth, data);
  showToast('✨', `${formatMonthDisplay(state.currentMonth)} set up!`);
  render();
}

/**
 * @param {string} type - 'rent' | 'khala' | 'wifi'
 */
async function addPayment(roomId, memberName, amount, note, type = 'rent') {
  if (!state.monthData) return;
  const room = state.monthData.rooms.find(r => r.roomId === roomId);
  if (!room) return;
  const member = room.members.find(m => m.name === memberName);
  if (!member) return;

  member.payments.push({
    id: generateId(),
    amount,
    date: new Date().toISOString().split('T')[0],
    note: note || '',
    type,
  });

  recalculateSummary(state.monthData);
  await window.api.saveMonthData(state.currentMonth, state.monthData);
  const typeLabel = PAY_TYPES[type]?.icon || '💵';
  showToast('✅', `${typeLabel} ৳${formatNumber(amount)} added for ${memberName}`);
  render();
}

async function deletePayment(roomId, memberName, paymentId) {
  if (!state.monthData) return;
  const room = state.monthData.rooms.find(r => r.roomId === roomId);
  if (!room) return;
  const member = room.members.find(m => m.name === memberName);
  if (!member) return;

  member.payments = member.payments.filter(p => p.id !== paymentId);
  recalculateSummary(state.monthData);
  await window.api.saveMonthData(state.currentMonth, state.monthData);
  showToast('🗑️', 'Payment deleted');
  render();
}

async function updateTotalRent(newTotalRent) {
  if (!state.monthData) return;
  const cfg = state.config;
  const sc = (newTotalRent - cfg.baseRent) / cfg.serviceChargeDivisor;

  state.monthData.totalRent = newTotalRent;
  for (const room of state.monthData.rooms) {
    const rc = cfg.rooms.find(r => r.id === room.roomId);
    if (!rc) continue;
    const ppd = ceil(rc.roomRent + rc.khalaBill + rc.wifi + sc);
    room.perPersonDue = ppd;
    room.breakdown.serviceCharge = ceil(sc);
    room.roomTotalDue = ceil(ppd * room.members.length);
    for (const m of room.members) m.due = ppd;
  }

  recalculateSummary(state.monthData);
  await window.api.saveMonthData(state.currentMonth, state.monthData);
  showToast('✏️', `Total rent updated to ৳${formatNumber(newTotalRent)}`);
  render();
}

/**
 * Update Khala or WiFi bill total for current month.
 * Recalculates per-person due for all rooms.
 */
async function updateBill(type, newTotal) {
  if (!state.monthData) return;
  const cfg = state.config;
  const totalMembers = cfg.serviceChargeDivisor;
  const perPerson = ceil(newTotal / totalMembers);

  for (const room of state.monthData.rooms) {
    if (type === 'khala') room.breakdown.khalaBill = perPerson;
    else if (type === 'wifi') room.breakdown.wifi = perPerson;

    const bd = room.breakdown;
    const ppd = ceil(bd.roomRent + bd.khalaBill + bd.wifi + bd.serviceCharge);
    room.perPersonDue = ppd;
    room.roomTotalDue = ceil(ppd * room.members.length);
    for (const m of room.members) m.due = ppd;
  }

  recalculateSummary(state.monthData);
  await window.api.saveMonthData(state.currentMonth, state.monthData);
  const label = type === 'khala' ? '⚡ Khala' : '📶 WiFi';
  showToast('✏️', `${label} bill updated to ৳${formatNumber(newTotal)}`);
  render();
}

function showEditBillModal(type) {
  const s = state.monthData.summary;
  const currentTotal = type === 'khala' ? s.khalaTotal : s.wifiTotal;
  const icon = type === 'khala' ? '⚡' : '📶';
  const name = type === 'khala' ? 'Khala' : 'WiFi';

  $modal.innerHTML = `
    <div class="modal-header">
      <h3 class="modal-title">${icon} Edit ${name} Bill</h3>
      <button class="modal-close" id="modalCloseBtn">✕</button>
    </div>
    <div class="modal-body">
      <div class="form-group">
        <label class="form-label">Total ${name} Bill (৳)</label>
        <input type="number" class="form-input" id="editBillInput" value="${currentTotal}" min="0" step="1" />
        <span class="form-hint">Per person: ৳${formatNumber(ceil(currentTotal / state.config.serviceChargeDivisor))} × ${state.config.serviceChargeDivisor} members</span>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" id="modalCancelBtn">Cancel</button>
      <button class="btn btn-primary" id="modalConfirmBtn">Update</button>
    </div>`;

  $modalOverlay.classList.remove('hidden');
  const closeBtn = document.getElementById('modalCloseBtn');
  const cancelBtn = document.getElementById('modalCancelBtn');
  const confirmBtn = document.getElementById('modalConfirmBtn');
  const input = document.getElementById('editBillInput');
  const hint = input.parentElement.querySelector('.form-hint');

  closeBtn.addEventListener('click', hideModal);
  cancelBtn.addEventListener('click', hideModal);
  $modalOverlay.addEventListener('click', e => { if (e.target === $modalOverlay) hideModal(); });

  input.addEventListener('input', () => {
    const v = parseFloat(input.value) || 0;
    hint.textContent = `Per person: ৳${formatNumber(ceil(v / state.config.serviceChargeDivisor))} × ${state.config.serviceChargeDivisor} members`;
  });

  input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  confirmBtn.addEventListener('click', go);
  setTimeout(() => { input.focus(); input.select(); }, 150);

  function go() {
    const v = parseFloat(input.value);
    if (v == null || v < 0) { input.style.borderColor = 'var(--danger)'; input.focus(); return; }
    hideModal();
    updateBill(type, v);
  }
}

// ============================================
//   MESSENGER COPY TEXT
// ============================================
function generateDuesText() {
  if (!state.monthData) return '';
  const d = state.monthData, s = d.summary;
  let lines = [];
  lines.push(`🏠 Basha Vara — ${formatMonthDisplay(state.currentMonth)}`);
  lines.push(`Total Vara: ৳${formatNumber(d.totalRent)}`);
  lines.push('');
  lines.push(`📋 Kar Koto Tk Asche:`);
  lines.push('─────────────────');
  for (const room of d.rooms)
    for (const m of room.members)
      lines.push(`• ${m.name} — ৳${formatNumber(m.due)}`);
  lines.push('─────────────────');
  lines.push(`💰 Total: ৳${formatNumber(s.totalDue)}`);
  lines.push(`(৳${formatNumber(s.totalBashaVara)} Vara + ৳${formatNumber(s.totalWifi)} WiFi + ৳${formatNumber(s.totalKhala)} Khala)`);
  return lines.join('\n');
}

function generateStatusText() {
  if (!state.monthData) return '';
  const d = state.monthData, s = d.summary;
  let lines = [];
  lines.push(`🏠 Basha Vara Status — ${formatMonthDisplay(state.currentMonth)}`);
  lines.push('─────────────────');

  for (const room of d.rooms) {
    for (const m of room.members) {
      if (m.totalPaid <= 0) {
        lines.push(`❌ ${m.name} — deyni (due: ৳${formatNumber(m.due)})`);
      } else if (m.remaining > 0) {
        lines.push(`⏳ ${m.name} — ৳${formatNumber(m.totalPaid)} diyeche (due: ৳${formatNumber(m.remaining)})`);
      } else if (m.remaining < 0) {
        lines.push(`✅ ${m.name} — ৳${formatNumber(m.totalPaid)} diyeche (Back: ৳${formatNumber(Math.abs(m.remaining))})`);
      } else {
        lines.push(`✅ ${m.name} — ৳${formatNumber(m.totalPaid)} diyeche ✓`);
      }
    }
  }

  lines.push('─────────────────');
  lines.push(`💰 Collected: ৳${formatNumber(s.totalCollected)} / ৳${formatNumber(s.totalDue)}`);
  lines.push(`💵 Cash in Hand: ৳${formatNumber(s.cashInHand)}`);
  if (s.billsPaid > 0) {
    lines.push(`🧾 Bills Paid: ৳${formatNumber(s.billsPaid)} (⚡ Khala: ৳${formatNumber(s.khalaPaid)} | 📶 WiFi: ৳${formatNumber(s.wifiPaid)})`);
  }
  if (s.totalRemaining > 0) {
    lines.push(`⏳ due: ৳${formatNumber(s.totalRemaining)}`);
  } else {
    lines.push(`🎉 Sob collect hoye geche!`);
  }
  return lines.join('\n');
}

function showCopyModal() {
  const duesText = generateDuesText();
  const statusText = generateStatusText();

  $modal.innerHTML = `
    <div class="modal-header">
      <h3 class="modal-title">📋 Copy for Messenger</h3>
      <button class="modal-close" id="modalCloseBtn">✕</button>
    </div>
    <div class="modal-body">
      <div class="copy-tab-nav">
        <button class="copy-tab active" id="tabDues">Kar Koto Ashe</button>
        <button class="copy-tab" id="tabStatus">Payment Status</button>
      </div>
      <div class="copy-preview-wrap">
        <textarea class="copy-preview" id="copyPreview" readonly>${duesText}</textarea>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" id="modalCancelBtn">Close</button>
      <button class="btn btn-primary" id="copyBtn">📋 Copy to Clipboard</button>
    </div>`;

  $modalOverlay.classList.remove('hidden');
  const closeBtn = document.getElementById('modalCloseBtn');
  const cancelBtn = document.getElementById('modalCancelBtn');
  const copyBtn = document.getElementById('copyBtn');
  const preview = document.getElementById('copyPreview');
  const tabDues = document.getElementById('tabDues');
  const tabStatus = document.getElementById('tabStatus');

  closeBtn.addEventListener('click', hideModal);
  cancelBtn.addEventListener('click', hideModal);
  $modalOverlay.addEventListener('click', e => { if (e.target === $modalOverlay) hideModal(); });

  tabDues.addEventListener('click', () => { tabDues.classList.add('active'); tabStatus.classList.remove('active'); preview.value = duesText; });
  tabStatus.addEventListener('click', () => { tabStatus.classList.add('active'); tabDues.classList.remove('active'); preview.value = statusText; });

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(preview.value);
    } catch { preview.select(); document.execCommand('copy'); }
    copyBtn.textContent = '✅ Copied!';
    showToast('📋', 'Copied to clipboard!');
    setTimeout(() => { copyBtn.innerHTML = '📋 Copy to Clipboard'; }, 2000);
  });
}

// ============================================
//   RENDERING
// ============================================
function render() {
  renderHeader();
  if (state.view === 'history') renderHistoryView();
  else if (state.monthData) renderDashboard();
  else renderSetupView();
}

function renderHeader() {
  const isH = state.view === 'history';
  $header.innerHTML = `
    <div class="header-left">
      <h1 class="app-logo"><span class="logo-icon">🏠</span><span>Basha Vara</span></h1>
    </div>
    <div class="header-center">
      ${!isH ? `<div class="month-nav">
        <button class="month-btn" id="prevMonthBtn">${ICONS.chevronLeft}</button>
        <span class="month-display">${formatMonthDisplay(state.currentMonth)}</span>
        <button class="month-btn" id="nextMonthBtn">${ICONS.chevronRight}</button>
      </div>` : ''}
    </div>
    <div class="header-right">
      <button class="header-tab ${isH ? 'active' : ''}" id="toggleViewBtn">
        ${isH ? `${ICONS.arrowLeft} Dashboard` : `${ICONS.history} History`}
      </button>
    </div>`;
  document.getElementById('prevMonthBtn')?.addEventListener('click', () => navigateMonth(-1));
  document.getElementById('nextMonthBtn')?.addEventListener('click', () => navigateMonth(1));
  document.getElementById('toggleViewBtn')?.addEventListener('click', toggleView);
}

async function navigateMonth(dir) { await loadMonth(offsetMonth(state.currentMonth, dir)); state.view = 'dashboard'; render(); }
function toggleView() { state.view = state.view === 'history' ? 'dashboard' : 'history'; render(); }

// ──── Setup View ────
function renderSetupView() {
  $content.innerHTML = `
    <div class="setup-view">
      <div class="setup-icon">🏡</div>
      <h2 class="setup-title">${formatMonthDisplay(state.currentMonth)}</h2>
      <p class="setup-subtitle">Enter the total basha vara for this month to get started.</p>
      <div class="setup-form">
        <div class="setup-input-group">
          <span class="setup-input-prefix">৳</span>
          <input type="number" class="setup-input" id="totalRentInput" placeholder="e.g. 28500" min="0" step="1" />
        </div>
        <button class="setup-btn" id="setupBtn">Calculate & Set Up</button>
      </div>
    </div>`;
  const input = document.getElementById('totalRentInput');
  const btn = document.getElementById('setupBtn');
  input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  btn.addEventListener('click', go);
  setTimeout(() => input.focus(), 100);
  function go() {
    const v = parseFloat(input.value);
    if (!v || v <= 0) { input.style.borderColor = 'var(--danger)'; input.focus(); return; }
    setupMonth(v);
  }
}

// ──── Dashboard ────
function renderDashboard() {
  const d = state.monthData, s = d.summary;
  const pct = s.totalDue > 0 ? Math.round((s.totalCollected / s.totalDue) * 100) : 0;
  const brkText = `৳${formatNumber(s.totalBashaVara)} Vara + ৳${formatNumber(s.totalWifi)} WiFi + ৳${formatNumber(s.totalKhala)} Khala`;

  // Find who paid khala/wifi bills
  let khalaPayers = [], wifiPayers = [];
  for (const room of d.rooms) {
    for (const m of room.members) {
      for (const p of m.payments) {
        if (p.type === 'khala') khalaPayers.push({ name: m.name, amount: p.amount });
        if (p.type === 'wifi') wifiPayers.push({ name: m.name, amount: p.amount });
      }
    }
  }

  let html = `<div class="dashboard">`;

  // Edit rent
  html += `<div class="edit-rent-section">
    <span class="edit-rent-label">Total Basha Vara</span>
    <span class="edit-rent-value">৳ ${formatNumber(d.totalRent)}</span>
    <button class="edit-rent-btn" id="editRentBtn">${ICONS.edit} Edit</button>
  </div>`;

  // Summary Cards
  html += `<div class="summary-row">
    <div class="summary-card total">
      <div class="summary-label"><span class="label-icon">📋</span> Total Due</div>
      <div class="summary-amount"><span class="currency">৳</span>${formatNumber(s.totalDue)}</div>
      <div class="summary-meta summary-breakdown">${brkText}</div>
    </div>
    <div class="summary-card collected">
      <div class="summary-label"><span class="label-icon">💎</span> Collection</div>
      <div class="summary-amount"><span class="currency">৳</span>${formatNumber(s.totalCollected)}</div>
      <div class="summary-meta">${pct}% collected (rent + bills)</div>
    </div>
    <div class="summary-card remaining">
      <div class="summary-label"><span class="label-icon">⏳</span> Remaining</div>
      <div class="summary-amount"><span class="currency">৳</span>${formatNumber(s.totalRemaining)}</div>
      <div class="summary-meta">${s.totalRemaining <= 0 ? 'All done! 🎉' : `${100 - pct}% pending`}</div>
    </div>
    <div class="summary-card cash">
      <div class="summary-label"><span class="label-icon">💵</span> Cash in Hand</div>
      <div class="summary-amount"><span class="currency">৳</span>${formatNumber(s.cashInHand)}</div>
      <div class="summary-meta">Only rent payments</div>
    </div>
  </div>`;

  // ──── Bill Status Section ────
  html += `<div class="bills-row">
    <div class="bill-card ${s.khalaRemaining <= 0 ? 'bill-paid' : ''}">
      <span class="bill-icon">⚡</span>
      <div class="bill-details">
        <span class="bill-name">Khala Bill</span>
        <span class="bill-total">৳${formatNumber(s.khalaTotal)}</span>
      </div>
      <div class="bill-status-info">
        ${khalaPayers.length > 0
      ? khalaPayers.map(p => `<span class="bill-payer">${escapeHtml(p.name)}: ৳${formatNumber(p.amount)}</span>`).join('')
      : '<span class="bill-unpaid">Not paid yet</span>'}
      </div>
      <div class="bill-badge-wrap">
        ${s.khalaRemaining <= 0
      ? '<span class="bill-badge bill-done">✓ Paid</span>'
      : `<span class="bill-badge bill-pending">due: ৳${formatNumber(s.khalaRemaining)}</span>`}
      </div>
      <button class="bill-edit-btn" data-bill="khala" title="Edit Khala Bill">${ICONS.edit}</button>
    </div>
    <div class="bill-card ${s.wifiRemaining <= 0 ? 'bill-paid' : ''}">
      <span class="bill-icon">📶</span>
      <div class="bill-details">
        <span class="bill-name">WiFi Bill</span>
        <span class="bill-total">৳${formatNumber(s.wifiTotal)}</span>
      </div>
      <div class="bill-status-info">
        ${wifiPayers.length > 0
      ? wifiPayers.map(p => `<span class="bill-payer">${escapeHtml(p.name)}: ৳${formatNumber(p.amount)}</span>`).join('')
      : '<span class="bill-unpaid">Not paid yet</span>'}
      </div>
      <div class="bill-badge-wrap">
        ${s.wifiRemaining <= 0
      ? '<span class="bill-badge bill-done">✓ Paid</span>'
      : `<span class="bill-badge bill-pending">due: ৳${formatNumber(s.wifiRemaining)}</span>`}
      </div>
      <button class="bill-edit-btn" data-bill="wifi" title="Edit WiFi Bill">${ICONS.edit}</button>
    </div>
  </div>`;

  // Room Cards
  html += `<div class="section-title">
    Room-wise Breakdown — Individual Tracking
    <span class="title-line"></span>
    <button class="copy-msg-btn" id="copyMsgBtn">📋 Copy for Messenger</button>
  </div>
  <div class="rooms-grid">`;

  for (const room of d.rooms) html += renderRoomCard(room);

  html += `</div></div>`;
  $content.innerHTML = html;
  attachDashboardEvents();
}

function renderRoomCard(room) {
  const isFullyPaid = room.members.every(m => m.remaining <= 0);
  const pct = room.roomTotalDue > 0 ? Math.min(100, Math.round((room.roomTotalPaid / room.roomTotalDue) * 100)) : 0;
  const bd = room.breakdown;

  let membersHtml = '';
  for (const member of room.members) {
    let payListHtml = '';
    if (member.payments.length > 0) {
      for (const p of member.payments) {
        const t = p.type || 'rent';
        const typeInfo = PAY_TYPES[t] || PAY_TYPES.rent;
        payListHtml += `
          <div class="member-payment-entry">
            <span class="pay-type-tag" style="color:${typeInfo.color}" title="${typeInfo.label}">${typeInfo.icon}</span>
            <span class="pay-amount">৳${formatNumber(p.amount)}</span>
            <span class="pay-date">${formatDate(p.date)}</span>
            ${p.note ? `<span class="pay-note">— ${escapeHtml(p.note)}</span>` : ''}
            <button class="delete-payment-btn" data-room="${room.roomId}" data-member="${escapeHtml(member.name)}" data-payment="${p.id}" title="Delete">✕</button>
          </div>`;
      }
    } else {
      payListHtml = `<span class="member-no-payment">No payment yet</span>`;
    }

    let remainHtml;
    if (member.remaining > 0) remainHtml = `<span class="member-remaining has-due">due: ৳${formatNumber(member.remaining)}</span>`;
    else if (member.remaining < 0) remainHtml = `<span class="member-remaining has-back">Back: ৳${formatNumber(Math.abs(member.remaining))} 🔙</span>`;
    else remainHtml = `<span class="member-remaining all-paid">✓ Fully Paid</span>`;

    membersHtml += `
      <div class="member-card ${member.remaining <= 0 && member.totalPaid > 0 ? 'member-done' : ''}">
        <div class="member-header">
          <span class="member-name">${escapeHtml(member.name)}</span>
          <span class="member-due-badge">Due: ৳${formatNumber(member.due)}</span>
        </div>
        <div class="member-payments-list">${payListHtml}</div>
        <div class="member-summary-row">
          <span class="member-paid-amount ${member.totalPaid > 0 ? '' : 'text-muted'}">Paid: ৳${formatNumber(member.totalPaid)}</span>
          ${remainHtml}
        </div>
      </div>`;
  }

  return `
    <div class="room-card ${isFullyPaid ? 'fully-paid' : ''}">
      <div class="room-header">
        <div class="room-info">
          <div class="room-name">${escapeHtml(room.roomName)}</div>
          <div class="room-members-label">${room.members.map(m => m.name).join(' & ')}</div>
        </div>
        <div class="room-total-badge">
          <div class="room-due-label">Room Total</div>
          <div class="room-due-amount">৳${formatNumber(room.roomTotalDue)}</div>
        </div>
      </div>
      <div class="room-breakdown">
        <div class="per-person-due">Per Person: <strong>৳${formatNumber(room.perPersonDue)}</strong></div>
        <div class="breakdown-items">
          <span class="breakdown-item"><span class="b-label">Rent</span> <span class="b-value">৳${formatNumber(bd.roomRent)}</span></span>
          <span class="breakdown-item"><span class="b-label">Khala</span> <span class="b-value">৳${formatNumber(bd.khalaBill)}</span></span>
          <span class="breakdown-item"><span class="b-label">WiFi</span> <span class="b-value">৳${formatNumber(bd.wifi)}</span></span>
          <span class="breakdown-item"><span class="b-label">Service</span> <span class="b-value">৳${formatNumber(bd.serviceCharge)}</span></span>
        </div>
      </div>
      <div class="room-progress">
        <div class="progress-track"><div class="progress-fill ${isFullyPaid ? 'complete' : ''}" style="width:${pct}%"></div></div>
        <div class="progress-info">
          <span class="progress-collected">Collected: ৳${formatNumber(room.roomTotalPaid)}</span>
          <span class="progress-remaining ${isFullyPaid ? 'all-paid' : 'has-due'}">
            ${isFullyPaid ? '✓ All Paid' : `due: ৳${formatNumber(Math.max(0, room.roomRemaining))}`}
          </span>
        </div>
      </div>
      <div class="room-members">${membersHtml}</div>
      <div class="room-footer">
        <button class="add-payment-btn" data-room="${room.roomId}">${ICONS.plus} Add Payment</button>
      </div>
    </div>`;
}

function attachDashboardEvents() {
  document.querySelectorAll('.add-payment-btn').forEach(btn =>
    btn.addEventListener('click', () => showPaymentModal(btn.dataset.room))
  );
  document.querySelectorAll('.delete-payment-btn').forEach(btn =>
    btn.addEventListener('click', e => {
      e.stopPropagation();
      showConfirm('🗑️', 'Delete Payment?', 'Are you sure?',
        () => deletePayment(btn.dataset.room, btn.dataset.member, btn.dataset.payment));
    })
  );
  document.getElementById('editRentBtn')?.addEventListener('click', showEditRentModal);
  document.getElementById('copyMsgBtn')?.addEventListener('click', showCopyModal);
  // Bill edit buttons
  document.querySelectorAll('.bill-edit-btn').forEach(btn =>
    btn.addEventListener('click', () => showEditBillModal(btn.dataset.bill))
  );
}

// ──── History View ────
async function renderHistoryView() {
  const months = await window.api.getAllMonths();
  let html = `<div class="history-view"><div class="history-header"><h2 class="history-title">📋 Payment History</h2></div>`;

  if (months.length === 0) {
    html += `<div class="history-empty"><div class="history-empty-icon">📭</div><p class="history-empty-text">No history yet.</p></div>`;
  } else {
    html += `<div class="history-list">`;
    for (const month of months) {
      const data = await window.api.getMonthData(month);
      if (!data?.summary) continue;
      const s = data.summary;
      html += `
        <div class="history-card" data-month="${month}">
          <div class="history-month">${formatMonthDisplay(month)}</div>
          <div class="history-stat"><span class="history-stat-label">Total Due</span><span class="history-stat-value">৳${formatNumber(s.totalDue)}</span></div>
          <div class="history-stat"><span class="history-stat-label">Collected</span><span class="history-stat-value success">৳${formatNumber(s.totalCollected)}</span></div>
          <div class="history-stat"><span class="history-stat-label">Remaining</span><span class="history-stat-value ${s.totalRemaining > 0 ? 'warning' : 'success'}">${s.totalRemaining > 0 ? `৳${formatNumber(s.totalRemaining)}` : 'All Paid ✓'}</span></div>
          <button class="history-delete-btn" data-month="${month}" title="Delete ${formatMonthDisplay(month)}">🗑️</button>
          <span class="history-arrow">${ICONS.chevronRight}</span>
        </div>`;
    }
    html += `</div>`;
  }
  html += `</div>`;
  $content.innerHTML = html;

  // Click card → view that month
  document.querySelectorAll('.history-card').forEach(card =>
    card.addEventListener('click', async (e) => {
      // Don't navigate if delete button was clicked
      if (e.target.closest('.history-delete-btn')) return;
      await loadMonth(card.dataset.month);
      state.view = 'dashboard';
      render();
    })
  );

  // Click delete → confirm & delete
  document.querySelectorAll('.history-delete-btn').forEach(btn =>
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const month = btn.dataset.month;
      showConfirm(
        '🗑️',
        `Delete ${formatMonthDisplay(month)}?`,
        'This will permanently delete all payment data for this month. This cannot be undone.',
        () => deleteMonth(month)
      );
    })
  );
}

async function deleteMonth(month) {
  await window.api.deleteMonthData(month);
  // If we deleted the currently loaded month, clear it
  if (state.currentMonth === month) {
    state.monthData = null;
  }
  showToast('🗑️', `${formatMonthDisplay(month)} deleted`);
  render();
}

// ============================================
//   MODALS
// ============================================
function showPaymentModal(roomId) {
  const room = state.monthData.rooms.find(r => r.roomId === roomId);
  if (!room) return;
  const s = state.monthData.summary;
  const firstMember = room.members[0];

  $modal.innerHTML = `
    <div class="modal-header">
      <h3 class="modal-title">Add Payment</h3>
      <button class="modal-close" id="modalCloseBtn">✕</button>
    </div>
    <div class="modal-body">
      <div class="form-group">
        <label class="form-label">Payment Type</label>
        <select class="form-select" id="modalType">
          <option value="rent">💵 Vara (Rent Payment)</option>
          <option value="khala">⚡ Khala Bill Payment</option>
          <option value="wifi">📶 WiFi Bill Payment</option>
        </select>
        <span class="form-hint" id="typeHint">This goes to Cash in Hand</span>
      </div>
      <div class="form-group">
        <label class="form-label">Room</label>
        <select class="form-select" id="modalRoom">
          ${state.monthData.rooms.map(r => `
            <option value="${r.roomId}" ${r.roomId === roomId ? 'selected' : ''}>
              ${escapeHtml(r.roomName)} — ${r.members.map(m => m.name).join(' & ')}
            </option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Member (who is paying)</label>
        <select class="form-select" id="modalMember">
          ${room.members.map(m => `<option value="${escapeHtml(m.name)}">${escapeHtml(m.name)} (due: ৳${formatNumber(Math.max(0, m.remaining))})</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Amount (৳)</label>
        <input type="number" class="form-input" id="modalAmount" placeholder="Enter amount" min="1" step="1" />
        <span class="form-hint" id="modalHint">${getMemberHint(firstMember)}</span>
      </div>
      <div class="form-group">
        <label class="form-label">Note (optional)</label>
        <input type="text" class="form-input" id="modalNote" placeholder="e.g. Partial payment" />
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" id="modalCancelBtn">Cancel</button>
      <button class="btn btn-primary" id="modalConfirmBtn">Add Payment</button>
    </div>`;

  $modalOverlay.classList.remove('hidden');

  const closeBtn = document.getElementById('modalCloseBtn');
  const cancelBtn = document.getElementById('modalCancelBtn');
  const confirmBtn = document.getElementById('modalConfirmBtn');
  const typeSelect = document.getElementById('modalType');
  const roomSelect = document.getElementById('modalRoom');
  const memberSelect = document.getElementById('modalMember');
  const amountInput = document.getElementById('modalAmount');
  const noteInput = document.getElementById('modalNote');
  const hintSpan = document.getElementById('modalHint');
  const typeHint = document.getElementById('typeHint');

  closeBtn.addEventListener('click', hideModal);
  cancelBtn.addEventListener('click', hideModal);
  $modalOverlay.addEventListener('click', e => { if (e.target === $modalOverlay) hideModal(); });

  // Type change
  typeSelect.addEventListener('change', () => {
    const t = typeSelect.value;
    if (t === 'rent') {
      typeHint.textContent = 'This goes to Cash in Hand';
      typeHint.style.color = '';
    } else if (t === 'khala') {
      typeHint.innerHTML = `⚡ Khala Bill: ৳${formatNumber(s.khalaTotal)} (Paid: ৳${formatNumber(s.khalaPaid)}, due: ৳${formatNumber(s.khalaRemaining)})<br>This reduces the payer's due but does NOT go to Cash in Hand`;
      typeHint.style.color = '#D4845A';
    } else if (t === 'wifi') {
      typeHint.innerHTML = `📶 WiFi Bill: ৳${formatNumber(s.wifiTotal)} (Paid: ৳${formatNumber(s.wifiPaid)}, due: ৳${formatNumber(s.wifiRemaining)})<br>This reduces the payer's due but does NOT go to Cash in Hand`;
      typeHint.style.color = '#6B7FBF';
    }
    updateHint();
  });

  roomSelect.addEventListener('change', () => {
    const selRoom = state.monthData.rooms.find(r => r.roomId === roomSelect.value);
    if (selRoom) {
      memberSelect.innerHTML = selRoom.members.map(m =>
        `<option value="${escapeHtml(m.name)}">${escapeHtml(m.name)} (due: ৳${formatNumber(Math.max(0, m.remaining))})</option>`
      ).join('');
      updateHint();
    }
  });

  memberSelect.addEventListener('change', updateHint);

  function updateHint() {
    const selRoom = state.monthData.rooms.find(r => r.roomId === roomSelect.value);
    if (selRoom) {
      const selMember = selRoom.members.find(m => m.name === memberSelect.value);
      if (selMember) hintSpan.textContent = getMemberHint(selMember);
    }
  }

  amountInput.addEventListener('keydown', e => { if (e.key === 'Enter') doConfirm(); });
  noteInput.addEventListener('keydown', e => { if (e.key === 'Enter') doConfirm(); });
  confirmBtn.addEventListener('click', doConfirm);
  setTimeout(() => amountInput.focus(), 150);

  function doConfirm() {
    const amount = parseFloat(amountInput.value);
    if (!amount || amount <= 0) { amountInput.style.borderColor = 'var(--danger)'; amountInput.focus(); return; }
    hideModal();
    addPayment(roomSelect.value, memberSelect.value, amount, noteInput.value.trim(), typeSelect.value);
  }
}

function getMemberHint(member) {
  if (!member) return '';
  if (member.remaining > 0) return `${member.name} er due: ৳${formatNumber(member.remaining)}`;
  if (member.remaining < 0) return `${member.name} overpaid by ৳${formatNumber(Math.abs(member.remaining))}`;
  return `${member.name} has fully paid ✓`;
}

function showEditRentModal() {
  const cur = state.monthData.totalRent;
  $modal.innerHTML = `
    <div class="modal-header"><h3 class="modal-title">Edit Total Rent</h3><button class="modal-close" id="modalCloseBtn">✕</button></div>
    <div class="modal-body">
      <div class="form-group">
        <label class="form-label">Total Basha Vara (৳)</label>
        <input type="number" class="form-input" id="editRentInput" value="${cur}" min="0" step="1" />
        <span class="form-hint">Recalculates service charges for all members</span>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" id="modalCancelBtn">Cancel</button>
      <button class="btn btn-primary" id="modalConfirmBtn">Update</button>
    </div>`;
  $modalOverlay.classList.remove('hidden');
  const closeBtn = document.getElementById('modalCloseBtn');
  const cancelBtn = document.getElementById('modalCancelBtn');
  const confirmBtn = document.getElementById('modalConfirmBtn');
  const input = document.getElementById('editRentInput');
  closeBtn.addEventListener('click', hideModal);
  cancelBtn.addEventListener('click', hideModal);
  $modalOverlay.addEventListener('click', e => { if (e.target === $modalOverlay) hideModal(); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  confirmBtn.addEventListener('click', go);
  setTimeout(() => { input.focus(); input.select(); }, 150);
  function go() {
    const v = parseFloat(input.value);
    if (!v || v <= 0) { input.style.borderColor = 'var(--danger)'; input.focus(); return; }
    hideModal(); updateTotalRent(v);
  }
}

function hideModal() { $modalOverlay.classList.add('hidden'); }

function showConfirm(icon, title, text, onYes) {
  const ov = document.createElement('div');
  ov.className = 'confirm-overlay';
  ov.innerHTML = `<div class="confirm-dialog">
    <div class="confirm-icon">${icon}</div>
    <h3 class="confirm-title">${title}</h3>
    <p class="confirm-text">${text}</p>
    <div class="confirm-actions">
      <button class="btn btn-secondary" id="confirmNo">Cancel</button>
      <button class="btn btn-danger" id="confirmYes">Delete</button>
    </div></div>`;
  document.body.appendChild(ov);
  ov.querySelector('#confirmNo').addEventListener('click', () => ov.remove());
  ov.querySelector('#confirmYes').addEventListener('click', () => { ov.remove(); onYes(); });
  ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
}

// ============================================
//   TOAST
// ============================================
let toastTimer = null;
function showToast(icon, msg) {
  if (toastTimer) clearTimeout(toastTimer);
  $toastIcon.textContent = icon;
  $toastMsg.textContent = msg;
  $toast.classList.remove('hidden');
  void $toast.offsetWidth;
  $toast.classList.add('visible');
  toastTimer = setTimeout(() => {
    $toast.classList.remove('visible');
    setTimeout(() => $toast.classList.add('hidden'), 400);
  }, 2500);
}

// ============================================
//   UTILITIES
// ============================================
function formatNumber(n) {
  if (n == null) return '0';
  return Number(n).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}
function formatDate(d) {
  if (!d) return '';
  const dt = new Date(d + 'T00:00:00');
  return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}
function escapeHtml(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
function generateId() { return 'pay-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    hideModal();
    document.querySelector('.confirm-overlay')?.remove();
  }
});
