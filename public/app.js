const appEl = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const toastRoot = document.getElementById('toast-root');

/* ------------------------------------------------------------------ icons */

const ICON_PATHS = {
  more: 'M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z',
  palette:
    'M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12zm3-4C8.67 8 8 7.33 8 6.5S8.67 5 9.5 5s1.5.67 1.5 1.5S10.33 8 9.5 8zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 5 14.5 5s1.5.67 1.5 1.5S15.33 8 14.5 8zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z',
  add: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
  trash:
    'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
  calendar:
    'M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z',
  arrowDown: 'M20 12l-1.41-1.41L13 16.17V4h-2v12.17l-5.58-5.59L4 12l8 8 8-8z',
  arrowUp: 'M4 12l1.41 1.41L11 7.83V20h2V7.83l5.58 5.59L20 12l-8-8-8 8z',
  folder:
    'M20 6h-8l-2-2H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z',
  back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
  edit: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34a.9959.9959 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  pdf: 'M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM11.5 9.5c0 .83-.67 1.5-1.5 1.5H9v2H7.5V7H10c.83 0 1.5.67 1.5 1.5v1zm5 2c0 .83-.67 1.5-1.5 1.5h-2.5V7H15c.83 0 1.5.67 1.5 1.5v3zm4-3H19v1h1.5V11H19v2h-1.5V7h3v1.5zM9 9.5h1v-1H9v1zM4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm10 5.5h1v-3h-1v3z',
  receipt:
    'M18 17H6v-2h12v2zm0-4H6v-2h12v2zm0-4H6V7h12v2zM3 22l1.5-1.5L6 22l1.5-1.5L9 22l1.5-1.5L12 22l1.5-1.5L15 22l1.5-1.5L18 22l1.5-1.5L21 22V2l-1.5 1.5L18 2l-1.5 1.5L15 2l-1.5 1.5L12 2l-1.5 1.5L9 2 7.5 3.5 6 2 4.5 3.5 3 2v20z',
  wallet:
    'M21 18v1c0 1.1-.9 2-2 2H5c-1.11 0-2-.9-2-2V5c0-1.1.89-2 2-2h14c1.1 0 2 .9 2 2v1h-9c-1.11 0-2 .9-2 2v8c0 1.1.89 2 2 2h9zm-9-2h10V8H12v8zm4-2.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z',
  check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
  warning: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z',
  merge:
    'M17 20.41L18.41 19 15 15.59 13.59 17 17 20.41zM7.5 8H11v5.59L5.59 19 7 20.41l6-6V8h3.5L12 3.5 7.5 8z',
  swap: 'M6.99 11L3 15l3.99 4v-3H14v-2H6.99v-3zM21 9l-3.99-4v3H10v2h7.01v3L21 9z',
  skip: 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z',
  lock: 'M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z',
  sync: 'M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z',
  refresh:
    'M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
  upload: 'M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z',
  download: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
  payments:
    'M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z',
  file: 'M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11z',
  smartphone:
    'M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z',
};

function icon(name, size = 24) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${ICON_PATHS[name] ?? ''}"/></svg>`;
}

/* ----------------------------------------------------------------- utils */

let state;

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeAttr(value) {
  return escapeHtml(value);
}

async function api(url, options = {}) {
  const headers = { ...(options.headers ?? {}) };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const response = await fetch(url, { ...options, headers });
  const contentType = response.headers.get('content-type') ?? '';
  if (!response.ok) {
    let message = `Gagal memuat data (${response.status}).`;
    if (contentType.includes('application/json')) {
      try {
        const payload = await response.json();
        if (payload?.error) message = payload.error;
      } catch {
        // Keep the fallback message.
      }
    }
    throw new Error(message);
  }
  if (contentType.includes('application/json')) return response.json();
  return response;
}

const numberFormat = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});
const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];
const LONG_MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function rupiah(amount) {
  return `Rp ${numberFormat.format(Math.round(Number(amount) || 0))}`;
}

function splitDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month, day };
}

function shortDate(iso) {
  const { year, month, day } = splitDate(iso);
  return `${day} ${SHORT_MONTHS[month - 1]} ${year}`;
}

function longDate(iso) {
  const { year, month, day } = splitDate(iso);
  return `${day} ${LONG_MONTHS[month - 1]} ${year}`;
}

function dateRange(start, end) {
  return `${shortDate(start)} s/d ${shortDate(end)}`;
}

function localIsoToday(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatThousands(value) {
  const amount = Math.round(Number(value) || 0);
  return amount ? numberFormat.format(amount) : '';
}

function parseCurrency(text) {
  const digits = String(text ?? '').replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}

function sanitizeName(input, fallback) {
  let name = String(input ?? '').trim();
  name = name.replace(/\.[^.]+$/, '');
  name = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-');
  name = name.replace(/\s+/g, ' ').trim();
  return name || fallback;
}

function triggerDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* --------------------------------------------------------------- settings */

const SETTINGS_KEY = 'my-pocket-settings';
const DEFAULT_SETTINGS = { theme: 'system', accent: 'kawaii' };
const ACCENTS = [
  { value: 'kawaii', label: 'Kawaii', color: '#be5c86' },
  { value: 'lavender', label: 'Lavender', color: '#7e6ac0' },
  { value: 'mint', label: 'Mint', color: '#2f8c6f' },
  { value: 'sky', label: 'Sky', color: '#3d7eae' },
];
const mediaDark = window.matchMedia('(prefers-color-scheme: dark)');

function loadSettings() {
  try {
    const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');
    return { ...DEFAULT_SETTINGS, ...stored };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
}

state = { settings: loadSettings() };

function resolvedTheme() {
  if (state.settings.theme === 'system') {
    return mediaDark.matches ? 'dark' : 'light';
  }
  return state.settings.theme;
}

function applyTheme() {
  const theme = resolvedTheme();
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.accent = state.settings.accent;
  document.documentElement.style.colorScheme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#1F1713' : '#FFF8EE');
}

mediaDark.addEventListener('change', () => {
  if (state.settings.theme === 'system') applyTheme();
});

/* ----------------------------------------------------------------- toast */

function showToast(message, { error = false } = {}) {
  const toast = document.createElement('div');
  toast.className = `toast${error ? ' error' : ''}`;
  toast.innerHTML = icon(error ? 'warning' : 'check', 18);
  const text = document.createElement('span');
  text.textContent = message;
  toast.appendChild(text);
  toastRoot.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 200);
  }, 4200);
}

