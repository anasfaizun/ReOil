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

export function buildWhatsAppReportUrl({ phoneNumber = '', batchCode, totalLiter, collectionAddress, areaName }) {
  const cleanPhone = String(phoneNumber || '').replace(/[^0-9]/g, '');
  const intlPhone = cleanPhone.startsWith('0') ? '62' + cleanPhone.slice(1) : cleanPhone;
  const message = [
    `Halo Mitra Pabrik ReOil,`,
    `Stok minyak jelantah siap angkut telah dikunci:`,
    `- Kode Paket: ${batchCode}`,
    `- Wilayah: ${areaName}`,
    `- Total Volume: ${formatLiter(totalLiter)}`,
    `- Alamat Titik Kumpul: ${collectionAddress}`,
    `Mohon konfirmasi jadwal penjemputan melalui aplikasi ReOil. Terima kasih.`,
  ].join('\n');
  const encoded = encodeURIComponent(message);
  return intlPhone ? `https://wa.me/${intlPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}
