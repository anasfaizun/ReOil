import { apiRequest, escapeHtml, showToast } from '../api.js';
import { StatusBadge } from '../components/ui.js';

export function renderAuthView(container, { onAuthSuccess }) {
  let mode = 'login';

  const draw = () => {
    container.innerHTML = `
      <main class="auth-wrapper">
        <div class="auth-card card">
          <div class="brand" style="margin-bottom: 0.5rem;">
            <span class="brand-mark" aria-hidden="true">R</span>
            <span>ReOil</span>
          </div>
          <p class="page-subtitle" style="margin-bottom: 1.25rem;">
            Sistem Pengelolaan Pengumpulan &amp; Penyaluran Minyak Jelantah Rumah Tangga
          </p>

          ${mode === 'login' ? `
            <form id="login-form" novalidate>
              <div class="form-group">
                <label class="form-label" for="login-phone">Nomor HP</label>
                <input id="login-phone" name="phone_number" type="tel" class="input" autocomplete="tel" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="login-pass">PIN / Password</label>
                <input id="login-pass" name="password" type="password" class="input" autocomplete="current-password" required />
              </div>
              <p id="auth-error" class="form-error" style="margin-bottom: 0.75rem;" hidden></p>
              <button type="submit" class="btn btn-primary btn-full" id="btn-login">Masuk</button>
            </form>

            <div class="card card-highlight" style="margin-top: 1.25rem; padding: 0.85rem;">
              <p class="form-hint" style="margin-bottom: 0.5rem; font-weight: 600;">Akun Simulasi Uji Coba (PIN: 123456):</p>
              <div class="row-actions" style="margin-top: 0;">
                <button type="button" class="btn btn-secondary" data-demo-phone="081200000003">Warga (Budi)</button>
                <button type="button" class="btn btn-secondary" data-demo-phone="081200000001">Admin (Ibu Sari)</button>
                <button type="button" class="btn btn-secondary" data-demo-phone="081200000002">Pabrik</button>
              </div>
            </div>

            <p style="margin: 1.25rem 0 0; text-align: center;">
              Warga baru?
              <button type="button" id="go-register" style="background:none;border:0;color:var(--color-primary);font-weight:700;cursor:pointer;text-decoration:underline;">
                Daftar Akun Warga
              </button>
            </p>
          ` : `
            <form id="register-form" novalidate>
              <div class="alert alert-info" style="margin-bottom: 1rem;">
                Pendaftaran publik khusus untuk <strong>Warga Rumah Tangga</strong>. Akun akan aktif setelah divalidasi domisili oleh Admin.
              </div>
              <div class="form-group">
                <label class="form-label" for="reg-name">Nama Lengkap</label>
                <input id="reg-name" name="full_name" type="text" class="input" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="reg-phone">Nomor HP Aktif</label>
                <input id="reg-phone" name="phone_number" type="tel" class="input" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="reg-pass">Buat PIN / Password (min. 4 karakter)</label>
                <input id="reg-pass" name="password" type="password" class="input" minlength="4" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="reg-addr">Alamat Rumah Lengkap (Blok/No. Rumah/RT)</label>
                <input id="reg-addr" name="house_address" type="text" class="input" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="reg-kk">Nama Kepala Keluarga (Opsional)</label>
                <input id="reg-kk" name="head_of_family_name" type="text" class="input" />
              </div>
              <p id="auth-error" class="form-error" style="margin-bottom: 0.75rem;" hidden></p>
              <button type="submit" class="btn btn-primary btn-full" id="btn-register">Daftar Sekarang</button>
            </form>

            <p style="margin: 1.25rem 0 0; text-align: center;">
              Sudah punya akun?
              <button type="button" id="go-login" style="background:none;border:0;color:var(--color-primary);font-weight:700;cursor:pointer;text-decoration:underline;">
                Masuk di sini
              </button>
            </p>
          `}
        </div>
      </main>
    `;

    const errEl = container.querySelector('#auth-error');
    const showErr = (msg) => {
      errEl.textContent = msg;
      errEl.hidden = false;
    };

    if (mode === 'login') {
      container.querySelectorAll('[data-demo-phone]').forEach((btn) => {
        btn.addEventListener('click', () => {
          container.querySelector('#login-phone').value = btn.dataset.demoPhone;
          container.querySelector('#login-pass').value = '123456';
        });
      });

      container.querySelector('#go-register').addEventListener('click', () => {
        mode = 'register';
        draw();
      });

      container.querySelector('#login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = container.querySelector('#btn-login');
        btn.disabled = true;
        btn.textContent = 'Memeriksa...';
        try {
          const form = new FormData(e.currentTarget);
          await apiRequest('/api/auth/login', {
            method: 'POST',
            body: Object.fromEntries(form.entries()),
            dedupeKey: 'login',
          });
          onAuthSuccess();
        } catch (err) {
          showErr(err.message);
          btn.disabled = false;
          btn.textContent = 'Masuk';
        }
      });
    } else {
      container.querySelector('#go-login').addEventListener('click', () => {
        mode = 'login';
        draw();
      });

      container.querySelector('#register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = container.querySelector('#btn-register');
        btn.disabled = true;
        btn.textContent = 'Mendaftarkan...';
        try {
          const form = new FormData(e.currentTarget);
          await apiRequest('/api/auth/register', {
            method: 'POST',
            body: Object.fromEntries(form.entries()),
            dedupeKey: 'register',
          });
          showToast('Pendaftaran berhasil. Menunggu persetujuan Admin.');
          onAuthSuccess();
        } catch (err) {
          showErr(err.message);
          btn.disabled = false;
          btn.textContent = 'Daftar Sekarang';
        }
      });
    }
  };

  draw();
}

export function renderPendingAccountView(container, data, { onRefresh, onLogout }) {
  const { user, profile, area } = data;
  const isRejected = user.account_status === 'inactive';

  container.innerHTML = `
    <main class="auth-wrapper">
      <section class="auth-card card">
        <div class="row-between" style="margin-bottom: 1rem;">
          <strong style="font-size: var(--text-lg);">Status Akun Warga</strong>
          ${StatusBadge(user.account_status)}
        </div>
        ${isRejected ? `
          <div class="alert alert-danger" style="margin-bottom: 1rem;">
            Akun Anda saat ini berstatus <strong>Tidak Aktif / Ditolak</strong>. Silakan hubungi Admin Pos (${escapeHtml(area?.collection_address || '-')}) untuk informasi lebih lanjut.
          </div>
        ` : `
          <div class="alert alert-warning" style="margin-bottom: 1rem;">
            Pendaftaran Anda sedang menunggu validasi domisili RT oleh Admin Aplikasi. Anda belum dapat mengajukan setoran sebelum akun diaktifkan.
          </div>
        `}
        <dl class="meta-list">
          <div class="meta-row"><dt>Nama</dt><dd>${escapeHtml(user.full_name)}</dd></div>
          <div class="meta-row"><dt>Nomor HP</dt><dd>${escapeHtml(user.phone_number || '-')}</dd></div>
          <div class="meta-row"><dt>Alamat</dt><dd>${escapeHtml(profile?.house_address || '-')}</dd></div>
        </dl>
        <div class="row-actions" style="margin-top: 1.25rem;">
          <button type="button" class="btn btn-primary" id="btn-refresh-status">Periksa Status</button>
          <button type="button" class="btn btn-secondary" id="btn-logout-pending">Keluar</button>
        </div>
      </section>
    </main>
  `;

  container.querySelector('#btn-refresh-status').addEventListener('click', onRefresh);
  container.querySelector('#btn-logout-pending').addEventListener('click', onLogout);
}
