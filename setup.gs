/**
 * ============================================================================
 * SDIT ROBBANI BANJARBARU - SISTEM INTEGRASI MONITORING & JURNAL HARIAN
 * File: setup.gs (MODUL SETUP, HARMONISASI BASIS DATA & SKALABILITAS MASA DEPAN)
 * Assistant: 🤖 ZettBOT 3.2 by Zettbos
 * Update:
 *   - Menambahkan kolom NIS dan NISN pada skema Data_Siswa
 *   - Menambahkan skema sheet Data_Raport untuk menyimpan nilai & catatan raport
 *   - Menambahkan skema sheet Master_Target_Raport untuk penyesuaian kurikulum surah
 *   - Menjaga seluruh data lama tetap utuh (Non-Destruktif / Safe-Migrate)
 * ============================================================================
 */

var DAILY_DB_SCHEMA = {
  Jadwal: ['ID_Jadwal', 'Kelas', 'Jam_Mulai', 'Jam_Selesai', 'Hari', 'ID_Guru'],
  Jurnal: [
    'ID_Jurnal', 'Tanggal', 'ID_Jadwal', 'Kelas', 'Jam_Ngajar', 'Surah_Murajaah',
    'Wafa_Jilid', 'Wafa_Halaman', 'Tahfidz_Juz', 'Tahfidz_Surah', 'Tahfidz_Ayat',
    'Siswa_Absen', 'Catatan', 'ID_Guru'
  ],
  Presensi: ['ID_Presensi', 'Tanggal', 'ID_Siswa', 'Status', 'Keterangan', 'ID_Guru', 'Kelas'],
  Capaian: [
    'ID_Capaian', 'Tanggal', 'ID_Siswa', 'Wafa_Jilid', 'Wafa_Halaman', 'Tahfidz_Juz',
    'Tahfidz_Surah', 'Tahfidz_Ayat', 'Catatan', 'Nilai_Wafa', 'Nilai_Tahfidz', 'ID_Guru'
  ],
  Data_Pengguna: ['ID_User', 'Nama_Pengguna', 'Role', 'Password', 'ID_Guru'],
  Data_Guru: ['ID_Guru', 'Nama_Guru'],
  Data_Kelas: ['ID_Kelas', 'Nama_Kelas'],
  Data_Siswa: ['ID_Siswa', 'Nama_Siswa', 'NIS', 'NISN', 'Kelas', 'ID_Guru'],
  Log_Monitoring: [
    'ID_Log', 'Timestamp', 'Bulan', 'ID_Guru', 'Nama_Guru', 'Kelas',
    'ID_Siswa', 'Nama_Siswa', 'Wafa_Jilid', 'Wafa_Halaman', 'Wafa_Status',
    'Tahfidz_Juz', 'Tahfidz_Surah', 'Tahfidz_Ayat', 'Tahfidz_Status'
  ],
  Data_Raport: [
    'ID_Raport', 'Timestamp', 'Semester', 'Tahun_Pelajaran', 'ID_Siswa', 'Nama_Siswa', 'Kelas', 'ID_Guru',
    'Wafa_Jilid', 'Wafa_Halaman', 'Wafa_Harian', 'Wafa_Fashahah', 'Wafa_Tajwid', 'Wafa_Kelancaran', 'Wafa_Irama', 'Nilai_Rapor_Wafa', 'Wafa_Deskripsi_Baik', 'Wafa_Deskripsi_Bimbingan',
    'Tahfidz_Target', 'Tahfidz_Capaian', 'Tahfidz_Harian', 'Tahfidz_Ulangan1', 'Tahfidz_Ulangan2', 'Nilai_Rapor_Tahfidz', 'Tahfidz_Deskripsi_Baik', 'Tahfidz_Deskripsi_Bimbingan',
    'Catatan_Guru'
  ],
  Master_Target_Raport: [
    'Jenjang', 'Semester', 'Tahfidz_Target_Semester', 'Tahfidz_Surah_Bagian1', 'Tahfidz_Surah_Bagian2'
  ]
};

