/**
 * ============================================================================
 * SDIT ROBBANI BANJARBARU - SISTEM INTEGRASI MONITORING & JURNAL HARIAN
 * File: bulanan.gs (MODUL 4: SISTEM BULANAN, HALAQAH, TREN, QA & PUSAT PESAN)
 * Assistant: 🤖 ZettBOT 3.2 by Zettbos
 * Revisi:
 *   - Menambahkan getStudentMonthlyRecap() untuk menyuplai data siswa bulanan
 *   - Menambahkan getStudentsByGroup(), saveMonitoringData(), getDailyCapaianByDate()
 *   - Menambahkan generateStudentRecapPDFServer() untuk cetak PDF F4 resmi
 * ============================================================================
 */

function normTeacher(str) {
  if (!str) return '';
  return String(str).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function isAllTeacherOrEmpty(str) {
  if (!str) return true;
  var s = String(str).trim().toLowerCase();
  var norm = normTeacher(s);
  return norm === '' || norm.indexOf('semua') !== -1 || norm.indexOf('pilih') !== -1;
}

function canonicalClassBulanan(str) {
  if (!str) return '';
  var s = String(str).trim().toLowerCase();
  if (s.indexOf('semua') !== -1 || s.indexOf('pilih') !== -1) return '';
  s = s.replace(/^kelas\s*/i, '');
  s = s.replace(/^k[-_\s]*/i, '');
  s = s.replace(/[^a-z0-9]/g, '');
  return s;
}

function formatClassBulananDisplay(str) {
  if (!str) return '-';
  var s = String(str).trim();
  if (s.toLowerCase().indexOf('semua') !== -1) return 'Semua Kelas';
  var compact = s.toLowerCase().replace(/^kelas\s*/i, '').replace(/^k[-_\s]*/i, '').replace(/[^a-z0-9]/g, '');
  var m = compact.match(/^([1-6])([a-z])?$/);
  if (m) {
    return m[2] ? ('Kelas ' + m[1] + ' ' + m[2].toUpperCase()) : ('Kelas ' + m[1]);
  }
  return /^kelas/i.test(s) ? s : ('Kelas ' + s);
}

function getFastSheetDictionary(ss) {
  if (!ss) ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheets = ss.getSheets();
  var dict = {};
  for (var i = 0; i < sheets.length; i++) {
    var s = sheets[i];
    var rawName = s.getName();
    var normName = normTeacher(rawName);
    dict[rawName] = s;
    dict[normName] = s;
  }
  return dict;
}

function getSheetFromDict(dict, candidates) {
  for (var i = 0; i < candidates.length; i++) {
    var raw = candidates[i];
    if (dict[raw]) return dict[raw];
    var norm = normTeacher(raw);
    if (dict[norm]) return dict[norm];
  }
  return null;
}

function getStudentColIndicesBulanan(sheetSiswa) {
  var lastCol = Math.max(sheetSiswa.getLastColumn(), 6);
  var headers = sheetSiswa.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
  var idx = { id: 0, nama: 1, guru: 5, kelas: 4, nis: 2, nisn: 3 };
  var hasDetected = false;
  for (var c = 0; c < headers.length; c++) {
    var h = String(headers[c] || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (h === 'idsiswa' || h === 'id') { idx.id = c; hasDetected = true; }
    else if (h === 'namasiswa' || h === 'nama' || h === 'namasantri') { idx.nama = c; hasDetected = true; }
    else if (h === 'idguru' || h === 'guru') { idx.guru = c; hasDetected = true; }
    else if (h === 'kelas') { idx.kelas = c; hasDetected = true; }
    else if (h === 'idkelas' && headers.indexOf('Kelas') === -1) { idx.kelas = c; hasDetected = true; }
    else if (h === 'nis') { idx.nis = c; hasDetected = true; }
    else if (h === 'nisn') { idx.nisn = c; hasDetected = true; }
  }
  if (!hasDetected) {
    idx = { id: 0, nama: 1, guru: 2, kelas: 3, nis: 4, nisn: 5 };
  }
  return idx;
}

var MONTHS_MAP = {
  'januari': '01', 'jan': '01', '1': '01', '01': '01',
  'februari': '02', 'feb': '02', '2': '02', '02': '02',
  'maret': '03', 'mar': '03', '3': '03', '03': '03',
  'april': '04', 'apr': '04', '4': '04', '04': '04',
  'mei': '05', 'may': '05', '5': '05', '05': '05',
  'juni': '06', 'jun': '06', '6': '06', '06': '06',
  'juli': '07', 'jul': '07', '7': '07', '07': '07',
  'agustus': '08', 'agu': '08', 'ags': '08', '8': '08', '08': '08',
  'september': '09', 'sep': '09', '9': '09', '09': '09',
  'oktober': '10', 'okt': '10', '10': '10',
  'november': '11', 'nov': '11', '11': '11',
  'desember': '12', 'des': '12', '12': '12'
};

function isMonthMatchFast(rowMonthStr, targetMonthKey) {
  if (!rowMonthStr || !targetMonthKey) return false;
  var r = String(rowMonthStr).trim().toLowerCase();
  var rKey = MONTHS_MAP[r] || r;
  if (rKey === targetMonthKey) return true;
  return r.indexOf(targetMonthKey) !== -1 || targetMonthKey.indexOf(r) !== -1;
}

function isTargetReachedFast(statStr) {
  if (!statStr) return false;
  var s = String(statStr).trim().toLowerCase();
  if (s.indexOf('belum') !== -1 || s.indexOf('tidak') !== -1) return false;
  return (s.indexOf('mencapai') !== -1 || s.indexOf('tercapai') !== -1 || s.indexOf('tuntas') !== -1);
}

function resolveLocalTeacherIdFast(inputStr, teacherLookupMap) {
  if (!inputStr) return '';
  var raw = String(inputStr).trim();
  var norm = normTeacher(raw);

  if (isAllTeacherOrEmpty(raw)) return 'semua';
  if (teacherLookupMap && teacherLookupMap[norm]) {
    return teacherLookupMap[norm];
  }
  if (/^g-\d+$/i.test(raw)) return raw.toUpperCase();
  if (/^g\d+$/i.test(raw)) return 'G-' + raw.substring(1).toUpperCase();
  return raw;
}

function getMasterIndikatorQA() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName('Master_Indikator_QA');
    if (!sheet) {
      sheet = ss.getSheetByName('Master Indikator QA') || ss.getSheetByName('Indikator_QA');
    }

    var defaultData = {
      indicators: [
        { id: 'IND-01', nama: 'Tajwid & Wafa', k1: 'Mampu menyelesaikan buku belajar Al-Qur\'an metode Wafa jilid 2', k2: 'Mampu menyelesaikan buku belajar Al-Qur\'an metode Wafa jilid 4', k3: 'Mampu menyelesaikan buku belajar Al-Qur\'an metode Wafa jilid 5', urutan: 1 },
        { id: 'IND-02', nama: 'Hafalan Al-Qur\'an', k1: 'Mampu menyelesaikan hafalan Al-Qur\'an surah An-Nas sampai Adh-Dhuha', k2: 'Mampu menyelesaikan hafalan Al-Qur\'an surah At-Thariq sampai An-Nas', k3: 'Mampu menyelesaikan hafalan Al-Qur\'an surah Al-Muthaffifin sampai An-Naba\'', urutan: 2 },
        { id: 'IND-03', nama: 'Khatam Al-Qur\'an', k1: '-', k2: '-', k3: '-', urutan: 3 },
        { id: 'IND-04', nama: 'Menulis Wafa', k1: 'Mampu menyelesaikan buku menulis Wafa jilid 1', k2: 'Mampu menyelesaikan buku menulis Wafa jilid 2', k3: 'Mampu menyelesaikan buku menulis Wafa jilid 3', urutan: 4 },
        { id: 'IND-05', nama: 'Pesan & Hikmah', k1: 'Menceritakan pesan sederhana surah An-Nas & Al-Falaq', k2: 'Menjelaskan hikmah surah Al-Kafirun, Al-Ma\'un, Al-Kautsar, Al-Fil, Quraisy', k3: 'Menjelaskan hikmah surah Al-Ma\'un & Al-Kautsar', urutan: 5 }
      ]
    };

    if (!sheet || sheet.getLastRow() <= 1) return defaultData;

    var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, Math.min(sheet.getLastColumn(), 6)).getDisplayValues();
    var list = [];

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var idInd = String(r[0] || '').trim();
      var namaInd = String(r[1] || '').trim();
      if (!idInd && !namaInd) continue;

      list.push({
        id: idInd || ('IND-0' + (i + 1)),
        nama: namaInd || ('Indikator ' + (i + 1)),
        k1: String(r[2] || '-').trim(),
        k2: String(r[3] || '-').trim(),
        k3: String(r[4] || '-').trim(),
        urutan: parseInt(r[5], 10) || (i + 1)
      });
    }

    if (list.length === 0) return defaultData;
    list.sort(function(a, b) { return a.urutan - b.urutan; });
    return { indicators: list };
  } catch (err) {
    Logger.log('Gagal getMasterIndikatorQA: ' + err.toString());
    return {
      indicators: [
        { id: 'IND-01', nama: 'Tajwid & Wafa', k1: 'Mampu menyelesaikan buku belajar Al-Qur\'an metode Wafa jilid 2', k2: 'Mampu menyelesaikan buku belajar Al-Qur\'an metode Wafa jilid 4', k3: 'Mampu menyelesaikan buku belajar Al-Qur\'an metode Wafa jilid 5', urutan: 1 },
        { id: 'IND-02', nama: 'Hafalan Al-Qur\'an', k1: 'Mampu menyelesaikan hafalan Al-Qur\'an surah An-Nas sampai Adh-Dhuha', k2: 'Mampu menyelesaikan hafalan Al-Qur\'an surah At-Thariq sampai An-Nas', k3: 'Mampu menyelesaikan hafalan Al-Qur\'an surah Al-Muthaffifin sampai An-Naba\'', urutan: 2 },
        { id: 'IND-03', nama: 'Khatam Al-Qur\'an', k1: '-', k2: '-', k3: '-', urutan: 3 },
        { id: 'IND-04', nama: 'Menulis Wafa', k1: 'Mampu menyelesaikan buku menulis Wafa jilid 1', k2: 'Mampu menyelesaikan buku menulis Wafa jilid 2', k3: 'Mampu menyelesaikan buku menulis Wafa jilid 3', urutan: 4 },
        { id: 'IND-05', nama: 'Pesan & Hikmah', k1: 'Menceritakan pesan sederhana surah An-Nas & Al-Falaq', k2: 'Menjelaskan hikmah surah Al-Kafirun, Al-Ma\'un, Al-Kautsar, Al-Fil, Quraisy', k3: 'Menjelaskan hikmah surah Al-Ma\'un & Al-Kautsar', urutan: 5 }
      ]
    };
  }
}

