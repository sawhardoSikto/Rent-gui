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
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>`,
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
  if (state.monthData) {
    recalculateSummary(state.monthData);
  }
}

function getConfigStats(cfg = state.config) {
  let totalPersons = 0;
  let totalBaseRent = 0;
  let totalKhala = 0;
  let totalWifi = 0;
  let totalServiceCharge = 0;
  for (const room of (cfg?.rooms || [])) {
    for (const m of (room.members || [])) {
      totalPersons++;
      totalBaseRent += Number(m.rent) || 0;
      totalKhala += Number(m.khalaBill) || 0;
      totalWifi += Number(m.wifi) || 0;
      totalServiceCharge += Number(m.serviceCharge) || 0;
    }
  }
  return { totalPersons, totalBaseRent, totalKhala, totalWifi, totalServiceCharge };
}

function getMonthTotalPersons(data = state.monthData) {
  if (!data?.rooms) return getConfigStats().totalPersons;
  return data.rooms.reduce((sum, r) => sum + (r.members?.length || 0), 0);
}

function calculateRoomDues(baseRent, serviceCharge, mode) {
  const cfg = state.config;
  const stats = getConfigStats(cfg);
  const totalPersons = stats.totalPersons || 1;
  const isFixed = (mode || cfg.serviceChargeMode) === 'fixed';
  const scPerPerson = isFixed ? 0 : (serviceCharge / totalPersons);

  return cfg.rooms.map(room => {
    const members = room.members.map(m => {
      const mRent = Number(m.rent) || 0;
      const mKhala = Number(m.khalaBill) || 0;
      const mWifi = Number(m.wifi) || 0;
      const mSc = isFixed ? (Number(m.serviceCharge) || 0) : scPerPerson;
      const due = ceil(mRent + mKhala + mWifi + mSc);
      return {
        name: m.name,
        due,
        breakdown: {
          rent: mRent,
          khalaBill: mKhala,
          wifi: mWifi,
          serviceCharge: ceil(mSc),
        },
        payments: [],
        totalPaid: 0,
        remaining: due,
      };
    });

    const roomTotalDue = members.reduce((sum, m) => sum + m.due, 0);
    const first = members[0]?.breakdown || { rent: 0, khalaBill: 0, wifi: 0, serviceCharge: ceil(scPerPerson) };

    return {
      roomId: room.id,
      roomName: room.name,
      perPersonDue: members.length > 0 ? ceil(roomTotalDue / members.length) : 0,
      breakdown: {
        roomRent: first.rent,
        khalaBill: first.khalaBill,
        wifi: first.wifi,
        serviceCharge: first.serviceCharge,
      },
      members,
      roomTotalDue,
      roomTotalPaid: 0,
      roomRemaining: roomTotalDue,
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

  const meterRecharges = data.meterRecharges || [];
  const totalMeter = meterRecharges.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const meterPaidByMember = {};
  for (const r of meterRecharges) {
    meterPaidByMember[r.memberName] = (meterPaidByMember[r.memberName] || 0) + (Number(r.amount) || 0);
  }

  for (const room of data.rooms) {
    let roomPaid = 0;
    for (const member of room.members) {
      let rentPaidForMember = 0, khalaPaidForMember = 0, wifiPaidForMember = 0;
      for (const p of member.payments) {
        const type = p.type || 'rent';
        if (type === 'rent') {
          rentPaidForMember += p.amount;
          totalRentPaid += p.amount;
        } else if (type === 'khala') {
          khalaPaidForMember += p.amount;
          totalBillsPaid += p.amount;
          khalaPaid += p.amount;
        } else if (type === 'wifi') {
          wifiPaidForMember += p.amount;
          totalBillsPaid += p.amount;
          wifiPaid += p.amount;
        }
      }
      member.rentPaid = rentPaidForMember;
      member.khalaPaid = khalaPaidForMember;
      member.wifiPaid = wifiPaidForMember;
      member.meterPaid = meterPaidByMember[member.name] || 0;
      let billPaid = khalaPaidForMember + wifiPaidForMember;
      member.totalPaid = rentPaidForMember + billPaid + member.meterPaid;
      member.remaining = ceil(member.due - member.totalPaid);
      roomPaid += member.totalPaid;
    }
    room.roomTotalPaid = ceil(roomPaid);
    room.roomRemaining = ceil(room.roomTotalDue - roomPaid);
    totalDue += room.roomTotalDue;
  }

  // Use month data breakdown (may have been edited), supporting both per-member and legacy room-level breakdowns
  for (const room of data.rooms) {
    for (const m of room.members) {
      if (m.breakdown) {
        totalWifi += m.breakdown.wifi || 0;
        totalKhala += m.breakdown.khalaBill || 0;
      } else {
        totalWifi += room.breakdown?.wifi || 0;
        totalKhala += room.breakdown?.khalaBill || 0;
      }
    }
  }

  data.summary = {
    totalBashaVara: data.totalRent,
    totalMeter: ceil(totalMeter),
    totalWifi: ceil(totalWifi),
    totalKhala: ceil(totalKhala),
    totalDue: ceil(totalDue),
    totalCollected: ceil(totalRentPaid + totalBillsPaid + totalMeter),
    totalRemaining: ceil(totalDue - totalRentPaid - totalBillsPaid - totalMeter),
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

async function setupMonth(baseRent, serviceCharge, mode) {
  const stats = getConfigStats();
  const effectiveMode = mode || state.config.serviceChargeMode || 'divide';
  const effectiveSc = effectiveMode === 'fixed' ? stats.totalServiceCharge : serviceCharge;
  const totalRent = baseRent + effectiveSc;
  const rooms = calculateRoomDues(baseRent, effectiveSc, effectiveMode);
  const data = { month: state.currentMonth, baseRent, serviceCharge: effectiveSc, serviceChargeMode: effectiveMode, totalRent, rooms, summary: {} };
  recalculateSummary(data);
  state.monthData = data;
  await window.api.saveMonthData(state.currentMonth, data);
  showToast('✨', `${formatMonthDisplay(state.currentMonth)} set up!`);
  render();
}

async function recordPayments(roomId, memberName, paymentsArray, note) {
  if (!state.monthData) return;
  const room = state.monthData.rooms.find(r => r.roomId === roomId);
  if (!room) return;
  const member = room.members.find(m => m.name === memberName);
  if (!member) return;

  const date = new Date().toISOString().split('T')[0];
  let totalAmount = 0;

  for (const p of paymentsArray) {
    member.payments.push({
      id: generateId(),
      amount: p.amount,
      date: date,
      note: note || '',
      type: p.type,
    });
    totalAmount += p.amount;
  }

  recalculateSummary(state.monthData);
  await window.api.saveMonthData(state.currentMonth, state.monthData);
  showToast('✅', `Payment of ৳${formatNumber(totalAmount)} recorded for ${memberName}`);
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

async function updateMonthCharges(newBaseRent, newServiceCharge) {
  if (!state.monthData) return;
  const totalPersons = getMonthTotalPersons(state.monthData) || 1;
  const scPerPerson = newServiceCharge / totalPersons;
  const totalMeter = (state.monthData.meterRecharges || []).reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const meterPerPerson = totalMeter / totalPersons;

  state.monthData.baseRent = newBaseRent;
  state.monthData.serviceCharge = newServiceCharge;
  state.monthData.totalRent = newBaseRent + newServiceCharge;

  for (const room of state.monthData.rooms) {
    let roomTotalDue = 0;
    for (const m of room.members) {
      if (m.breakdown) {
        m.breakdown.serviceCharge = ceil(scPerPerson);
        m.breakdown.meter = ceil(meterPerPerson);
        m.due = ceil(m.breakdown.rent + m.breakdown.khalaBill + m.breakdown.wifi + scPerPerson + meterPerPerson);
      } else {
        // Legacy fallback
        const bd = room.breakdown;
        m.due = ceil((bd.roomRent || 0) + (bd.khalaBill || 0) + (bd.wifi || 0) + scPerPerson + meterPerPerson);
      }
      roomTotalDue += m.due;
    }
    room.breakdown.serviceCharge = ceil(scPerPerson);
    room.perPersonDue = room.members.length > 0 ? ceil(roomTotalDue / room.members.length) : 0;
    room.roomTotalDue = roomTotalDue;
  }

  recalculateSummary(state.monthData);
  await window.api.saveMonthData(state.currentMonth, state.monthData);
  showToast('✏️', `Updated: ৳${formatNumber(newBaseRent)} Rent + ৳${formatNumber(newServiceCharge)} Service`);
  render();
}

function recalculateMeterDues(data) {
  const totalPersons = getMonthTotalPersons(data) || 1;
  const totalMeter = (data.meterRecharges || []).reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const meterPerPerson = totalMeter / totalPersons;

  for (const room of data.rooms) {
    let roomTotalDue = 0;
    for (const m of room.members) {
      if (m.breakdown) {
        m.breakdown.meter = ceil(meterPerPerson);
        m.due = ceil(m.breakdown.rent + m.breakdown.khalaBill + m.breakdown.wifi + m.breakdown.serviceCharge + meterPerPerson);
      } else {
        const bd = room.breakdown;
        m.due = ceil((bd.roomRent || 0) + (bd.khalaBill || 0) + (bd.wifi || 0) + (bd.serviceCharge || 0) + meterPerPerson);
      }
      roomTotalDue += m.due;
    }
    room.perPersonDue = room.members.length > 0 ? ceil(roomTotalDue / room.members.length) : 0;
    room.roomTotalDue = roomTotalDue;
  }
  recalculateSummary(data);
}

async function addMeterRecharge(memberName, amount, note) {
  if (!state.monthData) return;
  if (!state.monthData.meterRecharges) state.monthData.meterRecharges = [];
  state.monthData.meterRecharges.push({
    id: 'mtr-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
    memberName,
    amount,
    date: new Date().toISOString().split('T')[0],
    note: note || '',
  });
  recalculateMeterDues(state.monthData);
  await window.api.saveMonthData(state.currentMonth, state.monthData);
  showToast('⚡', `Meter recharge ৳${formatNumber(amount)} added for ${memberName}`);
  render();
}

async function deleteMeterRecharge(id) {
  if (!state.monthData || !state.monthData.meterRecharges) return;
  state.monthData.meterRecharges = state.monthData.meterRecharges.filter(r => r.id !== id);
  recalculateMeterDues(state.monthData);
  await window.api.saveMonthData(state.currentMonth, state.monthData);
  showToast('🗑️', 'Meter recharge deleted');
  render();
}

/**
 * Update Khala or WiFi bill total for current month.
 * Recalculates per-person due for all rooms.
 */
async function updateBill(type, newTotal) {
  if (!state.monthData) return;
  const totalMembers = getMonthTotalPersons(state.monthData) || 1;
  const perPerson = ceil(newTotal / totalMembers);

  for (const room of state.monthData.rooms) {
    if (type === 'khala') room.breakdown.khalaBill = perPerson;
    else if (type === 'wifi') room.breakdown.wifi = perPerson;

    let roomTotalDue = 0;
    for (const m of room.members) {
      if (m.breakdown) {
        if (type === 'khala') m.breakdown.khalaBill = perPerson;
        else if (type === 'wifi') m.breakdown.wifi = perPerson;
        m.due = ceil(m.breakdown.rent + m.breakdown.khalaBill + m.breakdown.wifi + m.breakdown.serviceCharge);
      } else {
        const bd = room.breakdown;
        m.due = ceil(bd.roomRent + bd.khalaBill + bd.wifi + bd.serviceCharge);
      }
      roomTotalDue += m.due;
    }
    room.perPersonDue = room.members.length > 0 ? ceil(roomTotalDue / room.members.length) : 0;
    room.roomTotalDue = roomTotalDue;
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
  const totalMembers = getMonthTotalPersons(state.monthData) || 1;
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
        <span class="form-hint">Per person: ৳${formatNumber(ceil(currentTotal / totalMembers))} × ${totalMembers} members</span>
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
    hint.textContent = `Per person: ৳${formatNumber(ceil(v / totalMembers))} × ${totalMembers} members`;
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
  else if (state.view === 'settings') renderSettingsView();
  else if (state.monthData) renderDashboard();
  else renderSetupView();
}

function renderHeader() {
  const isH = state.view === 'history';
  const isS = state.view === 'settings';
  const showMonthNav = !isH && !isS;
  $header.innerHTML = `
    <div class="header-left">
      <h1 class="app-logo"><span class="logo-icon">🏠</span><span>Basha Vara</span></h1>
    </div>
    <div class="header-center">
      ${showMonthNav ? `<div class="month-nav">
        <button class="month-btn" id="prevMonthBtn">${ICONS.chevronLeft}</button>
        <span class="month-display">${formatMonthDisplay(state.currentMonth)}</span>
        <button class="month-btn" id="nextMonthBtn">${ICONS.chevronRight}</button>
      </div>` : ''}
    </div>
    <div class="header-right">
      <button class="header-tab ${isS ? 'active' : ''}" id="toggleSettingsBtn">
        ${isS ? `${ICONS.arrowLeft} Dashboard` : `${ICONS.settings} Settings`}
      </button>
      <button class="header-tab ${isH ? 'active' : ''}" id="toggleViewBtn">
        ${isH ? `${ICONS.arrowLeft} Dashboard` : `${ICONS.history} History`}
      </button>
    </div>`;
  document.getElementById('prevMonthBtn')?.addEventListener('click', () => navigateMonth(-1));
  document.getElementById('nextMonthBtn')?.addEventListener('click', () => navigateMonth(1));
  document.getElementById('toggleViewBtn')?.addEventListener('click', toggleView);
  document.getElementById('toggleSettingsBtn')?.addEventListener('click', toggleSettings);
}

async function navigateMonth(dir) { await loadMonth(offsetMonth(state.currentMonth, dir)); state.view = 'dashboard'; render(); }
function toggleView() { state.view = state.view === 'history' ? 'dashboard' : 'history'; render(); }
function toggleSettings() { state.view = state.view === 'settings' ? 'dashboard' : 'settings'; render(); }

// ──── Setup View ────
function renderSetupView() {
  const stats = getConfigStats();
  let selectedMode = state.config?.serviceChargeMode === 'fixed' ? 'fixed' : 'divide';

  function drawSetup() {
    const isFixed = selectedMode === 'fixed';
    const scTotal = isFixed ? stats.totalServiceCharge : 0;

    $content.innerHTML = `
      <div class="setup-view">
        <div class="setup-icon">🏡</div>
        <h2 class="setup-title">${formatMonthDisplay(state.currentMonth)}</h2>
        <p class="setup-subtitle">Choose how Service Charge works for this month.</p>
        <div class="setup-form setup-form-dual">
          <div class="setup-mode-row">
            <label class="settings-mode-opt ${!isFixed ? 'active' : ''}">
              <input type="radio" name="setupScMode" value="divide" ${!isFixed ? 'checked' : ''} />
              <div>
                <strong>Monthly Variable (÷ Members)</strong>
                <span>Enter total service charge &amp; split by ${stats.totalPersons} persons</span>
              </div>
            </label>
            <label class="settings-mode-opt ${isFixed ? 'active' : ''}">
              <input type="radio" name="setupScMode" value="fixed" ${isFixed ? 'checked' : ''} />
              <div>
                <strong>Fixed (From Settings)</strong>
                <span>Use pre-set service charge (৳${formatNumber(stats.totalServiceCharge)})</span>
              </div>
            </label>
          </div>

          <div class="setup-fields-row single-col">
            ${!isFixed ? `
            <div class="setup-field">
              <label class="setup-field-label">Service Charge</label>
              <div class="setup-input-group">
                <span class="setup-input-prefix">৳</span>
                <input type="number" class="setup-input" id="serviceChargeInput" placeholder="e.g. 6000" min="0" step="1" />
              </div>
              <span class="setup-field-hint" id="scPerPersonHint">÷ ${stats.totalPersons} persons</span>
            </div>` : ''}
          </div>

          <div class="setup-total-preview" id="setupTotalPreview">
            Total: ৳${formatNumber(stats.totalBaseRent)} (Base Rent · ${stats.totalPersons} members) + ৳${formatNumber(scTotal)} (Service) = <strong>৳${formatNumber(stats.totalBaseRent + scTotal)}</strong>
          </div>
          <div class="setup-actions-row">
            <button class="setup-btn" id="setupBtn">Calculate &amp; Set Up</button>
            <button class="btn btn-secondary setup-settings-link" id="openSettingsFromSetup">${ICONS.settings} Edit Profiles</button>
          </div>
        </div>
      </div>`;

    const scInput = document.getElementById('serviceChargeInput');
    const scHint = document.getElementById('scPerPersonHint');
    const preview = document.getElementById('setupTotalPreview');
    const btn = document.getElementById('setupBtn');

    document.querySelectorAll('input[name="setupScMode"]').forEach(r => {
      r.addEventListener('change', e => {
        selectedMode = e.target.value;
        drawSetup();
      });
    });

    function updatePreview() {
      const b = stats.totalBaseRent;
      const sc = isFixed ? stats.totalServiceCharge : (parseFloat(scInput?.value) || 0);
      if (!isFixed && scHint) {
        const perPerson = stats.totalPersons > 0 ? ceil(sc / stats.totalPersons) : 0;
        scHint.textContent = sc > 0
          ? `৳${formatNumber(perPerson)} / person (÷ ${stats.totalPersons})`
          : `÷ ${stats.totalPersons} persons`;
      }
      preview.innerHTML = `Total: ৳${formatNumber(b)} (Base Rent · ${stats.totalPersons} members) + ৳${formatNumber(sc)} (Service) = <strong>৳${formatNumber(b + sc)}</strong>`;
    }

    scInput?.addEventListener('input', updatePreview);
    scInput?.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    btn.addEventListener('click', go);
    document.getElementById('openSettingsFromSetup')?.addEventListener('click', () => {
      state.view = 'settings';
      render();
    });
    if (scInput) setTimeout(() => scInput.focus(), 100);

    function go() {
      const b = stats.totalBaseRent;
      const sc = isFixed ? stats.totalServiceCharge : (parseFloat(scInput?.value) || 0);
      if (sc < 0) { if (scInput) { scInput.style.borderColor = 'var(--danger)'; scInput.focus(); } return; }
      setupMonth(b, sc, selectedMode);
    }
  }

  drawSetup();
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

  const rentLabel = d.baseRent != null
    ? `Rent: ৳${formatNumber(d.baseRent)} + Service: ৳${formatNumber(d.serviceCharge || 0)} = <strong>৳${formatNumber(d.totalRent)}</strong>`
    : `Total Vara: ৳${formatNumber(d.totalRent)}`;

  const showPrepaid = state.config?.meterType === 'prepaid' || (d.meterRecharges && d.meterRecharges.length > 0);
  const meterRecharges = d.meterRecharges || [];
  const totalPersons = getMonthTotalPersons(d) || 1;
  const meterPerPerson = ceil((s.totalMeter || 0) / totalPersons);

  // Quick Actions (Universal Payment Button)
  html += `<div class="quick-actions-section">
    <div class="qa-header">
      <h2>Quick Actions</h2>
      <div class="edit-rent-inline">
        <span>${rentLabel}</span>
        <button class="btn-icon" id="editRentBtn" title="Edit Service Charge">${ICONS.edit}</button>
      </div>
    </div>
    <div class="qa-grid">
      <button class="qa-btn" id="universalPaymentBtn">
        <span class="qa-icon" style="background:#5B6CF9;">💵</span>
        <div class="qa-text">
          <span class="qa-title">Payment Receive</span>
          <span class="qa-desc">Log incoming payments</span>
        </div>
      </button>
      ${showPrepaid ? `
      <button class="qa-btn" id="meterRechargeBtn">
        <span class="qa-icon" style="background:#D4845A;">⚡</span>
        <div class="qa-text">
          <span class="qa-title">Meter Recharge</span>
          <span class="qa-desc">Log prepaid recharge</span>
        </div>
      </button>` : ''}
    </div>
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

  // Prepaid Meter Recharges Section (only when prepaid mode or recharges exist)
  if (showPrepaid) {
    html += `<div class="meter-section">
      <div class="meter-section-header">
        <div>
          <h3>⚡ Prepaid Meter Recharges</h3>
          <span class="meter-section-meta">Total: <strong>৳${formatNumber(s.totalMeter || 0)}</strong> · Per person: <strong>৳${formatNumber(meterPerPerson)}</strong> (÷ ${totalPersons} members)</span>
        </div>
        <button class="btn btn-secondary btn-sm" id="addMeterEntryBtn">+ Add Recharge</button>
      </div>
      ${meterRecharges.length === 0
        ? `<div class="meter-empty">No prepaid meter recharges logged this month yet.</div>`
        : `<div class="meter-list">${meterRecharges.map(r => `
            <div class="meter-entry">
              <span class="meter-entry-name">⚡ ${escapeHtml(r.memberName)}</span>
              <span class="meter-entry-amount">৳${formatNumber(r.amount)}</span>
              <span class="meter-entry-date">${formatDate(r.date)}</span>
              ${r.note ? `<span class="meter-entry-note">— ${escapeHtml(r.note)}</span>` : ''}
              <button class="btn-icon delete-meter-btn" data-id="${r.id}" title="Delete">✕</button>
            </div>`).join('')}
          </div>`}
    </div>`;
  }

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

    if (member.meterPaid > 0) {
      if (member.payments.length === 0) payListHtml = '';
      payListHtml += `
        <div class="member-payment-entry">
          <span class="pay-type-tag" style="color:#D4845A" title="Prepaid Meter Credit">⚡</span>
          <span class="pay-amount">৳${formatNumber(member.meterPaid)}</span>
          <span class="pay-note">— Meter Recharge</span>
        </div>`;
    }

    let remainHtml;
    if (member.remaining > 0) remainHtml = `<span class="member-remaining has-due">due: ৳${formatNumber(member.remaining)}</span>`;
    else if (member.remaining < 0) remainHtml = `<span class="member-remaining has-back">Back: ৳${formatNumber(Math.abs(member.remaining))} 🔙</span>`;
    else remainHtml = `<span class="member-remaining all-paid">✓ Fully Paid</span>`;

    const mb = member.breakdown;
    const memberBreakHtml = mb
      ? `<div class="member-breakdown-line">Rent ৳${formatNumber(mb.rent)} · Khala ৳${formatNumber(mb.khalaBill)} · WiFi ৳${formatNumber(mb.wifi)} · SC ৳${formatNumber(mb.serviceCharge)}${mb.meter ? ` · Meter ৳${formatNumber(mb.meter)}` : ''}</div>`
      : '';

    membersHtml += `
      <div class="member-card ${member.remaining <= 0 && member.totalPaid > 0 ? 'member-done' : ''}">
        <div class="member-header">
          <span class="member-name">${escapeHtml(member.name)}</span>
          <span class="member-due-badge">Due: ৳${formatNumber(member.due)}</span>
        </div>
        ${memberBreakHtml}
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
    </div>`;
}

