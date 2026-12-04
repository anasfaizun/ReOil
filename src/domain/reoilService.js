import crypto from 'node:crypto';
import { hashSecret, verifySecret } from '../db/localStore.js';
import { buildWhatsAppReportUrl } from './format.js';

export class DomainError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'DomainError';
    this.status = status;
  }
}

function uid(prefix) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function round1(val) {
  return Math.round(Number(val) * 10) / 10;
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { password_hash, ...safe } = user;
  return safe;
}

export class ReoilService {
  constructor(store) {
    this.store = store;
  }

  get db() {
    return this.store.load();
  }

  commit() {
    this.store.save();
  }

  logAudit(actorId, entityName, entityId, action, oldValue, newValue, reason = null) {
    this.db.audit_logs.unshift({
      id: uid('aud'),
      actor_id: actorId,
      entity_name: entityName,
      entity_id: entityId,
      action,
      old_value: oldValue,
      new_value: newValue,
      reason,
      created_at: new Date().toISOString(),
    });
  }

  requireRole(actorId, allowedRoles) {
    const user = this.db.users.find((u) => u.id === actorId);
    if (!user) throw new DomainError('Sesi pengguna tidak ditemukan.', 401);
    if (!allowedRoles.includes(user.role)) {
      throw new DomainError('Anda tidak memiliki izin untuk tindakan ini.', 403);
    }
    if (user.account_status !== 'active') {
      throw new DomainError('Akun Anda belum aktif atau sedang dinonaktifkan.', 403);
    }
    return user;
  }

  // FR-01: Login Nomor HP + PIN/Password
  login({ phone_number, password }) {
    const phone = String(phone_number || '').trim();
    const pass = String(password || '');
    if (!phone || !pass) {
      throw new DomainError('Nomor HP dan PIN/Password wajib diisi.', 400);
    }
    const user = this.db.users.find((u) => u.phone_number === phone);
    if (!user || !user.password_hash || !verifySecret(pass, user.password_hash)) {
      throw new DomainError('Nomor HP atau PIN/Password salah.', 401);
    }
    return this.getUserSessionData(user.id);
  }

  getUserSessionData(userId) {
    const user = this.db.users.find((u) => u.id === userId);
    if (!user) return null;
    const profile = this.db.resident_profiles.find((p) => p.user_id === user.id) || null;
    const area = profile
      ? this.db.operational_areas.find((a) => a.id === profile.area_id)
      : this.db.operational_areas[0];
    return {
      user: sanitizeUser(user),
      profile,
      area,
    };
  }

  // FR-02: Registrasi Mandiri Warga (hanya role resident, status pending)
  registerResident({ full_name, phone_number, password, house_address, head_of_family_name = null, area_id = null }) {
    const name = String(full_name || '').trim();
    const phone = String(phone_number || '').trim();
    const pass = String(password || '');
    const addr = String(house_address || '').trim();

    if (!name || !phone || !pass || !addr) {
      throw new DomainError('Nama lengkap, nomor HP, PIN/Password, dan alamat rumah wajib diisi.', 400);
    }
    if (pass.length < 4) {
      throw new DomainError('PIN/Password minimal 4 karakter.', 400);
    }
    if (this.db.users.some((u) => u.phone_number === phone)) {
      throw new DomainError('Nomor HP sudah terdaftar. Silakan masuk menggunakan akun tersebut.', 409);
    }

    const area = area_id
      ? this.db.operational_areas.find((a) => a.id === area_id)
      : this.db.operational_areas[0];
    if (!area) throw new DomainError('Wilayah operasional tidak ditemukan.', 404);

    const now = new Date().toISOString();
    const user = {
      id: uid('usr'),
      full_name: name,
      phone_number: phone,
      password_hash: hashSecret(pass),
      role: 'resident', // Selalu resident untuk registrasi publik
      account_status: 'pending',
      created_at: now,
    };
    const profile = {
      id: uid('prof'),
      user_id: user.id,
      area_id: area.id,
      house_address: addr,
      head_of_family_name: head_of_family_name ? String(head_of_family_name).trim() : null,
      is_proxy_account: false,
      created_at: now,
    };

    this.db.users.push(user);
    this.db.resident_profiles.push(profile);
    this.logAudit(user.id, 'users', user.id, 'register_resident', null, {
      full_name: name,
      account_status: 'pending',
    });
    this.commit();
    return { user: sanitizeUser(user), profile, area };
  }

