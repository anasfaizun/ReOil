import {
  apiRequest,
  escapeHtml,
  formatLiter,
  formatRupiah,
  readImageAsDataUrl,
  showToast,
} from '../api.js';
import {
  ConfirmDialog,
  EmptyState,
  PaymentProofUpload,
  ShipmentBatchCard,
} from '../components/ui.js';

export const FACTORY_NAV = [
  { id: 'pasokan', label: 'Pasokan Masuk', icon: 'truck' },
  { id: 'serah', label: 'Serah Terima & Bayar', icon: 'check' },
  { id: 'riwayat', label: 'Riwayat Pembelian', icon: 'list' },
];

export function renderFactoryView(container, data, activeTab, { reload, logout }) {
  const { batches, area } = data;
  const incoming = batches.filter((b) => ['reported', 'scheduled', 'cancelled'].includes(b.status));
  const awaitingPayment = batches.filter((b) => ['reported', 'scheduled', 'cancelled', 'picked_up'].includes(b.status));
  const paidBatches = batches.filter((b) => b.status === 'paid');

  if (activeTab === 'pasokan') {
    container.innerHTML = `
      <div class="row-between">
        <div>
          <h1 class="page-title">Pasokan Masuk</h1>
          <p class="page-subtitle">Paket stok siap angkut dari ${escapeHtml(area.area_name)}.</p>
        </div>
        <button type="button" class="btn btn-secondary" id="btn-logout-factory">Keluar</button>
      </div>

      ${incoming.length === 0 ? EmptyState({
        title: 'Belum ada pasokan siap angkut',
        description: 'Anda akan melihat paket stok di sini setelah Admin melaporkan stok drum siap angkut.',
      }) : `
        <div class="stack">
          ${incoming.map((b) => {
            const actions = `
              ${['reported', 'cancelled'].includes(b.status) ? `
                <button type="button" class="btn btn-primary" data-schedule="${escapeHtml(b.id)}">
                  Konfirmasi Terima / Jadwalkan Jemput
                </button>
              ` : ''}
              ${b.status === 'scheduled' ? `
                <button type="button" class="btn btn-outline-danger" data-cancel-sched="${escapeHtml(b.id)}">
                  Batalkan / Jadwal Ulang
                </button>
              ` : ''}
            `;
            return ShipmentBatchCard(b, actions);
          }).join('')}
        </div>
      `}
    `;

    container.querySelector('#btn-logout-factory').addEventListener('click', logout);

    container.querySelectorAll('[data-schedule]').forEach((btn) => {
      btn.addEventListener('click', () => openScheduleModal(btn.dataset.schedule, reload));
    });

    container.querySelectorAll('[data-cancel-sched]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ok = await ConfirmDialog({
          title: 'Batalkan Jadwal Penjemputan?',
          message: 'Paket tetap tersimpan dan dapat dijadwalkan ulang saat armada siap.',
          confirmLabel: 'Ya, Batalkan Jadwal',
          danger: true,
        });
        if (!ok) return;
        try {
          await apiRequest(`/api/batches/${btn.dataset.cancelSched}/cancel`, {
            method: 'POST',
            body: { reason: 'Armada terkendala, dijadwalkan ulang' },
            dedupeKey: `f-cancel-${btn.dataset.cancelSched}`,
          });
          showToast('Jadwal dibatalkan dan terbuka untuk dijadwalkan ulang.');
          await reload();
        } catch (err) {
          showToast(err.message, 'danger');
        }
      });
    });
    return;
  }

  if (activeTab === 'serah') {
    container.innerHTML = `
      <h1 class="page-title">Serah Terima &amp; Bayar</h1>
      <p class="page-subtitle">Proses 2 tahap terpisah: petugas lapangan mencatat takaran bersih, lalu bagian keuangan melunasi pembayaran.</p>

      ${awaitingPayment.length === 0 ? EmptyState({
        title: 'Tidak ada paket menunggu serah terima atau pelunasan',
        description: 'Semua paket yang diangkut sudah dibayar lunas.',
      }) : `
        <div class="stack">
          ${awaitingPayment.map((b) => {
            const isPickedUp = b.status === 'picked_up';
            const actions = !isPickedUp
              ? `<button type="button" class="btn btn-primary" data-handover="${escapeHtml(b.id)}">Tahap 1: Input Takaran Bersih Diterima</button>`
              : `<button type="button" class="btn btn-primary" data-payment="${escapeHtml(b.id)}">Tahap 2: Input Harga &amp; Bukti Pelunasan</button>`;
            return ShipmentBatchCard(b, actions);
          }).join('')}
        </div>
      `}
    `;

    container.querySelectorAll('[data-handover]').forEach((btn) => {
      const b = awaitingPayment.find((x) => x.id === btn.dataset.handover);
      if (b) btn.addEventListener('click', () => openHandoverModal(b, reload));
    });

    container.querySelectorAll('[data-payment]').forEach((btn) => {
      const b = awaitingPayment.find((x) => x.id === btn.dataset.payment);
      if (b) btn.addEventListener('click', () => openPaymentModal(b, reload));
    });
    return;
  }

  // Tab: riwayat
  container.innerHTML = `
    <h1 class="page-title">Riwayat Pembelian</h1>
    <p class="page-subtitle">Arsip paket yang telah diterima dan dibayar lunas.</p>

    ${paidBatches.length === 0 ? EmptyState({
      title: 'Belum ada riwayat pembelian lunas',
      description: 'Paket yang sudah dilunasi beserta bukti transfer/nota akan tampil di sini.',
    }) : `
      <div class="stack">
        ${paidBatches.map((b) => ShipmentBatchCard(b)).join('')}
      </div>
    `}
  `;
}

