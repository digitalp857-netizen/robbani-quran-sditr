/**
 * ============================================================================
 * SDIT ROBBANI BANJARBARU - SISTEM INTEGRASI MONITORING & JURNAL HARIAN
 * File: Kode.gs (MODUL UTAMA: WEB APP ROUTER, SINKRONISASI & DATA INITIALIZER)
 * Assistant: 🤖 ZettBOT 3.2 by Zettbos
 * Revisi:
 *   - Memperbaiki getInitialData() agar defaultBulan dihitung secara dinamis
 *     berdasarkan waktu kalender aktif Asia/Jakarta (tanggal 1-25 mengarah ke
 *     bulan sebelumnya yaitu Oktober, tanggal >= 26 ke bulan berjalan).
 *   - Menghapus string hardcode statis 'September'.
 * ============================================================================
 */

/**
 * 1. GERBANG UTAMA WEB APP (ENTRY POINT GOOGLE APPS SCRIPT)
 * Wajib ada untuk menampilkan antarmuka web app di browser.
 */
function doGet(e) {
  try {
    var branding = getBrandingSettings();
    var titleHeader = String((branding && branding.headerTitle) || "Monitoring Pembelajaran Al-Qur'an & Tahfidz").trim();
    var titleSchool = String((branding && (branding.namaSekolah || branding.headerSubtitle)) || '').trim();
    var pageTitle = titleSchool ? (titleHeader + ' - ' + titleSchool) : titleHeader;
    var publicUsers = (typeof getPublicUserList === 'function') ? getPublicUserList() : [];
    var safeUsersJson = JSON.stringify(publicUsers || []).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');

    var tpl = HtmlService.createTemplateFromFile('index');
    tpl.branding = branding || {};
    tpl.pageTitle = pageTitle;
    tpl.initialUsersJson = safeUsersJson;

    return tpl
      .evaluate()
      .setTitle(pageTitle)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  } catch (err) {
    Logger.log('Error doGet: ' + err.toString());
    return HtmlService.createHtmlOutput(
      "<div style='font-family:sans-serif;padding:24px;color:#991b1b;background:#fee2e2;border-radius:12px;margin:20px;'>" +
        "<h3 style='margin:0 0 8px 0;'>Gagal Memuat Antarmuka Sistem</h3>" +
        "<p style='margin:0;font-size:13px;'>" + err.toString() + "</p>" +
      "</div>"
    );
  }
}

/**
 * Helper untuk menyertakan komponen file HTML modular (css, modals, view, js)
 */
function include(filename) {
  try {
    return HtmlService.createHtmlOutputFromFile(filename).getContent().replace(/^\uFEFF/, '');
  } catch (err) {
    Logger.log('Error include(' + filename + '): ' + err.toString());
    return '<!-- Error loading component: ' + filename + ' -->';
  }
}

/**
 * 2. ZETTBOT FEATURE: ONE-CLICK SYNC MENU DI GOOGLE SHEETS
 * Muncul otomatis di bilah menu spreadsheet saat file spreadsheet dibuka.
 */
function onOpen() {
  try {
    var ui = SpreadsheetApp.getUi();
    var branding = (typeof getBrandingSettings === 'function') ? getBrandingSettings() : {};
    var menuSchoolName = String((branding && branding.namaSekolah) || 'SDIT Robbani').trim();
    ui.createMenu('🕌 ' + menuSchoolName)
      .addItem('🔄 Sinkronkan Data Guru & Siswa', 'menuHarmonizeDatabase')
      .addItem('⚙️ Setup / Validasi Skema Database', 'menuSetupDatabase')
      .addItem('🧪 Isi Data Dummy TP 2025/2026', 'menuSeedDummyDatabase')
      .addItem('🗑️ Hapus Data Dummy 2025/2026', 'menuClearDummyDatabase')
      .addSeparator()
      .addItem('📥 Tarik Capaian Rapor (Ganjil 2026/2027) → Bulanan Nov', 'menuSyncRaportToBulananNovember')
      .addToUi();
  } catch (e) {
    Logger.log('Notice onOpen: ' + e.toString());
  }
}

var SCRIPT_LOCK_DEPTH_ = 0;

function assertSpreadsheetUiContext_() {
  var ui = SpreadsheetApp.getUi();
  if (!ui) {
    throw new Error('Fungsi menu hanya dapat dijalankan melalui antarmuka Google Sheets.');
  }
  return ui;
}

function withScriptLockBackend_(waitMs, busyMessage, fn) {
  if (SCRIPT_LOCK_DEPTH_ > 0) {
    return fn();
  }
  var lock = LockService.getScriptLock();
  var locked = lock.tryLock(waitMs || 15000);
  if (!locked) {
    return {
      status: 'error',
      busy: true,
      message: busyMessage || 'Server sedang sibuk memproses penyimpanan data lain. Silakan coba simpan kembali beberapa detik lagi.'
    };
  }
  try {
    SCRIPT_LOCK_DEPTH_++;
    return fn();
  } finally {
    SCRIPT_LOCK_DEPTH_ = Math.max(0, SCRIPT_LOCK_DEPTH_ - 1);
    if (SCRIPT_LOCK_DEPTH_ === 0) {
      try {
        lock.releaseLock();
      } catch (eRelease) {}
    }
  }
}

function escapeHtmlPdfBackend_(val) {
  if (val === undefined || val === null) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function menuHarmonizeDatabase() {
  try {
    assertSpreadsheetUiContext_();
  } catch (eUi) {
    return { status: 'error', forbidden: true, message: 'Akses ditolak: Fungsi ini hanya dapat dijalankan melalui menu Google Sheets.' };
  }
  AUTH_INTERNAL_MENU_BYPASS_ = true;
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var res = (typeof harmonizeDatabaseSafe_ === 'function')
      ? harmonizeDatabaseSafe_(ss)
      : { status: 'error', message: 'Fungsi harmonizeDatabaseSafe_ belum dimuat dari setup.gs.' };

    if (res && res.status === 'success') {
      ss.toast('Sinkronisasi guru, siswa, dan akun login berhasil!', 'Sukses', 6);
    } else {
      ss.toast('Gagal: ' + (res ? res.message : 'Terjadi kesalahan'), 'Peringatan', 6);
    }
  } catch (err) {
    SpreadsheetApp.getActiveSpreadsheet().toast('Kesalahan: ' + err.toString(), 'Error', 6);
  } finally {
    AUTH_INTERNAL_MENU_BYPASS_ = false;
  }
}

function menuSetupDatabase() {
  try {
    assertSpreadsheetUiContext_();
  } catch (eUi) {
    return { status: 'error', forbidden: true, message: 'Akses ditolak: Fungsi ini hanya dapat dijalankan melalui menu Google Sheets.' };
  }
  AUTH_INTERNAL_MENU_BYPASS_ = true;
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var res = (typeof setupDatabase_ === 'function')
      ? setupDatabase_()
      : { status: 'error', message: 'Fungsi setupDatabase_ belum dimuat dari setup.gs.' };

    if (res && res.status === 'success') {
      ss.toast('Skema tabel database berhasil divalidasi!', 'Sukses', 6);
    } else {
      ss.toast('Gagal: ' + (res ? res.message : 'Terjadi kesalahan'), 'Peringatan', 6);
    }
  } catch (err) {
    SpreadsheetApp.getActiveSpreadsheet().toast('Kesalahan: ' + err.toString(), 'Error', 6);
  } finally {
    AUTH_INTERNAL_MENU_BYPASS_ = false;
  }
}

function menuSeedDummyDatabase() {
  try {
    assertSpreadsheetUiContext_();
  } catch (eUi) {
    return { status: 'error', forbidden: true, message: 'Akses ditolak: Fungsi ini hanya dapat dijalankan melalui menu Google Sheets.' };
  }
  AUTH_INTERNAL_MENU_BYPASS_ = true;
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var res = (typeof seedDummyDatabase === 'function')
      ? seedDummyDatabase()
      : { status: 'error', message: 'Fungsi seedDummyDatabase belum dimuat dari setup.gs.' };

    if (res && res.status === 'success') {
      ss.toast(res.message || 'Data dummy berhasil dibuat!', 'Sukses', 8);
    } else {
      ss.toast('Gagal: ' + (res ? res.message : 'Terjadi kesalahan'), 'Peringatan', 8);
    }
  } catch (err) {
    SpreadsheetApp.getActiveSpreadsheet().toast('Kesalahan: ' + err.toString(), 'Error', 8);
  } finally {
    AUTH_INTERNAL_MENU_BYPASS_ = false;
  }
}

function menuClearDummyDatabase() {
  try {
    assertSpreadsheetUiContext_();
  } catch (eUi) {
    return { status: 'error', forbidden: true, message: 'Akses ditolak: Fungsi ini hanya dapat dijalankan melalui menu Google Sheets.' };
  }
  AUTH_INTERNAL_MENU_BYPASS_ = true;
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var res = (typeof clearDummyDatabase20252026 === 'function')
      ? clearDummyDatabase20252026()
      : { status: 'error', message: 'Fungsi clearDummyDatabase20252026 belum dimuat dari setup.gs.' };

    if (res && res.status === 'success') {
      ss.toast(res.message || 'Data dummy 2025/2026 berhasil dihapus!', 'Sukses', 8);
    } else {
      ss.toast('Gagal: ' + (res ? res.message : 'Terjadi kesalahan'), 'Peringatan', 8);
    }
  } catch (err) {
    SpreadsheetApp.getActiveSpreadsheet().toast('Kesalahan: ' + err.toString(), 'Error', 8);
  } finally {
    AUTH_INTERNAL_MENU_BYPASS_ = false;
  }
}

/**
 * Memecah teks Tahfidz_Capaian dari Data_Raport menjadi { juz, surah, ayat }
 * untuk kolom Log_Monitoring (Bulanan).
 */
function parseTahfidzCapaianToBulananBackend_(rawCapaian) {
  var raw = String(rawCapaian || '').trim();
  if (!raw || raw === '-' || /^sedang\s+berproses$/i.test(raw)) {
    return { juz: '', surah: '', ayat: '' };
  }

  var cleaned = raw.replace(/^q\.?s\.?\s*/i, '').trim();
  // Jika berupa rentang surah (mis. "An-Nas s.d. Al-Kautsar"), ambil surah akhir capaian
  var rangeParts = cleaned.split(/\s+(?:s\.?d\.?|sampai(?:\s+dengan)?|hingga)\s+/i);
  if (rangeParts.length > 1) {
    cleaned = String(rangeParts[rangeParts.length - 1] || '').replace(/^q\.?s\.?\s*/i, '').trim();
  }
  if (!cleaned || /^sedang\s+berproses$/i.test(cleaned)) {
    return { juz: '', surah: '', ayat: '' };
  }
  if (/^(selesai|tamat|khatam)$/i.test(cleaned)) {
    return { juz: '', surah: '', ayat: '' };
  }

  var surahPart = '';
  var ayatPart = '';
  var colonIdx = cleaned.indexOf(':');
  if (colonIdx !== -1) {
    surahPart = cleaned.slice(0, colonIdx).trim();
    ayatPart = cleaned.slice(colonIdx + 1).trim();
  } else if (/\bayat\b/i.test(cleaned)) {
    var ayatSplit = cleaned.split(/\s*\bayat\b\s*/i);
    surahPart = String(ayatSplit[0] || '').trim();
    ayatPart = ayatSplit.slice(1).join(' ').trim();
  } else {
    var trailSelesai = cleaned.match(/^(.*?)\s+(selesai|tamat|khatam)\s*$/i);
    if (trailSelesai && trailSelesai[1]) {
      surahPart = trailSelesai[1].trim();
      ayatPart = 'Selesai';
    } else {
      surahPart = cleaned;
      ayatPart = 'Selesai';
    }
  }

  surahPart = surahPart.replace(/^q\.?s\.?\s*/i, '').replace(/[:\s]+$/, '').trim();
  if (!surahPart) {
    return { juz: '', surah: '', ayat: '' };
  }

  ayatPart = ayatPart.replace(/^ayat\s*:?\s*/i, '').trim();
  if (!ayatPart || (/\b(selesai|tamat|khatam)\b/i.test(ayatPart) && !/\d/.test(ayatPart))) {
    ayatPart = 'Selesai';
  }

  var canonicalSurah = surahPart;
  var resolvedJuz = '';
  var targetKey = (typeof normalizeSurahKeyBackend === 'function')
    ? normalizeSurahKeyBackend(surahPart)
    : surahPart.toLowerCase().replace(/[^a-z0-9]/g, '');

  if (targetKey && typeof MASTER_QURAN_JUZ_ORDER !== 'undefined' && typeof MASTER_QURAN_30_JUZ_MAP !== 'undefined') {
    for (var j = 0; j < MASTER_QURAN_JUZ_ORDER.length; j++) {
      var jName = MASTER_QURAN_JUZ_ORDER[j];
      var sList = MASTER_QURAN_30_JUZ_MAP[jName] || [];
      for (var s = 0; s < sList.length; s++) {
        var listKey = (typeof normalizeSurahKeyBackend === 'function')
          ? normalizeSurahKeyBackend(sList[s])
          : String(sList[s] || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (listKey === targetKey) {
          canonicalSurah = sList[s];
          resolvedJuz = jName;
          break;
        }
      }
      if (resolvedJuz) break;
    }
  }

  if (!resolvedJuz) {
    resolvedJuz = (typeof findJuzForSurahBackend === 'function') ? findJuzForSurahBackend(canonicalSurah) : 'Juz 30';
  }

  return {
    juz: resolvedJuz,
    surah: canonicalSurah,
    ayat: ayatPart
  };
}

/**
 * Worker internal (hanya dari menu Google Sheets): membersihkan data percobaan Log_Monitoring
 * (dengan backup otomatis) dan menarik capaian Wafa & Tahfidz dari Data_Raport.
 */
function syncRaportToLogMonitoringBackend_(ss, options) {
  var opts = options || {};
  var targetSemester = String(opts.semester || 'Ganjil').trim();
  var targetSemesterLower = targetSemester.toLowerCase();
  var targetTP = String(opts.tahunPelajaran || '2026/2027').trim().replace(/\s+/g, '').replace(/-/g, '/');
  var targetBulan = String(opts.targetBulan || 'November').trim();
  var defaultStatus = String(opts.defaultStatus || 'Mencapai Target').trim() || 'Mencapai Target';

  return withScriptLockBackend_(15000, 'Server sedang sibuk memproses sinkronisasi. Silakan coba lagi.', function () {
    var sheetRaport = ss.getSheetByName('Data_Raport');
    if (!sheetRaport || sheetRaport.getLastRow() <= 1) {
      return { status: 'error', message: 'Sheet Data_Raport masih kosong atau belum ditemukan.' };
    }

    var sheetSiswa = ss.getSheetByName('Data_Siswa');
    if (!sheetSiswa || sheetSiswa.getLastRow() <= 1) {
      return { status: 'error', message: 'Sheet Data_Siswa masih kosong atau belum ditemukan.' };
    }

    var guruLookup = {};
    var guruNameById = {};
    var sheetGuru = ss.getSheetByName('Data_Guru');
    if (sheetGuru && sheetGuru.getLastRow() > 1) {
      var gData = sheetGuru.getRange(2, 1, sheetGuru.getLastRow() - 1, 2).getDisplayValues();
      for (var g = 0; g < gData.length; g++) {
        var gId = String(gData[g][0] || '').trim();
        var gNama = String(gData[g][1] || '').trim();
        if (gId) {
          guruNameById[gId.toLowerCase()] = gNama || gId;
          guruLookup[gId.toLowerCase()] = gId;
          guruLookup[gId.toLowerCase().replace(/[^a-z0-9]/g, '')] = gId;
        }
        if (gNama) {
          guruLookup[gNama.toLowerCase()] = gId || gNama;
          guruLookup[gNama.toLowerCase().replace(/[^a-z0-9]/g, '')] = gId || gNama;
        }
      }
    }

    var colsInfo = resolveDataSiswaHeaderColsBackend_(sheetSiswa);
    var sRows = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, colsInfo.lastCol).getDisplayValues();
    var activeSiswaMap = {};
    var totalActiveSiswa = 0;

    for (var s = 0; s < sRows.length; s++) {
      var sId = String(sRows[s][colsInfo.id] || '').trim();
      var sNama = String(sRows[s][colsInfo.nama] || '').trim();
      if (!sId && !sNama) continue;
      totalActiveSiswa++;

      var sKelas = (colsInfo.kelas >= 0 ? String(sRows[s][colsInfo.kelas] || '').trim() : '') ||
                   (colsInfo.idKelas >= 0 ? String(sRows[s][colsInfo.idKelas] || '').trim() : '');
      var sGuruRaw = (colsInfo.guru >= 0) ? String(sRows[s][colsInfo.guru] || '').trim() : '';
      var resolvedGuruId = guruLookup[sGuruRaw.toLowerCase()] ||
                           guruLookup[sGuruRaw.toLowerCase().replace(/[^a-z0-9]/g, '')] ||
                           sGuruRaw;
      var resolvedGuruNama = (resolvedGuruId && guruNameById[resolvedGuruId.toLowerCase()]) || sGuruRaw || '';

      var studentObj = {
        id: sId,
        nama: sNama,
        kelas: sKelas,
        idGuru: resolvedGuruId,
        namaGuru: resolvedGuruNama
      };
      if (sId) activeSiswaMap['id:' + sId.toLowerCase()] = studentObj;
      if (sNama) activeSiswaMap['nama:' + sNama.toLowerCase().replace(/\s+/g, ' ')] = studentObj;
    }

    var rapLastCol = Math.max(sheetRaport.getLastColumn(), 27);
    var rData = sheetRaport.getRange(2, 1, sheetRaport.getLastRow() - 1, rapLastCol).getDisplayValues();
    var latestRaportByStudentKey = {};
    var raportOrderKeys = [];

    for (var r = 0; r < rData.length; r++) {
      var rRow = rData[r];
      var rSem = String(rRow[2] || '').trim().toLowerCase();
      var rTP = String(rRow[3] || '').trim().replace(/\s+/g, '').replace(/-/g, '/');
      if (rSem !== targetSemesterLower || rTP !== targetTP) continue;

      var rIdSiswa = String(rRow[4] || '').trim();
      var rNamaSiswa = String(rRow[5] || '').trim();
      if (!rIdSiswa && !rNamaSiswa) continue;

      var dedupeKey = rIdSiswa ? ('id:' + rIdSiswa.toLowerCase()) : ('nama:' + rNamaSiswa.toLowerCase().replace(/\s+/g, ' '));
      if (!Object.prototype.hasOwnProperty.call(latestRaportByStudentKey, dedupeKey)) {
        raportOrderKeys.push(dedupeKey);
      }
      latestRaportByStudentKey[dedupeKey] = rRow;
    }

    var nowDate = new Date();
    var nowFormatted = Utilities.formatDate(nowDate, 'Asia/Jakarta', 'dd/MM/yyyy HH:mm:ss');
    var stampCompact = Utilities.formatDate(nowDate, 'Asia/Jakarta', 'yyyyMMddHHmmss');
    var syncedRows = [];
    var skippedArchivedCount = 0;
    var skippedEmptyCapaianCount = 0;

    for (var k = 0; k < raportOrderKeys.length; k++) {
      var rKey = raportOrderKeys[k];
      var rap = latestRaportByStudentKey[rKey];
      var rapIdSiswa = String(rap[4] || '').trim();
      var rapNamaSiswa = String(rap[5] || '').trim();

      var activeSt = (rapIdSiswa ? activeSiswaMap['id:' + rapIdSiswa.toLowerCase()] : null) ||
                     (rapNamaSiswa ? activeSiswaMap['nama:' + rapNamaSiswa.toLowerCase().replace(/\s+/g, ' ')] : null);
      if (!activeSt) {
        skippedArchivedCount++;
        continue;
      }

      var rawWJilid = String(rap[8] || '').trim();
      var wJilid = (rawWJilid && rawWJilid !== '-')
        ? ((typeof normWafaJilid === 'function') ? normWafaJilid(rawWJilid) : rawWJilid)
        : '';
      var rawWHal = String(rap[9] || '').trim();
      var wHal = (rawWHal && rawWHal !== '-') ? rawWHal : '';

      var parsedTahfidz = parseTahfidzCapaianToBulananBackend_(rap[19]);
      var hasWafa = Boolean(wJilid || wHal);
      var hasTahfidz = Boolean(parsedTahfidz.surah);

      if (!hasWafa && !hasTahfidz) {
        skippedEmptyCapaianCount++;
        continue;
      }

      var seqStr = (typeof padLeft === 'function') ? padLeft(syncedRows.length + 1, 4) : String(syncedRows.length + 1);
      var logId = 'LOG-SYNC-RAP-' + stampCompact + '-' + seqStr;

      syncedRows.push([
        logId,
        nowFormatted,
        targetBulan,
        activeSt.idGuru,
        activeSt.namaGuru,
        activeSt.kelas,
        activeSt.id || rapIdSiswa,
        activeSt.nama || rapNamaSiswa,
        wJilid,
        wHal,
        defaultStatus,
        parsedTahfidz.juz,
        parsedTahfidz.surah,
        parsedTahfidz.ayat,
        defaultStatus
      ]);
    }

    var headersLog = [
      'ID_Log', 'Timestamp', 'Bulan', 'ID_Guru', 'Nama_Guru', 'Kelas',
      'ID_Siswa', 'Nama_Siswa', 'Wafa_Jilid', 'Wafa_Halaman', 'Wafa_Status',
      'Tahfidz_Juz', 'Tahfidz_Surah', 'Tahfidz_Ayat', 'Tahfidz_Status'
    ];
    var sheetLog = ss.getSheetByName('Log_Monitoring');
    var backupSheetName = '';

    if (!sheetLog) {
      sheetLog = ss.insertSheet('Log_Monitoring');
      sheetLog.getRange(1, 1, 1, 15).setValues([headersLog]);
    } else {
      sheetLog.getRange(1, 1, 1, 15).setValues([headersLog]);
      var oldLastRow = sheetLog.getLastRow();
      if (oldLastRow > 1) {
        var existingPreview = sheetLog.getRange(2, 1, oldLastRow - 1, 8).getDisplayValues();
        var hasNonSyncRows = false;
        for (var exIdx = 0; exIdx < existingPreview.length; exIdx++) {
          var exId = String(existingPreview[exIdx][0] || '').trim();
          if (exId && !/^LOG-SYNC-RAP-/i.test(exId)) {
            hasNonSyncRows = true;
            break;
          }
          if (!exId && existingPreview[exIdx].slice(1).join('').trim()) {
            hasNonSyncRows = true;
            break;
          }
        }
        if (hasNonSyncRows) {
          var bStamp = Utilities.formatDate(nowDate, 'Asia/Makassar', 'yyyyMMdd_HHmm');
          var bBase = ('Backup_Log_' + bStamp).slice(0, 56);
          backupSheetName = bBase;
          var bCounter = 1;
          while (ss.getSheetByName(backupSheetName)) {
            backupSheetName = (bBase + '_' + bCounter).slice(0, 60);
            bCounter++;
          }
          var bCopy = sheetLog.copyTo(ss);
          bCopy.setName(backupSheetName);
        }

        var oldLastCol = Math.max(sheetLog.getLastColumn(), 15);
        sheetLog.getRange(2, 1, oldLastRow - 1, oldLastCol).clearContent();
        var deletableRows = Math.min(oldLastRow - 1, Math.max(0, sheetLog.getMaxRows() - 2));
        if (deletableRows > 0) {
          sheetLog.deleteRows(2, deletableRows);
        }
      }
    }

    if (syncedRows.length > 0) {
      sheetLog.getRange(2, 10, syncedRows.length, 1).setNumberFormat('@');
      sheetLog.getRange(2, 14, syncedRows.length, 1).setNumberFormat('@');
      sheetLog.getRange(2, 1, syncedRows.length, 15).setValues(syncedRows);
    }

    SpreadsheetApp.flush();
    if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();

    return {
      status: 'success',
      syncedCount: syncedRows.length,
      missingRaportCount: Math.max(0, totalActiveSiswa - syncedRows.length),
      skippedArchivedCount: skippedArchivedCount,
      skippedEmptyCapaianCount: skippedEmptyCapaianCount,
      totalActiveSiswa: totalActiveSiswa,
      backupSheetName: backupSheetName,
      targetBulan: targetBulan,
      semester: targetSemester,
      tahunPelajaran: targetTP
    };
  });
}