/* ----------------------------------------------------------------- modals */

function showModal(content, { variant = 'dialog' } = {}) {
  const overlay = document.createElement('div');
  overlay.className = variant === 'sheet' ? 'overlay sheet-overlay' : 'overlay';

  const hasHandle = variant === 'sheet';
  const innerClass = variant === 'sheet' ? 'sheet' : 'dialog';
  overlay.innerHTML = `<div class="${innerClass}" role="dialog" aria-modal="true">${
    hasHandle ? '<div class="sheet-handle"></div>' : ''
  }${content}</div>`;
  modalRoot.appendChild(overlay);

  requestAnimationFrame(() => overlay.classList.add('show'));

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    overlay.classList.remove('show');
    setTimeout(() => overlay.remove(), 200);
    document.removeEventListener('keydown', onKey);
  };

  function onKey(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
  }

  document.addEventListener('keydown', onKey);
  overlay.addEventListener('mousedown', (event) => {
    if (event.target === overlay) close();
  });

  return { overlay, close };
}

/** Shows a modal and resolves with the clicked `[data-choice]` value, or null. */
function modalChoice(content, options) {
  return new Promise((resolve) => {
    const { overlay, close } = showModal(content, options);
    let settled = false;
    overlay.addEventListener('click', (event) => {
      if (settled) return;
      const choice = event.target.closest('[data-choice]');
      if (choice) {
        settled = true;
        close();
        resolve(choice.dataset.choice);
        return;
      }
      const cancel = event.target.closest('[data-close]');
      if (cancel) {
        settled = true;
        close();
        resolve(null);
      }
    });
  });
}

function confirmDialog({
  title,
  message,
  confirmLabel = 'Hapus',
  danger = true,
}) {
  return modalChoice(
    `<div class="dialog-header">
      <div class="dialog-icon${danger ? ' error' : ''}">${icon(danger ? 'warning' : 'check', 22)}</div>
      <div class="dialog-title">${escapeHtml(title)}</div>
    </div>
    <p class="dialog-text">${escapeHtml(message)}</p>
    <div class="dialog-actions">
      <button type="button" class="btn-ghost" data-close>Batal</button>
      <button type="button" class="btn-primary" data-choice="yes">${escapeHtml(confirmLabel)}</button>
    </div>`,
  ).then((value) => value === 'yes');
}

/* ------------------------------------------------------------------ list */

function headerTemplate() {
  return `<header class="topbar">
    <div class="brand">
      <img class="brand-logo" src="/icon.svg" alt="" />
      <div>
        <div class="brand-title">My Pocket</div>
        <div class="brand-subtitle">Dashboard Keuangan</div>
      </div>
    </div>
    <div class="topbar-actions">
      <details class="menu">
        <summary class="icon-btn" title="Data rekap" aria-label="Data rekap">${icon('more', 24)}</summary>
        <div class="menu-pop">
          <button type="button" class="menu-item" data-action="export">${icon('upload', 20)} Ekspor data</button>
          <button type="button" class="menu-item" data-action="import">${icon('download', 20)} Impor data</button>
        </div>
      </details>
      <button type="button" class="icon-btn" data-action="appearance" title="Tampilan" aria-label="Tampilan">${icon('palette', 24)}</button>
    </div>
  </header>`;
}

function budgetCardTemplate(budget, spent) {
  const remaining = budget.income - spent;
  const percent =
    budget.income > 0
      ? Math.min(1, Math.max(0, remaining / budget.income))
      : 0;
  const isLow = percent <= 0.2;
  const percentText = (percent * 100).toFixed(1);

  return `<article class="budget-card" data-id="${budget.id}" tabindex="0" role="button" aria-label="Buka rekap ${escapeAttr(budget.title)}">
    <div class="card-head">
      <div class="budget-icon${isLow ? ' low' : ''}">${icon('wallet', 24)}</div>
      <div class="budget-info">
        <div class="budget-title-row">
          <div class="budget-title">${escapeHtml(budget.title)}</div>
          ${budget.archived ? '<span class="badge-archive">Arsip</span>' : ''}
        </div>
        <div class="budget-meta">${icon('calendar', 13)}<span>${escapeHtml(dateRange(budget.startDate, budget.endDate))}</span></div>
      </div>
      ${
        budget.archived
          ? ''
          : `<button type="button" class="icon-btn danger delete-btn" data-delete="${budget.id}" title="Hapus rekap" aria-label="Hapus rekap">${icon('trash', 22)}</button>`
      }
    </div>
    <div class="remaining-row">
      <span class="remaining-label">Sisa uang</span>
      <span class="remaining-amount${remaining < 0 ? ' negative' : ''}">${rupiah(remaining)}</span>
    </div>
    <div class="progress"><div class="progress-fill${isLow ? ' low' : ''}" style="width:${percentText}%"></div></div>
    <div class="stat-grid">
      <div class="stat-chip income">
        ${icon('arrowDown', 16)}
        <div class="stat-text">
          <div class="stat-label">Pemasukan</div>
          <div class="stat-value">${rupiah(budget.income)}</div>
        </div>
      </div>
      <div class="stat-chip expense">
        ${icon('arrowUp', 16)}
        <div class="stat-text">
          <div class="stat-label">Keluar</div>
          <div class="stat-value">${rupiah(spent)}</div>
        </div>
      </div>
    </div>
  </article>`;
}