function openScheduleModal(batchId, reload) {
  const root = document.getElementById('modal-root');
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  const today = new Date().toISOString().slice(0, 10);

  wrap.innerHTML = `
    <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="sched-title">
      <h3 class="modal-title" id="sched-title">Jadwalkan Penjemputan</h3>
      <form id="sched-form">
        <div class="form-group">
          <label class="form-label" for="sched-date">Tanggal Penjemputan</label>
          <input id="sched-date" name="scheduled_date" type="date" class="input" value="${today}" required />
        </div>
        <div class="row-actions" style="justify-content: flex-end;">
          <button type="button" class="btn btn-secondary" data-close>Batal</button>
          <button type="submit" class="btn btn-primary">Konfirmasi Jadwal</button>
        </div>
      </form>
    </div>
  `;

  root.appendChild(wrap);
  const close = () => wrap.remove();
  wrap.querySelector('[data-close]').addEventListener('click', close);

  wrap.querySelector('#sched-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const date = wrap.querySelector('#sched-date').value;
      await apiRequest(`/api/batches/${batchId}/schedule`, {
        method: 'POST',
        body: { scheduled_date: date },
        dedupeKey: `sched-${batchId}`,
      });
      close();
      showToast('Jadwal penjemputan dikonfirmasi.');
      await reload();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });
}

function openHandoverModal(batch, reload) {
  const root = document.getElementById('modal-root');
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';

  wrap.innerHTML = `
    <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="ho-title">
      <h3 class="modal-title" id="ho-title">Tahap 1 — Serah Terima (${escapeHtml(batch.batch_code)})</h3>
      <p class="form-hint" style="margin-bottom: 1rem;">Catatan volume Admin: <strong>${escapeHtml(formatLiter(batch.recorded_total_liter))}</strong></p>
      <form id="ho-form" novalidate>
        <div class="form-group">
          <label class="form-label" for="ho-liter">Takaran Bersih Diterima Pabrik (liter)</label>
          <input id="ho-liter" name="factory_accepted_liter" type="number" step="0.1" min="0.1" value="${batch.recorded_total_liter}" class="input" required />
        </div>
        <div class="alert alert-info" id="ho-shrinkage-preview" style="margin-bottom: 1rem;">
          Perkiraan Selisih Susut: <strong>0 liter</strong>
        </div>
        <p id="ho-err" class="form-error" style="margin-bottom: 0.75rem;" hidden></p>
        <div class="row-actions" style="justify-content: flex-end;">
          <button type="button" class="btn btn-secondary" data-close>Batal</button>
          <button type="submit" class="btn btn-primary">Simpan Serah Terima</button>
        </div>
      </form>
    </div>
  `;

  root.appendChild(wrap);
  const close = () => wrap.remove();
  wrap.querySelector('[data-close]').addEventListener('click', close);

  const literInput = wrap.querySelector('#ho-liter');
  const preview = wrap.querySelector('#ho-shrinkage-preview');
  const updatePreview = () => {
    const val = Number(literInput.value) || 0;
    const diff = Math.round((batch.recorded_total_liter - val) * 10) / 10;
    preview.innerHTML = `Perkiraan Selisih Susut: <strong>${escapeHtml(formatLiter(diff))}</strong>`;
  };
  literInput.addEventListener('input', updatePreview);

  wrap.querySelector('#ho-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = wrap.querySelector('#ho-err');
    errEl.hidden = true;
    try {
      await apiRequest(`/api/batches/${batch.id}/handover`, {
        method: 'POST',
        body: { factory_accepted_liter: Number(literInput.value) },
        dedupeKey: `ho-${batch.id}`,
      });
      close();
      showToast('Tahap 1 selesai. Lanjutkan ke Tahap 2 untuk pelunasan.');
      await reload();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  });
}

