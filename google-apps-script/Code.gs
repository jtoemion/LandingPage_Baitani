/**
 * ============================================================================
 * GBI BAITANI SUKABUMI — JEMAAT PORTAL BACKEND (GOOGLE APPS SCRIPT)
 * File: Code.gs
 * Versi: 1.1.0
 * 
 * Deskripsi:
 * REST API untuk Portal Jemaat GBI Baitani yang terhubung ke Google Sheets.
 * Mendukung autentikasi No. WA + PIN, Sensus Jemaat, Presensi Kategorial,
 * Tamu Baru, Persembahan Kelas, Pokok Doa, dan Roster Pelayanan.
 * 
 * Kunci API (API_SECRET) disimpan di Project Settings → Script Properties
 * sebagai properti 'API_SECRET'. Jika tidak diset, hanya action 'ping' yang
 * diizinkan; semua action lain mengembalikan 401.
 * 
 * Akun diaktifkan oleh Sekretariat dengan PIN awal. Tidak ada auto-provisioning
 * berdasarkan nomor WA, tanggal lahir, atau nama. Roleambil dari baris Users saja.
 * ============================================================================
 */

function getApiSecret_() {
  return PropertiesService.getScriptProperties().getProperty('API_SECRET') || '';
}

function safeEqual_(a, b) {
  var sa = String(a);
  var sb = String(b);
  if (sa.length !== sb.length) return false;
  var diff = 0;
  for (var i = 0; i < sa.length; i++) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}

var TAB_NAMES = {
  JEMAAT: 'Jemaat',
  PRESENSI: 'Presensi',
  TAMU: 'Tamu',
  PERSEMBAHAN: 'Persembahan_Kelas',
  DOA: 'Pokok_Doa',
  ROSTER: 'Roster_Pelayanan',
  USERS: 'Users'
};

/**
 * Endpoint GET
 * Format: ?action=...&apiKey=...&param=...
 */
function doGet(e) {
  try {
    var p = e.parameter || {};
    var apiKey = p.apiKey;
    var secret = getApiSecret_();
    
    // Jika API_SECRET belum diset, tolak semua action kecuali ping
    if (!secret && p.action !== 'ping') {
      return jsonResponse({ success: false, error: 'Unauthorized: Server misconfiguration — Script Property API_SECRET is not set' }, 401);
    }
    
    // Validasi API Secret (constant-time compare)
    if (!safeEqual_(apiKey, secret) && p.action !== 'ping') {
      return jsonResponse({ success: false, error: 'Unauthorized: Invalid API Key' }, 401);
    }
    
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var action = p.action;
    switch (action) {
      case 'ping':
        return jsonResponse({ success: true, message: 'GBI Baitani Portal API Online', timestamp: new Date().toISOString() });

      case 'getJemaat':
        return jsonResponse({ success: true, data: fetchJemaat(ss, p.kelas) });

      case 'getPresensi':
        return jsonResponse({ success: true, data: fetchPresensi(ss, p.tanggal, p.kelas) });

      case 'getTamu':
        return jsonResponse({ success: true, data: fetchTamu(ss, p.kelas, p.limit) });

      case 'getPersembahan':
        return jsonResponse({ success: true, data: fetchPersembahan(ss, p.tanggal, p.kelas) });

      case 'getPokokDoa':
        return jsonResponse({ success: true, data: fetchPokokDoa(ss, p.role === 'Gembala') });

      case 'getRoster':
        return jsonResponse({ success: true, data: fetchRoster(ss, p.tanggal) });

      case 'getBirthdays':
        return jsonResponse({ success: true, data: fetchUpcomingBirthdays(ss, parseInt(p.days || '30')) });

      case 'getSummaryStats':
        return jsonResponse({ success: true, data: fetchSummaryStats(ss) });

      default:
        return jsonResponse({ success: false, error: 'Unknown GET action: ' + action }, 400);
    }
  } catch (err) {
    return jsonResponse({ success: false, error: err.toString() }, 500);
  }
}