  // FR-02: Admin membuat akun titipan warga tanpa HP
  createProxyResident(adminId, { full_name, house_address, head_of_family_name = null, area_id = null }) {
    this.requireRole(adminId, ['admin']);
    const name = String(full_name || '').trim();
    const addr = String(house_address || '').trim();
    if (!name || !addr) {
      throw new DomainError('Nama lengkap dan alamat rumah wajib diisi.', 400);
    }
    const area = area_id
      ? this.db.operational_areas.find((a) => a.id === area_id)
      : this.db.operational_areas[0];

    const now = new Date().toISOString();
    const user = {
      id: uid('usr'),
      full_name: name,
      phone_number: null,
      password_hash: null,
      role: 'resident',
      account_status: 'active',
      created_at: now,
    };
    const profile = {
      id: uid('prof'),
      user_id: user.id,
      area_id: area.id,
      house_address: addr,
      head_of_family_name: head_of_family_name ? String(head_of_family_name).trim() : null,
      is_proxy_account: true,
      created_at: now,
    };

    this.db.users.push(user);
    this.db.resident_profiles.push(profile);
    this.logAudit(adminId, 'users', user.id, 'create_proxy_resident', null, {
      full_name: name,
      is_proxy_account: true,
    });
    this.commit();
    return { user: sanitizeUser(user), profile };
  }

  // FR-02: Admin memvalidasi / mengubah status akun warga
  updateResidentStatus(adminId, residentUserId, nextStatus, reason = '') {
    this.requireRole(adminId, ['admin']);
    if (!['active', 'inactive'].includes(nextStatus)) {
      throw new DomainError('Status akun tidak valid.', 400);
    }
    const target = this.db.users.find((u) => u.id === residentUserId && u.role === 'resident');
    if (!target) throw new DomainError('Akun warga tidak ditemukan.', 404);

    const prev = target.account_status;
    target.account_status = nextStatus;
    this.logAudit(
      adminId,
      'users',
      target.id,
      'update_resident_status',
      { account_status: prev },
      { account_status: nextStatus },
      reason || null
    );
    this.commit();
    return sanitizeUser(target);
  }

  // FR-03: Admin mengubah pengaturan wilayah, harga acuan, target, & bagi hasil
  updateOperationalArea(adminId, areaId, updates) {
    this.requireRole(adminId, ['admin']);
    const area = this.db.operational_areas.find((a) => a.id === areaId) || this.db.operational_areas[0];
    if (!area) throw new DomainError('Wilayah operasional tidak ditemukan.', 404);

    const refPrice = Number(updates.reference_price_idr);
    const resShare = Number(updates.resident_share_pct);
    const targetBatch = Number(updates.target_batch_liter);
    const minDeposit = Number(updates.min_deposit_liter ?? area.min_deposit_liter);

    if (!Number.isFinite(refPrice) || refPrice <= 0) {
      throw new DomainError('Harga acuan per liter harus lebih dari Rp0.', 400);
    }
    if (!Number.isFinite(resShare) || resShare <= 0 || resShare >= 100) {
      throw new DomainError('Persentase hak warga harus antara 1% dan 99%.', 400);
    }
    if (!Number.isFinite(targetBatch) || targetBatch < 50 || targetBatch > 100) {
      throw new DomainError('Target paket angkut harus antara 50 hingga 100 liter.', 400);
    }
    if (!Number.isFinite(minDeposit) || minDeposit < 5) {
      throw new DomainError('Minimal pengajuan setoran tidak boleh kurang dari 5 liter.', 400);
    }

    const oldVal = { ...area };
    if (updates.area_name) area.area_name = String(updates.area_name).trim();
    if (updates.collection_address) area.collection_address = String(updates.collection_address).trim();
    if (updates.factory_phone !== undefined) area.factory_phone = String(updates.factory_phone).trim();
    area.reference_price_idr = Math.round(refPrice);
    area.resident_share_pct = resShare;
    area.admin_margin_pct = 100 - resShare;
    area.target_batch_liter = targetBatch;
    area.min_deposit_liter = minDeposit;
    area.updated_at = new Date().toISOString();

    this.logAudit(adminId, 'operational_areas', area.id, 'update_area_settings', oldVal, { ...area });
    this.commit();
    return area;
  }

