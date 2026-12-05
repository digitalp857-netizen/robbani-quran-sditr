/**
 * ============================================================================
 * SDIT ROBBANI BANJARBARU - SISTEM INTEGRASI MONITORING & JURNAL HARIAN
 * File: harian.gs (MODUL 3: SISTEM & OPERASIONAL HARIAN TERPADU)
 * Assistant: 🤖 ZettBOT 3.2 by Zettbos
 * Performance & Robustness Optimized:
 *   - Fast Dictionary Sheet Access
 *   - Flexible Teacher Identification (ID G-00x & Full Name Normalization)
 *   - Resilient Daily Dashboard, Presensi, Jurnal & Rekap Capaian
 * ============================================================================
 */

function findSheetFlexibleHarian(ss, candidates) {
  if (!ss) ss = SpreadsheetApp.getActiveSpreadsheet();
  for (var i = 0; i < candidates.length; i++) {
    var direct = ss.getSheetByName(candidates[i]);
    if (direct) return direct;
  }
  var allSheets = ss.getSheets();
  for (var j = 0; j < candidates.length; j++) {
    var cNorm = String(candidates[j]).toLowerCase().replace(/[^a-z0-9]/g, '');
    for (var k = 0; k < allSheets.length; k++) {
      if (allSheets[k].getName().toLowerCase().replace(/[^a-z0-9]/g, '') === cNorm) {
        return allSheets[k];
      }
    }
  }
  return null;
}

function normTeacherKeyHarian(str) {
  if (!str) return '';
  return String(str).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function getTeacherLookupMapHarian(ss) {
  var sheetGuru = findSheetFlexibleHarian(ss, ['Data_Guru', 'Data Guru', 'Data_guru', 'Guru']);
  var map = {};
  if (sheetGuru && sheetGuru.getLastRow() > 1) {
    var gData = sheetGuru.getRange(2, 1, sheetGuru.getLastRow() - 1, 2).getDisplayValues();
    for (var i = 0; i < gData.length; i++) {
      var gid = String(gData[i][0] || '').trim();
      var gnama = String(gData[i][1] || '').trim();
      if (gid && gnama) {
        map[normTeacherKeyHarian(gid)] = gid;
        map[normTeacherKeyHarian(gnama)] = gid;
      }
    }
  }
  return map;
}

function getStudentColIndicesHarian(sheetSiswa) {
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

function resolveTeacherIdHarian(str, lookupMap) {
  if (!str) return '';
  var raw = String(str).trim();
  var norm = normTeacherKeyHarian(raw);

  if (lookupMap && lookupMap[norm]) return lookupMap[norm];
  if (/^g\d+$/i.test(norm)) return 'G-' + norm.substring(1).toUpperCase();
  if (/^g-\d+$/i.test(raw)) return raw.toUpperCase();

  return raw;
}

function canonicalClassHarian(str) {
  if (!str) return '';
  var s = String(str).trim().toLowerCase();
  if (s === 'semua' || s.indexOf('semua') !== -1) return '';
  s = s.replace(/^kelas\s*/i, '');
  s = s.replace(/^k[-_\s]*/i, '');
  s = s.replace(/[^a-z0-9]/g, '');
  return s;
}

function extractJenjangDigitHarian(str) {
  var raw = String(str || '').trim();
  if (!raw) return '';
  var jm = raw.match(/^jenjang[_\s-]*([1-6])$/i);
  if (jm) return jm[1];
  var m = raw.match(/[1-6]/);
  return m ? m[0] : '';
}

function isClassOrJenjangMatchHarian(rowKelasRaw, filterKelasRaw) {
  var fRaw = String(filterKelasRaw || '').trim();
  if (!fRaw || /^semua/i.test(fRaw)) return true;
  var jm = fRaw.match(/^jenjang[_\s-]*([1-6])$/i);
  if (jm) {
    var rDigit = extractJenjangDigitHarian(rowKelasRaw);
    return Boolean(rDigit && rDigit === jm[1]);
  }
  var rCanon = canonicalClassHarian(rowKelasRaw);
  var fCanon = canonicalClassHarian(fRaw);
  if (!fCanon) return true;
  return rCanon === fCanon || String(rowKelasRaw || '').toLowerCase().indexOf(fCanon) !== -1;
}

function formatClassDisplayName(str) {
  if (!str) return '-';
  var s = String(str).trim();
  if (s.toLowerCase().indexOf('semua') !== -1) return 'Semua Kelas';
  var jm = s.match(/^jenjang[_\s-]*([1-6])$/i);
  if (jm) return 'Jenjang ' + jm[1];
  var compact = s.toLowerCase().replace(/^kelas\s*/i, '').replace(/^k[-_\s]*/i, '').replace(/[^a-z0-9]/g, '');
  var m = compact.match(/^([1-6])([a-z])?$/);
  if (m) {
    return m[2] ? ('Kelas ' + m[1] + ' ' + m[2].toUpperCase()) : ('Kelas ' + m[1]);
  }
  return /^kelas/i.test(s) ? s : ('Kelas ' + s);
}

function parseDateRobustHarian(str) {
  if (!str) return null;
  if (str instanceof Date) {
    return isNaN(str.getTime()) ? null : str;
  }
  var s = String(str).trim();
  if (!s) return null;

  if (s.indexOf('-') !== -1) {
    var parts = s.split('-');
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      } else {
        return new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
      }
    }
  }

  if (s.indexOf('/') !== -1) {
    var p = s.split('/');
    if (p.length === 3) {
      if (p[0].length === 4) {
        return new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
      } else {
        return new Date(parseInt(p[2], 10), parseInt(p[1], 10) - 1, parseInt(p[0], 10));
      }
    }
  }

  var nativeD = new Date(s);
  return isNaN(nativeD.getTime()) ? null : nativeD;
}