function menuSyncRaportToBulananNovember() {
  var ui;
  try {
    ui = assertSpreadsheetUiContext_();
  } catch (eUi) {
    return { status: 'error', forbidden: true, message: 'Akses ditolak: Fungsi ini hanya dapat dijalankan melalui menu Google Sheets.' };
  }

  var confirmMsg =
    'Aksi ini akan menjalankan langkah berikut:\n\n' +
    '1. Membuat sheet backup otomatis (Backup_Log_*) jika masih ada data lama/percobaan di Log_Monitoring.\n' +
    '2. Membersihkan seluruh isi lama di sheet Log_Monitoring.\n' +
    '3. Menarik capaian Wafa & Tahfidz siswa yang SUDAH TERISI di Data_Raport (Semester Ganjil 2026/2027) ke bulan November.\n' +
    '4. Mengisi status Wafa & Tahfidz default "Mencapai Target".\n' +
    '5. Melewati siswa yang belum diisi rapornya (menu ini aman dijalankan ulang kapan saja saat guru lain selesai mengisi).\n\n' +
    'Lanjutkan proses sekarang?';

  var resp = ui.alert('Tarik Capaian Rapor → Bulanan November', confirmMsg, ui.ButtonSet.YES_NO);
  if (resp !== ui.Button.YES) {
    return;
  }

  AUTH_INTERNAL_MENU_BYPASS_ = true;
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var res = syncRaportToLogMonitoringBackend_(ss, {
      semester: 'Ganjil',
      tahunPelajaran: '2026/2027',
      targetBulan: 'November',
      defaultStatus: 'Mencapai Target'
    });

    if (res && res.status === 'success') {
      var summary =
        'Sinkronisasi Data_Raport (' + res.semester + ' ' + res.tahunPelajaran + ') → Log_Monitoring (' + res.targetBulan + ') selesai!\n\n' +
        '• Siswa ditarik masuk November : ' + res.syncedCount + ' siswa\n' +
        '• Siswa aktif belum ada capaian rapor : ' + res.missingRaportCount + ' siswa\n' +
        (res.skippedArchivedCount > 0 ? ('• Baris rapor siswa non-aktif/arsip dilewati : ' + res.skippedArchivedCount + '\n') : '') +
        (res.backupSheetName ? ('• Sheet backup dibuat : ' + res.backupSheetName + '\n') : '') +
        '\nMenu ini aman dijalankan ulang kapan saja ketika guru lain menyelesaikan pengisian rapor. Cache Web App sudah diperbarui.';
      ss.toast('Berhasil menarik ' + res.syncedCount + ' siswa ke Log_Monitoring November!', 'Sukses', 8);
      ui.alert('Sinkronisasi Berhasil', summary, ui.ButtonSet.OK);
    } else {
      var errMsg = (res && res.message) ? res.message : 'Terjadi kesalahan saat sinkronisasi.';
      ss.toast('Gagal: ' + errMsg, 'Peringatan', 8);
      ui.alert('Sinkronisasi Gagal', errMsg, ui.ButtonSet.OK);
    }
  } catch (err) {
    SpreadsheetApp.getActiveSpreadsheet().toast('Kesalahan: ' + err.toString(), 'Error', 8);
    ui.alert('Kesalahan', err.toString(), ui.ButtonSet.OK);
  } finally {
    AUTH_INTERNAL_MENU_BYPASS_ = false;
  }
}

/**
 * ============================================================================
 * HIGH-PERFORMANCE CACHE ENGINE (POWERED BY APPS SCRIPT CACHESERVICE)
 * Mempercepat loading web app dari 2-5 detik menjadi <0.3 detik dengan cache memory.
 * Dilengkapi auto-invalidation agar data selalu segar saat guru menyimpan perubahan.
 * ============================================================================
 */
function getAppCacheVersion() {
  try {
    var cache = CacheService.getScriptCache();
    var ver = cache.get('ROBBANI_CACHE_VER');
    if (ver) return ver;
    var props = PropertiesService.getScriptProperties();
    ver = props.getProperty('ROBBANI_CACHE_VER') || '1';
    cache.put('ROBBANI_CACHE_VER', ver, 21600); // 6 jam
    return ver;
  } catch (e) {
    return '1';
  }
}

function invalidateDataCaches_() {
  try {
    var nextVer = String(Date.now());
    var cache = CacheService.getScriptCache();
    cache.put('ROBBANI_CACHE_VER', nextVer, 21600);
    var props = PropertiesService.getScriptProperties();
    props.setProperty('ROBBANI_CACHE_VER', nextVer);
  } catch (e) {
    Logger.log('Notice invalidateDataCaches_: ' + e.toString());
  }
}

/**
 * Menghasilkan kunci cache yang aman (< 200 karakter) menggunakan hash dual-FNV1a cepat
 */
function buildSafeCacheKey_(prefix, parts) {
  var raw = String(prefix || 'K_') + (Array.isArray(parts) ? parts.join('|') : String(parts || ''));
  if (raw.length <= 180) return raw;
  var h1 = 2166136261;
  var h2 = 2166136261;
  for (var i = 0; i < raw.length; i++) {
    var c = raw.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 16777619);
    h2 ^= (c ^ (i & 255));
    h2 = Math.imul(h2, 16777619);
  }
  var hex = ((h1 >>> 0).toString(36)) + '_' + ((h2 >>> 0).toString(36));
  return String(prefix || 'K_').substring(0, 32) + hex + '_' + raw.length;
}

/**
 * Menyimpan objek ke CacheService dengan pemecahan chunk otomatis jika ukuran > 85 KB
 */
function cachePutChunked_(key, dataObj, ttlSec) {
  try {
    var cache = CacheService.getScriptCache();
    if (!cache || !key || dataObj === undefined) return false;
    var jsonStr = JSON.stringify(dataObj);
    var ttl = parseInt(ttlSec, 10) || 600;
    var CHUNK_SIZE = 85000;

    if (jsonStr.length <= CHUNK_SIZE) {
      cache.put(key, jsonStr, ttl);
      return true;
    }

    var totalChunks = Math.ceil(jsonStr.length / CHUNK_SIZE);
    if (totalChunks > 20) return false; // Guard batas wajar (~1.7 MB)

    var batch = {};
    batch[key] = JSON.stringify({ __chunked: true, count: totalChunks });
    for (var i = 0; i < totalChunks; i++) {
      batch[key + '_c' + i] = jsonStr.substr(i * CHUNK_SIZE, CHUNK_SIZE);
    }
    if (typeof cache.putAll === 'function') {
      cache.putAll(batch, ttl);
    } else {
      for (var k in batch) {
        if (batch.hasOwnProperty(k)) cache.put(k, batch[k], ttl);
      }
    }
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Membaca objek dari CacheService (mendukung mode single maupun chunked)
 */
function cacheGetChunked_(key) {
  try {
    var cache = CacheService.getScriptCache();
    if (!cache || !key) return null;
    var raw = cache.get(key);
    if (!raw) return null;
    var parsed = JSON.parse(raw);
    if (!parsed || parsed.__chunked !== true || !parsed.count) {
      return parsed;
    }
    var count = parseInt(parsed.count, 10) || 0;
    if (count <= 0) return null;

    var chunkKeys = [];
    for (var i = 0; i < count; i++) {
      chunkKeys.push(key + '_c' + i);
    }
    var chunkMap = (typeof cache.getAll === 'function') ? cache.getAll(chunkKeys) : null;
    var fullStr = '';
    for (var j = 0; j < count; j++) {
      var ck = chunkKeys[j];
      var part = chunkMap ? chunkMap[ck] : cache.get(ck);
      if (typeof part !== 'string') return null;
      fullStr += part;
    }
    return JSON.parse(fullStr);
  } catch (e) {
    return null;
  }
}

/**
 * 3. INISIALISASI DATA AWAL UNTUK FRONTEND (DYNAMIC, CACHED & FUTURE-PROOF)
 * Mengambil data guru, kelas, bulan, surah, pengaturan, dan akun login.
 */
function formatStudentNameTitleCaseBackend(rawName) {
  var s = String(rawName || '').trim().replace(/\s+/g, ' ');
  if (!s) return '';
  return s.split(' ').map(function (word) {
    if (!word) return '';
    return word.split('-').map(function (part) {
      if (!part) return '';
      var lower = part.toLowerCase();
      return lower.replace(/^([^a-z0-9]*)([a-z])/, function (m, pfx, ch) {
        return pfx + ch.toUpperCase();
      });
    }).join('-');
  }).join(' ');
}

function normGuruLookupKeyBackend(str) {
  return String(str || '').toLowerCase()
    .replace(/^(ustadzah|ustadz|ust\.?|bapak|ibu)\s+/i, '')
    .split(',')[0]
    .replace(/[^a-z0-9]/g, '');
}

function buildGuruKelasMapBackend(ss, guruList, kelasList) {
  var map = {};
  try {
    var guruAliasToId = {};
    var guruNormEntries = [];
    var gList = guruList || [];
    for (var g = 0; g < gList.length; g++) {
      var gId = String(gList[g].id || '').trim();
      var gNama = String(gList[g].nama || '').trim();
      if (!gId) continue;
      map[gId] = [];
      guruAliasToId[gId.toLowerCase()] = gId;
      if (gNama) {
        guruAliasToId[gNama.toLowerCase()] = gId;
        guruAliasToId[gNama.toLowerCase().replace(/[^a-z0-9]/g, '')] = gId;
        var gNorm = normGuruLookupKeyBackend(gNama);
        if (gNorm) {
          if (!guruAliasToId[gNorm]) guruAliasToId[gNorm] = gId;
          guruNormEntries.push({ id: gId, norm: gNorm });
        }
      }
    }

    var kelasCanonLookup = {};
    var kList = kelasList || [];
    for (var k = 0; k < kList.length; k++) {
      var kObj = kList[k];
      var kId = String(kObj.id || '').trim();
      var kNama = String(kObj.nama || '').trim();
      if (!kId) continue;
      var cId = (typeof canonicalClassCode === 'function') ? canonicalClassCode(kId) : kId.toLowerCase().replace(/[^a-z0-9]/g, '');
      var cNama = (typeof canonicalClassCode === 'function') ? canonicalClassCode(kNama) : kNama.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (cId) kelasCanonLookup[cId] = kObj;
      if (cNama) kelasCanonLookup[cNama] = kObj;
      kelasCanonLookup[kId.toLowerCase()] = kObj;
    }

    var sheetSiswa = ss.getSheetByName('Data_Siswa');
    if (!sheetSiswa || sheetSiswa.getLastRow() <= 1) return map;

    var lastCol = Math.max(sheetSiswa.getLastColumn(), 6);
    var headers = sheetSiswa.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
    var colNama = 1, colKelas = -1, colIdKelas = -1, colGuru = 5;
    for (var h = 0; h < headers.length; h++) {
      var hNorm = String(headers[h] || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (hNorm === 'NAMASISWA' || hNorm === 'NAMA') colNama = h;
      else if (hNorm === 'IDGURU' || hNorm === 'GURU' || hNorm === 'PEMBIMBING') colGuru = h;
      else if (hNorm === 'IDKELAS') colIdKelas = h;
      else if (hNorm === 'KELAS' || hNorm === 'ROMBEL') colKelas = h;
    }

    var sData = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, lastCol).getDisplayValues();
    var seenPerGuru = {};

    for (var r = 0; r < sData.length; r++) {
      var rawNama = String(sData[r][colNama] || '').trim();
      var valKelas = (colKelas !== -1 && colKelas < sData[r].length) ? String(sData[r][colKelas] || '').trim() : '';
      var valIdKelas = (colIdKelas !== -1 && colIdKelas < sData[r].length) ? String(sData[r][colIdKelas] || '').trim() : '';
      var rawKelas = valKelas || valIdKelas || String(sData[r][4] || '').trim() || String(sData[r][3] || '').trim();
      var rawGuru = String((colGuru < sData[r].length ? sData[r][colGuru] : '') || '').trim();
      if (!rawNama || !rawKelas || !rawGuru) continue;

      var rawGuruNorm = normGuruLookupKeyBackend(rawGuru);
      var resolvedGuruId = guruAliasToId[rawGuru.toLowerCase()] ||
                           guruAliasToId[rawGuru.toLowerCase().replace(/[^a-z0-9]/g, '')] ||
                           guruAliasToId[rawGuruNorm] ||
                           '';
      if (!resolvedGuruId && rawGuruNorm && rawGuruNorm.length >= 4) {
        for (var ge = 0; ge < guruNormEntries.length; ge++) {
          var gn = guruNormEntries[ge].norm;
          if (gn.indexOf(rawGuruNorm) !== -1 || rawGuruNorm.indexOf(gn) !== -1) {
            resolvedGuruId = guruNormEntries[ge].id;
            break;
          }
        }
      }
      if (!resolvedGuruId) continue;

      var cKelas = (typeof canonicalClassCode === 'function') ? canonicalClassCode(rawKelas) : rawKelas.toLowerCase().replace(/[^a-z0-9]/g, '');
      var matchedKelas = kelasCanonLookup[cKelas] || kelasCanonLookup[rawKelas.toLowerCase()] || null;
      if (!matchedKelas) {
        var normNum = rawKelas.replace(/^kelas\s*/i, '').trim();
        matchedKelas = {
          id: rawKelas,
          nama: /^kelas\s+/i.test(rawKelas) ? rawKelas : ('Kelas ' + normNum)
        };
      }

      if (!seenPerGuru[resolvedGuruId]) seenPerGuru[resolvedGuruId] = {};
      var uniqKey = ((typeof canonicalClassCode === 'function') ? canonicalClassCode(matchedKelas.id) : matchedKelas.id.toLowerCase());
      if (!seenPerGuru[resolvedGuruId][uniqKey]) {
        seenPerGuru[resolvedGuruId][uniqKey] = true;
        if (!map[resolvedGuruId]) map[resolvedGuruId] = [];
        map[resolvedGuruId].push(matchedKelas);
      }
    }

    Object.keys(map).forEach(function (gid) {
      map[gid].sort(function (a, b) {
        return compareKelasItemsBackend(a.id, a.nama, b.id, b.nama);
      });
    });
  } catch (err) {
    Logger.log('Error buildGuruKelasMapBackend: ' + err.toString());
  }
  return map;
}

function getInitialData() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sGuruTmp = ss.getSheetByName('Data_Guru');
    var sKelasTmp = ss.getSheetByName('Data_Kelas');
    var sUserTmp = ss.getSheetByName('Data_Pengguna');
    var sSiswaTmp = ss.getSheetByName('Data_Siswa');
    var rowFp = 'r' + (sGuruTmp ? sGuruTmp.getLastRow() : 0) + '_' + (sKelasTmp ? sKelasTmp.getLastRow() : 0) + '_' + (sUserTmp ? sUserTmp.getLastRow() : 0) + '_' + (sSiswaTmp ? sSiswaTmp.getLastRow() : 0);

    var cacheVer = getAppCacheVersion();
    var cacheKey = buildSafeCacheKey_('INIT_V3_', [cacheVer, rowFp]);
    var baseData = cacheGetChunked_(cacheKey);
    if (baseData && !baseData.guruKelasMap) baseData = null;

    if (!baseData) {
      // Pastikan database sinkron saat pertama kali diakses
      if (typeof autoRepairDatabaseIfNeeded === 'function') {
        autoRepairDatabaseIfNeeded(ss);
      }

      // A. Ambil Master Guru dari Data_Guru
      var guruList = [];
      var sheetGuru = ss.getSheetByName('Data_Guru');
      if (sheetGuru && sheetGuru.getLastRow() > 1) {
        var gData = sheetGuru.getRange(2, 1, sheetGuru.getLastRow() - 1, 2).getDisplayValues();
        for (var g = 0; g < gData.length; g++) {
          var gId = String(gData[g][0] || '').trim();
          var gNama = String(gData[g][1] || '').trim();
          if (gId && gNama) {
            guruList.push({ id: gId, nama: gNama });
          }
        }
      }

      // B. Ambil Master Kelas dari Data_Kelas (diurutkan otomatis berdasarkan jenjang & rombel)
      var kelasList = [];
      var sheetKelas = ss.getSheetByName('Data_Kelas');
      if (sheetKelas && sheetKelas.getLastRow() > 1) {
        var kData = sheetKelas.getRange(2, 1, sheetKelas.getLastRow() - 1, 2).getDisplayValues();
        for (var k = 0; k < kData.length; k++) {
          var kId = String(kData[k][0] || '').trim();
          var kNama = String(kData[k][1] || '').trim();
          if (kId) {
            kelasList.push({ id: kId, nama: kNama || ('Kelas ' + kId) });
          }
        }
        kelasList.sort(function (a, b) {
          return compareKelasItemsBackend(a.id, a.nama, b.id, b.nama);
        });
      }

      // C. Daftar Bulan Akademik TP 2026/2027
      var bulanList = [
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'
      ];

      // E. Pengaturan Pejabat Penandatangan
      var settings = getAppSettings();

      // F. Daftar Akun Pengguna Publik untuk Dropdown Login
      var userList = (typeof getPublicUserList === 'function') ? getPublicUserList() : [];

      // G. Kamus Surah per Juz
      var surahMap = getSurahJuzMap();

      // H. Pengaturan Titimangsa Rapor & Target Kurikulum Surah (Dinamis Rapor)
      var raportSettings = (typeof getRaportSettings === 'function') ? getRaportSettings() : {
        namaSekolah: 'SDIT Robbani',
        tempatTitimangsa: 'Banjarbaru',
        tanggalRaport: '26 Juni 2026',
        tahunPelajaran: '2025/2026',
        semester: 'Genap',
        namaKepalaSekolah: '',
        namaWakaAlquran: '',
        alamatSekolah: 'Jl. Bumi Berkat 5, RT. 10 Sungai Ulin',
        hasGeminiApiKey: false
      };
      var raportTargetsRes = (typeof getRaportCurriculumTargets === 'function')
        ? getRaportCurriculumTargets(raportSettings.semester || 'Genap')
        : { targets: {} };

      // I. Pengaturan Identitas & Branding Sekolah
      var branding = getBrandingSettings();

      // J. Pemetaan Guru -> Daftar Kelas Unik yang Diampu berdasarkan Data_Siswa
      var guruKelasMap = buildGuruKelasMapBackend(ss, guruList, kelasList);

      // K. Template Catatan Harian Dinamis
      var dailyNoteTemplates = (typeof getDailyNoteTemplates === 'function') ? getDailyNoteTemplates() : [];

      baseData = {
        guru: guruList,
        kelas: kelasList,
        guruKelasMap: guruKelasMap,
        bulan: bulanList,
        surahMap: surahMap,
        settings: settings,
        branding: branding,
        userList: userList,
        raportSettings: raportSettings,
        raportTargets: raportTargetsRes.targets || {},
        dailyNoteTemplates: dailyNoteTemplates
      };

      cachePutChunked_(cacheKey, baseData, 1800); // Cache 30 menit (Chunked)
    }

    // D. Penentuan Bulan Default Secara Dinamis (Zona Waktu Asia/Jakarta)
    // SELALU dihitung dinamis setiap request saat ini (tidak di-cache)
    var now = new Date();
    var currentDay = parseInt(Utilities.formatDate(now, 'Asia/Jakarta', 'd'), 10);
    var currentMonthNum = parseInt(Utilities.formatDate(now, 'Asia/Jakarta', 'M'), 10); // 1 - 12
    var monthNamesIndo = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    var targetMonthIdx = (currentDay < 26) ? (currentMonthNum - 2 + 12) % 12 : (currentMonthNum - 1);
    var dynamicDefaultBulan = monthNamesIndo[targetMonthIdx] || 'Oktober';

    return {
      status: 'success',
      cacheVer: cacheVer,
      guru: baseData.guru || [],
      kelas: baseData.kelas || [],
      guruKelasMap: baseData.guruKelasMap || {},
      bulan: baseData.bulan || [],
      defaultBulan: dynamicDefaultBulan,
      surahMap: baseData.surahMap || {},
      settings: baseData.settings || {},
      branding: baseData.branding || getBrandingSettings(),
      userList: baseData.userList || [],
      raportSettings: baseData.raportSettings || {},
      raportTargets: baseData.raportTargets || {},
      dailyNoteTemplates: baseData.dailyNoteTemplates || ((typeof getDailyNoteTemplates === 'function') ? getDailyNoteTemplates() : [])
    };
  } catch (err) {
    Logger.log('Error getInitialData: ' + err.toString());
    return {
      status: 'error',
      message: err.toString(),
      guru: [],
      kelas: [],
      bulan: [],
      defaultBulan: 'Oktober',
      surahMap: {},
      settings: {},
      branding: getBrandingSettings(),
      userList: [],
      raportSettings: {},
      raportTargets: {}
    };
  }
}