  // FR-04: Warga mengajukan setoran (minimal 5 liter)
  createDepositRequest(residentId, { estimated_liter, method = 'dropoff', preferred_date = null }) {
    this.requireRole(residentId, ['resident']);
    const profile = this.db.resident_profiles.find((p) => p.user_id === residentId);
    const area = profile
      ? this.db.operational_areas.find((a) => a.id === profile.area_id)
      : this.db.operational_areas[0];

    const est = Number(estimated_liter);
    const minLiter = area?.min_deposit_liter || 5.0;
    if (!Number.isFinite(est) || est < minLiter) {
      throw new DomainError(
        `Setoran minimal ${minLiter} liter. Silakan kumpulkan minyak hingga jumlahnya mencukupi.`,
        400
      );
    }
    if (!['dropoff', 'pickup'].includes(method)) {
      throw new DomainError('Metode penyerahan tidak valid.', 400);
    }

    const req = {
      id: uid('req'),
      resident_id: residentId,
      area_id: area.id,
      method,
      estimated_liter: round1(est),
      preferred_date: preferred_date || new Date().toISOString().slice(0, 10),
      status: 'submitted',
      created_at: new Date().toISOString(),
    };
    this.db.deposit_requests.unshift(req);
    this.logAudit(residentId, 'deposit_requests', req.id, 'submit_deposit_request', null, req);
    this.commit();
    return req;
  }

  // FR-04: Warga membatalkan pengajuan saat status masih Menunggu Admin (submitted)
  cancelDepositRequest(residentId, requestId) {
    this.requireRole(residentId, ['resident']);
    const req = this.db.deposit_requests.find((r) => r.id === requestId && r.resident_id === residentId);
    if (!req) throw new DomainError('Pengajuan setoran tidak ditemukan.', 404);
    if (req.status !== 'submitted') {
      throw new DomainError('Pengajuan hanya dapat dibatalkan selama masih berstatus Menunggu Admin.', 400);
    }
    const prev = req.status;
    req.status = 'cancelled';
    this.logAudit(
      residentId,
      'deposit_requests',
      req.id,
      'cancel_deposit_request',
      { status: prev },
      { status: 'cancelled' }
    );
    this.commit();
    return req;
  }

  // FR-05: Admin memeriksa QC 4 langkah untuk pengajuan warga
  processDepositQc(adminId, requestId, { qc_passed, actual_liter = null, qc_notes = '', rejection_reason = '', photo_url = null }) {
    this.requireRole(adminId, ['admin']);
    const req = this.db.deposit_requests.find((r) => r.id === requestId);
    if (!req) throw new DomainError('Pengajuan setoran tidak ditemukan.', 404);
    if (req.status !== 'submitted') {
      throw new DomainError('Pengajuan ini sudah diproses sebelumnya.', 400);
    }

    const area = this.db.operational_areas.find((a) => a.id === req.area_id) || this.db.operational_areas[0];
    return this._recordQcOutcome({
      adminId,
      residentId: req.resident_id,
      area,
      request: req,
      qc_passed,
      actual_liter,
      qc_notes,
      rejection_reason,
      photo_url,
    });
  }