function fabDockTemplate(label, detail = false) {
  return `<div class="fab-dock${detail ? ' detail' : ''}">
    <button type="button" class="fab" data-action="add">${icon('add', 22)} ${escapeHtml(label)}</button>
  </div>`;
}

let renderToken = 0;
let lastHash = null;

async function renderList(token) {
  appEl.innerHTML = `<div class="app-shell">${headerTemplate()}<div class="loading"><div class="spinner"></div></div></div>`;

  let data;
  try {
    data = await api('/api/budgets');
  } catch (error) {
    if (token !== renderToken) return;
    appEl.innerHTML = `<div class="app-shell">${headerTemplate()}
      <div class="error-box">
        <div class="empty-icon">${icon('warning', 38)}</div>
        <div class="empty-title">Gagal memuat data</div>
        <div class="empty-text">${escapeHtml(error.message)}</div>
        <button type="button" class="btn-primary" data-action="retry">${icon('refresh', 18)} Coba Lagi</button>
      </div>
    </div>`;
    bindListEvents();
    return;
  }
  if (token !== renderToken) return;

  const budgets = data.budgets ?? [];
  const totals = data.totals ?? {};
  const content = budgets.length
    ? `<div class="budget-list">${budgets
        .map((budget) =>
          budgetCardTemplate(budget, Number(totals[budget.id] ?? 0)),
        )
        .join('')}</div>`
    : `<div class="empty-state">
        <div class="empty-icon">${icon('folder', 38)}</div>
        <div class="empty-title">Belum ada rekap keuangan</div>
        <div class="empty-text">Tekan "Buat Rekap Baru" untuk memulai pencatatan periode pertamamu.</div>
      </div>`;

  appEl.innerHTML = `<div class="app-shell">
    ${headerTemplate()}
    <div class="section-heading"><h1 class="section-title">Daftar Rekap</h1></div>
    ${content}
  </div>
  ${fabDockTemplate('Buat Rekap Baru')}`;

  bindListEvents();
}

function bindListEvents() {
  const retry = appEl.querySelector('[data-action="retry"]');
  if (retry) retry.addEventListener('click', () => render());

  const appearance = appEl.querySelector('[data-action="appearance"]');
  if (appearance) appearance.addEventListener('click', openAppearance);

  const exportBtn = appEl.querySelector('[data-action="export"]');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      const menu = exportBtn.closest('details.menu');
      if (menu) menu.open = false;
      openExportDialog();
    });
  }

  const importBtn = appEl.querySelector('[data-action="import"]');
  if (importBtn) {
    importBtn.addEventListener('click', () => {
      const menu = importBtn.closest('details.menu');
      if (menu) menu.open = false;
      openImportPicker();
    });
  }

  const addBtn = appEl.querySelector('[data-action="add"]');
  if (addBtn) addBtn.addEventListener('click', () => openBudgetForm());

  appEl.querySelectorAll('.budget-card').forEach((card) => {
    const open = () => {
      window.location.hash = `#/budget/${card.dataset.id}`;
    };
    card.addEventListener('click', (event) => {
      if (event.target.closest('[data-delete]')) return;
      open();
    });
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });
  });

  appEl.querySelectorAll('[data-delete]').forEach((button) => {
    button.addEventListener('click', async (event) => {
      event.stopPropagation();
      const id = Number(button.dataset.delete);
      const card = button.closest('.budget-card');
      const title =
        card?.querySelector('.budget-title')?.textContent?.trim() ?? 'rekap ini';
      const confirmed = await confirmDialog({
        title: 'Hapus rekap?',
        message: `"${title}" beserta seluruh pengeluarannya akan dihapus secara permanen.`,
      });
      if (!confirmed) return;
      try {
        await api(`/api/budgets/${id}`, { method: 'DELETE' });
        showToast('Rekap dihapus.');
        await render();
      } catch (error) {
        showToast(`Gagal menghapus rekap: ${error.message}`, { error: true });
      }
    });
  });
}

/* ---------------------------------------------------------------- detail */

