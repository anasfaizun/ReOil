import { escapeHtml, formatDateTime, formatLiter, formatRupiah } from '../api.js';

const STATUS_MAP = {
  // Akun warga
  pending: { label: 'Menunggu Persetujuan', tone: 'warning' },
  active: { label: 'Aktif', tone: 'success' },
  inactive: { label: 'Tidak Aktif / Ditolak', tone: 'danger' },

  // Pengajuan setoran
  submitted: { label: 'Menunggu Admin', tone: 'warning' },
  approved: { label: 'Layak / Disetujui', tone: 'success' },
  rejected: { label: 'Ditolak', tone: 'danger' },
  cancelled: { label: 'Dibatalkan', tone: 'neutral' },

  // Paket angkut
  reported: { label: 'Dilaporkan', tone: 'info' },
  scheduled: { label: 'Terjadwal', tone: 'warning' },
  picked_up: { label: 'Diangkut', tone: 'info' },
  paid: { label: 'Lunas', tone: 'success' },

  // Pencairan
  requested: { label: 'Diajukan', tone: 'warning' },
  completed: { label: 'Selesai', tone: 'success' },
};

export function StatusBadge(status, customLabel) {
  const info = STATUS_MAP[status] || { label: status || '-', tone: 'neutral' };
  const text = customLabel || info.label;
  return `<span class="badge badge-${info.tone}">${escapeHtml(text)}</span>`;
}

export function MetricCard({ label, value, note = '', highlight = false }) {
  return `
    <article class="card ${highlight ? 'card-highlight' : ''}">
      <p class="metric-label">${escapeHtml(label)}</p>
      <p class="metric-value">${escapeHtml(value)}</p>
      ${note ? `<p class="metric-note">${escapeHtml(note)}</p>` : ''}
    </article>
  `;
}

export function BalanceCard({ title, amountIdr, note, variant = 'ready' }) {
  const isReady = variant === 'ready';
  return `
    <article class="card ${isReady ? 'card-highlight' : ''}">
      <div class="row-between">
        <p class="metric-label">${escapeHtml(title)}</p>
        <span class="badge ${isReady ? 'badge-success' : 'badge-warning'}">
          ${isReady ? 'Dapat Dicairkan' : 'Perkiraan Sementara'}
        </span>
      </div>
      <p class="metric-value">${escapeHtml(formatRupiah(amountIdr))}</p>
      <p class="metric-note">${escapeHtml(note)}</p>
    </article>
  `;
}

export function EmptyState({ title, description, actionLabel = '', actionId = '' }) {
  return `
    <div class="empty-state">
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(description)}</p>
      ${actionLabel && actionId ? `<button type="button" class="btn btn-primary" id="${escapeHtml(actionId)}">${escapeHtml(actionLabel)}</button>` : ''}
    </div>
  `;
}

export function ErrorState({ title = 'Gagal memuat data', message, retryId = 'btn-retry' }) {
  return `
    <div class="error-state" role="alert">
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(message)}</p>
      <button type="button" class="btn btn-primary" id="${escapeHtml(retryId)}">Coba Lagi</button>
    </div>
  `;
}