/**
 * 4. PENGATURAN IDENTITAS PEJABAT PENANDATANGAN DOKUMEN F4 (TERPUSAT)
 */
function getAppSettings() {
  var defaults = {
    namaKepalaSekolah: '',
    nipKepalaSekolah: '',
    namaWakaAlquran1: '',
    nipWakaAlquran1: '',
    namaWakaAlquran2: '',
    nipWakaAlquran2: '',
    namaWakaAlquran: '',
    nipWakaAlquran: ''
  };

  try {
    var props = PropertiesService.getScriptProperties();
    var raw = props.getProperty('ROBBANI_APP_SETTINGS');
    if (raw) {
      var parsed = JSON.parse(raw);
      var waka1 = String(parsed.namaWakaAlquran1 || parsed.namaWakaAlquran || defaults.namaWakaAlquran1).trim();
      var nipWaka1 = String(parsed.nipWakaAlquran1 !== undefined ? parsed.nipWakaAlquran1 : (parsed.nipWakaAlquran || '')).trim();
      var waka2 = String(parsed.namaWakaAlquran2 || parsed.namaWakaAlquran || waka1 || defaults.namaWakaAlquran2).trim();
      var nipWaka2 = String(parsed.nipWakaAlquran2 !== undefined ? parsed.nipWakaAlquran2 : (parsed.nipWakaAlquran || '')).trim();
      return {
        namaKepalaSekolah: String(parsed.namaKepalaSekolah || defaults.namaKepalaSekolah).trim(),
        nipKepalaSekolah: String(parsed.nipKepalaSekolah || '').trim(),
        namaWakaAlquran1: waka1,
        nipWakaAlquran1: nipWaka1,
        namaWakaAlquran2: waka2,
        nipWakaAlquran2: nipWaka2,
        namaWakaAlquran: waka2 || waka1,
        nipWakaAlquran: nipWaka2 || nipWaka1
      };
    }

    // Migrasi halus bila sebelumnya tersimpan di ROBBANI_RAPORT_SETTINGS
    var rawRaport = props.getProperty('ROBBANI_RAPORT_SETTINGS');
    if (rawRaport) {
      var rp = JSON.parse(rawRaport);
      if (rp.namaKepalaSekolah || rp.namaWakaAlquran) {
        var rKepsek = String(rp.namaKepalaSekolah || defaults.namaKepalaSekolah).trim();
        var rWaka = String(rp.namaWakaAlquran || defaults.namaWakaAlquran1).trim();
        return {
          namaKepalaSekolah: rKepsek,
          nipKepalaSekolah: '',
          namaWakaAlquran1: rWaka,
          nipWakaAlquran1: '',
          namaWakaAlquran2: rWaka,
          nipWakaAlquran2: '',
          namaWakaAlquran: rWaka,
          nipWakaAlquran: ''
        };
      }
    }
  } catch (e) {
    Logger.log('Error getAppSettings from props: ' + e.toString());
  }

  return defaults;
}

function saveAppSettings(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload) return { status: 'error', message: 'Data pengaturan kosong.' };
    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan pengaturan pejabat. Silakan coba lagi.', function () {
      var current = getAppSettings();
      var waka1 = String(payload.namaWakaAlquran1 || payload.namaWakaAlquran || current.namaWakaAlquran1 || '').trim();
      var nipWaka1 = String(payload.nipWakaAlquran1 !== undefined ? payload.nipWakaAlquran1 : (payload.nipWakaAlquran || '')).trim();
      var waka2 = String(payload.namaWakaAlquran2 || payload.namaWakaAlquran || current.namaWakaAlquran2 || waka1).trim();
      var nipWaka2 = String(payload.nipWakaAlquran2 !== undefined ? payload.nipWakaAlquran2 : (payload.nipWakaAlquran || '')).trim();
      var clean = {
        namaKepalaSekolah: String(payload.namaKepalaSekolah || current.namaKepalaSekolah || '').trim(),
        nipKepalaSekolah: String(payload.nipKepalaSekolah || '').trim(),
        namaWakaAlquran1: waka1,
        nipWakaAlquran1: nipWaka1,
        namaWakaAlquran2: waka2,
        nipWakaAlquran2: nipWaka2,
        namaWakaAlquran: waka2 || waka1,
        nipWakaAlquran: nipWaka2 || nipWaka1
      };
      var props = PropertiesService.getScriptProperties();
      props.setProperty('ROBBANI_APP_SETTINGS', JSON.stringify(clean));
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return { status: 'success', message: 'Pengaturan pejabat penandatangan berhasil disimpan!', settings: clean };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

/* ========================================================================== */
/* TEMPLATE CATATAN EVALUASI HARIAN (DINAMIS DARI PENGATURAN)                 */
/* ========================================================================== */

var DEFAULT_DAILY_NOTE_TEMPLATES = [
  'Drill',
  'Lancar tartil, makhraj huruf jelas',
  'Perlu pengulangan pada bacaan panjang (mad)',
  'Belum lancar, perlu bimbingan intensif',
  'Suara pelan, perbaiki kejelasan huruf & harakat'
];

function sanitizeDailyNoteTemplatesServer_(rawList) {
  var source = Array.isArray(rawList) ? rawList : [];
  var out = [];
  var seen = {};
  for (var i = 0; i < source.length; i++) {
    var txt = String(source[i] || '').replace(/[\r\n]+/g, ' ').trim();
    if (!txt) continue;
    var key = txt.toLowerCase();
    if (seen[key]) continue;
    seen[key] = true;
    out.push(txt);
    if (out.length >= 50) break;
  }
  return out;
}

function getDailyNoteTemplates() {
  try {
    var props = PropertiesService.getScriptProperties();
    var raw = props.getProperty('ROBBANI_DAILY_NOTE_TEMPLATES');
    if (raw) {
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return sanitizeDailyNoteTemplatesServer_(parsed);
      }
    }
  } catch (e) {
    Logger.log('Error getDailyNoteTemplates: ' + e.toString());
  }
  return DEFAULT_DAILY_NOTE_TEMPLATES.slice();
}

