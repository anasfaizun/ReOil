import { apiRequest, escapeHtml, showToast } from './api.js';
import { ErrorState } from './components/ui.js';
import { renderAuthView, renderPendingAccountView } from './views/auth.js';
import { RESIDENT_NAV, renderResidentView } from './views/resident.js';
import { ADMIN_NAV, renderAdminView } from './views/admin.js';
import { FACTORY_NAV, renderFactoryView } from './views/factory.js';

const ICONS = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1z"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
  wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3v4a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V5"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
};

const ROLE_LABELS = {
  resident: 'Warga',
  admin: 'Admin Aplikasi',
  factory: 'Pabrik / Pengusaha',
};

const appEl = document.getElementById('app');
let currentTab = null;

async function logout() {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
  } catch {
    // Tetap bersihkan tampilan lokal
  }
  currentTab = null;
  showToast('Anda telah keluar dari akun.');
  loadApp();
}

function renderNavButtons(items, activeId) {
  return items
    .map(
      (item) => `
      <button
        type="button"
        class="nav-item"
        data-tab="${escapeHtml(item.id)}"
        ${item.id === activeId ? 'aria-current="page"' : ''}
      >
        ${ICONS[item.icon] || ''}
        <span>${escapeHtml(item.label)}</span>
      </button>
    `
    )
    .join('');
}

async function loadApp() {
  try {
    const data = await apiRequest('/api/dashboard');
    const { user } = data;

    if (user.role === 'resident' && user.account_status !== 'active') {
      renderPendingAccountView(appEl, data, { onRefresh: loadApp, onLogout: logout });
      return;
    }

    const navItems =
      user.role === 'resident'
        ? RESIDENT_NAV
        : user.role === 'admin'
          ? ADMIN_NAV
          : FACTORY_NAV;

    if (!currentTab || !navItems.some((item) => item.id === currentTab)) {
      currentTab = navItems[0].id;
    }

    const drawShell = () => {
      appEl.innerHTML = `
        <div class="app-shell">
          <div id="offline-banner" class="offline-banner" ${navigator.onLine ? 'hidden' : ''}>
            Koneksi terputus. Perubahan tidak akan disimpan sampai koneksi kembali.
          </div>
          <header class="app-header">
            <div class="app-header-inner">
              <div class="brand">
                <span class="brand-mark" aria-hidden="true">R</span>
                <span>ReOil</span>
              </div>
              <div class="header-user">
                <span class="role-pill">${escapeHtml(ROLE_LABELS[user.role] || user.role)}</span>
                <span>${escapeHtml(user.full_name)}</span>
              </div>
            </div>
          </header>

          <div class="app-shell-desktop">
            <nav class="desktop-nav" aria-label="Navigasi utama">
              ${renderNavButtons(navItems, currentTab)}
            </nav>
            <main class="app-body" id="main-content"></main>
          </div>

          <nav class="bottom-nav" aria-label="Navigasi bawah">
            ${renderNavButtons(navItems, currentTab)}
          </nav>
        </div>
      `;

      const mainEl = appEl.querySelector('#main-content');
      const switchTab = (nextTab) => {
        currentTab = nextTab;
        drawShell();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };

      appEl.querySelectorAll('[data-tab]').forEach((btn) => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
      });

      const ctx = { reload: loadApp, logout, switchTab };
      if (user.role === 'resident') {
        renderResidentView(mainEl, data, currentTab, ctx);
      } else if (user.role === 'admin') {
        renderAdminView(mainEl, data, currentTab, ctx);
      } else if (user.role === 'factory') {
        renderFactoryView(mainEl, data, currentTab, ctx);
      }
    };

    drawShell();
  } catch (err) {
    if (err.status === 401) {
      renderAuthView(appEl, { onAuthSuccess: loadApp });
      return;
    }
    appEl.innerHTML = `<main class="app-body">${ErrorState({ message: err.message })}</main>`;
    appEl.querySelector('#btn-retry')?.addEventListener('click', loadApp);
  }
}

window.addEventListener('online', () => {
  const banner = document.getElementById('offline-banner');
  if (banner) banner.hidden = true;
});

window.addEventListener('offline', () => {
  const banner = document.getElementById('offline-banner');
  if (banner) banner.hidden = false;
});

loadApp();