  // FR-05: Admin mencatat Setoran Titipan langsung untuk warga tanpa HP
  createProxyDeposit(adminId, { resident_id, estimated_liter, qc_passed, actual_liter = null, qc_notes = '', rejection_reason = '', photo_url = null }) {
    this.requireRole(adminId, ['admin']);
    const resident = this.db.users.find((u) => u.id === resident_id && u.role === 'resident');
    if (!resident) throw new DomainError('Akun warga tidak ditemukan.', 404);

    const profile = this.db.resident_profiles.find((p) => p.user_id === resident.id);
    const area = profile
      ? this.db.operational_areas.find((a) => a.id === profile.area_id)
      : this.db.operational_areas[0];

    const est = Number(estimated_liter);
    const minLiter = area?.min_deposit_liter || 5.0;
    if (!Number.isFinite(est) || est < minLiter) {
      throw new DomainError(
        `Setoran minimal ${minLiter} liter. Silakan kumpulkan minyak hingga jumlahnya mencukupi.`,
        400
      );
    }

    const req = {
      id: uid('req'),
      resident_id: resident.id,
      area_id: area.id,
      method: 'dropoff',
      estimated_liter: round1(est),
      preferred_date: new Date().toISOString().slice(0, 10),
      status: 'submitted',
      created_at: new Date().toISOString(),
    };
    this.db.deposit_requests.unshift(req);

    return this._recordQcOutcome({
      adminId,
      residentId: resident.id,
      area,
      request: req,
      qc_passed,
      actual_liter,
      qc_notes,
      rejection_reason,
      photo_url,
    });
  }

  _recordQcOutcome({ adminId, residentId, area, request, qc_passed, actual_liter, qc_notes, rejection_reason, photo_url }) {
    const passed = Boolean(qc_passed);
    const now = new Date().toISOString();

    if (!passed) {
      const reason = String(rejection_reason || '').trim();
      if (!reason) {
        throw new DomainError('Alasan penolakan wajib diisi jika minyak tidak memenuhi syarat.', 400);
      }
      request.status = 'rejected';
      const deposit = {
        id: uid('dep'),
        request_id: request.id,
        resident_id: residentId,
        area_id: area.id,
        verified_by: adminId,
        batch_id: null,
        actual_liter: 0,
        qc_passed: false,
        qc_notes: String(qc_notes || '').trim(),
        rejection_reason: reason,
        photo_url: photo_url || null,
        estimated_price_idr: area.reference_price_idr,
        resident_share_pct: area.resident_share_pct,
        created_at: now,
      };
      this.db.deposits.unshift(deposit);
      this.logAudit(adminId, 'deposits', deposit.id, 'reject_deposit_qc', null, deposit, reason);
      this.commit();
      return { request, deposit };
    }

    const actual = Number(actual_liter);
    if (!Number.isFinite(actual) || actual <= 0) {
      throw new DomainError('Volume aktual harus lebih dari 0 liter.', 400);
    }
    const roundedActual = round1(actual);
    request.status = 'approved';

    const estimatedPendingIdr = Math.round(
      roundedActual * area.reference_price_idr * (area.resident_share_pct / 100)
    );

    const deposit = {
      id: uid('dep'),
      request_id: request.id,
      resident_id: residentId,
      area_id: area.id,
      verified_by: adminId,
      batch_id: null,
      actual_liter: roundedActual,
      qc_passed: true,
      qc_notes: String(qc_notes || 'Lolos uji kelayakan 4 langkah').trim(),
      rejection_reason: null,
      photo_url: photo_url || null,
      estimated_price_idr: area.reference_price_idr,
      resident_share_pct: area.resident_share_pct,
      created_at: now,
    };
    this.db.deposits.unshift(deposit);

    this.db.ledger_entries.unshift({
      id: uid('led'),
      user_id: residentId,
      deposit_id: deposit.id,
      batch_id: null,
      entry_type: 'pending_credit',
      amount_idr: estimatedPendingIdr,
      description: `Perkiraan sementara setoran ${roundedActual} liter (menunggu pelunasan pabrik)`,
      created_at: now,
    });

    this.logAudit(adminId, 'deposits', deposit.id, 'approve_deposit_qc', null, deposit);
    this.commit();
    return { request, deposit };
  }

