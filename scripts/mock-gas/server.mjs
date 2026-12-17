import http from 'node:http';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const rawPort = process.env.PORT;
// 0 is a valid request: let the OS pick a free port.
const PORT = rawPort === undefined || rawPort === '' ? 4100 : Number(rawPort);
const HOST = '127.0.0.1';
const MOCK_GAS_KEY = process.env.MOCK_GAS_KEY || 'local-dev-key';

const seed = JSON.parse(readFileSync(join(__dirname, 'seed.json'), 'utf-8'));
const prayerStatusContract = JSON.parse(readFileSync(new URL('../../src/lib/portal/prayer-status.json', import.meta.url), 'utf-8'));

// ============================================================================
// IN-MEMORY CLAIM & AUDIT STATE
// ============================================================================
const CLAIM_TTL_MS = 120000; // 2 minutes

const claimState = {
  // scope_key -> { scope_key, scope_label, owner_id, owner_nama, owner_role, owner_whatsapp, claimed_at, expires_at, updated_at }
  claims: new Map(),
  // audit log array
  audit: []
};

// ============================================================================
// IN-MEMORY STATE FOR NEW SCHEMAS/TABS
// ============================================================================

// Jemaat: ensure cabang column (add to existing jemaat records if missing)
function ensureJemaatCabang() {
  for (const j of seed.jemaat) {
    if (j.cabang === undefined) j.cabang = 'Pusat';
  }
}
ensureJemaatCabang();

// Persembahan: add new columns to existing records
function ensurePersembahanExtended() {
  for (const p of seed.persembahan) {
    if (p.kategori === undefined) p.kategori = 'Umum';
    if (p.metode === undefined) p.metode = 'Tunai';
    if (p.bukti_url === undefined) p.bukti_url = '';
    if (p.catatan === undefined) p.catatan = '';
    if (p.verified_by === undefined) p.verified_by = '';
    if (p.verified_at === undefined) p.verified_at = '';
  }
}
ensurePersembahanExtended();

// Tamu: add new columns to existing records
function ensureTamuExtended() {
  for (const t of seed.tamu) {
    if (t.petugas_followup === undefined) t.petugas_followup = '';
    if (t.tanggal_kunjungan === undefined) t.tanggal_kunjungan = '';
  }
}
ensureTamuExtended();

// Doa: add new columns to existing records
function ensureDoaExtended() {
  for (const d of seed.doa) {
    if (d.assigned_to_id === undefined) d.assigned_to_id = '';
    if (d.assigned_to_nama === undefined) d.assigned_to_nama = '';
  }
}
ensureDoaExtended();

// New tabs: Kelas, PresensiSesi, Notifikasi, BackupLog
const extendedState = {
  kelas: [],
  presensiSesi: [],
  notifikasi: [],
  backupLog: []
};

// Initialize with some seed data for Kelas
if (extendedState.kelas.length === 0) {
  extendedState.kelas.push(
    { id: 'KLS-00000001', nama_kelas: 'Anak-Anak', guru_id: 'USR-00000003', guru_nama: 'Bpk. Agus Prasetyo', jadwal_ibadah: 'Minggu 10:00', ruang: 'Ruang 1', catatan: '', aktif: true },
    { id: 'KLS-00000002', nama_kelas: 'Remaja', guru_id: '', guru_nama: '', jadwal_ibadah: 'Minggu 10:00', ruang: 'Ruang 2', catatan: '', aktif: true },
    { id: 'KLS-00000003', nama_kelas: 'Dewasa', guru_id: '', guru_nama: '', jadwal_ibadah: 'Minggu 10:00', ruang: 'Ruang Utama', catatan: '', aktif: true }
  );
}

// Initialize with some seed data for PresensiSesi
if (extendedState.presensiSesi.length === 0) {
  extendedState.presensiSesi.push(
    { id: 'PSS-00000001', tanggal_ibadah: '2026-01-04', kelas_kategorial: 'Anak-Anak', status: 'Final', dibuka_oleh_id: 'USR-00000003', dibuka_oleh_nama: 'Bpk. Agus Prasetyo', dibuka_pada: '2026-01-04T09:00:00.000Z', difinalisasi_oleh_id: 'USR-00000003', difinalisasi_oleh_nama: 'Bpk. Agus Prasetyo', difinalisasi_pada: '2026-01-04T11:00:00.000Z', alasan: '', updated_at: '2026-01-04T11:00:00.000Z' },
    { id: 'PSS-00000002', tanggal_ibadah: '2026-01-11', kelas_kategorial: 'Anak-Anak', status: 'Final', dibuka_oleh_id: 'USR-00000003', dibuka_oleh_nama: 'Bpk. Agus Prasetyo', dibuka_pada: '2026-01-11T09:00:00.000Z', difinalisasi_oleh_id: 'USR-00000003', difinalisasi_oleh_nama: 'Bpk. Agus Prasetyo', difinalisasi_pada: '2026-01-11T11:00:00.000Z', alasan: '', updated_at: '2026-01-11T11:00:00.000Z' }
  );
}

// Initialize with some seed data for Notifikasi
if (extendedState.notifikasi.length === 0) {
  extendedState.notifikasi.push(
    { id: 'NTF-00000001', dibuat_at: '2026-01-15T08:00:00.000Z', dibuat_oleh_id: 'USR-00000001', dibuat_oleh_nama: 'Pdt. Budi Santoso', tipe: 'Umum', target_role: 'Guru', target_kelas: 'Anak-Anak', target_cabang: '', judul: 'Rapat Guru Minggu Depan', pesan: 'Mohon hadir rapat persiapan minggu depan pukul 09:00', jadwal_kirim: '2026-01-15T09:00:00.000Z', status: 'Terkirim', gateway_response: '{}', retry_count: 0, updated_at: '2026-01-15T09:00:00.000Z' }
  );
}

// Helper: generate next ID with prefix
function nextId(prefix) {
  const max = Math.floor(Math.random() * 100000000);
  return prefix + String(max).padStart(8, '0');
}

// ============================================================================
// GET MANAGE HANDLERS
// ============================================================================

// GET /api/portal/manage?entity=audit&limit=50&action=submitPresensi&actor_id=...
function handleGetManageAudit(params) {
  const limit = parseInt(params.limit || '100', 10);
  const action = params.action || '';
  const actorId = params.actor_id || '';
  let rows = [...claimState.audit].reverse(); // newest first
  if (action) rows = rows.filter(r => r.action === action);
  if (actorId) rows = rows.filter(r => r.actor_id === actorId);
  return { success: true, data: rows.slice(0, limit) };
}

// GET /api/portal/manage?entity=claims
function handleGetManageClaims() {
  const now = nowMs();
  const rows = [];
  for (const [scopeKey, claim] of claimState.claims) {
    const active = claim.expires_at > now;
    rows.push({
      scope_key: claim.scope_key,
      scope_label: claim.scope_label,
      owner_id: claim.owner_id,
      owner_nama: claim.owner_nama,
      owner_role: claim.owner_role,
      owner_whatsapp: claim.owner_whatsapp,
      claimed_at: claim.claimed_at,
      expires_at: claim.expires_at,
      updated_at: claim.updated_at,
      active
    });
  }
  return { success: true, data: rows };
}

// GET /api/portal/manage?entity=kelas
function handleGetManageKelas() {
  return { success: true, data: extendedState.kelas };
}

// GET /api/portal/manage?entity=presensi-sesi&tanggal=2026-01-04&kelas=Anak-Anak
function handleGetManagePresensiSesi(params) {
  const tanggal = params.tanggal || '';
  const kelas = params.kelas || '';
  let rows = extendedState.presensiSesi;
  if (tanggal) rows = rows.filter(r => r.tanggal_ibadah === tanggal);
  if (kelas) rows = rows.filter(r => String(r.kelas_kategorial).toLowerCase() === String(kelas).toLowerCase());
  return { success: true, data: rows };
}

// GET /api/portal/manage?entity=persembahan&tanggal=2026-01-04&kelas=Anak-Anak
function handleGetManagePersembahan(params) {
  const tanggal = params.tanggal || '';
  const kelas = params.kelas || '';
  let rows = seed.persembahan;
  if (tanggal) rows = rows.filter(r => r.tanggal_ibadah === tanggal);
  if (kelas) rows = rows.filter(r => String(r.kelas_kategorial).toLowerCase() === String(kelas).toLowerCase());
  return { success: true, data: rows };
}

// GET /api/portal/manage?entity=tamu&kelas=Anak-Anak&limit=50
function handleGetManageTamu(params) {
  const kelas = params.kelas || '';
  const limit = parseInt(params.limit || '50', 10);
  let rows = seed.tamu;
  if (kelas) rows = rows.filter(r => String(r.kelas_kategorial).toLowerCase() === String(kelas).toLowerCase());
  rows = rows.slice(-limit).reverse();
  return { success: true, data: rows };
}

// GET /api/portal/manage?entity=doa&role=Gembala
function handleGetManageDoa(params) {
  const role = params.role || '';
  const isGembala = role === 'Gembala';
  if (isGembala) return { success: true, data: [...seed.doa].reverse() };
  return {
    success: true,
    data: seed.doa.filter(d => String(d.kategori_doa).toLowerCase() !== 'khusus gembala').map(d => {
      const { id, tanggal_submit, kategori_doa, isi_doa, status_terjawab, anonymous } = d;
      const hidden = anonymous !== undefined && anonymous !== false && anonymous !== '';
      return {
        id, tanggal_submit, kategori_doa, isi_doa, status_terjawab, anonymous,
        nama_pemohon: hidden ? 'Anonim' : d.nama_pemohon,
        no_hp: hidden ? '' : d.no_hp,
      };
    }).reverse()
  };
}

// GET /api/portal/manage?entity=notifikasi
function handleGetManageNotifikasi() {
  return { success: true, data: extendedState.notifikasi };
}