function attachDashboardEvents() {
  document.getElementById('universalPaymentBtn')?.addEventListener('click', () => showPaymentModal());
  document.getElementById('meterRechargeBtn')?.addEventListener('click', showMeterRechargeModal);
  document.getElementById('addMeterEntryBtn')?.addEventListener('click', showMeterRechargeModal);
  document.querySelectorAll('.delete-meter-btn').forEach(btn =>
    btn.addEventListener('click', () => {
      showConfirm('🗑️', 'Delete Meter Recharge?', 'Are you sure?', () => deleteMeterRecharge(btn.dataset.id));
    })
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

// ──── Settings View ────
function renderSettingsView() {
  // Deep clone config for editing
  const draft = JSON.parse(JSON.stringify(state.config));

  function draw() {
    const stats = getConfigStats(draft);
    const isFixed = draft.serviceChargeMode === 'fixed';
    let html = `
      <div class="settings-view">
        <div class="settings-header">
          <div>
            <h2 class="settings-title">⚙️ Member &amp; Bill Settings</h2>
            <p class="settings-subtitle">Set each member's rent, Khala bill, WiFi bill, and how Service Charge is calculated.</p>
          </div>
          <div class="settings-header-actions">
            <button class="btn btn-secondary" id="addRoomBtn">+ Add Room</button>
            <button class="btn btn-primary" id="saveSettingsBtn">💾 Save Settings</button>
          </div>
        </div>

        <div class="settings-mode-card">
          <div class="settings-mode-label">Service Charge Calculation Mode</div>
          <div class="settings-mode-options">
            <label class="settings-mode-opt ${!isFixed ? 'active' : ''}">
              <input type="radio" name="scMode" value="divide" ${!isFixed ? 'checked' : ''} />
              <div>
                <strong>Divide by Total Members</strong>
                <span>Enter total monthly service charge (e.g. ৳6,000) and split equally across all members</span>
              </div>
            </label>
            <label class="settings-mode-opt ${isFixed ? 'active' : ''}">
              <input type="radio" name="scMode" value="fixed" ${isFixed ? 'checked' : ''} />
              <div>
                <strong>Fixed Per Member</strong>
                <span>Set a fixed service charge in each member's profile below</span>
              </div>
            </label>
          </div>
        </div>

        <div class="settings-mode-card">
          <div class="settings-mode-label">Electricity Meter Type</div>
          <div class="settings-mode-options">
            <label class="settings-mode-opt ${draft.meterType !== 'prepaid' ? 'active' : ''}">
              <input type="radio" name="meterType" value="postpaid" ${draft.meterType !== 'prepaid' ? 'checked' : ''} />
              <div>
                <strong>Postpaid Meter</strong>
                <span>Standard monthly billing (no recharge log needed)</span>
              </div>
            </label>
            <label class="settings-mode-opt ${draft.meterType === 'prepaid' ? 'active' : ''}">
              <input type="radio" name="meterType" value="prepaid" ${draft.meterType === 'prepaid' ? 'checked' : ''} />
              <div>
                <strong>Prepaid Meter</strong>
                <span>Track step-by-step recharges by different members &amp; auto-split</span>
              </div>
            </label>
          </div>
        </div>

        <div class="settings-summary-bar ${isFixed ? 'cols-5' : ''}">
          <div class="settings-stat">
            <span class="settings-stat-label">Total Persons</span>
            <span class="settings-stat-val">${stats.totalPersons}</span>
          </div>
          <div class="settings-stat">
            <span class="settings-stat-label">Total Base Rent</span>
            <span class="settings-stat-val accent">৳${formatNumber(stats.totalBaseRent)}</span>
          </div>
          <div class="settings-stat">
            <span class="settings-stat-label">Total Khala</span>
            <span class="settings-stat-val">৳${formatNumber(stats.totalKhala)}</span>
          </div>
          <div class="settings-stat">
            <span class="settings-stat-label">Total WiFi</span>
            <span class="settings-stat-val">৳${formatNumber(stats.totalWifi)}</span>
          </div>
          ${isFixed ? `<div class="settings-stat">
            <span class="settings-stat-label">Total Service</span>
            <span class="settings-stat-val">৳${formatNumber(stats.totalServiceCharge)}</span>
          </div>` : ''}
        </div>

        <div class="settings-rooms-list">`;

    draft.rooms.forEach((room, rIdx) => {
      const roomRentSum = room.members.reduce((s, m) => s + (Number(m.rent) || 0), 0);
      html += `
        <div class="settings-room-card">
          <div class="settings-room-header">
            <input type="text" class="settings-room-name-input" data-ridx="${rIdx}" value="${escapeHtml(room.name)}" placeholder="Room Name" />
            <div class="settings-room-meta">
              <span class="settings-room-sum">Rent Sum: ৳${formatNumber(roomRentSum)}</span>
              <button class="btn btn-secondary btn-sm add-member-btn" data-ridx="${rIdx}">+ Member</button>
              ${draft.rooms.length > 1 ? `<button class="btn-icon delete-room-btn" data-ridx="${rIdx}" title="Delete Room">🗑️</button>` : ''}
            </div>
          </div>
          <div class="settings-members-table">
            <div class="settings-member-head ${isFixed ? 'with-sc' : ''}">
              <span>Name</span>
              <span>Rent (৳)</span>
              <span>Khala (৳)</span>
              <span>WiFi (৳)</span>
              ${isFixed ? '<span>Service (৳)</span>' : ''}
              <span></span>
            </div>`;

      room.members.forEach((m, mIdx) => {
        html += `
            <div class="settings-member-row ${isFixed ? 'with-sc' : ''}">
              <input type="text" class="form-input sm-input" data-ridx="${rIdx}" data-midx="${mIdx}" data-field="name" value="${escapeHtml(m.name)}" placeholder="Member Name" />
              <input type="number" class="form-input sm-input" data-ridx="${rIdx}" data-midx="${mIdx}" data-field="rent" value="${m.rent}" min="0" step="1" />
              <input type="number" class="form-input sm-input" data-ridx="${rIdx}" data-midx="${mIdx}" data-field="khalaBill" value="${m.khalaBill}" min="0" step="1" />
              <input type="number" class="form-input sm-input" data-ridx="${rIdx}" data-midx="${mIdx}" data-field="wifi" value="${m.wifi}" min="0" step="1" />
              ${isFixed ? `<input type="number" class="form-input sm-input" data-ridx="${rIdx}" data-midx="${mIdx}" data-field="serviceCharge" value="${m.serviceCharge || 0}" min="0" step="1" />` : ''}
              <button class="btn-icon delete-member-btn" data-ridx="${rIdx}" data-midx="${mIdx}" title="Remove Member">✕</button>
            </div>`;
      });

      html += `</div></div>`;
    });

    html += `</div></div>`;
    $content.innerHTML = html;

    // Bind mode toggle
    document.querySelectorAll('input[name="scMode"]').forEach(radio => {
      radio.addEventListener('change', e => {
        draft.serviceChargeMode = e.target.value;
        draw();
      });
    });

    // Bind meter type toggle
    document.querySelectorAll('input[name="meterType"]').forEach(radio => {
      radio.addEventListener('change', e => {
        draft.meterType = e.target.value;
        draw();
      });
    });

    // Bind events
    document.querySelectorAll('.settings-room-name-input').forEach(inp => {
      inp.addEventListener('input', e => {
        draft.rooms[Number(e.target.dataset.ridx)].name = e.target.value;
      });
    });

    document.querySelectorAll('.sm-input').forEach(inp => {
      inp.addEventListener('input', e => {
        const rIdx = Number(e.target.dataset.ridx);
        const mIdx = Number(e.target.dataset.midx);
        const field = e.target.dataset.field;
        if (field === 'name') {
          draft.rooms[rIdx].members[mIdx].name = e.target.value;
        } else {
          draft.rooms[rIdx].members[mIdx][field] = Math.max(0, parseFloat(e.target.value) || 0);
          // Update summary bar & room sum live without losing focus
          const newStats = getConfigStats(draft);
          const statVals = document.querySelectorAll('.settings-stat-val');
          if (statVals.length >= 4) {
            statVals[0].textContent = newStats.totalPersons;
            statVals[1].textContent = `৳${formatNumber(newStats.totalBaseRent)}`;
            statVals[2].textContent = `৳${formatNumber(newStats.totalKhala)}`;
            statVals[3].textContent = `৳${formatNumber(newStats.totalWifi)}`;
            if (statVals[4]) statVals[4].textContent = `৳${formatNumber(newStats.totalServiceCharge)}`;
          }
          const roomSums = document.querySelectorAll('.settings-room-sum');
          if (roomSums[rIdx]) {
            const sum = draft.rooms[rIdx].members.reduce((s, m) => s + (Number(m.rent) || 0), 0);
            roomSums[rIdx].textContent = `Rent Sum: ৳${formatNumber(sum)}`;
          }
        }
      });
    });

    document.querySelectorAll('.add-member-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const rIdx = Number(btn.dataset.ridx);
        draft.rooms[rIdx].members.push({ name: 'New Member', rent: 3000, khalaBill: 800, wifi: 150, serviceCharge: 0 });
        draw();
      });
    });

    document.querySelectorAll('.delete-member-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const rIdx = Number(btn.dataset.ridx);
        const mIdx = Number(btn.dataset.midx);
        draft.rooms[rIdx].members.splice(mIdx, 1);
        draw();
      });
    });

    document.querySelectorAll('.delete-room-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const rIdx = Number(btn.dataset.ridx);
        draft.rooms.splice(rIdx, 1);
        draw();
      });
    });

    document.getElementById('addRoomBtn')?.addEventListener('click', () => {
      const nextNum = draft.rooms.length + 1;
      draft.rooms.push({
        id: 'room-' + Date.now().toString(36),
        name: `Room ${nextNum}`,
        members: [{ name: 'Member 1', rent: 3000, khalaBill: 800, wifi: 150 }]
      });
      draw();
    });

    document.getElementById('saveSettingsBtn')?.addEventListener('click', async () => {
      // Validate non-empty names and at least 1 member total
      let totalMembers = 0;
      for (const room of draft.rooms) {
        room.name = room.name.trim() || 'Room';
        room.members = room.members.filter(m => m.name.trim() !== '');
        totalMembers += room.members.length;
      }
      if (totalMembers === 0) {
        showToast('⚠️', 'Add at least 1 member before saving.');
        return;
      }
      const ok = await window.api.saveConfig(draft);
      if (ok) {
        state.config = await window.api.getConfig();
        showToast('✅', 'Settings saved!');
        state.view = 'dashboard';
        render();
      } else {
        showToast('❌', 'Failed to save settings.');
      }
    });
  }

  draw();
}