  // FR-06: Admin mengunci stok drum menjadi Paket Angkut & lapor ke Pabrik
  lockAndReportBatch(adminId, areaId = null) {
    this.requireRole(adminId, ['admin']);
    const area = areaId
      ? this.db.operational_areas.find((a) => a.id === areaId)
      : this.db.operational_areas[0];
    if (!area) throw new DomainError('Wilayah operasional tidak ditemukan.', 404);

    const eligible = this.db.deposits.filter(
      (d) => d.area_id === area.id && d.qc_passed === true && d.batch_id === null
    );
    if (eligible.length === 0) {
      throw new DomainError('Belum ada stok minyak layak di drum untuk dilaporkan.', 400);
    }

    const totalLiter = round1(eligible.reduce((sum, d) => sum + Number(d.actual_liter), 0));
    const factoryUser = this.db.users.find((u) => u.role === 'factory' && u.account_status === 'active');
    if (!factoryUser) {
      throw new DomainError('Akun mitra Pabrik aktif tidak ditemukan.', 400);
    }

    this.db._meta.batch_seq = (this.db._meta.batch_seq || 0) + 1;
    const seqStr = String(this.db._meta.batch_seq).padStart(2, '0');
    const batch = {
      id: uid('batch'),
      batch_code: `Paket Angkut #${seqStr}`,
      area_id: area.id,
      area_name: area.area_name,
      collection_address: area.collection_address,
      admin_id: adminId,
      factory_id: factoryUser.id,
      recorded_total_liter: totalLiter,
      resident_share_pct: area.resident_share_pct,
      factory_accepted_liter: null,
      shrinkage_liter: null,
      price_per_liter: null,
      total_payout_idr: null,
      payment_method: null,
      payment_proof_url: null,
      status: 'reported',
      scheduled_date: null,
      paid_at: null,
      created_at: new Date().toISOString(),
    };

    for (const d of eligible) {
      d.batch_id = batch.id;
    }

    this.db.shipment_batches.unshift(batch);
    this.logAudit(adminId, 'shipment_batches', batch.id, 'lock_and_report_batch', null, {
      batch_code: batch.batch_code,
      recorded_total_liter: totalLiter,
      deposit_count: eligible.length,
    });
    this.commit();

    return {
      batch,
      whatsapp_url: buildWhatsAppReportUrl({
        phoneNumber: area.factory_phone || factoryUser.phone_number,
        batchCode: batch.batch_code,
        totalLiter: batch.recorded_total_liter,
        collectionAddress: area.collection_address,
        areaName: area.area_name,
      }),
    };
  }

  // FR-07: Pabrik mengonfirmasi terima / jadwalkan jemput
  scheduleBatchPickup(factoryId, batchId, scheduledDate) {
    this.requireRole(factoryId, ['factory']);
    const batch = this.db.shipment_batches.find((b) => b.id === batchId);
    if (!batch) throw new DomainError('Paket angkut tidak ditemukan.', 404);
    if (!['reported', 'cancelled'].includes(batch.status)) {
      throw new DomainError('Paket ini tidak berada pada status yang dapat dijadwalkan.', 400);
    }
    const dateStr = String(scheduledDate || '').trim();
    if (!dateStr) throw new DomainError('Tanggal penjemputan wajib diisi.', 400);

    const prev = batch.status;
    batch.status = 'scheduled';
    batch.scheduled_date = dateStr;
    this.logAudit(
      factoryId,
      'shipment_batches',
      batch.id,
      'schedule_pickup',
      { status: prev },
      { status: 'scheduled', scheduled_date: dateStr }
    );
    this.commit();
    return batch;
  }

  // FR-07: Pabrik atau Admin membatalkan jadwal untuk dijadwalkan ulang
  cancelBatchSchedule(actorId, batchId, reason = '') {
    this.requireRole(actorId, ['factory', 'admin']);
    const batch = this.db.shipment_batches.find((b) => b.id === batchId);
    if (!batch) throw new DomainError('Paket angkut tidak ditemukan.', 404);
    if (!['reported', 'scheduled'].includes(batch.status)) {
      throw new DomainError('Jadwal hanya dapat dibatalkan sebelum minyak diangkut.', 400);
    }

    const prev = batch.status;
    batch.status = 'cancelled';
    batch.scheduled_date = null;
    this.logAudit(
      actorId,
      'shipment_batches',
      batch.id,
      'cancel_schedule',
      { status: prev },
      { status: 'cancelled' },
      reason || 'Armada terkendala / jadwal ulang'
    );
    this.commit();
    return batch;
  }