// GET /api/portal/manage?entity=notification-recipients&role=Guru&kelas=Anak-Anak&cabang=Pusat
function handleGetManageNotificationRecipients(params) {
  const role = params.role || '';
  const kelas = params.kelas || '';
  const cabang = params.cabang || '';
  const users = seed.users.filter(u => u.is_active);
  // Join with jemaat by phone/name to get cabang
  const jemaatByPhone = new Map();
  for (const j of seed.jemaat) {
    jemaatByPhone.set(normalizePhone(j.no_hp), j);
    if (j.hp_wali) jemaatByPhone.set(normalizePhone(j.hp_wali), j);
  }
  let result = users
    .filter(u => !role || u.role === role)
    .map(u => {
      const j = jemaatByPhone.get(normalizePhone(u.no_whatsapp));
      return {
        user_id: u.id,
        nama: u.nama,
        no_whatsapp: u.no_whatsapp,
        role: u.role,
        kelas_asuhan: u.kelas_asuhan || '',
        cabang: j ? j.cabang : ''
      };
    });
  if (kelas) result = result.filter(r => r.kelas_asuhan === kelas);
  if (cabang) result = result.filter(r => r.cabang === cabang);
  return { success: true, data: result };
}

// GET /api/portal/manage?entity=guru-options
function handleGetManageGuruOptions() {
  const users = seed.users.filter(u => u.is_active && u.role === 'Guru');
  return { success: true, data: users.map(u => ({ id: u.id, nama: u.nama, kelas_asuhan: u.kelas_asuhan || '' })) };
}

// GET /api/portal/manage?entity=data-quality
function handleGetManageDataQuality() {
  // Duplicates in Jemaat (by no_hp)
  const jemaatByPhone = new Map();
  for (const j of seed.jemaat) {
    const key = normalizePhone(j.no_hp);
    if (!jemaatByPhone.has(key)) jemaatByPhone.set(key, []);
    jemaatByPhone.get(key).push(j);
  }
  const jemaatDuplicates = Array.from(jemaatByPhone.values()).filter(arr => arr.length > 1).flat();

  // Duplicates in Users (by no_whatsapp)
  const usersByPhone = new Map();
  for (const u of seed.users) {
    const key = normalizePhone(u.no_whatsapp);
    if (!usersByPhone.has(key)) usersByPhone.set(key, []);
    usersByPhone.get(key).push(u);
  }
  const usersDuplicates = Array.from(usersByPhone.values()).filter(arr => arr.length > 1).flat();

  // Missing fields in Jemaat
  let missingDob = 0, missingHp = 0, missingKelas = 0, missingCabang = 0;
  for (const j of seed.jemaat) {
    if (!j.tanggal_lahir) missingDob++;
    if (!j.no_hp && !j.hp_wali) missingHp++;
    if (!j.kelas_kategorial) missingKelas++;
    if (!j.cabang) missingCabang++;
  }

  // Missing fields in Users
  let usersMissingKelas = 0;
  for (const u of seed.users) {
    if (u.role === 'Guru' && !u.kelas_asuhan) usersMissingKelas++;
  }

  return {
    success: true,
    data: {
      jemaat: { total: seed.jemaat.length, duplicates: jemaatDuplicates.length, missing_dob: missingDob, missing_hp: missingHp, missing_kelas: missingKelas, missing_cabang: missingCabang },
      users: { total: seed.users.length, duplicates: usersDuplicates.length, missing_kelas_guru: usersMissingKelas }
    }
  };
}

// GET /api/portal/manage?entity=backups
function handleGetManageBackups() {
  return { success: true, data: extendedState.backupLog };
}

// Route GET /api/portal/manage
function handleGetManage(entity, params) {
  switch (entity) {
    case 'audit': return handleGetManageAudit(params);
    case 'claims': return handleGetManageClaims();
    case 'kelas': return handleGetManageKelas();
    case 'presensi-sesi': return handleGetManagePresensiSesi(params);
    case 'persembahan': return handleGetManagePersembahan(params);
    case 'tamu': return handleGetManageTamu(params);
    case 'doa': return handleGetManageDoa(params);
    case 'notifikasi': return handleGetManageNotifikasi();
    case 'notification-recipients': return handleGetManageNotificationRecipients(params);
    case 'guru-options': return handleGetManageGuruOptions();
    case 'data-quality': return handleGetManageDataQuality();
    case 'backups': return handleGetManageBackups();
    default: return { success: false, error: 'Unknown entity: ' + entity };
  }
}

// ============================================================================
// POST MANAGE HANDLERS
// ============================================================================

// POST manage: jemaat:save (upsert by id else JMT-####)
function handleManageJemaatSave(payload, actor) {
  const { id, nama_lengkap, nama_panggilan, tanggal_lahir, jenis_kelamin, kelas_kategorial, no_hp, nama_wali, hp_wali, alamat, status_keanggotaan, is_baptis, catatan_pastoral, cabang } = payload;
  let jemaat = seed.jemaat.find(j => j.id === id);
  const isNew = !jemaat;
  if (isNew) {
    jemaat = {
      id: id || nextId('JMT-'),
      nama_lengkap: nama_lengkap || '',
      nama_panggilan: nama_panggilan || '',
      tanggal_lahir: tanggal_lahir || '',
      jenis_kelamin: jenis_kelamin || '',
      kelas_kategorial: kelas_kategorial || '',
      no_hp: no_hp || '',
      nama_wali: nama_wali || '',
      hp_wali: hp_wali || '',
      alamat: alamat || '',
      status_keanggotaan: status_keanggotaan || 'Aktif',
      is_baptis: is_baptis !== false,
      catatan_pastoral: catatan_pastoral || '',
      cabang: cabang || 'Pusat'
    };
    seed.jemaat.push(jemaat);
  } else {
    if (nama_lengkap !== undefined) jemaat.nama_lengkap = nama_lengkap;
    if (nama_panggilan !== undefined) jemaat.nama_panggilan = nama_panggilan;
    if (tanggal_lahir !== undefined) jemaat.tanggal_lahir = tanggal_lahir;
    if (jenis_kelamin !== undefined) jemaat.jenis_kelamin = jenis_kelamin;
    if (kelas_kategorial !== undefined) jemaat.kelas_kategorial = kelas_kategorial;
    if (no_hp !== undefined) jemaat.no_hp = no_hp;
    if (nama_wali !== undefined) jemaat.nama_wali = nama_wali;
    if (hp_wali !== undefined) jemaat.hp_wali = hp_wali;
    if (alamat !== undefined) jemaat.alamat = alamat;
    if (status_keanggotaan !== undefined) jemaat.status_keanggotaan = status_keanggotaan;
    if (is_baptis !== undefined) jemaat.is_baptis = is_baptis;
    if (catatan_pastoral !== undefined) jemaat.catatan_pastoral = catatan_pastoral;
    if (cabang !== undefined) jemaat.cabang = cabang;
  }
  writeAudit('jemaat:save', '', actor, 'success', isNew ? 'Created' : 'Updated', '', '');
  return { success: true, data: jemaat };
}

// POST manage: jemaat:setStatus {id, status_keanggotaan}
function handleManageJemaatSetStatus(payload, actor) {
  const { id, status_keanggotaan } = payload;
  const jemaat = seed.jemaat.find(j => j.id === id);
  if (!jemaat) return { success: false, error: 'Jemaat not found', code: 'NOT_FOUND' };
  jemaat.status_keanggotaan = status_keanggotaan;
  writeAudit('jemaat:setStatus', '', actor, 'success', 'Status updated to ' + status_keanggotaan, '', '');
  return { success: true, data: jemaat };
}

// POST manage: jemaat:merge {primary_id, duplicate_id}
function handleManageJemaatMerge(payload, actor) {
  const { primary_id, duplicate_id } = payload;
  const primary = seed.jemaat.find(j => j.id === primary_id);
  const duplicate = seed.jemaat.find(j => j.id === duplicate_id);
  if (!primary || !duplicate) return { success: false, error: 'Primary or duplicate not found', code: 'NOT_FOUND' };
  if (primary_id === duplicate_id) return { success: false, error: 'Cannot merge with itself', code: 'INVALID' };
  // Update Presensi: jemaat_id and nama_jemaat
  for (const p of seed.presensi) {
    if (p.jemaat_id === duplicate_id) {
      p.jemaat_id = primary_id;
      p.nama_jemaat = primary.nama_lengkap;
    }
  }
  // Mark duplicate as merged
  duplicate.status_keanggotaan = 'Digabung';
  writeAudit('jemaat:merge', '', actor, 'success', `Merged ${duplicate_id} into ${primary_id}`, '', '');
  return { success: true, data: { primary, duplicate } };
}

// POST manage: jemaat:import {rows, dryRun}
function handleManageJemaatImport(payload, actor) {
  const { rows, dryRun } = payload;
  if (!Array.isArray(rows)) return { success: false, error: 'rows must be array', code: 'INVALID' };
  const results = { created: 0, updated: 0, errors: [] };
  for (const row of rows) {
    try {
      // Reuse handleAppendJemaat logic - simplified here
      let jemaat = row.id ? seed.jemaat.find(j => j.id === row.id) : null;
      const isNew = !jemaat;
      if (isNew) {
        jemaat = {
          id: row.id || nextId('JMT-'),
          nama_lengkap: row.nama_lengkap || '',
          nama_panggilan: row.nama_panggilan || '',
          tanggal_lahir: row.tanggal_lahir || '',
          jenis_kelamin: row.jenis_kelamin || '',
          kelas_kategorial: row.kelas_kategorial || '',
          no_hp: row.no_hp || '',
          nama_wali: row.nama_wali || '',
          hp_wali: row.hp_wali || '',
          alamat: row.alamat || '',
          status_keanggotaan: row.status_keanggotaan || 'Aktif',
          is_baptis: row.is_baptis !== false,
          catatan_pastoral: row.catatan_pastoral || '',
          cabang: row.cabang || 'Pusat'
        };
        if (!dryRun) seed.jemaat.push(jemaat);
        results.created++;
      } else {
        Object.assign(jemaat, row);
        results.updated++;
      }
    } catch (e) {
      results.errors.push({ row, error: e.message });
    }
  }
  if (!dryRun) writeAudit('jemaat:import', '', actor, 'success', `Import: ${results.created} created, ${results.updated} updated`, '', '');
  return { success: true, data: results };
}

