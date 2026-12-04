import test from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore, createSeedData } from '../src/db/localStore.js';
import { ReoilService, DomainError } from '../src/domain/reoilService.js';

function setupService() {
  const store = new MemoryStore(createSeedData());
  return new ReoilService(store);
}

test('UAT-01: Registrasi publik selalu berstatus pending & hanya role resident, lalu validasi Admin', () => {
  const svc = setupService();
  const reg = svc.registerResident({
    full_name: 'Siti Aminah',
    phone_number: '081299990001',
    password: 'pin123',
    house_address: 'Blok D No. 1, RT 05',
  });

  assert.equal(reg.user.role, 'resident');
  assert.equal(reg.user.account_status, 'pending');

  // Warga pending tidak boleh mengajukan setoran
  assert.throws(
    () => svc.createDepositRequest(reg.user.id, { estimated_liter: 5, method: 'dropoff' }),
    (err) => err instanceof DomainError && err.status === 403
  );

  // Admin menyetujui akun warga
  const activated = svc.updateResidentStatus('user-admin-1', reg.user.id, 'active');
  assert.equal(activated.account_status, 'active');

  // Login berhasil setelah aktif
  const session = svc.login({ phone_number: '081299990001', password: 'pin123' });
  assert.equal(session.user.id, reg.user.id);
});

test('UAT-02: Penolakan setoran < 5 liter & pembatalan hanya saat Menunggu Admin', () => {
  const svc = setupService();
  assert.throws(
    () => svc.createDepositRequest('user-resident-1', { estimated_liter: 3, method: 'dropoff' }),
    (err) => err instanceof DomainError && err.message.includes('minimal 5 liter')
  );

  const req = svc.createDepositRequest('user-resident-1', { estimated_liter: 5, method: 'pickup' });
  assert.equal(req.status, 'submitted');

  const cancelled = svc.cancelDepositRequest('user-resident-1', req.id);
  assert.equal(cancelled.status, 'cancelled');
});

test('UAT-03: QC gagal wajib alasan & tidak menambah stok, QC lolos toleransi 4.5L menambah Saldo Tertunda', () => {
  const svc = setupService();
  const reqFail = svc.createDepositRequest('user-resident-1', { estimated_liter: 5, method: 'dropoff' });

  // Tolak tanpa alasan harus gagal
  assert.throws(
    () => svc.processDepositQc('user-admin-1', reqFail.id, { qc_passed: false, rejection_reason: '' }),
    (err) => err instanceof DomainError
  );

  // Tolak dengan alasan valid
  const rejected = svc.processDepositQc('user-admin-1', reqFail.id, {
    qc_passed: false,
    rejection_reason: 'Tercampur lapisan air/cairan di dasar wadah',
  });
  assert.equal(rejected.deposit.qc_passed, false);

  // Setoran lolos dengan toleransi aktual 4.5 L
  const reqPass = svc.createDepositRequest('user-resident-1', { estimated_liter: 5, method: 'dropoff' });
  const beforeBal = svc.getResidentBalances('user-resident-1').pending_balance_idr;
  const approved = svc.processDepositQc('user-admin-1', reqPass.id, {
    qc_passed: true,
    actual_liter: 4.5,
  });
  assert.equal(approved.deposit.actual_liter, 4.5);

  const afterBal = svc.getResidentBalances('user-resident-1').pending_balance_idr;
  assert.ok(afterBal > beforeBal);
});

test('UAT-04: Penguncian Paket Stok & isolasi setoran baru setelah paket dikunci', () => {
  const svc = setupService();
  const report = svc.lockAndReportBatch('user-admin-1');
  assert.equal(report.batch.batch_code, 'Paket Angkut #01');
  assert.equal(report.batch.recorded_total_liter, 6);
  assert.ok(report.whatsapp_url.includes('wa.me'));

  // Setoran baru setelah paket dikunci tidak tercampur ke Paket Angkut #01
  const newReq = svc.createDepositRequest('user-resident-1', { estimated_liter: 5, method: 'dropoff' });
  const newQc = svc.processDepositQc('user-admin-1', newReq.id, { qc_passed: true, actual_liter: 5.0 });
  assert.equal(newQc.deposit.batch_id, null);

  const adminState = svc.getDashboardState('user-admin-1');
  assert.equal(adminState.drum_stock_liter, 5);
});

test('UAT-05: Serah terima 2 tahap, selisih susut, bagi hasil Zero Variance, & pencairan tunai wajib bukti', () => {
  const svc = setupService();
  // Tambah setoran dari akun titipan tanpa HP (Mbah Karto) sebesar 4 liter via proxy deposit (>=5L estimasi)
  svc.createProxyDeposit('user-admin-1', {
    resident_id: 'user-resident-3',
    estimated_liter: 5.0,
    qc_passed: true,
    actual_liter: 4.0,
  });

  // Total stok drum sekarang 6.0 (Budi) + 4.0 (Mbah Karto) = 10.0 liter
  const { batch } = svc.lockAndReportBatch('user-admin-1');
  assert.equal(batch.recorded_total_liter, 10);

  // Jadwalkan & batalkan jadwal -> kembali terbuka untuk dijadwalkan ulang
  svc.scheduleBatchPickup('user-factory-1', batch.id, '2026-12-05');
  const cancelled = svc.cancelBatchSchedule('user-factory-1', batch.id, 'Truk rusak');
  assert.equal(cancelled.status, 'cancelled');
  const rescheduled = svc.scheduleBatchPickup('user-factory-1', batch.id, '2026-12-06');
  assert.equal(rescheduled.status, 'scheduled');

  // Tahap 1: Serah terima dengan susut 2 liter (diterima 8 liter)
  const handover = svc.recordFactoryHandover('user-factory-1', batch.id, 8.0);
  assert.equal(handover.factory_accepted_liter, 8);
  assert.equal(handover.shrinkage_liter, 2);

  // Tahap 2: Pelunasan dengan harga Rp6.000/liter -> total Rp48.000
  const paid = svc.recordFactoryPayment('user-factory-1', batch.id, {
    price_per_liter: 6000,
    payment_method: 'bank_transfer',
    payment_proof_url: 'data:image/png;base64,iVBORw0KGgo=',
  });
  assert.equal(paid.total_payout_idr, 48000);

  // Cek Zero Variance: 80% untuk warga = Rp38.400, 20% margin admin = Rp9.600
  const balBudi = svc.getResidentBalances('user-resident-1');
  const balKarto = svc.getResidentBalances('user-resident-3');
  const adminState = svc.getDashboardState('user-admin-1');

  assert.equal(balBudi.pending_balance_idr, 0);
  assert.equal(balKarto.pending_balance_idr, 0);
  assert.equal(balBudi.available_balance_idr + balKarto.available_balance_idr + adminState.total_admin_margin_idr, 48000);

  // Warga mengajukan penarikan tunai, wajib ada bukti TTD/foto saat diproses Admin
  const wd = svc.requestWithdrawal('user-resident-1', { amount_idr: 10000, method: 'cash' });
  assert.throws(
    () => svc.processWithdrawal('user-admin-1', wd.id, { action: 'complete', proof_signature_or_photo_url: null }),
    (err) => err instanceof DomainError
  );
  const doneWd = svc.processWithdrawal('user-admin-1', wd.id, {
    action: 'complete',
    proof_signature_or_photo_url: 'data:image/png;base64,signature',
  });
  assert.equal(doneWd.status, 'completed');
  assert.equal(svc.getResidentBalances('user-resident-1').available_balance_idr, balBudi.available_balance_idr - 10000);
});