  // FR-08 Tahap 1: Pabrik input Takaran Bersih Diterima -> hitung Selisih Susut
  recordFactoryHandover(factoryId, batchId, acceptedLiter) {
    this.requireRole(factoryId, ['factory']);
    const batch = this.db.shipment_batches.find((b) => b.id === batchId);
    if (!batch) throw new DomainError('Paket angkut tidak ditemukan.', 404);
    if (!['reported', 'scheduled', 'cancelled'].includes(batch.status)) {
      throw new DomainError('Serah terima hanya dapat dilakukan sebelum paket dibayar.', 400);
    }

    const accepted = Number(acceptedLiter);
    if (!Number.isFinite(accepted) || accepted <= 0) {
      throw new DomainError('Takaran bersih diterima harus lebih dari 0 liter.', 400);
    }

    const roundedAccepted = round1(accepted);
    const shrinkage = round1(batch.recorded_total_liter - roundedAccepted);

    const prev = { status: batch.status, factory_accepted_liter: batch.factory_accepted_liter };
    batch.factory_accepted_liter = roundedAccepted;
    batch.shrinkage_liter = shrinkage;
    batch.status = 'picked_up';

    this.logAudit(factoryId, 'shipment_batches', batch.id, 'record_handover', prev, {
      status: 'picked_up',
      factory_accepted_liter: roundedAccepted,
      shrinkage_liter: shrinkage,
    });
    this.commit();
    return batch;
  }

  // FR-08 Tahap 2 & FR-09: Pelunasan Pabrik -> Bagi Hasil Proporsional Zero Variance -> Saldo Siap Cair
  recordFactoryPayment(factoryId, batchId, { price_per_liter, payment_method, payment_proof_url }) {
    this.requireRole(factoryId, ['factory']);
    const batch = this.db.shipment_batches.find((b) => b.id === batchId);
    if (!batch) throw new DomainError('Paket angkut tidak ditemukan.', 404);
    if (batch.status !== 'picked_up' || !batch.factory_accepted_liter) {
      throw new DomainError('Lakukan Tahap 1 (Serah Terima & Takaran Bersih) terlebih dahulu.', 400);
    }

    const price = Number(price_per_liter);
    if (!Number.isFinite(price) || price <= 0) {
      throw new DomainError('Harga beli per liter harus lebih dari Rp0.', 400);
    }
    if (!['cash_on_site', 'bank_transfer'].includes(payment_method)) {
      throw new DomainError('Metode pembayaran tidak valid.', 400);
    }
    if (!payment_proof_url) {
      throw new DomainError('Foto bukti transfer atau nota pelunasan wajib diunggah.', 400);
    }

    const now = new Date().toISOString();
    const totalPayout = Math.round(batch.factory_accepted_liter * price);
    const residentSharePct = batch.resident_share_pct ?? 80;
    const totalResidentPool = Math.round((totalPayout * residentSharePct) / 100);
    const adminMargin = totalPayout - totalResidentPool; // Zero variance: totalResidentPool + adminMargin === totalPayout

    const batchDeposits = this.db.deposits.filter((d) => d.batch_id === batch.id && d.qc_passed);
    const totalBatchDepositLiter = batchDeposits.reduce((s, d) => s + Number(d.actual_liter), 0);

    // Distribusi proporsional ke masing-masing warga dengan penyesuaian sisa pembulatan (Zero Variance)
    let distributed = 0;
    batchDeposits.forEach((dep, idx) => {
      let shareIdr;
      if (idx === batchDeposits.length - 1) {
        shareIdr = totalResidentPool - distributed;
      } else {
        shareIdr = Math.round((Number(dep.actual_liter) / totalBatchDepositLiter) * totalResidentPool);
        distributed += shareIdr;
      }

      this.db.ledger_entries.unshift({
        id: uid('led'),
        user_id: dep.resident_id,
        deposit_id: dep.id,
        batch_id: batch.id,
        entry_type: 'available_credit',
        amount_idr: shareIdr,
        description: `Pelunasan ${batch.batch_code} (${dep.actual_liter} L, harga pabrik Rp${Math.round(price).toLocaleString('id-ID')}/L)`,
        created_at: now,
      });
    });

    this.db.ledger_entries.unshift({
      id: uid('led'),
      user_id: batch.admin_id,
      deposit_id: null,
      batch_id: batch.id,
      entry_type: 'admin_margin',
      amount_idr: adminMargin,
      description: `Margin operasional ${batch.batch_code}`,
      created_at: now,
    });

    batch.price_per_liter = Math.round(price);
    batch.total_payout_idr = totalPayout;
    batch.payment_method = payment_method;
    batch.payment_proof_url = payment_proof_url;
    batch.status = 'paid';
    batch.paid_at = now;

    this.logAudit(factoryId, 'shipment_batches', batch.id, 'record_payment', null, {
      status: 'paid',
      price_per_liter: batch.price_per_liter,
      total_payout_idr: totalPayout,
      total_resident_pool: totalResidentPool,
      admin_margin: adminMargin,
    });
    this.commit();
    return batch;
  }