// POST manage: jemaat:setCabangBatch {rows:[{id,cabang}]}
function handleManageJemaatSetCabangBatch(payload, actor) {
  const { rows } = payload;
  if (!Array.isArray(rows)) return { success: false, error: 'rows must be array', code: 'INVALID' };
  let updated = 0;
  for (const row of rows) {
    const jemaat = seed.jemaat.find(j => j.id === row.id);
    if (jemaat && row.cabang !== undefined) {
      jemaat.cabang = row.cabang;
      updated++;
    }
  }
  writeAudit('jemaat:setCabangBatch', '', actor, 'success', `Updated ${updated} jemaat cabang`, '', '');
  return { success: true, data: { updated } };
}

// POST manage: users:update {id,nama,role,kelas_asuhan,no_whatsapp}
function handleManageUsersUpdate(payload, actor) {
  const { id, nama, role, kelas_asuhan, no_whatsapp } = payload;
  const user = seed.users.find(u => u.id === id);
  if (!user) return { success: false, error: 'User not found', code: 'NOT_FOUND' };
  // Check unique phone
  if (no_whatsapp !== undefined) {
    const cleanWa = normalizePhone(no_whatsapp);
    const exists = seed.users.find(u => u.id !== id && normalizePhone(u.no_whatsapp) === cleanWa);
    if (exists) return { success: false, error: 'Nomor WhatsApp sudah digunakan', code: 'DUPLICATE_PHONE' };
    user.no_whatsapp = no_whatsapp;
  }
  if (nama !== undefined) user.nama = nama;
  if (role !== undefined) user.role = role;
  if (kelas_asuhan !== undefined) user.kelas_asuhan = kelas_asuhan;
  // Safe response (no pin_hash)
  const { pin_hash, ...safeUser } = user;
  writeAudit('users:update', '', actor, 'success', 'User updated', '', '');
  return { success: true, data: safeUser };
}

// POST manage: users:delete {id}
function handleManageUsersDelete(payload, actor) {
  const { id } = payload;
  if (actor.id === id) return { success: false, error: 'Cannot delete yourself', code: 'SELF_DELETE' };
  const idx = seed.users.findIndex(u => u.id === id);
  if (idx === -1) return { success: false, error: 'User not found', code: 'NOT_FOUND' };
  seed.users.splice(idx, 1);
  writeAudit('users:delete', '', actor, 'success', 'User deleted', '', '');
  return { success: true, data: { deleted: true } };
}

// POST manage: users:bulkReset {ids:[]}
function handleManageUsersBulkReset(payload, actor) {
  const { ids } = payload;
  if (!Array.isArray(ids)) return { success: false, error: 'ids must be array', code: 'INVALID' };
  const results = [];
  for (const id of ids) {
    const user = seed.users.find(u => u.id === id);
    if (!user) {
      results.push({ id, success: false, error: 'User not found' });
      continue;
    }
    // PIN from DOB ddmmyy via Jemaat phone/name fallback 123456
    let pin = '123456';
    const jemaat = seed.jemaat.find(j => normalizePhone(j.no_hp) === normalizePhone(user.no_whatsapp) || j.nama_lengkap === user.nama);
    if (jemaat && jemaat.tanggal_lahir) {
      const dob = new Date(jemaat.tanggal_lahir);
      if (!isNaN(dob.getTime())) {
        const dd = String(dob.getDate()).padStart(2, '0');
        const mm = String(dob.getMonth() + 1).padStart(2, '0');
        pin = dd + mm + String(dob.getFullYear()).slice(2);
      }
    }
    user.pin_hash = createHash('sha256').update(pin).digest('hex');
    results.push({ id, success: true, pin }); // pin returned for admin to distribute
  }
  writeAudit('users:bulkReset', '', actor, 'success', `Bulk reset ${results.filter(r => r.success).length} users`, '', '');
  return { success: true, data: results };
}

// POST manage: users:revoke {id}
function handleManageUsersRevoke(payload, actor) {
  const { id } = payload;
  const user = seed.users.find(u => u.id === id);
  if (!user) return { success: false, error: 'User not found', code: 'NOT_FOUND' };
  user.is_active = false;
  writeAudit('users:revoke', '', actor, 'success', 'User revoked', '', '');
  return { success: true, data: { revoked: true } };
}

// POST manage: kelas:save {id?,nama_kelas,guru_id,guru_nama,jadwal_ibadah,ruang,catatan,aktif}
function handleManageKelasSave(payload, actor) {
  const { id, nama_kelas, guru_id, guru_nama, jadwal_ibadah, ruang, catatan, aktif } = payload;
  let kelas = id ? extendedState.kelas.find(k => k.id === id) : null;
  const isNew = !kelas;
  if (isNew) {
    kelas = {
      id: id || nextId('KLS-'),
      nama_kelas: nama_kelas || '',
      guru_id: guru_id || '',
      guru_nama: guru_nama || '',
      jadwal_ibadah: jadwal_ibadah || '',
      ruang: ruang || '',
      catatan: catatan || '',
      aktif: aktif !== false
    };
    extendedState.kelas.push(kelas);
  } else {
    if (nama_kelas !== undefined) kelas.nama_kelas = nama_kelas;
    if (guru_id !== undefined) kelas.guru_id = guru_id;
    if (guru_nama !== undefined) kelas.guru_nama = guru_nama;
    if (jadwal_ibadah !== undefined) kelas.jadwal_ibadah = jadwal_ibadah;
    if (ruang !== undefined) kelas.ruang = ruang;
    if (catatan !== undefined) kelas.catatan = catatan;
    if (aktif !== undefined) kelas.aktif = aktif;
  }
  // Sync Users.kelas_asuhan for Guru
  if (kelas.guru_id) {
    // Clear other Gurus with same kelas_asuhan
    for (const u of seed.users) {
      if (u.role === 'Guru' && u.kelas_asuhan === kelas.nama_kelas && u.id !== kelas.guru_id) {
        u.kelas_asuhan = '';
      }
    }
    // Set selected guru
    const guruUser = seed.users.find(u => u.id === kelas.guru_id);
    if (guruUser) guruUser.kelas_asuhan = kelas.nama_kelas;
  }
  writeAudit('kelas:save', '', actor, 'success', isNew ? 'Created' : 'Updated', '', '');
  return { success: true, data: kelas };
}

// POST manage: kelas:delete {id}
function handleManageKelasDelete(payload, actor) {
  const { id } = payload;
  const idx = extendedState.kelas.findIndex(k => k.id === id);
  if (idx === -1) return { success: false, error: 'Kelas not found', code: 'NOT_FOUND' };
  const kelas = extendedState.kelas[idx];
  // Clear guru's kelas_asuhan
  if (kelas.guru_id) {
    const guruUser = seed.users.find(u => u.id === kelas.guru_id);
    if (guruUser && guruUser.kelas_asuhan === kelas.nama_kelas) {
      guruUser.kelas_asuhan = '';
    }
  }
  extendedState.kelas.splice(idx, 1);
  writeAudit('kelas:delete', '', actor, 'success', 'Kelas deleted', '', '');
  return { success: true, data: { deleted: true } };
}

// POST manage: presensi-sesi:setStatus {tanggal_ibadah,kelas_kategorial,status:'Buka'|'Final',alasan?}
function handleManagePresensiSesiSetStatus(payload, actor) {
  const { tanggal_ibadah, kelas_kategorial, status, alasan } = payload;
  if (!['Buka', 'Final'].includes(status)) return { success: false, error: 'Status must be Buka or Final', code: 'INVALID_STATUS' };
  let sesi = extendedState.presensiSesi.find(s => s.tanggal_ibadah === tanggal_ibadah && s.kelas_kategorial === kelas_kategorial);
  const isNew = !sesi;
  if (isNew) {
    sesi = {
      id: nextId('PSS-'),
      tanggal_ibadah,
      kelas_kategorial,
      status,
      dibuka_oleh_id: actor.id,
      dibuka_oleh_nama: actor.nama,
      dibuka_pada: nowIso(),
      difinalisasi_oleh_id: '',
      difinalisasi_oleh_nama: '',
      difinalisasi_pada: '',
      alasan: alasan || '',
      updated_at: nowIso()
    };
    extendedState.presensiSesi.push(sesi);
  } else {
    if (status === 'Final' && sesi.status !== 'Final') {
      sesi.difinalisasi_oleh_id = actor.id;
      sesi.difinalisasi_oleh_nama = actor.nama;
      sesi.difinalisasi_pada = nowIso();
    } else if (status === 'Buka' && sesi.status === 'Final') {
      // Re-opening
      sesi.dibuka_oleh_id = actor.id;
      sesi.dibuka_oleh_nama = actor.nama;
      sesi.dibuka_pada = nowIso();
      sesi.difinalisasi_oleh_id = '';
      sesi.difinalisasi_oleh_nama = '';
      sesi.difinalisasi_pada = '';
    }
    sesi.status = status;
    if (alasan !== undefined) sesi.alasan = alasan;
    sesi.updated_at = nowIso();
  }
  writeAudit('presensi-sesi:setStatus', `${tanggal_ibadah}:${kelas_kategorial}`, actor, 'success', `Status set to ${status}`, '', '');
  return { success: true, data: sesi };
}