export function ConfirmDialog({ title, message, confirmLabel = 'Ya, Lanjutkan', danger = false }) {
  return new Promise((resolve) => {
    const root = document.getElementById('modal-root');
    if (!root) {
      resolve(window.confirm(`${title}\n\n${message}`));
      return;
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'modal-backdrop';
    wrapper.innerHTML = `
      <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <h3 class="modal-title" id="confirm-title">${escapeHtml(title)}</h3>
        <p style="margin: 0 0 1.25rem; color: var(--color-text-secondary);">${escapeHtml(message)}</p>
        <div class="row-actions" style="justify-content: flex-end;">
          <button type="button" class="btn btn-secondary" data-action="cancel">Batal</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-action="confirm">${escapeHtml(confirmLabel)}</button>
        </div>
      </div>
    `;

    const cleanup = (result) => {
      wrapper.remove();
      resolve(result);
    };

    wrapper.querySelector('[data-action="cancel"]').addEventListener('click', () => cleanup(false));
    wrapper.querySelector('[data-action="confirm"]').addEventListener('click', () => cleanup(true));
    wrapper.addEventListener('click', (e) => {
      if (e.target === wrapper) cleanup(false);
    });

    root.appendChild(wrapper);
    wrapper.querySelector('[data-action="confirm"]').focus();
  });
}

export function DepositForm({ minLiter = 5, referencePrice = 5000, residentSharePct = 80 }) {
  const estNetPerLiter = Math.round((referencePrice * residentSharePct) / 100);
  return `
    <form id="deposit-form" class="card" novalidate>
      <h3 style="margin: 0 0 0.5rem;">Ajukan Setor Minyak</h3>
      <p class="form-hint" style="margin-bottom: 1rem;">
        Minimal pengajuan <strong>${escapeHtml(formatLiter(minLiter))}</strong> menggunakan jerigen/botol plastik bening.
        Volume final ditentukan dari pengukuran aktual Admin saat serah terima.
      </p>

      <div class="form-group">
        <label class="form-label" for="dep-liter">Perkiraan Volume Minyak (liter)</label>
        <input
          id="dep-liter"
          name="estimated_liter"
          type="number"
          step="0.5"
          min="0.5"
          value="${escapeHtml(String(minLiter))}"
          class="input"
          required
          aria-describedby="dep-liter-hint dep-liter-err"
        />
        <p id="dep-liter-hint" class="form-hint">
          Perkiraan sementara hak warga: sekitar ${escapeHtml(formatRupiah(estNetPerLiter))}/liter (mengikuti harga beli final Pabrik).
        </p>
        <p id="dep-liter-err" class="form-error" hidden></p>
      </div>

      <fieldset class="form-group" style="border: 0; padding: 0; margin-inline: 0;">
        <legend class="form-label" style="margin-bottom: 0.5rem;">Metode Penyerahan</legend>
        <div class="choice-grid">
          <label class="choice-card">
            <input type="radio" name="method" value="dropoff" checked />
            <div>
              <strong>Antar Sendiri</strong>
              <p class="form-hint">Bawa minyak ke pos penampungan Admin.</p>
            </div>
          </label>
          <label class="choice-card">
            <input type="radio" name="method" value="pickup" />
            <div>
              <strong>Minta Dijemput</strong>
              <p class="form-hint">Admin datang memeriksa & menjemput ke rumah.</p>
            </div>
          </label>
        </div>
      </fieldset>

      <div class="form-group">
        <label class="form-label" for="dep-date">Tanggal yang Diinginkan</label>
        <input id="dep-date" name="preferred_date" type="date" class="input" value="${new Date().toISOString().slice(0, 10)}" required />
      </div>

      <button type="submit" class="btn btn-primary btn-full" id="btn-submit-deposit">
        Kirim Pengajuan Setoran
      </button>
    </form>
  `;
}

export const QC_STEPS = [
  {
    key: 'water',
    title: '1. Cek Lapisan Air',
    desc: 'Amati dasar wadah bening. Pastikan tidak ada lapisan air/cairan mengendap di dasar wadah.',
    defaultReject: 'Tercampur lapisan air/cairan di dasar wadah',
  },
  {
    key: 'odor',
    title: '2. Cek Bau Minyak',
    desc: 'Cium aroma dari mulut wadah. Pastikan berbau khas bekas penggorengan, bukan oli mesin, bensin, minyak tanah, atau sabun.',
    defaultReject: 'Bau tidak wajar / terindikasi tercampur oli atau bahan kimia',
  },
  {
    key: 'residue',
    title: '3. Cek Kebersihan Ampas',
    desc: 'Pastikan minyak telah disaring dari remahan tepung, sambal, tulang, atau kerak gosong.',
    defaultReject: 'Masih penuh ampas makanan / belum disaring',
  },
  {
    key: 'color',
    title: '4. Cek Warna Fisik',
    desc: 'Pastikan warna kuning keruh hingga cokelat tua/kehitaman wajar, bukan putih pekat seperti air cucian beras atau santan.',
    defaultReject: 'Warna putih susu / tercampur cairan non-minyak',
  },
];

export function QcChecklist(prefix = 'qc') {
  return QC_STEPS.map(
    (step) => `
      <div class="qc-step">
        <strong>${escapeHtml(step.title)}</strong>
        <p class="form-hint" style="margin-top: 0.25rem;">${escapeHtml(step.desc)}</p>
        <div class="qc-options">
          <label class="qc-radio">
            <input type="radio" name="${escapeHtml(prefix)}_${step.key}" value="pass" checked />
            <span>Memenuhi</span>
          </label>
          <label class="qc-radio">
            <input type="radio" name="${escapeHtml(prefix)}_${step.key}" value="fail" data-reject-reason="${escapeHtml(step.defaultReject)}" />
            <span>Tidak Memenuhi</span>
          </label>
        </div>
      </div>
    `
  ).join('');
}

export function VolumeInput({ id = 'qc-actual-liter', label = 'Volume Aktual Diterima (liter)', value = '5.0' }) {
  return `
    <div class="form-group">
      <label class="form-label" for="${escapeHtml(id)}">${escapeHtml(label)}</label>
      <input
        id="${escapeHtml(id)}"
        name="actual_liter"
        type="number"
        step="0.1"
        min="0.1"
        value="${escapeHtml(value)}"
        class="input"
        required
      />
      <p class="form-hint">Masukkan 1 angka desimal (contoh: 4,5 atau 5,0). Volume aktual sedikit di bawah 5 liter tetap dapat diloloskan bila QC memenuhi syarat.</p>
    </div>
  `;
}

export function PaymentProofUpload({ id = 'proof-upload', label = 'Unggah Foto Bukti Transfer / Nota', required = true }) {
  return `
    <div class="form-group">
      <label class="form-label" for="${escapeHtml(id)}">${escapeHtml(label)}</label>
      <input id="${escapeHtml(id)}" type="file" accept="image/*" class="input" ${required ? 'required' : ''} />
      <p class="form-hint">Format JPG/PNG/WebP maksimal 1,5 MB.</p>
      <img id="${escapeHtml(id)}-preview" class="proof-thumb" alt="Pratinjau bukti pembayaran" hidden />
    </div>
  `;
}

export function ShipmentBatchCard(batch, actionsHtml = '') {
  const statusLabel = batch.status === 'cancelled' ? 'Dibatalkan (Perlu Jadwal Ulang)' : undefined;
  return `
    <article class="card">
      <div class="row-between">
        <div>
          <strong style="font-size: var(--text-lg);">${escapeHtml(batch.batch_code)}</strong>
          <p class="form-hint">${escapeHtml(batch.area_name || 'Wilayah RT')} • Dilaporkan ${escapeHtml(formatDateTime(batch.created_at))}</p>
        </div>
        ${StatusBadge(batch.status, statusLabel)}
      </div>

      <dl class="meta-list">
        <div class="meta-row">
          <dt>Catatan Volume Admin</dt>
          <dd>${escapeHtml(formatLiter(batch.recorded_total_liter))}</dd>
        </div>
        ${batch.factory_accepted_liter !== null && batch.factory_accepted_liter !== undefined ? `
          <div class="meta-row">
            <dt>Takaran Bersih Diterima Pabrik</dt>
            <dd>${escapeHtml(formatLiter(batch.factory_accepted_liter))}</dd>
          </div>
          <div class="meta-row">
            <dt>Selisih Susut</dt>
            <dd>${escapeHtml(formatLiter(batch.shrinkage_liter || 0))}</dd>
          </div>
        ` : ''}
        ${batch.total_payout_idr !== null && batch.total_payout_idr !== undefined ? `
          <div class="meta-row">
            <dt>Harga Beli / Liter</dt>
            <dd>${escapeHtml(formatRupiah(batch.price_per_liter))}</dd>
          </div>
          <div class="meta-row">
            <dt>Total Pembayaran Pabrik</dt>
            <dd>${escapeHtml(formatRupiah(batch.total_payout_idr))}</dd>
          </div>
          <div class="meta-row">
            <dt>Metode Bayar</dt>
            <dd>${batch.payment_method === 'cash_on_site' ? 'Lunas di Tempat' : 'Transfer Kantor'}</dd>
          </div>
        ` : ''}
        ${batch.scheduled_date ? `
          <div class="meta-row">
            <dt>Jadwal Jemput</dt>
            <dd>${escapeHtml(batch.scheduled_date)}</dd>
          </div>
        ` : ''}
        ${batch.collection_address ? `
          <div class="meta-row">
            <dt>Alamat Titik Kumpul</dt>
            <dd>${escapeHtml(batch.collection_address)}</dd>
          </div>
        ` : ''}
      </dl>

      ${batch.payment_proof_url ? `
        <div style="margin-top: 0.75rem;">
          <p class="form-hint">Bukti Pelunasan:</p>
          <img src="${escapeHtml(batch.payment_proof_url)}" class="proof-thumb" alt="Bukti pelunasan ${escapeHtml(batch.batch_code)}" />
        </div>
      ` : ''}

      ${actionsHtml ? `<div class="row-actions">${actionsHtml}</div>` : ''}
    </article>
  `;
}

export function initSignaturePad(canvasId, clearBtnId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return () => null;
  const ctx = canvas.getContext('2d');
  let drawing = false;
  let hasStroke = false;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(300, Math.floor(rect.width));
    canvas.height = 140;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
  };
  resize();

  const getPoint = (e) => {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const start = (e) => {
    drawing = true;
    hasStroke = true;
    const p = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };
  const move = (e) => {
    if (!drawing) return;
    e.preventDefault();
    const p = getPoint(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };
  const end = () => {
    drawing = false;
  };

  canvas.addEventListener('mousedown', start);
  canvas.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
  canvas.addEventListener('touchstart', start, { passive: true });
  canvas.addEventListener('touchmove', move, { passive: false });
  window.addEventListener('touchend', end);

  if (clearBtnId) {
    const clearBtn = document.getElementById(clearBtnId);
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        hasStroke = false;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      });
    }
  }

  return () => (hasStroke ? canvas.toDataURL('image/png') : null);
}