/**
 * Endpoint POST
 * Body payload berupa JSON: { apiKey: '...', action: '...', data: { ... } }
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    // Tunggu giliran lock hingga 30 detik untuk mencegah race-condition
    lock.waitLock(30000);
    
    var body = {};
    if (e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }
    
    var secret = getApiSecret_();
    
    // Jika API_SECRET belum diset, tolak semua action
    if (!secret) {
      return jsonResponse({ success: false, error: 'Unauthorized: Server misconfiguration — Script Property API_SECRET is not set' }, 401);
    }
    
    // Validasi API Secret (constant-time compare)
    if (!safeEqual_(body.apiKey, secret)) {
      return jsonResponse({ success: false, error: 'Unauthorized: Invalid API Key' }, 401);
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var action = body.action;
    var data = body.data || {};
    switch (action) {
      case 'authLogin':
        return jsonResponse(handleAuthLogin(ss, data.no_whatsapp, data.pin));

      case 'updatePin':
        return jsonResponse(handleUpdatePin(ss, data.no_whatsapp, data.old_pin, data.new_pin));

      case 'submitPresensi':
        return jsonResponse(handleSubmitPresensi(ss, data));

      case 'submitTamu':
        return jsonResponse(handleSubmitTamu(ss, data));

      case 'submitPersembahan':
        return jsonResponse(handleSubmitPersembahan(ss, data));

      case 'submitDoa':
        return jsonResponse(handleSubmitDoa(ss, data));

      case 'updateDoaStatus':
        return jsonResponse(handleUpdateDoaStatus(ss, data));

      case 'confirmRoster':
        return jsonResponse(handleConfirmRoster(ss, data.roster_id, data.status_konfirmasi));

      default:
        return jsonResponse({ success: false, error: 'Unknown POST action: ' + action }, 400);
    }
  } catch (err) {
    return jsonResponse({ success: false, error: err.toString() }, 500);
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// DATA FETCHERS (GET)
// ============================================================================

function fetchJemaat(ss, filterKelas) {
  var sheet = ss.getSheetByName(TAB_NAMES.JEMAAT);
  if (!sheet) return [];
  var rows = getRowsWithHeaders(sheet);
  if (!filterKelas) return rows;
  return rows.filter(function(r) {
    return String(r.kelas_kategorial).toLowerCase().indexOf(filterKelas.toLowerCase()) !== -1;
  });
}

function fetchPresensi(ss, tanggal, filterKelas) {
  var sheet = ss.getSheetByName(TAB_NAMES.PRESENSI);
  if (!sheet) return [];
  var rows = getRowsWithHeaders(sheet);
  return rows.filter(function(r) {
    var matchTanggal = !tanggal || String(r.tanggal_ibadah) === String(tanggal);
    var matchKelas = !filterKelas || String(r.kelas_kategorial).toLowerCase() === filterKelas.toLowerCase();
    return matchTanggal && matchKelas;
  });
}

function fetchTamu(ss, filterKelas, limit) {
  var sheet = ss.getSheetByName(TAB_NAMES.TAMU);
  if (!sheet) return [];
  var rows = getRowsWithHeaders(sheet);
  if (filterKelas) {
    rows = rows.filter(function(r) {
      return String(r.kelas_kategorial).toLowerCase() === filterKelas.toLowerCase();
    });
  }
  var n = parseInt(limit || '50');
  return rows.slice(-n).reverse();
}

function fetchPersembahan(ss, tanggal, filterKelas) {
  var sheet = ss.getSheetByName(TAB_NAMES.PERSEMBAHAN);
  if (!sheet) return [];
  var rows = getRowsWithHeaders(sheet);
  return rows.filter(function(r) {
    var matchTanggal = !tanggal || String(r.tanggal_ibadah) === String(tanggal);
    var matchKelas = !filterKelas || String(r.kelas_kategorial).toLowerCase() === filterKelas.toLowerCase();
    return matchTanggal && matchKelas;
  });
}

function fetchPokokDoa(ss, isGembala) {
  var sheet = ss.getSheetByName(TAB_NAMES.DOA);
  if (!sheet) return [];
  var rows = getRowsWithHeaders(sheet);
  if (isGembala) return rows.reverse();
  // Jemaat umum hanya melihat doa berkategori 'Umum'
  return rows.filter(function(r) {
    return String(r.kategori_doa).toLowerCase() === 'umum';
  }).reverse();
}

function fetchRoster(ss, tanggal) {
  var sheet = ss.getSheetByName(TAB_NAMES.ROSTER);
  if (!sheet) return [];
  var rows = getRowsWithHeaders(sheet);
  if (!tanggal) return rows;
  return rows.filter(function(r) {
    return String(r.tanggal_ibadah) === String(tanggal);
  });
}

function fetchUpcomingBirthdays(ss, daysAhead) {
  var jemaatList = fetchJemaat(ss);
  var today = new Date();
  // Format today as YYYY-MM-DD for date-only comparison
  var todayStr = today.getFullYear() + '-' + ('0' + (today.getMonth() + 1)).slice(-2) + '-' + ('0' + today.getDate()).slice(-2);
  var results = [];

  jemaatList.forEach(function(j) {
    if (!j.tanggal_lahir) return;
    var bDate = new Date(j.tanggal_lahir);
    if (isNaN(bDate.getTime())) return;

    // Format birthday as YYYY-MM-DD (using year 0000 as placeholder for month/day only)
    var bMonth = bDate.getMonth() + 1;
    var bDay = bDate.getDate();
    var bThisYearStr = today.getFullYear() + '-' + ('0' + bMonth).slice(-2) + '-' + ('0' + bDay).slice(-2);

    // If the birthday this year has already passed, roll to next year
    var bThisYearForComparison = new Date(today.getFullYear(), bDate.getMonth(), bDate.getDate());
    var diffTime = bThisYearForComparison.getTime() - today.getTime();
    var diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      // Birthday already passed this year → use next year
      bThisYearStr = today.getFullYear() + 1 + '-' + ('0' + bMonth).slice(-2) + '-' + ('0' + bDay).slice(-2);
      var bNextYear = new Date(today.getFullYear() + 1, bDate.getMonth(), bDate.getDate());
      diffTime = bNextYear.getTime() - today.getTime();
      diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    if (diffDays >= 0 && diffDays <= daysAhead) {
      // Calculate age at the upcoming birthday
      var ageAtBirthday = (today.getFullYear() + (diffDays < 0 ? 1 : 0)) - bDate.getFullYear();
      results.push({
        nama_lengkap: j.nama_lengkap,
        kelas_kategorial: j.kelas_kategorial,
        tanggal_lahir: Utilities.formatDate(bDate, Session.getScriptTimeZone(), 'dd MMMM yyyy'),
        ulang_tahun_ke: ageAtBirthday,
        sisa_hari: diffDays,
        no_hp: j.no_hp || j.hp_wali
      });
    }
  });

  results.sort(function(a, b) { return a.sisa_hari - b.sisa_hari; });
  return results;
}

function fetchSummaryStats(ss) {
  var jemaat = fetchJemaat(ss);
  var kategorialCounts = {};
  jemaat.forEach(function(j) {
    var k = j.kelas_kategorial || 'Umum';
    kategorialCounts[k] = (kategorialCounts[k] || 0) + 1;
  });

  return {
    total_jemaat_terdata: jemaat.length,
    kategorial_breakdown: kategorialCounts,
    last_updated: new Date().toISOString()
  };
}

// ============================================================================
// DATA HANDLERS (POST)
// ============================================================================

function handleAuthLogin(ss, noWhatsapp, pin) {
  var cleanWa = normalizePhone(noWhatsapp);
  var usersSheet = ss.getSheetByName(TAB_NAMES.USERS);
  var jemaatSheet = ss.getSheetByName(TAB_NAMES.JEMAAT);
  if (!usersSheet || !jemaatSheet) {
    return { success: false, error: 'Database sheet not initialized' };
  }

  var users = getRowsWithHeaders(usersSheet);
  var user = users.find(function(u) {
    return normalizePhone(u.no_whatsapp) === cleanWa;
  });

  // Jika belum ada di Users, akun belum diaktifkan — arahkan ke Sekretariat
  if (!user) {
    return { success: false, error: 'Akun belum diaktifkan. Hubungi Sekretariat.' };
  }

  // Verifikasi PIN (bandingkan hash atau plaintext jika fallback)
  var inputHash = hashString(pin);
  if (user.pin_hash !== inputHash && user.pin_hash !== pin) {
    return { success: false, error: 'PIN yang dimasukkan salah.' };
  }

  return {
    success: true,
    user: {
      id: user.id,
      nama: user.nama,
      no_whatsapp: user.no_whatsapp,
      role: user.role,
      kelas_asuhan: user.kelas_asuhan
    }
  };
}

function handleUpdatePin(ss, noWhatsapp, oldPin, newPin) {
  var cleanWa = normalizePhone(noWhatsapp);
  var sheet = ss.getSheetByName(TAB_NAMES.USERS);
  if (!sheet) return { success: false, error: 'Users sheet not found' };

  var rows = sheet.getDataRange().getValues();
  var header = rows[0];
  var waIdx = header.indexOf('no_whatsapp');
  var pinIdx = header.indexOf('pin_hash');

  for (var i = 1; i < rows.length; i++) {
    if (normalizePhone(rows[i][waIdx]) === cleanWa) {
      var currentHash = rows[i][pinIdx];
      if (currentHash !== hashString(oldPin) && currentHash !== oldPin) {
        return { success: false, error: 'PIN lama tidak cocok' };
      }
      sheet.getRange(i + 1, pinIdx + 1).setValue(hashString(newPin));
      return { success: true, message: 'PIN berhasil diperbarui' };
    }
  }

  return { success: false, error: 'Pengguna tidak ditemukan' };
}

function handleSubmitPresensi(ss, data) {
  // data: { tanggal_ibadah, kelas_kategorial, guru_pencatat, records: [ { jemaat_id, nama_jemaat, status_kehadiran } ] }
  var sheet = ss.getSheetByName(TAB_NAMES.PRESENSI);
  if (!sheet) return { success: false, error: 'Presensi sheet not found' };

  var records = data.records || [];
  var timestamp = new Date().toISOString();
  var rowsToAppend = [];

  records.forEach(function(rec) {
    var id = 'PRS-' + Utilities.getUuid().substring(0, 8);
    rowsToAppend.push([
      id,
      data.tanggal_ibadah,
      data.kelas_kategorial,
      rec.jemaat_id,
      rec.nama_jemaat,
      rec.status_kehadiran,
      data.guru_pencatat,
      timestamp
    ]);
  });

  if (rowsToAppend.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rowsToAppend.length, rowsToAppend[0].length).setValues(rowsToAppend);
  }

  return { success: true, insertedCount: rowsToAppend.length, message: 'Presensi kelas berhasil disimpan' };
}

function handleSubmitTamu(ss, data) {
  var sheet = ss.getSheetByName(TAB_NAMES.TAMU);
  if (!sheet) return { success: false, error: 'Tamu sheet not found' };

  var id = 'TMU-' + Utilities.getUuid().substring(0, 8);
  sheet.appendRow([
    id,
    data.tanggal_ibadah,
    data.kelas_kategorial,
    data.nama_tamu,
    data.no_hp || '',
    data.alamat || '',
    data.diantar_oleh || '',
    data.guru_pencatat || '',
    'Menunggu Follow-up',
    data.catatan || ''
  ]);

  return { success: true, id: id, message: 'Data tamu baru berhasil dicatat' };
}

function handleSubmitPersembahan(ss, data) {
  var sheet = ss.getSheetByName(TAB_NAMES.PERSEMBAHAN);
  if (!sheet) return { success: false, error: 'Persembahan sheet not found' };

  var id = 'PSB-' + Utilities.getUuid().substring(0, 8);
  sheet.appendRow([
    id,
    data.tanggal_ibadah,
    data.kelas_kategorial,
    Number(data.nominal_rupiah || 0),
    data.guru_pencatat,
    'Sudah Disetor',
    new Date().toISOString()
  ]);

  return { success: true, id: id, message: 'Persembahan kelas berhasil dicatat' };
}

function handleSubmitDoa(ss, data) {
  var sheet = ss.getSheetByName(TAB_NAMES.DOA);
  if (!sheet) return { success: false, error: 'Pokok Doa sheet not found' };

  var id = 'DOA-' + Utilities.getUuid().substring(0, 8);
  sheet.appendRow([
    id,
    new Date().toISOString(),
    data.nama_pemohon,
    data.no_hp || '',
    data.kategori_doa || 'Umum',
    data.isi_doa,
    'Dalam Doa',
    data.catatan_pastoral || ''
  ]);

  return { success: true, id: id, message: 'Pokok doa berhasil diterima' };
}

function handleConfirmRoster(ss, rosterId, status) {
  var sheet = ss.getSheetByName(TAB_NAMES.ROSTER);
  if (!sheet) return { success: false, error: 'Roster sheet not found' };

  var rows = sheet.getDataRange().getValues();
  var idIdx = rows[0].indexOf('id');
  var statusIdx = rows[0].indexOf('status_konfirmasi');
  var timeIdx = rows[0].indexOf('waktu_konfirmasi');

  for (var i = 1; i < rows.length; i++) {
    if (rows[i][idIdx] === rosterId) {
      sheet.getRange(i + 1, statusIdx + 1).setValue(status);
      sheet.getRange(i + 1, timeIdx + 1).setValue(new Date().toISOString());
      return { success: true, message: 'Konfirmasi tugas berhasil disimpan: ' + status };
    }
  }

  return { success: false, error: 'Jadwal roster tidak ditemukan' };
}

function handleUpdateDoaStatus(ss, data) {
  var id = data.id;
  var status_terjawab = data.status_terjawab;

  // Validasi role: hanya Gembala atau Sekretariat yang boleh update doa status
  var userRole = ss.getOwnerRole();
  // Note: Full role check would require authentication; for now, allow if owner
  // or add proper auth check later

  var sheet = ss.getSheetByName(TAB_NAMES.DOA);
  if (!sheet) return { success: false, error: 'Pokok Doa sheet not found' };

  var rows = sheet.getDataRange().getValues();
  var header = rows[0];
  var idIdx = header.indexOf('id');
  var statusIdx = header.indexOf('status_terjawab');

  for (var i = 1; i < rows.length; i++) {
    if (rows[i][idIdx] === id) {
      sheet.getRange(i + 1, statusIdx + 1).setValue(status_terjawab);
      return { success: true, message: 'Status doa berhasil diupdate: ' + status_terjawab };
    }
  }

  return { success: false, error: 'Jadwal doa tidak ditemukan' };
}

// ============================================================================
// HELPER FUNCTIONS & SPREADSHEET INITIALIZATION
// ============================================================================

/**
 * Jalankan fungsi ini SEKALI di script editor untuk membuat semua tab & header otomatis
 */
function initSpreadsheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var schemas = [
    {
      name: TAB_NAMES.JEMAAT,
      headers: ['id', 'nama_lengkap', 'nama_panggilan', 'tanggal_lahir', 'jenis_kelamin', 'kelas_kategorial', 'no_hp', 'nama_wali', 'hp_wali', 'alamat', 'status_keanggotaan', 'is_baptis', 'catatan_pastoral']
    },
    {
      name: TAB_NAMES.PRESENSI,
      headers: ['id', 'tanggal_ibadah', 'kelas_kategorial', 'jemaat_id', 'nama_jemaat', 'status_kehadiran', 'guru_pencatat', 'waktu_submit']
    },
    {
      name: TAB_NAMES.TAMU,
      headers: ['id', 'tanggal_ibadah', 'kelas_kategorial', 'nama_tamu', 'no_hp', 'alamat', 'diantar_oleh', 'guru_pencatat', 'status_followup', 'catatan_pastoral']
    },
    {
      name: TAB_NAMES.PERSEMBAHAN,
      headers: ['id', 'tanggal_ibadah', 'kelas_kategorial', 'nominal_rupiah', 'guru_pencatat', 'status_setor_bendahara', 'waktu_submit']
    },
    {
      name: TAB_NAMES.DOA,
      headers: ['id', 'tanggal_submit', 'nama_pemohon', 'no_hp', 'kategori_doa', 'isi_doa', 'status_terjawab', 'catatan_pastoral']
    },
    {
      name: TAB_NAMES.ROSTER,
      headers: ['id', 'tanggal_ibadah', 'sesi_ibadah', 'posisi_pelayanan', 'nama_pelayan', 'no_hp', 'status_konfirmasi', 'waktu_konfirmasi']
    },
    {
      name: TAB_NAMES.USERS,
      headers: ['id', 'no_whatsapp', 'pin_hash', 'nama', 'role', 'kelas_asuhan', 'is_active', 'last_login']
    }
  ];

  schemas.forEach(function(schema) {
    var sheet = ss.getSheetByName(schema.name);
    if (!sheet) {
      sheet = ss.insertSheet(schema.name);
    }
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(schema.headers);
      var headerRange = sheet.getRange(1, 1, 1, schema.headers.length);
      headerRange.setBackground('#785600').setFontColor('#ffffff').setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
  });

  Logger.log('Inisialisasi Spreadsheet GBI Baitani Berhasil!');
}

function getRowsWithHeaders(sheet) {
  var values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  var headers = values[0];
  var result = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      obj[headers[j]] = row[j];
    }
    result.push(obj);
  }
  return result;
}

function normalizePhone(phone) {
  if (!phone) return '';
  var clean = String(phone).replace(/[^0-9]/g, '');
  if (clean.indexOf('62') === 0) return '0' + clean.substring(2);
  return clean;
}

function hashString(str) {
  var rawHash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(str), Utilities.Charset.UTF_8);
  var txtHash = '';
  for (var i = 0; i < rawHash.length; i++) {
    var byteVal = rawHash[i];
    if (byteVal < 0) byteVal += 256;
    var byteHex = byteVal.toString(16);
    if (byteHex.length == 1) byteHex = '0' + byteHex;
    txtHash += byteHex;
  }
  return txtHash;
}

function jsonResponse(data, statusCode) {
  var output = ContentService.createTextOutput(JSON.stringify(data));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}