// POST manage: persembahan:verify {id,status_setor_bendahara,catatan?}
function handleManagePersembahanVerify(payload, actor) {
  const { id, status_setor_bendahara, catatan } = payload;
  const persembahan = seed.persembahan.find(p => p.id === id);
  if (!persembahan) return { success: false, error: 'Persembahan not found', code: 'NOT_FOUND' };
  persembahan.verified_by = actor.id;
  persembahan.verified_at = nowIso();
  persembahan.status_setor_bendahara = status_setor_bendahara;
  if (catatan !== undefined) persembahan.catatan = catatan;
  writeAudit('persembahan:verify', '', actor, 'success', `Verified as ${status_setor_bendahara}`, '', '');
  return { success: true, data: persembahan };
}

// POST manage: persembahan:updateMeta {id,kategori?,metode?,bukti_url?,catatan?}
function handleManagePersembahanUpdateMeta(payload, actor) {
  const { id, kategori, metode, bukti_url, catatan } = payload;
  const persembahan = seed.persembahan.find(p => p.id === id);
  if (!persembahan) return { success: false, error: 'Persembahan not found', code: 'NOT_FOUND' };
  if (kategori !== undefined) persembahan.kategori = kategori;
  if (metode !== undefined) persembahan.metode = metode;
  if (bukti_url !== undefined) persembahan.bukti_url = bukti_url;
  if (catatan !== undefined) persembahan.catatan = catatan;
  persembahan.updated_at = nowIso();
  writeAudit('persembahan:updateMeta', '', actor, 'success', 'Metadata updated', '', '');
  return { success: true, data: persembahan };
}

// POST manage: tamu:followup {id,status_followup,petugas_followup,tanggal_kunjungan,catatan_pastoral}
function handleManageTamuFollowup(payload, actor) {
  const { id, status_followup, petugas_followup, tanggal_kunjungan, catatan_pastoral } = payload;
  const tamu = seed.tamu.find(t => t.id === id);
  if (!tamu) return { success: false, error: 'Tamu not found', code: 'NOT_FOUND' };
  tamu.status_followup = status_followup;
  tamu.petugas_followup = petugas_followup;
  tamu.tanggal_kunjungan = tanggal_kunjungan;
  tamu.catatan_pastoral = catatan_pastoral;
  tamu.updated_at = nowIso();
  writeAudit('tamu:followup', '', actor, 'success', 'Followup updated', '', '');
  return { success: true, data: tamu };
}

// POST manage: doa:assign {id,assigned_to_id,assigned_to_nama,status_terjawab?,catatan_pastoral?}
function handleManageDoaAssign(payload, actor) {
  const { id, assigned_to_id, assigned_to_nama, status_terjawab, catatan_pastoral } = payload;
  const doa = seed.doa.find(d => d.id === id);
  if (!doa) return { success: false, error: 'Doa not found', code: 'NOT_FOUND' };
  doa.assigned_to_id = assigned_to_id;
  doa.assigned_to_nama = assigned_to_nama;
  if (status_terjawab !== undefined) doa.status_terjawab = status_terjawab;
  if (catatan_pastoral !== undefined) doa.catatan_pastoral = catatan_pastoral;
  doa.updated_at = nowIso();
  writeAudit('doa:assign', '', actor, 'success', `Assigned to ${assigned_to_nama}`, '', '');
  return { success: true, data: doa };
}

// POST manage: notifikasi:create {tipe,target_role,target_kelas,target_cabang,judul,pesan,jadwal_kirim}
function handleManageNotifikasiCreate(payload, actor) {
  const { tipe, target_role, target_kelas, target_cabang, judul, pesan, jadwal_kirim } = payload;
  const notif = {
    id: nextId('NTF-'),
    dibuat_at: nowIso(),
    dibuat_oleh_id: actor.id,
    dibuat_oleh_nama: actor.nama,
    tipe: tipe || 'Umum',
    target_role: target_role || '',
    target_kelas: target_kelas || '',
    target_cabang: target_cabang || '',
    judul: judul || '',
    pesan: pesan || '',
    jadwal_kirim: jadwal_kirim || nowIso(),
    status: 'Antri',
    gateway_response: '',
    retry_count: 0,
    updated_at: nowIso()
  };
  extendedState.notifikasi.push(notif);
  writeAudit('notifikasi:create', '', actor, 'success', 'Notification created', '', '');
  return { success: true, data: notif };
}

// POST manage: notifikasi:updateStatus {id,status,catatan?}
function handleManageNotifikasiUpdateStatus(payload, actor) {
  const { id, status, catatan } = payload;
  const notif = extendedState.notifikasi.find(n => n.id === id);
  if (!notif) return { success: false, error: 'Notifikasi not found', code: 'NOT_FOUND' };
  notif.status = status;
  if (catatan !== undefined) notif.catatan = catatan;
  notif.updated_at = nowIso();
  writeAudit('notifikasi:updateStatus', '', actor, 'success', `Status updated to ${status}`, '', '');
  return { success: true, data: notif };
}

// POST manage: notifikasi:send {id}
function handleManageNotifikasiSend(payload, actor) {
  const { id } = payload;
  const notif = extendedState.notifikasi.find(n => n.id === id);
  if (!notif) return { success: false, error: 'Notifikasi not found', code: 'NOT_FOUND' };
  const waGatewayUrl = process.env.WA_GATEWAY_URL || '';
  if (!waGatewayUrl) {
    return { success: false, code: 'WA_NOT_CONFIGURED', error: 'WA Gateway URL not configured' };
  }
  // In real implementation, would use UrlFetchApp
  // Mock: just update status
  notif.status = 'Terkirim';
  notif.gateway_response = JSON.stringify({ mock: true, sent_at: nowIso() });
  notif.retry_count = 0;
  notif.updated_at = nowIso();
  writeAudit('notifikasi:send', '', actor, 'success', 'Notification sent', '', '');
  return { success: true, data: notif };
}

// POST manage: notifikasi:retry {id}
function handleManageNotifikasiRetry(payload, actor) {
  const { id } = payload;
  const notif = extendedState.notifikasi.find(n => n.id === id);
  if (!notif) return { success: false, error: 'Notifikasi not found', code: 'NOT_FOUND' };
  notif.retry_count = (notif.retry_count || 0) + 1;
  notif.status = 'Antri';
  notif.updated_at = nowIso();
  writeAudit('notifikasi:retry', '', actor, 'success', `Retry attempt ${notif.retry_count}`, '', '');
  return { success: true, data: notif };
}

// POST manage: backup:create
function handleManageBackupCreate(payload, actor) {
  const backup = {
    id: nextId('BKP-'),
    created_at: nowIso(),
    created_by_id: actor.id,
    created_by_nama: actor.nama,
    file_name: `backup-${new Date().toISOString().split('T')[0]}.json`,
    file_url: 'mock://drive/backup-file',
    status: 'Sukses'
  };
  extendedState.backupLog.push(backup);
  writeAudit('backup:create', '', actor, 'success', 'Backup created', '', '');
  return { success: true, data: backup };
}

// Route POST /api/portal/manage
function handlePostManage(op, payload, actor) {
  switch (op) {
    case 'jemaat:save': return handleManageJemaatSave(payload, actor);
    case 'jemaat:setStatus': return handleManageJemaatSetStatus(payload, actor);
    case 'jemaat:merge': return handleManageJemaatMerge(payload, actor);
    case 'jemaat:import': return handleManageJemaatImport(payload, actor);
    case 'jemaat:setCabangBatch': return handleManageJemaatSetCabangBatch(payload, actor);
    case 'users:update': return handleManageUsersUpdate(payload, actor);
    case 'users:delete': return handleManageUsersDelete(payload, actor);
    case 'users:bulkReset': return handleManageUsersBulkReset(payload, actor);
    case 'users:revoke': return handleManageUsersRevoke(payload, actor);
    case 'kelas:save': return handleManageKelasSave(payload, actor);
    case 'kelas:delete': return handleManageKelasDelete(payload, actor);
    case 'presensi-sesi:setStatus': return handleManagePresensiSesiSetStatus(payload, actor);
    case 'persembahan:verify': return handleManagePersembahanVerify(payload, actor);
    case 'persembahan:updateMeta': return handleManagePersembahanUpdateMeta(payload, actor);
    case 'tamu:followup': return handleManageTamuFollowup(payload, actor);
    case 'doa:assign': return handleManageDoaAssign(payload, actor);
    case 'notifikasi:create': return handleManageNotifikasiCreate(payload, actor);
    case 'notifikasi:updateStatus': return handleManageNotifikasiUpdateStatus(payload, actor);
    case 'notifikasi:send': return handleManageNotifikasiSend(payload, actor);
    case 'notifikasi:retry': return handleManageNotifikasiRetry(payload, actor);
    case 'backup:create': return handleManageBackupCreate(payload, actor);
    default: return { success: false, error: 'Unknown manage op: ' + op };
  }
}

// ============================================================================
// EXISTING UTILITIES
// ============================================================================

// ============================================================================
// POST MANAGE HANDLERS
// ============================================================================

// ============================================================================
// GET MANAGE HANDLERS
// ============================================================================

function sha256(str) {
  return createHash('sha256').update(str).digest('hex');
}

function normalizePhone(phone) {
  if (!phone) return '';
  const clean = String(phone).replace(/[^0-9]/g, '');
  if (clean.startsWith('62')) return '0' + clean.slice(2);
  return clean;
}

function jsonResponse(res, data, statusCode = 200) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function parseQuery(url) {
  const query = {};
  const params = new URLSearchParams(new URL(url, `http://${HOST}:${PORT}`).search);
  for (const [k, v] of params) query[k] = v;
  return query;
}

function nowIso() {
  return new Date().toISOString();
}

function nowMs() {
  return Date.now();
}