function getTargetKurikulumMapFast(sheetDict, targetBulan) {
  var targetMap = {};
  var sheetTarget = getSheetFromDict(sheetDict, [
    'Target', 'Data_Target', 'Target_Kurikulum', 'Target Kurikulum',
    'Kurikulum', 'Target_Bulanan', 'Target Bulanan', 'Target_Kelas',
    'Target_Pembelajaran'
  ]);

  if (sheetTarget && sheetTarget.getLastRow() > 1) {
    var lastRow = sheetTarget.getLastRow();
    var lastCol = sheetTarget.getLastColumn();
    var values = sheetTarget.getRange(1, 1, lastRow, lastCol).getDisplayValues();
    var headers = values[0];

    var colBulan = -1, colKelas = -1, colWafa = -1, colTahfidz = -1;

    for (var h = 0; h < headers.length; h++) {
      var headNorm = normTeacher(headers[h]);
      if (headNorm.indexOf('bulan') !== -1) colBulan = h;
      else if (headNorm.indexOf('kelas') !== -1 || headNorm.indexOf('jenjang') !== -1 || headNorm.indexOf('rombel') !== -1) colKelas = h;
      else if (headNorm.indexOf('wafa') !== -1) colWafa = h;
      else if (headNorm.indexOf('tahfidz') !== -1 || headNorm.indexOf('hafalan') !== -1 || headNorm.indexOf('surah') !== -1) colTahfidz = h;
    }

    var targetMonthKey = MONTHS_MAP[String(targetBulan).trim().toLowerCase()] || String(targetBulan).trim().toLowerCase();
    var nowDate = new Date();
    var nowMonth = nowDate.getMonth() + 1;
    var nowYear = nowDate.getFullYear();
    var activeTA = (nowMonth >= 7) ? (nowYear + '/' + (nowYear + 1)) : ((nowYear - 1) + '/' + nowYear);
    var preferredCalYear = (typeof resolveCalendarYearFromAcademicYear === 'function')
      ? resolveCalendarYearFromAcademicYear(targetBulan, activeTA)
      : '';

    var colTahun = -1;
    for (var ht = 0; ht < headers.length; ht++) {
      if (normTeacher(headers[ht]).indexOf('tahun') !== -1) { colTahun = ht; break; }
    }

    if (colKelas !== -1 && (colWafa !== -1 || colTahfidz !== -1)) {
      var applyTargetRowToMap = function (rKelas, rWafa, rTahfidz) {
        var kCanon = canonicalClassBulanan(rKelas) || normTeacher(rKelas);
        var entry = { wafa: rWafa, tahfidz: rTahfidz };
        targetMap[kCanon] = entry;
        targetMap[rKelas.toLowerCase()] = entry;
        targetMap[normTeacher(rKelas)] = entry;

        var digitMatch = rKelas.match(/\d+/);
        if (digitMatch) {
          var jDigit = digitMatch[0];
          if (!targetMap[jDigit]) targetMap[jDigit] = entry;
          if (!targetMap['jenjang' + jDigit]) targetMap['jenjang' + jDigit] = entry;
        }
      };

      // Pass 1: Baca seluruh baris yang cocok bulan (fallback)
      // Pass 2: Timpa dengan baris yang Tahun-nya sesuai Tahun Ajaran aktif (jika ada)
      var preferredRows = [];
      for (var i = 1; i < values.length; i++) {
        var row = values[i];
        var rBulan = colBulan !== -1 ? String(row[colBulan] || '').trim() : '';
        var rTahun = colTahun !== -1 ? String(row[colTahun] || '').trim() : '';
        var rKelas = String(row[colKelas] || '').trim();
        var rWafa = colWafa !== -1 ? String(row[colWafa] || '').trim() : '';
        var rTahfidz = colTahfidz !== -1 ? String(row[colTahfidz] || '').trim() : '';

        var matchBulan = (colBulan === -1) || isMonthMatchFast(rBulan, targetMonthKey);
        if (matchBulan && rKelas) {
          if (preferredCalYear && rTahun === preferredCalYear) {
            preferredRows.push({ kelas: rKelas, wafa: rWafa, tahfidz: rTahfidz });
          } else {
            applyTargetRowToMap(rKelas, rWafa, rTahfidz);
          }
        }
      }
      preferredRows.forEach(function (pr) {
        applyTargetRowToMap(pr.kelas, pr.wafa, pr.tahfidz);
      });
    }
  }

  return targetMap;
}

function getTargetForClassFast(targetMap, kelasStr) {
  if (!targetMap || !kelasStr) return { wafa: '', tahfidz: '' };
  var raw = String(kelasStr).trim();
  var kCanon = canonicalClassBulanan(raw);
  var kNorm = normTeacher(raw);
  var kRaw = raw.toLowerCase();

  if (targetMap[kCanon] && (targetMap[kCanon].wafa || targetMap[kCanon].tahfidz)) return targetMap[kCanon];
  if (targetMap[kNorm] && (targetMap[kNorm].wafa || targetMap[kNorm].tahfidz)) return targetMap[kNorm];
  if (targetMap[kRaw] && (targetMap[kRaw].wafa || targetMap[kRaw].tahfidz)) return targetMap[kRaw];

  var digitMatch = raw.match(/\d+/);
  if (digitMatch) {
    var jNum = digitMatch[0];
    if (targetMap['jenjang' + jNum] && (targetMap['jenjang' + jNum].wafa || targetMap['jenjang' + jNum].tahfidz)) {
      return targetMap['jenjang' + jNum];
    }
    if (targetMap[jNum] && (targetMap[jNum].wafa || targetMap[jNum].tahfidz)) {
      return targetMap[jNum];
    }
  }
  return { wafa: '', tahfidz: '' };
}

function resolveJenjangTargetDisplay(targetMap, jPrefix, kelasList) {
  var wafaTarget = '';
  var tahfidzTarget = '';

  var directTarget = getTargetForClassFast(targetMap, 'jenjang' + jPrefix);
  if (directTarget.wafa || directTarget.tahfidz) {
    wafaTarget = directTarget.wafa;
    tahfidzTarget = directTarget.tahfidz;
  }

  if (!wafaTarget || !tahfidzTarget) {
    var wafaList = [];
    var tahfidzList = [];

    (kelasList || []).forEach(function(kName) {
      var kTar = getTargetForClassFast(targetMap, kName);
      var kLabel = kName.replace(/^kelas\s*/i, '').trim();

      if (kTar.wafa && wafaList.indexOf(kTar.wafa) === -1) {
        wafaList.push({ rombel: kLabel, text: kTar.wafa });
      }
      if (kTar.tahfidz && tahfidzList.indexOf(kTar.tahfidz) === -1) {
        tahfidzList.push({ rombel: kLabel, text: kTar.tahfidz });
      }
    });

    if (!wafaTarget && wafaList.length > 0) {
      wafaTarget = (wafaList.length === 1 || wafaList[0].text === wafaList[1].text)
        ? wafaList[0].text
        : wafaList.map(function(item) { return item.rombel + ': ' + item.text; }).join(' | ');
    }

    if (!tahfidzTarget && tahfidzList.length > 0) {
      tahfidzTarget = (tahfidzList.length === 1 || tahfidzList[0].text === tahfidzList[1].text)
        ? tahfidzList[0].text
        : tahfidzList.map(function(item) { return item.rombel + ': ' + item.text; }).join(' | ');
    }
  }

  if (!wafaTarget) {
    if (jPrefix === '1') wafaTarget = 'Wafa 1 Hal 39';
    else if (jPrefix === '2') wafaTarget = 'Wafa 3 Hal 24';
    else if (jPrefix === '3') wafaTarget = 'Wafa 4 Hal 23';
    else wafaTarget = 'Target Wafa Jenjang ' + jPrefix;
  }

  if (!tahfidzTarget) {
    if (jPrefix === '1') tahfidzTarget = 'Al-Ma\'un : Tes Hafalan';
    else if (jPrefix === '2') tahfidzTarget = 'Al-Ghasyiyah : Selesai';
    else if (jPrefix === '3') tahfidzTarget = 'Al-Infithar : Selesai';
    else tahfidzTarget = 'Target Tahfidz Jenjang ' + jPrefix;
  }

  return { wafa: wafaTarget, tahfidz: tahfidzTarget };
}

function isClassMatchFilter(sKelasRaw, targetJenjangRombelRaw) {
  var rawStr = String(targetJenjangRombelRaw || '').trim();
  if (!rawStr || rawStr === 'Semua' || rawStr === 'semua_rombel' || rawStr === 'semua_jenjang' || rawStr === 'seluruh_siswa') {
    return true;
  }
  if (rawStr === 'none') {
    return false;
  }

  var sCanon = canonicalClassBulanan(sKelasRaw);
  var sDigitMatch = sCanon.match(/\d+/);
  var sJenjang = sDigitMatch ? sDigitMatch[0] : (sCanon ? sCanon.charAt(0) : '');

  var tokens = rawStr.split(',');
  for (var i = 0; i < tokens.length; i++) {
    var filterNorm = String(tokens[i] || '').trim().toLowerCase();
    if (!filterNorm) continue;
    if (filterNorm === 'semua' || filterNorm === 'semua_rombel' || filterNorm === 'semua_jenjang' || filterNorm === 'seluruh_siswa') {
      return true;
    }
    var jenjangMatch = filterNorm.match(/^jenjang[_\s-]*(\d+)$/);
    if (jenjangMatch) {
      if (sJenjang === jenjangMatch[1]) return true;
      continue;
    }
    var fCanon = canonicalClassBulanan(filterNorm);
    if (sCanon === fCanon) return true;
  }
  return false;
}

/* ========================================================================== */
/* 1. DASHBOARD BULANAN CEPAT                                                 */
/* ========================================================================== */

