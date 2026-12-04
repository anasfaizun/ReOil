import {
  apiRequest,
  escapeHtml,
  formatDateTime,
  formatLiter,
  formatRupiah,
  readImageAsDataUrl,
  showToast,
} from '../api.js';
import {
  ConfirmDialog,
  EmptyState,
  MetricCard,
  PaymentProofUpload,
  QcChecklist,
  ShipmentBatchCard,
  StatusBadge,
  VolumeInput,
  initSignaturePad,
} from '../components/ui.js';

export const ADMIN_NAV = [
  { id: 'ringkasan', label: 'Ringkasan', icon: 'home' },
  { id: 'qc', label: 'QC & Catat Setor', icon: 'check' },
  { id: 'kirim', label: 'Kirim ke Pabrik', icon: 'truck' },
  { id: 'warga', label: 'Warga & Pencairan', icon: 'users' },
];

export function renderAdminView(container, data, activeTab, { reload, logout, switchTab }) {
  const {
    area,
    drum_stock_liter,
    total_admin_margin_idr,
    residents,
    requests,
    batches,
    withdrawals,
  } = data;

  const pendingRequests = requests.filter((r) => r.status === 'submitted');
  const pendingResidents = residents.filter((r) => r.account_status === 'pending');
  const pendingWithdrawals = withdrawals.filter((w) => w.status === 'requested');
  const activeResidents = residents.filter((r) => r.account_status === 'active');
  const progressPct = Math.min(100, Math.round((drum_stock_liter / (area.target_batch_liter || 50)) * 100));

  if (activeTab === 'ringkasan') {
    container.innerHTML = `
      <div class="row-between">
        <div>
          <h1 class="page-title">Ringkasan Admin</h1>
          <p class="page-subtitle">${escapeHtml(area.area_name)}</p>
        </div>
        <button type="button" class="btn btn-secondary" id="btn-logout-admin">Keluar</button>
      </div>

      <article class="card card-highlight" style="margin-bottom: 1rem;">
        <div class="row-between">
          <p class="metric-label">Stok Minyak Layak di Drum Saat Ini</p>
          <span class="badge badge-info">${progressPct}% dari target</span>
        </div>
        <p class="metric-value">${escapeHtml(formatLiter(drum_stock_liter))}</p>
        <div class="progress-track" role="progressbar" aria-valuenow="${progressPct}" aria-valuemin="0" aria-valuemax="100">
          <div class="progress-fill" style="width: ${progressPct}%;"></div>
        </div>
        <p class="metric-note">
          Target angkut pabrik: ${escapeHtml(formatLiter(area.target_batch_liter))} (acuan 50–100 liter).
        </p>
      </article>

      <div class="grid-3">
        ${MetricCard({
          label: 'Antrean QC Setoran',
          value: `${pendingRequests.length} pengajuan`,
          note: 'Menunggu pemeriksaan fisik & timbang.',
        })}
        ${MetricCard({
          label: 'Validasi Warga & Pencairan',
          value: `${pendingResidents.length + pendingWithdrawals.length} tugas`,
          note: `${pendingResidents.length} warga baru, ${pendingWithdrawals.length} pencairan.`,
        })}
        ${MetricCard({
          label: 'Total Margin Operasional',
          value: formatRupiah(total_admin_margin_idr),
          note: `Porsi margin ${area.admin_margin_pct}% dari pelunasan Pabrik.`,
        })}
      </div>

      <div class="row-actions" style="margin-top: 1.25rem;">
        <button type="button" class="btn btn-primary" id="shortcut-qc">Periksa Antrean QC</button>
        <button type="button" class="btn btn-secondary" id="shortcut-kirim">Kelola Paket Angkut</button>
        <button type="button" class="btn btn-secondary" id="shortcut-warga">Warga &amp; Pencairan</button>
      </div>
    `;

    container.querySelector('#btn-logout-admin').addEventListener('click', logout);
    container.querySelector('#shortcut-qc').addEventListener('click', () => switchTab('qc'));
    container.querySelector('#shortcut-kirim').addEventListener('click', () => switchTab('kirim'));
    container.querySelector('#shortcut-warga').addEventListener('click', () => switchTab('warga'));
    return;
  }

  if (activeTab === 'qc') {
    container.innerHTML = `
      <h1 class="page-title">QC &amp; Catat Setor</h1>
      <p class="page-subtitle">Periksa 4 langkah kelayakan minyak dan catat volume aktual atau setoran titipan warga tanpa HP.</p>

      <h2 class="section-title">Antrean Pengajuan Warga (${pendingRequests.length})</h2>
      ${pendingRequests.length === 0 ? EmptyState({
        title: 'Tidak ada antrean pengajuan',
        description: 'Semua pengajuan setoran warga sudah diperiksa.',
      }) : `
        <div class="stack">
          ${pendingRequests.map((r) => `
            <article class="card">
              <div class="row-between">
                <div>
                  <strong>${escapeHtml(r.resident_name)}</strong>
                  <p class="form-hint">
                    Perkiraan ${escapeHtml(formatLiter(r.estimated_liter))} • ${r.method === 'pickup' ? 'Minta Dijemput' : 'Antar Sendiri'} • ${escapeHtml(r.preferred_date)}
                  </p>
                </div>
                ${StatusBadge(r.status)}
              </div>
              <div class="row-actions">
                <button type="button" class="btn btn-primary" data-open-qc="${escapeHtml(r.id)}">
                  Mulai Uji Kelayakan (QC)
                </button>
              </div>
            </article>
          `).join('')}
        </div>
      `}

      <h2 class="section-title">Catat Setoran Titipan (Warga Tanpa HP)</h2>
      <form id="proxy-deposit-form" class="card" novalidate>
        <div class="form-group">
          <label class="form-label" for="proxy-res">Pilih Warga</label>
          <select id="proxy-res" name="resident_id" class="select" required>
            ${activeResidents.map((r) => `
              <option value="${escapeHtml(r.id)}">
                ${escapeHtml(r.full_name)} ${r.profile?.is_proxy_account ? '(Akun Titipan)' : ''} — ${escapeHtml(r.profile?.house_address || '')}
              </option>
            `).join('')}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="proxy-est">Perkiraan Volume Dibawa (liter, min. ${area.min_deposit_liter})</label>
          <input id="proxy-est" name="estimated_liter" type="number" step="0.5" min="0.5" value="${area.min_deposit_liter}" class="input" required />
        </div>

        ${QcChecklist('proxyqc')}
        <div style="margin-top: 1rem;">
          ${VolumeInput({ id: 'proxy-actual', label: 'Volume Aktual Diterima (liter)', value: '5.0' })}
        </div>

        <div class="form-group">
          <label class="form-label" for="proxy-reject-reason">Alasan Penolakan (wajib jika ada syarat QC tidak memenuhi)</label>
          <input id="proxy-reject-reason" name="rejection_reason" type="text" class="input" />
        </div>

        <p id="proxy-dep-err" class="form-error" hidden></p>
        <div class="row-actions">
          <button type="submit" class="btn btn-primary" data-proxy-decision="approve">Setujui &amp; Tuang ke Drum</button>
          <button type="button" class="btn btn-outline-danger" id="btn-proxy-reject">Tolak Setoran</button>
        </div>
      </form>
    `;

    container.querySelectorAll('[data-open-qc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const req = pendingRequests.find((item) => item.id === btn.dataset.openQc);
        if (req) openQcModal(req, reload);
      });
    });

    const proxyForm = container.querySelector('#proxy-deposit-form');
    const proxyErr = container.querySelector('#proxy-dep-err');

    const submitProxy = async (passed) => {
      proxyErr.hidden = true;
      const fd = new FormData(proxyForm);
      const checkedFails = Array.from(proxyForm.querySelectorAll('input[type="radio"]:checked'))
        .filter((el) => el.value === 'fail')
        .map((el) => el.dataset.rejectReason);

      const est = Number(fd.get('estimated_liter'));
      if (!Number.isFinite(est) || est < area.min_deposit_liter) {
        proxyErr.textContent = `Setoran minimal ${area.min_deposit_liter} liter.`;
        proxyErr.hidden = false;
        return;
      }

      const reason = String(fd.get('rejection_reason') || '').trim() || checkedFails.join('; ');
      if (!passed && !reason) {
        proxyErr.textContent = 'Isi alasan penolakan atau pilih syarat QC yang Tidak Memenuhi.';
        proxyErr.hidden = false;
        return;
      }

      if (passed && checkedFails.length > 0) {
        proxyErr.textContent = 'Ada syarat QC yang Tidak Memenuhi. Gunakan tombol Tolak Setoran.';
        proxyErr.hidden = false;
        return;
      }

      try {
        await apiRequest('/api/admin/deposits/proxy', {
          method: 'POST',
          body: {
            resident_id: fd.get('resident_id'),
            estimated_liter: est,
            qc_passed: passed,
            actual_liter: passed ? Number(fd.get('actual_liter')) : 0,
            rejection_reason: reason,
          },
          dedupeKey: 'proxy-deposit',
        });
        showToast(passed ? 'Setoran titipan disetujui & masuk drum.' : 'Setoran titipan ditolak.');
        await reload();
      } catch (err) {
        proxyErr.textContent = err.message;
        proxyErr.hidden = false;
      }
    };

    proxyForm.addEventListener('submit', (e) => {
      e.preventDefault();
      submitProxy(true);
    });
    container.querySelector('#btn-proxy-reject').addEventListener('click', () => submitProxy(false));
    return;
  }

  if (activeTab === 'kirim') {
    container.innerHTML = `
      <h1 class="page-title">Kirim ke Pabrik</h1>
      <p class="page-subtitle">Kunci stok drum yang siap angkut dan pantau pengiriman ke Pabrik.</p>

      <article class="card card-highlight">
        <div class="row-between">
          <div>
            <p class="metric-label">Stok Belum Masuk Paket</p>
            <p class="metric-value">${escapeHtml(formatLiter(drum_stock_liter))}</p>
          </div>
          <span class="badge badge-info">Target ${escapeHtml(formatLiter(area.target_batch_liter))}</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width: ${progressPct}%;"></div>
        </div>
        <p class="form-hint" style="margin-bottom: 0.75rem;">
          Setelah dilaporkan, paket akan <strong>dikunci</strong> agar setoran baru berikutnya tidak tercampur.
        </p>
        <button type="button" class="btn btn-primary btn-full" id="btn-lock-batch" ${drum_stock_liter <= 0 ? 'disabled' : ''}>
          Laporkan Stok Siap Angkut
        </button>
      </article>

      <h2 class="section-title">Daftar Paket Angkut (${batches.length})</h2>
      ${batches.length === 0 ? EmptyState({
        title: 'Belum ada paket angkut',
        description: 'Kumpulkan setoran layak di drum lalu tekan Laporkan Stok Siap Angkut.',
      }) : `
        <div class="stack">
          ${batches.map((b) => {
            const waText = encodeURIComponent(
              `Halo Mitra Pabrik ReOil,\nStok minyak jelantah siap angkut:\n- Kode: ${b.batch_code}\n- Volume: ${formatLiter(b.recorded_total_liter)}\n- Alamat: ${b.collection_address}\nMohon konfirmasi di aplikasi ReOil.`
            );
            const waUrl = `https://wa.me/?text=${waText}`;
            const actions = `
              <a class="btn btn-whatsapp" href="${waUrl}" target="_blank" rel="noopener noreferrer">Kirim via WhatsApp</a>
              ${['reported', 'scheduled'].includes(b.status) ? `
                <button type="button" class="btn btn-outline-danger" data-cancel-batch="${escapeHtml(b.id)}">Batalkan Jadwal</button>
              ` : ''}
            `;
            return ShipmentBatchCard(b, actions);
          }).join('')}
        </div>
      `}
    `;

    container.querySelector('#btn-lock-batch').addEventListener('click', async () => {
      const ok = await ConfirmDialog({
        title: 'Kunci & Laporkan Stok ke Pabrik?',
        message: `Stok sebesar ${formatLiter(drum_stock_liter)} akan dikunci menjadi Paket Angkut baru. Setoran warga setelah ini akan masuk ke periode berikutnya.`,
        confirmLabel: 'Ya, Kunci & Laporkan',
      });
      if (!ok) return;

      const btn = container.querySelector('#btn-lock-batch');
      btn.disabled = true;
      try {
        const res = await apiRequest('/api/admin/batches/lock', {
          method: 'POST',
          body: { area_id: area.id },
          dedupeKey: 'lock-batch',
        });
        showToast(`${res.batch.batch_code} berhasil dikunci & dilaporkan ke Pabrik.`);
        await reload();
      } catch (err) {
        showToast(err.message, 'danger');
        btn.disabled = false;
      }
    });

    container.querySelectorAll('[data-cancel-batch]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ok = await ConfirmDialog({
          title: 'Batalkan Jadwal Angkut?',
          message: 'Status paket akan dibuka kembali untuk dijadwalkan ulang tanpa menghapus setoran warga.',
          confirmLabel: 'Ya, Batalkan Jadwal',
          danger: true,
        });
        if (!ok) return;
        try {
          await apiRequest(`/api/batches/${btn.dataset.cancelBatch}/cancel`, {
            method: 'POST',
            body: { reason: 'Penjadwalan ulang oleh Admin' },
            dedupeKey: `cancel-batch-${btn.dataset.cancelBatch}`,
          });
          showToast('Jadwal angkut dibatalkan.');
          await reload();
        } catch (err) {
          showToast(err.message, 'danger');
        }
      });
    });
    return;
  }

  // Tab: warga (Warga, Akun Titipan, Pengaturan Area, & Pencairan)
  container.innerHTML = `
    <h1 class="page-title">Warga &amp; Pencairan</h1>
    <p class="page-subtitle">Validasi warga baru, buat akun titipan tanpa HP, atur harga/margin, dan proses pencairan saldo.</p>

    <h2 class="section-title">Pengajuan Pencairan Saldo (${pendingWithdrawals.length} menunggu)</h2>
    ${withdrawals.length === 0 ? EmptyState({
      title: 'Belum ada pengajuan pencairan',
      description: 'Pengajuan pencairan dari warga akan muncul di sini.',
    }) : `
      <div class="stack">
        ${withdrawals.map((w) => `
          <article class="card">
            <div class="row-between">
              <div>
                <strong>${escapeHtml(w.resident_name)} — ${escapeHtml(formatRupiah(w.amount_idr))}</strong>
                <p class="form-hint">${w.method === 'cash' ? 'Tunai' : 'Transfer'} • ${escapeHtml(formatDateTime(w.created_at))}</p>
              </div>
              ${StatusBadge(w.status)}
            </div>
            ${w.status === 'requested' ? `
              <div class="row-actions">
                <button type="button" class="btn btn-primary" data-proc-wd="${escapeHtml(w.id)}">Proses Pencairan</button>
              </div>
            ` : ''}
            ${w.proof_signature_or_photo_url ? `<img src="${escapeHtml(w.proof_signature_or_photo_url)}" class="proof-thumb" alt="Bukti pencairan" />` : ''}
          </article>
        `).join('')}
      </div>
    `}

    <h2 class="section-title">Validasi &amp; Daftar Warga (${residents.length})</h2>
    <div class="stack">
      ${residents.map((r) => `
        <article class="card">
          <div class="row-between">
            <div>
              <strong>${escapeHtml(r.full_name)}</strong>
              ${r.profile?.is_proxy_account ? '<span class="badge badge-info">Akun Titipan (Tanpa HP)</span>' : ''}
              <p class="form-hint">${escapeHtml(r.phone_number || 'Tanpa HP')} • ${escapeHtml(r.profile?.house_address || '-')}</p>
              <p class="form-hint">Siap Cair: ${escapeHtml(formatRupiah(r.balances.available_balance_idr))} | Tertunda: ${escapeHtml(formatRupiah(r.balances.pending_balance_idr))}</p>
            </div>
            ${StatusBadge(r.account_status)}
          </div>
          <div class="row-actions">
            ${r.account_status !== 'active' ? `
              <button type="button" class="btn btn-primary" data-set-res="${escapeHtml(r.id)}" data-next="active">Aktifkan Akun</button>
            ` : `
              <button type="button" class="btn btn-outline-danger" data-set-res="${escapeHtml(r.id)}" data-next="inactive">Nonaktifkan</button>
            `}
          </div>
        </article>
      `).join('')}
    </div>

    <h2 class="section-title">Buat Akun Titipan (Warga Tanpa HP)</h2>
    <form id="proxy-user-form" class="card" novalidate>
      <div class="form-group">
        <label class="form-label" for="pu-name">Nama Lengkap Warga</label>
        <input id="pu-name" name="full_name" type="text" class="input" required />
      </div>
      <div class="form-group">
        <label class="form-label" for="pu-addr">Alamat Rumah (Blok/No./RT)</label>
        <input id="pu-addr" name="house_address" type="text" class="input" required />
      </div>
      <div class="form-group">
        <label class="form-label" for="pu-kk">Nama Kepala Keluarga (Opsional)</label>
        <input id="pu-kk" name="head_of_family_name" type="text" class="input" />
      </div>
      <button type="submit" class="btn btn-primary">Tambah Akun Titipan</button>
    </form>

    <h2 class="section-title">Pengaturan Wilayah &amp; Bagi Hasil</h2>
    <form id="area-form" class="card" novalidate>
      <div class="form-group">
        <label class="form-label" for="area-name">Nama Wilayah RT</label>
        <input id="area-name" name="area_name" type="text" class="input" value="${escapeHtml(area.area_name)}" required />
      </div>
      <div class="form-group">
        <label class="form-label" for="area-addr">Alamat Pos Penampungan</label>
        <input id="area-addr" name="collection_address" type="text" class="input" value="${escapeHtml(area.collection_address)}" required />
      </div>
      <div class="grid-3">
        <div class="form-group">
          <label class="form-label" for="area-price">Harga Acuan / Liter (Rp)</label>
          <input id="area-price" name="reference_price_idr" type="number" min="500" class="input" value="${area.reference_price_idr}" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="area-share">Hak Warga (%)</label>
          <input id="area-share" name="resident_share_pct" type="number" min="1" max="99" class="input" value="${area.resident_share_pct}" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="area-target">Target Angkut (Liter, 50-100)</label>
          <input id="area-target" name="target_batch_liter" type="number" min="50" max="100" class="input" value="${area.target_batch_liter}" required />
        </div>
      </div>
      <p class="form-hint" style="margin-bottom: 0.75rem;">Perubahan harga acuan &amp; persentase hanya berlaku untuk transaksi baru.</p>
      <button type="submit" class="btn btn-primary">Simpan Pengaturan</button>
    </form>
  `;

  container.querySelectorAll('[data-set-res]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await apiRequest(`/api/admin/residents/${btn.dataset.setRes}/status`, {
          method: 'POST',
          body: { status: btn.dataset.next },
          dedupeKey: `res-status-${btn.dataset.setRes}`,
        });
        showToast('Status akun warga diperbarui.');
        await reload();
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });
  });

  container.querySelector('#proxy-user-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData(e.currentTarget);
      await apiRequest('/api/admin/residents/proxy', {
        method: 'POST',
        body: Object.fromEntries(fd.entries()),
        dedupeKey: 'create-proxy-user',
      });
      showToast('Akun titipan warga berhasil dibuat.');
      await reload();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });

  container.querySelector('#area-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData(e.currentTarget);
      await apiRequest('/api/admin/area', {
        method: 'PUT',
        body: { area_id: area.id, ...Object.fromEntries(fd.entries()) },
        dedupeKey: 'update-area',
      });
      showToast('Pengaturan wilayah & bagi hasil disimpan.');
      await reload();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });

  container.querySelectorAll('[data-proc-wd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const w = withdrawals.find((item) => item.id === btn.dataset.procWd);
      if (w) openWithdrawalModal(w, reload);
    });
  });
}