async function renderDetail(id, token) {
  appEl.innerHTML = `<div class="app-shell detail-shell">
    <div class="detail-bar">
      <button type="button" class="icon-btn" data-action="back" aria-label="Kembali">${icon('back', 24)}</button>
      <div class="bar-title">Detail Rekap</div>
    </div>
    <div class="loading"><div class="spinner"></div></div>
  </div>`;

  let data;
  try {
    data = await api(`/api/budgets/${id}`);
  } catch (error) {
    if (token !== renderToken) return;
    appEl.innerHTML = `<div class="app-shell detail-shell">
      <div class="detail-bar">
        <button type="button" class="icon-btn" data-action="back" aria-label="Kembali">${icon('back', 24)}</button>
        <div class="bar-title">Detail Rekap</div>
      </div>
      <div class="error-box">
        <div class="empty-icon">${icon('warning', 38)}</div>
        <div class="empty-title">Gagal memuat data</div>
        <div class="empty-text">${escapeHtml(error.message)}</div>
        <button type="button" class="btn-primary" data-action="retry">${icon('refresh', 18)} Coba Lagi</button>
      </div>
    </div>`;
    bindDetailEvents(null);
    return;
  }
  if (token !== renderToken) return;

  const { budget, expenses, summary } = data;
  const archived = budget.archived;
  const percentText = (summary.remainingPercent * 100).toFixed(0);

  const expensesHtml = expenses.length
    ? `<div class="expense-list">${expenses
        .map(
          (expense) => `<div class="expense-item">
            <div class="expense-main">
              <div class="expense-name">${escapeHtml(expense.name)}</div>
              <div class="expense-date">${escapeHtml(shortDate(expense.date))}</div>
            </div>
            <div class="expense-trailing">
              <span class="expense-amount">${rupiah(expense.amount)}</span>
              ${
                archived
                  ? ''
                  : `<button type="button" class="icon-btn expense-delete" data-delete-expense="${expense.id}" title="Hapus pengeluaran" aria-label="Hapus pengeluaran">${icon('trash', 20)}</button>`
              }
            </div>
          </div>`,
        )
        .join('')}</div>`
    : `<div class="empty-state" style="padding:36px 16px">
        <div class="empty-text">Belum ada pengeluaran.</div>
      </div>`;

  const highest = summary.highestExpense
    ? `<div class="highest-card">💡 Pengeluaran Terbesar: ${escapeHtml(
        summary.highestExpense.name,
      )} (${rupiah(summary.highestExpense.amount)})</div>`
    : '';

  appEl.innerHTML = `<div class="app-shell detail-shell">
    <div class="detail-bar">
      <button type="button" class="icon-btn" data-action="back" aria-label="Kembali">${icon('back', 24)}</button>
      <div class="bar-title">${escapeHtml(budget.title)}</div>
      <div class="bar-actions">
        ${archived ? '' : `<button type="button" class="icon-btn" data-action="edit" title="Edit rekap" aria-label="Edit rekap">${icon('edit', 24)}</button>`}
        <button type="button" class="icon-btn" data-action="pdf" title="Ekspor PDF" aria-label="Ekspor PDF">${icon('pdf', 24)}</button>
      </div>
    </div>

    ${archived ? `<div class="archive-banner">${icon('lock', 18)}<span>Rekap arsip — hanya bisa dilihat.</span></div>` : ''}

    <section class="summary-card">
      <div class="period">${icon('calendar', 16)}<span>Periode: ${escapeHtml(shortDate(budget.startDate))} s/d ${escapeHtml(shortDate(budget.endDate))}</span></div>
      <div class="summary-label">Sisa Uang</div>
      <div class="summary-amount${summary.remaining < 0 ? ' negative' : ''}">${rupiah(summary.remaining)}</div>
      <div class="summary-progress"><div class="progress-fill${summary.isLow ? ' low' : ''}" style="width:${(summary.remainingPercent * 100).toFixed(1)}%"></div></div>
      <div class="progress-caption">${percentText}% sisa dari pemasukan</div>
      <div class="summary-pills">
        <div class="amount-pill income">
          <div class="pill-label">Pemasukan</div>
          <div class="pill-value">${rupiah(budget.income)}</div>
        </div>
        <div class="amount-pill expense">
          <div class="pill-label">Keluar</div>
          <div class="pill-value">${rupiah(summary.totalExpense)}</div>
        </div>
      </div>
      ${archived ? '' : `<button type="button" class="tonal-button" data-action="add-income">${icon('add', 20)} Tambah Pemasukan</button>`}
      ${highest}
    </section>

    <div class="expense-header">
      <h2>Daftar Pengeluaran</h2>
      <span class="expense-count">${expenses.length} item</span>
    </div>
    ${expensesHtml}
  </div>
  ${archived ? '' : fabDockTemplate('Tambah Pengeluaran', true)}`;

  bindDetailEvents({ budget, expenses, archived });
}

function bindDetailEvents(context) {
  const back = appEl.querySelector('[data-action="back"]');
  if (back) {
    back.addEventListener('click', () => {
      window.location.hash = '#/';
    });
  }

  const retry = appEl.querySelector('[data-action="retry"]');
  if (retry) retry.addEventListener('click', () => render());

  if (!context) return;
  const { budget, archived } = context;

  const edit = appEl.querySelector('[data-action="edit"]');
  if (edit) edit.addEventListener('click', () => openBudgetForm(budget));

  const pdf = appEl.querySelector('[data-action="pdf"]');
  if (pdf) pdf.addEventListener('click', () => downloadPdf(budget));

  const add = appEl.querySelector('[data-action="add"]');
  if (add) add.addEventListener('click', () => openExpenseForm(budget.id));

  const addIncome = appEl.querySelector('[data-action="add-income"]');
  if (addIncome) addIncome.addEventListener('click', () => openIncomeForm(budget.id));

  appEl.querySelectorAll('[data-delete-expense]').forEach((button) => {
    button.addEventListener('click', async () => {
      if (archived) return;
      const item = button.closest('.expense-item');
      const name =
        item?.querySelector('.expense-name')?.textContent?.trim() ??
        'pengeluaran ini';
      const confirmed = await confirmDialog({
        title: 'Hapus pengeluaran?',
        message: `"${name}" akan dihapus secara permanen.`,
      });
      if (!confirmed) return;
      try {
        await api(`/api/expenses/${button.dataset.deleteExpense}`, {
          method: 'DELETE',
        });
        showToast('Pengeluaran dihapus.');
        await render();
      } catch (error) {
        showToast(`Gagal menghapus pengeluaran: ${error.message}`, {
          error: true,
        });
      }
    });
  });
}