function openPaymentModal(batch, reload) {
  const root = document.getElementById('modal-root');
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';

  wrap.innerHTML = `
    <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="pay-title">
      <h3 class="modal-title" id="pay-title">Tahap 2 — Pelunasan (${escapeHtml(batch.batch_code)})</h3>
      <p class="form-hint" style="margin-bottom: 1rem;">
        Takaran bersih diterima: <strong>${escapeHtml(formatLiter(batch.factory_accepted_liter))}</strong>
      </p>
      <form id="pay-form" novalidate>
        <div class="form-group">
          <label class="form-label" for="pay-price">Harga Beli per Liter (Rp)</label>
          <input id="pay-price" name="price_per_liter" type="number" min="500" step="100" value="6000" class="input" required />
        </div>
        <div class="alert alert-success" id="pay-total-preview" style="margin-bottom: 1rem;">
          Total Pembayaran: <strong>${escapeHtml(formatRupiah(batch.factory_accepted_liter * 6000))}</strong>
        </div>

        <fieldset class="form-group" style="border: 0; padding: 0; margin-inline: 0;">
          <legend class="form-label" style="margin-bottom: 0.5rem;">Metode Pembayaran</legend>
          <div class="choice-grid">
            <label class="choice-card">
              <input type="radio" name="payment_method" value="bank_transfer" checked />
              <div><strong>Transfer Kantor</strong></div>
            </label>
            <label class="choice-card">
              <input type="radio" name="payment_method" value="cash_on_site" />
              <div><strong>Lunas di Tempat</strong></div>
            </label>
          </div>
        </fieldset>

        ${PaymentProofUpload({ id: 'pay-proof-input', required: true })}
        <p id="pay-err" class="form-error" style="margin-bottom: 0.75rem;" hidden></p>

        <div class="row-actions" style="justify-content: flex-end;">
          <button type="button" class="btn btn-secondary" data-close>Batal</button>
          <button type="submit" class="btn btn-primary">Konfirmasi Pelunasan</button>
        </div>
      </form>
    </div>
  `;

  root.appendChild(wrap);
  const close = () => wrap.remove();
  wrap.querySelector('[data-close]').addEventListener('click', close);

  const priceInput = wrap.querySelector('#pay-price');
  const totalPreview = wrap.querySelector('#pay-total-preview');
  priceInput.addEventListener('input', () => {
    const total = Math.round((Number(priceInput.value) || 0) * batch.factory_accepted_liter);
    totalPreview.innerHTML = `Total Pembayaran: <strong>${escapeHtml(formatRupiah(total))}</strong>`;
  });

  const fileInput = wrap.querySelector('#pay-proof-input');
  const imgPreview = wrap.querySelector('#pay-proof-input-preview');
  let proofDataUrl = null;
  fileInput.addEventListener('change', async () => {
    try {
      proofDataUrl = await readImageAsDataUrl(fileInput.files[0]);
      if (proofDataUrl) {
        imgPreview.src = proofDataUrl;
        imgPreview.hidden = false;
      }
    } catch (err) {
      wrap.querySelector('#pay-err').textContent = err.message;
      wrap.querySelector('#pay-err').hidden = false;
    }
  });

  wrap.querySelector('#pay-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = wrap.querySelector('#pay-err');
    errEl.hidden = true;
    try {
      if (!proofDataUrl) {
        errEl.textContent = 'Foto bukti transfer atau nota pelunasan wajib diunggah.';
        errEl.hidden = false;
        return;
      }
      const fd = new FormData(e.currentTarget);
      await apiRequest(`/api/batches/${batch.id}/payment`, {
        method: 'POST',
        body: {
          price_per_liter: Number(fd.get('price_per_liter')),
          payment_method: fd.get('payment_method'),
          payment_proof_url: proofDataUrl,
        },
        dedupeKey: `pay-${batch.id}`,
      });
      close();
      showToast('Pelunasan tercatat! Saldo warga otomatis berubah menjadi Saldo Siap Cair.');
      await reload();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  });
}