function saveDailyNoteTemplates(templatesList, authToken) {
  try {
    var payloadObj = (templatesList && !Array.isArray(templatesList) && typeof templatesList === 'object') ? templatesList : null;
    var auth = verifyAuthSessionServer(authToken, ['admin'], payloadObj);
    if (!auth.ok) return auth.errorRes;

    var rawArr = Array.isArray(templatesList)
      ? templatesList
      : (payloadObj && Array.isArray(payloadObj.templates) ? payloadObj.templates : null);
    if (!rawArr) {
      return { status: 'error', message: 'Daftar template catatan harian tidak valid.' };
    }

    var cleanList = sanitizeDailyNoteTemplatesServer_(rawArr);
    if (cleanList.length === 0) {
      return { status: 'error', message: 'Minimal harus ada 1 template catatan harian.' };
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan template catatan harian. Silakan coba lagi.', function () {
      PropertiesService.getScriptProperties().setProperty('ROBBANI_DAILY_NOTE_TEMPLATES', JSON.stringify(cleanList));
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return { status: 'success', message: 'Template catatan harian berhasil disimpan!', templates: cleanList };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

function extractClassGradeNumberBackend(kelasStr) {
  if (!kelasStr) return 0;
  var s = String(kelasStr).trim().toUpperCase();
  if (!s || s === 'SEMUA' || s.indexOf('SEMUA') === 0) return 0;
  var m = s.match(/([1-6])/);
  if (m) return parseInt(m[1], 10);
  if (/^VI(\b|\s|\(|$)/.test(s)) return 6;
  if (/^IV(\b|\s|\(|$)/.test(s)) return 4;
  if (/^V(\b|\s|\(|$)/.test(s)) return 5;
  if (/^III(\b|\s|\(|$)/.test(s)) return 3;
  if (/^II(\b|\s|\(|$)/.test(s)) return 2;
  if (/^I(\b|\s|\(|$)/.test(s)) return 1;
  return 0;
}

function resolvePejabatPenandatanganBackend(kelasStr, appSettings) {
  var base = getAppSettings();
  var src = appSettings || {};
  var kepsek = String(src.namaKepalaSekolah || base.namaKepalaSekolah || '').trim();
  var nipKepsek = String(src.nipKepalaSekolah !== undefined ? src.nipKepalaSekolah : (base.nipKepalaSekolah || '')).trim();
  var waka1 = String(src.namaWakaAlquran1 || base.namaWakaAlquran1 || src.namaWakaAlquran || base.namaWakaAlquran || '').trim();
  var nipWaka1 = String(src.nipWakaAlquran1 !== undefined ? src.nipWakaAlquran1 : (base.nipWakaAlquran1 || '')).trim();
  var waka2 = String(src.namaWakaAlquran2 || base.namaWakaAlquran2 || src.namaWakaAlquran || base.namaWakaAlquran || waka1).trim();
  var nipWaka2 = String(src.nipWakaAlquran2 !== undefined ? src.nipWakaAlquran2 : (base.nipWakaAlquran2 || '')).trim();

  var grade = extractClassGradeNumberBackend(kelasStr);
  if (grade >= 4) {
    return {
      mode: 'single',
      grade: grade,
      namaKepalaSekolah: kepsek,
      nipKepalaSekolah: nipKepsek,
      namaWaka: waka1 || waka2,
      nipWaka: nipWaka1 || ''
    };
  }
  if (grade >= 1 && grade <= 3) {
    return {
      mode: 'single',
      grade: grade,
      namaKepalaSekolah: kepsek,
      nipKepalaSekolah: nipKepsek,
      namaWaka: waka2 || waka1,
      nipWaka: nipWaka2 || ''
    };
  }
  return {
    mode: 'both',
    grade: 0,
    namaKepalaSekolah: kepsek,
    nipKepalaSekolah: nipKepsek,
    namaWaka1: waka1 || waka2,
    nipWaka1: nipWaka1 || '',
    namaWaka2: waka2 || waka1,
    nipWaka2: nipWaka2 || ''
  };
}

function escapePdfHtmlBackend(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPdfSignatureBlockHtmlBackend(kelasStr, appSettings, jabatanKepsekHtml, kotaTanggalText) {
  var resolved = resolvePejabatPenandatanganBackend(kelasStr, appSettings);
  var fmtNip = function (rawNip) {
    var n = String(rawNip || '').trim();
    return n ? ('NIP/NPY. ' + escapePdfHtmlBackend(n)) : '';
  };

  if (resolved.mode === 'both') {
    return '<table style="width: 100%; border-collapse: collapse; margin-top: 22px; page-break-inside: avoid; font-size: 8pt;">' +
      '<tr>' +
        '<td style="width: 50%; border: none; text-align: center; vertical-align: top; padding: 0 8px;">' +
          '<p style="margin: 0;">&nbsp;</p>' +
          '<p style="margin: 2px 0 0 0;"><strong>Wakil Kepala Sekolah Bidang Al-Qur\'an 1</strong></p>' +
          '<div style="height: 46px;"></div>' +
          '<p style="margin: 0;"><u>' + escapePdfHtmlBackend(resolved.namaWaka1) + '</u><br><small>' + fmtNip(resolved.nipWaka1) + '</small></p>' +
        '</td>' +
        '<td style="width: 50%; border: none; text-align: center; vertical-align: top; padding: 0 8px;">' +
          '<p style="margin: 0;">' + kotaTanggalText + '</p>' +
          '<p style="margin: 2px 0 0 0;"><strong>Wakil Kepala Sekolah Bidang Al-Qur\'an 2</strong></p>' +
          '<div style="height: 46px;"></div>' +
          '<p style="margin: 0;"><u>' + escapePdfHtmlBackend(resolved.namaWaka2) + '</u><br><small>' + fmtNip(resolved.nipWaka2) + '</small></p>' +
        '</td>' +
      '</tr>' +
      '<tr>' +
        '<td colspan="2" style="border: none; text-align: center; vertical-align: top; padding: 18px 8px 0 8px;">' +
          '<p style="margin: 0;">Mengetahui,</p>' +
          '<p style="margin: 2px 0 0 0;"><strong>' + jabatanKepsekHtml + '</strong></p>' +
          '<div style="height: 46px;"></div>' +
          '<p style="margin: 0;"><u>' + escapePdfHtmlBackend(resolved.namaKepalaSekolah) + '</u><br><small>' + fmtNip(resolved.nipKepalaSekolah) + '</small></p>' +
        '</td>' +
      '</tr>' +
    '</table>';
  }

  return '<table style="width: 100%; border-collapse: collapse; margin-top: 22px; page-break-inside: avoid; font-size: 8pt;">' +
    '<tr>' +
      '<td style="width: 50%; border: none; text-align: center; vertical-align: top; padding: 0 8px;">' +
        '<p style="margin: 0;">Mengetahui,</p>' +
        '<p style="margin: 2px 0 0 0;"><strong>' + jabatanKepsekHtml + '</strong></p>' +
        '<div style="height: 46px;"></div>' +
        '<p style="margin: 0;"><u>' + escapePdfHtmlBackend(resolved.namaKepalaSekolah) + '</u><br><small>' + fmtNip(resolved.nipKepalaSekolah) + '</small></p>' +
      '</td>' +
      '<td style="width: 50%; border: none; text-align: center; vertical-align: top; padding: 0 8px;">' +
        '<p style="margin: 0;">' + kotaTanggalText + '</p>' +
        '<p style="margin: 2px 0 0 0;"><strong>Wakil Kepala Sekolah Bidang Al-Qur\'an</strong></p>' +
        '<div style="height: 46px;"></div>' +
        '<p style="margin: 0;"><u>' + escapePdfHtmlBackend(resolved.namaWaka) + '</u><br><small>' + fmtNip(resolved.nipWaka) + '</small></p>' +
      '</td>' +
    '</tr>' +
  '</table>';
}

function canonicalClassCode(str) {
  if (!str) return '';
  var s = String(str).trim().toLowerCase();
  s = s.replace(/^kelas\s*/i, '');
  s = s.replace(/^k[-_\s]*/i, '');
  s = s.replace(/[^a-z0-9]/g, '');
  return s;
}

function normalizeGoogleDriveImageUrlBackend(url) {
  if (!url) return '';
  var s = String(url).trim();
  var match = s.match(/\/d\/([a-zA-Z0-9_-]+)/) || s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
    return 'https://lh3.googleusercontent.com/d/' + match[1];
  }
  return s;
}

/**
 * 4B. PENGATURAN IDENTITAS & BRANDING SEKOLAH (SIDEBAR, HEADER & RAPOR)
 */
function clampIntRangeBackend(val, min, max, fallback) {
  var num = parseInt(val, 10);
  if (isNaN(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function getBrandingSettings() {
  try {
    var props = PropertiesService.getScriptProperties();
    var raw = props.getProperty('ROBBANI_BRANDING_SETTINGS');
    if (raw) {
      var parsed = JSON.parse(raw);
      return {
        logoUtamaUrl: normalizeGoogleDriveImageUrlBackend(parsed.logoUtamaUrl) || 'https://lh3.googleusercontent.com/d/1jGtDm05O5l_GZ0iqKQ1JYJTef5GGraY0',
        logoSidebarUrl: normalizeGoogleDriveImageUrlBackend(parsed.logoSidebarUrl) || 'https://lh3.googleusercontent.com/d/1tBfEmEKCQAHQCDUzjU1xdueGnqHXLpeQ',
        logoDokumenUrl: normalizeGoogleDriveImageUrlBackend(parsed.logoDokumenUrl || parsed.logoSekolahUrl) || 'https://lh3.googleusercontent.com/d/1jGtDm05O5l_GZ0iqKQ1JYJTef5GGraY0',
        logoWafaUrl: (parsed.logoWafaUrl && parsed.logoWafaUrl.indexOf('1484P7') === -1) ? normalizeGoogleDriveImageUrlBackend(parsed.logoWafaUrl) : 'https://lh3.googleusercontent.com/d/1dVXUFJPAsLKqM2ni8Tw1K-qKi1OKTWGi',
        logoPreloaderUrl: normalizeGoogleDriveImageUrlBackend(parsed.logoPreloaderUrl) || '',
        backgroundWatermarkUrl: normalizeGoogleDriveImageUrlBackend(parsed.backgroundWatermarkUrl) || '',
        loginBackgroundUrl: normalizeGoogleDriveImageUrlBackend(parsed.loginBackgroundUrl) || '',
        backgroundWatermarkOffsetX: clampIntRangeBackend(parsed.backgroundWatermarkOffsetX, -50, 50, 0),
        backgroundWatermarkOffsetY: clampIntRangeBackend(parsed.backgroundWatermarkOffsetY, -50, 50, 0),
        backgroundWatermarkZoom: clampIntRangeBackend(parsed.backgroundWatermarkZoom, 50, 220, 105),
        backgroundWatermarkOpacity: clampIntRangeBackend(parsed.backgroundWatermarkOpacity, 3, 35, 9),
        headerTitle: parsed.headerTitle || "Monitoring Pembelajaran Al-Qur'an & Tahfidz",
        headerSubtitle: parsed.headerSubtitle || parsed.namaSekolah || "SDIT ROBBANI BANJARBARU",
        namaAplikasi: parsed.namaAplikasi || "Sistem Al-Qur'an Terpadu",
        subAplikasi: parsed.subAplikasi || "Harian & Bulanan",
        namaSekolah: parsed.namaSekolah || "SDIT ROBBANI BANJARBARU",
        alamatSekolah: parsed.alamatSekolah || "Jl. Bumi Berkat 5, RT. 10 Sungai Ulin",
        footerCopyright: parsed.footerCopyright || "© 2026 Al-Qur'an Daily & Monitoring — SDIT Robbani Banjarbaru",
        footerDeveloper: parsed.footerDeveloper || "Muhammad Azmal Mushaffa, S.Pd., M.M."
      };
    }
  } catch (e) {
    Logger.log('Error getBrandingSettings: ' + e.toString());
  }

  return {
    logoUtamaUrl: 'https://lh3.googleusercontent.com/d/1jGtDm05O5l_GZ0iqKQ1JYJTef5GGraY0',
    logoSidebarUrl: 'https://lh3.googleusercontent.com/d/1tBfEmEKCQAHQCDUzjU1xdueGnqHXLpeQ',
    logoDokumenUrl: 'https://lh3.googleusercontent.com/d/1jGtDm05O5l_GZ0iqKQ1JYJTef5GGraY0',
    logoWafaUrl: 'https://lh3.googleusercontent.com/d/1dVXUFJPAsLKqM2ni8Tw1K-qKi1OKTWGi',
    logoPreloaderUrl: '',
    backgroundWatermarkUrl: '',
    loginBackgroundUrl: '',
    backgroundWatermarkOffsetX: 0,
    backgroundWatermarkOffsetY: 0,
    backgroundWatermarkZoom: 105,
    backgroundWatermarkOpacity: 9,
    headerTitle: "Monitoring Pembelajaran Al-Qur'an & Tahfidz",
    headerSubtitle: "SDIT ROBBANI BANJARBARU",
    namaAplikasi: "Sistem Al-Qur'an Terpadu",
    subAplikasi: "Harian & Bulanan",
    namaSekolah: "SDIT ROBBANI BANJARBARU",
    alamatSekolah: "Jl. Bumi Berkat 5, RT. 10 Sungai Ulin",
    footerCopyright: "© 2026 Al-Qur'an Daily & Monitoring — SDIT Robbani Banjarbaru",
    footerDeveloper: "Muhammad Azmal Mushaffa, S.Pd., M.M."
  };
}

function saveBrandingSettings(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload) return { status: 'error', message: 'Data identitas branding kosong.' };
    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan identitas sekolah. Silakan coba lagi.', function () {
      var current = getBrandingSettings();
      var merged = {
        logoUtamaUrl: normalizeGoogleDriveImageUrlBackend(payload.logoUtamaUrl || current.logoUtamaUrl || 'https://lh3.googleusercontent.com/d/1jGtDm05O5l_GZ0iqKQ1JYJTef5GGraY0'),
        logoSidebarUrl: normalizeGoogleDriveImageUrlBackend(payload.logoSidebarUrl || current.logoSidebarUrl || 'https://lh3.googleusercontent.com/d/1tBfEmEKCQAHQCDUzjU1xdueGnqHXLpeQ'),
        logoDokumenUrl: normalizeGoogleDriveImageUrlBackend(payload.logoDokumenUrl || payload.logoSekolahUrl || current.logoDokumenUrl || 'https://lh3.googleusercontent.com/d/1jGtDm05O5l_GZ0iqKQ1JYJTef5GGraY0'),
        logoWafaUrl: normalizeGoogleDriveImageUrlBackend(payload.logoWafaUrl || current.logoWafaUrl || 'https://lh3.googleusercontent.com/d/1dVXUFJPAsLKqM2ni8Tw1K-qKi1OKTWGi'),
        logoPreloaderUrl: normalizeGoogleDriveImageUrlBackend(payload.logoPreloaderUrl !== undefined ? payload.logoPreloaderUrl : (current.logoPreloaderUrl || '')),
        backgroundWatermarkUrl: normalizeGoogleDriveImageUrlBackend(
          payload.backgroundWatermarkUrl !== undefined
            ? payload.backgroundWatermarkUrl
            : (current.backgroundWatermarkUrl || '')
        ) || '',
        loginBackgroundUrl: normalizeGoogleDriveImageUrlBackend(
          payload.loginBackgroundUrl !== undefined
            ? payload.loginBackgroundUrl
            : (current.loginBackgroundUrl || '')
        ) || '',
        backgroundWatermarkOffsetX: clampIntRangeBackend(
          payload.backgroundWatermarkOffsetX !== undefined ? payload.backgroundWatermarkOffsetX : current.backgroundWatermarkOffsetX,
          -50, 50, 0
        ),
        backgroundWatermarkOffsetY: clampIntRangeBackend(
          payload.backgroundWatermarkOffsetY !== undefined ? payload.backgroundWatermarkOffsetY : current.backgroundWatermarkOffsetY,
          -50, 50, 0
        ),
        backgroundWatermarkZoom: clampIntRangeBackend(
          payload.backgroundWatermarkZoom !== undefined ? payload.backgroundWatermarkZoom : current.backgroundWatermarkZoom,
          50, 220, 105
        ),
        backgroundWatermarkOpacity: clampIntRangeBackend(
          payload.backgroundWatermarkOpacity !== undefined ? payload.backgroundWatermarkOpacity : current.backgroundWatermarkOpacity,
          3, 35, 9
        ),
        headerTitle: String(payload.headerTitle || current.headerTitle || "Monitoring Pembelajaran Al-Qur'an & Tahfidz").trim(),
        headerSubtitle: String(payload.headerSubtitle || current.headerSubtitle || payload.namaSekolah || "SDIT ROBBANI BANJARBARU").trim(),
        namaAplikasi: String(payload.namaAplikasi || current.namaAplikasi || '').trim(),
        subAplikasi: String(payload.subAplikasi || current.subAplikasi || '').trim(),
        namaSekolah: String(payload.namaSekolah || current.namaSekolah || '').trim(),
        alamatSekolah: String(payload.alamatSekolah || current.alamatSekolah || '').trim(),
        footerCopyright: String(payload.footerCopyright || current.footerCopyright || '').trim(),
        footerDeveloper: String(payload.footerDeveloper || current.footerDeveloper || '').trim()
      };

      var props = PropertiesService.getScriptProperties();
      props.setProperty('ROBBANI_BRANDING_SETTINGS', JSON.stringify(merged));
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return { status: 'success', message: 'Identitas & branding sekolah berhasil disimpan!', branding: merged };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

/**
 * 4C. MASTER DATA GURU & AKUN PENGGUNA (CRUD MANDIRI TANPA BUKA DATABASE)
 */
function getAdminGuruList(authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { guru: [] });

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetGuru = ss.getSheetByName('Data_Guru');
    var sheetUser = ss.getSheetByName('Data_Pengguna');
    if (!sheetGuru || sheetGuru.getLastRow() <= 1) {
      return { status: 'success', guru: [] };
    }

    var userMapById = {};
    var userMapByNama = {};
    if (sheetUser && sheetUser.getLastRow() > 1) {
      var uData = sheetUser.getRange(2, 1, sheetUser.getLastRow() - 1, 5).getDisplayValues();
      for (var u = 0; u < uData.length; u++) {
        var uId = String(uData[u][0] || '').trim();
        var uNama = String(uData[u][1] || '').trim();
        var uRole = String(uData[u][2] || 'guru').trim().toLowerCase();
        var uPass = String(uData[u][3] || '').trim();
        var uIdGuru = String(uData[u][4] || '').trim();
        var uEntry = { idUser: uId || uIdGuru, role: uRole || 'guru', password: uPass };
        if (uIdGuru) {
          userMapById[uIdGuru] = uEntry;
        }
        if (uId && !userMapById[uId]) {
          userMapById[uId] = uEntry;
        }
        if (uNama) {
          var normNama = uNama.toLowerCase();
          if (!userMapByNama[normNama]) {
            userMapByNama[normNama] = uEntry;
          }
        }
      }
    }

    var gData = sheetGuru.getRange(2, 1, sheetGuru.getLastRow() - 1, 2).getDisplayValues();
    var list = [];
    for (var i = 0; i < gData.length; i++) {
      var gId = String(gData[i][0] || '').trim();
      var gNama = String(gData[i][1] || '').trim();
      if (gId && gNama) {
        var uInfo = userMapById[gId] || userMapByNama[gNama.toLowerCase()] || { idUser: gId, role: 'guru', password: '' };
        list.push({
          idGuru: gId,
          namaGuru: gNama,
          role: uInfo.role,
          idUser: uInfo.idUser,
          password: uInfo.password || '',
          hasPassword: !!uInfo.password
        });
      }
    }
    return { status: 'success', guru: list };
  } catch (err) {
    return { status: 'error', message: err.toString(), guru: [] };
  }
}

function saveAdminGuru(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload || !payload.namaGuru) {
      return { status: 'error', message: 'Nama guru wajib diisi.' };
    }
    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan data guru. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheetGuru = ss.getSheetByName('Data_Guru');
      var sheetUser = ss.getSheetByName('Data_Pengguna');

      if (!sheetGuru) {
        sheetGuru = ss.insertSheet('Data_Guru');
        sheetGuru.appendRow(['ID_Guru', 'Nama_Guru']);
      }
      if (!sheetUser) {
        sheetUser = ss.insertSheet('Data_Pengguna');
        sheetUser.appendRow(['ID_User', 'Nama_Pengguna', 'Role', 'Password', 'ID_Guru']);
      }

      var idGuru = String(payload.idGuru || '').trim();
      var namaGuru = String(payload.namaGuru || '').trim();
      var role = String(payload.role || 'guru').trim().toLowerCase();
      var password = String(payload.password || '').trim();

      var gData = sheetGuru.getLastRow() > 1 ? sheetGuru.getRange(2, 1, sheetGuru.getLastRow() - 1, 2).getDisplayValues() : [];
      var targetRowGuru = -1;

      if (idGuru) {
        for (var i = 0; i < gData.length; i++) {
          if (String(gData[i][0] || '').trim().toLowerCase() === idGuru.toLowerCase()) {
            targetRowGuru = i + 2;
            break;
          }
        }
      }

      if (targetRowGuru === -1) {
        // Auto-generate ID_Guru jika baru
        if (!idGuru) {
          var maxNum = 0;
          for (var j = 0; j < gData.length; j++) {
            var curId = String(gData[j][0] || '').trim();
            var m = curId.match(/\d+/);
            if (m) {
              var n = parseInt(m[0], 10);
              if (n > maxNum) maxNum = n;
            }
          }
          idGuru = 'G-' + ('00' + (maxNum + 1)).slice(-3);
        }
        sheetGuru.appendRow([idGuru, namaGuru]);
      } else {
        sheetGuru.getRange(targetRowGuru, 2).setValue(namaGuru);
      }

      // Sinkronkan akun login di Data_Pengguna
      var uData = sheetUser.getLastRow() > 1 ? sheetUser.getRange(2, 1, sheetUser.getLastRow() - 1, 5).getDisplayValues() : [];
      var targetRowUser = -1;
      for (var u = 0; u < uData.length; u++) {
        if (String(uData[u][4] || '').trim().toLowerCase() === idGuru.toLowerCase() ||
            String(uData[u][0] || '').trim().toLowerCase() === idGuru.toLowerCase()) {
          targetRowUser = u + 2;
          break;
        }
      }

      var defaultPass = password || '123456';
      if (targetRowUser === -1) {
        sheetUser.appendRow([idGuru, namaGuru, role, defaultPass, idGuru]);
      } else {
        sheetUser.getRange(targetRowUser, 2).setValue(namaGuru);
        sheetUser.getRange(targetRowUser, 3).setValue(role);
        if (password) {
          sheetUser.getRange(targetRowUser, 4).setValue(password);
        }
        sheetUser.getRange(targetRowUser, 5).setValue(idGuru);
      }

      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return { status: 'success', message: 'Data guru ' + namaGuru + ' (' + idGuru + ') berhasil disimpan!' };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

function deleteAdminGuru(idGuru, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin']);
    if (!auth.ok) return auth.errorRes;
    if (!idGuru) return { status: 'error', message: 'ID Guru tidak valid.' };
    return withScriptLockBackend_(15000, 'Server sedang sibuk menghapus data guru. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheetGuru = ss.getSheetByName('Data_Guru');
      var sheetUser = ss.getSheetByName('Data_Pengguna');

      if (sheetGuru && sheetGuru.getLastRow() > 1) {
        var gData = sheetGuru.getRange(2, 1, sheetGuru.getLastRow() - 1, 1).getDisplayValues();
        for (var i = gData.length - 1; i >= 0; i--) {
          if (String(gData[i][0] || '').trim().toLowerCase() === idGuru.toLowerCase()) {
            sheetGuru.deleteRow(i + 2);
            break;
          }
        }
      }

      if (sheetUser && sheetUser.getLastRow() > 1) {
        var uData = sheetUser.getRange(2, 1, sheetUser.getLastRow() - 1, 5).getDisplayValues();
        for (var j = uData.length - 1; j >= 0; j--) {
          if (String(uData[j][4] || '').trim().toLowerCase() === idGuru.toLowerCase() ||
              String(uData[j][0] || '').trim().toLowerCase() === idGuru.toLowerCase()) {
            sheetUser.deleteRow(j + 2);
            break;
          }
        }
      }

      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return { status: 'success', message: 'Guru berhasil dihapus dari sistem.' };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

/**
 * 4D. MASTER DATA KELAS & ROMBEL (CRUD MANDIRI TANPA BUKA DATABASE)
 */
function parseKelasSortKeyBackend(idStr, namaStr) {
  var primary = String(idStr || namaStr || '').trim();
  var clean = primary.replace(/^kelas\s*/i, '').trim();
  var m = clean.match(/(\d+)/);
  var grade = m ? parseInt(m[1], 10) : 999;
  var suffix = clean
    .replace(/\d+/g, '')
    .replace(/[-_\s]+/g, '')
    .toUpperCase();
  if (!suffix && namaStr) {
    var namaClean = String(namaStr).trim().replace(/^kelas\s*/i, '').trim();
    var namaSuffix = namaClean.replace(/\d+/g, '').replace(/[-_\s]+/g, '').toUpperCase();
    if (namaSuffix) suffix = namaSuffix;
  }
  return {
    grade: grade,
    suffix: suffix,
    raw: primary.toUpperCase()
  };
}

function compareKelasItemsBackend(aId, aNama, bId, bNama) {
  var ka = parseKelasSortKeyBackend(aId, aNama);
  var kb = parseKelasSortKeyBackend(bId, bNama);
  if (ka.grade !== kb.grade) return ka.grade - kb.grade;
  if (ka.suffix !== kb.suffix) {
    if (ka.suffix === '') return -1;
    if (kb.suffix === '') return 1;
    return ka.suffix.localeCompare(kb.suffix);
  }
  return ka.raw.localeCompare(kb.raw);
}

function sortDataKelasSheetBackend_(sheetKelas) {
  if (!sheetKelas || sheetKelas.getLastRow() <= 1) return;
  var numRows = sheetKelas.getLastRow() - 1;
  var range = sheetKelas.getRange(2, 1, numRows, 2);
  var rows = range.getDisplayValues();
  var nonEmpty = [];
  for (var i = 0; i < rows.length; i++) {
    var kId = String(rows[i][0] || '').trim();
    var kNama = String(rows[i][1] || '').trim();
    if (kId) {
      nonEmpty.push([kId, kNama || ('Kelas ' + kId)]);
    }
  }
  nonEmpty.sort(function (a, b) {
    return compareKelasItemsBackend(a[0], a[1], b[0], b[1]);
  });
  var padded = nonEmpty.slice();
  while (padded.length < numRows) {
    padded.push(['', '']);
  }
  range.setValues(padded);
}

function cascadeRenameClassIdBackend_(ss, oldIdKelas, newIdKelas) {
  if (!ss || !oldIdKelas || !newIdKelas) return;
  var oldLower = String(oldIdKelas).trim().toLowerCase();
  if (oldLower === String(newIdKelas).trim().toLowerCase() && String(oldIdKelas).trim() === String(newIdKelas).trim()) {
    return;
  }
  var sheets = ss.getSheets();
  for (var sIdx = 0; sIdx < sheets.length; sIdx++) {
    var sh = sheets[sIdx];
    var sName = sh.getName();
    if (sName === 'Data_Kelas') continue;
    var lastRow = sh.getLastRow();
    var lastCol = sh.getLastColumn();
    if (lastRow <= 1 || lastCol < 1) continue;
    var headers = sh.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
    var targetCols = [];
    for (var c = 0; c < headers.length; c++) {
      var hNorm = String(headers[c] || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
      if (hNorm === 'kelas' || hNorm === 'id_kelas') {
        targetCols.push(c + 1);
      }
    }
    for (var tc = 0; tc < targetCols.length; tc++) {
      var colNum = targetCols[tc];
      var colRange = sh.getRange(2, colNum, lastRow - 1, 1);
      var colVals = colRange.getDisplayValues();
      var changed = false;
      for (var r = 0; r < colVals.length; r++) {
        var cellStr = String(colVals[r][0] || '').trim();
        if (cellStr && cellStr.toLowerCase() === oldLower && cellStr !== newIdKelas) {
          colVals[r][0] = newIdKelas;
          changed = true;
        }
      }
      if (changed) {
        colRange.setValues(colVals);
      }
    }
  }
}

function getAdminKelasList(authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { kelas: [] });

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetKelas = ss.getSheetByName('Data_Kelas');
    var sheetSiswa = ss.getSheetByName('Data_Siswa');

    var countMap = {};
    if (sheetSiswa && sheetSiswa.getLastRow() > 1) {
      var sData = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, 5).getDisplayValues();
      for (var s = 0; s < sData.length; s++) {
        var k = String(sData[s][4] || '').trim();
        if (k) {
          var cKey = canonicalClassCode(k);
          countMap[cKey] = (countMap[cKey] || 0) + 1;
        }
      }
    }

    var list = [];
    if (sheetKelas && sheetKelas.getLastRow() > 1) {
      var kData = sheetKelas.getRange(2, 1, sheetKelas.getLastRow() - 1, 2).getDisplayValues();
      for (var i = 0; i < kData.length; i++) {
        var kId = String(kData[i][0] || '').trim();
        var kNama = String(kData[i][1] || '').trim();
        if (kId) {
          var cIdKey = canonicalClassCode(kId);
          var cNamaKey = canonicalClassCode(kNama);
          var matchedKeys = {};
          if (cIdKey) matchedKeys[cIdKey] = true;
          if (cNamaKey) matchedKeys[cNamaKey] = true;
          var jSiswa = 0;
          for (var mKey in matchedKeys) {
            jSiswa += (countMap[mKey] || 0);
          }
          if (jSiswa === 0) {
            jSiswa = countMap[kId] || countMap[kNama] || 0;
          }
          list.push({
            idKelas: kId,
            namaKelas: kNama || ('Kelas ' + kId),
            jumlahSiswa: jSiswa
          });
        }
      }
    }
    list.sort(function (a, b) {
      return compareKelasItemsBackend(a.idKelas, a.namaKelas, b.idKelas, b.namaKelas);
    });
    return { status: 'success', kelas: list };
  } catch (err) {
    return { status: 'error', message: err.toString(), kelas: [] };
  }
}

function saveAdminKelas(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload || !payload.idKelas) {
      return { status: 'error', message: 'Nama atau Kode Rombel Kelas wajib diisi.' };
    }
    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan data kelas. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheetKelas = ss.getSheetByName('Data_Kelas');
      if (!sheetKelas) {
        sheetKelas = ss.insertSheet('Data_Kelas');
        sheetKelas.appendRow(['ID_Kelas', 'Nama_Kelas']);
      }

      var oldIdKelas = String(payload.oldIdKelas || '').trim();
      var idKelas = String(payload.idKelas).trim();
      var namaKelas = String(payload.namaKelas || ('Kelas ' + idKelas)).trim();

      var kData = sheetKelas.getLastRow() > 1 ? sheetKelas.getRange(2, 1, sheetKelas.getLastRow() - 1, 2).getDisplayValues() : [];

      if (oldIdKelas) {
        var oldRow = -1;
        var dupRow = -1;
        for (var i = 0; i < kData.length; i++) {
          var existingLower = String(kData[i][0] || '').trim().toLowerCase();
          if (existingLower === oldIdKelas.toLowerCase()) {
            oldRow = i + 2;
          } else if (existingLower === idKelas.toLowerCase()) {
            dupRow = i + 2;
          }
        }
        if (oldIdKelas.toLowerCase() !== idKelas.toLowerCase() && dupRow !== -1) {
          return { status: 'error', message: 'Kode / ID Kelas "' + idKelas + '" sudah digunakan oleh rombel lain.' };
        }
        if (oldRow !== -1) {
          sheetKelas.getRange(oldRow, 1, 1, 2).setValues([[idKelas, namaKelas]]);
          if (oldIdKelas !== idKelas) {
            cascadeRenameClassIdBackend_(ss, oldIdKelas, idKelas);
          }
        } else {
          sheetKelas.appendRow([idKelas, namaKelas]);
        }
      } else {
        var targetRow = -1;
        for (var j = 0; j < kData.length; j++) {
          if (String(kData[j][0] || '').trim().toLowerCase() === idKelas.toLowerCase()) {
            targetRow = j + 2;
            break;
          }
        }
        if (targetRow === -1) {
          sheetKelas.appendRow([idKelas, namaKelas]);
        } else {
          sheetKelas.getRange(targetRow, 2).setValue(namaKelas);
        }
      }

      sortDataKelasSheetBackend_(sheetKelas);
      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return { status: 'success', message: 'Kelas ' + namaKelas + ' berhasil disimpan!' };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

function deleteAdminKelas(idKelas, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin']);
    if (!auth.ok) return auth.errorRes;
    if (!idKelas) return { status: 'error', message: 'ID Kelas tidak valid.' };
    return withScriptLockBackend_(15000, 'Server sedang sibuk menghapus data kelas. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheetKelas = ss.getSheetByName('Data_Kelas');
      if (sheetKelas && sheetKelas.getLastRow() > 1) {
        var kData = sheetKelas.getRange(2, 1, sheetKelas.getLastRow() - 1, 1).getDisplayValues();
        for (var i = kData.length - 1; i >= 0; i--) {
          if (String(kData[i][0] || '').trim().toLowerCase() === idKelas.toLowerCase()) {
            sheetKelas.deleteRow(i + 2);
            break;
          }
        }
        sortDataKelasSheetBackend_(sheetKelas);
      }
      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return { status: 'success', message: 'Kelas berhasil dihapus!' };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

/**
 * 4E. MASTER DATA SISWA (CRUD & MUTASI TANPA BUKA DATABASE)
 */
function getAdminSiswaPagination(filterKelas, search, page, pageSize, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { data: [], total: 0, totalPages: 1, currentPage: 1 });

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetSiswa = ss.getSheetByName('Data_Siswa');
    if (!sheetSiswa || sheetSiswa.getLastRow() <= 1) {
      return { status: 'success', data: [], total: 0, totalPages: 1, currentPage: 1 };
    }

    var p = Math.max(1, parseInt(page, 10) || 1);
    var ps = Math.max(10, Math.min(100, parseInt(pageSize, 10) || 20));
    var fKelas = String(filterKelas || '').trim().toLowerCase();
    var q = String(search || '').trim().toLowerCase();

    var sLast = sheetSiswa.getLastRow();
    var cacheVer = getAppCacheVersion();
    var cacheKey = buildSafeCacheKey_('ADM_SISWA_P_', [cacheVer, sLast, fKelas, q, p, ps]);
    var cachedRes = cacheGetChunked_(cacheKey);
    if (cachedRes && cachedRes.status === 'success') {
      return cachedRes;
    }

    var sData = sheetSiswa.getRange(2, 1, sLast - 1, 6).getDisplayValues();
    var filtered = [];

    for (var i = 0; i < sData.length; i++) {
      var idS = String(sData[i][0] || '').trim();
      var nama = String(sData[i][1] || '').trim();
      var nis = String(sData[i][2] || '').trim();
      var nisn = String(sData[i][3] || '').trim();
      var kelas = String(sData[i][4] || '').trim();
      var idG = String(sData[i][5] || '').trim();

      if (!nama) continue;

      if (fKelas && fKelas !== 'semua') {
        var cK = canonicalClassCode(kelas);
        var cfK = canonicalClassCode(fKelas);
        var isMatch = (cK === cfK) ||
                      (kelas.toLowerCase() === fKelas) ||
                      ((cK === '3' || cK === '3a') && (cfK === '3' || cfK === '3a'));
        if (!isMatch) continue;
      }

      if (q) {
        var match = (nama.toLowerCase().indexOf(q) !== -1) ||
                    (nis.toLowerCase().indexOf(q) !== -1) ||
                    (nisn.toLowerCase().indexOf(q) !== -1) ||
                    (kelas.toLowerCase().indexOf(q) !== -1);
        if (!match) continue;
      }

      filtered.push({
        idSiswa: idS,
        nama: formatStudentNameTitleCaseBackend(nama),
        nis: nis,
        nisn: nisn,
        kelas: kelas,
        idGuru: idG
      });
    }

    var total = filtered.length;
    var totalPages = Math.ceil(total / ps) || 1;
    var startIdx = (p - 1) * ps;
    var slice = filtered.slice(startIdx, startIdx + ps);

    var resAdminSiswa = {
      status: 'success',
      data: slice,
      total: total,
      totalPages: totalPages,
      currentPage: p
    };
    cachePutChunked_(cacheKey, resAdminSiswa, 300);
    return resAdminSiswa;
  } catch (err) {
    return { status: 'error', message: err.toString(), data: [], total: 0, totalPages: 1, currentPage: 1 };
  }
}

function saveAdminSiswa(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload || !payload.nama) {
      return { status: 'error', message: 'Nama siswa wajib diisi.' };
    }
    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan data siswa. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheetSiswa = ss.getSheetByName('Data_Siswa');
      if (!sheetSiswa) {
        sheetSiswa = ss.insertSheet('Data_Siswa');
        sheetSiswa.appendRow(['ID_Siswa', 'Nama_Siswa', 'NIS', 'NISN', 'Kelas', 'ID_Guru']);
      }

      var idSiswa = String(payload.idSiswa || '').trim();
      var nama = String(payload.nama || '').trim();
      var nis = String(payload.nis || '').trim();
      var nisn = String(payload.nisn || '').trim();
      var kelas = String(payload.kelas || '').trim();
      var idGuru = String(payload.idGuru || '').trim();

      var colsInfo = resolveDataSiswaHeaderColsBackend_(sheetSiswa);
      var kelasLookup = buildKelasLookupMapBackend_(ss);
      var sData = sheetSiswa.getLastRow() > 1
        ? sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, colsInfo.lastCol).getDisplayValues()
        : [];
      var targetRow = -1;

      if (idSiswa) {
        for (var i = 0; i < sData.length; i++) {
          if (String(sData[i][colsInfo.id] || '').trim().toLowerCase() === idSiswa.toLowerCase()) {
            targetRow = i + 2;
            break;
          }
        }
      }

      if (targetRow === -1) {
        if (!idSiswa) {
          idSiswa = 'S-' + Date.now() + '-' + Math.floor(100 + Math.random() * 900);
        }
        var newRow = [];
        for (var c = 0; c < colsInfo.lastCol; c++) newRow.push('');
        newRow[colsInfo.id] = idSiswa;
        newRow[colsInfo.nama] = nama;
        if (colsInfo.nis >= 0) newRow[colsInfo.nis] = nis;
        if (colsInfo.nisn >= 0) newRow[colsInfo.nisn] = nisn;
        applyKelasUpdateToSiswaRow_(newRow, colsInfo, kelas, kelasLookup);
        if (colsInfo.guru >= 0) newRow[colsInfo.guru] = idGuru;

        var appendIdx = Math.max(sheetSiswa.getLastRow() + 1, 2);
        if (colsInfo.nis >= 0) sheetSiswa.getRange(appendIdx, colsInfo.nis + 1, 1, 1).setNumberFormat('@');
        if (colsInfo.nisn >= 0) sheetSiswa.getRange(appendIdx, colsInfo.nisn + 1, 1, 1).setNumberFormat('@');
        sheetSiswa.getRange(appendIdx, 1, 1, colsInfo.lastCol).setValues([newRow]);
      } else {
        var rowVals = sData[targetRow - 2].slice();
        while (rowVals.length < colsInfo.lastCol) rowVals.push('');
        rowVals[colsInfo.id] = idSiswa;
        rowVals[colsInfo.nama] = nama;
        if (colsInfo.nis >= 0) rowVals[colsInfo.nis] = nis;
        if (colsInfo.nisn >= 0) rowVals[colsInfo.nisn] = nisn;
        applyKelasUpdateToSiswaRow_(rowVals, colsInfo, kelas, kelasLookup);
        if (colsInfo.guru >= 0) rowVals[colsInfo.guru] = idGuru;

        if (colsInfo.nis >= 0) sheetSiswa.getRange(targetRow, colsInfo.nis + 1, 1, 1).setNumberFormat('@');
        if (colsInfo.nisn >= 0) sheetSiswa.getRange(targetRow, colsInfo.nisn + 1, 1, 1).setNumberFormat('@');
        sheetSiswa.getRange(targetRow, 1, 1, colsInfo.lastCol).setValues([rowVals]);
      }

      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return { status: 'success', message: 'Data siswa ' + nama + ' berhasil disimpan!' };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

function deleteAdminSiswa(idSiswa, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin']);
    if (!auth.ok) return auth.errorRes;
    if (!idSiswa) return { status: 'error', message: 'ID Siswa tidak valid.' };
    return withScriptLockBackend_(15000, 'Server sedang sibuk menghapus data siswa. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheetSiswa = ss.getSheetByName('Data_Siswa');
      if (sheetSiswa && sheetSiswa.getLastRow() > 1) {
        var colsInfo = resolveDataSiswaHeaderColsBackend_(sheetSiswa);
        var sData = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, colsInfo.lastCol).getDisplayValues();
        for (var i = sData.length - 1; i >= 0; i--) {
          if (String(sData[i][colsInfo.id] || '').trim().toLowerCase() === idSiswa.toLowerCase()) {
            sheetSiswa.deleteRow(i + 2);
            break;
          }
        }
      }
      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return { status: 'success', message: 'Data siswa berhasil dihapus!' };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

/**
 * 4F. IMPOR MASSAL SISWA VIA EXCEL / COPY-PASTE (BATCH INSERT)
 */
function saveBulkAdminSiswa(studentsList, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin']);
    if (!auth.ok) return auth.errorRes;
    if (!studentsList || !Array.isArray(studentsList) || studentsList.length === 0) {
      return { status: 'error', message: 'Daftar siswa untuk diimpor kosong.' };
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk mengimpor data siswa. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheetSiswa = ss.getSheetByName('Data_Siswa');
      if (!sheetSiswa) {
        sheetSiswa = ss.insertSheet('Data_Siswa');
        sheetSiswa.appendRow(['ID_Siswa', 'Nama_Siswa', 'NIS', 'NISN', 'Kelas', 'ID_Guru']);
      }

      var colsInfo = resolveDataSiswaHeaderColsBackend_(sheetSiswa);
      var kelasLookup = buildKelasLookupMapBackend_(ss);
      var existingData = (sheetSiswa.getLastRow() > 1)
        ? sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, colsInfo.lastCol).getDisplayValues()
        : [];

      var existingMap = {};
      for (var e = 0; e < existingData.length; e++) {
        var exNama = String(existingData[e][colsInfo.nama] || '').trim().toLowerCase();
        var exNis = colsInfo.nis >= 0 ? String(existingData[e][colsInfo.nis] || '').trim() : '';
        var exNisn = colsInfo.nisn >= 0 ? String(existingData[e][colsInfo.nisn] || '').trim() : '';
        var exKelasRaw = colsInfo.kelas >= 0 ? existingData[e][colsInfo.kelas] : (colsInfo.idKelas >= 0 ? existingData[e][colsInfo.idKelas] : '');
        var exKelas = canonicalClassCode(exKelasRaw || '');

        if (exNis && exNis !== '-') existingMap['nis:' + exNis] = true;
        if (exNisn && exNisn !== '-') existingMap['nisn:' + exNisn] = true;
        if (exNama && exKelas) existingMap['nk:' + exNama + '_' + exKelas] = true;
      }

      var toInsert = [];
      var nowTs = Date.now();
      var skippedCount = 0;

      for (var i = 0; i < studentsList.length; i++) {
        var s = studentsList[i];
        var nama = String(s.nama || s.namaSiswa || '').trim();
        var nis = String(s.nis || '').trim();
        var nisn = String(s.nisn || '').trim();
        var kelas = String(s.kelas || s.namaKelas || s.idKelas || '').trim() || '1 A';
        var idGuru = String(s.idGuru || s.guruPengajar || '').trim();

        if (!nama) {
          skippedCount++;
          continue;
        }

        // Deteksi duplikasi ketat
        var isDup = false;
        if (nis && nis !== '-' && existingMap['nis:' + nis]) isDup = true;
        if (nisn && nisn !== '-' && existingMap['nisn:' + nisn]) isDup = true;
        var cK = canonicalClassCode(kelas);
        if (nama && cK && existingMap['nk:' + nama.toLowerCase() + '_' + cK]) isDup = true;

        if (isDup) {
          skippedCount++;
          continue;
        }

        var newId = 'S-' + (nowTs + i);
        var newRow = [];
        for (var colIdx = 0; colIdx < colsInfo.lastCol; colIdx++) newRow.push('');
        newRow[colsInfo.id] = newId;
        newRow[colsInfo.nama] = nama;
        if (colsInfo.nis >= 0) newRow[colsInfo.nis] = nis || '-';
        if (colsInfo.nisn >= 0) newRow[colsInfo.nisn] = nisn || '-';
        applyKelasUpdateToSiswaRow_(newRow, colsInfo, kelas, kelasLookup);
        if (colsInfo.guru >= 0) newRow[colsInfo.guru] = idGuru || '';
        toInsert.push(newRow);

        // Tandai di peta agar tidak dobel dalam berkas yang sama
        if (nis && nis !== '-') existingMap['nis:' + nis] = true;
        if (nisn && nisn !== '-') existingMap['nisn:' + nisn] = true;
        if (nama && cK) existingMap['nk:' + nama.toLowerCase() + '_' + cK] = true;
      }

      if (toInsert.length > 0) {
        var startRow = Math.max(sheetSiswa.getLastRow() + 1, 2);
        if (colsInfo.nis >= 0) sheetSiswa.getRange(startRow, colsInfo.nis + 1, toInsert.length, 1).setNumberFormat('@');
        if (colsInfo.nisn >= 0) sheetSiswa.getRange(startRow, colsInfo.nisn + 1, toInsert.length, 1).setNumberFormat('@');
        sheetSiswa.getRange(startRow, 1, toInsert.length, colsInfo.lastCol).setValues(toInsert);
      }

      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();

      var msg = 'Berhasil mengimpor ' + toInsert.length + ' siswa baru!';
      if (skippedCount > 0) {
        msg += ' (' + skippedCount + ' baris dilewati karena duplikasi/kosong).';
      }

      return {
        status: 'success',
        message: msg,
        importedCount: toInsert.length,
        skippedCount: skippedCount
      };
    });
  } catch (err) {
    Logger.log('Error saveBulkAdminSiswa: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

/**
 * 4F-B. PENGELOLAAN TAHUN AJARAN BARU & PINDAH KELAS MASSAL (DYNAMIC HEADER + BACKUP + ALUMNI)
 */
function resolveDataSiswaHeaderColsBackend_(sheetSiswa) {
  var lastCol = Math.max(sheetSiswa.getLastColumn(), 6);
  var headers = sheetSiswa.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
  var cols = { lastCol: lastCol, id: -1, nama: -1, nis: -1, nisn: -1, kelas: -1, idKelas: -1, guru: -1 };
  for (var h = 0; h < headers.length; h++) {
    var hNorm = String(headers[h] || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (hNorm === 'IDSISWA' || (hNorm === 'ID' && cols.id === -1)) cols.id = h;
    else if (hNorm === 'NAMASISWA' || hNorm === 'NAMA' || hNorm === 'NAMASANTRI') cols.nama = h;
    else if (hNorm === 'NIS' || hNorm === 'NOINDUK') cols.nis = h;
    else if (hNorm === 'NISN') cols.nisn = h;
    else if (hNorm === 'IDKELAS') cols.idKelas = h;
    else if (hNorm === 'KELAS' || hNorm === 'ROMBEL') cols.kelas = h;
    else if (hNorm === 'IDGURU' || hNorm === 'GURU' || hNorm === 'PEMBIMBING' || hNorm === 'GURUPENGAJAR') cols.guru = h;
  }
  if (cols.id === -1) cols.id = 0;
  if (cols.nama === -1) cols.nama = 1;
  if (cols.nis === -1) cols.nis = 2;
  if (cols.nisn === -1) cols.nisn = 3;
  if (cols.kelas === -1) cols.kelas = (cols.idKelas !== -1) ? cols.idKelas : 4;
  if (cols.guru === -1) cols.guru = 5;
  return cols;
}

function extractGradeDigitSiswaBackend_(kelasStr) {
  var s = String(kelasStr || '').trim().toUpperCase();
  if (!s) return '';
  var m = s.match(/([1-6])/);
  if (m) return m[1];
  var clean = s.replace(/^KELAS\s*/i, '').trim();
  if (/^VI(\b|\s|\()/i.test(clean)) return '6';
  if (/^IV(\b|\s|\()/i.test(clean)) return '4';
  if (/^V(\b|\s|\()/i.test(clean)) return '5';
  if (/^III(\b|\s|\()/i.test(clean)) return '3';
  if (/^II(\b|\s|\()/i.test(clean)) return '2';
  if (/^I(\b|\s|\()/i.test(clean)) return '1';
  return '';
}

function createDataSiswaBackupSheetBackend_(ss, tag) {
  var sheetSiswa = ss.getSheetByName('Data_Siswa');
  if (!sheetSiswa) return '';
  var safeTag = String(tag || 'TA').replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_').slice(0, 18);
  var stamp = Utilities.formatDate(new Date(), 'Asia/Makassar', 'yyyyMMdd_HHmm');
  var baseName = ('Backup_Siswa_' + safeTag + '_' + stamp).slice(0, 56);
  var finalName = baseName;
  var counter = 1;
  while (ss.getSheetByName(finalName)) {
    finalName = (baseName + '_' + counter).slice(0, 60);
    counter++;
  }
  var copied = sheetSiswa.copyTo(ss);
  copied.setName(finalName);
  return finalName;
}

function ensureDataAlumniSheetBackend_(ss) {
  var sheetAlumni = ss.getSheetByName('Data_Alumni');
  if (!sheetAlumni) {
    sheetAlumni = ss.insertSheet('Data_Alumni');
    sheetAlumni.appendRow(['ID_Siswa', 'Nama_Siswa', 'NIS', 'NISN', 'Kelas_Terakhir', 'ID_Guru_Terakhir', 'Status', 'Tahun_Arsip', 'Tanggal_Arsip']);
  }
  return sheetAlumni;
}

function appendRowsToDataAlumniBackend_(sheetAlumni, alumniRows) {
  if (!alumniRows || alumniRows.length === 0) return;
  var startRow = Math.max(sheetAlumni.getLastRow() + 1, 2);
  sheetAlumni.getRange(startRow, 3, alumniRows.length, 2).setNumberFormat('@');
  sheetAlumni.getRange(startRow, 1, alumniRows.length, 9).setValues(alumniRows);
}

function rewriteDataSiswaRowsSafeBackend_(sheetSiswa, colsInfo, rows) {
  var oldLastRow = sheetSiswa.getLastRow();
  var numCols = colsInfo.lastCol;
  if (rows && rows.length > 0) {
    if (colsInfo.nis >= 0) {
      sheetSiswa.getRange(2, colsInfo.nis + 1, rows.length, 1).setNumberFormat('@');
    }
    if (colsInfo.nisn >= 0) {
      sheetSiswa.getRange(2, colsInfo.nisn + 1, rows.length, 1).setNumberFormat('@');
    }
    sheetSiswa.getRange(2, 1, rows.length, numCols).setValues(rows);
    if (oldLastRow > rows.length + 1) {
      sheetSiswa.deleteRows(rows.length + 2, oldLastRow - (rows.length + 1));
    }
  } else if (oldLastRow > 1) {
    sheetSiswa.deleteRows(2, oldLastRow - 1);
  }
}

function buildKelasLookupMapBackend_(ss) {
  var lookup = {};
  var sheetKelas = ss.getSheetByName('Data_Kelas');
  if (sheetKelas && sheetKelas.getLastRow() > 1) {
    var kData = sheetKelas.getRange(2, 1, sheetKelas.getLastRow() - 1, 2).getDisplayValues();
    for (var i = 0; i < kData.length; i++) {
      var kId = String(kData[i][0] || '').trim();
      var kNama = String(kData[i][1] || '').trim() || ('Kelas ' + kId);
      if (kId) {
        var obj = { id: kId, nama: kNama };
        lookup[canonicalClassCode(kId)] = obj;
        lookup[canonicalClassCode(kNama)] = obj;
        lookup[kId.toLowerCase()] = obj;
        lookup[kNama.toLowerCase()] = obj;
      }
    }
  }
  return lookup;
}

function applyKelasUpdateToSiswaRow_(row, colsInfo, newKelasRaw, kelasLookup) {
  var clean = String(newKelasRaw || '').trim();
  if (!clean) return;
  var cCode = canonicalClassCode(clean);
  var matched = (kelasLookup && (kelasLookup[cCode] || kelasLookup[clean.toLowerCase()])) || null;
  var resolvedNama = matched ? matched.nama : clean;
  var resolvedId = matched ? matched.id : clean;
  if (colsInfo.kelas >= 0) {
    row[colsInfo.kelas] = resolvedNama;
  }
  if (colsInfo.idKelas >= 0 && colsInfo.idKelas !== colsInfo.kelas) {
    row[colsInfo.idKelas] = resolvedId;
  }
}

function ensureNewClassesRegisteredBackend_(ss, classNamesList, kelasLookup) {
  if (!classNamesList || classNamesList.length === 0) return [];
  var sheetKelas = ss.getSheetByName('Data_Kelas');
  if (!sheetKelas) {
    sheetKelas = ss.insertSheet('Data_Kelas');
    sheetKelas.appendRow(['ID_Kelas', 'Nama_Kelas']);
  }
  var added = [];
  for (var i = 0; i < classNamesList.length; i++) {
    var raw = String(classNamesList[i] || '').trim();
    if (!raw || raw === '-') continue;
    var cCode = canonicalClassCode(raw);
    if (!cCode) continue;
    if (kelasLookup[cCode] || kelasLookup[raw.toLowerCase()]) continue;

    var stripped = raw.replace(/^kelas\s*/i, '').trim();
    var kId = stripped.replace(/\s+/g, '').toUpperCase() || raw.toUpperCase();
    var kNama = /^kelas\s+/i.test(raw) ? raw : ('Kelas ' + stripped);
    var newObj = { id: kId, nama: kNama };
    kelasLookup[cCode] = newObj;
    kelasLookup[raw.toLowerCase()] = newObj;
    kelasLookup[kId.toLowerCase()] = newObj;
    kelasLookup[kNama.toLowerCase()] = newObj;
    added.push([kId, kNama]);
  }
  if (added.length > 0) {
    sheetKelas.getRange(sheetKelas.getLastRow() + 1, 1, added.length, 2).setValues(added);
    if (typeof sortDataKelasSheetBackend_ === 'function') {
      sortDataKelasSheetBackend_(sheetKelas);
    }
  }
  return added;
}

function getAdminAllSiswaSnapshot(authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { students: [], kelas: [], kelas6Count: 0, kelas6List: [], alumniCount: 0 });

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetSiswa = ss.getSheetByName('Data_Siswa');
    var sheetAlumni = ss.getSheetByName('Data_Alumni');
    var sheetKelas = ss.getSheetByName('Data_Kelas');

    var kelasList = [];
    if (sheetKelas && sheetKelas.getLastRow() > 1) {
      var kData = sheetKelas.getRange(2, 1, sheetKelas.getLastRow() - 1, 2).getDisplayValues();
      for (var k = 0; k < kData.length; k++) {
        var kId = String(kData[k][0] || '').trim();
        var kNama = String(kData[k][1] || '').trim();
        if (kId) {
          kelasList.push({ idKelas: kId, namaKelas: kNama || ('Kelas ' + kId) });
        }
      }
      kelasList.sort(function (a, b) {
        return compareKelasItemsBackend(a.idKelas, a.namaKelas, b.idKelas, b.namaKelas);
      });
    }

    var students = [];
    var kelas6List = [];
    if (sheetSiswa && sheetSiswa.getLastRow() > 1) {
      var colsInfo = resolveDataSiswaHeaderColsBackend_(sheetSiswa);
      var sData = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, colsInfo.lastCol).getDisplayValues();
      for (var i = 0; i < sData.length; i++) {
        var idS = String(sData[i][colsInfo.id] || '').trim();
        var nama = String(sData[i][colsInfo.nama] || '').trim();
        var nis = String(sData[i][colsInfo.nis] || '').trim();
        var nisn = String(sData[i][colsInfo.nisn] || '').trim();
        var kelas = String(sData[i][colsInfo.kelas] || '').trim();
        if (!kelas && colsInfo.idKelas >= 0) kelas = String(sData[i][colsInfo.idKelas] || '').trim();
        var idG = String(sData[i][colsInfo.guru] || '').trim();
        if (!nama) continue;
        var item = {
          idSiswa: idS,
          nama: formatStudentNameTitleCaseBackend(nama),
          nis: nis || '-',
          nisn: nisn || '-',
          kelas: kelas,
          idGuru: idG
        };
        students.push(item);
        if (extractGradeDigitSiswaBackend_(kelas) === '6') {
          kelas6List.push(item);
        }
      }
    }

    var alumniCount = (sheetAlumni && sheetAlumni.getLastRow() > 1) ? (sheetAlumni.getLastRow() - 1) : 0;
    return {
      status: 'success',
      students: students,
      kelas: kelasList,
      kelas6Count: kelas6List.length,
      kelas6List: kelas6List,
      alumniCount: alumniCount
    };
  } catch (err) {
    Logger.log('Error getAdminAllSiswaSnapshot: ' + err.toString());
    return { status: 'error', message: err.toString(), students: [], kelas: [], kelas6Count: 0, kelas6List: [], alumniCount: 0 };
  }
}

function graduateAdminKelas6(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin'], payload);
    if (!auth.ok) return auth.errorRes;

    return withScriptLockBackend_(15000, 'Server sedang sibuk memproses perubahan data siswa. Silakan coba lagi sebentar.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheetSiswa = ss.getSheetByName('Data_Siswa');
      if (!sheetSiswa || sheetSiswa.getLastRow() <= 1) {
        return { status: 'error', message: 'Sheet Data_Siswa kosong atau tidak ditemukan.' };
      }

      var tahunLulus = String((payload && payload.tahunLulus) || '').trim() || Utilities.formatDate(new Date(), 'Asia/Makassar', 'yyyy');
      var createBackup = (!payload || payload.createBackup !== false);
      var graduateAllGrade6 = Boolean(payload && payload.graduateAllGrade6);
      var targetIdMap = null;
      if (!graduateAllGrade6 && payload && Array.isArray(payload.targetIds) && payload.targetIds.length > 0) {
        targetIdMap = {};
        for (var t = 0; t < payload.targetIds.length; t++) {
          var tid = String(payload.targetIds[t] || '').trim().toLowerCase();
          if (tid) targetIdMap[tid] = true;
        }
      }

      var colsInfo = resolveDataSiswaHeaderColsBackend_(sheetSiswa);
      var sData = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, colsInfo.lastCol).getDisplayValues();
      var todayStr = Utilities.formatDate(new Date(), 'Asia/Makassar', 'yyyy-MM-dd HH:mm');

      var remainingRows = [];
      var alumniRows = [];
      for (var i = 0; i < sData.length; i++) {
        var row = sData[i];
        var idS = String(row[colsInfo.id] || '').trim();
        var nama = String(row[colsInfo.nama] || '').trim();
        var kelas = String(row[colsInfo.kelas] || '').trim();
        if (!kelas && colsInfo.idKelas >= 0) kelas = String(row[colsInfo.idKelas] || '').trim();
        if (!nama && !idS) continue;

        var isGrade6 = (extractGradeDigitSiswaBackend_(kelas) === '6');
        var shouldGraduate = targetIdMap ? Boolean(idS && targetIdMap[idS.toLowerCase()]) : isGrade6;
        if (shouldGraduate) {
          alumniRows.push([
            idS || ('S-LEGACY-' + (i + 2)),
            nama,
            String(row[colsInfo.nis] || '').trim() || '-',
            String(row[colsInfo.nisn] || '').trim() || '-',
            kelas,
            String(row[colsInfo.guru] || '').trim(),
            'Lulus',
            tahunLulus,
            todayStr
          ]);
        } else {
          remainingRows.push(row);
        }
      }

      if (alumniRows.length === 0) {
        return { status: 'error', message: 'Tidak ada siswa aktif Kelas 6 yang perlu diluluskan.' };
      }

      var backupSheetName = '';
      if (createBackup) {
        backupSheetName = createDataSiswaBackupSheetBackend_(ss, 'Lulus6_' + tahunLulus);
      }

      var sheetAlumni = ensureDataAlumniSheetBackend_(ss);
      appendRowsToDataAlumniBackend_(sheetAlumni, alumniRows);
      rewriteDataSiswaRowsSafeBackend_(sheetSiswa, colsInfo, remainingRows);

      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();

      return {
        status: 'success',
        graduatedCount: alumniRows.length,
        remainingCount: remainingRows.length,
        backupSheetName: backupSheetName,
        message: 'Berhasil meluluskan ' + alumniRows.length + ' siswa Kelas 6 ke arsip Data_Alumni (' + tahunLulus + ').'
      };
    });
  } catch (err) {
    Logger.log('Error graduateAdminKelas6: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

function executeNewAcademicYearSync(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload) return { status: 'error', message: 'Payload sinkronisasi tahun ajaran kosong.' };

    return withScriptLockBackend_(15000, 'Server sedang sibuk memproses sinkronisasi tahun ajaran. Silakan coba lagi sebentar.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheetSiswa = ss.getSheetByName('Data_Siswa');
      if (!sheetSiswa) {
        sheetSiswa = ss.insertSheet('Data_Siswa');
        sheetSiswa.appendRow(['ID_Siswa', 'Nama_Siswa', 'NIS', 'NISN', 'Kelas', 'ID_Guru']);
      }

      var tahunAjaranBaru = String(payload.tahunAjaranBaru || '').trim() || 'Tahun Ajaran Baru';
      var createBackup = (payload.createBackup !== false);
      var resetGuruBinaan = Boolean(payload.resetGuruBinaan);
      var archiveStatusLabel = String(payload.archiveStatusLabel || 'Mutasi/Pindah').trim() || 'Mutasi/Pindah';

      var updates = Array.isArray(payload.updates) ? payload.updates : [];
      var inserts = Array.isArray(payload.inserts) ? payload.inserts : [];
      var archiveUnmatchedIds = Array.isArray(payload.archiveUnmatchedIds) ? payload.archiveUnmatchedIds : [];

      var updateMap = {};
      for (var u = 0; u < updates.length; u++) {
        var up = updates[u];
        var uId = String((up && up.idSiswa) || '').trim().toLowerCase();
        if (uId) updateMap[uId] = up;
      }

      var archiveMap = {};
      for (var a = 0; a < archiveUnmatchedIds.length; a++) {
        var aId = String(archiveUnmatchedIds[a] || '').trim().toLowerCase();
        if (aId) archiveMap[aId] = true;
      }

      var backupSheetName = '';
      if (createBackup && sheetSiswa.getLastRow() > 1) {
        backupSheetName = createDataSiswaBackupSheetBackend_(ss, 'Sync_' + tahunAjaranBaru);
      }

      var colsInfo = resolveDataSiswaHeaderColsBackend_(sheetSiswa);
      var kelasLookup = buildKelasLookupMapBackend_(ss);
      var incomingClasses = [];
      for (var cu = 0; cu < updates.length; cu++) {
        if (updates[cu] && updates[cu].kelasBaru) incomingClasses.push(updates[cu].kelasBaru);
      }
      for (var ci = 0; ci < inserts.length; ci++) {
        if (inserts[ci] && (inserts[ci].kelasBaru || inserts[ci].kelas)) {
          incomingClasses.push(inserts[ci].kelasBaru || inserts[ci].kelas);
        }
      }
      var addedClasses = ensureNewClassesRegisteredBackend_(ss, incomingClasses, kelasLookup);
      var sData = (sheetSiswa.getLastRow() > 1)
        ? sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, colsInfo.lastCol).getDisplayValues()
        : [];
      var todayStr = Utilities.formatDate(new Date(), 'Asia/Makassar', 'yyyy-MM-dd HH:mm');

      var nextRows = [];
      var alumniRows = [];
      var updatedCount = 0;
      var existingKeyMap = {};

      for (var i = 0; i < sData.length; i++) {
        var row = sData[i].slice();
        var idS = String(row[colsInfo.id] || '').trim();
        var idLow = idS.toLowerCase();
        var namaCur = String(row[colsInfo.nama] || '').trim();
        if (!namaCur && !idS) continue;

        if (idLow && archiveMap[idLow]) {
          var oldKelas = String(row[colsInfo.kelas] || '').trim();
          if (!oldKelas && colsInfo.idKelas >= 0) oldKelas = String(row[colsInfo.idKelas] || '').trim();
          alumniRows.push([
            idS,
            namaCur,
            String(row[colsInfo.nis] || '').trim() || '-',
            String(row[colsInfo.nisn] || '').trim() || '-',
            oldKelas,
            String(row[colsInfo.guru] || '').trim(),
            archiveStatusLabel,
            tahunAjaranBaru,
            todayStr
          ]);
          continue;
        }

        if (idLow && updateMap[idLow]) {
          var upItem = updateMap[idLow];
          if (upItem.kelasBaru) {
            applyKelasUpdateToSiswaRow_(row, colsInfo, upItem.kelasBaru, kelasLookup);
          }
          if (upItem.nama && String(upItem.nama).trim()) {
            row[colsInfo.nama] = String(upItem.nama).trim();
          }
          if (upItem.nis && String(upItem.nis).trim() && String(upItem.nis).trim() !== '-') {
            row[colsInfo.nis] = String(upItem.nis).trim();
          }
          if (upItem.nisn && String(upItem.nisn).trim() && String(upItem.nisn).trim() !== '-') {
            row[colsInfo.nisn] = String(upItem.nisn).trim();
          }
          var explicitGuru = String(upItem.idGuruBaru || '').trim();
          if (explicitGuru) {
            row[colsInfo.guru] = explicitGuru;
          } else if (resetGuruBinaan) {
            row[colsInfo.guru] = '';
          }
          updatedCount++;
        }

        var finalNis = String(row[colsInfo.nis] || '').trim();
        var finalNisn = String(row[colsInfo.nisn] || '').trim();
        var finalNama = String(row[colsInfo.nama] || '').trim().toLowerCase();
        var finalKelas = canonicalClassCode(String(row[colsInfo.kelas] || '').trim());
        if (finalNis && finalNis !== '-') existingKeyMap['nis:' + finalNis] = true;
        if (finalNisn && finalNisn !== '-') existingKeyMap['nisn:' + finalNisn] = true;
        if (finalNama && finalKelas) existingKeyMap['nk:' + finalNama + '_' + finalKelas] = true;

        nextRows.push(row);
      }

      var insertedCount = 0;
      var nowTs = Date.now();
      for (var n = 0; n < inserts.length; n++) {
        var ins = inserts[n];
        if (!ins) continue;
        var insNama = String(ins.nama || '').trim();
        if (!insNama) continue;
        var insNis = String(ins.nis || '').trim();
        var insNisn = String(ins.nisn || '').trim();
        var insKelas = String(ins.kelasBaru || ins.kelas || '').trim() || 'Kelas 1 A';
        var insGuru = String(ins.idGuruBaru || ins.idGuru || '').trim();
        var cK = canonicalClassCode(insKelas);

        var isDup = false;
        if (insNis && insNis !== '-' && existingKeyMap['nis:' + insNis]) isDup = true;
        if (insNisn && insNisn !== '-' && existingKeyMap['nisn:' + insNisn]) isDup = true;
        if (insNama && cK && existingKeyMap['nk:' + insNama.toLowerCase() + '_' + cK]) isDup = true;
        if (isDup) continue;

        var newRow = [];
        for (var c = 0; c < colsInfo.lastCol; c++) newRow.push('');
        newRow[colsInfo.id] = 'S-' + nowTs + '-' + (n + 1);
        newRow[colsInfo.nama] = insNama;
        newRow[colsInfo.nis] = insNis || '-';
        newRow[colsInfo.nisn] = insNisn || '-';
        applyKelasUpdateToSiswaRow_(newRow, colsInfo, insKelas, kelasLookup);
        newRow[colsInfo.guru] = insGuru;
        nextRows.push(newRow);
        insertedCount++;

        if (insNis && insNis !== '-') existingKeyMap['nis:' + insNis] = true;
        if (insNisn && insNisn !== '-') existingKeyMap['nisn:' + insNisn] = true;
        if (insNama && cK) existingKeyMap['nk:' + insNama.toLowerCase() + '_' + cK] = true;
      }

      if (alumniRows.length > 0) {
        var sheetAlumni = ensureDataAlumniSheetBackend_(ss);
        appendRowsToDataAlumniBackend_(sheetAlumni, alumniRows);
      }
      rewriteDataSiswaRowsSafeBackend_(sheetSiswa, colsInfo, nextRows);

      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();

      return {
        status: 'success',
        updatedCount: updatedCount,
        insertedCount: insertedCount,
        archivedCount: alumniRows.length,
        addedClassesCount: addedClasses.length,
        resetGuruApplied: resetGuruBinaan,
        backupSheetName: backupSheetName,
        message: 'Sinkronisasi Tahun Ajaran ' + tahunAjaranBaru + ' selesai: ' + updatedCount + ' siswa diperbarui, ' + insertedCount + ' siswa baru ditambahkan, ' + alumniRows.length + ' diarsipkan' + (addedClasses.length > 0 ? ', ' + addedClasses.length + ' rombel baru didaftarkan.' : '.')
      };
    });
  } catch (err) {
    Logger.log('Error executeNewAcademicYearSync: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

function bulkMoveOrArchiveAdminSiswa(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload || !Array.isArray(payload.studentIds) || payload.studentIds.length === 0) {
      return { status: 'error', message: 'Pilih minimal satu siswa terlebih dahulu.' };
    }

    var action = String(payload.action || 'move').trim().toLowerCase();
    var targetKelas = String(payload.targetKelas || '').trim();
    var resetGuru = Boolean(payload.resetGuru);
    var archiveStatus = String(payload.archiveStatus || 'Mutasi/Pindah').trim() || 'Mutasi/Pindah';
    var tahunArsip = String(payload.tahunArsip || '').trim() || Utilities.formatDate(new Date(), 'Asia/Makassar', 'yyyy');

    if (action === 'move' && !targetKelas) {
      return { status: 'error', message: 'Pilih rombel/kelas tujuan terlebih dahulu.' };
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk memproses data siswa. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheetSiswa = ss.getSheetByName('Data_Siswa');
      if (!sheetSiswa || sheetSiswa.getLastRow() <= 1) {
        return { status: 'error', message: 'Sheet Data_Siswa kosong.' };
      }

      var selectedMap = {};
      for (var s = 0; s < payload.studentIds.length; s++) {
        var sid = String(payload.studentIds[s] || '').trim().toLowerCase();
        if (sid) selectedMap[sid] = true;
      }

      var colsInfo = resolveDataSiswaHeaderColsBackend_(sheetSiswa);
      var kelasLookup = buildKelasLookupMapBackend_(ss);
      if (action === 'move' && targetKelas) {
        ensureNewClassesRegisteredBackend_(ss, [targetKelas], kelasLookup);
      }
      var sData = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, colsInfo.lastCol).getDisplayValues();
      var todayStr = Utilities.formatDate(new Date(), 'Asia/Makassar', 'yyyy-MM-dd HH:mm');

      var nextRows = [];
      var alumniRows = [];
      var affectedCount = 0;

      for (var i = 0; i < sData.length; i++) {
        var row = sData[i].slice();
        var idS = String(row[colsInfo.id] || '').trim();
        var nama = String(row[colsInfo.nama] || '').trim();
        if (!nama && !idS) continue;

        if (idS && selectedMap[idS.toLowerCase()]) {
          affectedCount++;
          if (action === 'archive') {
            var kLast = String(row[colsInfo.kelas] || '').trim();
            if (!kLast && colsInfo.idKelas >= 0) kLast = String(row[colsInfo.idKelas] || '').trim();
            alumniRows.push([
              idS,
              nama,
              String(row[colsInfo.nis] || '').trim() || '-',
              String(row[colsInfo.nisn] || '').trim() || '-',
              kLast,
              String(row[colsInfo.guru] || '').trim(),
              archiveStatus,
              tahunArsip,
              todayStr
            ]);
            continue;
          } else {
            applyKelasUpdateToSiswaRow_(row, colsInfo, targetKelas, kelasLookup);
            if (resetGuru) row[colsInfo.guru] = '';
          }
        }
        nextRows.push(row);
      }

      if (affectedCount === 0) {
        return { status: 'error', message: 'Siswa terpilih tidak ditemukan di database.' };
      }

      if (alumniRows.length > 0) {
        var sheetAlumni = ensureDataAlumniSheetBackend_(ss);
        appendRowsToDataAlumniBackend_(sheetAlumni, alumniRows);
      }
      rewriteDataSiswaRowsSafeBackend_(sheetSiswa, colsInfo, nextRows);

      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();

      return {
        status: 'success',
        affectedCount: affectedCount,
        message: (action === 'archive')
          ? (affectedCount + ' siswa berhasil diarsipkan ke Data_Alumni (' + archiveStatus + ').')
          : (affectedCount + ' siswa berhasil dipindahkan ke ' + targetKelas + (resetGuru ? ' (guru binaan dikosongkan)' : '') + '.')
      };
    });
  } catch (err) {
    Logger.log('Error bulkMoveOrArchiveAdminSiswa: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

/**
 * 4G. PENUGASAN MASSAL KELOMPOK BELAJAR (BATCH ASSIGNMENT)
 */
function assignBatchStudentsToGroups(assignments, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin']);
    if (!auth.ok) return auth.errorRes;
    if (!assignments || !Array.isArray(assignments) || assignments.length === 0) {
      return { status: 'error', message: 'Data penugasan kelompok kosong.' };
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan pembagian kelompok. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheetSiswa = ss.getSheetByName('Data_Siswa');
      if (!sheetSiswa || sheetSiswa.getLastRow() <= 1) {
        return { status: 'error', message: 'Sheet Data_Siswa tidak ditemukan.' };
      }

      var colsInfo = resolveDataSiswaHeaderColsBackend_(sheetSiswa);
      var sData = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, colsInfo.lastCol).getValues();
      var assignMap = {};
      for (var a = 0; a < assignments.length; a++) {
        var item = assignments[a];
        var sId = String(item.idSiswa || '').trim().toLowerCase();
        var gId = String(item.idGuru || '').trim();
        if (sId) {
          assignMap[sId] = gId;
        }
      }

      var updatedCount = 0;
      for (var r = 0; r < sData.length; r++) {
        var rowSId = String(sData[r][colsInfo.id] || '').trim().toLowerCase();
        if (assignMap.hasOwnProperty(rowSId)) {
          sData[r][colsInfo.guru] = assignMap[rowSId];
          updatedCount++;
        }
      }

      if (updatedCount > 0) {
        if (colsInfo.nis >= 0) sheetSiswa.getRange(2, colsInfo.nis + 1, sData.length, 1).setNumberFormat('@');
        if (colsInfo.nisn >= 0) sheetSiswa.getRange(2, colsInfo.nisn + 1, sData.length, 1).setNumberFormat('@');
        sheetSiswa.getRange(2, 1, sData.length, colsInfo.lastCol).setValues(sData);
        SpreadsheetApp.flush();
        if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      }

      return {
        status: 'success',
        message: 'Berhasil menugaskan ' + updatedCount + ' siswa ke kelompok pembimbing!',
        updatedCount: updatedCount
      };
    });
  } catch (err) {
    Logger.log('Error assignBatchStudentsToGroups: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

/**
 * 5. KAMUS UTILITY & RESOLVER UNIVERSAL (KEBAL PERBEDAAN FORMAT & EXPANSION-READY)
 */
function normKeyGlobal(str) {
  if (!str) return '';
  return String(str).toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Resolver Cerdas Identitas Guru Berbasis Lookup Master Data_Guru
 */
function resolveTeacherId(inputStr, teacherLookupMap) {
  if (!inputStr) return '';
  var raw = String(inputStr).trim();
  var norm = normKeyGlobal(raw);

  if (teacherLookupMap && teacherLookupMap[norm]) {
    return teacherLookupMap[norm];
  }

  if (/^g-\d+$/i.test(raw)) {
    return raw.toUpperCase();
  }
  if (/^g\d+$/i.test(raw)) {
    return 'G-' + raw.substring(1).toUpperCase();
  }

  return raw;
}

/**
 * Normalisasi Format Nama Kelas (Mendukung 'Kelas 3', 'K-3A', '3', '1 A', '4 A'-'6 B', dsb.)
 */
function canonicalClass(str) {
  if (!str) return '';
  var s = String(str).trim().toLowerCase();
  s = s.replace(/^kelas\s*/i, '');
  s = s.replace(/^k[-_\s]*/i, '');
  s = s.replace(/[^a-z0-9]/g, '');
  return s;
}

/**
 * Normalisasi Nama Siswa (Mencegah Typo Spasi/Tanda Baca Saat Pencarian)
 */
function canonicalName(str) {
  if (!str) return '';
  return String(str).toLowerCase().replace(/[^a-z0-9]/g, '').trim();
}

var MASTER_QURAN_JUZ_ORDER = [
  'Juz 30', 'Juz 29', 'Juz 28', 'Juz 27', 'Juz 26',
  'Juz 1', 'Juz 2', 'Juz 3', 'Juz 4', 'Juz 5',
  'Juz 6', 'Juz 7', 'Juz 8', 'Juz 9', 'Juz 10',
  'Juz 11', 'Juz 12', 'Juz 13', 'Juz 14', 'Juz 15',
  'Juz 16', 'Juz 17', 'Juz 18', 'Juz 19', 'Juz 20',
  'Juz 21', 'Juz 22', 'Juz 23', 'Juz 24', 'Juz 25'
];

var MASTER_QURAN_30_JUZ_MAP = {
  'Juz 30': [
    'Al-Fatihah', 'An-Naas', 'Al-Falaq', 'Al-Ikhlas', 'Al-Lahab', 'An-Nashr',
    'Al-Kafirun', 'Al-Kautsar', 'Al-Ma\'un', 'Quraisy', 'Al-Fil', 'Al-Humazah',
    'Al-\'Ashr', 'At-Takatsur', 'Al-Qari\'ah', 'Al-\'Adiyat', 'Az-Zalzalah',
    'Al-Bayyinah', 'Al-Qadr', 'Al-\'Alaq', 'At-Tin', 'Al-Insyirah', 'Adh-Dhuha',
    'Al-Lail', 'Asy-Syams', 'Al-Balad', 'Al-Fajr', 'Al-Ghasyiyah', 'Al-A\'la',
    'Ath-Thariq', 'Al-Buruj', 'Al-Insyiqaq', 'Al-Muthaffifin', 'Al-Infithar',
    'At-Takwir', '\'Abasa', 'An-Nazi\'at', 'An-Naba\''
  ],
  'Juz 29': [
    'Al-Mursalat', 'Al-Insan', 'Al-Qiyamah', 'Al-Muddatstsir', 'Al-Muzzammil',
    'Al-Jinn', 'Nuh', 'Al-Ma\'arij', 'Al-Haqqah', 'Al-Qalam', 'Al-Mulk'
  ],
  'Juz 28': [
    'At-Tahrim', 'Ath-Thalaq', 'At-Taghabun', 'Al-Munafiqun', 'Al-Jumu\'ah',
    'Ash-Shaff', 'Al-Mumtahanah', 'Al-Hasyr', 'Al-Mujadilah'
  ],
  'Juz 27': [
    'Al-Hadid', 'Al-Waqi\'ah', 'Ar-Rahman', 'Al-Qamar', 'An-Najm', 'Ath-Thur', 'Adz-Dzariyat'
  ],
  'Juz 26': [
    'Adz-Dzariyat', 'Qaf', 'Al-Hujurat', 'Al-Fath', 'Muhammad', 'Al-Ahqaf'
  ],
  'Juz 1': ['Al-Fatihah', 'Al-Baqarah'],
  'Juz 2': ['Al-Baqarah'],
  'Juz 3': ['Al-Baqarah', 'Ali \'Imran'],
  'Juz 4': ['Ali \'Imran', 'An-Nisa\''],
  'Juz 5': ['An-Nisa\''],
  'Juz 6': ['An-Nisa\'', 'Al-Ma\'idah'],
  'Juz 7': ['Al-Ma\'idah', 'Al-An\'am'],
  'Juz 8': ['Al-An\'am', 'Al-A\'raf'],
  'Juz 9': ['Al-A\'raf', 'Al-Anfal'],
  'Juz 10': ['Al-Anfal', 'At-Taubah'],
  'Juz 11': ['At-Taubah', 'Yunus', 'Hud'],
  'Juz 12': ['Hud', 'Yusuf'],
  'Juz 13': ['Yusuf', 'Ar-Ra\'d', 'Ibrahim'],
  'Juz 14': ['Al-Hijr', 'An-Nahl'],
  'Juz 15': ['Al-Isra\'', 'Al-Kahfi'],
  'Juz 16': ['Al-Kahfi', 'Maryam', 'Thaha'],
  'Juz 17': ['Al-Anbiya\'', 'Al-Hajj'],
  'Juz 18': ['Al-Mu\'minun', 'An-Nur', 'Al-Furqan'],
  'Juz 19': ['Al-Furqan', 'Asy-Syu\'ara\'', 'An-Naml'],
  'Juz 20': ['An-Naml', 'Al-Qashash', 'Al-\'Ankabut'],
  'Juz 21': ['Al-\'Ankabut', 'Ar-Rum', 'Luqman', 'As-Sajdah', 'Al-Ahzab'],
  'Juz 22': ['Al-Ahzab', 'Saba\'', 'Fathir', 'Yasin'],
  'Juz 23': ['Yasin', 'Ash-Shaffat', 'Shad', 'Az-Zumar'],
  'Juz 24': ['Az-Zumar', 'Ghafir', 'Fushshilat'],
  'Juz 25': ['Fushshilat', 'Asy-Syura', 'Az-Zukhruf', 'Ad-Dukhan', 'Al-Jatsiyah']
};

var MASTER_QURAN_114_SURAH = [
  'Al-Fatihah', 'Al-Baqarah', 'Ali \'Imran', 'An-Nisa\'', 'Al-Ma\'idah', 'Al-An\'am',
  'Al-A\'raf', 'Al-Anfal', 'At-Taubah', 'Yunus', 'Hud', 'Yusuf',
  'Ar-Ra\'d', 'Ibrahim', 'Al-Hijr', 'An-Nahl', 'Al-Isra\'', 'Al-Kahfi',
  'Maryam', 'Thaha', 'Al-Anbiya\'', 'Al-Hajj', 'Al-Mu\'minun', 'An-Nur',
  'Al-Furqan', 'Asy-Syu\'ara\'', 'An-Naml', 'Al-Qashash', 'Al-\'Ankabut', 'Ar-Rum',
  'Luqman', 'As-Sajdah', 'Al-Ahzab', 'Saba\'', 'Fathir', 'Yasin',
  'Ash-Shaffat', 'Shad', 'Az-Zumar', 'Ghafir', 'Fushshilat', 'Asy-Syura',
  'Az-Zukhruf', 'Ad-Dukhan', 'Al-Jatsiyah', 'Al-Ahqaf', 'Muhammad', 'Al-Fath',
  'Al-Hujurat', 'Qaf', 'Adz-Dzariyat', 'Ath-Thur', 'An-Najm', 'Al-Qamar',
  'Ar-Rahman', 'Al-Waqi\'ah', 'Al-Hadid', 'Al-Mujadilah', 'Al-Hasyr', 'Al-Mumtahanah',
  'Ash-Shaff', 'Al-Jumu\'ah', 'Al-Munafiqun', 'At-Taghabun', 'Ath-Thalaq', 'At-Tahrim',
  'Al-Mulk', 'Al-Qalam', 'Al-Haqqah', 'Al-Ma\'arij', 'Nuh', 'Al-Jinn',
  'Al-Muzzammil', 'Al-Muddatstsir', 'Al-Qiyamah', 'Al-Insan', 'Al-Mursalat', 'An-Naba\'',
  'An-Nazi\'at', '\'Abasa', 'At-Takwir', 'Al-Infithar', 'Al-Muthaffifin', 'Al-Insyiqaq',
  'Al-Buruj', 'Ath-Thariq', 'Al-A\'la', 'Al-Ghasyiyah', 'Al-Fajr', 'Al-Balad',
  'Asy-Syams', 'Al-Lail', 'Adh-Dhuha', 'Al-Insyirah', 'At-Tin', 'Al-\'Alaq',
  'Al-Qadr', 'Al-Bayyinah', 'Az-Zalzalah', 'Al-\'Adiyat', 'Al-Qari\'ah', 'At-Takatsur',
  'Al-\'Ashr', 'Al-Humazah', 'Al-Fil', 'Quraisy', 'Al-Ma\'un', 'Al-Kautsar',
  'Al-Kafirun', 'An-Nashr', 'Al-Lahab', 'Al-Ikhlas', 'Al-Falaq', 'An-Naas'
];

var MASTER_SURAH_MAX_AYAT = {
  'alfatihah': 7, 'albaqarah': 286, 'aliimran': 200, 'annisa': 176, 'almaidah': 120, 'alanam': 165,
  'alaraf': 206, 'alanfal': 75, 'attaubah': 129, 'yunus': 109, 'hud': 123, 'yusuf': 111,
  'arrad': 43, 'ibrahim': 52, 'alhijr': 99, 'annahl': 128, 'alisra': 111, 'alkahfi': 110,
  'maryam': 98, 'thaha': 135, 'alanbiya': 112, 'alhajj': 78, 'almuminun': 118, 'annur': 64,
  'alfurqan': 77, 'asysyuara': 227, 'annaml': 93, 'alqashash': 88, 'alankabut': 69, 'arrum': 60,
  'luqman': 34, 'assajdah': 30, 'alahzab': 73, 'saba': 54, 'fathir': 45, 'yasin': 83,
  'ashshaffat': 182, 'shad': 88, 'azzumar': 75, 'ghafir': 85, 'fushshilat': 54, 'asysyura': 53,
  'azzukhruf': 89, 'addukhan': 59, 'aljatsiyah': 37, 'alahqaf': 35, 'muhammad': 38, 'alfath': 29,
  'alhujurat': 18, 'qaf': 45, 'adzdzariyat': 60, 'aththur': 49, 'annajm': 62, 'alqamar': 55,
  'arrahman': 78, 'alwaqiah': 96, 'alhadid': 29, 'almujadilah': 22, 'alhasyr': 24, 'almumtahanah': 13,
  'ashshaff': 14, 'aljumuah': 11, 'almunafiqun': 11, 'attaghabun': 18, 'aththalaq': 12, 'attahrim': 12,
  'almulk': 30, 'alqalam': 52, 'alhaqqah': 52, 'almaarij': 44, 'nuh': 28, 'aljinn': 28,
  'almuzzammil': 20, 'almuddatstsir': 56, 'alqiyamah': 40, 'alinsan': 31, 'almursalat': 50, 'annaba': 40,
  'annaziat': 46, 'abasa': 42, 'attakwir': 29, 'alinfithar': 19, 'almuthaffifin': 36, 'alinsyiqaq': 25,
  'alburuj': 22, 'aththariq': 17, 'alala': 19, 'alghasyiyah': 26, 'alfajr': 30, 'albalad': 20,
  'asysyams': 15, 'allail': 21, 'adhdhuha': 11, 'alinsyirah': 8, 'attin': 8, 'alalaq': 19,
  'alqadr': 5, 'albayyinah': 8, 'azzalzalah': 8, 'aladiyat': 11, 'alqariah': 11, 'attakatsur': 8,
  'alashr': 3, 'alhumazah': 9, 'alfil': 5, 'quraisy': 4, 'almaun': 7, 'alkautsar': 3,
  'alkafirun': 6, 'annashr': 3, 'allahab': 5, 'almasad': 5, 'alikhlas': 4, 'alfalaq': 5, 'annaas': 6,
  'annas': 6, 'annasr': 3, 'alasr': 3, 'adduha': 11, 'asysyarh': 8, 'attariq': 17,
  'alghasiyah': 26, 'almuddassir': 56, 'asysaff': 14, 'attalaq': 12
};

function normalizeSurahKeyBackend(str) {
  if (!str) return '';
  var s = String(str).toLowerCase()
    .replace(/^q\.?\s*s\.?\s*/i, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]/g, '');
  if (s === 'almasad') return 'allahab';
  if (s === 'annas') return 'annaas';
  if (s === 'annasr') return 'annashr';
  if (s === 'alasr') return 'alashr';
  if (s === 'adduha') return 'adhdhuha';
  if (s === 'asysyarh') return 'alinsyirah';
  if (s === 'attariq') return 'aththariq';
  if (s === 'almuddassir') return 'almuddatstsir';
  if (s === 'asysaff') return 'ashshaff';
  if (s === 'attalaq') return 'aththalaq';
  return s;
}

var MASTER_WAFA_TAJWID_MATERI = [
  'BAB 1. Ghunnah',
  'BAB 2. Hukum Nun Sukun atau Tanwin',
  'BAB 3. Mim Sukun',
  'BAB 4. Idghom',
  'BAB 5. Idzhar Wajib',
  "BAB 6. Alif Lam (Al Ta'rif)",
  'BAB 7. Lafdzul Jalalah',
  "BAB 8. Hukum Ro'",
  'BAB 9. Qolqolah',
  'BAB 10. Hukum Bacaan Panjang (Mad)'
];

var MASTER_WAFA_GHARIB_MATERI = [
  'Isymam',
  'Imalah',
  'Tashil',
  'Naql',
  'Nun Wiqoyah',
  'Shifrul Mustathil',
  'Shifrul Mustadir',
  'Saktah',
  'Badal/Ibdal',
  'Baroah'
];

function getWafaMateriIndexBackend(jilid, rawVal) {
  var val = String(rawVal || '').split('|')[0].trim();
  if (!val) return 0;
  var isGharib = /gh[ao]rib/i.test(String(jilid || ''));
  var list = isGharib ? MASTER_WAFA_GHARIB_MATERI : MASTER_WAFA_TAJWID_MATERI;
  var lowVal = val.toLowerCase();
  for (var i = 0; i < list.length; i++) {
    if (list[i].toLowerCase() === lowVal) return i + 1;
  }
  for (var j = 0; j < list.length; j++) {
    var cleanItem = list[j].toLowerCase().replace(/^bab\s*\d+\.?\s*/i, '').trim();
    if (cleanItem && (lowVal === cleanItem || lowVal.indexOf(cleanItem) !== -1)) return j + 1;
  }
  if (!isGharib) {
    var mBab = val.match(/bab\s*(\d+)/i);
    if (mBab) {
      var n = parseInt(mBab[1], 10);
      if (!isNaN(n) && n >= 1 && n <= 10) return n;
    }
  }
  return 0;
}

function getWafaInputModeBackend(jilid) {
  var s = String(jilid || '').toLowerCase().trim();
  if (s.indexOf('tajwid') !== -1 || s.indexOf('gharib') !== -1 || s.indexOf('ghorib') !== -1) return 'materi';
  if ((s.indexOf('qur') !== -1) && !/\d/.test(s)) return 'ayat';
  return 'halaman';
}

function getWafaCapaianLabelBackend(jilid) {
  var mode = getWafaInputModeBackend(jilid);
  if (mode === 'materi') return 'Capaian Surah dan Materi:';
  if (mode === 'ayat') return 'Capaian Ayat:';
  return 'Capaian Halaman:';
}

function formatRaportQuranPartBackend_(qText) {
  var q = String(qText || '').trim();
  if (!q) return '';
  var clean = q.replace(/^Q\.?\s*S\.?\s*/i, '').trim();
  var sPart = '';
  var aPart = '';
  var mAy = clean.match(/^(.+?)\s+ayat\s*[:\-]?\s*(.*)$/i);
  if (mAy) {
    sPart = mAy[1].trim();
    aPart = mAy[2].trim();
  } else {
    var mCol = clean.match(/^([a-zA-Z'\-\s]+?)\s*[:]\s*(.+)$/);
    if (mCol) {
      sPart = mCol[1].trim();
      aPart = mCol[2].trim();
    } else {
      var mNum = clean.match(/^([a-zA-Z'\-\s]+?)\s+(\d+(?:\s*-\s*\d+)?)$/);
      if (mNum) {
        sPart = mNum[1].trim();
        aPart = mNum[2].trim();
      } else {
        sPart = clean;
      }
    }
  }
  if (sPart && aPart) return 'Q.S. ' + sPart + ' Ayat ' + aPart;
  if (sPart) return 'Q.S. ' + sPart;
  if (aPart) return 'Ayat ' + aPart;
  return '';
}

function formatWafaRaportCapaianBackend(jilid, rawHal) {
  var mode = getWafaInputModeBackend(jilid);
  var raw = String(rawHal || '').trim();
  if (mode === 'materi') {
    if (!raw || raw === '-') return '-';
    var pipeIdx = raw.indexOf('|');
    var materiPart = '';
    var quranRaw = '';
    if (pipeIdx !== -1) {
      materiPart = raw.substring(0, pipeIdx).trim();
      quranRaw = raw.substring(pipeIdx + 1).trim();
    } else if (typeof getSurahIndex114Backend === 'function' && getSurahIndex114Backend(raw) > 0 && !/^bab\s*\d+/i.test(raw)) {
      quranRaw = raw;
    } else {
      materiPart = raw;
    }
    var qFmt = quranRaw ? formatRaportQuranPartBackend_(quranRaw) : '';
    if (qFmt && materiPart) return qFmt + ' / ' + materiPart;
    if (materiPart) return materiPart;
    if (qFmt) return qFmt;
    return '-';
  }
  if (mode === 'ayat') return raw || '-';
  return raw || '44';
}

function formatCompactQuranPartBackend_(qText) {
  var q = String(qText || '').trim();
  if (!q) return '';
  var m = q.match(/^(.+?)\s+ayat\s*[:\-]?\s*(.+)$/i);
  if (m) {
    return m[1].trim() + ' (' + m[2].trim() + ')';
  }
  return q;
}

function formatWafaMateriRankingDisplayBackend(jilid, rawHal) {
  var j = String(jilid || '').trim();
  var raw = String(rawHal || '').trim();
  if (!raw || raw === '-') return j || '-';
  var parts = raw.split('|');
  var materiPart = String(parts[0] || '').trim();
  var quranPart = parts.length > 1 ? formatCompactQuranPartBackend_(parts.slice(1).join('|')) : '';
  if (materiPart && !quranPart) {
    if (/\bayat\s*[:\-]?/i.test(materiPart) && !/bab\s*\d+/i.test(materiPart)) {
      return formatCompactQuranPartBackend_(materiPart);
    }
    return materiPart;
  }
  if (!materiPart && quranPart) return quranPart;
  if (materiPart && quranPart) return materiPart + ' • ' + quranPart;
  return j || '-';
}

function formatWafaDisplayBackend(jilid, hal) {
  var j = String(jilid || '').trim();
  var h = String(hal || '').trim();
  if (!j) return '-';
  if (!h || h === '-') return j;
  var mode = getWafaInputModeBackend(j);
  if (mode === 'materi') return j + ' • ' + h.replace(/\s*\|\s*/g, ' • ');
  if (mode === 'ayat') return j + ' • ' + h;
  if (/^hal\.?\s*/i.test(h) || isFreeTextWafaCapaianBackend(j, h)) return j + ' ' + h;
  return j + ' Hal. ' + h;
}

function isFreeTextWafaCapaianBackend(jilid, rawVal) {
  var mode = getWafaInputModeBackend(jilid);
  if (mode === 'materi' || mode === 'ayat') return true;
  var cleaned = String(rawVal || '').replace(/\bdrill\b/ig, '').trim();
  return /[a-z]/i.test(cleaned);
}

function getSurahIndex114Backend(rawText) {
  var cleaned = String(rawText || '').replace(/\bayat\b.*$/i, '').replace(/[:\d]+.*$/, '').trim();
  var targetKey = normalizeSurahKeyBackend(cleaned || rawText);
  if (!targetKey) return 0;
  for (var i = 0; i < MASTER_QURAN_114_SURAH.length; i++) {
    if (normalizeSurahKeyBackend(MASTER_QURAN_114_SURAH[i]) === targetKey) {
      return i + 1;
    }
  }
  return 0;
}

function getSurahMaxAyatBackend(surahName) {
  var k = normalizeSurahKeyBackend(surahName);
  return MASTER_SURAH_MAX_AYAT[k] || 0;
}

function findJuzForSurahBackend(surahName) {
  var targetKey = normalizeSurahKeyBackend(surahName);
  if (!targetKey) return 'Juz 30';
  for (var j = 0; j < MASTER_QURAN_JUZ_ORDER.length; j++) {
    var jName = MASTER_QURAN_JUZ_ORDER[j];
    var list = MASTER_QURAN_30_JUZ_MAP[jName] || [];
    for (var s = 0; s < list.length; s++) {
      if (normalizeSurahKeyBackend(list[s]) === targetKey) return jName;
    }
  }
  return 'Juz 30';
}

/**
 * Daftar Surah Al-Qur'an Juz 30 (Siklus Muraja'ah Harian & Setoran)
 */
function getDaftarSurah() {
  return (MASTER_QURAN_30_JUZ_MAP['Juz 30'] || []).slice();
}

function cleanSurahName(str) {
  return normalizeSurahKeyBackend(str);
}

function getSurahJuzMap() {
  return MASTER_QURAN_30_JUZ_MAP;
}

function parseAyatNumber(str) {
  if (!str) return 1;
  var match = String(str).match(/\d+/);
  return match ? parseInt(match[0], 10) : 1;
}

function cleanGrade(val) {
  var s = String(val || 'B').toUpperCase().trim();
  if (s.indexOf('A') !== -1) return 'A';
  if (s.indexOf('C') !== -1) return 'C';
  return 'B';
}

function parseSafeDate(str) {
  if (!str) return null;
  var s = String(str).trim();
  if (s.indexOf('-') !== -1) {
    var parts = s.split('-');
    if (parts.length === 3) {
      return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    }
  }
  if (s.indexOf('/') !== -1) {
    var p = s.split('/');
    if (p.length === 3) {
      return new Date(parseInt(p[2], 10), parseInt(p[1], 10) - 1, parseInt(p[0], 10));
    }
  }
  return null;
}

function padLeft(num, length) {
  var s = String(num);
  while (s.length < length) s = '0' + s;
  return s;
}