// ============================================
//   MODALS
// ============================================
function showPaymentModal(roomId) {
  $modal.innerHTML = `
    <div class="modal-header">
      <h3 class="modal-title">Payment Received</h3>
      <button class="modal-close" id="modalCloseBtn">✕</button>
    </div>
    <div class="modal-body payment-receive-form">
      <div class="form-row">
        <div class="form-group flex-1">
          <label class="form-label">Resident <span class="text-danger">*</span></label>
          <select class="form-select" id="modalResident">
            <option value="">Select Resident...</option>
            ${state.monthData.rooms.map(r => 
              `<optgroup label="${escapeHtml(r.roomName)}">` + 
                r.members.map(m => `<option value="${r.roomId}|${escapeHtml(m.name)}">${escapeHtml(m.name)}</option>`).join('') +
              `</optgroup>`
            ).join('')}
          </select>
        </div>
        <div class="form-group w-30">
          <label class="form-label">Outstanding Balance</label>
          <input type="text" class="form-input text-danger fw-bold txt-right bg-subtle" id="modalOutstanding" readonly value="0" />
        </div>
      </div>
      
      <div class="form-group receipt-type-group">
        <label class="radio-label">
          <input type="radio" name="receiptType" value="full" checked id="radioFull" /> Full Receipt
        </label>
        <label class="radio-label">
          <input type="radio" name="receiptType" value="partial" id="radioPartial" /> Partial Receipt
        </label>
      </div>

      <div class="form-row">
        <div class="form-group flex-1">
          <label class="form-label">Reference Bill <span class="text-danger">*</span></label>
          <div class="multi-select-container" id="refBillContainer">
            <div class="multi-select-display" id="refBillDisplay">Select Bills...</div>
            <div class="multi-select-dropdown hidden" id="refBillDropdown">
              <div class="multi-select-empty">Select a resident first</div>
            </div>
          </div>
        </div>
        <div class="form-group w-30">
          <label class="form-label">Amount (৳)</label>
          <input type="number" class="form-input txt-right" id="modalAmount" readonly min="1" step="1" />
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">Note (optional)</label>
        <input type="text" class="form-input" id="modalNote" placeholder="e.g. Paid in cash" />
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" id="modalCancelBtn">Cancel</button>
      <button class="btn btn-primary" id="modalConfirmBtn">Record Payment</button>
    </div>`;

  $modalOverlay.classList.remove('hidden');

  // DOM Elements
  const closeBtn = document.getElementById('modalCloseBtn');
  const cancelBtn = document.getElementById('modalCancelBtn');
  const confirmBtn = document.getElementById('modalConfirmBtn');
  const residentSelect = document.getElementById('modalResident');
  const outBalanceInput = document.getElementById('modalOutstanding');
  const radioFull = document.getElementById('radioFull');
  const radioPartial = document.getElementById('radioPartial');
  const amountInput = document.getElementById('modalAmount');
  const refBillContainer = document.getElementById('refBillContainer');
  const refBillDisplay = document.getElementById('refBillDisplay');
  const refBillDropdown = document.getElementById('refBillDropdown');
  const noteInput = document.getElementById('modalNote');

  let currentPendingBills = [];
  let isPartial = false;

  // Event Listeners
  closeBtn.addEventListener('click', hideModal);
  cancelBtn.addEventListener('click', hideModal);
  $modalOverlay.addEventListener('click', e => { if (e.target === $modalOverlay) hideModal(); });

  // Pre-select if opened from a specific room
  if (roomId) {
    const room = state.monthData.rooms.find(r => r.roomId === roomId);
    if (room && room.members.length > 0) {
      residentSelect.value = `${roomId}|${room.members[0].name}`;
    }
  }

  // Resident changed
  function updateResidentBills() {
    const val = residentSelect.value;
    currentPendingBills = [];
    if (!val) {
      outBalanceInput.value = '0';
      refBillDropdown.innerHTML = '<div class="multi-select-empty">Select a resident first</div>';
      updateTotalAmount();
      return;
    }
    const [selRoomId, selMemberName] = val.split('|');
    const room = state.monthData.rooms.find(r => r.roomId === selRoomId);
    const member = room.members.find(m => m.name === selMemberName);
    
    outBalanceInput.value = formatNumber(Math.max(0, member.remaining));
    
    // Calculate what is owed
    const s = state.monthData.summary;
    const pendingRent = Math.max(0, member.remaining);
    const pendingKhala = Math.max(0, s.khalaRemaining);
    const pendingWifi = Math.max(0, s.wifiRemaining);
    
    if (pendingRent > 0) currentPendingBills.push({ id: 'rent', name: `Vara - ${formatMonthDisplay(state.currentMonth)}`, amount: pendingRent });
    if (pendingKhala > 0) currentPendingBills.push({ id: 'khala', name: `Khala Bill - ${formatMonthDisplay(state.currentMonth)}`, amount: pendingKhala });
    if (pendingWifi > 0) currentPendingBills.push({ id: 'wifi', name: `WiFi Bill - ${formatMonthDisplay(state.currentMonth)}`, amount: pendingWifi });
    
    renderBillDropdown();
    updateTotalAmount();
  }

  function renderBillDropdown() {
    if (currentPendingBills.length === 0) {
      refBillDropdown.innerHTML = '<div class="multi-select-empty">No pending bills</div>';
      return;
    }
    refBillDropdown.innerHTML = currentPendingBills.map(b => `
      <label class="multi-select-item">
        <input type="checkbox" class="bill-checkbox" value="${b.id}" data-amount="${b.amount}" />
        <span class="bill-name">${b.name}</span>
        <span class="bill-amt">| ৳${b.amount}</span>
      </label>
    `).join('');
    
    document.querySelectorAll('.bill-checkbox').forEach(cb => {
      cb.addEventListener('change', updateTotalAmount);
    });
  }

  function updateTotalAmount() {
    let total = 0;
    let selectedCount = 0;
    document.querySelectorAll('.bill-checkbox:checked').forEach(cb => {
      total += parseFloat(cb.dataset.amount);
      selectedCount++;
    });
    
    if (selectedCount === 0) refBillDisplay.textContent = 'Select Bills...';
    else if (selectedCount === 1) refBillDisplay.textContent = '1 Bill Selected';
    else refBillDisplay.textContent = `${selectedCount} Bills Selected`;

    if (!isPartial) {
      amountInput.value = total;
    }
  }

  residentSelect.addEventListener('change', updateResidentBills);
  
  // Toggle Full/Partial
  function toggleReceiptType() {
    isPartial = radioPartial.checked;
    if (isPartial) {
      amountInput.readOnly = false;
      amountInput.focus();
    } else {
      amountInput.readOnly = true;
      updateTotalAmount(); // resets to sum of checked
    }
  }
  radioFull.addEventListener('change', toggleReceiptType);
  radioPartial.addEventListener('change', toggleReceiptType);
  
  // Custom dropdown logic
  refBillDisplay.addEventListener('click', (e) => {
    e.stopPropagation();
    refBillDropdown.classList.toggle('hidden');
  });
  document.addEventListener('click', (e) => {
    if (!refBillContainer.contains(e.target)) {
      refBillDropdown.classList.add('hidden');
    }
  });

  // Confirm logic
  confirmBtn.addEventListener('click', () => {
    const val = residentSelect.value;
    if (!val) return;
    const [roomId, memberName] = val.split('|');
    const enteredAmount = parseFloat(amountInput.value) || 0;
    if (enteredAmount <= 0) return;

    // Get checked bills
    const checked = Array.from(document.querySelectorAll('.bill-checkbox:checked'));
    if (checked.length === 0) return;

    const paymentsToApply = [];
    let remainingAmount = enteredAmount;

    for (const cb of checked) {
      const type = cb.value;
      const billAmount = parseFloat(cb.dataset.amount);
      
      // Pay up to the bill amount
      const payAmt = Math.min(remainingAmount, billAmount);
      if (payAmt > 0) {
        paymentsToApply.push({ type, amount: payAmt });
        remainingAmount -= payAmt;
      }
      if (remainingAmount <= 0) break;
    }

    if (paymentsToApply.length > 0) {
      hideModal();
      recordPayments(roomId, memberName, paymentsToApply, noteInput.value);
    }
  });

  // Initial trigger
  updateResidentBills();
}