function isSameDateHarian(d1, d2) {
  if (!d1 || !d2) return false;
  var s1 = String(d1).trim();
  var s2 = String(d2).trim();
  if (s1 === s2) return true;
  var p1 = parseDateRobustHarian(s1);
  var p2 = parseDateRobustHarian(s2);
  if (p1 && p2) {
    return p1.getFullYear() === p2.getFullYear() &&
           p1.getMonth() === p2.getMonth() &&
           p1.getDate() === p2.getDate();
  }
  return false;
}

function parseAyatEndNumberHarian(str) {
  if (!str) return 1;
  var s = String(str).trim();
  var matches = s.match(/\d+/g);
  if (matches && matches.length > 0) {
    var lastNum = parseInt(matches[matches.length - 1], 10);
    return isNaN(lastNum) ? 1 : lastNum;
  }
  return 1;
}

function getSurahOrderIndexHarian(surahName, daftarSurah) {
  if (!surahName) return -1;
  var targetClean = (typeof normalizeSurahKeyBackend === 'function')
    ? normalizeSurahKeyBackend(surahName)
    : String(surahName).toLowerCase().replace(/['"`]/g, '').replace(/[^a-z0-9]/g, '');
  if (!targetClean) return -1;

  for (var i = 0; i < daftarSurah.length; i++) {
    var c = (typeof normalizeSurahKeyBackend === 'function')
      ? normalizeSurahKeyBackend(daftarSurah[i])
      : String(daftarSurah[i]).toLowerCase().replace(/['"`]/g, '').replace(/[^a-z0-9]/g, '');
    if (c === targetClean) return i;
  }

  for (var j = 0; j < daftarSurah.length; j++) {
    var c2 = (typeof normalizeSurahKeyBackend === 'function')
      ? normalizeSurahKeyBackend(daftarSurah[j])
      : String(daftarSurah[j]).toLowerCase().replace(/['"`]/g, '').replace(/[^a-z0-9]/g, '');
    if (c2 && (c2.indexOf(targetClean) !== -1 || targetClean.indexOf(c2) !== -1)) return j;
  }

  return -1;
}

/* ========================================================================== */
/* 1. DASHBOARD HARIAN & LOGIKA SIKLUS MURAJA'AH                             */
/* ========================================================================== */

function getDailyDashboardData(idGuru, idKelas, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return auth.errorRes;
    idGuru = resolveEffectiveGuruForSession_(idGuru, auth.session);

    var cacheVer = (typeof getAppCacheVersion === 'function') ? getAppCacheVersion() : '1';
    var cacheKey = 'DASH_H_' + cacheVer + '_' + String(idGuru || '').toLowerCase() + '_' + String(idKelas || '').toLowerCase();
    var cache = null;
    try {
      cache = CacheService.getScriptCache();
      var cachedJson = cache.get(cacheKey);
      if (cachedJson) {
        var parsedCache = JSON.parse(cachedJson);
        if (parsedCache && parsedCache.status === 'success' && (parsedCache.totalSiswa > 0 || parsedCache.todayJurnalCount > 0)) {
          return parsedCache;
        }
      }
    } catch (ce) {}

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var todayStr = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
    var todayDisplay = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'dd/MM/yyyy');

    var lookupMap = getTeacherLookupMapHarian(ss);
    var targetGuruResolved = (!idGuru || idGuru === 'Semua') ? '' : resolveTeacherIdHarian(idGuru, lookupMap);
    var targetKelasCanonical = (!idKelas || idKelas === 'Semua') ? '' : canonicalClassHarian(idKelas);

    var sheetSiswa = findSheetFlexibleHarian(ss, ['Data_Siswa', 'Data Siswa', 'Data_siswa', 'Siswa']);
    var siswaList = [];
    var siswaMap = {};

    if (sheetSiswa && sheetSiswa.getLastRow() > 1) {
      var sCols = getStudentColIndicesHarian(sheetSiswa);
      var maxColFetch = Math.max(sheetSiswa.getLastColumn(), 6);
      var siswaRaw = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, maxColFetch).getDisplayValues();
      for (var i = 0; i < siswaRaw.length; i++) {
        var sId = String(siswaRaw[i][sCols.id] || '').trim();
        var sNama = String(siswaRaw[i][sCols.nama] || '').trim();
        var sGuru = String(siswaRaw[i][sCols.guru] || '').trim();
        var sKelas = String(siswaRaw[i][sCols.kelas] || '').trim();

        var sGuruResolved = resolveTeacherIdHarian(sGuru, lookupMap);
        var sKelasCanonical = canonicalClassHarian(sKelas);

        var sNormG = normTeacherKeyHarian(sGuru);
        var tNormG = normTeacherKeyHarian(targetGuruResolved);
        var matchGuru = !targetGuruResolved || (sGuru && (sGuruResolved === targetGuruResolved ||
          (sNormG && tNormG && (sNormG.indexOf(tNormG) !== -1 || tNormG.indexOf(sNormG) !== -1))));

        var matchKelas = isClassOrJenjangMatchHarian(sKelas, idKelas);

        if (matchGuru && matchKelas && sNama) {
          var dispHarianNama = (typeof formatStudentNameTitleCaseBackend === 'function') ? formatStudentNameTitleCaseBackend(sNama) : sNama;
          var item = { id: sId, nama: dispHarianNama, kelas: sKelas, guru: sGuruResolved };
          siswaList.push(item);
          siswaMap[sId] = item;
        }
      }
    }

    var daftarSurah = (typeof getDaftarSurah === 'function') ? getDaftarSurah() : [
      'Al-Fatihah', 'An-Naas', 'Al-Falaq', 'Al-Ikhlas', 'Al-Lahab', 'An-Nashr',
      'Al-Kafirun', 'Al-Kautsar', 'Al-Ma\'un', 'Quraisy', 'Al-Fil', 'Al-Humazah',
      'Al-\'Ashr', 'At-Takatsur', 'Al-Qari\'ah', 'Al-\'Adiyat', 'Az-Zalzalah',
      'Al-Bayyinah', 'Al-Qadr', 'Al-\'Alaq', 'At-Tin', 'Al-Insyirah', 'Adh-Dhuha',
      'Al-Lail', 'Asy-Syams', 'Al-Balad', 'Al-Fajr', 'Al-Ghasyiyah', 'Al-A\'la',
      'Ath-Thariq', 'Al-Buruj', 'Al-Insyiqaq', 'Al-Muthaffifin', 'Al-Infithar',
      'At-Takwir', '\'Abasa', 'An-Nazi\'at', 'An-Naba\''
    ];

    var sheetJurnal = findSheetFlexibleHarian(ss, ['Jurnal', 'Data_Jurnal', 'Jurnal_Mengajar']);
    var todayJurnalCount = 0;
    var lastMurajaah = 'Al-Fatihah';
    var prevMurajaah = '-';
    var isKhatam = false;

    if (sheetJurnal && sheetJurnal.getLastRow() > 1) {
      var lastCol = Math.max(sheetJurnal.getLastColumn(), 14);
      var jHeaders = sheetJurnal.getRange(1, 1, 1, lastCol).getDisplayValues()[0];

      var colTanggal = 1, colKelas = 3, colMurajaah = 5, colGuru = 13;
      for (var h = 0; h < jHeaders.length; h++) {
        var hNorm = normTeacherKeyHarian(jHeaders[h]);
        if (hNorm === 'tanggal') colTanggal = h;
        else if (hNorm === 'kelas') colKelas = h;
        else if (hNorm.indexOf('murajaah') !== -1) colMurajaah = h;
        else if (hNorm.indexOf('guru') !== -1 || hNorm.indexOf('idguru') !== -1) colGuru = h;
      }

      var jData = sheetJurnal.getRange(2, 1, sheetJurnal.getLastRow() - 1, lastCol).getDisplayValues();
      var matchingJournals = [];

      for (var j = 0; j < jData.length; j++) {
        var jRow = jData[j];
        var jTgl = String(jRow[colTanggal] || '').trim();
        var jGuruVal = String(jRow[colGuru] || '').trim();
        var jGuruResolved = resolveTeacherIdHarian(jGuruVal, lookupMap);
        var jSurah = String(jRow[colMurajaah] || '').trim();

        var matchK = isClassOrJenjangMatchHarian(jRow[colKelas], idKelas);
        var matchG = !targetGuruResolved || jGuruResolved === targetGuruResolved || !jGuruVal;

        if (matchK && matchG) {
          if (isSameDateHarian(jTgl, todayStr) || isSameDateHarian(jTgl, todayDisplay)) {
            todayJurnalCount++;
          }

          if (jSurah && jSurah !== '-') {
            matchingJournals.push({
              tanggal: jTgl,
              murajaah: jSurah,
              isToday: isSameDateHarian(jTgl, todayStr) || isSameDateHarian(jTgl, todayDisplay)
            });
          }
        }
      }

      if (matchingJournals.length > 0) {
        var newestEntry = matchingJournals[matchingJournals.length - 1];

        if (newestEntry.isToday) {
          var rawSurahToday = newestEntry.murajaah;
          var partsToday = rawSurahToday.split(',');
          lastMurajaah = partsToday[partsToday.length - 1].trim();

          if (matchingJournals.length > 1) {
            var rawPrev = matchingJournals[matchingJournals.length - 2].murajaah;
            var partsPrev = rawPrev.split(',');
            prevMurajaah = partsPrev[partsPrev.length - 1].trim();
          } else {
            prevMurajaah = '-';
          }
        } else {
          var rawSurahPast = newestEntry.murajaah;
          var partsPast = rawSurahPast.split(',');
          prevMurajaah = partsPast[partsPast.length - 1].trim();

          var idx = getSurahOrderIndexHarian(prevMurajaah, daftarSurah);
          if (idx !== -1) {
            var nextIdx = idx + 1;
            if (nextIdx >= daftarSurah.length) {
              nextIdx = 0;
              isKhatam = true;
            }
            lastMurajaah = daftarSurah[nextIdx];
          } else {
            lastMurajaah = daftarSurah[0];
          }
        }
      }
    }

    var sheetCapaian = findSheetFlexibleHarian(ss, ['Capaian', 'Data_Capaian', 'Capaian_Siswa']);
    var latestCapaianMap = {};

    if (sheetCapaian && sheetCapaian.getLastRow() > 1) {
      var cLastCol = Math.max(sheetCapaian.getLastColumn(), 12);
      var cHeaders = sheetCapaian.getRange(1, 1, 1, cLastCol).getDisplayValues()[0];

      var colCapaianSiswa = 2, colWJ = 3, colWH = 4, colTJ = 5, colTS = 6, colTA = 7, colCatatan = 8, colNW = 9, colNT = 10;
      for (var ch = 0; ch < cHeaders.length; ch++) {
        var chNorm = normTeacherKeyHarian(cHeaders[ch]);
        if (chNorm === 'idsiswa' || chNorm === 'siswa') colCapaianSiswa = ch;
        else if (chNorm === 'wafajilid' || (chNorm.indexOf('wafa') !== -1 && chNorm.indexOf('jilid') !== -1)) colWJ = ch;
        else if (chNorm === 'wafahalaman' || (chNorm.indexOf('wafa') !== -1 && chNorm.indexOf('hal') !== -1)) colWH = ch;
        else if (chNorm === 'tahfidzjuz' || (chNorm.indexOf('tahfidz') !== -1 && chNorm.indexOf('juz') !== -1)) colTJ = ch;
        else if (chNorm === 'tahfidzsurah' || (chNorm.indexOf('tahfidz') !== -1 && chNorm.indexOf('surah') !== -1)) colTS = ch;
        else if (chNorm === 'tahfidzayat' || (chNorm.indexOf('tahfidz') !== -1 && chNorm.indexOf('ayat') !== -1)) colTA = ch;
        else if (chNorm === 'catatan' || chNorm === 'keterangan') colCatatan = ch;
        else if (chNorm.indexOf('nilaiwafa') !== -1) colNW = ch;
        else if (chNorm.indexOf('nilaitahfidz') !== -1) colNT = ch;
      }

      var cData = sheetCapaian.getRange(2, 1, sheetCapaian.getLastRow() - 1, cLastCol).getDisplayValues();
      for (var c = 0; c < cData.length; c++) {
        var cIdSiswa = String(cData[c][colCapaianSiswa] || '').trim();
        if (siswaMap[cIdSiswa]) {
          if (!latestCapaianMap[cIdSiswa]) {
            latestCapaianMap[cIdSiswa] = {
              wafaJilid: '',
              wafaHalaman: '',
              wafaCatatan: '',
              tahfidzJuz: '',
              tahfidzSurah: '',
              tahfidzAyat: '',
              nilaiWafa: '',
              nilaiTahfidz: ''
            };
          }

          var rowWJ = String(cData[c][colWJ] || '').trim();
          var rowWH = String(cData[c][colWH] || '').trim();
          var rowTJ = String(cData[c][colTJ] || '').trim();
          var rowTS = String(cData[c][colTS] || '').trim();
          var rowTA = String(cData[c][colTA] || '').trim();
          var rowCat = String(cData[c][colCatatan] || '').trim();

          if (rowWJ && rowWJ !== '-') {
            latestCapaianMap[cIdSiswa].wafaJilid = rowWJ;
            latestCapaianMap[cIdSiswa].wafaHalaman = rowWH;
            latestCapaianMap[cIdSiswa].wafaCatatan = rowCat;
            latestCapaianMap[cIdSiswa].nilaiWafa = cData[c][colNW];
          }

          if (rowTS && rowTS !== '-') {
            latestCapaianMap[cIdSiswa].tahfidzJuz = rowTJ;
            latestCapaianMap[cIdSiswa].tahfidzSurah = rowTS;
            latestCapaianMap[cIdSiswa].tahfidzAyat = rowTA;
            latestCapaianMap[cIdSiswa].nilaiTahfidz = cData[c][colNT];
          }
        }
      }
    }

    var wafaLevelWeights = {
      'wafa 1': 1000, 'jilid 1': 1000,
      'wafa 2': 2000, 'jilid 2': 2000,
      'wafa 3': 3000, 'jilid 3': 3000,
      'wafa 4': 4000, 'jilid 4': 4000,
      'wafa 5': 5000, 'jilid 5': 5000,
      "al-qur'an": 6000, 'alquran': 6000, 'al-quran': 6000,
      "al-qur'an/tajwid": 7000, 'tajwid': 7000,
      "al-qur'an/gharib": 8000, "al-qur'an/ghorib": 8000, 'gharib': 8000, 'ghorib': 8000
    };

    var wafaRanking = [];
    var tahfidzRanking = [];

    siswaList.forEach(function (s) {
      var cap = latestCapaianMap[s.id] || {};

      var wJilidClean = String(cap.wafaJilid || 'Wafa 1').toLowerCase().trim();
      var wHalNum = parseAyatEndNumberHarian(cap.wafaHalaman);
      var isWafaDrill = /\bdrill\b/i.test(String(cap.wafaHalaman || '')) || /\bdrill\b/i.test(String(cap.wafaCatatan || ''));
      var drillBonus = isWafaDrill ? 500 : 0;
      var wMode = (typeof getWafaInputModeBackend === 'function') ? getWafaInputModeBackend(cap.wafaJilid) : 'halaman';
      var surah114Bonus = (wMode === 'ayat' && typeof getSurahIndex114Backend === 'function')
        ? (getSurahIndex114Backend(cap.wafaHalaman) * 1000)
        : 0;
      var materiBonus = (wMode === 'materi' && typeof getWafaMateriIndexBackend === 'function')
        ? (getWafaMateriIndexBackend(cap.wafaJilid, cap.wafaHalaman) * 10)
        : 0;
      var wScore = (wafaLevelWeights[wJilidClean] || 1000) + drillBonus + (wMode === 'ayat' ? (surah114Bonus + Math.min(999, wHalNum)) : (wMode === 'materi' ? materiBonus : wHalNum));

      var wHalDisplay = cap.wafaHalaman || (wMode === 'halaman' ? '1' : '');
      if (wMode === 'halaman' && isWafaDrill && !/drill/i.test(wHalDisplay)) {
        wHalDisplay += ' (Drill)';
      }

      var wDispRank = 'Wafa 1 Hal. 1';
      if (cap.wafaJilid) {
        if (wMode === 'materi' && typeof formatWafaMateriRankingDisplayBackend === 'function') {
          wDispRank = formatWafaMateriRankingDisplayBackend(cap.wafaJilid, wHalDisplay);
        } else if (typeof formatWafaDisplayBackend === 'function') {
          wDispRank = formatWafaDisplayBackend(cap.wafaJilid, wHalDisplay);
        } else {
          wDispRank = cap.wafaJilid + ' Hal. ' + wHalDisplay;
        }
      }

      wafaRanking.push({
        id: s.id,
        nama: s.nama,
        kelas: s.kelas,
        score: wScore,
        display: wDispRank
      });

      var tSurahClean = String(cap.tahfidzSurah || '').trim();
      var tAyatNum = parseAyatEndNumberHarian(cap.tahfidzAyat);
      var juzOrderList = (typeof MASTER_QURAN_JUZ_ORDER !== 'undefined') ? MASTER_QURAN_JUZ_ORDER : ['Juz 30', 'Juz 29', 'Juz 28', 'Juz 27', 'Juz 26'];
      var juzMapRef = (typeof MASTER_QURAN_30_JUZ_MAP !== 'undefined') ? MASTER_QURAN_30_JUZ_MAP : { 'Juz 30': daftarSurah };
      var resolvedJuz = String(cap.tahfidzJuz || '').trim();
      if (!resolvedJuz && tSurahClean && tSurahClean !== '-' && typeof findJuzForSurahBackend === 'function') {
        resolvedJuz = findJuzForSurahBackend(tSurahClean);
      }
      var juzMatch = resolvedJuz.match(/\d+/);
      var juzRankIdx = -1;
      if (juzMatch) {
        var jKey = 'Juz ' + parseInt(juzMatch[0], 10);
        juzRankIdx = juzOrderList.indexOf(jKey);
      }
      if (juzRankIdx === -1) juzRankIdx = 0;
      var juzList = juzMapRef[juzOrderList[juzRankIdx]] || daftarSurah;
      var surahOrder = getSurahOrderIndexHarian(tSurahClean, juzList);
      if (surahOrder === -1) {
        surahOrder = getSurahOrderIndexHarian(tSurahClean, daftarSurah);
      }

      var tScore = 0;
      if (tSurahClean && tSurahClean !== '-') {
        tScore = (juzRankIdx * 100000) + ((surahOrder === -1 ? 0 : surahOrder + 1) * 1000) + Math.min(999, tAyatNum);
      }

      tahfidzRanking.push({
        id: s.id,
        nama: s.nama,
        kelas: s.kelas,
        score: tScore,
        display: (cap.tahfidzSurah && cap.tahfidzSurah !== '-' ? cap.tahfidzSurah + (cap.tahfidzAyat ? ' (' + cap.tahfidzAyat + ')' : '') : 'Belum Setor')
      });
    });

    wafaRanking.sort(function (a, b) { return b.score - a.score; });
    tahfidzRanking.sort(function (a, b) { return b.score - a.score; });

    var result = {
      status: 'success',
      murajaahHariIni: lastMurajaah,
      murajaahSebelumnya: prevMurajaah,
      isKhatamSiklus: isKhatam,
      totalSiswa: siswaList.length,
      todayJurnalCount: todayJurnalCount,
      wafaRanking: wafaRanking,
      tahfidzRanking: tahfidzRanking
    };

    try {
      if (cache && (result.totalSiswa > 0 || result.todayJurnalCount > 0)) {
        var strToCache = JSON.stringify(result);
        if (strToCache.length < 95000) {
          cache.put(cacheKey, strToCache, 300); // 5 menit
        }
      }
    } catch (ePut) {}

    return result;
  } catch (err) {
    Logger.log('Error getDailyDashboardData: ' + err.toString());
    return { status: 'error', message: err.toString(), murajaahHariIni: 'Al-Fatihah', murajaahSebelumnya: '-', totalSiswa: 0, todayJurnalCount: 0, wafaRanking: [], tahfidzRanking: [] };
  }
}

/* ========================================================================== */
/* 2. PRESENSI SISWA HARIAN                                                  */
/* ========================================================================== */

function getSiswaTidakHadir(kelas, tanggal, idGuru, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { data: [], counts: { total: 0, hadir: 0, sakit: 0, izin: 0, alpa: 0 } });
    idGuru = resolveEffectiveGuruForSession_(idGuru, auth.session);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetPresensi = findSheetFlexibleHarian(ss, ['Presensi', 'Data_Presensi', 'Presensi_Siswa']);
    var sheetSiswa = findSheetFlexibleHarian(ss, ['Data_Siswa', 'Data Siswa', 'Data_siswa', 'Siswa']);

    var lookupMap = getTeacherLookupMapHarian(ss);
    var targetKelas = canonicalClassHarian(kelas);
    var targetDate = String(tanggal || Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd')).trim();
    var targetGuruResolved = (!idGuru || idGuru === 'Semua') ? '' : resolveTeacherIdHarian(idGuru, lookupMap);

    var siswaMap = {};
    var totalSiswaKelas = 0;

    if (sheetSiswa && sheetSiswa.getLastRow() > 1) {
      var sCols = getStudentColIndicesHarian(sheetSiswa);
      var maxColFetch = Math.max(sheetSiswa.getLastColumn(), 6);
      var sData = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, maxColFetch).getDisplayValues();
      for (var i = 0; i < sData.length; i++) {
        var sId = String(sData[i][sCols.id] || '').trim();
        var sNama = String(sData[i][sCols.nama] || '').trim();
        var sGuru = String(sData[i][sCols.guru] || '').trim();
        var sKelas = String(sData[i][sCols.kelas] || '').trim();

        var matchKelas = isClassOrJenjangMatchHarian(sKelas, kelas);
        var sGuruResolved = resolveTeacherIdHarian(sGuru, lookupMap);
        var sNormG = normTeacherKeyHarian(sGuru);
        var tNormG = normTeacherKeyHarian(targetGuruResolved);
        var matchGuru = !targetGuruResolved || (sGuru && (sGuruResolved === targetGuruResolved ||
          (sNormG && tNormG && (sNormG.indexOf(tNormG) !== -1 || tNormG.indexOf(sNormG) !== -1))));

        if (matchKelas && matchGuru && sNama) {
          siswaMap[sId] = (typeof formatStudentNameTitleCaseBackend === 'function') ? formatStudentNameTitleCaseBackend(sNama) : sNama;
          totalSiswaKelas++;
        }
      }
    }

    var absenList = [];
    var countHadir = 0;
    var countSakit = 0;
    var countIzin = 0;
    var countAlpa = 0;

    if (sheetPresensi && sheetPresensi.getLastRow() > 1) {
      var pData = sheetPresensi.getRange(2, 1, sheetPresensi.getLastRow() - 1, 7).getDisplayValues();
      for (var p = 0; p < pData.length; p++) {
        var row = pData[p];
        var rTgl = String(row[1] || '').trim();
        var rSiswaId = String(row[2] || '').trim();
        var rStatus = String(row[3] || 'Hadir').trim();
        var rKet = String(row[4] || '').trim();
        var rKelas = canonicalClassHarian(row[6]);

        if (isSameDateHarian(rTgl, targetDate) && (!kelas || isClassOrJenjangMatchHarian(row[6], kelas) || !row[6]) && siswaMap[rSiswaId]) {
          if (rStatus === 'Hadir') {
            countHadir++;
          } else {
            if (rStatus === 'Sakit') countSakit++;
            else if (rStatus === 'Izin') countIzin++;
            else if (rStatus === 'Alpa') countAlpa++;

            absenList.push({
              idSiswa: rSiswaId,
              namaSiswa: siswaMap[rSiswaId] || rSiswaId,
              status: rStatus,
              keterangan: rKet
            });
          }
        }
      }
    }

    var summaryParts = [];
    if (countSakit > 0) summaryParts.push('Sakit: ' + countSakit);
    if (countIzin > 0) summaryParts.push('Izin: ' + countIzin);
    if (countAlpa > 0) summaryParts.push('Alpa: ' + countAlpa);

    var summaryText = summaryParts.length > 0 ? summaryParts.join(', ') : 'Semua Hadir';
    var fullSummary = 'Total: ' + totalSiswaKelas + ' Siswa | Hadir: ' + countHadir + (summaryParts.length > 0 ? ' (' + summaryText + ')' : '');
    var statText = 'Hadir: ' + countHadir + ' | Sakit: ' + countSakit + ' | Izin: ' + countIzin + ' | Alpa: ' + countAlpa;

    return {
      status: 'success',
      data: absenList,
      summaryText: summaryText,
      fullSummary: fullSummary,
      statText: statText,
      counts: { total: totalSiswaKelas, hadir: countHadir, sakit: countSakit, izin: countIzin, alpa: countAlpa }
    };
  } catch (err) {
    Logger.log('Error getSiswaTidakHadir: ' + err.toString());
    return { status: 'error', message: err.toString(), data: [], counts: { total: 0, hadir: 0, sakit: 0, izin: 0, alpa: 0 } };
  }
}

function savePresensiBatch(payloadList, idGuru, kelas, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return auth.errorRes;
    idGuru = resolveEffectiveGuruForSession_(idGuru, auth.session);

    if (!payloadList || payloadList.length === 0) {
      return { status: 'error', message: 'Data presensi kosong.' };
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan presensi siswa. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = findSheetFlexibleHarian(ss, ['Presensi', 'Data_Presensi', 'Presensi_Siswa']);
      if (!sheet) {
        sheet = ss.insertSheet('Presensi');
        sheet.getRange(1, 1, 1, 7).setValues([['ID_Presensi', 'Tanggal', 'ID_Siswa', 'Status', 'Keterangan', 'ID_Guru', 'Kelas']]);
      }

      var targetDate = String(payloadList[0].tanggal).trim();
      var lookupMap = getTeacherLookupMapHarian(ss);
      var guruResolved = resolveTeacherIdHarian(idGuru, lookupMap);

      var lastRow = sheet.getLastRow();
      var existingRows = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, 7).getDisplayValues() : [];

      var rowMap = {};
      for (var i = 0; i < existingRows.length; i++) {
        var rTgl = String(existingRows[i][1] || '').trim();
        var rIdSiswa = String(existingRows[i][2] || '').trim();
        if (isSameDateHarian(rTgl, targetDate)) {
          rowMap[rIdSiswa] = i + 2;
        }
      }

      var toInsert = [];

      payloadList.forEach(function (item) {
        var sId = String(item.idSiswa).trim();
        var status = String(item.status || 'Hadir').trim();
        var ket = String(item.keterangan || '').trim();
        var rowGuru = resolveTeacherIdHarian(item.idGuru || guruResolved, lookupMap);

        if (rowMap[sId]) {
          sheet.getRange(rowMap[sId], 4, 1, 4).setValues([[status, ket, rowGuru, kelas]]);
        } else {
          var newId = ('ATT-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd') + '-' + Math.floor(1000 + Math.random() * 9000));
          toInsert.push([newId, targetDate, sId, status, ket, rowGuru, kelas]);
        }
      });

      if (toInsert.length > 0) {
        sheet.getRange(sheet.getLastRow() + 1, 1, toInsert.length, 7).setValues(toInsert);
      }

      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return { status: 'success', message: 'Presensi ' + payloadList.length + ' siswa berhasil disimpan!' };
    });
  } catch (err) {
    Logger.log('Error savePresensiBatch: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

/* ========================================================================== */
/* 3. JURNAL MENGAJAR HARIAN                                                 */
/* ========================================================================== */

function getLastJurnalByKelas(kelas, idGuru, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return auth.errorRes;
    idGuru = resolveEffectiveGuruForSession_(idGuru, auth.session);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = findSheetFlexibleHarian(ss, ['Jurnal', 'Data_Jurnal', 'Jurnal_Mengajar']);
    if (!sheet || sheet.getLastRow() <= 1) {
      return { status: 'success', data: null };
    }

    var lookupMap = getTeacherLookupMapHarian(ss);
    var targetKelas = canonicalClassHarian(kelas);
    var targetGuruResolved = (!idGuru || idGuru === 'Semua') ? '' : resolveTeacherIdHarian(idGuru, lookupMap);
    var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 14).getDisplayValues();

    for (var i = data.length - 1; i >= 0; i--) {
      var row = data[i];
      var rGuru = String(row[13] || '').trim();
      var rGuruResolved = resolveTeacherIdHarian(rGuru, lookupMap);

      if (isClassOrJenjangMatchHarian(row[3], kelas) && (!targetGuruResolved || rGuruResolved === targetGuruResolved)) {
        return {
          status: 'success',
          data: {
            tanggal: row[1],
            jam: row[4],
            murajaah: row[5],
            wafaJilid: row[6],
            wafaHalaman: row[7],
            tahfidzJuz: row[8],
            tahfidzSurah: row[9],
            tahfidzAyat: row[10]
          }
        };
      }
    }

    return { status: 'success', data: null };
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

function saveJurnal(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload || !payload.tanggal || !payload.kelas) {
      return { status: 'error', message: 'Tanggal dan kelas wajib diisi.' };
    }
    if (auth.session.role === 'guru') {
      payload.idGuru = resolveEffectiveGuruForSession_(payload.idGuru, auth.session);
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan jurnal mengajar. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = findSheetFlexibleHarian(ss, ['Jurnal', 'Data_Jurnal', 'Jurnal_Mengajar']);
      if (!sheet) {
        sheet = ss.insertSheet('Jurnal');
        sheet.getRange(1, 1, 1, 14).setValues([[
          'ID_Jurnal', 'Tanggal', 'ID_Jadwal', 'Kelas', 'Jam_Ngajar', 'Surah_Murajaah',
          'Wafa_Jilid', 'Wafa_Halaman', 'Tahfidz_Juz', 'Tahfidz_Surah', 'Tahfidz_Ayat',
          'Siswa_Absen', 'Catatan', 'ID_Guru'
        ]]);
      }

      var lookupMap = getTeacherLookupMapHarian(ss);
      var guruResolved = resolveTeacherIdHarian(payload.idGuru, lookupMap);
      var newId = ('JUR-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMddHHmmss') + '-' + Math.floor(1000 + Math.random() * 9000));
      var surahStr = Array.isArray(payload.surahMurajaah) ? payload.surahMurajaah.join(', ') : String(payload.surahMurajaah || '');

      var newRow = [
        newId,
        String(payload.tanggal).trim(),
        payload.idJadwal || '-',
        String(payload.kelas).trim(),
        String(payload.jamNgajar || '').trim(),
        surahStr,
        String(payload.wafaJilid || '').trim(),
        String(payload.wafaHalaman || '').trim(),
        String(payload.tahfidzJuz || 'Juz 30').trim(),
        String(payload.tahfidzSurah || '').trim(),
        String(payload.tahfidzAyat || '').trim(),
        String(payload.siswaAbsen || '-').trim(),
        String(payload.catatan || '').trim(),
        guruResolved
      ];

      sheet.appendRow(newRow);
      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();

      return { status: 'success', message: 'Jurnal mengajar berhasil disimpan!', id: newId };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

function updateJurnal(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload || !payload.id) {
      return { status: 'error', message: 'ID Jurnal tidak valid untuk pembaruan.' };
    }
    if (auth.session.role === 'guru') {
      payload.idGuru = resolveEffectiveGuruForSession_(payload.idGuru, auth.session);
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk memperbarui jurnal mengajar. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = findSheetFlexibleHarian(ss, ['Jurnal', 'Data_Jurnal', 'Jurnal_Mengajar']);
      if (!sheet || sheet.getLastRow() <= 1) {
        return { status: 'error', message: 'Tabel Jurnal kosong.' };
      }

      var lookupMap = getTeacherLookupMapHarian(ss);
      var lastCol = Math.max(sheet.getLastColumn(), 14);
      var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, lastCol).getDisplayValues();
      var targetId = String(payload.id).trim().toLowerCase();
      var rowIndex = -1;

      for (var i = 0; i < data.length; i++) {
        if (String(data[i][0] || '').trim().toLowerCase() === targetId) {
          rowIndex = i + 2;
          break;
        }
      }

      if (rowIndex === -1) {
        return { status: 'error', message: 'Data jurnal tidak ditemukan.' };
      }

      if (auth.session.role === 'guru') {
        var rowGuruResolved = resolveTeacherIdHarian(data[rowIndex - 2][13], lookupMap);
        var sesGuruResolved = resolveTeacherIdHarian(auth.session.idGuru || auth.session.nama, lookupMap);
        if (rowGuruResolved && sesGuruResolved && rowGuruResolved !== sesGuruResolved) {
          return { status: 'error', forbidden: true, message: 'Akses ditolak: Anda tidak berhak mengubah jurnal guru lain.' };
        }
      }

      var surahStr = Array.isArray(payload.surahMurajaah) ? payload.surahMurajaah.join(', ') : String(payload.surahMurajaah || '');
      var guruResolved = resolveTeacherIdHarian(payload.idGuru, lookupMap);

      var updateData = [
        String(payload.tanggal).trim(),
        payload.idJadwal || '-',
        String(payload.kelas).trim(),
        String(payload.jamNgajar || '').trim(),
        surahStr,
        String(payload.wafaJilid || '').trim(),
        String(payload.wafaHalaman || '').trim(),
        String(payload.tahfidzJuz || 'Juz 30').trim(),
        String(payload.tahfidzSurah || '').trim(),
        String(payload.tahfidzAyat || '').trim(),
        String(payload.siswaAbsen || '-').trim(),
        String(payload.catatan || '').trim(),
        guruResolved
      ];

      sheet.getRange(rowIndex, 2, 1, updateData.length).setValues([updateData]);
      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();

      return { status: 'success', message: 'Jurnal mengajar berhasil diperbarui!' };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

function getJurnalPagination(page, limit, filterKelas, filterTanggal, idGuru, filterTanggalSelesai, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { data: [], total: 0 });
    idGuru = resolveEffectiveGuruForSession_(idGuru, auth.session);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = findSheetFlexibleHarian(ss, ['Jurnal', 'Data_Jurnal', 'Jurnal_Mengajar']);
    if (!sheet || sheet.getLastRow() <= 1) {
      return { status: 'success', data: [], total: 0 };
    }

    var jLast = sheet.getLastRow();
    var p = parseInt(page, 10) || 1;
    var l = parseInt(limit, 10) || 15;
    var cacheVer = (typeof getAppCacheVersion === 'function') ? getAppCacheVersion() : '1';
    var cacheKey = (typeof buildSafeCacheKey_ === 'function')
      ? buildSafeCacheKey_('JURNAL_P_', [cacheVer, jLast, p, l, filterKelas, filterTanggal, idGuru, filterTanggalSelesai])
      : ('JURNAL_P_' + cacheVer + '_' + jLast + '_' + p + '_' + l + '_' + filterKelas);

    if (typeof cacheGetChunked_ === 'function') {
      var cachedJ = cacheGetChunked_(cacheKey);
      if (cachedJ && cachedJ.status === 'success') {
        return cachedJ;
      }
    }

    var lastCol = Math.max(sheet.getLastColumn(), 14);
    var headers = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0];

    var colId = 0, colTanggal = 1, colKelas = 3, colJam = 4, colMurajaah = 5;
    var colWafaJilid = 6, colWafaHal = 7, colTahfidzJuz = 8, colTahfidzSurah = 9;
    var colTahfidzAyat = 10, colAbsen = 11, colCatatan = 12, colGuru = 13;

    for (var h = 0; h < headers.length; h++) {
      var hNorm = normTeacherKeyHarian(headers[h]);
      if (hNorm === 'idjurnal' || hNorm === 'id') colId = h;
      else if (hNorm === 'tanggal') colTanggal = h;
      else if (hNorm === 'kelas') colKelas = h;
      else if (hNorm.indexOf('jam') !== -1) colJam = h;
      else if (hNorm.indexOf('murajaah') !== -1) colMurajaah = h;
      else if (hNorm.indexOf('wafajilid') !== -1 || (hNorm.indexOf('wafa') !== -1 && hNorm.indexOf('jilid') !== -1)) colWafaJilid = h;
      else if (hNorm.indexOf('wafahalaman') !== -1 || (hNorm.indexOf('wafa') !== -1 && hNorm.indexOf('hal') !== -1)) colWafaHal = h;
      else if (hNorm.indexOf('tahfidzjuz') !== -1 || (hNorm.indexOf('tahfidz') !== -1 && hNorm.indexOf('juz') !== -1)) colTahfidzJuz = h;
      else if (hNorm.indexOf('tahfidzsurah') !== -1 || (hNorm.indexOf('tahfidz') !== -1 && hNorm.indexOf('surah') !== -1)) colTahfidzSurah = h;
      else if (hNorm.indexOf('tahfidzayat') !== -1 || (hNorm.indexOf('tahfidz') !== -1 && hNorm.indexOf('ayat') !== -1)) colTahfidzAyat = h;
      else if (hNorm.indexOf('absen') !== -1 || hNorm.indexOf('siswaabsen') !== -1) colAbsen = h;
      else if (hNorm.indexOf('catatan') !== -1) colCatatan = h;
      else if (hNorm.indexOf('guru') !== -1 || hNorm.indexOf('idguru') !== -1) colGuru = h;
    }

    var lookupMap = getTeacherLookupMapHarian(ss);
    var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, lastCol).getDisplayValues();
    var targetKelas = canonicalClassHarian(filterKelas);
    var targetGuruResolved = (!idGuru || idGuru === 'Semua') ? '' : resolveTeacherIdHarian(idGuru, lookupMap);

    var filtered = [];

    for (var i = data.length - 1; i >= 0; i--) {
      var row = data[i];
      var rDate = String(row[colTanggal] || '').trim();
      var rGuru = String(row[colGuru] || '').trim();
      var rGuruResolved = resolveTeacherIdHarian(rGuru, lookupMap);

      var matchK = isClassOrJenjangMatchHarian(row[colKelas], filterKelas);
      var matchG = !targetGuruResolved || rGuruResolved === targetGuruResolved || !rGuru;

      var matchD = true;
      if (filterTanggal && filterTanggalSelesai) {
        var pStart = parseDateRobustHarian(filterTanggal);
        var pEnd = parseDateRobustHarian(filterTanggalSelesai);
        var pRow = parseDateRobustHarian(rDate);
        if (pStart && pEnd && pRow) {
          matchD = (pRow >= pStart && pRow <= pEnd);
        }
      } else if (filterTanggal) {
        matchD = isSameDateHarian(rDate, filterTanggal);
      }

      if (matchK && matchD && matchG) {
        var wJ = String(row[colWafaJilid] || '').trim();
        var wH = String(row[colWafaHal] || '').trim();
        var tJ = String(row[colTahfidzJuz] || '').trim();
        var tS = String(row[colTahfidzSurah] || '').trim();
        var tA = String(row[colTahfidzAyat] || '').trim();

        filtered.push({
          id: row[colId] || ('JUR-' + i),
          tanggal: rDate,
          kelas: formatClassDisplayName(row[colKelas] || '-'),
          jam: row[colJam] || '-',
          murajaah: row[colMurajaah] || '-',
          wafa: (typeof formatWafaDisplayBackend === 'function') ? formatWafaDisplayBackend(wJ, wH) : (wJ ? (wJ + (wH ? ' Hal. ' + wH : '')) : '-'),
          wafaJilid: wJ,
          wafaHalaman: wH,
          tahfidz: tS ? ((tJ ? tJ + ' - ' : '') + tS + (tA ? ' (' + tA + ')' : '')) : '-',
          tahfidzJuz: tJ,
          tahfidzSurah: tS,
          tahfidzAyat: tA,
          siswaAbsen: row[colAbsen] || '-',
          catatan: row[colCatatan] || '-'
        });
      }
    }

    var p = parseInt(page, 10) || 1;
    var l = parseInt(limit, 10) || 15;
    var start = (p - 1) * l;
    var paged = filtered.slice(start, start + l);

    var resJurnal = { status: 'success', data: paged, total: filtered.length };
    if (typeof cachePutChunked_ === 'function') {
      cachePutChunked_(cacheKey, resJurnal, 300);
    }
    return resJurnal;
  } catch (err) {
    Logger.log('Error getJurnalPagination: ' + err.toString());
    return { status: 'error', message: err.toString(), data: [], total: 0 };
  }
}


/**
 * Modul 4 (Capaian Siswa Harian), 5 (Master Jadwal Mengajar), dan Generator PDF Jurnal F4
 * telah dipisahkan ke file modular: harian_capaian.gs untuk kemudahan perawatan.
 */