  // Kalkulasi Saldo Tertunda & Saldo Siap Cair Warga
  getResidentBalances(residentId) {
    const paidBatchIds = new Set(
      this.db.shipment_batches.filter((b) => b.status === 'paid').map((b) => b.id)
    );
    const unpaidDepositIds = new Set(
      this.db.deposits
        .filter((d) => d.resident_id === residentId && d.qc_passed && (!d.batch_id || !paidBatchIds.has(d.batch_id)))
        .map((d) => d.id)
    );

    let pendingBalance = 0;
    let availableCredits = 0;
    let totalWithdrawn = 0;

    for (const entry of this.db.ledger_entries) {
      if (entry.user_id !== residentId) continue;
      if (entry.entry_type === 'pending_credit' && unpaidDepositIds.has(entry.deposit_id)) {
        pendingBalance += Number(entry.amount_idr);
      } else if (entry.entry_type === 'available_credit') {
        availableCredits += Number(entry.amount_idr);
      } else if (entry.entry_type === 'withdrawal') {
        totalWithdrawn += Number(entry.amount_idr);
      }
    }

    const reservedPendingWithdrawals = this.db.withdrawals
      .filter((w) => w.resident_id === residentId && w.status === 'requested')
      .reduce((sum, w) => sum + Number(w.amount_idr), 0);

    const availableBalance = Math.max(0, availableCredits - totalWithdrawn - reservedPendingWithdrawals);

    return {
      pending_balance_idr: pendingBalance,
      available_balance_idr: availableBalance,
      total_earned_idr: availableCredits,
      total_withdrawn_idr: totalWithdrawn,
    };
  }

  // FR-09: Warga mengajukan penarikan saldo
  requestWithdrawal(residentId, { amount_idr, method = 'cash' }) {
    this.requireRole(residentId, ['resident']);
    const amount = Math.round(Number(amount_idr));
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new DomainError('Nominal penarikan harus lebih dari Rp0.', 400);
    }
    if (!['cash', 'transfer'].includes(method)) {
      throw new DomainError('Metode pencairan tidak valid.', 400);
    }

    const balances = this.getResidentBalances(residentId);
    if (amount > balances.available_balance_idr) {
      throw new DomainError('Nominal melebihi Saldo Siap Cair Anda.', 400);
    }