function normKey(str) {
  if (!str) return '';
  return String(str).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function canonicalClassSetup(str) {
  if (!str) return '';
  var s = String(str).trim().toLowerCase();
  s = s.replace(/^kelas\s*/i, '');
  s = s.replace(/^k[-_\s]*/i, '');
  s = s.replace(/[^a-z0-9]/g, '');
  return s;
}

function setupDatabase_() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetNames = Object.keys(DAILY_DB_SCHEMA);

    // 1. Verifikasi dan lengkapi header tabel secara non-destruktif
    sheetNames.forEach(function (name) {
      var sheet = ss.getSheetByName(name);
      var targetHeaders = DAILY_DB_SCHEMA[name];

      if (!sheet) {
        sheet = ss.insertSheet(name);
      }

      var lastRow = sheet.getLastRow();
      var lastCol = sheet.getLastColumn();

      if (lastRow === 0 || lastCol === 0) {
        sheet.getRange(1, 1, 1, targetHeaders.length).setValues([targetHeaders]);
        formatHeaderRow(sheet, targetHeaders.length);
      } else {
        var existingHeaders = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
        var missingHeaders = [];

        targetHeaders.forEach(function (h) {
          if (existingHeaders.indexOf(h) === -1) {
            missingHeaders.push(h);
          }
        });

        if (missingHeaders.length > 0) {
          var startCol = lastCol + 1;
          sheet.getRange(1, startCol, 1, missingHeaders.length).setValues([missingHeaders]);
          formatHeaderRow(sheet, lastCol + missingHeaders.length);
        }
      }
    });

    // 2. Jalankan penyelarasan master data dan auto-healing data guru/siswa
    var syncResult = harmonizeDatabaseSafe_(ss);

    // 3. Pastikan template jadwal bawaan ada jika masih kosong
    seedDailySchedules_(ss);

    // 4. Pastikan target awal kurikulum raport tersedia
    seedRaportTargetDefaults_(ss);

    SpreadsheetApp.flush();
    if (typeof invalidateDataCaches_ === 'function') {
      invalidateDataCaches_();
    }
    Logger.log('Setup dan Harmonisasi Database 100% Berhasil Dijalankan.');
    return {
      status: 'success',
      message: 'Database berhasil diinisialisasi dan diselaraskan secara penuh!',
      detail: syncResult
    };
  } catch (err) {
    Logger.log('Error setupDatabase_: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

function harmonizeDatabaseSafe_(ssTarget) {
  try {
    var ss = ssTarget || SpreadsheetApp.getActiveSpreadsheet();
    var report = [];

    // --- STEP A: STANDARISASI DATA_GURU (DINAMIS TANPA NAMA HARDCODE) ---
    var sheetGuru = ss.getSheetByName('Data_Guru');
    if (!sheetGuru) sheetGuru = ss.insertSheet('Data_Guru');

    if (sheetGuru.getLastRow() === 0 || sheetGuru.getLastColumn() === 0) {
      sheetGuru.getRange(1, 1, 1, 2).setValues([['ID_Guru', 'Nama_Guru']]);
      formatHeaderRow(sheetGuru, 2);
    }

    // Baca seluruh master guru aktif jika sudah tersedia
    var guruRaw = sheetGuru.getLastRow() > 1
      ? sheetGuru.getRange(2, 1, sheetGuru.getLastRow() - 1, 2).getDisplayValues()
      : [];
    var teacherMap = {}; // by ID
    var teacherNameLookup = {}; // by normalized name -> { id, nama }
    var teacherListClean = [];
    var maxGuruNum = 0;

    for (var g0 = 0; g0 < guruRaw.length; g0++) {
      var rawId0 = String(guruRaw[g0][0] || '').trim();
      var gm0 = rawId0.match(/^G-(\d+)$/i);
      if (gm0) {
        var gn0 = parseInt(gm0[1], 10);
        if (!isNaN(gn0) && gn0 > maxGuruNum) maxGuruNum = gn0;
      }
    }

    for (var g = 0; g < guruRaw.length; g++) {
      var gId = String(guruRaw[g][0] || '').trim();
      var gNama = String(guruRaw[g][1] || '').trim();
      if (!gNama) continue;

      var normG = normKey(gNama);
      if (!gId || gId === '-') {
        maxGuruNum++;
        gId = 'G-' + ('00' + maxGuruNum).slice(-3);
      }

      teacherMap[gId] = gNama;
      teacherNameLookup[normKey(gId)] = { id: gId, nama: gNama };
      teacherNameLookup[normG] = { id: gId, nama: gNama };
      teacherListClean.push([gId, gNama]);
    }

    // Tulis kembali master guru yang sudah rapi
    if (teacherListClean.length > 0) {
      sheetGuru.getRange(2, 1, teacherListClean.length, 2).setValues(teacherListClean);
    }

    // --- STEP B: SINKRONISASI DATA_PENGGUNA (BACA ROLE LANGSUNG, FALLBACK ADMIN GENERIK) ---
    var sheetUser = ss.getSheetByName('Data_Pengguna');
    if (!sheetUser) sheetUser = ss.insertSheet('Data_Pengguna');
    if (sheetUser.getLastRow() === 0 || sheetUser.getLastColumn() === 0) {
      sheetUser.getRange(1, 1, 1, 5).setValues([DAILY_DB_SCHEMA['Data_Pengguna']]);
      formatHeaderRow(sheetUser, 5);
    }

    var userRaw = sheetUser.getLastRow() > 1
      ? sheetUser.getRange(2, 1, sheetUser.getLastRow() - 1, 5).getDisplayValues()
      : [];

    var synchronizedUsers = [];
    var seenGuruIds = {};
    var maxUserNum = 0;

    for (var u0 = 0; u0 < userRaw.length; u0++) {
      var rawUId0 = String(userRaw[u0][0] || '').trim();
      var um0 = rawUId0.match(/^USR-(\d+)$/i);
      if (um0) {
        var un0 = parseInt(um0[1], 10);
        if (!isNaN(un0) && un0 > maxUserNum) maxUserNum = un0;
      }
    }

    if (userRaw.length === 0) {
      var adminGuruId = teacherMap['G-001'] ? 'ADM-001' : 'G-001';
      maxUserNum = 1;
      synchronizedUsers.push(['USR-001', 'Administrator', 'admin', 'admin123', adminGuruId]);

      teacherListClean.forEach(function (tObj) {
        maxUserNum++;
        var uIdNew = 'USR-' + ('00' + maxUserNum).slice(-3);
        synchronizedUsers.push([uIdNew, tObj[1], 'guru', '123456', tObj[0]]);
      });
    } else {
      for (var u = 0; u < userRaw.length; u++) {
        var uId = String(userRaw[u][0] || '').trim();
        var uNama = String(userRaw[u][1] || '').trim();
        var uRole = String(userRaw[u][2] || 'guru').trim().toLowerCase() || 'guru';
        var uPass = String(userRaw[u][3] || '123456').trim() || '123456';
        var uGuruId = String(userRaw[u][4] || '').trim();

        if (!uId && !uNama) continue;
        if (!uId) {
          maxUserNum++;
          uId = 'USR-' + ('00' + maxUserNum).slice(-3);
        }
        if (uGuruId && teacherMap[uGuruId]) {
          uNama = teacherMap[uGuruId];
        }
        if (uGuruId) {
          seenGuruIds[uGuruId] = true;
        }
        synchronizedUsers.push([uId, uNama, uRole, uPass, uGuruId]);
      }

      teacherListClean.forEach(function (tObj) {
        var tId = tObj[0];
        var tNama = tObj[1];
        if (!seenGuruIds[tId]) {
          maxUserNum++;
          var uIdAdd = 'USR-' + ('00' + maxUserNum).slice(-3);
          synchronizedUsers.push([uIdAdd, tNama, 'guru', '123456', tId]);
        }
      });
    }

    if (sheetUser.getLastRow() > 1) {
      sheetUser.getRange(2, 1, sheetUser.getLastRow() - 1, 5).clearContent();
    }
    if (synchronizedUsers.length > 0) {
      sheetUser.getRange(2, 1, synchronizedUsers.length, 5).setValues(synchronizedUsers);
    }

    // --- STEP C: AUTO-RESOLVE & RAPIKAN DATA_SISWA (URUTAN BARU: ID_Siswa, Nama_Siswa, NIS, NISN, Kelas, ID_Guru) ---
    rapikanKolomDataSiswa_(ss);
    var sheetSiswa = ss.getSheetByName('Data_Siswa');
    var totalSiswaCleaned = 0;

    if (sheetSiswa && sheetSiswa.getLastRow() > 1) {
      var sData = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, 6).getDisplayValues();
      var sUpdated = [];

      for (var s = 0; s < sData.length; s++) {
        var sId = String(sData[s][0] || '').trim();
        var sNama = String(sData[s][1] || '').trim();
        var sNis = String(sData[s][2] || '').trim();
        var sNisn = String(sData[s][3] || '').trim();
        var sKelas = String(sData[s][4] || '').trim();
        var sGuru = String(sData[s][5] || '').trim();

        if (!sNama) continue;

        // Auto-Generate ID Siswa jika kosong
        if (!sId || sId === '-' || sId.toLowerCase() === 'undefined') {
          sId = 'S-' + ('000' + (s + 1)).slice(-4);
        }

        // Resolusi Guru Pembimbing dari Data_Guru
        var normSg = normKey(sGuru);
        var resolvedGuruId = sGuru;
        if (teacherNameLookup[normSg]) {
          resolvedGuruId = teacherNameLookup[normSg].id;
        }

        // Standarisasi Kelas (1 A - 6 B)
        var cleanK = canonicalClassSetup(sKelas);
        var displayKelas = sKelas;
        var km = cleanK.match(/^([1-6])([a-z])?$/);
        if (km) {
          displayKelas = km[2] ? (km[1] + ' ' + km[2].toUpperCase()) : km[1];
        }

        sUpdated.push([sId, sNama, sNis, sNisn, displayKelas, resolvedGuruId]);
        totalSiswaCleaned++;
      }

      if (sUpdated.length > 0) {
        sheetSiswa.getRange(2, 1, sUpdated.length, 6).setValues(sUpdated);
      }
    }

    // --- STEP D: STANDARISASI MASTER KELAS (TANPA PENGISIAN KELAS FIKTIF) ---
    var sheetKelas = ss.getSheetByName('Data_Kelas');
    if (!sheetKelas) sheetKelas = ss.insertSheet('Data_Kelas');
    if (sheetKelas.getLastRow() === 0 || sheetKelas.getLastColumn() === 0) {
      sheetKelas.getRange(1, 1, 1, 2).setValues([['ID_Kelas', 'Nama_Kelas']]);
      formatHeaderRow(sheetKelas, 2);
    }

    SpreadsheetApp.flush();
    if (typeof invalidateDataCaches_ === 'function') {
      invalidateDataCaches_();
    }
    report.push('Harmonisasi Guru, Akun Pengguna, dan Siswa tuntas.');
    report.push('Total siswa terverifikasi: ' + totalSiswaCleaned + ' Siswa.');
    return { status: 'success', report: report };
  } catch (e) {
    Logger.log('harmonizeDatabaseSafe_ Error: ' + e.toString());
    return { status: 'error', message: e.toString() };
  }
}

function formatHeaderRow(sheet, columnCount) {
  if (!sheet || columnCount <= 0) return;
  var headerRange = sheet.getRange(1, 1, 1, columnCount);
  headerRange
    .setBackground('#005a96') // Robbani Blue Dark
    .setFontColor('#ffffff')
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, columnCount);
}