function buildScopeKey(type, tanggal, kelasOrRoster) {
  return type + ':' + String(tanggal).trim() + ':' + String(kelasOrRoster).trim();
}

function validateActor(actor) {
  if (!actor || typeof actor !== 'object') return { valid: false, error: 'Actor wajib disertakan' };
  if (!actor.id || !actor.nama || !actor.role) {
    return { valid: false, error: 'Actor tidak lengkap: id, nama, role wajib ada' };
  }
  return { valid: true };
}

function writeAudit(action, scopeKey, actor, outcome, detail, previousOwnerId, previousOwnerNama) {
  const id = 'AUD-' + Math.random().toString(36).substring(2, 10).toUpperCase();
  claimState.audit.push({
    id,
    timestamp: nowIso(),
    action,
    scope_key: scopeKey || '',
    actor_id: actor ? actor.id : 'system',
    actor_nama: actor ? actor.nama : 'system',
    actor_role: actor ? actor.role : 'system',
    outcome,
    detail: detail || '',
    previous_owner_id: previousOwnerId || '',
    previous_owner_nama: previousOwnerNama || ''
  });
}

// ============================================================================
// CLAIM HANDLERS
// ============================================================================
function handleGetClaim(scope) {
  if (!scope) return { success: false, error: 'scope wajib diisi' };
  const now = nowMs();
  const claim = claimState.claims.get(scope);
  if (claim && claim.expires_at > now) {
    return {
      success: true,
      data: {
        scope_key: claim.scope_key,
        active: true,
        claim: { ...claim }
      }
    };
  }
  return { success: true, data: { scope_key: scope, active: false, claim: null } };
}

function handleClaimWrite(data) {
  const scope = String(data.scope || data.scope_key || '').trim();
  const scopeLabel = data.scope_label || scope;
  const actor = data.actor;
  if (!scope) return { success: false, error: 'scope wajib diisi' };
  const actorVal = validateActor(actor);
  if (!actorVal.valid) return { success: false, error: actorVal.error, code: 'ACTOR_REQUIRED' };

  const now = nowMs();
  const claimedAt = nowIso();
  const expiresAt = now + CLAIM_TTL_MS;

  const existing = claimState.claims.get(scope);
  if (existing) {
    if (existing.expires_at > now) {
      if (existing.owner_id !== actor.id) {
        return {
          success: false,
          code: 'CLAIM_CONFLICT',
          error: 'Scope sudah diklaim oleh pengguna lain',
          claim: { ...existing }
        };
      }
      // Same owner - extend
      existing.claimed_at = claimedAt;
      existing.expires_at = expiresAt;
      existing.updated_at = nowIso();
      writeAudit('claimWrite', scope, actor, 'success', 'Claim extended', null, null);
      return { success: true, data: { ...existing } };
    }
    // Expired - take over
    existing.scope_label = scopeLabel;
    existing.owner_id = actor.id;
    existing.owner_nama = actor.nama;
    existing.owner_role = actor.role;
    existing.owner_whatsapp = actor.no_whatsapp || '';
    existing.claimed_at = claimedAt;
    existing.expires_at = expiresAt;
    existing.updated_at = nowIso();
    writeAudit('claimWrite', scope, actor, 'success', 'Claim taken over (expired)', null, null);
    return { success: true, data: { ...existing } };
  }

  // No existing claim - create new
  const newClaim = {
    scope_key: scope,
    scope_label: scopeLabel,
    owner_id: actor.id,
    owner_nama: actor.nama,
    owner_role: actor.role,
    owner_whatsapp: actor.no_whatsapp || '',
    claimed_at: claimedAt,
    expires_at: expiresAt,
    updated_at: nowIso()
  };
  claimState.claims.set(scope, newClaim);
  writeAudit('claimWrite', scope, actor, 'success', 'New claim created', null, null);
  return { success: true, data: { ...newClaim } };
}

function handleHeartbeatClaim(data) {
  const scope = String(data.scope || data.scope_key || '').trim();
  const actor = data.actor;
  if (!scope) return { success: false, error: 'scope wajib diisi' };
  const actorVal = validateActor(actor);
  if (!actorVal.valid) return { success: false, error: actorVal.error, code: 'ACTOR_REQUIRED' };

  const now = nowMs();
  const expiresAt = now + CLAIM_TTL_MS;

  const claim = claimState.claims.get(scope);
  if (!claim) {
    return { success: false, code: 'CLAIM_EXPIRED', error: 'Klaim tidak ditemukan' };
  }
  if (claim.owner_id !== actor.id) {
    return { success: false, code: 'CLAIM_LOST', error: 'Klaim tidak dimiliki oleh actor ini' };
  }
  if (claim.expires_at <= now) {
    return { success: false, code: 'CLAIM_EXPIRED', error: 'Klaim sudah kadaluarsa' };
  }
  claim.expires_at = expiresAt;
  claim.updated_at = nowIso();
  writeAudit('heartbeatClaim', scope, actor, 'success', 'Heartbeat extended', null, null);
  return { success: true, data: { scope_key: scope, expires_at: expiresAt } };
}

function handleReleaseClaim(data) {
  const scope = String(data.scope || data.scope_key || '').trim();
  const actor = data.actor;
  if (!scope) return { success: false, error: 'scope wajib diisi' };
  const actorVal = validateActor(actor);
  if (!actorVal.valid) return { success: false, error: actorVal.error, code: 'ACTOR_REQUIRED' };

  const claim = claimState.claims.get(scope);
  if (!claim) {
    return { success: true, data: { scope_key: scope, released: false, message: 'Klaim tidak ditemukan (sudah tidak ada)' } };
  }
  if (claim.owner_id !== actor.id) {
    return { success: false, code: 'CLAIM_LOST', error: 'Klaim tidak dimiliki oleh actor ini' };
  }
  claimState.claims.delete(scope);
  writeAudit('releaseClaim', scope, actor, 'success', 'Claim released', null, null);
  return { success: true, data: { scope_key: scope, released: true } };
}

function handleTakeoverClaim(data) {
  const scope = String(data.scope || data.scope_key || '').trim();
  const scopeLabel = data.scope_label || scope;
  const actor = data.actor;
  if (!scope) return { success: false, error: 'scope wajib diisi' };
  const actorVal = validateActor(actor);
  if (!actorVal.valid) return { success: false, error: actorVal.error, code: 'ACTOR_REQUIRED' };

  const now = nowMs();
  const claimedAt = nowIso();
  const expiresAt = now + CLAIM_TTL_MS;

  const existing = claimState.claims.get(scope);
  if (existing) {
    const previousOwnerId = existing.owner_id;
    const previousOwnerNama = existing.owner_nama;
    existing.scope_label = scopeLabel;
    existing.owner_id = actor.id;
    existing.owner_nama = actor.nama;
    existing.owner_role = actor.role;
    existing.owner_whatsapp = actor.no_whatsapp || '';
    existing.claimed_at = claimedAt;
    existing.expires_at = expiresAt;
    existing.updated_at = nowIso();
    writeAudit('takeoverClaim', scope, actor, 'success', 'Claim taken over', previousOwnerId, previousOwnerNama);
    return { success: true, data: { ...existing } };
  }
  // No existing claim - create new (same as claimWrite)
  const newClaim = {
    scope_key: scope,
    scope_label: scopeLabel,
    owner_id: actor.id,
    owner_nama: actor.nama,
    owner_role: actor.role,
    owner_whatsapp: actor.no_whatsapp || '',
    claimed_at: claimedAt,
    expires_at: expiresAt,
    updated_at: nowIso()
  };
  claimState.claims.set(scope, newClaim);
  writeAudit('takeoverClaim', scope, actor, 'success', 'New claim created via takeover', null, null);
  return { success: true, data: { ...newClaim } };
}

// ============================================================================
// CLAIM GATE CHECK
// Returns { allowed: true, scope, scopeLabel } or { allowed: false, response: {...} }
// ============================================================================
function checkClaimGate(action, data, actor) {
  const allowedRoles = ['Gembala', 'Sekretariat', 'Guru'];
  if (allowedRoles.indexOf(actor.role) === -1) {
    return { allowed: false, response: { success: false, code: 'ACTOR_REQUIRED', error: 'Role tidak diizinkan untuk aksi ini' } };
  }

  let scope = '';
  let scopeLabel = '';
  
  if (action === 'submitPresensi') {
    if (!data.tanggal_ibadah || !data.kelas_kategorial) {
      return { allowed: false, response: { success: false, code: 'ACTOR_REQUIRED', error: 'tanggal_ibadah dan kelas_kategorial wajib untuk claim gate' } };
    }
    scope = buildScopeKey('presensi', data.tanggal_ibadah, data.kelas_kategorial);
    scopeLabel = 'Presensi ' + data.tanggal_ibadah + ' - ' + data.kelas_kategorial;
  } else if (action === 'submitTamu') {
    if (!data.tanggal_ibadah || !data.kelas_kategorial) {
      return { allowed: false, response: { success: false, code: 'ACTOR_REQUIRED', error: 'tanggal_ibadah dan kelas_kategorial wajib untuk claim gate' } };
    }
    scope = buildScopeKey('tamu', data.tanggal_ibadah, data.kelas_kategorial);
    scopeLabel = 'Tamu ' + data.tanggal_ibadah + ' - ' + data.kelas_kategorial;
  } else if (action === 'submitPersembahan') {
    if (!data.tanggal_ibadah || !data.kelas_kategorial) {
      return { allowed: false, response: { success: false, code: 'ACTOR_REQUIRED', error: 'tanggal_ibadah dan kelas_kategorial wajib untuk claim gate' } };
    }
    scope = buildScopeKey('persembahan', data.tanggal_ibadah, data.kelas_kategorial);
    scopeLabel = 'Persembahan ' + data.tanggal_ibadah + ' - ' + data.kelas_kategorial;
  } else if (action === 'confirmRoster') {
    if (!data.roster_id) {
      return { allowed: false, response: { success: false, code: 'ACTOR_REQUIRED', error: 'roster_id wajib untuk claim gate' } };
    }
    scope = 'roster:' + String(data.roster_id).trim();
    scopeLabel = 'Roster ' + data.roster_id;
  } else {
    return { allowed: true }; // Not a claim-gated action
  }

  const now = nowMs();
  const claim = claimState.claims.get(scope);

  if (claim && claim.expires_at > now) {
    if (claim.owner_id === actor.id) {
      // Owner - extend claim on write
      claim.expires_at = now + CLAIM_TTL_MS;
      claim.updated_at = nowIso();
      return { allowed: true, scope, scopeLabel };
    } else {
      // Conflict
      return {
        allowed: false,
        response: {
          success: false,
          code: 'CLAIM_CONFLICT',
          error: 'Scope sudah diklaim oleh pengguna lain',
          claim: { ...claim }
        }
      };
    }
  }
  // No active claim - deny, require explicit claim
  const deniedCode = claim ? 'CLAIM_EXPIRED' : 'CLAIM_REQUIRED';
  const deniedError = claim ? 'Klaim menulis diperlukan (klaim kadaluarsa)' : 'Klaim menulis diperlukan';
  return {
    allowed: false,
    response: {
      success: false,
      code: deniedCode,
      error: deniedError,
      claim: claim ? { ...claim } : null
    }
  };
}