    const w = {
      id: uid('wd'),
      resident_id: residentId,
      amount_idr: amount,
      method,
      status: 'requested',
      proof_signature_or_photo_url: null,
      rejection_reason: null,
      processed_by: null,
      created_at: new Date().toISOString(),
    };
    this.db.withdrawals.unshift(w);
    this.logAudit(residentId, 'withdrawals', w.id, 'request_withdrawal', null, w);
    this.commit();
    return w;
  }

  // FR-09: Admin memproses pencairan saldo (transfer / tunai + bukti TTD/foto)
  processWithdrawal(adminId, withdrawalId, { action, proof_signature_or_photo_url = null, rejection_reason = '' }) {
    this.requireRole(adminId, ['admin']);
    const w = this.db.withdrawals.find((item) => item.id === withdrawalId);
    if (!w) throw new DomainError('Pengajuan pencairan tidak ditemukan.', 404);
    if (w.status !== 'requested') {
      throw new DomainError('Pengajuan pencairan ini sudah diproses.', 400);
    }

    const now = new Date().toISOString();
    if (action === 'reject') {
      const reason = String(rejection_reason || '').trim();
      if (!reason) throw new DomainError('Alasan penolakan pencairan wajib diisi.', 400);
      w.status = 'rejected';
      w.rejection_reason = reason;
      w.processed_by = adminId;
      this.logAudit(adminId, 'withdrawals', w.id, 'reject_withdrawal', { status: 'requested' }, w, reason);
      this.commit();
      return w;
    }

    if (w.method === 'cash' && !proof_signature_or_photo_url) {
      throw new DomainError('Pencairan tunai wajib melampirkan tanda tangan digital atau foto serah terima.', 400);
    }

    w.status = 'completed';
    w.proof_signature_or_photo_url = proof_signature_or_photo_url || null;
    w.processed_by = adminId;

    this.db.ledger_entries.unshift({
      id: uid('led'),
      user_id: w.resident_id,
      deposit_id: null,
      batch_id: null,
      entry_type: 'withdrawal',
      amount_idr: w.amount_idr,
      description: `Pencairan saldo (${w.method === 'cash' ? 'Tunai' : 'Transfer'})`,
      created_at: now,
    });

    this.logAudit(adminId, 'withdrawals', w.id, 'complete_withdrawal', { status: 'requested' }, w);
    this.commit();
    return w;
  }

  // Query state terfilter sesuai peran (isolasi data RBAC)
  getDashboardState(userId) {
    const user = this.db.users.find((u) => u.id === userId);
    if (!user) throw new DomainError('Sesi pengguna tidak ditemukan.', 401);

    const area = this.db.operational_areas[0];
    const profile = this.db.resident_profiles.find((p) => p.user_id === user.id) || null;

    if (user.role === 'resident') {
      const requests = this.db.deposit_requests.filter((r) => r.resident_id === user.id);
      const deposits = this.db.deposits
        .filter((d) => d.resident_id === user.id)
        .map((d) => {
          const batch = d.batch_id ? this.db.shipment_batches.find((b) => b.id === d.batch_id) : null;
          return { ...d, batch_code: batch?.batch_code || null, batch_status: batch?.status || null };
        });
      const withdrawals = this.db.withdrawals.filter((w) => w.resident_id === user.id);
      const balances = this.getResidentBalances(user.id);
      return {
        user: sanitizeUser(user),
        profile,
        area,
        balances,
        requests,
        deposits,
        withdrawals,
      };
    }

    if (user.role === 'admin') {
      const residents = this.db.users
        .filter((u) => u.role === 'resident')
        .map((u) => ({
          ...sanitizeUser(u),
          profile: this.db.resident_profiles.find((p) => p.user_id === u.id) || null,
          balances: this.getResidentBalances(u.id),
        }));

      const userMap = new Map(this.db.users.map((u) => [u.id, u.full_name]));
      const requests = this.db.deposit_requests.map((r) => ({
        ...r,
        resident_name: userMap.get(r.resident_id) || 'Warga',
      }));
      const deposits = this.db.deposits.map((d) => ({
        ...d,
        resident_name: userMap.get(d.resident_id) || 'Warga',
      }));
      const unbatchedDeposits = deposits.filter((d) => d.qc_passed && !d.batch_id);
      const drumStockLiter = round1(unbatchedDeposits.reduce((s, d) => s + Number(d.actual_liter), 0));
      const totalAdminMargin = this.db.ledger_entries
        .filter((e) => e.entry_type === 'admin_margin')
        .reduce((s, e) => s + Number(e.amount_idr), 0);

      const withdrawals = this.db.withdrawals.map((w) => ({
        ...w,
        resident_name: userMap.get(w.resident_id) || 'Warga',
      }));

      return {
        user: sanitizeUser(user),
        area,
        drum_stock_liter: drumStockLiter,
        total_admin_margin_idr: totalAdminMargin,
        residents,
        requests,
        deposits,
        batches: this.db.shipment_batches,
        withdrawals,
        audit_logs: this.db.audit_logs.slice(0, 30),
      };
    }

    if (user.role === 'factory') {
      return {
        user: sanitizeUser(user),
        area,
        batches: this.db.shipment_batches,
      };
    }

    throw new DomainError('Peran tidak dikenali.', 403);
  }
}