/* ------------------------------------------------------------- budget form */

async function openBudgetForm(budget = null) {
  const isEditing = Boolean(budget);
  let carryOver = null;
  if (!isEditing) {
    try {
      const data = await api('/api/carry-over');
      carryOver = data.carryOver;
    } catch {
      // The form still works without the carry-over hint.
    }
  }

  const startDate = budget?.startDate ?? localIsoToday();
  const endDate =
    budget?.endDate ?? localIsoToday(new Date(Date.now() + 30 * 86400000));

  const carryHint =
    carryOver && carryOver.amount !== 0
      ? `<div class="hint-box">${icon('sync', 18)}<div>Sisa uang <strong>${escapeHtml(
          carryOver.fromTitle,
        )}</strong> sebesar <strong>${rupiah(
          carryOver.amount,
        )}</strong> otomatis ditambahkan ke pemasukan rekap baru. Rekap lama akan diarsipkan dan hanya bisa dilihat.</div></div>`
      : '';

  const { overlay, close } = showModal(`
    <div class="dialog-header">
      <div class="dialog-icon">${icon('wallet', 22)}</div>
      <div class="dialog-title">${isEditing ? 'Edit Rekap' : 'Buat Rekap Baru'}</div>
    </div>
    <form class="form" novalidate>
      <div class="field">
        <label class="field-label" for="bf-title">Nama Rekap (Opsional)</label>
        <input id="bf-title" class="input" type="text" placeholder="Cth: Oktober - November" value="${escapeAttr(budget?.title ?? '')}" />
      </div>
      <div class="field">
        <label class="field-label" for="bf-income">Total Pemasukan</label>
        <div class="input-wrap">
          <span class="input-prefix">Rp</span>
          <input id="bf-income" class="input" type="text" inputmode="numeric" placeholder="0" value="${budget ? formatThousands(budget.income) : ''}" />
        </div>
      </div>
      ${carryHint}
      <div class="date-grid">
        <div class="field">
          <label class="field-label" for="bf-start">Tanggal Mulai</label>
          <input id="bf-start" class="input" type="date" value="${startDate}" />
        </div>
        <div class="field">
          <label class="field-label" for="bf-end">Tanggal Selesai</label>
          <input id="bf-end" class="input" type="date" value="${endDate}" />
        </div>
      </div>
      <div class="form-error" role="alert"></div>
      <div class="dialog-actions">
        <button type="button" class="btn-ghost" data-close>Batal</button>
        <button type="submit" class="btn-primary">${isEditing ? 'Simpan Perubahan' : 'Simpan Rekap'}</button>
      </div>
    </form>
  `);

  const form = overlay.querySelector('form');
  const incomeInput = overlay.querySelector('#bf-income');
  const errorBox = overlay.querySelector('.form-error');
  const submit = form.querySelector('button[type="submit"]');

  incomeInput.addEventListener('input', () => {
    const amount = parseCurrency(incomeInput.value);
    incomeInput.value = amount ? numberFormat.format(amount) : '';
  });

  overlay.querySelector('[data-close]').addEventListener('click', close);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const showError = (message) => {
      errorBox.textContent = message;
      errorBox.classList.add('show');
    };
    errorBox.classList.remove('show');

    const income = parseCurrency(incomeInput.value);
    const title = overlay.querySelector('#bf-title').value.trim();
    const start = overlay.querySelector('#bf-start').value;
    const end = overlay.querySelector('#bf-end').value;

    if (!start || !end) {
      showError('Tanggal mulai dan selesai wajib diisi.');
      return;
    }
    if (end < start) {
      showError('Tanggal selesai tidak boleh sebelum tanggal mulai.');
      return;
    }
    if (income <= 0) {
      showError('Masukkan nominal pemasukan yang valid.');
      return;
    }

    submit.disabled = true;
    try {
      if (isEditing) {
        await api(`/api/budgets/${budget.id}`, {
          method: 'PUT',
          body: JSON.stringify({ title, income, startDate: start, endDate: end }),
        });
        close();
        showToast('Perubahan rekap disimpan.');
        await render();
      } else {
        await api('/api/budgets', {
          method: 'POST',
          body: JSON.stringify({ title, income, startDate: start, endDate: end }),
        });
        close();
        showToast('Rekap baru dibuat.');
        if (window.location.hash && window.location.hash !== '#/') {
          window.location.hash = '#/';
        }
        await render();
      }
    } catch (error) {
      submit.disabled = false;
      showError(error.message);
    }
  });
}

/* ------------------------------------------------------------ expense form */

