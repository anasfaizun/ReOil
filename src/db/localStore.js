import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export function hashSecret(secret) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(secret), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifySecret(secret, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(String(secret), salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function createSeedData() {
  const now = new Date().toISOString();
  const areaId = 'area-rt05';
  const adminId = 'user-admin-1';
  const factoryId = 'user-factory-1';
  const residentActiveId = 'user-resident-1';
  const residentPendingId = 'user-resident-2';
  const residentProxyId = 'user-resident-3';

  return {
    users: [
      {
        id: adminId,
        full_name: 'Ibu Sari (Admin Pos RT 05)',
        phone_number: '081200000001',
        password_hash: hashSecret('123456'),
        role: 'admin',
        account_status: 'active',
        created_at: now,
      },
      {
        id: factoryId,
        full_name: 'PT BioEnergi Nusantara (Pabrik)',
        phone_number: '081200000002',
        password_hash: hashSecret('123456'),
        role: 'factory',
        account_status: 'active',
        created_at: now,
      },
      {
        id: residentActiveId,
        full_name: 'Budi Santoso',
        phone_number: '081200000003',
        password_hash: hashSecret('123456'),
        role: 'resident',
        account_status: 'active',
        created_at: now,
      },
      {
        id: residentPendingId,
        full_name: 'Rina Wijaya',
        phone_number: '081200000004',
        password_hash: hashSecret('123456'),
        role: 'resident',
        account_status: 'pending',
        created_at: now,
      },
      {
        id: residentProxyId,
        full_name: 'Mbah Karto (Tanpa HP)',
        phone_number: null,
        password_hash: null,
        role: 'resident',
        account_status: 'active',
        created_at: now,
      },
    ],
    operational_areas: [
      {
        id: areaId,
        area_name: 'RT 05 / RW 02 Kelurahan Sukamaju',
        collection_address: 'Pos Bank Sampah RT 05, Jl. Melati No. 12',
        reference_price_idr: 5500,
        resident_share_pct: 80,
        admin_margin_pct: 20,
        min_deposit_liter: 5.0,
        target_batch_liter: 50,
        factory_phone: '081200000002',
        updated_at: now,
      },
    ],
    resident_profiles: [
      {
        id: 'prof-1',
        user_id: residentActiveId,
        area_id: areaId,
        house_address: 'Blok A No. 4, RT 05',
        head_of_family_name: 'Budi Santoso',
        is_proxy_account: false,
        created_at: now,
      },
      {
        id: 'prof-2',
        user_id: residentPendingId,
        area_id: areaId,
        house_address: 'Blok B No. 9, RT 05',
        head_of_family_name: 'Hendra Wijaya',
        is_proxy_account: false,
        created_at: now,
      },
      {
        id: 'prof-3',
        user_id: residentProxyId,
        area_id: areaId,
        house_address: 'Blok C No. 2, RT 05',
        head_of_family_name: 'Karto',
        is_proxy_account: true,
        created_at: now,
      },
    ],
    deposit_requests: [
      {
        id: 'req-seed-1',
        resident_id: residentActiveId,
        area_id: areaId,
        method: 'dropoff',
        estimated_liter: 6.0,
        preferred_date: now.slice(0, 10),
        status: 'approved',
        created_at: now,
      },
      {
        id: 'req-seed-2',
        resident_id: residentActiveId,
        area_id: areaId,
        method: 'pickup',
        estimated_liter: 5.5,
        preferred_date: now.slice(0, 10),
        status: 'submitted',
        created_at: now,
      },
    ],
    deposits: [
      {
        id: 'dep-seed-1',
        request_id: 'req-seed-1',
        resident_id: residentActiveId,
        area_id: areaId,
        verified_by: adminId,
        batch_id: null,
        actual_liter: 6.0,
        qc_passed: true,
        qc_notes: 'Bebas air, bau wajar, tersaring ampas, warna kuning keruh wajar',
        rejection_reason: null,
        photo_url: null,
        estimated_price_idr: 5500,
        resident_share_pct: 80,
        created_at: now,
      },
    ],
    shipment_batches: [],
    ledger_entries: [
      {
        id: 'led-seed-1',
        user_id: residentActiveId,
        deposit_id: 'dep-seed-1',
        batch_id: null,
        entry_type: 'pending_credit',
        amount_idr: 26400,
        description: 'Perkiraan sementara setoran 6 liter (menunggu pelunasan pabrik)',
        created_at: now,
      },
    ],
    withdrawals: [],
    audit_logs: [
      {
        id: 'aud-seed-1',
        actor_id: adminId,
        entity_name: 'system',
        entity_id: 'seed',
        action: 'initialize_seed',
        old_value: null,
        new_value: { area_name: 'RT 05 / RW 02 Kelurahan Sukamaju' },
        reason: 'Inisialisasi data awal ReOil',
        created_at: now,
      },
    ],
    _meta: {
      batch_seq: 0,
    },
  };
}

export class LocalJsonStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.state = null;
  }

  load() {
    if (this.state) return this.state;
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(this.filePath)) {
      this.state = createSeedData();
      this.save();
    } else {
      const raw = fs.readFileSync(this.filePath, 'utf8');
      this.state = JSON.parse(raw);
    }
    return this.state;
  }

  save() {
    if (!this.state) return;
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmp = `${this.filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.state, null, 2), 'utf8');
    fs.renameSync(tmp, this.filePath);
  }
}

export class MemoryStore {
  constructor(initialState = createSeedData()) {
    this.state = structuredClone(initialState);
  }
  load() {
    return this.state;
  }
  save() {
    // In-memory store for isolated unit tests
  }
}