function openQcModal(req, reload) {
  const root = document.getElementById('modal-root');
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = `
    <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="qc-modal-title">
      <h3 class="modal-title" id="qc-modal-title">Uji Kelayakan (QC) — ${escapeHtml(req.resident_name)}</h3>
      <p class="form-hint" style="margin-bottom: 1rem;">Perkiraan warga: ${escapeHtml(formatLiter(req.estimated_liter))}</p>

      <form id="qc-modal-form" novalidate>
        ${QcChecklist('modalqc')}
        <div style="margin-top: 1rem;">
          ${VolumeInput({ id: 'modal-actual-liter', value: String(req.estimated_liter) })}
        </div>

        <div class="form-group">
          <label class="form-label" for="qc-photo">Foto Kondisi Minyak (Opsional untuk konsultasi ke Pabrik)</label>
          <input id="qc-photo" type="file" accept="image/*" class="input" />
        </div>

        <div class="form-group">
          <label class="form-label" for="qc-reject-reason">Alasan Penolakan (wajib diisi jika menolak)</label>
          <input id="qc-reject-reason" name="rejection_reason" type="text" class="input" />
        </div>

        <p id="qc-modal-err" class="form-error" style="margin-bottom: 0.75rem;" hidden></p>

        <div class="row-actions" style="justify-content: flex-end;">
          <button type="button" class="btn btn-secondary" data-close>Tutup</button>
          <button type="button" class="btn btn-outline-danger" id="btn-qc-reject">Tolak Setoran</button>
          <button type="submit" class="btn btn-primary" id="btn-qc-approve">Layak &amp; Simpan</button>
        </div>
      </form>
    </div>
  `;

  root.appendChild(wrap);
  const close = () => wrap.remove();
  wrap.querySelector('[data-close]').addEventListener('click', close);

  const form = wrap.querySelector('#qc-modal-form');
  const errEl = wrap.querySelector('#qc-modal-err');

  const submitQc = async (passed) => {
    errEl.hidden = true;
    const fails = Array.from(form.querySelectorAll('input[type="radio"]:checked'))
      .filter((el) => el.value === 'fail')
      .map((el) => el.dataset.rejectReason);

    const reasonInput = wrap.querySelector('#qc-reject-reason').value.trim();
    const finalReason = reasonInput || fails.join('; ');

    if (passed && fails.length > 0) {
      errEl.textContent = 'Terdapat langkah QC yang Tidak Memenuhi. Silakan tekan Tolak Setoran.';
      errEl.hidden = false;
      return;
    }
    if (!passed && !finalReason) {
      errEl.textContent = 'Alasan penolakan wajib diisi agar warga mengetahui penyebabnya.';
      errEl.hidden = false;
      return;
    }

    try {
      const file = wrap.querySelector('#qc-photo').files[0];
      const photoUrl = file ? await readImageAsDataUrl(file) : null;
      const actual = Number(wrap.querySelector('#modal-actual-liter').value);

      await apiRequest(`/api/admin/deposits/${req.id}/qc`, {
        method: 'POST',
        body: {
          qc_passed: passed,
          actual_liter: passed ? actual : 0,
          rejection_reason: finalReason,
          photo_url: photoUrl,
        },
        dedupeKey: `qc-${req.id}`,
      });
      close();
      showToast(passed ? 'Setoran dinyatakan layak & masuk ke Saldo Tertunda warga.' : 'Setoran ditolak dengan alasan tercatat.');
      await reload();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    submitQc(true);
  });
  wrap.querySelector('#btn-qc-reject').addEventListener('click', () => submitQc(false));
}