function openExpenseForm(budgetId) {
  const { overlay, close } = showModal(`
    <div class="dialog-header">
      <div class="dialog-icon">${icon('receipt', 22)}</div>
      <div class="dialog-title">Tambah Pengeluaran</div>
    </div>
    <form class="form" novalidate>
      <div class="field">
        <label class="field-label" for="ef-name">Nama Pengeluaran</label>
        <input id="ef-name" class="input" type="text" placeholder="Cth: Membeli sembako" />
      </div>
      <div class="field">
        <label class="field-label" for="ef-amount">Nominal</label>
        <div class="input-wrap">
          <span class="input-prefix">Rp</span>
          <input id="ef-amount" class="input" type="text" inputmode="numeric" placeholder="Cth: 50.000" />
        </div>
      </div>
      <div class="field">
        <label class="field-label" for="ef-date">Tanggal</label>
        <input id="ef-date" class="input" type="date" value="${localIsoToday()}" />
      </div>
      <div class="form-error" role="alert"></div>
      <div class="dialog-actions">
        <button type="button" class="btn-ghost" data-close>Batal</button>
        <button type="submit" class="btn-primary">Simpan</button>
      </div>
    </form>
  `);

  const form = overlay.querySelector('form');
  const amountInput = overlay.querySelector('#ef-amount');
  const errorBox = overlay.querySelector('.form-error');
  const submit = form.querySelector('button[type="submit"]');

  amountInput.addEventListener('input', () => {
    const amount = parseCurrency(amountInput.value);
    amountInput.value = amount ? numberFormat.format(amount) : '';
  });
  overlay.querySelector('[data-close]').addEventListener('click', close);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = overlay.querySelector('#ef-name').value.trim();
    const amount = parseCurrency(amountInput.value);
    const date = overlay.querySelector('#ef-date').value;

    if (!name) {
      errorBox.textContent = 'Nama pengeluaran wajib diisi.';
      errorBox.classList.add('show');
      return;
    }
    if (amount <= 0) {
      errorBox.textContent = 'Nominal pengeluaran harus lebih dari 0.';
      errorBox.classList.add('show');
      return;
    }
    if (!date) {
      errorBox.textContent = 'Tanggal pengeluaran wajib diisi.';
      errorBox.classList.add('show');
      return;
    }

    submit.disabled = true;
    try {
      await api(`/api/budgets/${budgetId}/expenses`, {
        method: 'POST',
        body: JSON.stringify({ name, amount, date }),
      });
      close();
      showToast('Pengeluaran ditambahkan.');
      await render();
    } catch (error) {
      submit.disabled = false;
      errorBox.textContent = error.message;
      errorBox.classList.add('show');
    }
  });
}

/* ------------------------------------------------------------- income form */

function openIncomeForm(budgetId) {
  const { overlay, close } = showModal(`
    <div class="dialog-header">
      <div class="dialog-icon">${icon('payments', 22)}</div>
      <div class="dialog-title">Tambah Pemasukan</div>
    </div>
    <form class="form" novalidate>
      <div class="field">
        <label class="field-label" for="if-amount">Nominal Pemasukan</label>
        <div class="input-wrap">
          <span class="input-prefix">Rp</span>
          <input id="if-amount" class="input" type="text" inputmode="numeric" placeholder="Cth: 500.000" />
        </div>
      </div>
      <div class="form-error" role="alert"></div>
      <div class="dialog-actions">
        <button type="button" class="btn-ghost" data-close>Batal</button>
        <button type="submit" class="btn-primary">Simpan</button>
      </div>
    </form>
  `);

  const form = overlay.querySelector('form');
  const amountInput = overlay.querySelector('#if-amount');
  const errorBox = overlay.querySelector('.form-error');
  const submit = form.querySelector('button[type="submit"]');

  amountInput.addEventListener('input', () => {
    const amount = parseCurrency(amountInput.value);
    amountInput.value = amount ? numberFormat.format(amount) : '';
  });
  overlay.querySelector('[data-close]').addEventListener('click', close);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const amount = parseCurrency(amountInput.value);
    if (amount <= 0) {
      errorBox.textContent = 'Masukkan nominal pemasukan.';
      errorBox.classList.add('show');
      return;
    }

    submit.disabled = true;
    try {
      await api(`/api/budgets/${budgetId}/income`, {
        method: 'POST',
        body: JSON.stringify({ amount }),
      });
      close();
      showToast('Pemasukan ditambahkan.');
      await render();
    } catch (error) {
      submit.disabled = false;
      errorBox.textContent = error.message;
      errorBox.classList.add('show');
    }
  });
}

/* -------------------------------------------------------------- appearance */