function parseFlexibleDateEpochBulanan_(rawDateStr, fallbackIdStr) {
  var s = String(rawDateStr || '').trim();
  var idStr = String(fallbackIdStr || '').trim();
  var y = 0, m = 0, d = 0, hh = 0, mm = 0, ss = 0;
  var hasTime = false;

  // Format ISO: YYYY-MM-DD [HH:mm[:ss]]
  var mIso = s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})(?:[T\s](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
  if (mIso) {
    y = parseInt(mIso[1], 10);
    m = parseInt(mIso[2], 10);
    d = parseInt(mIso[3], 10);
    if (mIso[4] !== undefined) {
      hasTime = true;
      hh = parseInt(mIso[4], 10) || 0;
      mm = parseInt(mIso[5], 10) || 0;
      ss = parseInt(mIso[6], 10) || 0;
    }
  } else {
    // Format DD/MM/YYYY [HH:mm[:ss]] or DD-MM-YYYY
    var mDmy = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
    if (mDmy) {
      d = parseInt(mDmy[1], 10);
      m = parseInt(mDmy[2], 10);
      y = parseInt(mDmy[3], 10);
      if (mDmy[4] !== undefined) {
        hasTime = true;
        hh = parseInt(mDmy[4], 10) || 0;
        mm = parseInt(mDmy[5], 10) || 0;
        ss = parseInt(mDmy[6], 10) || 0;
      }
    }
  }

  // Fallback waktu tepat (HHmmss) dari ID row (CAP-yyyyMMddHHmmss / LOG-yyyyMMddHHmmss) jika rawDateStr tanpa jam
  if (y > 0 && !hasTime && idStr) {
    var mId = idStr.match(/(?:CAP|LOG)-(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/i);
    if (mId) {
      var idY = parseInt(mId[1], 10), idM = parseInt(mId[2], 10), idD = parseInt(mId[3], 10);
      if (idY === y && idM === m && idD === d) {
        hh = parseInt(mId[4], 10) || 0;
        mm = parseInt(mId[5], 10) || 0;
        ss = parseInt(mId[6], 10) || 0;
        hasTime = true;
      }
    }
  }

  if (y > 0 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
    return new Date(y, m - 1, d, hh, mm, ss).getTime();
  }

  if (s) {
    var parsed = Date.parse(s);
    if (!isNaN(parsed)) return parsed;
  }

  if (idStr) {
    var mIdOnly = idStr.match(/(?:CAP|LOG)-(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/i);
    if (mIdOnly) {
      return new Date(
        parseInt(mIdOnly[1], 10),
        parseInt(mIdOnly[2], 10) - 1,
        parseInt(mIdOnly[3], 10),
        parseInt(mIdOnly[4], 10),
        parseInt(mIdOnly[5], 10),
        parseInt(mIdOnly[6], 10)
      ).getTime();
    }
  }
  return 0;
}

function getDashboardData(bulan, guru, jenjangRombel, semester) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetDict = getFastSheetDictionary(ss);

    var sheetSiswa = getSheetFromDict(sheetDict, ['Data_Siswa', 'Data Siswa', 'Data_siswa', 'Siswa']);
    var sheetGuru = getSheetFromDict(sheetDict, ['Data_Guru', 'Data Guru', 'Data_guru', 'Guru']);
    var sheetLog = getSheetFromDict(sheetDict, ['Log_Monitoring', 'Log Monitoring', 'Log_monitoring', 'Monitoring']);
    var sheetCapaian = getSheetFromDict(sheetDict, ['Capaian', 'Data_Capaian', 'Capaian_Siswa']);

    var gLast = sheetGuru ? sheetGuru.getLastRow() : 0;
    var sLast = sheetSiswa ? sheetSiswa.getLastRow() : 0;
    var lLast = sheetLog ? sheetLog.getLastRow() : 0;
    var cLast = sheetCapaian ? sheetCapaian.getLastRow() : 0;

    var cacheVer = (typeof getAppCacheVersion === 'function') ? getAppCacheVersion() : '1';
    var cacheKey = (typeof buildSafeCacheKey_ === 'function')
      ? buildSafeCacheKey_('DASH_B_', [cacheVer, gLast, sLast, lLast, cLast, bulan, guru, jenjangRombel, semester])
      : ('DASH_B_' + cacheVer + '_r' + gLast + '_' + sLast + '_' + lLast + '_' + cLast + '_' + String(bulan || '').toLowerCase());

    if (typeof cacheGetChunked_ === 'function') {
      var cachedRes = cacheGetChunked_(cacheKey);
      if (cachedRes && cachedRes.status === 'success') {
        return cachedRes;
      }
    }

    var targetBulanRaw = String(bulan || 'September').trim().toLowerCase();
    var targetMonthKey = MONTHS_MAP[targetBulanRaw] || targetBulanRaw;
    var targetGuruRaw = String(guru || 'Semua').trim();
    var targetJenjangRombel = String(jenjangRombel || 'semua_rombel').trim();
    var targetSemester = String(semester || 'ganjil').trim().toLowerCase();

    var guruMap = {};
    var guruLookup = {};
    var guruList = [];

    if (sheetGuru && sheetGuru.getLastRow() > 1) {
      var gData = sheetGuru.getRange(2, 1, sheetGuru.getLastRow() - 1, 2).getDisplayValues();
      for (var g = 0; g < gData.length; g++) {
        var gId = String(gData[g][0] || '').trim();
        var gNama = String(gData[g][1] || '').trim();
        if (gId && gNama) {
          guruMap[gId] = gNama;
          guruMap[gNama] = gId;
          guruMap[normTeacher(gId)] = gNama;
          guruMap[normTeacher(gNama)] = gId;
          guruLookup[normTeacher(gId)] = gId;
          guruLookup[normTeacher(gNama)] = gId;
          guruList.push({ id: gId, nama: gNama });
        }
      }
    }

    var targetGuruId = isAllTeacherOrEmpty(targetGuruRaw) ? 'semua' : resolveLocalTeacherIdFast(targetGuruRaw, guruLookup);

    var siswaList = [];
    var validStudentIds = {};
    var activePengajarSet = {};
    var activeGuruIdsOnFilter = {};

    if (sheetSiswa && sheetSiswa.getLastRow() > 1) {
      var sCols = getStudentColIndicesBulanan(sheetSiswa);
      var maxColFetch = Math.max(sheetSiswa.getLastColumn(), 6);
      var sData = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, maxColFetch).getDisplayValues();
      for (var s = 0; s < sData.length; s++) {
        var sId = String(sData[s][sCols.id] || '').trim();
        var sNama = String(sData[s][sCols.nama] || '').trim();
        var sGuruId = String(sData[s][sCols.guru] || '').trim();
        var sKelas = String(sData[s][sCols.kelas] || '').trim();

        if (sNama) {
          var resolvedSiswaGuruId = resolveLocalTeacherIdFast(sGuruId, guruLookup);
          var sGuruNama = guruMap[resolvedSiswaGuruId] || guruMap[normTeacher(sGuruId)] || sGuruId;

          var matchGuru = (targetGuruId === 'semua' ||
                           resolvedSiswaGuruId === targetGuruId ||
                           normTeacher(sGuruNama).indexOf(normTeacher(targetGuruId)) !== -1);

          var matchKelas = isClassMatchFilter(sKelas, targetJenjangRombel);

          if (matchGuru && matchKelas) {
            var dispNamaBulanan = (typeof formatStudentNameTitleCaseBackend === 'function') ? formatStudentNameTitleCaseBackend(sNama) : sNama;
            siswaList.push({
              id: sId,
              nama: dispNamaBulanan,
              guruId: resolvedSiswaGuruId,
              guruNama: sGuruNama,
              kelas: sKelas
            });
            validStudentIds[sId] = true;
            validStudentIds[sNama.toLowerCase()] = true;
            if (sGuruNama) activePengajarSet[sGuruNama] = true;
            if (resolvedSiswaGuruId) activeGuruIdsOnFilter[resolvedSiswaGuruId] = true;
          }
        }
      }
    }

    var totalFilteredStudents = siswaList.length;

    var isGanjil = (String(targetSemester || 'ganjil').toLowerCase().indexOf('genap') === -1);
    var monthsDef = isGanjil ? [
      { key: '07', name: 'Juli', short: 'Jul' },
      { key: '08', name: 'Agustus', short: 'Agu' },
      { key: '09', name: 'September', short: 'Sep' },
      { key: '10', name: 'Oktober', short: 'Okt' },
      { key: '11', name: 'November', short: 'Nov' },
      { key: '12', name: 'Desember', short: 'Des' }
    ] : [
      { key: '01', name: 'Januari', short: 'Jan' },
      { key: '02', name: 'Februari', short: 'Feb' },
      { key: '03', name: 'Maret', short: 'Mar' },
      { key: '04', name: 'April', short: 'Apr' },
      { key: '05', name: 'Mei', short: 'Mei' },
      { key: '06', name: 'Juni', short: 'Jun' }
    ];

    var monthAgg = {};
    monthsDef.forEach(function (m) {
      monthAgg[m.key] = { wafaReach: 0, tahfidzReach: 0, studentCount: 0 };
    });

    var logMap = {};
    var submittedGroupKeys = {};

    // Peta kunci kanonik siswa untuk menggabungkan record terbaru Harian & Bulanan secara independen
    var distKeyByToken = {};
    for (var ds = 0; ds < siswaList.length; ds++) {
      var stDist = siswaList[ds];
      var canonKey = stDist.id || ('n:' + stDist.nama.toLowerCase().trim());
      if (stDist.id) distKeyByToken[stDist.id] = canonKey;
      if (stDist.nama) distKeyByToken[stDist.nama.toLowerCase().trim()] = canonKey;
    }
    var latestDistWafa = {};
    var latestDistTahfidz = {};

    function updateLatestDistWafa_(sKey, epoch, seq, wafaJilidVal) {
      var wv = String(wafaJilidVal || '').trim();
      if (!sKey || !wv || wv === '-') return;
      var cur = latestDistWafa[sKey];
      if (!cur || epoch > cur.epoch || (epoch === cur.epoch && seq >= cur.seq)) {
        latestDistWafa[sKey] = { epoch: epoch, seq: seq, wafaJilid: wv };
      }
    }

    function updateLatestDistTahfidz_(sKey, epoch, seq, tJuzVal, tSurahVal) {
      var tj = String(tJuzVal || '').trim();
      var ts = String(tSurahVal || '').trim();
      if (!sKey) return;
      var hasSurah = (ts && ts !== '-' && !/^--\s*pilih/i.test(ts));
      var hasJuz = (tj && tj !== '-' && /\d+/.test(tj));
      if (!hasSurah && !hasJuz) return;
      var cur = latestDistTahfidz[sKey];
      if (!cur || epoch > cur.epoch || (epoch === cur.epoch && seq >= cur.seq)) {
        latestDistTahfidz[sKey] = { epoch: epoch, seq: seq, tahfidzJuz: tj, tahfidzSurah: ts };
      }
    }

    if (sheetLog && sheetLog.getLastRow() > 1) {
      var lData = sheetLog.getRange(2, 1, sheetLog.getLastRow() - 1, 15).getDisplayValues();
      for (var l = 0; l < lData.length; l++) {
        var row = lData[l];
        var rBulanRaw = String(row[2] || '').trim().toLowerCase();
        var rMonthKey = MONTHS_MAP[rBulanRaw] || rBulanRaw;
        var rGuruId = String(row[3] || '').trim();
        var rKelas = String(row[5] || '').trim();
        var rSiswaId = String(row[6] || '').trim();
        var rSiswaNama = String(row[7] || '').toLowerCase().trim();

        var isStudentMatch = validStudentIds[rSiswaId] || validStudentIds[rSiswaNama];

        if (isStudentMatch) {
          if (monthAgg[rMonthKey]) {
            var wStatTrend = String(row[10] || '').trim();
            var tStatTrend = String(row[14] || '').trim();

            if (isTargetReachedFast(wStatTrend)) monthAgg[rMonthKey].wafaReach++;
            if (isTargetReachedFast(tStatTrend)) monthAgg[rMonthKey].tahfidzReach++;
            monthAgg[rMonthKey].studentCount++;
          }

          var logDistKey = distKeyByToken[rSiswaId] || distKeyByToken[rSiswaNama];
          if (logDistKey) {
            var logEpoch = parseFlexibleDateEpochBulanan_(row[1], row[0]);
            updateLatestDistWafa_(logDistKey, logEpoch, l, row[8]);
            updateLatestDistTahfidz_(logDistKey, logEpoch, l, row[11], row[12]);
          }
        }

        if (isMonthMatchFast(rBulanRaw, targetMonthKey)) {
          var resolvedLogGuruId = resolveLocalTeacherIdFast(rGuruId, guruLookup);
          var kNormLog = canonicalClassBulanan(rKelas);
          submittedGroupKeys[resolvedLogGuruId + '_' + kNormLog] = true;

          var itemLog = {
            wafaJilid: String(row[8] || '').trim(),
            wafaHalaman: String(row[9] || '').trim(),
            wafaStatus: String(row[10] || '').trim(),
            tahfidzJuz: String(row[11] || '').trim(),
            tahfidzSurah: String(row[12] || '').trim(),
            tahfidzAyat: String(row[13] || '').trim(),
            tahfidzStatus: String(row[14] || '').trim()
          };

          if (rSiswaId) logMap[rSiswaId] = itemLog;
          if (rSiswaNama) logMap[rSiswaNama] = itemLog;
        }
      }
    }

    // Gabungkan data terbaru dari Capaian Harian ke distribusi tingkat Wafa & Tahfidz
    if (sheetCapaian && sheetCapaian.getLastRow() > 1) {
      var cLastCol = Math.max(sheetCapaian.getLastColumn(), 10);
      var cHeaders = sheetCapaian.getRange(1, 1, 1, cLastCol).getDisplayValues()[0];
      var colCId = 0, colCTgl = 1, colCSiswa = 2, colCWJ = 3, colCTJ = 5, colCTS = 6;
      for (var ch = 0; ch < cHeaders.length; ch++) {
        var chNorm = String(cHeaders[ch] || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (chNorm === 'idcapaian' || chNorm === 'id') colCId = ch;
        else if (chNorm === 'tanggal' || chNorm === 'timestamp') colCTgl = ch;
        else if (chNorm === 'idsiswa' || chNorm === 'siswa') colCSiswa = ch;
        else if (chNorm === 'wafajilid' || (chNorm.indexOf('wafa') !== -1 && chNorm.indexOf('jilid') !== -1)) colCWJ = ch;
        else if (chNorm === 'tahfidzjuz' || (chNorm.indexOf('tahfidz') !== -1 && chNorm.indexOf('juz') !== -1)) colCTJ = ch;
        else if (chNorm === 'tahfidzsurah' || (chNorm.indexOf('tahfidz') !== -1 && chNorm.indexOf('surah') !== -1)) colCTS = ch;
      }
      var cData = sheetCapaian.getRange(2, 1, sheetCapaian.getLastRow() - 1, cLastCol).getDisplayValues();
      for (var cIdx = 0; cIdx < cData.length; cIdx++) {
        var cRow = cData[cIdx];
        var cSiswaRaw = String(cRow[colCSiswa] || '').trim();
        var capDistKey = distKeyByToken[cSiswaRaw] || distKeyByToken[cSiswaRaw.toLowerCase()];
        if (!capDistKey) continue;

        var capEpoch = parseFlexibleDateEpochBulanan_(cRow[colCTgl], cRow[colCId]);
        var capSeq = 1000000 + cIdx;
        var cWJ = String(cRow[colCWJ] || '').trim();
        if (cWJ && cWJ !== '-' && !/^--\s*pilih/i.test(cWJ) && !/^--\s*tanpa/i.test(cWJ)) {
          updateLatestDistWafa_(capDistKey, capEpoch, capSeq, cWJ);
        }
        var cTJ = String(cRow[colCTJ] || '').trim();
        var cTS = String(cRow[colCTS] || '').trim();
        // Pastikan mode "Wafa Saja" harian (surah kosong) tidak menimpa Juz Tahfidz siswa
        if (cTS && cTS !== '-' && !/^--\s*pilih/i.test(cTS)) {
          updateLatestDistTahfidz_(capDistKey, capEpoch, capSeq, cTJ, cTS);
        }
      }
    }

    var countMencapaiWafa = 0;
    var countMencapaiTahfidz = 0;

    var distWafaMap = { 'Wafa 1': 0, 'Wafa 2': 0, 'Wafa 3': 0, 'Wafa 4': 0, 'Wafa 5': 0, "Al-Qur'an": 0, "Al-Qur'an/Tajwid": 0, "Al-Qur'an/Gharib": 0 };
    var distTahfidzMap = { 'Juz 30': 0, 'Juz 29': 0, 'Juz 28': 0 };

    var kelasAgg = {};
    var jenjangAgg = {};
    var pengajarAgg = {};
    var jkAgg = {};

    for (var i = 0; i < siswaList.length; i++) {
      var s = siswaList[i];
      var log = logMap[s.id] || logMap[s.nama.toLowerCase().trim()] || {};
      var wStat = log.wafaStatus || '';
      var tStat = log.tahfidzStatus || '';

      var isWReached = isTargetReachedFast(wStat);
      var isTReached = isTargetReachedFast(tStat);

      if (isWReached) countMencapaiWafa++;
      if (isTReached) countMencapaiTahfidz++;

      var sCanonDistKey = s.id || ('n:' + s.nama.toLowerCase().trim());
      var latestWDist = latestDistWafa[sCanonDistKey];
      var latestTDist = latestDistTahfidz[sCanonDistKey];

      var wJ = String((latestWDist && latestWDist.wafaJilid) || log.wafaJilid || '').toLowerCase();
      if (wJ.indexOf('1') !== -1) distWafaMap['Wafa 1']++;
      else if (wJ.indexOf('2') !== -1) distWafaMap['Wafa 2']++;
      else if (wJ.indexOf('3') !== -1) distWafaMap['Wafa 3']++;
      else if (wJ.indexOf('4') !== -1) distWafaMap['Wafa 4']++;
      else if (wJ.indexOf('5') !== -1) distWafaMap['Wafa 5']++;
      else if (wJ.indexOf('tajwid') !== -1) distWafaMap["Al-Qur'an/Tajwid"]++;
      else if (wJ.indexOf('ghorib') !== -1 || wJ.indexOf('gharib') !== -1) distWafaMap["Al-Qur'an/Gharib"]++;
      else if (wJ.indexOf('qur') !== -1) distWafaMap["Al-Qur'an"]++;

      var tJ = String((latestTDist && latestTDist.tahfidzJuz) || log.tahfidzJuz || '').trim();
      var tSForDist = String((latestTDist && latestTDist.tahfidzSurah) || log.tahfidzSurah || '').trim();
      var jMatchDist = tJ.match(/(\d+)/);
      var jNumDist = jMatchDist ? parseInt(jMatchDist[1], 10) : 0;
      if ((jNumDist < 1 || jNumDist > 30) && tSForDist && typeof findJuzForSurahBackend === 'function') {
        var foundJuzDist = findJuzForSurahBackend(tSForDist);
        var fMatch = String(foundJuzDist || '').match(/(\d+)/);
        if (fMatch) jNumDist = parseInt(fMatch[1], 10);
      }
      if (jNumDist >= 1 && jNumDist <= 30) {
        var jKeyDist = 'Juz ' + jNumDist;
        distTahfidzMap[jKeyDist] = (distTahfidzMap[jKeyDist] || 0) + 1;
      }

      var kNorm = canonicalClassBulanan(s.kelas) || normTeacher(s.kelas);
      if (!kelasAgg[kNorm]) {
        kelasAgg[kNorm] = {
          kelas: formatClassBulananDisplay(s.kelas),
          pengajarMap: {},
          total: 0,
          wafaReach: 0,
          tahfidzReach: 0
        };
      }
      kelasAgg[kNorm].total++;
      if (isWReached) kelasAgg[kNorm].wafaReach++;
      if (isTReached) kelasAgg[kNorm].tahfidzReach++;
      if (s.guruNama && s.guruNama !== 'Belum Ditugaskan' && s.guruNama !== '-') {
        kelasAgg[kNorm].pengajarMap[s.guruNama] = true;
      }

      var jDigitMatch = kNorm.match(/\d+/);
      var jPrefix = jDigitMatch ? jDigitMatch[0] : (kNorm.charAt(0) || '1');
      var jNama = 'Jenjang ' + jPrefix;
      if (!jenjangAgg[jNama]) {
        jenjangAgg[jNama] = {
          jenjang: jNama,
          prefix: jPrefix,
          pengajarMap: {},
          total: 0,
          wafaReach: 0,
          tahfidzReach: 0,
          kelasList: []
        };
      }
      jenjangAgg[jNama].total++;
      if (isWReached) jenjangAgg[jNama].wafaReach++;
      if (isTReached) jenjangAgg[jNama].tahfidzReach++;
      if (s.guruNama && s.guruNama !== 'Belum Ditugaskan' && s.guruNama !== '-') {
        jenjangAgg[jNama].pengajarMap[s.guruNama] = true;
      }
      var cleanKDisplay = formatClassBulananDisplay(s.kelas);
      if (jenjangAgg[jNama].kelasList.indexOf(cleanKDisplay) === -1) {
        jenjangAgg[jNama].kelasList.push(cleanKDisplay);
      }

      var pNama = s.guruNama || 'Belum Ditugaskan';
      if (!pengajarAgg[pNama]) {
        pengajarAgg[pNama] = {
          namaPengajar: pNama,
          kelasList: [],
          total: 0,
          wafaReach: 0,
          tahfidzReach: 0
        };
      }
      pengajarAgg[pNama].total++;
      if (isWReached) pengajarAgg[pNama].wafaReach++;
      if (isTReached) pengajarAgg[pNama].tahfidzReach++;
      var pKDisplay = formatClassBulananDisplay(s.kelas);
      if (pengajarAgg[pNama].kelasList.indexOf(pKDisplay) === -1) {
        pengajarAgg[pNama].kelasList.push(pKDisplay);
      }

      if (!jkAgg[jPrefix]) {
        jkAgg[jPrefix] = {
          prefix: jPrefix,
          total: 0,
          wafaReach: 0,
          tahfidzReach: 0,
          rombelSuffixMap: {},
          kelasList: [],
          groupsMap: {}
        };
      }
      var jkItem = jkAgg[jPrefix];
      jkItem.total++;
      if (isWReached) jkItem.wafaReach++;
      if (isTReached) jkItem.tahfidzReach++;
      if (jkItem.kelasList.indexOf(cleanKDisplay) === -1) jkItem.kelasList.push(cleanKDisplay);
      var suffixOnly = String(cleanKDisplay || '').replace(/^kelas\s*/i, '').replace(/^\d+\s*/, '').trim().toUpperCase();
      if (suffixOnly) jkItem.rombelSuffixMap[suffixOnly] = true;
      var jkTeacherName = (s.guruNama && s.guruNama !== '-') ? s.guruNama : 'Belum Ditugaskan';
      if (!jkItem.groupsMap[jkTeacherName]) {
        jkItem.groupsMap[jkTeacherName] = {
          namaGuru: jkTeacherName,
          total: 0,
          wafaReach: 0,
          tahfidzReach: 0
        };
      }
      jkItem.groupsMap[jkTeacherName].total++;
      if (isWReached) jkItem.groupsMap[jkTeacherName].wafaReach++;
      if (isTReached) jkItem.groupsMap[jkTeacherName].tahfidzReach++;
    }

    var targetMap = getTargetKurikulumMapFast(sheetDict, targetBulanRaw);

    var rekapKelasWafa = [];
    var rekapKelasTahfidz = [];
    var kelasKeys = Object.keys(kelasAgg).sort();
    for (var k = 0; k < kelasKeys.length; k++) {
      var itemK = kelasAgg[kelasKeys[k]];
      var pctW = itemK.total > 0 ? Math.round((itemK.wafaReach / itemK.total) * 100) + '%' : '0%';
      var pctT = itemK.total > 0 ? Math.round((itemK.tahfidzReach / itemK.total) * 100) + '%' : '0%';
      var tObjK = getTargetForClassFast(targetMap, itemK.kelas);

      var teachersListK = Object.keys(itemK.pengajarMap);
      var combinedTeacherK = teachersListK.length > 0 ? teachersListK.join(' & ') : 'Belum Ditugaskan';

      var wafaTargetKelas = tObjK.wafa || (itemK.kelas.indexOf('1') !== -1 ? 'Wafa 1 Hal 39' : (itemK.kelas.indexOf('2') !== -1 ? 'Wafa 3 Hal 24' : 'Wafa 4 Hal 23'));
      var tahfidzTargetKelas = tObjK.tahfidz || (itemK.kelas.indexOf('1') !== -1 ? 'Al-Ma\'un : Tes Hafalan' : (itemK.kelas.indexOf('2') !== -1 ? 'Al-Ghasyiyah : Selesai' : 'Al-Infithar : Selesai'));

      rekapKelasWafa.push({
        label: itemK.kelas,
        kelas: itemK.kelas,
        pengajar: combinedTeacherK,
        jumlahSiswa: itemK.total,
        targetBulanan: wafaTargetKelas,
        jumlahMencapai: itemK.wafaReach,
        persentase: pctW
      });

      rekapKelasTahfidz.push({
        label: itemK.kelas,
        kelas: itemK.kelas,
        pengajar: combinedTeacherK,
        jumlahSiswa: itemK.total,
        targetBulanan: tahfidzTargetKelas,
        jumlahMencapai: itemK.tahfidzReach,
        persentase: pctT
      });
    }

    var rekapJenjangWafa = [];
    var rekapJenjangTahfidz = [];
    var jenjangKeys = Object.keys(jenjangAgg).sort(function(a, b) {
      return parseInt(jenjangAgg[a].prefix || '999', 10) - parseInt(jenjangAgg[b].prefix || '999', 10);
    });
    for (var j = 0; j < jenjangKeys.length; j++) {
      var itJ = jenjangAgg[jenjangKeys[j]];
      var pctWJ = itJ.total > 0 ? Math.round((itJ.wafaReach / itJ.total) * 100) + '%' : '0%';
      var pctTJ = itJ.total > 0 ? Math.round((itJ.tahfidzReach / itJ.total) * 100) + '%' : '0%';
      var kMerged = itJ.kelasList.slice().sort().join(', ');

      var teachersListJ = Object.keys(itJ.pengajarMap);
      var combinedTeacherJ = teachersListJ.length > 0 ? teachersListJ.join(' & ') : 'Belum Ditugaskan';

      var targetJenjangResolved = resolveJenjangTargetDisplay(targetMap, itJ.prefix, itJ.kelasList);

      rekapJenjangWafa.push({
        label: itJ.jenjang + ' (' + kMerged + ')',
        jenjang: itJ.jenjang,
        kelasMergedText: kMerged,
        pengajar: combinedTeacherJ,
        jumlahSiswa: itJ.total,
        targetBulanan: targetJenjangResolved.wafa,
        jumlahMencapai: itJ.wafaReach,
        persentase: pctWJ
      });

      rekapJenjangTahfidz.push({
        label: itJ.jenjang + ' (' + kMerged + ')',
        jenjang: itJ.jenjang,
        kelasMergedText: kMerged,
        pengajar: combinedTeacherJ,
        jumlahSiswa: itJ.total,
        targetBulanan: targetJenjangResolved.tahfidz,
        jumlahMencapai: itJ.tahfidzReach,
        persentase: pctTJ
      });
    }

    var rekapPengajarWafa = [];
    var rekapPengajarTahfidz = [];
    var pengajarKeys = Object.keys(pengajarAgg).sort();
    for (var p = 0; p < pengajarKeys.length; p++) {
      var itemP = pengajarAgg[pengajarKeys[p]];
      var pctWP = itemP.total > 0 ? Math.round((itemP.wafaReach / itemP.total) * 100) + '%' : '0%';
      var pctTP = itemP.total > 0 ? Math.round((itemP.tahfidzReach / itemP.total) * 100) + '%' : '0%';
      var pKelasCombined = itemP.kelasList.join(', ') || '-';
      var tPengajar = getTargetForClassFast(targetMap, itemP.kelasList[0] || '');

      rekapPengajarWafa.push({
        label: itemP.namaPengajar,
        namaPengajar: itemP.namaPengajar,
        pengajar: pKelasCombined,
        kelas: pKelasCombined,
        jumlahSiswa: itemP.total,
        targetBulanan: tPengajar.wafa || 'Target Wafa',
        jumlahMencapai: itemP.wafaReach,
        persentase: pctWP,
        evaluasi: 'Evaluasi kelompok',
        tindakLanjut: 'Bimbingan intensif'
      });

      rekapPengajarTahfidz.push({
        label: itemP.namaPengajar,
        namaPengajar: itemP.namaPengajar,
        pengajar: pKelasCombined,
        kelas: pKelasCombined,
        jumlahSiswa: itemP.total,
        targetBulanan: tPengajar.tahfidz || 'Target Tahfidz',
        jumlahMencapai: itemP.tahfidzReach,
        persentase: pctTP,
        evaluasi: 'Evaluasi hafalan',
        tindakLanjut: 'Muraja\'ah mandiri'
      });
    }

    var viewMode = 'kelas';
    var adaptiveWafa = rekapKelasWafa;
    var adaptiveTahfidz = rekapKelasTahfidz;
    var indicatorText = 'Semua Rombel Kelas';

    if (targetJenjangRombel === 'semua_jenjang' || targetJenjangRombel.indexOf('jenjang_') !== -1) {
      viewMode = 'jenjang';
      adaptiveWafa = rekapJenjangWafa;
      adaptiveTahfidz = rekapJenjangTahfidz;
      var jPrefixList = jenjangKeys.map(function(jk) { return jenjangAgg[jk].prefix; });
      indicatorText = (targetJenjangRombel === 'semua_jenjang')
        ? ('Semua Jenjang (' + (jPrefixList.length > 0 ? jPrefixList.join(', ') : '1, 2, 3') + ')')
        : targetJenjangRombel.replace('_', ' ').toUpperCase();
    } else if (targetGuruId !== 'semua') {
      viewMode = 'pengajar';
      adaptiveWafa = rekapPengajarWafa;
      adaptiveTahfidz = rekapPengajarTahfidz;
      indicatorText = 'Pengajar: ' + targetGuruRaw;
    } else if (targetJenjangRombel === 'none') {
      viewMode = 'kelas';
      adaptiveWafa = [];
      adaptiveTahfidz = [];
      indicatorText = '0 Kelas Dipilih';
    } else if (targetJenjangRombel.indexOf(',') !== -1) {
      viewMode = 'kelas';
      adaptiveWafa = rekapKelasWafa;
      adaptiveTahfidz = rekapKelasTahfidz;
      var selTokens = targetJenjangRombel.split(',').map(function (t) { return String(t || '').trim(); }).filter(Boolean);
      indicatorText = (selTokens.length <= 3)
        ? ('Kelas ' + selTokens.join(', '))
        : (selTokens.length + ' Kelas Terpilih');
    } else if (targetJenjangRombel === 'semua_rombel' || targetJenjangRombel === 'semua_jenjang' || targetJenjangRombel === 'seluruh_siswa' || targetJenjangRombel === 'Semua') {
      viewMode = 'kelas';
      adaptiveWafa = rekapKelasWafa;
      adaptiveTahfidz = rekapKelasTahfidz;
      indicatorText = 'Seluruh Siswa';
    } else {
      viewMode = 'kelas';
      adaptiveWafa = rekapKelasWafa;
      adaptiveTahfidz = rekapKelasTahfidz;
      indicatorText = 'Rombel ' + formatClassBulananDisplay(targetJenjangRombel);
    }

    var chartSemesterData = [];
    var totalPctWafa = 0;
    var totalPctTahfidz = 0;
    var monthWithDataCount = 0;

    monthsDef.forEach(function (m) {
      var agg = monthAgg[m.key];
      var baseTotal = (agg.studentCount > 0) ? agg.studentCount : totalFilteredStudents;
      var pW = baseTotal > 0 ? Math.round((agg.wafaReach / baseTotal) * 100) : 0;
      var pT = baseTotal > 0 ? Math.round((agg.tahfidzReach / baseTotal) * 100) : 0;

      chartSemesterData.push({
        bulanKey: m.key,
        bulan: m.name,
        bulanShort: m.short,
        persenWafa: pW,
        persenTahfidz: pT,
        wafaReach: agg.wafaReach,
        tahfidzReach: agg.tahfidzReach,
        totalSiswa: baseTotal
      });

      if (pW > 0 || pT > 0) {
        totalPctWafa += pW;
        totalPctTahfidz += pT;
        monthWithDataCount++;
      }
    });

    var divisor = monthWithDataCount > 0 ? monthWithDataCount : 1;
    var avgWafa = Math.round(totalPctWafa / divisor);
    var avgTahfidz = Math.round(totalPctTahfidz / divisor);

    var submittedTeacherPrefix = {};
    Object.keys(submittedGroupKeys).forEach(function (gk) {
      var uIdx = gk.indexOf('_');
      if (uIdx !== -1) submittedTeacherPrefix[gk.substring(0, uIdx)] = true;
    });

    var unsubmittedGroups = [];
    for (var ug = 0; ug < guruList.length; ug++) {
      var gObj = guruList[ug];
      if (activeGuruIdsOnFilter[gObj.id] && !submittedTeacherPrefix[gObj.id]) {
        unsubmittedGroups.push({ idGuru: gObj.id, namaGuru: gObj.nama, namaKelas: 'Halaqah' });
      }
    }

    var distribusiWafaArray = Object.keys(distWafaMap).map(function (k) { return { label: k, count: distWafaMap[k] }; });
    var juzDistOrder = (typeof MASTER_QURAN_JUZ_ORDER !== 'undefined') ? MASTER_QURAN_JUZ_ORDER : ['Juz 30', 'Juz 29', 'Juz 28'];
    var distribusiTahfidzArray = [];
    juzDistOrder.forEach(function (jKey) {
      var cnt = distTahfidzMap[jKey] || 0;
      if (jKey === 'Juz 30' || jKey === 'Juz 29' || jKey === 'Juz 28' || cnt > 0) {
        distribusiTahfidzArray.push({ label: jKey, count: cnt });
      }
    });

    // Build Rekapitulasi Terstruktur: Per Jenjang & Kelompok Guru (Wafa & Tahfidz)
    var romanMap = { '1': 'I', '2': 'II', '3': 'III', '4': 'IV', '5': 'V', '6': 'VI' };
    var jkPrefixes = Object.keys(jkAgg).sort(function (a, b) {
      return parseInt(a || '99', 10) - parseInt(b || '99', 10);
    });
    var jkWafaList = [];
    var jkTahfidzList = [];
    var grandTotalSiswaJK = 0;
    var grandTotalWafaReachJK = 0;
    var grandTotalTahfidzReachJK = 0;

    for (var jki = 0; jki < jkPrefixes.length; jki++) {
      var jp = jkPrefixes[jki];
      var itJK = jkAgg[jp];
      var roman = romanMap[jp] || jp;
      var suffixArr = Object.keys(itJK.rombelSuffixMap).sort();
      var suffixMerged = '';
      if (suffixArr.length > 0) {
        var allSingle = suffixArr.every(function (sf) { return sf.length === 1; });
        suffixMerged = allSingle ? suffixArr.join('') : suffixArr.join(', ');
      }
      var ringkasanLabel = (suffixMerged ? (roman + ' ' + suffixMerged) : ('Kelas ' + roman)) + ' (' + itJK.total + ' orang)';
      var targetJK = resolveJenjangTargetDisplay(targetMap, jp, itJK.kelasList);

      var gNames = Object.keys(itJK.groupsMap).sort(function (a, b) {
        if (a === 'Belum Ditugaskan') return 1;
        if (b === 'Belum Ditugaskan') return -1;
        return a.localeCompare(b);
      });
      var minGrp = gNames.length > 0 ? itJK.groupsMap[gNames[0]].total : 0;
      var maxGrp = minGrp;
      var wGroups = [];
      var tGroups = [];

      for (var gni = 0; gni < gNames.length; gni++) {
        var gObjJK = itJK.groupsMap[gNames[gni]];
        if (gObjJK.total < minGrp) minGrp = gObjJK.total;
        if (gObjJK.total > maxGrp) maxGrp = gObjJK.total;
        var gPctW = gObjJK.total > 0 ? Math.round((gObjJK.wafaReach / gObjJK.total) * 100) + '%' : '0%';
        var gPctT = gObjJK.total > 0 ? Math.round((gObjJK.tahfidzReach / gObjJK.total) * 100) + '%' : '0%';
        wGroups.push({
          namaGuru: gObjJK.namaGuru,
          label: 'Kelompok ' + gObjJK.namaGuru,
          jumlahSiswa: gObjJK.total,
          jumlahMencapai: gObjJK.wafaReach,
          persentase: gPctW
        });
        tGroups.push({
          namaGuru: gObjJK.namaGuru,
          label: 'Kelompok ' + gObjJK.namaGuru,
          jumlahSiswa: gObjJK.total,
          jumlahMencapai: gObjJK.tahfidzReach,
          persentase: gPctT
        });
      }

      var rentangKelompokText = '-';
      if (gNames.length > 0) {
        rentangKelompokText = (minGrp === maxGrp)
          ? (minGrp + ' Perkelompok')
          : (minGrp + '-' + maxGrp + ' Perkelompok');
      }

      var jPctW = itJK.total > 0 ? Math.round((itJK.wafaReach / itJK.total) * 100) + '%' : '0%';
      var jPctT = itJK.total > 0 ? Math.round((itJK.tahfidzReach / itJK.total) * 100) + '%' : '0%';

      jkWafaList.push({
        jenjangNum: jp,
        roman: roman,
        rombelSuffixes: suffixMerged,
        ringkasanLabel: ringkasanLabel,
        targetBulanan: targetJK.wafa || '-',
        rentangKelompokText: rentangKelompokText,
        jumlahSiswa: itJK.total,
        jumlahMencapai: itJK.wafaReach,
        persentase: jPctW,
        groups: wGroups
      });

      jkTahfidzList.push({
        jenjangNum: jp,
        roman: roman,
        rombelSuffixes: suffixMerged,
        ringkasanLabel: ringkasanLabel,
        targetBulanan: targetJK.tahfidz || '-',
        rentangKelompokText: rentangKelompokText,
        jumlahSiswa: itJK.total,
        jumlahMencapai: itJK.tahfidzReach,
        persentase: jPctT,
        groups: tGroups
      });

      grandTotalSiswaJK += itJK.total;
      grandTotalWafaReachJK += itJK.wafaReach;
      grandTotalTahfidzReachJK += itJK.tahfidzReach;
    }

    var rekapJenjangKelompok = {
      wafa: {
        jenjangList: jkWafaList,
        grandTotal: {
          jumlahSiswa: grandTotalSiswaJK,
          jumlahMencapai: grandTotalWafaReachJK,
          persentase: grandTotalSiswaJK > 0 ? Math.round((grandTotalWafaReachJK / grandTotalSiswaJK) * 100) + '%' : '0%'
        }
      },
      tahfidz: {
        jenjangList: jkTahfidzList,
        grandTotal: {
          jumlahSiswa: grandTotalSiswaJK,
          jumlahMencapai: grandTotalTahfidzReachJK,
          persentase: grandTotalSiswaJK > 0 ? Math.round((grandTotalTahfidzReachJK / grandTotalSiswaJK) * 100) + '%' : '0%'
        }
      }
    };

    var isGlobalClassScope = (!targetJenjangRombel || targetJenjangRombel === 'semua_rombel' || targetJenjangRombel === 'semua_jenjang' || targetJenjangRombel === 'seluruh_siswa');
    var pengajarCount = Object.keys(activePengajarSet).length;
    if (pengajarCount === 0) {
      if (targetGuruId === 'semua') {
        pengajarCount = isGlobalClassScope ? guruList.length : 0;
      } else {
        var hasMatchingGuruInMaster = !!(guruMap[targetGuruId] || guruLookup[normTeacher(targetGuruRaw)]);
        pengajarCount = (guruList.length > 0 && hasMatchingGuruInMaster && isGlobalClassScope) ? 1 : 0;
      }
    }

    var result = {
      status: 'success',
      kpi: {
        totalGuru: pengajarCount,
        totalSiswa: totalFilteredStudents,
        totalMencapaiWafa: countMencapaiWafa,
        totalMencapaiTahfidz: countMencapaiTahfidz
      },
      distribusiWafa: distribusiWafaArray,
      distribusiTahfidz: distribusiTahfidzArray,
      rekapAdaptive: {
        mode: viewMode,
        indicator: indicatorText,
        wafa: adaptiveWafa,
        tahfidz: adaptiveTahfidz
      },
      rekapKelasWafa: rekapKelasWafa,
      rekapKelasTahfidz: rekapKelasTahfidz,
      rekapJenjangWafa: rekapJenjangWafa,
      rekapJenjangTahfidz: rekapJenjangTahfidz,
      rekapWafa: rekapPengajarWafa,
      rekapTahfidz: rekapPengajarTahfidz,
      rekapPengajarWafa: rekapPengajarWafa,
      rekapPengajarTahfidz: rekapPengajarTahfidz,
      rekapJenjangKelompok: rekapJenjangKelompok,
      unsubmittedGroups: unsubmittedGroups,
      semesterChart: {
        status: 'success',
        semester: isGanjil ? 'ganjil' : 'genap',
        data: chartSemesterData,
        avgWafa: avgWafa,
        avgTahfidz: avgTahfidz
      }
    };

    if (typeof cachePutChunked_ === 'function') {
      cachePutChunked_(cacheKey, result, 600); // 10 menit
    }

    return result;
  } catch (err) {
    Logger.log('Error getDashboardData: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

/* ========================================================================== */
/* 2. REKAPITULASI CAPAIAN BULANAN SISWA                                      */
/* ========================================================================== */

function getStudentMonthlyRecap(bulan, guru, kelas, semester) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetDict = getFastSheetDictionary(ss);

    var sheetSiswa = getSheetFromDict(sheetDict, ['Data_Siswa', 'Data Siswa', 'Data_siswa', 'Siswa']);
    var sheetGuru = getSheetFromDict(sheetDict, ['Data_Guru', 'Data Guru', 'Data_guru', 'Guru']);
    var sheetLog = getSheetFromDict(sheetDict, ['Log_Monitoring', 'Log Monitoring', 'Log_monitoring', 'Monitoring']);

    var targetBulanRaw = String(bulan || 'September').trim().toLowerCase();
    var targetMonthKey = MONTHS_MAP[targetBulanRaw] || targetBulanRaw;
    var isAllMonths = (!targetMonthKey || targetMonthKey === 'semua' || targetBulanRaw.indexOf('semua') !== -1);
    var targetSemester = String(semester || '').trim().toLowerCase();
    var targetGuruRaw = String(guru || 'Semua').trim();
    var targetKelasRaw = String(kelas || 'Semua').trim();

    var sLast = sheetSiswa ? sheetSiswa.getLastRow() : 0;
    var gLast = sheetGuru ? sheetGuru.getLastRow() : 0;
    var lLast = sheetLog ? sheetLog.getLastRow() : 0;

    var cacheVer = (typeof getAppCacheVersion === 'function') ? getAppCacheVersion() : '1';
    var cacheKey = (typeof buildSafeCacheKey_ === 'function')
      ? buildSafeCacheKey_('STU_RECAP_V2_', [cacheVer, sLast, gLast, lLast, targetBulanRaw, targetGuruRaw, targetKelasRaw, targetSemester])
      : ('STU_RECAP_V2_' + cacheVer + '_' + sLast + '_' + lLast + '_' + targetBulanRaw);

    if (typeof cacheGetChunked_ === 'function') {
      var cachedR = cacheGetChunked_(cacheKey);
      if (cachedR && cachedR.status === 'success') {
        return cachedR;
      }
    }
    var semMonthKeys = null;
    if (isAllMonths && targetSemester) {
      if (targetSemester.indexOf('ganjil') !== -1) {
        semMonthKeys = { '07': true, '08': true, '09': true, '10': true, '11': true, '12': true };
      } else if (targetSemester.indexOf('genap') !== -1) {
        semMonthKeys = { '01': true, '02': true, '03': true, '04': true, '05': true, '06': true };
      }
    }
    var targetGuruRaw = String(guru || 'Semua').trim();
    var targetKelasRaw = String(kelas || 'Semua').trim();

    var guruMap = {};
    var guruLookup = {};
    if (sheetGuru && sheetGuru.getLastRow() > 1) {
      var gData = sheetGuru.getRange(2, 1, sheetGuru.getLastRow() - 1, 2).getDisplayValues();
      for (var g = 0; g < gData.length; g++) {
        var gid = String(gData[g][0] || '').trim();
        var gnama = String(gData[g][1] || '').trim();
        if (gid && gnama) {
          guruMap[gid] = gnama;
          guruMap[gnama] = gid;
          guruLookup[normTeacher(gid)] = gid;
          guruLookup[normTeacher(gnama)] = gid;
        }
      }
    }

    var targetGuruId = isAllTeacherOrEmpty(targetGuruRaw) ? 'semua' : resolveLocalTeacherIdFast(targetGuruRaw, guruLookup);

    // Ambil seluruh data dari Log_Monitoring untuk bulan terpilih
    var logMap = {};
    if (sheetLog && sheetLog.getLastRow() > 1) {
      var lData = sheetLog.getRange(2, 1, sheetLog.getLastRow() - 1, 15).getDisplayValues();
      for (var l = 0; l < lData.length; l++) {
        var row = lData[l];
        var rBulanRaw = String(row[2] || '').trim();
        var rBulan = rBulanRaw.toLowerCase();
        var rMonthKey = MONTHS_MAP[rBulan] || rBulan;
        var matchPeriod = isAllMonths
          ? (!semMonthKeys || Boolean(semMonthKeys[rMonthKey]))
          : isMonthMatchFast(rBulan, targetMonthKey);
        if (matchPeriod) {
          var rSId = String(row[6] || '').trim();
          var rSNamaClean = cleanStudentKeyBulanan(row[7]);
          
          var wJilid = String(row[8] || '').trim();
          var wHal = String(row[9] || '').trim();
          var wStat = String(row[10] || '').trim();

          var tJuz = String(row[11] || '').trim();
          var tSurah = String(row[12] || '').trim();
          var tAyat = String(row[13] || '').trim();
          var tStat = String(row[14] || '').trim();

          var wCapaian = (wJilid || wHal)
            ? ((typeof formatWafaDisplayBackend === 'function') ? formatWafaDisplayBackend(wJilid, wHal) : (wJilid + (wHal ? ' Hal ' + wHal : '')))
            : '-';
          var tCapaian = tSurah ? (tSurah + (tAyat ? ' (' + tAyat + ')' : '')) : '-';

          var item = {
            bulan: rBulanRaw,
            wafaJilid: wJilid,
            wafaCapaian: wCapaian,
            wafaStatus: wStat || (wCapaian !== '-' ? 'Mencapai Target' : 'Belum Mencapai Target'),
            tahfidzJuz: tJuz,
            tahfidzCapaian: tCapaian,
            tahfidzStatus: tStat || (tCapaian !== '-' ? 'Mencapai Target' : 'Belum Mencapai Target')
          };

          if (rSId) logMap['id_' + rSId.toLowerCase()] = item;
          if (rSNamaClean) logMap['nama_' + rSNamaClean] = item;
        }
      }
    }

    // Ambil daftar siswa aktif dari Data_Siswa
    var students = [];
    if (sheetSiswa && sheetSiswa.getLastRow() > 1) {
      var sCols = getStudentColIndicesBulanan(sheetSiswa);
      var maxColFetch = Math.max(sheetSiswa.getLastColumn(), 6);
      var sRows = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, maxColFetch).getDisplayValues();
      for (var s = 0; s < sRows.length; s++) {
        var sId = String(sRows[s][sCols.id] || '').trim();
        var sNama = String(sRows[s][sCols.nama] || '').trim();
        var sGuruIdRaw = String(sRows[s][sCols.guru] || '').trim();
        var sKelasRaw = String(sRows[s][sCols.kelas] || '').trim();

        if (sNama) {
          var resolvedSiswaGuruId = resolveLocalTeacherIdFast(sGuruIdRaw, guruLookup);
          var sGuruNama = guruMap[resolvedSiswaGuruId] || guruMap[normTeacher(sGuruIdRaw)] || sGuruIdRaw || 'Belum Ditugaskan';
          var sCanonK = canonicalClassBulanan(sKelasRaw);

          var matchGuru = (targetGuruId === 'semua' ||
                           resolvedSiswaGuruId === targetGuruId ||
                           normTeacher(sGuruNama).indexOf(normTeacher(targetGuruId)) !== -1);
          var matchKelas = isClassMatchFilter(sKelasRaw, targetKelasRaw);

          if (matchGuru && matchKelas) {
            var cleanNm = cleanStudentKeyBulanan(sNama);
            var log = logMap['id_' + sId.toLowerCase()] || logMap['nama_' + cleanNm] || {};

            var dispRekapNama = (typeof formatStudentNameTitleCaseBackend === 'function') ? formatStudentNameTitleCaseBackend(sNama) : sNama;
            students.push({
              idSiswa: sId,
              namaSiswa: dispRekapNama,
              namaKelas: formatClassBulananDisplay(sKelasRaw),
              idKelas: sKelasRaw,
              namaGuru: sGuruNama,
              idGuru: resolvedSiswaGuruId,
              bulan: log.bulan || (isAllMonths ? '-' : String(bulan || 'September').trim()),
              wafaJilid: log.wafaJilid || '',
              wafaCapaian: log.wafaCapaian || '-',
              wafaStatus: log.wafaStatus || 'Belum Mencapai Target',
              tahfidzJuz: log.tahfidzJuz || '',
              tahfidzCapaian: log.tahfidzCapaian || '-',
              tahfidzStatus: log.tahfidzStatus || 'Belum Mencapai Target'
            });
          }
        }
      }
    }

    // Urutkan bertingkat: Kelas hierarkis (1 A, 1 B, 2 A, 2 B, 3) -> Nama abjad A-Z
    students.sort(function(a, b) {
      var kA = canonicalClassBulanan(a.idKelas);
      var kB = canonicalClassBulanan(b.idKelas);
      if (kA !== kB) return kA.localeCompare(kB);
      return a.namaSiswa.localeCompare(b.namaSiswa, 'id', { sensitivity: 'base' });
    });

    var resRecap = {
      status: 'success',
      data: students,
      total: students.length
    };
    if (typeof cachePutChunked_ === 'function') {
      cachePutChunked_(cacheKey, resRecap, 600);
    }
    return resRecap;
  } catch (err) {
    Logger.log('Error getStudentMonthlyRecap: ' + err.toString());
    return { status: 'error', message: err.toString(), data: [], total: 0 };
  }
}


/**
 * Modul 3 (Kelompok Belajar), 4 (Form Bulanan), 5 (QA Mutu), dan 6 (Pusat Pesan)
 * telah dipisahkan ke file modular: bulanan_operasional.gs untuk kemudahan perawatan.
 */

/* ========================================================================== */
/* 7. GENERATOR CETAK PDF F4 RESMI REKAP SISWA BULANAN                        */
/* ========================================================================== */

function generateStudentRecapPDFServer(bulan, guru, kelas, settings, semester, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return auth.errorRes;
    if (auth.session.role === 'guru') {
      guru = auth.session.idGuru || auth.session.nama;
    }

    var recapRes = getStudentMonthlyRecap(bulan, guru, kelas, semester);
    var students = recapRes.data || [];

    var displayTeacher = (guru && guru !== 'Semua') ? guru : 'Semua Pengajar';
    var kelasStr = String(kelas || '').trim();
    var displayClass = 'Semua Kelas';
    if (kelasStr && kelasStr !== 'Semua' && kelasStr !== 'seluruh_siswa' && kelasStr !== 'semua_rombel' && kelasStr !== 'semua_jenjang') {
      if (kelasStr === 'none') {
        displayClass = 'Tidak Ada Kelas Dipilih';
      } else if (kelasStr.indexOf(',') !== -1) {
        displayClass = kelasStr.split(',').map(function(tok) { return formatClassBulananDisplay(tok.trim()); }).join(', ');
      } else {
        var jmPdf = kelasStr.match(/^jenjang[_\s-]*([1-6])$/i);
        displayClass = jmPdf ? ('Jenjang ' + jmPdf[1]) : formatClassBulananDisplay(kelasStr);
      }
    }

    var now = new Date();
    var indoMonths = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var dNow = now.getDate() + ' ' + indoMonths[now.getMonth()] + ' ' + now.getFullYear();

    var namaKepsek = (settings && settings.namaKepalaSekolah) ? settings.namaKepalaSekolah : '';
    var nipKepsek = (settings && settings.nipKepalaSekolah) ? 'NIP/NPY. ' + settings.nipKepalaSekolah : '';
    var namaWaka = (settings && settings.namaWakaAlquran) ? settings.namaWakaAlquran : '';
    var nipWaka = (settings && settings.nipWakaAlquran) ? 'NIP/NPY. ' + settings.nipWakaAlquran : '';

    var branding = (typeof getBrandingSettings === 'function') ? getBrandingSettings() : {};
    var namaSekolah = String(branding.namaSekolah || branding.headerSubtitle || 'SDIT Robbani').trim();
    var safeNamaSekolah = namaSekolah.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    var jabatanKepsek = /^kepala\b/i.test(namaSekolah) ? safeNamaSekolah : ('Kepala ' + safeNamaSekolah);
    var urlLogoDokumen = branding.logoDokumenUrl || 'https://lh3.googleusercontent.com/d/1jGtDm05O5l_GZ0iqKQ1JYJTef5GGraY0';
    var urlLogoWafa = branding.logoWafaUrl || 'https://lh3.googleusercontent.com/d/1dVXUFJPAsLKqM2ni8Tw1K-qKi1OKTWGi';
    var makeLogoCacheKey = function(prefix, rawUrl) {
      var s = String(rawUrl || '');
      var h = 0;
      for (var i = 0; i < s.length; i++) {
        h = ((h << 5) - h) + s.charCodeAt(i);
        h = h & h;
      }
      return prefix + '_' + Math.abs(h).toString(36) + '_' + s.length;
    };
    var logoRobbaniSrc = (urlLogoDokumen.indexOf('data:image/') === 0)
      ? urlLogoDokumen
      : ((typeof getLogoDataUriCached === 'function') ? getLogoDataUriCached(urlLogoDokumen, makeLogoCacheKey('LOGO_DOK_PDF', urlLogoDokumen)) : urlLogoDokumen);
    var logoWafaSrc = (urlLogoWafa.indexOf('data:image/') === 0)
      ? urlLogoWafa
      : ((typeof getLogoDataUriCached === 'function') ? getLogoDataUriCached(urlLogoWafa, makeLogoCacheKey('LOGO_WAFA_PDF', urlLogoWafa)) : urlLogoWafa);

    var escPdfBulanan = function(v) {
      return (typeof escapeHtmlPdfBackend_ === 'function') ? escapeHtmlPdfBackend_(v) : String(v === undefined || v === null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    };
    var tableRows = '';
    if (students.length === 0) {
      tableRows = '<tr><td colspan="9" style="text-align:center; padding:18px; color:#555;">Belum ada data capaian monitoring untuk bulan ini.</td></tr>';
    } else {
      students.forEach(function(s, idx) {
        var wBadge = isTargetReachedFast(s.wafaStatus) ? 'Mencapai' : 'Belum';
        var tBadge = isTargetReachedFast(s.tahfidzStatus) ? 'Mencapai' : 'Belum';
        tableRows += '<tr>' +
          '<td style="text-align:center; width:22px;">' + (idx + 1) + '</td>' +
          '<td style="font-weight:bold;">' + escPdfBulanan(s.namaSiswa) + '</td>' +
          '<td style="text-align:center; width:50px;">' + escPdfBulanan(s.namaKelas) + '</td>' +
          '<td>' + escPdfBulanan(s.namaGuru) + '</td>' +
          '<td style="text-align:center; width:60px;">' + escPdfBulanan(s.bulan) + '</td>' +
          '<td>' + escPdfBulanan(s.wafaCapaian) + '</td>' +
          '<td style="text-align:center; width:60px;">' + wBadge + '</td>' +
          '<td>' + escPdfBulanan(s.tahfidzCapaian) + '</td>' +
          '<td style="text-align:center; width:60px;">' + tBadge + '</td>' +
        '</tr>';
      });
    }

    var htmlDoc = '<!DOCTYPE html><html><head><meta charset="utf-8">' +
      '<style>' +
        '@page { size: 215mm 330mm portrait; margin: 10mm 12mm 12mm 12mm; }' +
        'body { font-family: "Helvetica Neue", Helvetica, Arial, sans-serif; font-size: 8pt; color: #111; margin: 0; padding: 0; }' +
        '.kop-table { width: 100%; border-collapse: collapse; border-bottom: 2pt solid #000; margin-bottom: 10px; padding-bottom: 6px; }' +
        '.kop-table td { border: none; padding: 0; }' +
        '.kop-center { text-align: center; vertical-align: middle; padding: 0 8px; }' +
        '.kop-center h2 { margin: 0; font-size: 13pt; text-transform: uppercase; font-weight: 900; letter-spacing: 0.5px; color: #000; }' +
        '.kop-center h3 { margin: 3px 0 0 0; font-size: 10pt; font-weight: 800; text-transform: uppercase; color: #111; }' +
        '.kop-center p { margin: 2px 0 0 0; font-size: 8pt; color: #444; font-weight: 500; }' +
        '.meta-table { width: auto; border-collapse: collapse; margin: 8px 0 10px 0; font-size: 8.5pt; }' +
        '.meta-table td { border: none; padding: 2px 4px 2px 0; }' +
        '.meta-label { font-weight: bold; width: 110px; color: #000; }' +
        '.meta-colon { font-weight: bold; width: 10px; text-align: center; color: #000; }' +
        '.meta-val { font-weight: bold; color: #000; text-transform: uppercase; }' +
        'table.data-table { width: 100%; border-collapse: collapse; margin-top: 4px; font-size: 7.5pt; }' +
        'table.data-table th, table.data-table td { border: 0.5pt solid #222; padding: 4.5px 5px; vertical-align: middle; }' +
        'table.data-table th { background-color: #f1f5f9; text-transform: uppercase; font-weight: bold; text-align: center; }' +
        '.sign-container { margin-top: 24px; display: flex; justify-content: space-between; page-break-inside: avoid; }' +
        '.sign-box { width: 200px; text-align: center; font-size: 8pt; }' +
      '</style>' +
      '</head><body>' +
      '<table class="kop-table">' +
        '<tr>' +
          '<td style="width: 75px; text-align: left; vertical-align: middle;">' +
            '<img src="' + logoRobbaniSrc + '" style="height: 54px; max-width: 75px; object-fit: contain;" alt="' + safeNamaSekolah + '">' +
          '</td>' +
          '<td class="kop-center">' +
            '<h2>' + safeNamaSekolah + '</h2>' +
            '<h3>REKAPITULASI CAPAIAN BULANAN SISWA</h3>' +
            '<p>Periode Bulan: ' + escPdfBulanan(bulan) + ' &bull; TP 2026/2027</p>' +
          '</td>' +
          '<td style="width: 75px; text-align: right; vertical-align: middle;">' +
            '<img src="' + logoWafaSrc + '" style="height: 50px; max-width: 75px; object-fit: contain;" alt="Wafa">' +
          '</td>' +
        '</tr>' +
      '</table>' +
      '<table class="meta-table">' +
        '<tr>' +
          '<td class="meta-label">PENGAJAR</td>' +
          '<td class="meta-colon">:</td>' +
          '<td class="meta-val">' + escPdfBulanan(displayTeacher) + '</td>' +
        '</tr>' +
        '<tr>' +
          '<td class="meta-label">KELAS</td>' +
          '<td class="meta-colon">:</td>' +
          '<td class="meta-val">' + escPdfBulanan(displayClass) + '</td>' +
        '</tr>' +
      '</table>' +
      '<table class="data-table">' +
        '<thead>' +
          '<tr>' +
            '<th style="width:22px;">No</th>' +
            '<th>Nama Siswa</th>' +
            '<th style="width:50px;">Kelas</th>' +
            '<th>Guru Pengajar</th>' +
            '<th style="width:60px;">Bulan</th>' +
            '<th>Capaian Wafa</th>' +
            '<th style="width:60px;">Status</th>' +
            '<th>Capaian Tahfidz</th>' +
            '<th style="width:60px;">Status</th>' +
          '</tr>' +
        '</thead>' +
        '<tbody>' + tableRows + '</tbody>' +
      '</table>' +
      buildPdfSignatureBlockHtmlBackend(kelas, settings, jabatanKepsek, 'Banjarbaru, ' + dNow) +
      '</body></html>';

    var blob = Utilities.newBlob(htmlDoc, 'text/html', 'rekap.html').getAs('application/pdf');
    var base64 = Utilities.base64Encode(blob.getBytes());
    var filename = 'Rekap_Bulanan_' + bulan + '_' + displayClass.replace(/[^a-zA-Z0-9]/g, '_') + '_F4.pdf';

    return { status: 'success', base64: base64, filename: filename };
  } catch (err) {
    Logger.log('Error generateStudentRecapPDFServer: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

function generateJenjangKelompokRecapPDFServer(bulan, guru, jenjangFilter, program, semester, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return auth.errorRes;
    if (auth.session.role === 'guru') {
      guru = auth.session.idGuru || auth.session.nama;
    }

    var targetBulan = bulan || 'Oktober';
    var targetGuru = guru || 'Semua';
    var targetJenjang = jenjangFilter || 'seluruh_siswa';
    var targetProgram = program || 'semua';
    var targetSemester = semester || 'ganjil';

    var dashRes = getDashboardData(targetBulan, targetGuru, targetJenjang, targetSemester);
    if (!dashRes || dashRes.status !== 'success') {
      return { status: 'error', message: (dashRes && dashRes.message) ? dashRes.message : 'Gagal memuat data rekapitulasi.' };
    }

    var jkData = dashRes.rekapJenjangKelompok || { wafa: { jenjangList: [], grandTotal: {} }, tahfidz: { jenjangList: [], grandTotal: {} } };
    var appSettings = (typeof getAppSettings === 'function') ? getAppSettings() : {};
    var branding = (typeof getBrandingSettings === 'function') ? getBrandingSettings() : {};
    var namaSekolah = String(branding.namaSekolah || 'SDIT ROBBANI BANJARBARU').trim();
    var logoRobbaniSrc = '';
    var logoWafaSrc = '';
    if (typeof getRaportPdfAssetSources === 'function') {
      var assets = getRaportPdfAssetSources({});
      logoRobbaniSrc = assets.logoRobbani || '';
      logoWafaSrc = assets.logoWafa || '';
    }

    var escPdfJk = function(v) {
      return (typeof escapeHtmlPdfBackend_ === 'function') ? escapeHtmlPdfBackend_(v) : String(v === undefined || v === null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    };
    var renderProgramTableHtml = function (title, progObj, isTahfidz) {
      var list = (progObj && progObj.jenjangList) ? progObj.jenjangList : [];
      var gt = (progObj && progObj.grandTotal) ? progObj.grandTotal : { jumlahSiswa: 0, jumlahMencapai: 0, persentase: '0%' };
      var headBg = isTahfidz ? '#0077C5' : '#72a32f';
      var subBg = isTahfidz ? '#eff6ff' : '#ecfdf5';
      var subBorder = isTahfidz ? '#bfdbfe' : '#a7f3d0';
      var sumBg = '#f8fafc';
      var rowsHtml = '';
      if (list.length === 0) {
        rowsHtml = '<tr><td colspan="4" style="text-align:center; padding:12px; color:#64748b;">Tidak ada data yang sesuai filter.</td></tr>';
      } else {
        list.forEach(function (jItem) {
          rowsHtml += '<tr style="background-color:' + subBg + ';">' +
            '<td colspan="4" style="font-weight:bold; color:#0f172a; padding:6px 8px; border:0.6pt solid #334155;">Target Bulanan Kelas ' + escPdfJk(jItem.roman) + ' : ' + escPdfJk(jItem.targetBulanan || '-') + '</td>' +
          '</tr>';
          rowsHtml += '<tr style="background-color:' + sumBg + '; font-weight:bold;">' +
            '<td style="padding:6px 8px; border:0.6pt solid #334155;">' + escPdfJk(jItem.ringkasanLabel) + '</td>' +
            '<td style="padding:6px 8px; text-align:center; border:0.6pt solid #334155;">' + escPdfJk(jItem.rentangKelompokText || '-') + '</td>' +
            '<td style="padding:6px 8px; text-align:center; border:0.6pt solid #334155;">' + (jItem.jumlahMencapai || 0) + '</td>' +
            '<td style="padding:6px 8px; text-align:center; border:0.6pt solid #334155;">' + escPdfJk(jItem.persentase || '0%') + '</td>' +
          '</tr>';
          (jItem.groups || []).forEach(function (g) {
            rowsHtml += '<tr>' +
              '<td style="padding:5px 8px 5px 14px; border:0.6pt solid #334155;">' + escPdfJk(g.label) + '</td>' +
              '<td style="padding:5px 8px; text-align:center; border:0.6pt solid #334155;">' + (g.jumlahSiswa || 0) + '</td>' +
              '<td style="padding:5px 8px; text-align:center; border:0.6pt solid #334155;">' + (g.jumlahMencapai || 0) + '</td>' +
              '<td style="padding:5px 8px; text-align:center; font-weight:bold; border:0.6pt solid #334155;">' + escPdfJk(g.persentase || '0%') + '</td>' +
            '</tr>';
          });
        });
        rowsHtml += '<tr style="background-color:' + subBg + '; font-weight:bold;">' +
          '<td style="padding:6px 8px; border:0.6pt solid #334155;">Total Keseluruhan</td>' +
          '<td style="padding:6px 8px; text-align:center; border:0.6pt solid #334155;">' + (gt.jumlahSiswa || 0) + ' Siswa</td>' +
          '<td style="padding:6px 8px; text-align:center; border:0.6pt solid #334155;">' + (gt.jumlahMencapai || 0) + '</td>' +
          '<td style="padding:6px 8px; text-align:center; border:0.6pt solid #334155;">' + escPdfJk(gt.persentase || '0%') + '</td>' +
        '</tr>';
      }

      return '<div style="margin-bottom: 16px;">' +
        '<div style="font-weight:bold; font-size:9.5pt; margin-bottom:6px; color:#0f172a;">' + escPdfJk(title) + '</div>' +
        '<table style="width:100%; border-collapse:collapse; font-size:8.5pt;">' +
          '<thead>' +
            '<tr style="background-color:' + headBg + '; color:#ffffff;">' +
              '<th style="padding:7px 8px; text-align:left; border:0.6pt solid #334155; width:40%;">Kelas / Kelompok Guru</th>' +
              '<th style="padding:7px 8px; text-align:center; border:0.6pt solid #334155; width:20%;">Jumlah Siswa per Kelompok</th>' +
              '<th style="padding:7px 8px; text-align:center; border:0.6pt solid #334155; width:24%;">Jumlah Siswa yang Mencapai Target (Orang)</th>' +
              '<th style="padding:7px 8px; text-align:center; border:0.6pt solid #334155; width:16%;">Persentase</th>' +
            '</tr>' +
          '</thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>';
    };

    var bodyTables = '';
    if (targetProgram === 'semua' || targetProgram === 'wafa') {
      bodyTables += renderProgramTableHtml('Tabel Capaian Al-Qur\'an (Wafa) Bulan ' + targetBulan, jkData.wafa, false);
    }
    if (targetProgram === 'semua' || targetProgram === 'tahfidz') {
      bodyTables += renderProgramTableHtml('Tabel Capaian Tahfidz Bulan ' + targetBulan, jkData.tahfidz, true);
    }

    var monthsIndo = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var nowDt = new Date();
    var dNowStr = nowDt.getDate() + ' ' + monthsIndo[nowDt.getMonth()] + ' ' + nowDt.getFullYear();
    var signBlockHtml = (typeof buildPdfSignatureBlockHtmlBackend === 'function')
      ? buildPdfSignatureBlockHtmlBackend('', appSettings, 'Kepala ' + escPdfJk(namaSekolah), 'Banjarbaru, ' + dNowStr)
      : '';

    var htmlDoc = '<!DOCTYPE html><html><head><meta charset="UTF-8">' +
      '<style>@page { size: 215mm 330mm; margin: 12mm 14mm; } body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; padding: 0; font-size: 9pt; }</style>' +
      '</head><body>' +
      '<table style="width:100%; border-collapse:collapse; border-bottom:2pt solid #0077C5; margin-bottom:10px; padding-bottom:6px;">' +
        '<tr>' +
          '<td style="width:72px; text-align:left; vertical-align:middle;">' + (logoRobbaniSrc ? '<img src="' + logoRobbaniSrc + '" style="height:50px; width:auto;">' : '') + '</td>' +
          '<td style="text-align:center; vertical-align:middle;">' +
            '<div style="font-size:12pt; font-weight:bold; text-transform:uppercase;">' + escPdfJk(namaSekolah) + '</div>' +
            '<div style="font-size:10.5pt; font-weight:bold; color:#005a96; margin-top:2px;">REKAPITULASI CAPAIAN PER JENJANG &amp; KELOMPOK GURU</div>' +
            '<div style="font-size:8.5pt; color:#475569; margin-top:2px;">Bulan: ' + escPdfJk(targetBulan) + ' &bull; Pengajar: ' + escPdfJk(targetGuru) + '</div>' +
          '</td>' +
          '<td style="width:72px; text-align:right; vertical-align:middle;">' + (logoWafaSrc ? '<img src="' + logoWafaSrc + '" style="height:46px; width:auto;">' : '') + '</td>' +
        '</tr>' +
      '</table>' +
      bodyTables +
      signBlockHtml +
      '</body></html>';

    var blob = Utilities.newBlob(htmlDoc, 'text/html', 'rekap_jenjang_kelompok.html').getAs('application/pdf');
    var base64 = Utilities.base64Encode(blob.getBytes());
    var filename = 'Rekap_Jenjang_Kelompok_' + targetBulan + '_F4.pdf';
    return { status: 'success', base64: base64, filename: filename };
  } catch (err) {
    Logger.log('Error generateJenjangKelompokRecapPDFServer: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}
