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
  // Use date-only comparison in local time to avoid midnight-vs-now inconsistency
  const todayStr = today.toISOString().split('T')[0]; // YYYY-MM-DD
  const results = [];

  for (const j of seed.jemaat) {
    if (!j.tanggal_lahir) continue;
    const bDate = new Date(j.tanggal_lahir);
    if (isNaN(bDate.getTime())) continue;

    const birthMonth = bDate.getMonth();
    const birthDay = bDate.getDate();
    const birthYear = bDate.getFullYear();

    // Try this year's birthday
    let bThisYear = new Date(today.getFullYear(), birthMonth, birthDay);
    let bThisYearStr = bThisYear.toISOString().split('T')[0];
    
    // If already passed this year, roll to next year
    if (bThisYearStr < todayStr) {
      bThisYear = new Date(today.getFullYear() + 1, birthMonth, birthDay);
      bThisYearStr = bThisYear.toISOString().split('T')[0];
    }

    const diffTime = bThisYear.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays >= 0 && diffDays <= daysAhead) {
      // Calculate age at the upcoming birthday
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
    last_updated: new Date().toISOString()
  };
}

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

function handleSubmitPresensi(data) {
  const records = data.records || [];
  const timestamp = new Date().toISOString();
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
    waktu_submit: new Date().toISOString()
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
    tanggal_submit: new Date().toISOString(),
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
  seed.roster[idx].waktu_konfirmasi = new Date().toISOString();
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
        return jsonResponse(res, { success: true, message: 'GBI Baitani Portal API Online', timestamp: new Date().toISOString() });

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

      switch (action) {
        case 'authLogin':
          return jsonResponse(res, handleAuthLogin(data.no_whatsapp, data.pin));

        case 'updatePin':
          return jsonResponse(res, handleUpdatePin(data.no_whatsapp, data.old_pin, data.new_pin));

        case 'submitPresensi':
          return jsonResponse(res, handleSubmitPresensi(data));

        case 'submitTamu':
          return jsonResponse(res, handleSubmitTamu(data));

        case 'submitPersembahan':
          return jsonResponse(res, handleSubmitPersembahan(data));

        case 'submitDoa':
          return jsonResponse(res, handleSubmitDoa(data));

        case 'confirmRoster':
          return jsonResponse(res, handleConfirmRoster(data.roster_id, data.status_konfirmasi));

        case 'updateDoaStatus':
          return jsonResponse(res, handleUpdateDoaStatus(data.id, data.status_terjawab));

        case 'updateSiteContent':
          return jsonResponse(res, handleUpdateSiteContent(data));

        case 'savePengumuman':
          return jsonResponse(res, saveJemaatContent('pengumuman', data));
        case 'deletePengumuman':
          return jsonResponse(res, deleteJemaatContent('pengumuman', data.id));
        case 'saveKegiatan':
          return jsonResponse(res, saveJemaatContent('kegiatan', data));
        case 'deleteKegiatan':
          return jsonResponse(res, deleteJemaatContent('kegiatan', data.id));
        case 'saveRenungan':
          return jsonResponse(res, saveJemaatContent('renungan', data));
        case 'deleteRenungan':
          return jsonResponse(res, deleteJemaatContent('renungan', data.id));

        default:
          return jsonResponse(res, { success: false, error: 'Unknown POST action: ' + action }, 400);
      }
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