function openAppearance() {
  const modeButtons = [
    { value: 'system', label: 'Sistem' },
    { value: 'light', label: 'Terang' },
    { value: 'dark', label: 'Gelap' },
  ]
    .map(
      (mode) =>
        `<button type="button" class="chip${state.settings.theme === mode.value ? ' selected' : ''}" data-mode="${mode.value}">${mode.label}</button>`,
    )
    .join('');

  const swatches = ACCENTS.map(
    (accent) =>
      `<button type="button" class="swatch${state.settings.accent === accent.value ? ' selected' : ''}" data-accent-value="${accent.value}" title="${accent.label}" aria-label="${accent.label}" style="background:${accent.color}"></button>`,
  ).join('');

  const { overlay, close } = showModal(
    `<div class="sheet-title">Tampilan</div>
     <div class="sheet-subtitle">Atur mode terang/gelap dan warna aksen aplikasi.</div>
     <div class="sheet-section">
       <div class="sheet-section-label">Mode</div>
       <div class="chips" data-mode-group>${modeButtons}</div>
     </div>
     <div class="sheet-section">
       <div class="sheet-section-label">Warna aksen</div>
       <div class="swatches" data-accent-group>${swatches}</div>
     </div>
     <div class="sheet-footer">
       <button type="button" class="btn-ghost" data-close>Selesai</button>
     </div>`,
    { variant: 'sheet' },
  );

  overlay.querySelector('[data-close]').addEventListener('click', close);

  overlay.querySelectorAll('[data-mode]').forEach((button) => {
    button.addEventListener('click', () => {
      state.settings.theme = button.dataset.mode;
      saveSettings();
      applyTheme();
      overlay
        .querySelectorAll('[data-mode]')
        .forEach((chip) =>
          chip.classList.toggle('selected', chip === button),
        );
    });
  });

  overlay.querySelectorAll('[data-accent-value]').forEach((button) => {
    button.addEventListener('click', () => {
      state.settings.accent = button.dataset.accentValue;
      saveSettings();
      applyTheme();
      overlay
        .querySelectorAll('[data-accent-value]')
        .forEach((swatch) =>
          swatch.classList.toggle('selected', swatch === button),
        );
    });
  });
}

/* ------------------------------------------------------------------- PDF */

async function downloadPdf(budget) {
  try {
    const response = await fetch(`/api/budgets/${budget.id}/pdf`);
    if (!response.ok) {
      let message = 'Gagal mengekspor PDF.';
      try {
        const payload = await response.json();
        if (payload?.error) message = payload.error;
      } catch {
        // Keep the fallback message.
      }
      throw new Error(message);
    }
    const blob = await response.blob();
    const fileName = `${sanitizeName(
      `rekap-${budget.title}-${localIsoToday()}`,
      'rekap-my-pocket',
    )}.pdf`;
    triggerDownload(blob, fileName);
    showToast('PDF berhasil diunduh.');
  } catch (error) {
    showToast(`Gagal mengekspor PDF: ${error.message}`, { error: true });
  }
}

/* ---------------------------------------------------------------- backup */

function openExportDialog() {
  const defaultName = `rekap-mypocket-${localIsoToday()}`;
  const { overlay, close } = showModal(`
    <div class="dialog-header">
      <div class="dialog-icon">${icon('upload', 22)}</div>
      <div class="dialog-title">Ekspor Data Rekap</div>
    </div>
    <p class="dialog-text">File JSON berisi seluruh rekap dan pengeluaran akan diunduh ke perangkat ini.</p>
    <form class="form" style="margin-top:16px" novalidate>
      <div class="field">
        <label class="field-label" for="ex-name">Nama file</label>
        <input id="ex-name" class="input" type="text" value="${escapeAttr(defaultName)}" />
        <span class="field-hint">Disimpan sebagai .json</span>
      </div>
      <div class="form-error" role="alert"></div>
      <div class="dialog-actions">
        <button type="button" class="btn-ghost" data-close>Batal</button>
        <button type="submit" class="btn-primary">Simpan</button>
      </div>
    </form>
  `);

  overlay.querySelector('[data-close]').addEventListener('click', close);
  const form = overlay.querySelector('form');
  const submit = form.querySelector('button[type="submit"]');
  const errorBox = overlay.querySelector('.form-error');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    const name = sanitizeName(
      overlay.querySelector('#ex-name').value,
      defaultName,
    );
    submit.disabled = true;
    try {
      const response = await fetch('/api/backup');
      if (!response.ok) throw new Error('Gagal mengekspor data.');
      const blob = await response.blob();
      triggerDownload(blob, `${name}.json`);
      close();
      showToast('Rekap diekspor.');
    } catch (error) {
      submit.disabled = false;
      errorBox.textContent = error.message;
      errorBox.classList.add('show');
    }
  });
}

function openImportPicker() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.style.display = 'none';
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    input.remove();
    if (!file) return;
    await handleImportFile(file);
  });
  document.body.appendChild(input);
  input.click();
}

async function handleImportFile(file) {
  let data;
  try {
    const text = await file.text();
    data = JSON.parse(text);
  } catch {
    showToast('Gagal membaca file: File bukan JSON yang valid.', {
      error: true,
    });
    return;
  }

  let preview;
  try {
    preview = await api('/api/backup/inspect', {
      method: 'POST',
      body: JSON.stringify({ data }),
    });
  } catch (error) {
    showToast(`Gagal membaca file: ${error.message}`, { error: true });
    return;
  }

  let strategy = 'skip';
  const useBackupIncomeFor = [];

  if (preview.conflicts.length > 0) {
    const chosen = await showConflictDialog(preview);
    if (!chosen) return;
    strategy = chosen;

    if (strategy === 'merge') {
      for (const conflict of preview.conflicts) {
        const choice = await showIncomeChoiceDialog(conflict);
        if (!choice) return;
        if (choice === 'backup') useBackupIncomeFor.push(conflict.key);
      }
    }
  } else {
    const confirmed = await confirmDialog({
      title: 'Impor rekap?',
      message: `${preview.totalBudgets} rekap dari file akan ditambahkan ke data saat ini. Rekap hasil impor menjadi arsip, kecuali belum ada rekap aktif sama sekali.`,
      confirmLabel: 'Impor',
      danger: false,
    });
    if (!confirmed) return;
  }

  try {
    const summary = await api('/api/backup/import', {
      method: 'POST',
      body: JSON.stringify({ data, strategy, useBackupIncomeFor }),
    });
    showToast(importSummaryMessage(summary));
    await render();
  } catch (error) {
    showToast(`Gagal mengimpor: ${error.message}`, { error: true });
  }
}