// ============================================================================
// DATA FETCHERS (GET)
// ============================================================================
function filterJemaat(kelas) {
  if (!kelas) return seed.jemaat;
  const k = String(kelas).toLowerCase();
  return seed.jemaat.filter(j => String(j.kelas_kategorial).toLowerCase() === k);
}

function filterPresensi(tanggal, kelas) {
  return seed.presensi.filter(p => {
    const matchTanggal = !tanggal || String(p.tanggal_ibadah) === String(tanggal);
    const matchKelas = !kelas || String(p.kelas_kategorial).toLowerCase() === String(kelas).toLowerCase();
    return matchTanggal && matchKelas;
  });
}

function filterTamu(kelas, limit) {
  let rows = seed.tamu;
  if (kelas) {
    const k = String(kelas).toLowerCase();
    rows = rows.filter(t => String(t.kelas_kategorial).toLowerCase() === k);
  }
  const n = parseInt(limit || '50', 10);
  return rows.slice(-n).reverse();
}

function filterPersembahan(tanggal, kelas) {
  return seed.persembahan.filter(p => {
    const matchTanggal = !tanggal || String(p.tanggal_ibadah) === String(tanggal);
    const matchKelas = !kelas || String(p.kelas_kategorial).toLowerCase() === String(kelas).toLowerCase();
    return matchTanggal && matchKelas;
  });
}

function filterDoa(isGembala) {
  if (isGembala) return [...seed.doa].reverse();
  return seed.doa.filter(d => String(d.kategori_doa).toLowerCase() !== 'khusus gembala').map(d => {
    const { id, tanggal_submit, kategori_doa, isi_doa, status_terjawab, anonymous } = d;
    const hidden = anonymous !== undefined && anonymous !== false && anonymous !== '';
    return {
      id, tanggal_submit, kategori_doa, isi_doa, status_terjawab, anonymous,
      nama_pemohon: hidden ? 'Anonim' : d.nama_pemohon,
      no_hp: hidden ? '' : d.no_hp,
    };
  }).reverse();
}

function filterRoster(tanggal) {
  if (!tanggal) return seed.roster;
  return seed.roster.filter(r => String(r.tanggal_ibadah) === String(tanggal));
}

function getBirthdays(daysAhead = 30) {
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0]; // YYYY-MM-DD
  const results = [];

  for (const j of seed.jemaat) {
    if (!j.tanggal_lahir) continue;
    const bDate = new Date(j.tanggal_lahir);
    if (isNaN(bDate.getTime())) continue;

    const birthMonth = bDate.getMonth();
    const birthDay = bDate.getDate();
    const birthYear = bDate.getFullYear();

    let bThisYear = new Date(today.getFullYear(), birthMonth, birthDay);
    let bThisYearStr = bThisYear.toISOString().split('T')[0];
    
    if (bThisYearStr < todayStr) {
      bThisYear = new Date(today.getFullYear() + 1, birthMonth, birthDay);
      bThisYearStr = bThisYear.toISOString().split('T')[0];
    }

    const diffTime = bThisYear.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays >= 0 && diffDays <= daysAhead) {
      const ageAtBirthday = bThisYear.getFullYear() - birthYear;
      results.push({
        nama_lengkap: j.nama_lengkap,
        kelas_kategorial: j.kelas_kategorial,
        tanggal_lahir: bDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
        ulang_tahun_ke: ageAtBirthday,
        sisa_hari: diffDays,
        no_hp: j.no_hp || j.hp_wali
      });
    }
  }

  results.sort((a, b) => a.sisa_hari - b.sisa_hari);
  return results;
}

function getSummaryStats() {
  const jemaat = seed.jemaat;
  const kategorialCounts = {};
  for (const j of jemaat) {
    const k = j.kelas_kategorial || 'Umum';
    kategorialCounts[k] = (kategorialCounts[k] || 0) + 1;
  }
  return {
    total_jemaat_terdata: jemaat.length,
    kategorial_breakdown: kategorialCounts,
    last_updated: nowIso()
  };
}

// ============================================================================
// DATA HANDLERS (POST)
// ============================================================================
function handleAuthLogin(noWhatsapp, pin) {
  const cleanWa = normalizePhone(noWhatsapp);
  const user = seed.users.find(u => normalizePhone(u.no_whatsapp) === cleanWa);

  if (!user) {
    return { success: false, error: 'Nomor WhatsApp belum terdaftar di sistem gereja. Silakan hubungi Sekretariat.' };
  }

  if (user.is_active === false || user.is_active === 0 || String(user.is_active).toLowerCase() === 'false') {
    return { success: false, error: 'Akun tidak aktif. Hubungi Sekretariat.' };
  }

  const inputHash = sha256(pin);
  if (user.pin_hash !== inputHash && user.pin_hash !== pin) {
    return { success: false, error: 'PIN yang dimasukkan salah.' };
  }

  const familyMembers = seed.jemaat.filter(j => 
    normalizePhone(j.no_hp) === cleanWa || normalizePhone(j.hp_wali) === cleanWa
  );

  return {
    success: true,
    user: {
      id: user.id,
      nama: user.nama,
      no_whatsapp: user.no_whatsapp,
      role: user.role,
      kelas_asuhan: user.kelas_asuhan
    },
    familyMembers
  };
}

function handleUpdatePin(noWhatsapp, oldPin, newPin) {
  const cleanWa = normalizePhone(noWhatsapp);
  const userIdx = seed.users.findIndex(u => normalizePhone(u.no_whatsapp) === cleanWa);

  if (userIdx === -1) {
    return { success: false, error: 'Pengguna tidak ditemukan' };
  }

  const user = seed.users[userIdx];
  const oldHash = sha256(oldPin);
  if (user.pin_hash !== oldHash && user.pin_hash !== oldPin) {
    return { success: false, error: 'PIN lama tidak cocok' };
  }

  user.pin_hash = sha256(newPin);
  return { success: true, message: 'PIN berhasil diperbarui' };
}
function handleGetUsers() {
  return { success: true, data: seed.users.map(u => ({
    id: u.id,
    no_whatsapp: u.no_whatsapp,
    nama: u.nama,
    role: u.role,
    kelas_asuhan: u.kelas_asuhan || '',
    is_active: Boolean(u.is_active),
    last_login: u.last_login || ''
  })) };
}