function openWithdrawalModal(w, reload) {
  const root = document.getElementById('modal-root');
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = `
    <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="wd-modal-title">
      <h3 class="modal-title" id="wd-modal-title">Proses Pencairan — ${escapeHtml(w.resident_name)}</h3>
      <p style="margin: 0 0 1rem;">Nominal: <strong>${escapeHtml(formatRupiah(w.amount_idr))}</strong> (${w.method === 'cash' ? 'Tunai' : 'Transfer'})</p>

      ${w.method === 'cash' ? `
        <div class="form-group">
          <div class="row-between">
            <label class="form-label" for="wd-sig-canvas">Tanda Tangan Digital Penerima (Wajib untuk Tunai)</label>
            <button type="button" class="btn btn-secondary" id="btn-clear-sig" style="min-height: 36px; padding: 0.25rem 0.65rem;">Ulangi</button>
          </div>
          <canvas id="wd-sig-canvas" class="signature-pad"></canvas>
        </div>
      ` : ''}

      ${PaymentProofUpload({ id: 'wd-proof-file', label: w.method === 'cash' ? 'Atau Unggah Foto Serah Terima Tunai' : 'Unggah Bukti Transfer (Opsional)', required: false })}

      <div class="form-group">
        <label class="form-label" for="wd-reject-reason">Alasan Penolakan (jika ditolak)</label>
        <input id="wd-reject-reason" type="text" class="input" />
      </div>

      <p id="wd-modal-err" class="form-error" style="margin-bottom: 0.75rem;" hidden></p>

      <div class="row-actions" style="justify-content: flex-end;">
        <button type="button" class="btn btn-secondary" data-close>Tutup</button>
        <button type="button" class="btn btn-outline-danger" id="btn-wd-reject">Tolak</button>
        <button type="button" class="btn btn-primary" id="btn-wd-complete">Selesaikan Pencairan</button>
      </div>
    </div>
  `;

  root.appendChild(wrap);
  const close = () => wrap.remove();
  wrap.querySelector('[data-close]').addEventListener('click', close);

  const getSig = w.method === 'cash' ? initSignaturePad('wd-sig-canvas', 'btn-clear-sig') : () => null;
  const errEl = wrap.querySelector('#wd-modal-err');

  wrap.querySelector('#btn-wd-complete').addEventListener('click', async () => {
    errEl.hidden = true;
    try {
      const file = wrap.querySelector('#wd-proof-file').files[0];
      const uploaded = file ? await readImageAsDataUrl(file) : null;
      const sig = getSig();
      const proof = uploaded || sig;

      if (w.method === 'cash' && !proof) {
        errEl.textContent = 'Pencairan tunai wajib tanda tangan digital atau foto serah terima.';
        errEl.hidden = false;
        return;
      }

      await apiRequest(`/api/admin/withdrawals/${w.id}/process`, {
        method: 'POST',
        body: { action: 'complete', proof_signature_or_photo_url: proof },
        dedupeKey: `wd-complete-${w.id}`,
      });
      close();
      showToast('Pencairan saldo selesai dicatat.');
      await reload();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  });

  wrap.querySelector('#btn-wd-reject').addEventListener('click', async () => {
    errEl.hidden = true;
    const reason = wrap.querySelector('#wd-reject-reason').value.trim();
    if (!reason) {
      errEl.textContent = 'Alasan penolakan wajib diisi.';
      errEl.hidden = false;
      return;
    }
    try {
      await apiRequest(`/api/admin/withdrawals/${w.id}/process`, {
        method: 'POST',
        body: { action: 'reject', rejection_reason: reason },
        dedupeKey: `wd-reject-${w.id}`,
      });
      close();
      showToast('Pengajuan pencairan ditolak.');
      await reload();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  });
}