function conflictLabel(conflict) {
  const range = dateRange(conflict.startDate, conflict.endDate);
  const title = String(conflict.title ?? '').trim();
  if (!title || title === range) return range;
  return `${title} (${range})`;
}

function showConflictDialog(preview) {
  const shown = preview.conflicts.slice(0, 3);
  const remaining = preview.conflicts.length - shown.length;
  const list = shown
    .map((conflict) => `<p>• ${escapeHtml(conflictLabel(conflict))}</p>`)
    .join('');
  const more =
    remaining > 0
      ? `<p style="color:var(--on-surface-variant)">dan ${remaining} rekap lainnya</p>`
      : '';

  return modalChoice(`
    <div class="dialog-header">
      <div class="dialog-icon">${icon('warning', 22)}</div>
      <div class="dialog-title">Rekap bentrok ditemukan</div>
    </div>
    <p class="dialog-text">${preview.conflicts.length} rekap di file sudah ada di aplikasi dengan judul dan periode yang sama, tetapi isinya bisa berbeda.</p>
    <div class="conflict-list">${list}${more}</div>
    <div class="choice-list">
      <button type="button" class="choice tone-tertiary" data-choice="skip">
        <span class="choice-icon">${icon('skip', 22)}</span>
        <span class="choice-text">
          <span class="choice-title">Lewati</span>
          <span class="choice-subtitle">Pertahankan data aplikasi, abaikan rekap dari file.</span>
        </span>
      </button>
      <button type="button" class="choice tone-primary" data-choice="merge">
        <span class="choice-icon">${icon('merge', 22)}</span>
        <span class="choice-text">
          <span class="choice-title">Gabungkan</span>
          <span class="choice-subtitle">Tambahkan pengeluaran yang belum ada; data lokal tetap.</span>
        </span>
      </button>
      <button type="button" class="choice tone-error" data-choice="replace">
        <span class="choice-icon">${icon('swap', 22)}</span>
        <span class="choice-text">
          <span class="choice-title">Ganti</span>
          <span class="choice-subtitle">Hapus pengeluaran lokal rekap ini, lalu pakai data file.</span>
        </span>
      </button>
    </div>
    <div class="dialog-actions">
      <button type="button" class="btn-ghost" data-close>Batal</button>
    </div>
  `);
}

function showIncomeChoiceDialog(conflict) {
  const range = dateRange(conflict.startDate, conflict.endDate);
  const title = String(conflict.title ?? '').trim();
  const showTitle = title && title !== range;

  return modalChoice(`
    <div class="dialog-header">
      <div class="dialog-icon secondary">${icon('sync', 22)}</div>
      <div class="dialog-title">Pemasukan rekap bentrok</div>
    </div>
    ${showTitle ? `<p style="font-weight:700">${escapeHtml(title)}</p>` : ''}
    <p class="dialog-text" style="font-size:12.5px">${escapeHtml(range)}</p>
    <p class="dialog-text" style="margin-top:10px">Rekap ini akan digabungkan. Pilih nilai pemasukan yang dipakai:</p>
    <div class="choice-list">
      <button type="button" class="choice tone-primary" data-choice="local">
        <span class="choice-icon">${icon('smartphone', 22)}</span>
        <span class="choice-text">
          <span class="choice-title">Pertahankan lokal</span>
          <span class="choice-subtitle">${rupiah(conflict.localIncome)}</span>
        </span>
      </button>
      <button type="button" class="choice tone-secondary" data-choice="backup">
        <span class="choice-icon">${icon('download', 22)}</span>
        <span class="choice-text">
          <span class="choice-title">Pakai dari backup</span>
          <span class="choice-subtitle">${rupiah(conflict.backupIncome)}</span>
        </span>
      </button>
    </div>
    <div class="dialog-actions">
      <button type="button" class="btn-ghost" data-close>Batal</button>
    </div>
  `);
}

function importSummaryMessage(summary) {
  const parts = [];
  if (summary.imported > 0) parts.push(`${summary.imported} rekap baru`);
  if (summary.merged > 0) parts.push(`${summary.merged} rekap digabung`);
  if (summary.replaced > 0) parts.push(`${summary.replaced} rekap diganti`);
  if (summary.skipped > 0) parts.push(`${summary.skipped} rekap dilewati`);
  parts.push(`${summary.expenses} pengeluaran ditambahkan`);
  return `Impor selesai: ${parts.join(', ')}.`;
}

/* ------------------------------------------------------------------ boot */

function currentRoute() {
  const hash = window.location.hash.replace(/^#/, '');
  const match = /^\/budget\/(\d+)$/.exec(hash);
  if (match) return { name: 'detail', id: Number(match[1]) };
  return { name: 'list' };
}

async function render() {
  const token = ++renderToken;
  if (window.location.hash !== lastHash) {
    lastHash = window.location.hash;
    window.scrollTo({ top: 0 });
  }
  const route = currentRoute();
  if (route.name === 'detail') {
    await renderDetail(route.id, token);
  } else {
    await renderList(token);
  }
}

document.addEventListener('click', (event) => {
  document.querySelectorAll('details.menu[open]').forEach((menu) => {
    if (!menu.contains(event.target)) menu.open = false;
  });
});

window.addEventListener('hashchange', render);

applyTheme();
render();