function handleCreateUser(data) {
  const no_whatsapp = normalizePhone(data.no_whatsapp);
  const nama = String(data.nama || '').trim();
  const role = String(data.role || '').trim();
  const kelas_asuhan = String(data.kelas_asuhan || '').trim();
  const pin = data.pin;

  const allowedRoles = ['Jemaat', 'Guru', 'Sekretariat', 'Gembala'];
  if (!no_whatsapp || !nama || !role || !pin) {
    return { success: false, error: 'Field wajib: no_whatsapp, nama, role, pin' };
  }
  if (!allowedRoles.includes(role)) {
    return { success: false, error: 'Role tidak valid. Harus salah satu: Jemaat, Guru, Sekretariat, Gembala' };
  }

  if (String(pin).length !== 6 || !/^\d{6}$/.test(String(pin))) {
    return { success: false, error: 'PIN harus 6 digit angka' };
  }

  const exists = seed.users.find(u => normalizePhone(u.no_whatsapp) === no_whatsapp);
  if (exists) {
    return { success: false, error: 'Nomor WhatsApp sudah terdaftar' };
  }

  let maxNum = 0;
  for (const u of seed.users) {
    const match = String(u.id || '').match(/^USR-(\d+)$/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  const newId = 'USR-' + String(maxNum + 1).padStart(4, '0');

  const pinHash = sha256(pin);
  const now = nowIso();

  const newUser = {
    id: newId,
    no_whatsapp,
    pin_hash: pinHash,
    nama,
    role,
    kelas_asuhan,
    is_active: true,
    last_login: ''
  };
  seed.users.push(newUser);

  return {
    success: true,
    data: {
      user: {
        id: newId,
        no_whatsapp,
        nama,
        role,
        kelas_asuhan,
        is_active: true,
        last_login: ''
      }
    }
  };
}

function handleResetPin(user_id, new_pin) {
  if (!user_id || !new_pin) {
    return { success: false, error: 'user_id dan new_pin wajib diisi' };
  }

  if (String(new_pin).length !== 6 || !/^\d{6}$/.test(String(new_pin))) {
    return { success: false, error: 'PIN harus 6 digit angka' };
  }

  const userIdx = seed.users.findIndex(u => u.id === user_id);
  if (userIdx === -1) {
    return { success: false, error: 'Pengguna tidak ditemukan' };
  }

  const no_whatsapp = seed.users[userIdx].no_whatsapp;
  seed.users[userIdx].pin_hash = sha256(new_pin);

  return { success: true, data: { id: user_id, no_whatsapp } };
}

function handleSetUserActive(user_id, is_active, actor_whatsapp) {
  if (!user_id || is_active === undefined) {
    return { success: false, error: 'user_id dan is_active wajib diisi' };
  }

  const userIdx = seed.users.findIndex(u => u.id === user_id);
  if (userIdx === -1) {
    return { success: false, error: 'Pengguna tidak ditemukan' };
  }

  // Tolak menonaktifkan akun sendiri
  if (actor_whatsapp && is_active === false) {
    const actorClean = normalizePhone(actor_whatsapp);
    const targetClean = normalizePhone(seed.users[userIdx].no_whatsapp);
    if (actorClean === targetClean) {
      return { success: false, error: 'Tidak dapat menonaktifkan akun sendiri' };
    }
  }

  seed.users[userIdx].is_active = is_active;

  return { success: true, data: { id: user_id, is_active } };
}

function handleGenerateUsersFromJemaat() {
  const jemaatList = seed.jemaat;
  const usersList = seed.users;

  const existingPhones = new Set();
  for (const u of usersList) {
    existingPhones.add(normalizePhone(u.no_whatsapp));
  }

  let created = 0;
  let skippedExisting = 0;
  let skippedNoPhone = 0;
  let skippedDuplicatePhone = 0;
  const createdUsers = [];
  const batchPhones = new Set();

  let maxNum = 0;
  for (const u of usersList) {
    const match = String(u.id || '').match(/^USR-(\d+)$/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }

  const newUsers = [];

  for (const j of jemaatList) {
    const phone = j.no_hp ? normalizePhone(j.no_hp) : (j.hp_wali ? normalizePhone(j.hp_wali) : '');
    if (!phone) {
      skippedNoPhone++;
      continue;
    }

    if (existingPhones.has(phone) || batchPhones.has(phone)) {
      if (existingPhones.has(phone)) skippedExisting++;
      else skippedDuplicatePhone++;
      continue;
    }

    const dob = j.tanggal_lahir;
    let pin = '123456';
    if (dob) {
      let dobStr;
      if (dob instanceof Date) {
        dobStr = dob.toISOString().split('T')[0]; // YYYY-MM-DD
      } else {
        dobStr = String(dob).slice(0, 10);
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(dobStr)) {
        pin = dobStr.slice(8, 10) + dobStr.slice(5, 7) + dobStr.slice(2, 4); // ddmmyy
      }
    }

    maxNum++;
    const newId = 'USR-' + String(maxNum).padStart(4, '0');
    const pinHash = sha256(pin);

    newUsers.push({
      id: newId,
      no_whatsapp: phone,
      pin_hash: pinHash,
      nama: j.nama_lengkap,
      role: 'Jemaat',
      kelas_asuhan: '',
      is_active: true,
      last_login: ''
    });

    created++;
    batchPhones.add(phone);
    existingPhones.add(phone);
    createdUsers.push({ id: newId, no_whatsapp: phone, nama: j.nama_lengkap });
  }

  seed.users.push(...newUsers);

  return {
    success: true,
    data: {
      created,
      skippedExisting,
      skippedNoPhone,
      skippedDuplicatePhone,
      createdUsers
    }
  };
}

function handleSubmitPresensi(data) {
  // Check if PresensiSesi is Final for this tanggal/kelas
  const sesi = extendedState.presensiSesi.find(s =>
    s.tanggal_ibadah === data.tanggal_ibadah &&
    s.kelas_kategorial === data.kelas_kategorial &&
    s.status === 'Final'
  );
  if (sesi) {
    return { success: false, code: 'PRESENSI_LOCKED', error: 'Presensi sudah difinalisasi, tidak dapat mengubah data' };
  }

  const records = data.records || [];
  const timestamp = nowIso();
  let insertedCount = 0;
  let updatedCount = 0;

  for (const rec of records) {
    const existing = seed.presensi.find(r =>
      String(r.tanggal_ibadah) === String(data.tanggal_ibadah) &&
      String(r.kelas_kategorial) === String(data.kelas_kategorial) &&
      String(r.jemaat_id) === String(rec.jemaat_id));
    if (existing) {
      existing.nama_jemaat = rec.nama_jemaat;
      existing.status_kehadiran = rec.status_kehadiran;
      existing.guru_pencatat = data.guru_pencatat;
      existing.waktu_submit = timestamp;
      updatedCount++;
    } else {
      const id = 'PRS-' + Math.random().toString(36).substring(2, 10).toUpperCase();
      seed.presensi.push({
        id,
        tanggal_ibadah: data.tanggal_ibadah,
        kelas_kategorial: data.kelas_kategorial,
        jemaat_id: rec.jemaat_id,
        nama_jemaat: rec.nama_jemaat,
        status_kehadiran: rec.status_kehadiran,
        guru_pencatat: data.guru_pencatat,
        waktu_submit: timestamp
      });
      insertedCount++;
    }
  }

  return { success: true, insertedCount, updatedCount, message: 'Presensi kelas berhasil disimpan' };
}

function handleSubmitTamu(data) {
  const id = 'TMU-' + Math.random().toString(36).substring(2, 10).toUpperCase();
  seed.tamu.push({
    id,
    tanggal_ibadah: data.tanggal_ibadah,
    kelas_kategorial: data.kelas_kategorial,
    nama_tamu: data.nama_tamu,
    no_hp: data.no_hp || '',
    alamat: data.alamat || '',
    diantar_oleh: data.diantar_oleh || '',
    guru_pencatat: data.guru_pencatat || '',
    status_followup: 'Menunggu Follow-up',
    catatan_pastoral: data.catatan || ''
  });
  return { success: true, id, message: 'Data tamu baru berhasil dicatat' };
}

function handleSubmitPersembahan(data) {
  const id = 'PSB-' + Math.random().toString(36).substring(2, 10).toUpperCase();
  seed.persembahan.push({
    id,
    tanggal_ibadah: data.tanggal_ibadah,
    kelas_kategorial: data.kelas_kategorial,
    nominal_rupiah: Number(data.nominal_rupiah || 0),
    guru_pencatat: data.guru_pencatat,
    status_setor_bendahara: 'Sudah Disetor',
    waktu_submit: nowIso(),
    kategori: data.kategori || '',
    metode: data.metode || '',
    bukti_url: data.bukti_url || '',
    catatan: data.catatan || '',
    verified_by: '',
    verified_at: ''
  });
  return { success: true, id, message: 'Persembahan kelas berhasil dicatat' };
}

function handleSubmitDoa(data) {
  if (data.anonymous !== undefined && typeof data.anonymous !== 'boolean') {
    return { success: false, error: 'anonymous harus berupa boolean' };
  }
  const id = 'DOA-' + Math.random().toString(36).substring(2, 10).toUpperCase();
  seed.doa.push({
    id,
    tanggal_submit: nowIso(),
    nama_pemohon: data.nama_pemohon,
    no_hp: data.no_hp || '',
    kategori_doa: data.kategori_doa || 'Umum',
    isi_doa: data.isi_doa,
    status_terjawab: prayerStatusContract.canonical.active,
    catatan_pastoral: data.catatan_pastoral || '',
    anonymous: data.anonymous ?? false
  });
  return { success: true, id, message: 'Pokok doa berhasil diterima' };
}

function handleUpdateDoaStatus(id, statusTerjawab) {
  if (!Object.values(prayerStatusContract.canonical).includes(statusTerjawab)) {
    return { success: false, error: 'status_terjawab tidak valid' };
  }
  const row = seed.doa.find(d => d.id === id);
  if (!row) {
    return { success: false, error: 'Pokok doa tidak ditemukan' };
  }
  row.status_terjawab = statusTerjawab;
  return { success: true, message: 'Status pokok doa diperbarui' };
}
function getSiteContent() {
  return seed.siteContent && typeof seed.siteContent === 'object' ? seed.siteContent : {};
}

function handleUpdateSiteContent(data) {
  const content = data.content;
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    return { success: false, error: 'Field content harus berupa objek.' };
  }
  if (!seed.siteContent || typeof seed.siteContent !== 'object') seed.siteContent = {};
  Object.assign(seed.siteContent, content);
  return { success: true, updatedCount: Object.keys(content).length, message: 'Konten situs berhasil disimpan' };
}

function handleConfirmRoster(rosterId, status) {
  const idx = seed.roster.findIndex(r => r.id === rosterId);
  if (idx === -1) {
    return { success: false, error: 'Jadwal roster tidak ditemukan' };
  }
  seed.roster[idx].status_konfirmasi = status;
  seed.roster[idx].waktu_konfirmasi = nowIso();
  return { success: true, message: 'Konfirmasi tugas berhasil disimpan: ' + status };
}

const JEMAAT_CONTENT = {
  pengumuman: { prefix: 'PGM', fields: ['judul', 'isi', 'tanggal', 'aktif'] },
  kegiatan: { prefix: 'KGT', fields: ['judul', 'deskripsi', 'tanggal', 'lokasi', 'gambar'] },
  renungan: { prefix: 'RNG', fields: ['tanggal', 'judul', 'ayat', 'isi'] },
};

function listJemaatContent(name) {
  const rows = Array.isArray(seed[name]) ? seed[name] : [];
  return [...rows].sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));
}

