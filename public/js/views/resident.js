import { apiRequest, escapeHtml, formatDateTime, formatLiter, formatRupiah, showToast } from '../api.js';
import {
  BalanceCard,
  ConfirmDialog,
  DepositForm,
  EmptyState,
  StatusBadge,
} from '../components/ui.js';

export const RESIDENT_NAV = [
  { id: 'beranda', label: 'Beranda', icon: 'home' },
  { id: 'riwayat', label: 'Riwayat Setor', icon: 'list' },
  { id: 'tarik', label: 'Tarik Saldo', icon: 'wallet' },
  { id: 'profil', label: 'Profil & Panduan', icon: 'user' },
];

export function renderResidentView(container, data, activeTab, { reload, logout }) {
  const { user, profile, area, balances, requests, deposits, withdrawals } = data;
  const activeRequests = requests.filter((r) => r.status === 'submitted');

  if (activeTab === 'beranda') {
    container.innerHTML = `
      <h1 class="page-title">Halo, ${escapeHtml(user.full_name)}</h1>
      <p class="page-subtitle">${escapeHtml(area.area_name)}</p>

      <div class="grid-2" style="margin-bottom: 1rem;">
        ${BalanceCard({
          title: 'Saldo Siap Cair',
          amountIdr: balances.available_balance_idr,
          note: 'Sudah lunas dari Pabrik dan siap dicairkan.',
          variant: 'ready',
        })}
        ${BalanceCard({
          title: 'Saldo Tertunda',
          amountIdr: balances.pending_balance_idr,
          note: 'Perkiraan sementara — nilai final mengikuti pelunasan aktual dari Pabrik.',
          variant: 'pending',
        })}
      </div>

      ${activeRequests.length > 0 ? `
        <h2 class="section-title">Setoran Menunggu Admin</h2>
        <div class="stack">
          ${activeRequests.map((r) => `
            <article class="card">
              <div class="row-between">
                <div>
                  <strong>Perkiraan ${escapeHtml(formatLiter(r.estimated_liter))}</strong>
                  <p class="form-hint">${r.method === 'pickup' ? 'Minta Dijemput' : 'Antar Sendiri'} • ${escapeHtml(r.preferred_date)}</p>
                </div>
                ${StatusBadge(r.status)}
              </div>
              <div class="row-actions">
                <button type="button" class="btn btn-outline-danger" data-cancel-req="${escapeHtml(r.id)}">
                  Batalkan Pengajuan
                </button>
              </div>
            </article>
          `).join('')}
        </div>
      ` : ''}

      <h2 class="section-title">Setor Minyak Jelantah</h2>
      ${DepositForm({
        minLiter: area.min_deposit_liter,
        referencePrice: area.reference_price_idr,
        residentSharePct: area.resident_share_pct,
      })}
    `;

    const form = container.querySelector('#deposit-form');
    const literInput = container.querySelector('#dep-liter');
    const errEl = container.querySelector('#dep-liter-err');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.hidden = true;
      const val = Number(literInput.value);
      if (!Number.isFinite(val) || val < area.min_deposit_liter) {
        errEl.textContent = `Setoran minimal ${area.min_deposit_liter} liter. Silakan kumpulkan minyak hingga jumlahnya mencukupi.`;
        errEl.hidden = false;
        literInput.focus();
        return;
      }

      const ok = await ConfirmDialog({
        title: 'Kirim Pengajuan Setoran?',
        message: `Perkiraan ${formatLiter(val)} akan diajukan ke Admin. Volume final ditentukan dari pengukuran aktual saat serah terima.`,
        confirmLabel: 'Ya, Kirim Pengajuan',
      });
      if (!ok) return;

      const btn = container.querySelector('#btn-submit-deposit');
      btn.disabled = true;
      btn.textContent = 'Mengirim...';
      try {
        const fd = new FormData(form);
        await apiRequest('/api/deposits/request', {
          method: 'POST',
          body: Object.fromEntries(fd.entries()),
          dedupeKey: 'submit-deposit',
        });
        showToast('Pengajuan setoran berhasil dikirim ke Admin.');
        await reload();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.hidden = false;
        btn.disabled = false;
        btn.textContent = 'Kirim Pengajuan Setoran';
      }
    });

    container.querySelectorAll('[data-cancel-req]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ok = await ConfirmDialog({
          title: 'Batalkan Pengajuan?',
          message: 'Pengajuan setoran ini akan dibatalkan.',
          confirmLabel: 'Ya, Batalkan',
          danger: true,
        });
        if (!ok) return;
        btn.disabled = true;
        try {
          await apiRequest(`/api/deposits/request/${btn.dataset.cancelReq}/cancel`, {
            method: 'POST',
            dedupeKey: `cancel-${btn.dataset.cancelReq}`,
          });
          showToast('Pengajuan setoran dibatalkan.');
          await reload();
        } catch (err) {
          showToast(err.message, 'danger');
          btn.disabled = false;
        }
      });
    });
    return;
  }

  if (activeTab === 'riwayat') {
    const reqMap = new Map(requests.map((r) => [r.id, r]));
    container.innerHTML = `
      <h1 class="page-title">Riwayat Setor</h1>
      <p class="page-subtitle">Daftar pengajuan dan hasil uji kelayakan minyak jelantah Anda.</p>

      ${deposits.length === 0 && requests.length === 0 ? EmptyState({
        title: 'Belum ada riwayat setoran',
        description: 'Kumpulkan minyak jelantah minimal 5 liter lalu ajukan setoran dari menu Beranda.',
      }) : `
        <div class="stack">
          ${deposits.map((d) => {
            const req = reqMap.get(d.request_id);
            return `
              <article class="card">
                <div class="row-between">
                  <div>
                    <strong>${d.qc_passed ? escapeHtml(formatLiter(d.actual_liter)) : 'Setoran Ditolak'}</strong>
                    <p class="form-hint">${escapeHtml(formatDateTime(d.created_at))}</p>
                  </div>
                  ${StatusBadge(d.qc_passed ? 'approved' : 'rejected')}
                </div>
                <dl class="meta-list">
                  ${req ? `<div class="meta-row"><dt>Perkiraan Awal</dt><dd>${escapeHtml(formatLiter(req.estimated_liter))}</dd></div>` : ''}
                  ${d.qc_passed ? `<div class="meta-row"><dt>Volume Aktual Admin</dt><dd>${escapeHtml(formatLiter(d.actual_liter))}</dd></div>` : ''}
                  <div class="meta-row"><dt>Paket Angkut</dt><dd>${escapeHtml(d.batch_code || 'Menunggu paket di drum')}</dd></div>
                </dl>
                ${!d.qc_passed && d.rejection_reason ? `
                  <div class="alert alert-danger" style="margin-top: 0.75rem;">
                    <strong>Alasan Penolakan:</strong> ${escapeHtml(d.rejection_reason)}
                  </div>
                ` : ''}
              </article>
            `;
          }).join('')}
        </div>
      `}
    `;
    return;
  }

  if (activeTab === 'tarik') {
    container.innerHTML = `
      <h1 class="page-title">Tarik Saldo</h1>
      <p class="page-subtitle">Ajukan pencairan dari Saldo Siap Cair Anda.</p>

      ${BalanceCard({
        title: 'Saldo Siap Cair',
        amountIdr: balances.available_balance_idr,
        note: 'Saldo Tertunda tidak dapat dicairkan sebelum Pabrik melunasi pembayaran.',
        variant: 'ready',
      })}

      <form id="withdraw-form" class="card" style="margin-top: 1rem;" novalidate>
        <h3 style="margin: 0 0 0.75rem;">Ajukan Pencairan Saldo</h3>
        <div class="form-group">
          <label class="form-label" for="wd-amount">Nominal Pencairan (Rupiah)</label>
          <input
            id="wd-amount"
            name="amount_idr"
            type="number"
            min="1000"
            step="500"
            max="${balances.available_balance_idr}"
            value="${balances.available_balance_idr > 0 ? balances.available_balance_idr : ''}"
            class="input"
            required
          />
          <p class="form-hint">Maksimal ${escapeHtml(formatRupiah(balances.available_balance_idr))}</p>
        </div>

        <fieldset class="form-group" style="border: 0; padding: 0; margin-inline: 0;">
          <legend class="form-label" style="margin-bottom: 0.5rem;">Metode Pencairan</legend>
          <div class="choice-grid">
            <label class="choice-card">
              <input type="radio" name="method" value="cash" checked />
              <div><strong>Tunai di Pos Admin</strong><p class="form-hint">Dengan tanda tangan bukti terima.</p></div>
            </label>
            <label class="choice-card">
              <input type="radio" name="method" value="transfer" />
              <div><strong>Transfer</strong><p class="form-hint">Diproses Admin ke rekening/dompet Anda.</p></div>
            </label>
          </div>
        </fieldset>

        <p id="wd-error" class="form-error" style="margin-bottom: 0.75rem;" hidden></p>
        <button type="submit" class="btn btn-primary btn-full" id="btn-submit-wd" ${balances.available_balance_idr <= 0 ? 'disabled' : ''}>
          Ajukan Pencairan
        </button>
      </form>

      <h2 class="section-title">Riwayat Pencairan</h2>
      ${withdrawals.length === 0 ? EmptyState({
        title: 'Belum ada riwayat pencairan',
        description: 'Pengajuan pencairan saldo Anda akan muncul di sini.',
      }) : `
        <div class="stack">
          ${withdrawals.map((w) => `
            <article class="card">
              <div class="row-between">
                <div>
                  <strong>${escapeHtml(formatRupiah(w.amount_idr))}</strong>
                  <p class="form-hint">${w.method === 'cash' ? 'Tunai' : 'Transfer'} • ${escapeHtml(formatDateTime(w.created_at))}</p>
                </div>
                ${StatusBadge(w.status)}
              </div>
              ${w.rejection_reason ? `<p class="form-error" style="margin-top:0.5rem;">Alasan: ${escapeHtml(w.rejection_reason)}</p>` : ''}
              ${w.proof_signature_or_photo_url ? `<img src="${escapeHtml(w.proof_signature_or_photo_url)}" class="proof-thumb" alt="Bukti pencairan" />` : ''}
            </article>
          `).join('')}
        </div>
      `}
    `;

    const form = container.querySelector('#withdraw-form');
    const errEl = container.querySelector('#wd-error');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.hidden = true;
      const btn = container.querySelector('#btn-submit-wd');
      btn.disabled = true;
      btn.textContent = 'Mengajukan...';
      try {
        const fd = new FormData(form);
        await apiRequest('/api/withdrawals', {
          method: 'POST',
          body: Object.fromEntries(fd.entries()),
          dedupeKey: 'submit-withdrawal',
        });
        showToast('Pengajuan pencairan dikirim ke Admin.');
        await reload();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.hidden = false;
        btn.disabled = false;
        btn.textContent = 'Ajukan Pencairan';
      }
    });
    return;
  }

  // Tab: profil
  container.innerHTML = `
    <h1 class="page-title">Profil &amp; Panduan</h1>
    <p class="page-subtitle">Informasi akun dan syarat minyak jelantah layak setor.</p>

    <article class="card">
      <div class="row-between" style="margin-bottom: 0.5rem;">
        <strong>Data Warga</strong>
        ${StatusBadge(user.account_status)}
      </div>
      <dl class="meta-list">
        <div class="meta-row"><dt>Nama Lengkap</dt><dd>${escapeHtml(user.full_name)}</dd></div>
        <div class="meta-row"><dt>Nomor HP</dt><dd>${escapeHtml(user.phone_number || '-')}</dd></div>
        <div class="meta-row"><dt>Alamat Rumah</dt><dd>${escapeHtml(profile?.house_address || '-')}</dd></div>
        <div class="meta-row"><dt>Wilayah RT</dt><dd>${escapeHtml(area.area_name)}</dd></div>
        <div class="meta-row"><dt>Titik Kumpul Admin</dt><dd>${escapeHtml(area.collection_address)}</dd></div>
      </dl>
    </article>

    <article class="card" style="margin-top: 1rem;">
      <h3 style="margin: 0 0 0.5rem;">Panduan Wadah Bening &amp; Syarat Minyak Layak</h3>
      <ul style="margin: 0; padding-left: 1.25rem; display: grid; gap: 0.4rem;">
        <li>Gunakan jerigen atau botol plastik <strong>bening/transparan</strong> (minimal total <strong>5 liter</strong>).</li>
        <li><strong>Bebas lapisan air:</strong> tidak tercampur air atau cairan mengendap di dasar wadah.</li>
        <li><strong>Bau wajar:</strong> aroma khas bekas penggorengan, bukan oli mesin, bensin, minyak tanah, atau sabun.</li>
        <li><strong>Tersaring ampas:</strong> sudah disaring dari remahan tepung, sambal, atau kerak gosong.</li>
        <li><strong>Warna wajar:</strong> kuning keruh hingga cokelat tua/kehitaman, bukan putih pekat seperti santan/air cucian beras.</li>
      </ul>
    </article>

    <button type="button" class="btn btn-outline-danger btn-full" id="btn-logout-resident" style="margin-top: 1rem;">
      Keluar Akun
    </button>
  `;
  container.querySelector('#btn-logout-resident').addEventListener('click', logout);
}