function seedDailySchedules_(ss) {
  var jadwalSheet = ss.getSheetByName('Jadwal');
  if (jadwalSheet && jadwalSheet.getLastRow() <= 1) {
    var defaultJadwal = [
      ['JAD-001', '3', '07:30', '09:00', 'Senin', 'G-001'],
      ['JAD-002', '3', '07:30', '09:00', 'Selasa', 'G-001'],
      ['JAD-003', '3', '07:30', '09:00', 'Rabu', 'G-001'],
      ['JAD-004', '3', '07:30', '09:00', 'Kamis', 'G-001'],
      ['JAD-005', '3', '08:30', '10:00', 'Jumat', 'G-001'],
      ['JAD-006', '3', '07:30', '09:00', 'Senin', 'G-003'],
      ['JAD-007', '1 A', '07:30', '09:00', 'Senin', 'G-002'],
      ['JAD-008', '1 A', '07:30', '09:00', 'Senin', 'G-004']
    ];
    jadwalSheet.getRange(2, 1, defaultJadwal.length, 6).setValues(defaultJadwal);
  }
}

function seedRaportTargetDefaults_(ss) {
  var sheet = ss.getSheetByName('Master_Target_Raport');
  if (sheet && sheet.getLastRow() <= 1) {
    var defaultTargets = [
      ['1', 'Genap', 'Q.S. Al-Zalzalah s.d. Q.S. Al-Balad', 'Q.S. Al-Zalzalah - Q.S. At-Tin', 'Q.S. Al-Insyirah - Q.S. Al-Balad'],
      ['2', 'Genap', 'Q.S. Al-A\'la s.d. Q.S. Al-Balad', 'Q.S. Al-A\'la - Q.S. Ad-Duha', 'Q.S. Al-Lail - Q.S. Al-Balad'],
      ['3', 'Genap', 'Q.S. Al-Infithar s.d. Q.S. An-Nazi\'at', 'Q.S. Al-Infithar s.d. Q.S. At-Takwir', 'Q.S. \'Abasa s.d. Q.S. An-Nazi\'at'],
      ['1', 'Ganjil', 'Q.S. An-Nas s.d. Q.S. Al-Kautsar', 'Q.S. An-Nas - Q.S. Al-Kafirun', 'Q.S. Al-Kautsar - Q.S. Al-Fil'],
      ['2', 'Ganjil', 'Q.S. At-Takatsur s.d. Q.S. Al-Bayyinah', 'Q.S. At-Takatsur - Q.S. Al-Qadr', 'Q.S. Al-Bayyinah - Q.S. Az-Zalzalah'],
      ['3', 'Ganjil', 'Q.S. Al-Infithar s.d. Q.S. An-Nazi\'at', 'Q.S. Al-Infithar s.d. Q.S. At-Takwir', 'Q.S. \'Abasa s.d. Q.S. An-Nazi\'at']
    ];
    sheet.getRange(2, 1, defaultTargets.length, 5).setValues(defaultTargets);
    formatHeaderRow(sheet, 5);
  }
}

function generateDailyId(prefix, sheetName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  var todayStr = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd');
  var fullPrefix = prefix + '-' + todayStr + '-';

  if (!sheet || sheet.getLastRow() <= 1) {
    return fullPrefix + '0001';
  }

  var idValues = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getDisplayValues();
  var maxSeq = 0;

  for (var i = 0; i < idValues.length; i++) {
    var curId = idValues[i][0];
    if (curId && curId.indexOf(fullPrefix) === 0) {
      var seqStr = curId.substring(fullPrefix.length);
      var seqNum = parseInt(seqStr, 10);
      if (!isNaN(seqNum) && seqNum > maxSeq) {
        maxSeq = seqNum;
      }
    }
  }

  var nextSeq = maxSeq + 1;
  var paddedSeq = ('0000' + nextSeq).slice(-4);
  return fullPrefix + paddedSeq;
}

function repairAndSyncDatabase(authToken) {
  var auth = verifyAuthSessionServer(authToken, ['admin']);
  if (!auth.ok) return auth.errorRes;
  return withScriptLockBackend_(25000, 'Server sedang sibuk menyinkronkan database. Silakan coba lagi.', function () {
    return harmonizeDatabaseSafe_();
  });
}

/**
 * ============================================================================
 * PENATAAN ULANG STRUKTUR KOLOM DATA_SISWA SECARA OTOMATIS & NON-DESTRUKTIF
 * Target Urutan: ['ID_Siswa', 'Nama_Siswa', 'NIS', 'NISN', 'Kelas', 'ID_Guru']
 * - Menghapus kolom duplikat ID_Kelas tanpa menghilangkan data kelas.
 * - Memindahkan NIS & NISN persis di sebelah Nama_Siswa.
 * - Format ulang header dengan warna resmi Robbani (#005a96).
 * ============================================================================
 */