function getMemberHint(member) {
  if (!member) return '';
  if (member.remaining > 0) return `${member.name} er due: ৳${formatNumber(member.remaining)}`;
  if (member.remaining < 0) return `${member.name} overpaid by ৳${formatNumber(Math.abs(member.remaining))}`;
  return `${member.name} has fully paid ✓`;
}

function showMeterRechargeModal() {
  $modal.innerHTML = `
    <div class="modal-header">
      <h3 class="modal-title">⚡ Add Prepaid Meter Recharge</h3>
      <button class="modal-close" id="modalCloseBtn">✕</button>
    </div>
    <div class="modal-body">
      <div class="form-row">
        <div class="form-group flex-1">
          <label class="form-label">Who Paid / Recharged? <span class="text-danger">*</span></label>
          <select class="form-select" id="meterMemberSelect">
            <option value="">Select Member...</option>
            ${state.monthData.rooms.map(r =>
              `<optgroup label="${escapeHtml(r.roomName)}">` +
              r.members.map(m => `<option value="${escapeHtml(m.name)}">${escapeHtml(m.name)}</option>`).join('') +
              `</optgroup>`
            ).join('')}
          </select>
        </div>
        <div class="form-group w-30">
          <label class="form-label">Amount (৳) <span class="text-danger">*</span></label>
          <input type="number" class="form-input txt-right" id="meterAmountInput" placeholder="1000" min="1" step="1" />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Note (optional)</label>
        <input type="text" class="form-input" id="meterNoteInput" placeholder="e.g. bKash recharge" />
      </div>
      <span class="form-hint">Amount is split equally among all members and credited to the payer's due.</span>
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary" id="modalCancelBtn">Cancel</button>
      <button class="btn btn-primary" id="modalConfirmBtn">Add Recharge</button>
    </div>`;

  $modalOverlay.classList.remove('hidden');
  const closeBtn = document.getElementById('modalCloseBtn');
  const cancelBtn = document.getElementById('modalCancelBtn');
  const confirmBtn = document.getElementById('modalConfirmBtn');
  const memberSelect = document.getElementById('meterMemberSelect');
  const amountInput = document.getElementById('meterAmountInput');
  const noteInput = document.getElementById('meterNoteInput');

  closeBtn.addEventListener('click', hideModal);
  cancelBtn.addEventListener('click', hideModal);
  $modalOverlay.addEventListener('click', e => { if (e.target === $modalOverlay) hideModal(); });
  amountInput.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  confirmBtn.addEventListener('click', go);
  setTimeout(() => memberSelect.focus(), 150);

  function go() {
    const memberName = memberSelect.value;
    const amount = parseFloat(amountInput.value);
    if (!memberName) { memberSelect.style.borderColor = 'var(--danger)'; memberSelect.focus(); return; }
    if (!amount || amount <= 0) { amountInput.style.borderColor = 'var(--danger)'; amountInput.focus(); return; }
    hideModal();
    addMeterRecharge(memberName, amount, noteInput.value.trim());
  }
}

