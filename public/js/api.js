// Helper format & API client dengan perlindungan double-submit dan deteksi offline

export function formatRupiah(amount) {
  const num = Math.round(Number(amount) || 0);
  return 'Rp' + num.toLocaleString('id-ID');
}

export function formatLiter(liter) {
  const num = Number(liter) || 0;
  const formatted = Number.isInteger(num)
    ? String(num)
    : num.toFixed(1).replace('.', ',');
  return `${formatted} liter`;
}

export function formatDateTime(iso) {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function showToast(message, type = 'success') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const toast = document.createElement('div');
  const cls =
    type === 'danger'
      ? 'alert-danger'
      : type === 'warning'
        ? 'alert-warning'
        : 'alert-success';
  toast.className = `toast alert ${cls}`;
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  root.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 4000);
}

const inflightKeys = new Set();

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, dedupeKey } = options;

  if (!navigator.onLine) {
    throw new Error('Koneksi internet terputus. Periksa jaringan lalu tekan Coba Lagi.');
  }

  if (dedupeKey) {
    if (inflightKeys.has(dedupeKey)) {
      throw new Error('Permintaan sedang diproses. Mohon tunggu sebentar.');
    }
    inflightKeys.add(dedupeKey);
  }

  try {
    const res = await fetch(path, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: 'same-origin',
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Terjadi kesalahan saat memproses permintaan.');
      err.status = res.status;
      throw err;
    }
    return data;
  } catch (err) {
    if (err.name === 'TypeError') {
      throw new Error('Tidak dapat terhubung ke server lokal. Pastikan server berjalan lalu Coba Lagi.');
    }
    throw err;
  } finally {
    if (dedupeKey) inflightKeys.delete(dedupeKey);
  }
}

export function readImageAsDataUrl(file, maxBytes = 1500000) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve(null);
      return;
    }
    if (!file.type.startsWith('image/')) {
      reject(new Error('File harus berupa gambar (JPG, PNG, atau WebP).'));
      return;
    }
    if (file.size > maxBytes) {
      reject(new Error('Ukuran gambar maksimal 1,5 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}