function saveJemaatContent(name, data) {
  const conf = JEMAAT_CONTENT[name];
  if (!seed[name] || !Array.isArray(seed[name])) seed[name] = [];
  const rows = seed[name];
  const tanggal = String(data.tanggal || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return { success: false, error: 'Tanggal wajib berformat YYYY-MM-DD.' };
  const record = {};
  for (const field of conf.fields) {
    if (field === 'aktif') record[field] = data[field] !== false && data[field] !== 'false';
    else record[field] = String(data[field] ?? '');
  }
  if (data.id) {
    const idx = rows.findIndex(r => r.id === data.id);
    if (idx < 0) return { success: false, error: 'Data tidak ditemukan.' };
    rows[idx] = { ...rows[idx], ...record };
    return { success: true, id: data.id, updated: true, message: 'Data berhasil diperbarui' };
  }
  const id = conf.prefix + '-' + Math.random().toString(36).slice(2, 10).toUpperCase();
  rows.push({ id, ...record });
  return { success: true, id, inserted: true, message: 'Data berhasil disimpan' };
}

function deleteJemaatContent(name, id) {
  const rows = Array.isArray(seed[name]) ? seed[name] : [];
  const idx = rows.findIndex(r => String(r.id) === String(id));
  if (idx < 0) return { success: false, error: 'Data tidak ditemukan.' };
  rows.splice(idx, 1);
  return { success: true, deleted: 1, message: 'Data berhasil dihapus' };
}

// ============================================================================
// HTTP SERVER
// ============================================================================
const server = http.createServer(async (req, res) => {
  if (!req.url.startsWith('/exec')) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }

  const query = parseQuery(req.url);
  const apiKey = query.apiKey;

  if (req.method === 'GET') {
    const action = query.action;

    if (action !== 'ping' && apiKey !== MOCK_GAS_KEY) {
      return jsonResponse(res, { success: false, error: 'Unauthorized: Invalid API Key' }, 401);
    }

    switch (action) {
      case 'ping':
        return jsonResponse(res, { success: true, message: 'GBI Baitani Portal API Online', timestamp: nowIso() });

      case 'getUsers':
        return jsonResponse(res, handleGetUsers());

      case 'getJemaat':
        return jsonResponse(res, { success: true, data: filterJemaat(query.kelas) });

      case 'getPresensi':
        return jsonResponse(res, { success: true, data: filterPresensi(query.tanggal, query.kelas) });

      case 'getTamu':
        return jsonResponse(res, { success: true, data: filterTamu(query.kelas, query.limit) });

      case 'getPersembahan':
        return jsonResponse(res, { success: true, data: filterPersembahan(query.tanggal, query.kelas) });

      case 'getPokokDoa':
        return jsonResponse(res, { success: true, data: filterDoa(query.role === 'Gembala') });

      case 'getRoster':
        return jsonResponse(res, { success: true, data: filterRoster(query.tanggal) });

      case 'getBirthdays':
        return jsonResponse(res, { success: true, data: getBirthdays(parseInt(query.days || '30', 10)) });

      case 'getSummaryStats':
        return jsonResponse(res, { success: true, data: getSummaryStats() });

      case 'getSiteContent':
        return jsonResponse(res, { success: true, data: getSiteContent() });

      case 'getPengumuman':
        return jsonResponse(res, { success: true, data: listJemaatContent('pengumuman') });

      case 'getKegiatan':
        return jsonResponse(res, { success: true, data: listJemaatContent('kegiatan') });

      case 'getRenungan':
        return jsonResponse(res, { success: true, data: listJemaatContent('renungan') });

      case 'getClaim':
        return jsonResponse(res, handleGetClaim(query.scope));

      case 'getManage':
        const entity = query.entity;
        if (!entity) return jsonResponse(res, { success: false, error: 'entity parameter required' }, 400);
        // Remove action/entity/apiKey from params (action=getManage must not filter audit)
        const { entity: _, apiKey: __, action: ___, ...params } = query;
        return jsonResponse(res, handleGetManage(entity, params));

      default:
        return jsonResponse(res, { success: false, error: 'Unknown GET action: ' + action }, 400);
    }
  }

  if (req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      let parsed;
      try {
        parsed = JSON.parse(body || '{}');
      } catch {
        return jsonResponse(res, { success: false, error: 'Invalid JSON body' }, 400);
      }

      const apiKeyPost = parsed.apiKey;
      if (apiKeyPost !== MOCK_GAS_KEY) {
        return jsonResponse(res, { success: false, error: 'Unauthorized: Invalid API Key' }, 401);
      }

      const action = parsed.action;
      const data = parsed.data || {};
      const actor = data.actor || null;

      // Actions that do NOT require actor validation
      const noActorActions = ['authLogin', 'appendJemaat', 'repairJemaatText'];
      const requiresActor = !noActorActions.includes(action);

      if (requiresActor) {
        const actorVal = validateActor(actor);
        if (!actorVal.valid) {
          return jsonResponse(res, { success: false, code: 'ACTOR_REQUIRED', error: actorVal.error }, 200);
        }
      }

      // Claim gate for collaborative write actions
      let claimGateResult = null;
      if (requiresActor && ['submitPresensi', 'submitTamu', 'submitPersembahan', 'confirmRoster'].includes(action)) {
        claimGateResult = checkClaimGate(action, data, actor);
        if (!claimGateResult.allowed) {
          const denyResp = claimGateResult.response;
          const denyScope = denyResp.claim ? denyResp.claim.scope_key : '';
          const denyDetail = denyResp.code + ': ' + denyResp.error;
          const denyPrevOwner = denyResp.claim ? denyResp.claim.owner_id : '';
          const denyPrevOwnerNama = denyResp.claim ? denyResp.claim.owner_nama : '';
          writeAudit(action, denyScope, actor, 'denied', denyDetail, denyPrevOwner, denyPrevOwnerNama);
          return jsonResponse(res, denyResp, 200);
        }
      }

      let result;

      switch (action) {
        case 'authLogin':
          result = handleAuthLogin(data.no_whatsapp, data.pin);
          break;

        case 'updatePin':
          result = handleUpdatePin(data.no_whatsapp, data.old_pin, data.new_pin);
          break;

        case 'createUser':
          result = handleCreateUser(data);
          break;

        case 'resetPin':
          result = handleResetPin(data.user_id, data.new_pin);
          break;

        case 'setUserActive':
          result = handleSetUserActive(data.user_id, data.is_active, data.actor_whatsapp);
          break;

        case 'generateUsersFromJemaat':
          result = handleGenerateUsersFromJemaat();
          break;

        case 'submitPresensi':
          result = handleSubmitPresensi(data);
          break;

        case 'submitTamu':
          result = handleSubmitTamu(data);
          break;

        case 'submitPersembahan':
          result = handleSubmitPersembahan(data);
          break;

        case 'submitDoa':
          result = handleSubmitDoa(data);
          break;

        case 'confirmRoster':
          result = handleConfirmRoster(data.roster_id, data.status_konfirmasi);
          break;

        case 'updateDoaStatus':
          result = handleUpdateDoaStatus(data.id, data.status_terjawab);
          break;

        case 'updateSiteContent':
          result = handleUpdateSiteContent(data);
          break;

        case 'savePengumuman':
          result = saveJemaatContent('pengumuman', data);
          break;
        case 'deletePengumuman':
          result = deleteJemaatContent('pengumuman', data.id);
          break;
        case 'saveKegiatan':
          result = saveJemaatContent('kegiatan', data);
          break;
        case 'deleteKegiatan':
          result = deleteJemaatContent('kegiatan', data.id);
          break;
        case 'saveRenungan':
          result = saveJemaatContent('renungan', data);
          break;
        case 'deleteRenungan':
          result = deleteJemaatContent('renungan', data.id);
          break;

        case 'getClaim':
          result = handleGetClaim(data.scope);
          break;

        case 'claimWrite':
          result = handleClaimWrite(data);
          break;

        case 'heartbeatClaim':
          result = handleHeartbeatClaim(data);
          break;

        case 'releaseClaim':
          result = handleReleaseClaim(data);
          break;

        case 'takeoverClaim':
          result = handleTakeoverClaim(data);
          break;

        case 'manage':
          // Actor already validated above (requiresActor = true for manage)
          const rawOp = String(data.op || '');
          const op = rawOp.includes(':') || !data.entity ? rawOp : `${data.entity}:${rawOp}`;
          const payload = data.payload || {};
          if (!op) {
            result = { success: false, error: 'op parameter required' };
          } else {
            result = handlePostManage(op, payload, actor);
            // Handle PRESENSI_LOCKED error from presensi-sesi:setStatus
            if (!result.success && result.code === 'PRESENSI_LOCKED') {
              return jsonResponse(res, result, 409);
            }
          }
          break;

        default:
          result = { success: false, error: 'Unknown POST action: ' + action };
      }

      // Audit log for write actions
      const writeActions = [
        'updatePin', 'createUser', 'resetPin', 'setUserActive', 'generateUsersFromJemaat',
        'submitPresensi', 'submitTamu', 'submitPersembahan', 'submitDoa',
        'updateSiteContent', 'savePengumuman', 'deletePengumuman',
        'saveKegiatan', 'deleteKegiatan', 'saveRenungan', 'deleteRenungan',
        'updateDoaStatus', 'confirmRoster',
        'manage'
      ];
      if (writeActions.includes(action)) {
        const scopeKey = claimGateResult ? claimGateResult.scope : '';
        const outcome = result && result.success ? 'success' : 'error';
        const detail = result && result.success ? (result.message || 'OK') : (result && result.error ? result.error : 'Unknown error');
        writeAudit(action, scopeKey, actor, outcome, detail, null, null);
      }

      return jsonResponse(res, result);
    });
    return;
  }

  res.writeHead(405);
  res.end('Method Not Allowed');
});

server.listen(PORT, HOST, () => {
  const bound = server.address();
  const actualPort = typeof bound === 'object' && bound ? bound.port : PORT;
  console.log(`Mock GAS server running at http://${HOST}:${actualPort}/exec`);
});