function showEditRentModal() {
  const curBase = state.monthData.baseRent != null ? state.monthData.baseRent : getConfigStats().totalBaseRent;
  const curSc = state.monthData.serviceCharge != null ? state.monthData.serviceCharge : Math.max(0, state.monthData.totalRent - curBase);
  const totalPersons = getMonthTotalPersons(state.monthData) || 1;
  $modal.innerHTML = `
    <div class="modal-header"><h3 class="modal-title">Edit Service Charge</h3><button class="modal-close" id="modalCloseBtn">✕</button></div>
    <div class="modal-body">
      <div class="form-group">
        <label class="form-label">Service Charge (৳)</label>
        <input type="number" class="form-input" id="editServiceChargeInput" value="${curSc}" min="0" step="1" />
        <span class="form-hint" id="editRentHint">Base Rent: ৳${formatNumber(curBase)} · Service: ৳${formatNumber(ceil(curSc / totalPersons))} / person (÷ ${totalPersons}) · Total: ৳${formatNumber(curBase + curSc)}</span>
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
  const scInput = document.getElementById('editServiceChargeInput');
  const hint = document.getElementById('editRentHint');

  function updateHint() {
    const sc = parseFloat(scInput.value) || 0;
    hint.textContent = `Base Rent: ৳${formatNumber(curBase)} · Service: ৳${formatNumber(ceil(sc / totalPersons))} / person (÷ ${totalPersons}) · Total: ৳${formatNumber(curBase + sc)}`;
  }

  closeBtn.addEventListener('click', hideModal);
  cancelBtn.addEventListener('click', hideModal);
  $modalOverlay.addEventListener('click', e => { if (e.target === $modalOverlay) hideModal(); });
  scInput.addEventListener('input', updateHint);
  scInput.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  confirmBtn.addEventListener('click', go);
  setTimeout(() => { scInput.focus(); scInput.select(); }, 150);
  function go() {
    const sc = parseFloat(scInput.value) || 0;
    if (sc < 0) { scInput.style.borderColor = 'var(--danger)'; scInput.focus(); return; }
    hideModal(); updateMonthCharges(curBase, sc);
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