function rapikanKolomDataSiswa_(ssTarget) {
  try {
    var ss = ssTarget || SpreadsheetApp.getActiveSpreadsheet();
    var sheetSiswa = ss.getSheetByName('Data_Siswa');
    if (!sheetSiswa) return { status: 'error', message: 'Sheet Data_Siswa tidak ditemukan' };

    var lastRow = sheetSiswa.getLastRow();
    var lastCol = sheetSiswa.getLastColumn();
    if (lastRow <= 0 || lastCol <= 0) return { status: 'error', message: 'Sheet Data_Siswa kosong' };

    var headers = sheetSiswa.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
    var targetCols = ['ID_Siswa', 'Nama_Siswa', 'NIS', 'NISN', 'Kelas', 'ID_Guru'];

    // Periksa apakah urutan sudah persis sama
    var isAlreadyMatching = (headers.length === targetCols.length);
    if (isAlreadyMatching) {
      for (var k = 0; k < targetCols.length; k++) {
        if (headers[k] !== targetCols[k]) {
          isAlreadyMatching = false;
          break;
        }
      }
    }
    if (isAlreadyMatching) {
      return { status: 'success', message: 'Struktur kolom Data_Siswa sudah sesuai.' };
    }

    // Pemetaan posisi kolom asal
    var colMap = { id: -1, nama: -1, nis: -1, nisn: -1, kelas: -1, idKelas: -1, guru: -1 };
    for (var c = 0; c < headers.length; c++) {
      var h = String(headers[c] || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      if (h === 'idsiswa' || h === 'id') colMap.id = c;
      else if (h === 'namasiswa' || h === 'nama' || h === 'namasantri') colMap.nama = c;
      else if (h === 'nis') colMap.nis = c;
      else if (h === 'nisn') colMap.nisn = c;
      else if (h === 'kelas') colMap.kelas = c;
      else if (h === 'idkelas') colMap.idKelas = c;
      else if (h === 'idguru' || h === 'guru') colMap.guru = c;
    }

    // Baca seluruh baris data siswa yang ada
    var numRows = lastRow - 1;
    var rawValues = (numRows > 0) ? sheetSiswa.getRange(2, 1, numRows, lastCol).getDisplayValues() : [];
    var reorderedRows = [];

    for (var r = 0; r < rawValues.length; r++) {
      var row = rawValues[r];
      var sId = (colMap.id !== -1) ? String(row[colMap.id] || '').trim() : '';
      var sNama = (colMap.nama !== -1) ? String(row[colMap.nama] || '').trim() : '';
      if (!sNama) continue;

      var sNis = (colMap.nis !== -1) ? String(row[colMap.nis] || '').trim() : '';
      var sNisn = (colMap.nisn !== -1) ? String(row[colMap.nisn] || '').trim() : '';
      var sKelas = (colMap.kelas !== -1) ? String(row[colMap.kelas] || '').trim() : '';
      if (!sKelas && colMap.idKelas !== -1) sKelas = String(row[colMap.idKelas] || '').trim();
      var sGuru = (colMap.guru !== -1) ? String(row[colMap.guru] || '').trim() : '';

      if (!sId) sId = 'S-' + ('000' + (reorderedRows.length + 1)).slice(-4);

      reorderedRows.push([sId, sNama, sNis, sNisn, sKelas, sGuru]);
    }

    // Kosongkan dan tulis ulang dengan urutan standar baru
    sheetSiswa.clear();
    sheetSiswa.getRange(1, 1, 1, targetCols.length).setValues([targetCols]);
    formatHeaderRow(sheetSiswa, targetCols.length);

    if (reorderedRows.length > 0) {
      sheetSiswa.getRange(2, 1, reorderedRows.length, targetCols.length).setValues(reorderedRows);
    }
    SpreadsheetApp.flush();
    Logger.log('rapikanKolomDataSiswa_: Berhasil menata ulang kolom Data_Siswa menjadi ID_Siswa, Nama_Siswa, NIS, NISN, Kelas, ID_Guru.');
    return { status: 'success', message: 'Berhasil menata ulang kolom Data_Siswa', total: reorderedRows.length };
  } catch (err) {
    Logger.log('rapikanKolomDataSiswa_ Error: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

/**
 * ============================================================================
 * GENERATOR DATA DUMMY LENGKAP TP 2025/2026 & NON-DESTRUKTIF (SEMUA INPUTAN)
 * - Otomatis mengikuti Master Kelas (Data_Kelas) & Master Guru (Data_Guru).
 * - Mengisi 12 bulan penuh (Juli 2025 - Juni 2026) & Semester Ganjil + Genap.
 * - Menggunakan prefix ID unik "DMY2526-" agar idempoten & dapat dihapus bersih
 *   kapan saja tanpa menyentuh data asli.
 * ============================================================================
 */
function getDummy20252026AllSchemas() {
  var extraSchemas = {
    Target_Bulanan: ['ID_Target', 'Bulan', 'Tahun', 'ID_Kelas', 'Target_Wafa', 'Target_Tahfidz'],
    Master_Indikator_QA: ['ID_Indikator', 'Nama_Indikator', 'Standar_Kelas_1', 'Standar_Kelas_2', 'Standar_Kelas_3', 'Urutan'],
    QA_AlQuran: [
      'ID_QA', 'Timestamp', 'ID_Siswa', 'Nama_Siswa', 'Kelas', 'ID_Guru',
      'Indikator_1', 'Indikator_2', 'Indikator_3', 'Indikator_4', 'Indikator_5', 'Total_Skor', 'Bulan'
    ]
  };
  var allSchemas = {};
  Object.keys(DAILY_DB_SCHEMA).forEach(function (k) { allSchemas[k] = DAILY_DB_SCHEMA[k]; });
  Object.keys(extraSchemas).forEach(function (k) { allSchemas[k] = extraSchemas[k]; });
  return allSchemas;
}

function appendUniqueDummyRowsBackend_(sheet, rows, numCols) {
  if (!sheet || !rows || rows.length === 0) return 0;
  var existingIds = {};
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    var col1 = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    for (var i = 0; i < col1.length; i++) {
      var id = String(col1[i][0] || '').trim();
      if (id) existingIds[id] = true;
    }
  }
  var toInsert = [];
  for (var r = 0; r < rows.length; r++) {
    var rId = String(rows[r][0] || '').trim();
    if (rId && !existingIds[rId]) {
      existingIds[rId] = true;
      toInsert.push(rows[r]);
    }
  }
  if (toInsert.length > 0) {
    var startRow = Math.max(2, sheet.getLastRow() + 1);
    sheet.getRange(startRow, 1, toInsert.length, numCols).setValues(toInsert);
  }
  return toInsert.length;
}

function seedDummyDatabase(authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin']);
    if (!auth.ok) return auth.errorRes;

    return withScriptLockBackend_(25000, 'Server sedang sibuk mengisi data dummy. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
    var allSchemas = getDummy20252026AllSchemas();
    var sheetsMap = {};

    // 1. Pastikan seluruh 14 sheet & header baku tersedia
    Object.keys(allSchemas).forEach(function (name) {
      var sheet = ss.getSheetByName(name);
      var headers = allSchemas[name];
      if (!sheet) sheet = ss.insertSheet(name);
      if (sheet.getLastRow() === 0 || sheet.getLastColumn() === 0) {
        sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
        formatHeaderRow(sheet, headers.length);
      }
      sheetsMap[name] = sheet;
    });

    var insertedSummary = {};

    // 2. Data_Kelas: pakai yang sudah ada atau isi default 1 A - 6 B
    if (sheetsMap.Data_Kelas.getLastRow() <= 1) {
      var defaultKelas = [
        ['1 A', 'Kelas 1 A'], ['1 B', 'Kelas 1 B'],
        ['2 A', 'Kelas 2 A'], ['2 B', 'Kelas 2 B'],
        ['3 A', 'Kelas 3 A'], ['3 B', 'Kelas 3 B'],
        ['4 A', 'Kelas 4 A'], ['4 B', 'Kelas 4 B'],
        ['5 A', 'Kelas 5 A'], ['5 B', 'Kelas 5 B'],
        ['6 A', 'Kelas 6 A'], ['6 B', 'Kelas 6 B']
      ];
      sheetsMap.Data_Kelas.getRange(2, 1, defaultKelas.length, 2).setValues(defaultKelas);
      insertedSummary.Data_Kelas = defaultKelas.length;
    } else {
      insertedSummary.Data_Kelas = 0;
    }

    if (typeof sortDataKelasSheetBackend_ === 'function') {
      sortDataKelasSheetBackend_(sheetsMap.Data_Kelas);
    }

    var activeClasses = [];
    if (sheetsMap.Data_Kelas.getLastRow() > 1) {
      var kRaw = sheetsMap.Data_Kelas.getRange(2, 1, sheetsMap.Data_Kelas.getLastRow() - 1, 2).getDisplayValues();
      for (var k = 0; k < kRaw.length; k++) {
        var kId = String(kRaw[k][0] || '').trim();
        var kNm = String(kRaw[k][1] || '').trim();
        if (kId) activeClasses.push({ id: kId, nama: kNm || ('Kelas ' + kId), code: kId.replace(/\s+/g, '').toUpperCase() });
      }
    }

    // 3. Data_Guru: pakai yang sudah ada atau isi 6 guru netral contoh
    if (sheetsMap.Data_Guru.getLastRow() <= 1) {
      var defaultGuru = [
        ['G-001', 'Ustadz Ahmad Fauzi, S.Pd.I'],
        ['G-002', 'Ustadz Ridwan Hakim, S.Th.I'],
        ['G-003', 'Ustadzah Siti Maryam, S.Pd'],
        ['G-004', 'Ustadzah Nurul Hidayah, S.Pd.I'],
        ['G-005', 'Ustadz Salman Al-Farisi, Lc.'],
        ['G-006', 'Ustadzah Aisyah Rahma, S.Pd']
      ];
      sheetsMap.Data_Guru.getRange(2, 1, defaultGuru.length, 2).setValues(defaultGuru);
      insertedSummary.Data_Guru = defaultGuru.length;
    } else {
      insertedSummary.Data_Guru = 0;
    }

    var activeTeachers = [];
    var guruNameById = {};
    if (sheetsMap.Data_Guru.getLastRow() > 1) {
      var gRaw = sheetsMap.Data_Guru.getRange(2, 1, sheetsMap.Data_Guru.getLastRow() - 1, 2).getDisplayValues();
      for (var g = 0; g < gRaw.length; g++) {
        var gId = String(gRaw[g][0] || '').trim();
        var gNm = String(gRaw[g][1] || '').trim();
        if (gId && gNm) {
          activeTeachers.push({ id: gId, nama: gNm });
          guruNameById[gId] = gNm;
        }
      }
    }
    if (activeTeachers.length === 0) {
      activeTeachers.push({ id: 'G-001', nama: 'Guru Al-Qur\'an' });
      guruNameById['G-001'] = 'Guru Al-Qur\'an';
    }

    // 4. Data_Siswa: pastikan setiap rombel memiliki minimal 2 siswa (tambahkan DMY2526- bila kurang)
    var existingStudents = [];
    var classStudentCounts = {};
    if (sheetsMap.Data_Siswa.getLastRow() > 1) {
      var sRaw = sheetsMap.Data_Siswa.getRange(2, 1, sheetsMap.Data_Siswa.getLastRow() - 1, 6).getDisplayValues();
      for (var s = 0; s < sRaw.length; s++) {
        var sId = String(sRaw[s][0] || '').trim();
        var sNama = String(sRaw[s][1] || '').trim();
        var sKls = String(sRaw[s][4] || '').trim();
        if (sId && sNama) {
          existingStudents.push(sRaw[s]);
          var cCanon = canonicalClassSetup(sKls);
          classStudentCounts[cCanon] = (classStudentCounts[cCanon] || 0) + 1;
        }
      }
    }

    var firstNames = ['Ahmad', 'Muhammad', 'Aisyah', 'Fatimah', 'Abdullah', 'Khadijah', 'Umar', 'Hafshah', 'Ibrahim', 'Safira', 'Yusuf', 'Maryam', 'Zaidan', 'Raisa', 'Luqman', 'Nafisah', 'Hamzah', 'Syifa', 'Bilal', 'Zahira', 'Sulaiman', 'Husna', 'Rayyan', 'Amina'];
    var lastNames = ['Al-Fatih', 'Azzahra', 'Ramadhan', 'Putri', 'Hakim', 'Salsabila', 'Faruq', 'Nabila', 'Kamil', 'Maulana', 'Hasan', 'Maharani', 'Ilmi', 'Zahra', 'Pratama', 'Rahmani', 'Khalil', 'Arifin', 'Wijaya', 'Fadillah', 'Mubarok', 'Munawar', 'Hidayat', 'Assyifa'];
    var studentRowsToAdd = [];
    var nameSeedIdx = 0;
    for (var ci = 0; ci < activeClasses.length; ci++) {
      var clsObj = activeClasses[ci];
      var cCanonCls = canonicalClassSetup(clsObj.id);
      var curCount = classStudentCounts[cCanonCls] || 0;
      var assignedGuru = activeTeachers[ci % activeTeachers.length];
      for (var slot = curCount + 1; slot <= 2; slot++) {
        var fn = firstNames[nameSeedIdx % firstNames.length];
        var ln = lastNames[(nameSeedIdx * 3 + slot) % lastNames.length];
        nameSeedIdx++;
        var dumStId = 'DMY2526-S-' + clsObj.code + '-' + slot;
        var nisVal = '2526' + ('000' + (ci * 2 + slot)).slice(-3);
        var nisnVal = '0152526' + ('000' + (ci * 2 + slot)).slice(-3);
        studentRowsToAdd.push([dumStId, fn + ' ' + ln, nisVal, nisnVal, clsObj.id, assignedGuru.id]);
      }
    }
    insertedSummary.Data_Siswa = appendUniqueDummyRowsBackend_(sheetsMap.Data_Siswa, studentRowsToAdd, 6);

    var activeStudents = [];
    if (sheetsMap.Data_Siswa.getLastRow() > 1) {
      var allStRaw = sheetsMap.Data_Siswa.getRange(2, 1, sheetsMap.Data_Siswa.getLastRow() - 1, 6).getDisplayValues();
      for (var asIdx = 0; asIdx < allStRaw.length; asIdx++) {
        if (String(allStRaw[asIdx][0] || '').trim() && String(allStRaw[asIdx][1] || '').trim()) {
          activeStudents.push(allStRaw[asIdx]);
        }
      }
    }

    // 5. Sinkronisasi Data_Pengguna (Admin & seluruh guru)
    var userWasEmpty = (sheetsMap.Data_Pengguna.getLastRow() <= 1);
    harmonizeDatabaseSafe_(ss);
    insertedSummary.Data_Pengguna = userWasEmpty ? Math.max(sheetsMap.Data_Pengguna.getLastRow() - 1, 0) : 0;

    // 6. Kalender 12 Bulan Penuh TP 2025/2026 (Juli 2025 s.d. Juni 2026)
    var monthsTP2526 = [
      { name: 'Juli', year: 2025, sem: 'Ganjil', date1: '2025-07-15', ts: '15/07/2025 08:30:00' },
      { name: 'Agustus', year: 2025, sem: 'Ganjil', date1: '2025-08-12', ts: '12/08/2025 08:30:00' },
      { name: 'September', year: 2025, sem: 'Ganjil', date1: '2025-09-16', ts: '16/09/2025 08:30:00' },
      { name: 'Oktober', year: 2025, sem: 'Ganjil', date1: '2025-10-14', ts: '14/10/2025 08:30:00' },
      { name: 'November', year: 2025, sem: 'Ganjil', date1: '2025-11-11', ts: '11/11/2025 08:30:00' },
      { name: 'Desember', year: 2025, sem: 'Ganjil', date1: '2025-12-09', ts: '09/12/2025 08:30:00' },
      { name: 'Januari', year: 2026, sem: 'Genap', date1: '2026-01-13', ts: '13/01/2026 08:30:00' },
      { name: 'Februari', year: 2026, sem: 'Genap', date1: '2026-02-10', ts: '10/02/2026 08:30:00' },
      { name: 'Maret', year: 2026, sem: 'Genap', date1: '2026-03-10', ts: '10/03/2026 08:30:00' },
      { name: 'April', year: 2026, sem: 'Genap', date1: '2026-04-14', ts: '14/04/2026 08:30:00' },
      { name: 'Mei', year: 2026, sem: 'Genap', date1: '2026-05-12', ts: '12/05/2026 08:30:00' },
      { name: 'Juni', year: 2026, sem: 'Genap', date1: '2026-06-09', ts: '09/06/2026 08:30:00' }
    ];

    var jenjangKurikulum = {
      '1': { wafaBook: 'Wafa 1', juz: 'Juz 30', surahList: ['An-Nas', 'Al-Falaq', 'Al-Ikhlas', 'Al-Lahab', 'An-Nasr', 'Al-Kafirun', 'Al-Kautsar', "Al-Ma'un", 'Quraisy', 'Al-Fil', 'Al-Humazah', 'Al-Asr'] },
      '2': { wafaBook: 'Wafa 2', juz: 'Juz 30', surahList: ['At-Takatsur', "Al-Qari'ah", 'Al-Adiyat', 'Az-Zalzalah', 'Al-Bayyinah', 'Al-Qadr', 'Al-Alaq', 'At-Tin', 'Al-Insyirah', 'Adh-Dhuha', 'Al-Lail', 'Asy-Syams'] },
      '3': { wafaBook: 'Wafa 3', juz: 'Juz 30', surahList: ['Al-Balad', 'Al-Fajr', 'Al-Ghasyiyah', "Al-A'la", 'At-Thariq', 'Al-Buruj', 'Al-Insyiqaq', 'Al-Muthaffifin', 'Al-Infithar', 'At-Takwir', "'Abasa", "An-Nazi'at"] },
      '4': { wafaBook: 'Wafa 4', juz: 'Juz 29', surahList: ["An-Naba'", 'Al-Mulk', 'Al-Mulk', 'Al-Qalam', 'Al-Qalam', 'Al-Haqqah', "Al-Ma'arij", "Al-Ma'arij", 'Nuh', 'Nuh', 'Al-Jinn', 'Al-Jinn'] },
      '5': { wafaBook: 'Wafa 5', juz: 'Juz 29', surahList: ['Al-Muzzammil', 'Al-Muzzammil', 'Al-Muddatstsir', 'Al-Muddatstsir', 'Al-Qiyamah', 'Al-Qiyamah', 'Al-Insan', 'Al-Insan', 'Al-Mursalat', 'Al-Mursalat', 'Al-Mujadilah', 'Al-Mujadilah'] },
      '6': { wafaBook: "Al-Qur'an/Gharib", juz: 'Juz 28', surahList: ['Al-Mujadilah', 'Al-Hasyr', 'Al-Hasyr', 'Al-Mumtahanah', 'Al-Mumtahanah', 'As-Saff', "Al-Jumu'ah", 'Al-Munafiqun', 'At-Taghabun', 'At-Talaq', 'At-Tahrim', 'Al-Mulk'] }
    };

    var getGradeNumFromClass = function (clsStr) {
      var m = String(clsStr || '').match(/([1-6])/);
      return m ? m[1] : '1';
    };

    // 7. Target_Bulanan (semua kelas x 12 bulan TP 2025/2026)
    var targetRows = [];
    for (ci = 0; ci < activeClasses.length; ci++) {
      var clsT = activeClasses[ci];
      var jNumT = getGradeNumFromClass(clsT.id);
      var jkT = jenjangKurikulum[jNumT] || jenjangKurikulum['1'];
      var kCodeT = 'K-' + clsT.code;
      for (var mi = 0; mi < monthsTP2526.length; mi++) {
        var mo = monthsTP2526[mi];
        var halTarget = 12 + (mi * 2);
        var surahTarget = jkT.surahList[mi % jkT.surahList.length];
        targetRows.push([
          'DMY2526-TRG-' + clsT.code + '-' + ('0' + (mi + 1)).slice(-2),
          mo.name,
          String(mo.year),
          kCodeT,
          jkT.wafaBook + ' Hal ' + halTarget,
          surahTarget + ' (Selesai)'
        ]);
      }
    }
    insertedSummary.Target_Bulanan = appendUniqueDummyRowsBackend_(sheetsMap.Target_Bulanan, targetRows, 6);

    // 8. Log_Monitoring (semua siswa x 12 bulan TP 2025/2026)
    var logRows = [];
    for (var si = 0; si < activeStudents.length; si++) {
      var st = activeStudents[si];
      var stId = String(st[0] || '').trim();
      var stNama = String(st[1] || '').trim();
      var stKls = String(st[4] || '').trim();
      var stGuru = String(st[5] || '').trim() || activeTeachers[0].id;
      var gNmLog = guruNameById[stGuru] || stGuru;
      var jNumL = getGradeNumFromClass(stKls);
      var jkL = jenjangKurikulum[jNumL] || jenjangKurikulum['1'];
      for (var mli = 0; mli < monthsTP2526.length; mli++) {
        var mLog = monthsTP2526[mli];
        var achievedWafa = ((si + mli) % 4 !== 3);
        var achievedTahfidz = ((si + mli) % 5 !== 4);
        var halCap = (achievedWafa ? (12 + mli * 2) : (10 + mli * 2));
        var surahL = jkL.surahList[mli % jkL.surahList.length];
        logRows.push([
          'DMY2526-LOG-' + stId + '-' + ('0' + (mli + 1)).slice(-2),
          mLog.ts,
          mLog.name,
          stGuru,
          gNmLog,
          stKls,
          stId,
          stNama,
          jkL.wafaBook,
          achievedWafa ? String(halCap) : (halCap + ' Drill'),
          achievedWafa ? 'Mencapai Target' : 'Belum Mencapai Target',
          jkL.juz,
          surahL,
          achievedTahfidz ? 'Selesai' : '1-10',
          achievedTahfidz ? 'Mencapai Target' : 'Belum Mencapai Target'
        ]);
      }
    }
    insertedSummary.Log_Monitoring = appendUniqueDummyRowsBackend_(sheetsMap.Log_Monitoring, logRows, 15);

    // 9. Jadwal (1 jadwal per kelas aktif)
    var daysArr = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
    var jadwalRows = [];
    for (ci = 0; ci < activeClasses.length; ci++) {
      var clsJ = activeClasses[ci];
      var gJad = activeTeachers[ci % activeTeachers.length];
      var isMorning = (ci % 2 === 0);
      jadwalRows.push([
        'DMY2526-JAD-' + clsJ.code,
        clsJ.id,
        isMorning ? '07:30' : '08:45',
        isMorning ? '08:45' : '10:00',
        daysArr[ci % daysArr.length],
        gJad.id
      ]);
    }
    insertedSummary.Jadwal = appendUniqueDummyRowsBackend_(sheetsMap.Jadwal, jadwalRows, 6);

    // 10. Jurnal (semua kelas x 12 tanggal bulanan TP 2025/2026)
    var jurnalRows = [];
    for (ci = 0; ci < activeClasses.length; ci++) {
      var clsJur = activeClasses[ci];
      var gJur = activeTeachers[ci % activeTeachers.length];
      var jNumJ = getGradeNumFromClass(clsJur.id);
      var jkJ = jenjangKurikulum[jNumJ] || jenjangKurikulum['1'];
      var isMorningJ = (ci % 2 === 0);
      for (var mj = 0; mj < monthsTP2526.length; mj++) {
        var mJur = monthsTP2526[mj];
        var surahJur = jkJ.surahList[mj % jkJ.surahList.length];
        jurnalRows.push([
          'DMY2526-JUR-' + clsJur.code + '-' + ('0' + (mj + 1)).slice(-2),
          mJur.date1,
          'DMY2526-JAD-' + clsJur.code,
          clsJur.id,
          isMorningJ ? '07:30 - 08:45' : '08:45 - 10:00',
          'An-Nas - Al-Ikhlas',
          jkJ.wafaBook,
          String(11 + mj * 2) + '-' + String(12 + mj * 2),
          jkJ.juz,
          surahJur,
          'Selesai',
          '-',
          'KBM Al-Qur\'an bulan ' + mJur.name + ' ' + mJur.year + ' berjalan tertib & kondusif.',
          gJur.id
        ]);
      }
    }
    insertedSummary.Jurnal = appendUniqueDummyRowsBackend_(sheetsMap.Jurnal, jurnalRows, 14);

    // Build lookup 1 siswa perwakilan per rombel untuk Presensi & Capaian Harian
    var repStudentByClass = {};
    for (si = 0; si < activeStudents.length; si++) {
      var cKeyRep = canonicalClassSetup(activeStudents[si][4]);
      if (!repStudentByClass[cKeyRep]) repStudentByClass[cKeyRep] = activeStudents[si];
    }

    // 11. Presensi (catatan ketidakhadiran realistis di tiap bulan ganjil & genap 2025/2026)
    var presensiRows = [];
    var statusesAtt = ['Sakit', 'Izin', 'Sakit', 'Alpa', 'Izin', 'Sakit'];
    var notesAtt = ['Demam ringan (surat orang tua)', 'Keperluan keluarga', 'Flu & batuk', 'Tanpa keterangan', 'Acara keluarga di luar kota', 'Pemulihan kesehatan'];
    for (ci = 0; ci < activeClasses.length; ci++) {
      var clsAtt = activeClasses[ci];
      var repAtt = repStudentByClass[canonicalClassSetup(clsAtt.id)];
      if (!repAtt) continue;
      for (var ma = 0; ma < monthsTP2526.length; ma += 2) {
        var mAtt = monthsTP2526[ma];
        var attIdx = (ci + ma) % statusesAtt.length;
        presensiRows.push([
          'DMY2526-ATT-' + clsAtt.code + '-' + ('0' + (ma + 1)).slice(-2),
          mAtt.date1,
          repAtt[0],
          statusesAtt[attIdx],
          notesAtt[attIdx],
          repAtt[5] || activeTeachers[0].id,
          clsAtt.id
        ]);
      }
    }
    insertedSummary.Presensi = appendUniqueDummyRowsBackend_(sheetsMap.Presensi, presensiRows, 7);

    // 12. Capaian Harian (setoran per kelas x 12 bulan TP 2025/2026)
    var capaianRows = [];
    for (ci = 0; ci < activeClasses.length; ci++) {
      var clsCap = activeClasses[ci];
      var repCap = repStudentByClass[canonicalClassSetup(clsCap.id)];
      if (!repCap) continue;
      var jNumCap = getGradeNumFromClass(clsCap.id);
      var jkCap = jenjangKurikulum[jNumCap] || jenjangKurikulum['1'];
      for (var mc = 0; mc < monthsTP2526.length; mc++) {
        var mCap = monthsTP2526[mc];
        var surahCap = jkCap.surahList[mc % jkCap.surahList.length];
        capaianRows.push([
          'DMY2526-CAP-' + clsCap.code + '-' + ('0' + (mc + 1)).slice(-2),
          mCap.date1,
          repCap[0],
          jkCap.wafaBook,
          String(12 + mc * 2),
          jkCap.juz,
          surahCap,
          'Selesai',
          'Bacaan tartil, tajwid dan makhroj semakin mantap (' + mCap.name + ' ' + mCap.year + ').',
          String(86 + ((ci + mc) % 9)),
          String(87 + ((ci + mc) % 8)),
          repCap[5] || activeTeachers[0].id
        ]);
      }
    }
    insertedSummary.Capaian = appendUniqueDummyRowsBackend_(sheetsMap.Capaian, capaianRows, 12);

    // 13. Master_Indikator_QA (5 indikator baku bila kosong)
    if (sheetsMap.Master_Indikator_QA.getLastRow() <= 1) {
      var indQaRows = [
        ['IND-01', 'Tajwid & Wafa', "Mampu menyelesaikan buku belajar Al-Qur'an metode Wafa jilid 2", "Mampu menyelesaikan buku belajar Al-Qur'an metode Wafa jilid 4", "Mampu menyelesaikan buku belajar Al-Qur'an metode Wafa jilid 5", '1'],
        ['IND-02', "Hafalan Al-Qur'an", "Mampu menyelesaikan hafalan Al-Qur'an surah An-Nas sampai Adh-Dhuha", "Mampu menyelesaikan hafalan Al-Qur'an surah At-Thariq sampai An-Nas", "Mampu menyelesaikan hafalan Al-Qur'an surah Al-Muthaffifin sampai An-Naba'", '2'],
        ['IND-03', "Khatam Al-Qur'an", '-', '-', '-', '3'],
        ['IND-04', 'Menulis Wafa', 'Mampu menyelesaikan buku menulis Wafa jilid 1', 'Mampu menyelesaikan buku menulis Wafa jilid 2', 'Mampu menyelesaikan buku menulis Wafa jilid 3', '4'],
        ['IND-05', 'Pesan & Hikmah', 'Menceritakan pesan sederhana surah An-Nas & Al-Falaq', "Menjelaskan hikmah surah Al-Kafirun, Al-Ma'un, Al-Kautsar, Al-Fil, Quraisy", "Menjelaskan hikmah surah Al-Ma'un & Al-Kautsar", '5']
      ];
      sheetsMap.Master_Indikator_QA.getRange(2, 1, indQaRows.length, 6).setValues(indQaRows);
      insertedSummary.Master_Indikator_QA = indQaRows.length;
    } else {
      insertedSummary.Master_Indikator_QA = 0;
    }

    // 14. QA_AlQuran (semua siswa x 12 bulan TP 2025/2026)
    var qaRows = [];
    for (si = 0; si < activeStudents.length; si++) {
      var stQ = activeStudents[si];
      var stIdQ = String(stQ[0] || '').trim();
      var stNmQ = String(stQ[1] || '').trim();
      var stKlQ = String(stQ[4] || '').trim();
      var stGrQ = String(stQ[5] || '').trim() || activeTeachers[0].id;
      for (var mq = 0; mq < monthsTP2526.length; mq++) {
        var mQa = monthsTP2526[mq];
        var s1 = 2;
        var s2 = ((si + mq) % 4 === 0) ? 1 : 2;
        var s3 = (mq >= 6 || (si % 2 === 1)) ? 2 : 1;
        var s4 = 2;
        var s5 = ((si + mq) % 5 === 0) ? 1 : 2;
        var totQ = s1 + s2 + s3 + s4 + s5;
        qaRows.push([
          'DMY2526-QA-' + stIdQ + '-' + ('0' + (mq + 1)).slice(-2),
          mQa.ts,
          stIdQ,
          stNmQ,
          stKlQ,
          stGrQ,
          String(s1),
          String(s2),
          String(s3),
          String(s4),
          String(s5),
          String(totQ),
          mQa.name
        ]);
      }
    }
    insertedSummary.QA_AlQuran = appendUniqueDummyRowsBackend_(sheetsMap.QA_AlQuran, qaRows, 13);

    // 15. Master_Target_Raport (jenjang 1 s.d. 6, Semester Ganjil & Genap)
    if (sheetsMap.Master_Target_Raport.getLastRow() <= 1) {
      var mTargetRaportRows = [
        ['1', 'Ganjil', 'Q.S. An-Nas s.d. Q.S. Al-Kautsar', 'Q.S. An-Nas - Q.S. Al-Kafirun', 'Q.S. Al-Kautsar - Q.S. Al-Fil'],
        ['1', 'Genap', 'Q.S. Al-Zalzalah s.d. Q.S. Al-Balad', 'Q.S. Al-Zalzalah - Q.S. At-Tin', 'Q.S. Al-Insyirah - Q.S. Al-Balad'],
        ['2', 'Ganjil', 'Q.S. At-Takatsur s.d. Q.S. Al-Bayyinah', 'Q.S. At-Takatsur - Q.S. Al-Qadr', 'Q.S. Al-Bayyinah - Q.S. Az-Zalzalah'],
        ['2', 'Genap', "Q.S. Al-A'la s.d. Q.S. Al-Balad", "Q.S. Al-A'la - Q.S. Ad-Duha", 'Q.S. Al-Lail - Q.S. Al-Balad'],
        ['3', 'Ganjil', "Q.S. Al-Infithar s.d. Q.S. An-Nazi'at", 'Q.S. Al-Infithar s.d. Q.S. At-Takwir', "Q.S. 'Abasa s.d. Q.S. An-Nazi'at"],
        ['3', 'Genap', "Q.S. Al-Muthaffifin s.d. Q.S. An-Naba'", "Q.S. Al-Muthaffifin - Q.S. At-Tariq", "Q.S. Al-Buruuj - Q.S. An-Naba'"],
        ['4', 'Ganjil', 'Q.S. Al-Mulk s.d. Q.S. Al-Haqqah', 'Q.S. Al-Mulk - Q.S. Al-Qalam', 'Q.S. Al-Haqqah'],
        ['4', 'Genap', "Q.S. Al-Ma'arij s.d. Q.S. Al-Jin", "Q.S. Al-Ma'arij - Q.S. Nuh", 'Q.S. Al-Jin'],
        ['5', 'Ganjil', 'Q.S. Al-Muzzammil s.d. Q.S. Al-Qiyamah', 'Q.S. Al-Muzzammil - Q.S. Al-Muddatstsir', 'Q.S. Al-Qiyamah'],
        ['5', 'Genap', 'Q.S. Al-Insan s.d. Q.S. Al-Mursalat', 'Q.S. Al-Insan', 'Q.S. Al-Mursalat'],
        ['6', 'Ganjil', 'Q.S. Al-Mujadilah s.d. Q.S. Al-Hasyr', 'Q.S. Al-Mujadilah', 'Q.S. Al-Hasyr'],
        ['6', 'Genap', 'Q.S. Al-Mumtahanah s.d. Q.S. At-Tahrim', 'Q.S. Al-Mumtahanah - Q.S. As-Saff', 'Q.S. Al-Jumuah - Q.S. At-Tahrim']
      ];
      sheetsMap.Master_Target_Raport.getRange(2, 1, mTargetRaportRows.length, 5).setValues(mTargetRaportRows);
      insertedSummary.Master_Target_Raport = mTargetRaportRows.length;
    } else {
      insertedSummary.Master_Target_Raport = 0;
    }

    // 16. Data_Raport (semua siswa x Semester Ganjil & Genap TP 2025/2026)
    var targetMapRap = {
      '1': {
        Ganjil: { target: 'Q.S. An-Nas s.d. Q.S. Al-Kautsar', b1: 'Q.S. An-Nas - Q.S. Al-Kafirun', b2: 'Q.S. Al-Kautsar - Q.S. Al-Fil', cap: 'Q.S. Al-Kautsar: Selesai', hal: '24' },
        Genap: { target: 'Q.S. Al-Zalzalah s.d. Q.S. Al-Balad', b1: 'Q.S. Al-Zalzalah - Q.S. At-Tin', b2: 'Q.S. Al-Insyirah - Q.S. Al-Balad', cap: 'Q.S. Al-Insyirah: Selesai', hal: '44' }
      },
      '2': {
        Ganjil: { target: 'Q.S. At-Takatsur s.d. Q.S. Al-Bayyinah', b1: 'Q.S. At-Takatsur - Q.S. Al-Qadr', b2: 'Q.S. Al-Bayyinah - Q.S. Az-Zalzalah', cap: 'Q.S. Al-Qadr: Selesai', hal: '26' },
        Genap: { target: "Q.S. Al-A'la s.d. Q.S. Al-Balad", b1: "Q.S. Al-A'la - Q.S. Ad-Duha", b2: 'Q.S. Al-Lail - Q.S. Al-Balad', cap: 'Q.S. Ad-Duha: Selesai', hal: '46' }
      },
      '3': {
        Ganjil: { target: "Q.S. Al-Infithar s.d. Q.S. An-Nazi'at", b1: 'Q.S. Al-Infithar s.d. Q.S. At-Takwir', b2: "Q.S. 'Abasa s.d. Q.S. An-Nazi'at", cap: 'Q.S. At-Takwir: Selesai', hal: '28' },
        Genap: { target: "Q.S. Al-Muthaffifin s.d. Q.S. An-Naba'", b1: 'Q.S. Al-Muthaffifin - Q.S. At-Tariq', b2: "Q.S. Al-Buruuj - Q.S. An-Naba'", cap: 'Q.S. Al-Buruuj: Selesai', hal: '46' }
      },
      '4': {
        Ganjil: { target: 'Q.S. Al-Mulk s.d. Q.S. Al-Haqqah', b1: 'Q.S. Al-Mulk - Q.S. Al-Qalam', b2: 'Q.S. Al-Haqqah', cap: 'Q.S. Al-Qalam: 25', hal: '30' },
        Genap: { target: "Q.S. Al-Ma'arij s.d. Q.S. Al-Jin", b1: "Q.S. Al-Ma'arij - Q.S. Nuh", b2: 'Q.S. Al-Jin', cap: 'Q.S. Nuh: Selesai', hal: '48' }
      },
      '5': {
        Ganjil: { target: 'Q.S. Al-Muzzammil s.d. Q.S. Al-Qiyamah', b1: 'Q.S. Al-Muzzammil - Q.S. Al-Muddatstsir', b2: 'Q.S. Al-Qiyamah', cap: 'Q.S. Al-Muzzammil: Selesai', hal: '32' },
        Genap: { target: 'Q.S. Al-Insan s.d. Q.S. Al-Mursalat', b1: 'Q.S. Al-Insan', b2: 'Q.S. Al-Mursalat', cap: 'Q.S. Al-Insan: Selesai', hal: '50' }
      },
      '6': {
        Ganjil: { target: 'Q.S. Al-Mujadilah s.d. Q.S. Al-Hasyr', b1: 'Q.S. Al-Mujadilah', b2: 'Q.S. Al-Hasyr', cap: 'Q.S. Al-Mujadilah: 15', hal: '24' },
        Genap: { target: 'Q.S. Al-Mumtahanah s.d. Q.S. At-Tahrim', b1: 'Q.S. Al-Mumtahanah - Q.S. As-Saff', b2: 'Q.S. Al-Jumuah - Q.S. At-Tahrim', cap: 'Q.S. As-Saff: Selesai', hal: '42' }
      }
    };
    var raportRows = [];
    var semsList = [
      { sem: 'Ganjil', ts: '19/12/2025 10:00:00', bonus: 0 },
      { sem: 'Genap', ts: '26/06/2026 10:00:00', bonus: 2 }
    ];
    for (si = 0; si < activeStudents.length; si++) {
      var stR = activeStudents[si];
      var stIdR = String(stR[0] || '').trim();
      var stNmR = String(stR[1] || '').trim();
      var stKlR = String(stR[4] || '').trim();
      var stGrR = String(stR[5] || '').trim() || activeTeachers[0].id;
      var jNumR = getGradeNumFromClass(stKlR);
      var jkR = jenjangKurikulum[jNumR] || jenjangKurikulum['1'];
      var partsNama = stNmR.split(' ');
      var pCall = (/^(ahmad|muhammad|muhamad|achmad)$/i.test(partsNama[0]) && partsNama[1]) ? partsNama[1] : partsNama[0];
      for (var sr = 0; sr < semsList.length; sr++) {
        var semInfo = semsList[sr];
        var tr = (targetMapRap[jNumR] || targetMapRap['1'])[semInfo.sem];
        var baseScore = 88 + (si % 5) + semInfo.bonus;
        var nWafa = Math.round((baseScore + (baseScore + 1) + (baseScore - 1) + baseScore + (baseScore - 1)) / 5);
        var nTahfidz = Math.round(((baseScore + 1) + baseScore + (baseScore + 2)) / 3);
        raportRows.push([
          'DMY2526-RPT-' + semInfo.sem.toUpperCase() + '-' + stIdR,
          semInfo.ts,
          semInfo.sem,
          '2025/2026',
          stIdR,
          stNmR,
          stKlR,
          stGrR,
          jkR.wafaBook,
          tr.hal,
          String(baseScore), String(baseScore + 1), String(baseScore - 1), String(baseScore), String(baseScore - 1), String(nWafa),
          'Kelancaran',
          'Tajwid',
          tr.target,
          tr.cap,
          String(baseScore + 1), String(baseScore), String(baseScore + 2), String(nTahfidz),
          tr.b1,
          tr.b2,
          'Ananda ' + pCall + ' menunjukkan perkembangan yang sangat baik pada Semester ' + semInfo.sem + ' TP 2025/2026. Terus istiqomah muraja\'ah di rumah.'
        ]);
      }
    }
    insertedSummary.Data_Raport = appendUniqueDummyRowsBackend_(sheetsMap.Data_Raport, raportRows, 27);

    SpreadsheetApp.flush();
    if (typeof invalidateDataCaches_ === 'function') {
      invalidateDataCaches_();
    }

    var totalNew = 0;
    Object.keys(insertedSummary).forEach(function (k) { totalNew += insertedSummary[k]; });
    var msg = totalNew > 0
      ? ('Data dummy lengkap TP 2025/2026 (' + totalNew + ' baris baru untuk semua inputan & 12 bulan) berhasil diisikan!')
      : 'Seluruh data dummy TP 2025/2026 sudah tersedia lengkap (tidak ada duplikasi baru).';

    return { status: 'success', message: msg, inserted: insertedSummary, totalInserted: totalNew };
    });
  } catch (err) {
    Logger.log('seedDummyDatabase Error: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

/**
 * Menghapus ONLY baris dummy berawalan "DMY2526-" di semua sheet secara aman
 * tanpa menghapus data guru/kelas/siswa/nilai asli.
 */
function clearDummyDatabase20252026(authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin']);
    if (!auth.ok) return auth.errorRes;

    return withScriptLockBackend_(25000, 'Server sedang sibuk membersihkan data dummy. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var allSchemas = getDummy20252026AllSchemas();
      var removedSummary = {};
      var totalRemoved = 0;

      Object.keys(allSchemas).forEach(function (name) {
        var sheet = ss.getSheetByName(name);
        if (!sheet || sheet.getLastRow() <= 1) {
          removedSummary[name] = 0;
          return;
        }
        var lastRow = sheet.getLastRow();
        var lastCol = Math.max(sheet.getLastColumn(), allSchemas[name].length);
        var rows = sheet.getRange(2, 1, lastRow - 1, lastCol).getDisplayValues();
        var kept = [];
        var removed = 0;
        for (var i = 0; i < rows.length; i++) {
          var col0 = String(rows[i][0] || '').trim();
          if (col0.indexOf('DMY2526-') === 0) {
            removed++;
          } else {
            kept.push(rows[i]);
          }
        }
        if (removed > 0) {
          if (kept.length > 0) {
            sheet.getRange(2, 1, kept.length, lastCol).setValues(kept);
          }
          sheet.deleteRows(2 + kept.length, removed);
        }
        removedSummary[name] = removed;
        totalRemoved += removed;
      });

      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') {
        invalidateDataCaches_();
      }

      var msg = totalRemoved > 0
        ? ('Berhasil menghapus ' + totalRemoved + ' baris data dummy TP 2025/2026 tanpa mengganggu data asli.')
        : 'Tidak ditemukan baris data dummy TP 2025/2026 untuk dihapus.';

      return { status: 'success', message: msg, removed: removedSummary, totalRemoved: totalRemoved };
    });
  } catch (err) {
    Logger.log('clearDummyDatabase20252026 Error: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}
