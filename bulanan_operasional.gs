/**
 * ============================================================================
 * SDIT ROBBANI BANJARBARU - SISTEM INTEGRASI MONITORING & JURNAL HARIAN
 * File: bulanan_operasional.gs (MODUL OPERASIONAL: KELOMPOK, FORM BULANAN, QA & PESAN)
 * Assistant: 🤖 ZettBOT 3.2 by Zettbos
 * ============================================================================
 */

/* ========================================================================== */
/* 3. HALAQAH & KELOMPOK BELAJAR                                              */
/* ========================================================================== */

function getKelompokBelajarData(idGuru, idKelas, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { members: [], candidates: [] });
    idGuru = resolveEffectiveGuruForSession_(idGuru, auth.session);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetDict = getFastSheetDictionary(ss);

    var sheetSiswa = getSheetFromDict(sheetDict, ['Data_Siswa', 'Data Siswa', 'Data_siswa', 'Siswa']);
    var sheetGuru = getSheetFromDict(sheetDict, ['Data_Guru', 'Data Guru', 'Data_guru', 'Guru']);

    var sLast = sheetSiswa ? sheetSiswa.getLastRow() : 0;
    var gLast = sheetGuru ? sheetGuru.getLastRow() : 0;
    var cacheVer = (typeof getAppCacheVersion === 'function') ? getAppCacheVersion() : '1';
    var cacheKey = (typeof buildSafeCacheKey_ === 'function')
      ? buildSafeCacheKey_('KELOMPOK_', [cacheVer, sLast, gLast, idGuru, idKelas])
      : ('KELOMPOK_' + cacheVer + '_' + sLast + '_' + idGuru + '_' + idKelas);

    if (typeof cacheGetChunked_ === 'function') {
      var cachedK = cacheGetChunked_(cacheKey);
      if (cachedK && cachedK.status === 'success') {
        return cachedK;
      }
    }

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

    var cleanTeacher = normTeacher(idGuru);
    var cleanClass = canonicalClassBulanan(idKelas);

    var isAllTeachers = !cleanTeacher || cleanTeacher === 'semua' || cleanTeacher.indexOf('semuaguru') !== -1;
    var isAllClasses = !cleanClass || cleanClass === 'semua' || cleanClass.indexOf('semuakelas') !== -1;

    var members = [];
    var candidates = [];

    // Baca capaian terakhir siswa dari Log_Monitoring untuk filter & auto-grouping
    var capaianMap = {};
    var sheetLog = getSheetFromDict(sheetDict, ['Log_Monitoring', 'Log Monitoring', 'Log_monitoring']);
    if (sheetLog && sheetLog.getLastRow() > 1) {
      var logData = sheetLog.getRange(2, 1, sheetLog.getLastRow() - 1, Math.min(sheetLog.getLastColumn(), 15)).getDisplayValues();
      for (var l = 0; l < logData.length; l++) {
        var lSId = String(logData[l][6] || '').trim().toLowerCase();
        var lNama = String(logData[l][7] || '').trim().toLowerCase();
        var lWJilid = String(logData[l][8] || '').trim();
        var lWHal = String(logData[l][9] || '').trim();
        var lTJuz = String(logData[l][11] || '').trim();
        var lTSurah = String(logData[l][12] || '').trim();
        var lTAyat = String(logData[l][13] || '').trim();
        var effWJilid = lWJilid || 'Wafa 1';
        var isHalModeObj = (typeof getWafaInputModeBackend === 'function') ? (getWafaInputModeBackend(effWJilid) === 'halaman') : true;
        var cObj = {
          wafaJilid: effWJilid,
          wafaHalaman: lWHal || (isHalModeObj ? '1' : ''),
          tahfidzJuz: lTJuz || 'Juz 30',
          tahfidzSurah: lTSurah || 'An-Nas',
          tahfidzAyat: lTAyat || '1'
        };
        if (lSId) capaianMap[lSId] = cObj;
        if (lNama) capaianMap['nama:' + lNama] = cObj;
      }
    }

    if (sheetSiswa && sheetSiswa.getLastRow() > 1) {
      var sCols = getStudentColIndicesBulanan(sheetSiswa);
      var maxColFetch = Math.max(sheetSiswa.getLastColumn(), 6);
      var sRows = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, maxColFetch).getDisplayValues();
      for (var i = 0; i < sRows.length; i++) {
        var sId = String(sRows[i][sCols.id] || ('SISWA-' + (i + 1))).trim();
        var sNama = String(sRows[i][sCols.nama] || '').trim();
        var sGuruIdRaw = String(sRows[i][sCols.guru] || '').trim();
        var sKelasRaw = String(sRows[i][sCols.kelas] || '').trim();

        if (sNama) {
          var resolvedSiswaGuruId = resolveLocalTeacherIdFast(sGuruIdRaw, guruLookup);
          var namaGuruDisplay = guruMap[resolvedSiswaGuruId] || guruMap[normTeacher(sGuruIdRaw)] || sGuruIdRaw || 'Belum Ditugaskan';
          var sCanonK = canonicalClassBulanan(sKelasRaw);

          var matchGuru = isAllTeachers ||
                          resolvedSiswaGuruId === resolveLocalTeacherIdFast(idGuru, guruLookup) ||
                          normTeacher(namaGuruDisplay).indexOf(cleanTeacher) !== -1 ||
                          normTeacher(sGuruIdRaw).indexOf(cleanTeacher) !== -1;

          var matchKelas = isAllClasses ||
                           ((typeof isClassMatchFilter === 'function')
                             ? isClassMatchFilter(sKelasRaw, idKelas)
                             : (sCanonK === cleanClass || sKelasRaw.toLowerCase().indexOf(cleanClass) !== -1));

          var cData = capaianMap[sId.toLowerCase()] || capaianMap['nama:' + sNama.toLowerCase()] || {
            wafaJilid: 'Wafa 1',
            wafaHalaman: '1',
            tahfidzJuz: 'Juz 30',
            tahfidzSurah: 'An-Nas',
            tahfidzAyat: '1'
          };

          var dispNamaKelompok = (typeof formatStudentNameTitleCaseBackend === 'function') ? formatStudentNameTitleCaseBackend(sNama) : sNama;
          var studentObj = {
            idSiswa: sId,
            namaSiswa: dispNamaKelompok,
            idGuru: resolvedSiswaGuruId,
            namaGuru: namaGuruDisplay,
            idKelas: sKelasRaw,
            namaKelas: formatClassBulananDisplay(sKelasRaw),
            wafaJilid: cData.wafaJilid,
            wafaHalaman: cData.wafaHalaman,
            tahfidzJuz: cData.tahfidzJuz,
            tahfidzSurah: cData.tahfidzSurah,
            tahfidzAyat: cData.tahfidzAyat
          };

          candidates.push(studentObj);
          if (matchGuru && matchKelas) {
            members.push(studentObj);
          }
        }
      }
    }

    members.sort(function (a, b) {
      var kA = canonicalClassBulanan(a.idKelas);
      var kB = canonicalClassBulanan(b.idKelas);
      if (kA !== kB) return kA.localeCompare(kB);
      return a.namaSiswa.localeCompare(b.namaSiswa, 'id', { sensitivity: 'base' });
    });

    candidates.sort(function (a, b) {
      return a.namaSiswa.localeCompare(b.namaSiswa, 'id', { sensitivity: 'base' });
    });

    var resKelompok = {
      status: 'success',
      members: members,
      candidates: candidates,
      totalMembers: members.length
    };
    if (typeof cachePutChunked_ === 'function') {
      cachePutChunked_(cacheKey, resKelompok, 600);
    }
    return resKelompok;
  } catch (err) {
    Logger.log('Error getKelompokBelajarData: ' + err.toString());
    return { status: 'error', message: err.toString(), members: [], candidates: [], totalMembers: 0 };
  }
}

function assignStudentToGroup(idSiswa, idGuru, idKelas, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin']);
    if (!auth.ok) return auth.errorRes;

    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan pembagian kelompok. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheetDict = getFastSheetDictionary(ss);
      var sheetSiswa = getSheetFromDict(sheetDict, ['Data_Siswa', 'Data Siswa', 'Data_siswa', 'Siswa']);
      var sheetGuru = getSheetFromDict(sheetDict, ['Data_Guru', 'Data Guru', 'Data_guru', 'Guru']);

      if (!sheetSiswa || sheetSiswa.getLastRow() <= 1) {
        return { status: 'error', message: 'Sheet Data Siswa tidak ditemukan.' };
      }

      var guruLookup = {};
      if (sheetGuru && sheetGuru.getLastRow() > 1) {
        var gData = sheetGuru.getRange(2, 1, sheetGuru.getLastRow() - 1, 2).getDisplayValues();
        for (var g = 0; g < gData.length; g++) {
          var gid = String(gData[g][0] || '').trim();
          var gnama = String(gData[g][1] || '').trim();
          if (gid && gnama) {
            guruLookup[normTeacher(gid)] = gid;
            guruLookup[normTeacher(gnama)] = gid;
          }
        }
      }

      var targetGuruId = resolveLocalTeacherIdFast(idGuru, guruLookup);
      var sCols = getStudentColIndicesBulanan(sheetSiswa);
      var maxColFetch = Math.max(sheetSiswa.getLastColumn(), 6);
      var sData = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, maxColFetch).getDisplayValues();
      var targetSId = String(idSiswa).trim().toLowerCase();
      var foundRow = -1;

      for (var i = 0; i < sData.length; i++) {
        if (String(sData[i][sCols.id] || '').trim().toLowerCase() === targetSId) {
          foundRow = i + 2;
          break;
        }
      }

      if (foundRow === -1) return { status: 'error', message: 'Siswa tidak ditemukan.' };

      sheetSiswa.getRange(foundRow, sCols.guru + 1).setValue(targetGuruId);
      if (idKelas) {
        var cleanKelasToSave = String(idKelas).trim();
        var sheetKelas = getSheetFromDict(sheetDict, ['Data_Kelas', 'Data Kelas', 'Data_kelas', 'Kelas']);
        var targetCanonKelas = canonicalClassBulanan(cleanKelasToSave);
        var resolvedCleanNama = '';
        if (sheetKelas && sheetKelas.getLastRow() > 1) {
          var kRows = sheetKelas.getRange(2, 1, sheetKelas.getLastRow() - 1, 2).getDisplayValues();
          for (var kr = 0; kr < kRows.length; kr++) {
            var rowKId = String(kRows[kr][0] || '').trim();
            var rowKNama = String(kRows[kr][1] || '').trim();
            if (rowKId === cleanKelasToSave || (targetCanonKelas && canonicalClassBulanan(rowKId) === targetCanonKelas)) {
              if (rowKNama) {
                resolvedCleanNama = rowKNama.replace(/^kelas\s*/i, '').trim();
                break;
              }
            }
          }
        }
        if (!resolvedCleanNama) {
          resolvedCleanNama = cleanKelasToSave.replace(/^kelas\s*/i, '').replace(/^k[-_\s]*/i, '').trim() || cleanKelasToSave;
        }
        sheetSiswa.getRange(foundRow, sCols.kelas + 1).setValue(resolvedCleanNama);
      }
      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();

      return { status: 'success', message: 'Siswa berhasil ditugaskan ke kelompok!' };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

/* ========================================================================== */
/* 4. PENGISIAN FORM BULANAN & INTEGRASI CAPAIAN HARIAN                       */
/* ========================================================================== */

function getStudentsByGroup(idGuru, idKelas, bulan, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { students: [], totalStudents: 0, target: {} });
    idGuru = resolveEffectiveGuruForSession_(idGuru, auth.session);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetDict = getFastSheetDictionary(ss);

    var sheetSiswa = getSheetFromDict(sheetDict, ['Data_Siswa', 'Data Siswa', 'Data_siswa', 'Siswa']);
    var sheetGuru = getSheetFromDict(sheetDict, ['Data_Guru', 'Data Guru', 'Data_guru', 'Guru']);
    var sheetLog = getSheetFromDict(sheetDict, ['Log_Monitoring', 'Log Monitoring', 'Log_monitoring', 'Monitoring']);

    var guruLookup = {};
    if (sheetGuru && sheetGuru.getLastRow() > 1) {
      var gData = sheetGuru.getRange(2, 1, sheetGuru.getLastRow() - 1, 2).getDisplayValues();
      for (var g = 0; g < gData.length; g++) {
        var gid = String(gData[g][0] || '').trim();
        var gnama = String(gData[g][1] || '').trim();
        if (gid && gnama) {
          guruLookup[normTeacher(gid)] = gid;
          guruLookup[normTeacher(gnama)] = gid;
        }
      }
    }

    var targetGuruId = isAllTeacherOrEmpty(idGuru) ? 'semua' : resolveLocalTeacherIdFast(idGuru, guruLookup);
    var targetClassCanon = canonicalClassBulanan(idKelas);
    var targetMonthKey = MONTHS_MAP[String(bulan || '').toLowerCase()] || String(bulan || '').toLowerCase();

    var existingLogMap = {};
    if (sheetLog && sheetLog.getLastRow() > 1) {
      var lData = sheetLog.getRange(2, 1, sheetLog.getLastRow() - 1, 15).getDisplayValues();
      for (var l = 0; l < lData.length; l++) {
        var row = lData[l];
        var rBulan = String(row[2] || '').trim().toLowerCase();
        if (isMonthMatchFast(rBulan, targetMonthKey)) {
          var rSId = String(row[6] || '').trim();
          var rSNm = cleanStudentKeyBulanan(row[7]);
          var entry = {
            wafaJilid: String(row[8] || '').trim(),
            wafaHalaman: String(row[9] || '').trim(),
            wafaStatus: String(row[10] || '').trim(),
            tahfidzJuz: String(row[11] || '').trim(),
            tahfidzSurah: String(row[12] || '').trim(),
            tahfidzAyat: String(row[13] || '').trim(),
            tahfidzStatus: String(row[14] || '').trim()
          };
          if (rSId) existingLogMap['id_' + rSId.toLowerCase()] = entry;
          if (rSNm) existingLogMap['nama_' + rSNm] = entry;
        }
      }
    }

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
          var resolvedGuruId = resolveLocalTeacherIdFast(sGuruIdRaw, guruLookup);
          var sCanonK = canonicalClassBulanan(sKelasRaw);

          var matchGuru = (targetGuruId === 'semua' || resolvedGuruId === targetGuruId || normTeacher(sGuruIdRaw).indexOf(normTeacher(targetGuruId)) !== -1);
          var matchKelas = (!targetClassCanon || targetClassCanon === 'semua') ||
                           ((typeof isClassMatchFilter === 'function')
                             ? isClassMatchFilter(sKelasRaw, idKelas)
                             : (sCanonK === targetClassCanon || sKelasRaw.toLowerCase().indexOf(targetClassCanon) !== -1));

          if (matchGuru && matchKelas) {
            var cNm = cleanStudentKeyBulanan(sNama);
            var exLog = existingLogMap['id_' + sId.toLowerCase()] || existingLogMap['nama_' + cNm] || {};
            var dispNamaInput = (typeof formatStudentNameTitleCaseBackend === 'function') ? formatStudentNameTitleCaseBackend(sNama) : sNama;
            students.push({
              idSiswa: sId,
              namaSiswa: dispNamaInput,
              idKelas: sKelasRaw,
              namaKelas: formatClassBulananDisplay(sKelasRaw),
              existingData: exLog
            });
          }
        }
      }
    }

    students.sort(function(a, b) {
      return a.namaSiswa.localeCompare(b.namaSiswa, 'id', { sensitivity: 'base' });
    });

    var targetMap = getTargetKurikulumMapFast(sheetDict, bulan);
    var tObj = getTargetForClassFast(targetMap, idKelas);

    return {
      status: 'success',
      students: students,
      totalStudents: students.length,
      target: tObj
    };
  } catch (err) {
    Logger.log('Error getStudentsByGroup: ' + err.toString());
    return { status: 'error', message: err.toString(), students: [], totalStudents: 0, target: {} };
  }
}

function getDailyCapaianByDate(tanggal, idGuru, idKelas, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { data: {} });

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetDict = getFastSheetDictionary(ss);
    var sheetCapaian = getSheetFromDict(sheetDict, ['Capaian', 'Data_Capaian', 'Capaian_Siswa']);
    var targetDate = String(tanggal || '').trim();

    var result = {};
    if (sheetCapaian && sheetCapaian.getLastRow() > 1 && targetDate) {
      var lastCol = Math.max(sheetCapaian.getLastColumn(), 12);
      var cRows = sheetCapaian.getRange(2, 1, sheetCapaian.getLastRow() - 1, lastCol).getDisplayValues();
      for (var i = 0; i < cRows.length; i++) {
        var row = cRows[i];
        var rTgl = String(row[1] || '').trim();
        if (rTgl === targetDate || (rTgl.substring(0, 10) === targetDate.substring(0, 10))) {
          var sId = String(row[2] || '').trim();
          if (sId) {
            if (!result[sId]) {
              result[sId] = {
                wafaJilid: '',
                wafaHalaman: '',
                wafaCatatan: '',
                tahfidzJuz: '',
                tahfidzSurah: '',
                tahfidzAyat: '',
                catatan: '',
                nilaiWafa: '',
                nilaiTahfidz: ''
              };
            }
            var rWJ = String(row[3] || '').trim();
            var rWH = String(row[4] || '').trim();
            var rTJ = String(row[5] || '').trim();
            var rTS = String(row[6] || '').trim();
            var rTA = String(row[7] || '').trim();
            var rCat = String(row[8] || '').trim();
            var rNW = String(row[9] || '').trim();
            var rNT = String(row[10] || '').trim();

            if (rWJ && rWJ !== '-') {
              result[sId].wafaJilid = rWJ;
              result[sId].wafaHalaman = rWH;
              result[sId].wafaCatatan = rCat;
              result[sId].nilaiWafa = rNW;
            }
            if (rTS && rTS !== '-') {
              result[sId].tahfidzJuz = rTJ;
              result[sId].tahfidzSurah = rTS;
              result[sId].tahfidzAyat = rTA;
              result[sId].nilaiTahfidz = rNT;
            }
            if (rCat && rCat !== '-') {
              result[sId].catatan = rCat;
            }
          }
        }
      }
    }
    return { status: 'success', data: result };
  } catch (err) {
    return { status: 'error', message: err.toString(), data: {} };
  }
}

function normalizeCapaianDateSortKey_(rawTgl) {
  var s = String(rawTgl || '').trim();
  if (!s) return '0000-00-00';
  var iso = s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);
  if (iso) {
    return iso[1] + '-' + ('0' + iso[2]).slice(-2) + '-' + ('0' + iso[3]).slice(-2);
  }
  var dmy = s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);
  if (dmy) {
    return dmy[3] + '-' + ('0' + dmy[2]).slice(-2) + '-' + ('0' + dmy[1]).slice(-2);
  }
  var parsed = Date.parse(s);
  if (!isNaN(parsed)) {
    var dt = new Date(parsed);
    return dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2) + '-' + ('0' + dt.getDate()).slice(-2);
  }
  return '0000-00-00';
}

function getLatestDailyCapaianForMonthly(idGuru, idKelas, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { data: {} });

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetDict = getFastSheetDictionary(ss);
    var sheetCapaian = getSheetFromDict(sheetDict, ['Capaian', 'Data_Capaian', 'Capaian_Siswa']);

    var result = {};
    var tracker = {};
    if (sheetCapaian && sheetCapaian.getLastRow() > 1) {
      var lastCol = Math.max(sheetCapaian.getLastColumn(), 12);
      var cRows = sheetCapaian.getRange(2, 1, sheetCapaian.getLastRow() - 1, lastCol).getDisplayValues();
      for (var i = 0; i < cRows.length; i++) {
        var row = cRows[i];
        var sId = String(row[2] || '').trim();
        if (!sId) continue;

        var dateKey = normalizeCapaianDateSortKey_(row[1]);
        var rWJ = String(row[3] || '').trim();
        var rWH = String(row[4] || '').trim();
        var rTJ = String(row[5] || '').trim();
        var rTS = String(row[6] || '').trim();
        var rTA = String(row[7] || '').trim();
        var rCat = String(row[8] || '').trim();
        var rNW = String(row[9] || '').trim();
        var rNT = String(row[10] || '').trim();

        if (!result[sId]) {
          result[sId] = {
            wafaJilid: '',
            wafaHalaman: '',
            wafaCatatan: '',
            tahfidzJuz: '',
            tahfidzSurah: '',
            tahfidzAyat: '',
            catatan: '',
            nilaiWafa: '',
            nilaiTahfidz: ''
          };
          tracker[sId] = { wDate: '', wRow: -1, tDate: '', tRow: -1 };
        }
        var tr = tracker[sId];

        if ((rWJ && rWJ !== '-') || (rWH && rWH !== '-')) {
          if (dateKey > tr.wDate || (dateKey === tr.wDate && i > tr.wRow)) {
            tr.wDate = dateKey;
            tr.wRow = i;
            if (rWJ && rWJ !== '-') result[sId].wafaJilid = rWJ;
            result[sId].wafaHalaman = (rWH && rWH !== '-') ? rWH : '';
            result[sId].wafaCatatan = (rCat && rCat !== '-') ? rCat : '';
            if (rNW && rNW !== '-') result[sId].nilaiWafa = rNW;
          }
        }

        if ((rTS && rTS !== '-') || (rTA && rTA !== '-')) {
          if (dateKey > tr.tDate || (dateKey === tr.tDate && i > tr.tRow)) {
            tr.tDate = dateKey;
            tr.tRow = i;
            if (rTJ && rTJ !== '-') result[sId].tahfidzJuz = rTJ;
            if (rTS && rTS !== '-') result[sId].tahfidzSurah = rTS;
            result[sId].tahfidzAyat = (rTA && rTA !== '-') ? rTA : '';
            if (rNT && rNT !== '-') result[sId].nilaiTahfidz = rNT;
          }
        }

        if (rCat && rCat !== '-') {
          result[sId].catatan = rCat;
        }
      }
    }
    return { status: 'success', data: result };
  } catch (err) {
    return { status: 'error', message: err.toString(), data: {} };
  }
}

function saveMonitoringData(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload || !payload.students || payload.students.length === 0) {
      return { status: 'error', message: 'Data siswa kosong.' };
    }
    if (auth.session.role === 'guru') {
      payload.idGuru = resolveEffectiveGuruForSession_(payload.idGuru, auth.session);
      payload.namaGuru = auth.session.nama || payload.namaGuru;
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan data monitoring bulanan. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheetDict = getFastSheetDictionary(ss);
      var sheetLog = getSheetFromDict(sheetDict, ['Log_Monitoring', 'Log Monitoring', 'Log_monitoring', 'Monitoring']);

      if (!sheetLog) {
        sheetLog = ss.insertSheet('Log_Monitoring');
        sheetLog.getRange(1, 1, 1, 15).setValues([[
          'ID_Log', 'Timestamp', 'Bulan', 'ID_Guru', 'Nama_Guru', 'Kelas',
          'ID_Siswa', 'Nama_Siswa', 'Wafa_Jilid', 'Wafa_Halaman', 'Wafa_Status',
          'Tahfidz_Juz', 'Tahfidz_Surah', 'Tahfidz_Ayat', 'Tahfidz_Status'
        ]]);
      }

      var targetBulan = String(payload.bulan || 'September').trim();
      var targetMonthKey = MONTHS_MAP[targetBulan.toLowerCase()] || targetBulan.toLowerCase();
      var idGuru = String(payload.idGuru || '').trim();
      var namaGuru = String(payload.namaGuru || '').trim();
      var kelas = String(payload.idKelas || payload.namaKelas || '').trim();

      var existingRowMap = {};
      var lastCol = Math.max(sheetLog.getLastColumn(), 15);

      if (sheetLog.getLastRow() > 1) {
        var lData = sheetLog.getRange(2, 1, sheetLog.getLastRow() - 1, lastCol).getDisplayValues();
        for (var l = 0; l < lData.length; l++) {
          var rBulan = String(lData[l][2] || '').trim().toLowerCase();
          var rMonthKey = MONTHS_MAP[rBulan] || rBulan;
          var rSId = String(lData[l][6] || '').trim();
          var rSNm = cleanStudentKeyBulanan(lData[l][7]);

          if (rMonthKey === targetMonthKey) {
            if (rSId) existingRowMap['id_' + rSId.toLowerCase()] = l + 2;
            if (rSNm) existingRowMap['nama_' + rSNm] = l + 2;
          }
        }
      }

      var nowFormatted = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm:ss');
      var toInsert = [];

      payload.students.forEach(function(s) {
        var sId = String(s.idSiswa || '').trim();
        var sNama = String(s.namaSiswa || '').trim();
        var rowKelas = String(s.kelas || kelas || '').trim();
        var cNm = cleanStudentKeyBulanan(sNama);

        var wJilid = String(s.wafaJilid || '').trim();
        var wHal = String(s.wafaHalaman || '').trim();
        var wStat = String(s.wafaStatus || 'Mencapai Target').trim();
        var tJuz = String(s.tahfidzJuz || 'Juz 30').trim();
        var tSurah = String(s.tahfidzSurah || '').trim();
        var tAyat = String(s.tahfidzAyat || '').trim();
        var tStat = String(s.tahfidzStatus || 'Mencapai Target').trim();

        var rowNum = existingRowMap['id_' + sId.toLowerCase()] || existingRowMap['nama_' + cNm];

        if (rowNum) {
          // Safe Migrate: update baris data tanpa hapus sheet
          sheetLog.getRange(rowNum, 2, 1, 14).setValues([[
            nowFormatted, targetBulan, idGuru, namaGuru, rowKelas,
            sId, sNama, wJilid, wHal, wStat,
            tJuz, tSurah, tAyat, tStat
          ]]);
        } else {
          var logId = 'LOG-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMddHHmmss') + '-' + Math.floor(100 + Math.random() * 900);
          toInsert.push([
            logId, nowFormatted, targetBulan, idGuru, namaGuru, rowKelas,
            sId, sNama, wJilid, wHal, wStat,
            tJuz, tSurah, tAyat, tStat
          ]);
        }
      });

      if (toInsert.length > 0) {
        sheetLog.getRange(sheetLog.getLastRow() + 1, 1, toInsert.length, 15).setValues(toInsert);
      }

      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return { status: 'success', message: 'Data monitoring ' + payload.students.length + ' siswa berhasil disimpan!' };
    });
  } catch (err) {
    Logger.log('Error saveMonitoringData: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

/* ========================================================================== */
/* 5. MODUL ASESMEN PENJAMINAN MUTU (QA) AL-QUR'AN                            */
/* ========================================================================== */

function cleanStudentKeyBulanan(str) {
  if (!str) return '';
  return String(str)
    .toLowerCase()
    .replace(/['"`’‘]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function getQAStudentsData(idGuru, idKelas, bulan, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { students: [], total: 0, masterIndikator: getMasterIndikatorQA() });
    idGuru = resolveEffectiveGuruForSession_(idGuru, auth.session);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetDict = getFastSheetDictionary(ss);

    var sheetSiswa = getSheetFromDict(sheetDict, ['Data_Siswa', 'Data Siswa', 'Data_siswa', 'Siswa']);
    var sheetGuru = getSheetFromDict(sheetDict, ['Data_Guru', 'Data Guru', 'Data_guru', 'Guru']);
    var sheetQA = getSheetFromDict(sheetDict, ['QA_AlQuran', 'QA_Alquran', 'Data_QA', 'QA', 'Data QA', 'Penilaian_QA']);
    if (!sheetQA) {
      sheetQA = ss.getSheetByName('QA_AlQuran') || ss.getSheetByName('Data_QA');
    }

    var masterIndikator = getMasterIndikatorQA();

    if (!sheetSiswa || sheetSiswa.getLastRow() <= 1) {
      return { status: 'success', students: [], total: 0, masterIndikator: masterIndikator };
    }

    var sLast = sheetSiswa ? sheetSiswa.getLastRow() : 0;
    var gLast = sheetGuru ? sheetGuru.getLastRow() : 0;
    var qLast = sheetQA ? sheetQA.getLastRow() : 0;

    var cacheVer = (typeof getAppCacheVersion === 'function') ? getAppCacheVersion() : '1';
    var cacheKey = (typeof buildSafeCacheKey_ === 'function')
      ? buildSafeCacheKey_('QA_DATA_', [cacheVer, sLast, gLast, qLast, idGuru, idKelas, bulan])
      : ('QA_DATA_' + cacheVer + '_' + sLast + '_' + qLast + '_' + idGuru + '_' + idKelas + '_' + bulan);

    if (typeof cacheGetChunked_ === 'function') {
      var cachedQ = cacheGetChunked_(cacheKey);
      if (cachedQ && cachedQ.status === 'success') {
        return cachedQ;
      }
    }

    var guruLookup = {};
    var guruMap = {};
    if (sheetGuru && sheetGuru.getLastRow() > 1) {
      var gData = sheetGuru.getRange(2, 1, sheetGuru.getLastRow() - 1, 2).getDisplayValues();
      for (var g = 0; g < gData.length; g++) {
        var gid = String(gData[g][0] || '').trim();
        var gnama = String(gData[g][1] || '').trim();
        if (gid && gnama) {
          guruLookup[normTeacher(gid)] = gid;
          guruLookup[normTeacher(gnama)] = gid;
          guruMap[gid] = gnama;
          guruMap[gnama] = gid;
        }
      }
    }

    var targetGuruId = isAllTeacherOrEmpty(idGuru) ? 'semua' : resolveLocalTeacherIdFast(idGuru, guruLookup);
    var targetKelasCanon = canonicalClassBulanan(idKelas);
    var targetBulanRaw = String(bulan || 'September').trim().toLowerCase();
    var targetMonthKey = MONTHS_MAP[targetBulanRaw] || targetBulanRaw;
    var isAllMonths = (targetBulanRaw === 'semua' || targetBulanRaw === '' || targetBulanRaw.indexOf('semua') !== -1);

    var existingQAMap = {};
    if (sheetQA && sheetQA.getLastRow() > 1) {
      var lastColQA = Math.max(sheetQA.getLastColumn(), 14);
      var qaHeaders = sheetQA.getRange(1, 1, 1, lastColQA).getDisplayValues()[0];

      var colQABulan = 1, colQASiswa = 2, colQANama = 3, colQAKelas = 4;
      var colInd1 = -1, colInd2 = -1, colInd3 = -1, colInd4 = -1, colInd5 = -1, colTotal = -1;

      for (var qh = 0; qh < qaHeaders.length; qh++) {
        var qhn = normTeacher(qaHeaders[qh]);
        if (qhn === 'bulan') colQABulan = qh;
        else if (qhn === 'idsiswa' || qhn === 'nis' || qhn === 'nisn' || (qhn === 'id' && colQASiswa === -1)) colQASiswa = qh;
        else if (qhn === 'namasiswa' || qhn === 'nama' || qhn === 'namasantri') colQANama = qh;
        else if (qhn === 'kelas' || qhn === 'rombel') colQAKelas = qh;
        else if (qhn === 'indikator1' || qhn === 'ind1' || qhn === 'indikator1tajwidwafa' || qhn.indexOf('tajwid') !== -1) colInd1 = qh;
        else if (qhn === 'indikator2' || qhn === 'ind2' || qhn === 'indikator2tahfidz' || qhn.indexOf('tahfidz') !== -1) colInd2 = qh;
        else if (qhn === 'indikator3' || qhn === 'ind3' || qhn === 'indikator3khatam' || qhn.indexOf('khatam') !== -1) colInd3 = qh;
        else if (qhn === 'indikator4' || qhn === 'ind4' || qhn === 'indikator4menuliswafa' || qhn.indexOf('menulis') !== -1) colInd4 = qh;
        else if (qhn === 'indikator5' || qhn === 'ind5' || qhn === 'indikator5pesanhikmah' || qhn.indexOf('pesan') !== -1 || qhn.indexOf('hikmah') !== -1) colInd5 = qh;
        else if (qhn === 'totalskor' || qhn === 'total' || qhn === 'skor') colTotal = qh;
      }

      if (colInd1 === -1) colInd1 = 6;
      if (colInd2 === -1) colInd2 = 7;
      if (colInd3 === -1) colInd3 = 8;
      if (colInd4 === -1) colInd4 = 9;
      if (colInd5 === -1) colInd5 = 10;
      if (colTotal === -1) colTotal = 11;

      var qaData = sheetQA.getRange(2, 1, sheetQA.getLastRow() - 1, lastColQA).getDisplayValues();
      for (var q = 0; q < qaData.length; q++) {
        var qRow = qaData[q];
        var qBulan = String(qRow[colQABulan] || qRow[1] || qRow[12] || '').trim();
        var qSId = String(qRow[colQASiswa] || '').trim();
        var qSNama = (colQANama !== -1 && colQANama < qRow.length) ? String(qRow[colQANama] || '').trim() : '';
        var qSKelas = (colQAKelas !== -1 && colQAKelas < qRow.length) ? canonicalClassBulanan(qRow[colQAKelas]) : '';

        var qBulanNorm = qBulan.toLowerCase();
        var qBulanKey = MONTHS_MAP[qBulanNorm] || qBulanNorm;

        var matchBulan = isAllMonths ||
                         (qBulanKey === targetMonthKey) ||
                         (qBulanNorm.indexOf(targetBulanRaw) !== -1) ||
                         (targetBulanRaw.indexOf(qBulanNorm) !== -1);

        if (matchBulan && (qSId || qSNama)) {
          var valColF = String(qRow[5] || '').trim();
          var isShiftedRow = /^[0-2]$/.test(valColF) && (colInd1 === 6);

          var curInd1 = isShiftedRow ? 5 : colInd1;
          var curInd2 = isShiftedRow ? 6 : colInd2;
          var curInd3 = isShiftedRow ? 7 : colInd3;
          var curInd4 = isShiftedRow ? 8 : colInd4;
          var curInd5 = isShiftedRow ? 9 : colInd5;
          var curTot = isShiftedRow ? 10 : colTotal;

          var s1 = parseInt(qRow[curInd1], 10); if (isNaN(s1)) s1 = 0;
          var s2 = parseInt(qRow[curInd2], 10); if (isNaN(s2)) s2 = 0;
          var s3 = parseInt(qRow[curInd3], 10); if (isNaN(s3)) s3 = 0;
          var s4 = parseInt(qRow[curInd4], 10); if (isNaN(s4)) s4 = 0;
          var s5 = parseInt(qRow[curInd5], 10); if (isNaN(s5)) s5 = 0;
          var tot = parseInt(qRow[curTot], 10); if (isNaN(tot)) tot = s1 + s2 + s3 + s4 + s5;

          var recordObj = {
            ind1: s1,
            ind2: s2,
            ind3: s3,
            ind4: s4,
            ind5: s5,
            total: tot,
            isAssessed: true
          };

          if (qSId) {
            existingQAMap['id_' + qSId.toLowerCase().trim()] = recordObj;
          }
          if (qSNama) {
            var cleanNm = cleanStudentKeyBulanan(qSNama);
            existingQAMap['nama_' + cleanNm] = recordObj;
            if (qSKelas) {
              existingQAMap['namakelas_' + cleanNm + '_' + qSKelas] = recordObj;
            }
            if (cleanNm.length > 8) {
              existingQAMap['prefix_' + cleanNm.substring(0, 12)] = recordObj;
            }
          }
        }
      }
    }

    var students = [];
    var sCols = getStudentColIndicesBulanan(sheetSiswa);
    var maxColFetch = Math.max(sheetSiswa.getLastColumn(), 6);
    var sRows = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, maxColFetch).getDisplayValues();

    for (var s = 0; s < sRows.length; s++) {
      var sId = String(sRows[s][sCols.id] || '').trim();
      var sNama = String(sRows[s][sCols.nama] || '').trim();
      var sGuruId = String(sRows[s][sCols.guru] || '').trim();
      var sKelas = String(sRows[s][sCols.kelas] || '').trim();

      if (sNama) {
        var resolvedSiswaGuruId = resolveLocalTeacherIdFast(sGuruId, guruLookup);
        var sGuruNama = guruMap[resolvedSiswaGuruId] || guruMap[normTeacher(sGuruId)] || sGuruId;
        var sCanonK = canonicalClassBulanan(sKelas);

        var matchGuru = (targetGuruId === 'semua' ||
                         resolvedSiswaGuruId === targetGuruId ||
                         normTeacher(sGuruNama).indexOf(normTeacher(targetGuruId)) !== -1);
        var matchKelas = (!targetKelasCanon || targetKelasCanon === 'semua') ||
                         ((typeof isClassMatchFilter === 'function')
                           ? isClassMatchFilter(sKelas, idKelas)
                           : (sCanonK === targetKelasCanon || sKelas.toLowerCase().indexOf(targetKelasCanon) !== -1));

        if (matchGuru && matchKelas) {
          var cleanSName = cleanStudentKeyBulanan(sNama);

          var matchedQA = existingQAMap['id_' + sId.toLowerCase()] ||
                          existingQAMap['namakelas_' + cleanSName + '_' + sCanonK] ||
                          existingQAMap['nama_' + cleanSName] ||
                          existingQAMap['prefix_' + cleanSName.substring(0, 12)];

          var isAssessed = !!matchedQA;
          var scores = isAssessed ? matchedQA : { ind1: 1, ind2: 1, ind3: 1, ind4: 1, ind5: 1, total: 5, isAssessed: false };

          var dispNamaQA = (typeof formatStudentNameTitleCaseBackend === 'function') ? formatStudentNameTitleCaseBackend(sNama) : sNama;
          students.push({
            idSiswa: sId,
            namaSiswa: dispNamaQA,
            kelas: formatClassBulananDisplay(sKelas),
            namaGuru: sGuruNama,
            scores: scores,
            isAssessed: isAssessed
          });
        }
      }
    }

    students.sort(function (a, b) {
      return a.namaSiswa.localeCompare(b.namaSiswa, 'id', { sensitivity: 'base' });
    });

    var resQA = {
      status: 'success',
      students: students,
      total: students.length,
      bulan: targetBulanRaw,
      masterIndikator: masterIndikator
    };
    if (typeof cachePutChunked_ === 'function') {
      cachePutChunked_(cacheKey, resQA, 600);
    }
    return resQA;
  } catch (err) {
    Logger.log('Error getQAStudentsData: ' + err.toString());
    return { status: 'error', message: err.toString(), students: [], total: 0, masterIndikator: getMasterIndikatorQA() };
  }
}

function saveQABatchData(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload || !payload.students || payload.students.length === 0) {
      return { status: 'error', message: 'Data penilaian QA kosong.' };
    }
    if (auth.session.role === 'guru') {
      payload.idGuru = resolveEffectiveGuruForSession_(payload.idGuru, auth.session);
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan penilaian QA. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheetDict = getFastSheetDictionary(ss);
      var sheetQA = getSheetFromDict(sheetDict, ['QA_AlQuran', 'QA_Alquran', 'Data_QA', 'QA', 'Data QA', 'Penilaian_QA']);

      if (!sheetQA) {
        sheetQA = ss.insertSheet('QA_AlQuran');
        sheetQA.getRange(1, 1, 1, 13).setValues([[
          'ID_QA', 'Timestamp', 'ID_Siswa', 'Nama_Siswa', 'Kelas', 'ID_Guru',
          'Indikator_1', 'Indikator_2', 'Indikator_3', 'Indikator_4', 'Indikator_5', 'Total_Skor', 'Bulan'
        ]]);
      }

      var targetBulan = String(payload.bulan || 'September').trim();
      var targetMonthKey = MONTHS_MAP[targetBulan.toLowerCase()] || targetBulan.toLowerCase();
      var idGuru = String(payload.idGuru || 'G-001').trim();

      var lastColQA = Math.max(sheetQA.getLastColumn(), 13);
      var qaHeaders = sheetQA.getRange(1, 1, 1, lastColQA).getDisplayValues()[0];

      var colIdQA = 0, colTime = 1, colSId = 2, colSNama = 3, colSKelas = 4, colSGuru = 5;
      var colInd1 = 6, colInd2 = 7, colInd3 = 8, colInd4 = 9, colInd5 = 10, colTot = 11, colBulan = 12;

      for (var h = 0; h < qaHeaders.length; h++) {
        var hClean = normTeacher(qaHeaders[h]);
        if (hClean === 'idqa') colIdQA = h;
        else if (hClean === 'timestamp' || hClean === 'waktu') colTime = h;
        else if (hClean === 'idsiswa' || (hClean === 'id' && colSId === 2)) colSId = h;
        else if (hClean === 'namasiswa' || hClean === 'nama') colSNama = h;
        else if (hClean === 'kelas' || hClean === 'rombel') colSKelas = h;
        else if (hClean === 'idguru' || hClean === 'guru' || hClean === 'penguji') colSGuru = h;
        else if (hClean === 'indikator1' || hClean === 'ind1' || hClean.indexOf('tajwid') !== -1) colInd1 = h;
        else if (hClean === 'indikator2' || hClean === 'ind2' || hClean.indexOf('tahfidz') !== -1) colInd2 = h;
        else if (hClean === 'indikator3' || hClean === 'ind3' || hClean.indexOf('khatam') !== -1) colInd3 = h;
        else if (hClean === 'indikator4' || hClean === 'ind4' || hClean.indexOf('menulis') !== -1) colInd4 = h;
        else if (hClean === 'indikator5' || hClean === 'ind5' || hClean.indexOf('pesan') !== -1 || hClean.indexOf('hikmah') !== -1) colInd5 = h;
        else if (hClean === 'totalskor' || hClean === 'total' || hClean === 'skor') colTot = h;
        else if (hClean === 'bulan') colBulan = h;
      }

      var existingRowMap = {};
      var qaRows = [];
      if (sheetQA.getLastRow() > 1) {
        qaRows = sheetQA.getRange(2, 1, sheetQA.getLastRow() - 1, lastColQA).getDisplayValues();
        for (var r = 0; r < qaRows.length; r++) {
          var rBulan = String(qaRows[r][colBulan] || qaRows[r][colTime] || '').trim().toLowerCase();
          var rMonthKey = MONTHS_MAP[rBulan] || rBulan;
          var rSId = String(qaRows[r][colSId] || '').trim();
          var rSNamaClean = cleanStudentKeyBulanan(qaRows[r][colSNama]);

          if (rMonthKey === targetMonthKey) {
            if (rSId) existingRowMap['id_' + rSId.toLowerCase()] = r + 2;
            if (rSNamaClean) existingRowMap['nama_' + rSNamaClean] = r + 2;
          }
        }
      }

      var toInsert = [];
      var dirtyRows = {};

      payload.students.forEach(function (s) {
        var sId = String(s.idSiswa || '').trim();
        var sNama = String(s.namaSiswa || '').trim();
        var sKelas = String(s.kelas || payload.kelas || '').trim();

        var i1 = parseInt(s.ind1, 10); if (isNaN(i1)) i1 = 1;
        var i2 = parseInt(s.ind2, 10); if (isNaN(i2)) i2 = 1;
        var i3 = parseInt(s.ind3, 10); if (isNaN(i3)) i3 = 1;
        var i4 = parseInt(s.ind4, 10); if (isNaN(i4)) i4 = 1;
        var i5 = parseInt(s.ind5, 10); if (isNaN(i5)) i5 = 1;
        var tot = i1 + i2 + i3 + i4 + i5;

        var cleanName = cleanStudentKeyBulanan(sNama);
        var rowNum = existingRowMap['id_' + sId.toLowerCase()] || existingRowMap['nama_' + cleanName];

        if (rowNum) {
          var memRow = qaRows[rowNum - 2];
          while (memRow.length < lastColQA) memRow.push('');
          memRow[colInd1] = i1;
          memRow[colInd2] = i2;
          memRow[colInd3] = i3;
          memRow[colInd4] = i4;
          memRow[colInd5] = i5;
          memRow[colTot] = tot;
          memRow[colSGuru] = idGuru;
          if (colBulan !== colTime && colBulan < lastColQA) {
            memRow[colBulan] = targetBulan;
          }
          dirtyRows[rowNum] = true;
        } else {
          var qaId = 'QA-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMddHHmmss') + '-' + Math.floor(100 + Math.random() * 900);
          var newRowArr = new Array(lastColQA);
          for (var a = 0; a < lastColQA; a++) newRowArr[a] = '';

          newRowArr[colIdQA] = qaId;
          newRowArr[colTime] = targetBulan;
          newRowArr[colSId] = sId;
          newRowArr[colSNama] = sNama;
          newRowArr[colSKelas] = sKelas;
          newRowArr[colSGuru] = idGuru;
          newRowArr[colInd1] = i1;
          newRowArr[colInd2] = i2;
          newRowArr[colInd3] = i3;
          newRowArr[colInd4] = i4;
          newRowArr[colInd5] = i5;
          newRowArr[colTot] = tot;
          if (colBulan < lastColQA) newRowArr[colBulan] = targetBulan;

          toInsert.push(newRowArr);
        }
      });

      var dirtyNums = Object.keys(dirtyRows);
      for (var dIdx = 0; dIdx < dirtyNums.length; dIdx++) {
        var rNum = parseInt(dirtyNums[dIdx], 10);
        sheetQA.getRange(rNum, 1, 1, lastColQA).setValues([qaRows[rNum - 2]]);
      }

      if (toInsert.length > 0) {
        sheetQA.getRange(sheetQA.getLastRow() + 1, 1, toInsert.length, lastColQA).setValues(toInsert);
      }

      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return { status: 'success', message: 'Penilaian QA ' + payload.students.length + ' siswa berhasil disimpan!' };
    });
  } catch (err) {
    Logger.log('Error saveQABatchData: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

function getQAExportData(guru, kelas, bulan, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { data: [], indicators: [] });
    guru = resolveEffectiveGuruForSession_(guru, auth.session);

    var res = getQAStudentsData(guru, kelas, bulan, authToken);
    var master = getMasterIndikatorQA();
    var indicators = master.indicators.map(function(item) { return item.nama; });

    var rawStudents = res.students || [];
    var exportStudents = [];

    for (var i = 0; i < rawStudents.length; i++) {
      var st = rawStudents[i];
      var isDone = !!st.isAssessed;

      var exportScores = isDone ? st.scores : { ind1: 0, ind2: 0, ind3: 0, ind4: 0, ind5: 0, total: 0 };

      exportStudents.push({
        idSiswa: st.idSiswa,
        namaSiswa: st.namaSiswa,
        kelas: st.kelas,
        namaGuru: st.namaGuru,
        scores: exportScores,
        isAssessed: isDone
      });
    }

    exportStudents.sort(function (a, b) {
      var kA = canonicalClassBulanan(a.kelas);
      var kB = canonicalClassBulanan(b.kelas);
      if (kA !== kB) return kA.localeCompare(kB);
      return a.namaSiswa.localeCompare(b.namaSiswa, 'id', { sensitivity: 'base' });
    });

    return {
      status: 'success',
      data: exportStudents,
      indicators: indicators
    };
  } catch (err) {
    return { status: 'error', message: err.toString(), data: [], indicators: [] };
  }
}

/* ========================================================================== */
/* 6. MODUL SISTEM PUSAT PESAN & PENGINGAT                                    */
/* ========================================================================== */

function getPesanNotificationData(idUser, role, bulan, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { messages: [], badgeCount: 0, meta: {} });
    if (auth.session.role === 'guru') {
      idUser = auth.session.idGuru || auth.session.idUser || auth.session.nama;
      role = 'guru';
    } else {
      role = auth.session.role;
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetDict = getFastSheetDictionary(ss);

    var now = new Date();
    var currentDay = now.getDate();
    var indoMonths = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var currentCalendarMonthName = indoMonths[now.getMonth()];

    var targetBulan = (currentDay >= 26) ? currentCalendarMonthName : String(bulan || currentCalendarMonthName).trim();
    var targetMonthKey = MONTHS_MAP[targetBulan.toLowerCase()] || targetBulan.toLowerCase();
    var isPeriodActive = (currentDay >= 26);

    var sheetSiswa = getSheetFromDict(sheetDict, ['Data_Siswa', 'Data Siswa', 'Data_siswa', 'Siswa']);
    var sheetGuru = getSheetFromDict(sheetDict, ['Data_Guru', 'Data Guru', 'Data_guru', 'Guru']);
    var sheetLog = getSheetFromDict(sheetDict, ['Log_Monitoring', 'Log Monitoring', 'Log_monitoring', 'Monitoring']);
    var sheetQA = getSheetFromDict(sheetDict, ['Data_QA', 'QA', 'QA_Alquran', 'Data QA', 'Penilaian_QA']);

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

    var groupMap = {};
    var studentsByGroupMap = {};

    if (sheetSiswa && sheetSiswa.getLastRow() > 1) {
      var sCols = getStudentColIndicesBulanan(sheetSiswa);
      var maxColFetch = Math.max(sheetSiswa.getLastColumn(), 6);
      var sRows = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, maxColFetch).getDisplayValues();
      for (var s = 0; s < sRows.length; s++) {
        var sId = String(sRows[s][sCols.id] || '').trim();
        var sNama = String(sRows[s][sCols.nama] || '').trim();
        var sGuruIdRaw = String(sRows[s][sCols.guru] || '').trim();
        var sKelasRaw = String(sRows[s][sCols.kelas] || '').trim();

        if (sNama && sGuruIdRaw && sKelasRaw) {
          var resolvedGuruId = resolveLocalTeacherIdFast(sGuruIdRaw, guruLookup);
          var kCanon = canonicalClassBulanan(sKelasRaw);
          var jMatch = String(kCanon || sKelasRaw).match(/[1-6]/);
          var jDigit = jMatch ? jMatch[0] : '';
          var jenjangKey = jDigit ? ('jenjang_' + jDigit) : kCanon;
          var jenjangDisplay = jDigit ? ('Jenjang ' + jDigit) : formatClassBulananDisplay(sKelasRaw);
          var groupKey = resolvedGuruId + '_' + jenjangKey;

          if (!groupMap[groupKey]) {
            groupMap[groupKey] = {
              idGuru: resolvedGuruId,
              namaGuru: guruMap[resolvedGuruId] || guruMap[normTeacher(sGuruIdRaw)] || sGuruIdRaw,
              idKelas: jenjangKey,
              namaKelas: jenjangDisplay,
              jenjangKey: jenjangKey,
              jenjangDigit: jDigit ? parseInt(jDigit, 10) : 99,
              kCanon: jenjangKey,
              rombelCanonMap: {},
              rombelDisplayList: [],
              studentCount: 0
            };
            studentsByGroupMap[groupKey] = [];
          }
          if (kCanon) groupMap[groupKey].rombelCanonMap[kCanon] = true;
          var rDisp = sKelasRaw.replace(/^kelas\s*/i, '').replace(/^k[-_\s]*/i, '').trim();
          if (rDisp && groupMap[groupKey].rombelDisplayList.indexOf(rDisp) === -1) {
            groupMap[groupKey].rombelDisplayList.push(rDisp);
          }
          groupMap[groupKey].studentCount++;
          studentsByGroupMap[groupKey].push({
            id: sId,
            cleanName: cleanStudentKeyBulanan(sNama),
            kCanon: kCanon
          });
        }
      }
    }

    var submittedMonitoringStudentIds = {};
    var submittedMonitoringStudentNames = {};
    var submittedMonitoringLegacyKeys = {};
    if (sheetLog && sheetLog.getLastRow() > 1) {
      var lLastCol = Math.min(Math.max(sheetLog.getLastColumn(), 8), 8);
      var lData = sheetLog.getRange(2, 1, sheetLog.getLastRow() - 1, lLastCol).getDisplayValues();
      for (var l = 0; l < lData.length; l++) {
        var rBulan = String(lData[l][2] || '').trim().toLowerCase();
        if (isMonthMatchFast(rBulan, targetMonthKey)) {
          var rGuru = String(lData[l][3] || '').trim();
          var rKelas = String(lData[l][5] || '').trim();
          var rSId = String(lData[l][6] || '').trim();
          var rSNamaClean = (lData[l].length > 7) ? cleanStudentKeyBulanan(lData[l][7]) : '';
          var rGuruResolved = resolveLocalTeacherIdFast(rGuru, guruLookup);
          var rKCanon = canonicalClassBulanan(rKelas);

          if (rSId) submittedMonitoringStudentIds[rSId.toLowerCase()] = true;
          if (rSNamaClean) submittedMonitoringStudentNames[rSNamaClean] = true;
          if (rKCanon) submittedMonitoringLegacyKeys[rGuruResolved + '_' + rKCanon] = true;
          var rJMatch = String(rKCanon || rKelas).match(/[1-6]/);
          if (rJMatch && !rSId && !rSNamaClean) {
            submittedMonitoringLegacyKeys[rGuruResolved + '_jenjang_' + rJMatch[0]] = true;
          }
        }
      }
    }

    var assessedQASiswaIds = {};
    var assessedQASiswaNames = {};
    if (sheetQA && sheetQA.getLastRow() > 1) {
      var qaColsFetch = Math.min(Math.max(sheetQA.getLastColumn(), 4), 13);
      var qaHdrs = sheetQA.getRange(1, 1, 1, qaColsFetch).getDisplayValues()[0];
      var colQTime = 1, colQBulan = -1, colQSId = 2, colQSNama = 3;
      for (var qh = 0; qh < qaHdrs.length; qh++) {
        var qhn = normTeacher(qaHdrs[qh]);
        if (qhn === 'bulan') colQBulan = qh;
        else if (qhn === 'timestamp' || qhn === 'waktu') colQTime = qh;
        else if (qhn === 'idsiswa' || qhn === 'nis' || qhn === 'nisn' || (qhn === 'id' && colQSId === 2)) colQSId = qh;
        else if (qhn === 'namasiswa' || qhn === 'nama' || qhn === 'namasantri') colQSNama = qh;
      }

      var qData = sheetQA.getRange(2, 1, sheetQA.getLastRow() - 1, qaColsFetch).getDisplayValues();
      for (var q = 0; q < qData.length; q++) {
        var qBulanPrimary = (colQBulan !== -1 && colQBulan < qData[q].length) ? String(qData[q][colQBulan] || '').trim() : '';
        var qBulanFallback = (colQTime < qData[q].length) ? String(qData[q][colQTime] || '').trim() : '';
        var qBulan = (qBulanPrimary || qBulanFallback).toLowerCase();
        if (isMonthMatchFast(qBulan, targetMonthKey)) {
          var qSId = (colQSId < qData[q].length) ? String(qData[q][colQSId] || '').trim() : '';
          var qSNm = (colQSNama < qData[q].length) ? cleanStudentKeyBulanan(qData[q][colQSNama]) : '';
          if (qSId) assessedQASiswaIds[qSId.toLowerCase()] = true;
          if (qSNm) assessedQASiswaNames[qSNm] = true;
        }
      }
    }

    var userRole = String(role || 'guru').toLowerCase();
    var targetUserGuruId = resolveLocalTeacherIdFast(idUser, guruLookup);

    var pendingMonitoringList = [];
    var pendingQAList = [];

    var allGroupKeys = Object.keys(groupMap);
    var totalGroupsCount = allGroupKeys.length;
    var completedMonitoringCount = 0;
    var completedQAGroupsCount = 0;

    allGroupKeys.forEach(function(gKey) {
      var grp = groupMap[gKey];
      var studentObjs = studentsByGroupMap[gKey] || [];
      var rombelInfo = grp.rombelDisplayList.slice().sort().join(', ');

      // Hitung kelengkapan Monitoring Bulanan (Wafa & Tahfidz) per Guru + Jenjang
      var monMissingCount = 0;
      var hasLegacyGroupSubmitted = !!submittedMonitoringLegacyKeys[gKey];
      studentObjs.forEach(function(st) {
        var isStMonDone = Boolean(
          (st.id && submittedMonitoringStudentIds[st.id.toLowerCase()]) ||
          (st.cleanName && submittedMonitoringStudentNames[st.cleanName]) ||
          hasLegacyGroupSubmitted
        );
        if (!isStMonDone) monMissingCount++;
      });

      var isMonitoringSubmitted = (studentObjs.length > 0 && monMissingCount === 0);

      if (isMonitoringSubmitted) {
        completedMonitoringCount++;
      } else {
        var isMatchTeacherMon = (userRole === 'admin') || (grp.idGuru === targetUserGuruId);
        if (isMatchTeacherMon) {
          pendingMonitoringList.push({
            idGuru: grp.idGuru,
            namaGuru: grp.namaGuru,
            idKelas: grp.jenjangKey,
            namaKelas: grp.namaKelas,
            jenjangKey: grp.jenjangKey,
            jenjangDigit: grp.jenjangDigit,
            rombelInfo: rombelInfo,
            studentCount: grp.studentCount,
            unsubmittedCount: monMissingCount
          });
        }
      }

      // Hitung kelengkapan Asesmen QA per Guru + Jenjang
      var unassessedCount = 0;
      studentObjs.forEach(function(st) {
        var isStQADone = Boolean(
          (st.id && assessedQASiswaIds[st.id.toLowerCase()]) ||
          (st.cleanName && assessedQASiswaNames[st.cleanName])
        );
        if (!isStQADone) unassessedCount++;
      });

      var isQAGroupCompleted = (studentObjs.length > 0 && unassessedCount === 0);

      if (isQAGroupCompleted) {
        completedQAGroupsCount++;
      } else {
        var isMatchTeacherQA = (userRole === 'admin') || (grp.idGuru === targetUserGuruId);
        if (isMatchTeacherQA) {
          pendingQAList.push({
            idGuru: grp.idGuru,
            namaGuru: grp.namaGuru,
            idKelas: grp.jenjangKey,
            namaKelas: grp.namaKelas,
            jenjangKey: grp.jenjangKey,
            jenjangDigit: grp.jenjangDigit,
            rombelInfo: rombelInfo,
            kCanon: grp.jenjangKey,
            studentCount: grp.studentCount,
            unassessedCount: unassessedCount
          });
        }
      }
    });

    var sortPendingByGuruJenjang = function(a, b) {
      var gCmp = String(a.namaGuru || '').localeCompare(String(b.namaGuru || ''), 'id', { sensitivity: 'base' });
      if (gCmp !== 0) return gCmp;
      return (a.jenjangDigit || 99) - (b.jenjangDigit || 99);
    };
    pendingMonitoringList.sort(sortPendingByGuruJenjang);
    pendingQAList.sort(sortPendingByGuruJenjang);

    var brandingPesan = (typeof getBrandingSettings === 'function') ? getBrandingSettings() : {};
    var namaSekolahWa = String(brandingPesan.namaSekolah || brandingPesan.headerSubtitle || 'SDIT Robbani').trim();

    var drafWaMonitoring = '';
    var drafWaQA = '';
    if (userRole === 'admin' && pendingMonitoringList.length > 0) {
      drafWaMonitoring = 'Assalamu\'alaikum wr. wb. Bapak/Ibu Guru Al-Qur\'an ' + namaSekolahWa + '. Mengingatkan kembali bahwa saat ini telah memasuki periode evaluasi bulanan (' + currentDay + ' ' + targetBulan + '). Mohon kesediaannya untuk melengkapi rekapitulasi capaian monitoring bulanan Wafa & Tahfidz melalui aplikasi sebelum akhir bulan. Terima kasih atas dedikasi dan bimbingannya. Barakallahu fiikum.';
    }
    if (userRole === 'admin' && pendingQAList.length > 0) {
      drafWaQA = 'Assalamu\'alaikum wr. wb. Pengingat Asesmen Penjaminan Mutu (QA) Al-Qur\'an 5 Indikator ' + namaSekolahWa + ' untuk periode ' + targetBulan + ' saat ini telah dapat diisi melalui menu Input Asesmen QA. Mohon dapat diselesaikan untuk siswa binaan halaqah masing-masing. Jazakumullah khairan katsiran.';
    }

    var badgeCount = isPeriodActive ? (pendingMonitoringList.length + pendingQAList.length) : 0;

    return {
      status: 'success',
      isPeriodActive: isPeriodActive,
      currentDay: currentDay,
      targetBulan: targetBulan,
      userRole: userRole,
      badgeCount: badgeCount,
      monitoring: {
        totalGroups: totalGroupsCount,
        completedGroups: completedMonitoringCount,
        pendingCount: pendingMonitoringList.length,
        isCompleted: (pendingMonitoringList.length === 0),
        pendingList: pendingMonitoringList,
        drafWa: drafWaMonitoring
      },
      qa: {
        totalGroups: totalGroupsCount,
        completedGroups: completedQAGroupsCount,
        pendingCount: pendingQAList.length,
        isCompleted: (pendingQAList.length === 0),
        pendingList: pendingQAList,
        drafWa: drafWaQA
      }
    };
  } catch (err) {
    Logger.log('Error getPesanNotificationData: ' + err.toString());
    return {
      status: 'error',
      message: err.toString(),
      isPeriodActive: false,
      badgeCount: 0,
      monitoring: { pendingList: [], isCompleted: true },
      qa: { pendingList: [], isCompleted: true }
    };
  }
}

/* ========================================================================== */
/* 5. MANAJEMEN TARGET KURIKULUM BULANAN (PER JENJANG, DINAMIS ADMIN)        */
/* ========================================================================== */

function resolveCalendarYearFromAcademicYear(bulanStr, tahunAjaranStr) {
  var mLow = String(bulanStr || '').trim().toLowerCase();
  var match = String(tahunAjaranStr || '').match(/(\d{4})\s*\/\s*(\d{4})/);
  var firstYear = match ? parseInt(match[1], 10) : new Date().getFullYear();
  var secondYear = match ? parseInt(match[2], 10) : (firstYear + 1);

  var oddSemMonths = ['juli', 'agustus', 'september', 'oktober', 'november', 'desember', 'july', 'august', 'october', 'december'];
  if (oddSemMonths.indexOf(mLow) !== -1) {
    return String(firstYear);
  }
  return String(secondYear);
}

function computeAcademicYearFromTargetRow(bulanStr, tahunVal) {
  var yNum = parseInt(String(tahunVal || '').replace(/[^0-9]/g, ''), 10);
  if (isNaN(yNum) || yNum < 2000) {
    var now = new Date();
    var mNow = now.getMonth() + 1;
    var yNow = now.getFullYear();
    return (mNow >= 7) ? (yNow + '/' + (yNow + 1)) : ((yNow - 1) + '/' + yNow);
  }
  var mLow = String(bulanStr || '').trim().toLowerCase();
  var oddSemMonths = ['juli', 'agustus', 'september', 'oktober', 'november', 'desember', 'july', 'august', 'october', 'december'];
  if (oddSemMonths.indexOf(mLow) !== -1) {
    return yNum + '/' + (yNum + 1);
  }
  return (yNum - 1) + '/' + yNum;
}

function getJenjangClassesMapForTarget(ss, existingRows) {
  var sheetDict = getFastSheetDictionary(ss);
  var sheetKelas = getSheetFromDict(sheetDict, ['Data_Kelas', 'Data Kelas', 'Kelas']);
  var jenjangMap = {};
  var rawIds = [];

  if (sheetKelas && sheetKelas.getLastRow() > 1) {
    var kData = sheetKelas.getRange(2, 1, sheetKelas.getLastRow() - 1, 2).getDisplayValues();
    for (var i = 0; i < kData.length; i++) {
      var kId = String(kData[i][0] || '').trim();
      var kNama = String(kData[i][1] || '').trim();
      if (kId || kNama) rawIds.push({ id: kId || kNama, nama: kNama || kId });
    }
  }

  if (rawIds.length === 0) {
    rawIds = [
      { id: 'K-1A', nama: 'Kelas 1 A' },
      { id: 'K-1B', nama: 'Kelas 1 B' },
      { id: 'K-2A', nama: 'Kelas 2 A' },
      { id: 'K-2B', nama: 'Kelas 2 B' },
      { id: 'K-3A', nama: 'Kelas 3' }
    ];
  }

  // Petakan gaya ID_Kelas yang sudah ada di Target_Bulanan (misal K-1A vs 1A)
  var existingByCanon = {};
  (existingRows || []).forEach(function (r) {
    var rc = canonicalClassBulanan(r.idKelas);
    if (rc && !existingByCanon[rc]) existingByCanon[rc] = r.idKelas;
  });

  rawIds.forEach(function (item) {
    var canon = canonicalClassBulanan(item.id) || canonicalClassBulanan(item.nama);
    var dMatch = String(canon || item.id).match(/\d+/);
    var jNum = dMatch ? dMatch[0] : '1';
    if (!jenjangMap[jNum]) jenjangMap[jNum] = [];

    var preferredId = existingByCanon[canon] || item.id;
    if (!/^k-/i.test(preferredId) && canon) {
      preferredId = 'K-' + canon.toUpperCase();
      if (canon === '3') preferredId = existingByCanon['3'] || existingByCanon['3a'] || 'K-3A';
    }
    if (jenjangMap[jNum].indexOf(preferredId) === -1) {
      jenjangMap[jNum].push(preferredId);
    }
  });

  return jenjangMap;
}

function getOrCreateTargetBulananSheet_(ss) {
  var sheetDict = getFastSheetDictionary(ss);
  var sheet = getSheetFromDict(sheetDict, ['Target_Bulanan', 'Target Bulanan', 'Target', 'Data_Target']);
  if (!sheet) {
    sheet = ss.insertSheet('Target_Bulanan');
    sheet.getRange(1, 1, 1, 6).setValues([['ID_Target', 'Bulan', 'Tahun', 'ID_Kelas', 'Target_Wafa', 'Target_Tahfidz']]);
    sheet.getRange(1, 1, 1, 6).setBackground('#0077C5').setFontColor('#ffffff').setFontWeight('bold');
  }
  return sheet;
}

function getTargetBulananAdminList(filterBulan, filterTahunAjaran, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { data: [] });

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetDict = getFastSheetDictionary(ss);
    var sheet = getSheetFromDict(sheetDict, ['Target_Bulanan', 'Target Bulanan', 'Target', 'Data_Target']);

    var allRows = [];
    var tahunAjaranSet = { '2025/2026': true, '2026/2027': true, '2027/2028': true };

    if (sheet && sheet.getLastRow() > 1) {
      var lastCol = Math.max(sheet.getLastColumn(), 6);
      var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, lastCol).getDisplayValues();
      var headers = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0];

      var cId = 0, cBulan = 1, cTahun = 2, cKelas = 3, cWafa = 4, cTahfidz = 5;
      for (var h = 0; h < headers.length; h++) {
        var hn = normTeacher(headers[h]);
        if (hn === 'idtarget' || hn === 'id') cId = h;
        else if (hn.indexOf('bulan') !== -1) cBulan = h;
        else if (hn.indexOf('tahun') !== -1) cTahun = h;
        else if (hn.indexOf('kelas') !== -1 || hn.indexOf('jenjang') !== -1) cKelas = h;
        else if (hn.indexOf('wafa') !== -1) cWafa = h;
        else if (hn.indexOf('tahfidz') !== -1 || hn.indexOf('hafalan') !== -1) cTahfidz = h;
      }

      for (var i = 0; i < values.length; i++) {
        var row = values[i];
        var bVal = String(row[cBulan] || '').trim();
        var kVal = String(row[cKelas] || '').trim();
        if (!bVal && !kVal) continue;

        var tVal = String(row[cTahun] || '').trim();
        var taVal = computeAcademicYearFromTargetRow(bVal, tVal);
        tahunAjaranSet[taVal] = true;

        var dMatch = String(canonicalClassBulanan(kVal) || kVal).match(/\d+/);
        var jenjang = dMatch ? dMatch[0] : '1';

        allRows.push({
          rowNum: i + 2,
          idTarget: String(row[cId] || '').trim(),
          bulan: bVal,
          tahun: tVal,
          tahunAjaran: taVal,
          idKelas: kVal,
          jenjang: jenjang,
          targetWafa: String(row[cWafa] || '').trim(),
          targetTahfidz: String(row[cTahfidz] || '').trim()
        });
      }
    }

    var jenjangClassMap = getJenjangClassesMapForTarget(ss, allRows);

    var fBulan = String(filterBulan || '').trim().toLowerCase();
    var fTA = String(filterTahunAjaran || '').trim();
    var groupedMap = {};
    var groupedList = [];

    allRows.forEach(function (r) {
      var matchB = (!fBulan || fBulan === 'semua' || r.bulan.toLowerCase() === fBulan);
      var matchTA = (!fTA || fTA === 'Semua' || r.tahunAjaran === fTA);
      if (!matchB || !matchTA) return;

      var gKey = r.bulan.toLowerCase() + '||' + r.tahunAjaran + '||' + r.jenjang;
      if (!groupedMap[gKey]) {
        groupedMap[gKey] = {
          bulan: r.bulan,
          tahun: r.tahun,
          tahunAjaran: r.tahunAjaran,
          jenjang: r.jenjang,
          kelasList: [],
          idTargets: [],
          targetWafa: r.targetWafa,
          targetTahfidz: r.targetTahfidz
        };
        groupedList.push(groupedMap[gKey]);
      }
      if (r.idKelas && groupedMap[gKey].kelasList.indexOf(r.idKelas) === -1) {
        groupedMap[gKey].kelasList.push(r.idKelas);
      }
      if (r.idTarget) groupedMap[gKey].idTargets.push(r.idTarget);
      if (!groupedMap[gKey].targetWafa && r.targetWafa) groupedMap[gKey].targetWafa = r.targetWafa;
      if (!groupedMap[gKey].targetTahfidz && r.targetTahfidz) groupedMap[gKey].targetTahfidz = r.targetTahfidz;
    });

    var monthOrder = ['juli', 'agustus', 'september', 'oktober', 'november', 'desember', 'januari', 'februari', 'maret', 'april', 'mei', 'juni'];
    groupedList.sort(function (a, b) {
      if (a.tahunAjaran !== b.tahunAjaran) return a.tahunAjaran.localeCompare(b.tahunAjaran);
      var mA = monthOrder.indexOf(a.bulan.toLowerCase());
      var mB = monthOrder.indexOf(b.bulan.toLowerCase());
      if (mA !== mB) return (mA === -1 ? 99 : mA) - (mB === -1 ? 99 : mB);
      return parseInt(a.jenjang, 10) - parseInt(b.jenjang, 10);
    });

    return {
      status: 'success',
      grouped: groupedList,
      availableTahunAjaran: Object.keys(tahunAjaranSet).sort(),
      jenjangClassMap: jenjangClassMap
    };
  } catch (err) {
    Logger.log('Error getTargetBulananAdminList: ' + err.toString());
    return { status: 'error', message: err.toString(), grouped: [] };
  }
}

function saveTargetBulananJenjang(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload || !payload.bulan || !payload.tahunAjaran || !payload.jenjang) {
      return { status: 'error', message: 'Bulan, Tahun Ajaran, dan Jenjang wajib dipilih.' };
    }
    if (!payload.targetWafa && !payload.targetTahfidz) {
      return { status: 'error', message: 'Minimal isi salah satu target (Wafa atau Tahfidz).' };
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan target bulanan. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = getOrCreateTargetBulananSheet_(ss);

      var bulan = String(payload.bulan).trim();
      var tahunAjaran = String(payload.tahunAjaran).trim();
      var jenjang = String(payload.jenjang).trim();
      var tahunCal = resolveCalendarYearFromAcademicYear(bulan, tahunAjaran);
      var tWafa = String(payload.targetWafa || '').trim();
      var tTahfidz = String(payload.targetTahfidz || '').trim();

      var origBulan = String(payload.origBulan || '').trim();
      var origTA = String(payload.origTahunAjaran || '').trim();
      var origJenjang = String(payload.origJenjang || '').trim();
      var origTahunCal = origBulan && origTA ? resolveCalendarYearFromAcademicYear(origBulan, origTA) : '';

      var existingRows = [];
      var maxIdNum = 0;
      if (sheet.getLastRow() > 1) {
        var raw = sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getDisplayValues();
        for (var i = 0; i < raw.length; i++) {
          var rId = String(raw[i][0] || '').trim();
          var mId = rId.match(/(\d+)$/);
          if (mId) {
            var nId = parseInt(mId[1], 10);
            if (nId > maxIdNum) maxIdNum = nId;
          }
          var rBulan = String(raw[i][1] || '').trim();
          var rTahun = String(raw[i][2] || '').trim();
          var rKelas = String(raw[i][3] || '').trim();
          var dMatch = String(canonicalClassBulanan(rKelas) || rKelas).match(/\d+/);
          var rJenjang = dMatch ? dMatch[0] : '';

          existingRows.push({
            rowNum: i + 2,
            idTarget: rId,
            bulan: rBulan,
            tahun: rTahun,
            idKelas: rKelas,
            jenjang: rJenjang
          });
        }
      }

      var jenjangMap = getJenjangClassesMapForTarget(ss, existingRows);
      var classIds = (jenjangMap[jenjang] && jenjangMap[jenjang].length > 0)
        ? jenjangMap[jenjang]
        : ['K-' + jenjang + 'A'];

      // Jika sedang Edit dan periode/jenjang diubah, hapus dulu baris lama dari periode asal
      if (origBulan && origTA && origJenjang &&
          (origBulan.toLowerCase() !== bulan.toLowerCase() || origTA !== tahunAjaran || origJenjang !== jenjang)) {
        for (var delIdx = existingRows.length - 1; delIdx >= 0; delIdx--) {
          var er = existingRows[delIdx];
          if (er.bulan.toLowerCase() === origBulan.toLowerCase() &&
              (!origTahunCal || er.tahun === origTahunCal) &&
              er.jenjang === origJenjang) {
            sheet.deleteRow(er.rowNum);
          }
        }
        // Refresh daftar baris setelah penghapusan
        existingRows = [];
        if (sheet.getLastRow() > 1) {
          var rawAfter = sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getDisplayValues();
          for (var j = 0; j < rawAfter.length; j++) {
            existingRows.push({
              rowNum: j + 2,
              idTarget: String(rawAfter[j][0] || '').trim(),
              bulan: String(rawAfter[j][1] || '').trim(),
              tahun: String(rawAfter[j][2] || '').trim(),
              idKelas: String(rawAfter[j][3] || '').trim()
            });
          }
        }
      }

      var updatedCount = 0;
      var insertedCount = 0;

      classIds.forEach(function (targetKelasId) {
        var targetCanon = canonicalClassBulanan(targetKelasId);
        var matchRow = -1;
        var matchId = '';

        for (var k = 0; k < existingRows.length; k++) {
          var ex = existingRows[k];
          var exCanon = canonicalClassBulanan(ex.idKelas);
          if (ex.bulan.toLowerCase() === bulan.toLowerCase() &&
              (!ex.tahun || ex.tahun === tahunCal) &&
              (ex.idKelas.toLowerCase() === targetKelasId.toLowerCase() || (targetCanon && exCanon === targetCanon))) {
            matchRow = ex.rowNum;
            matchId = ex.idTarget;
            break;
          }
        }

        if (matchRow !== -1) {
          sheet.getRange(matchRow, 1, 1, 6).setValues([[matchId || targetKelasId, bulan, tahunCal, targetKelasId, tWafa, tTahfidz]]);
          updatedCount++;
        } else {
          maxIdNum++;
          var newId = 'TGT-' + ('000' + maxIdNum).slice(-3);
          sheet.appendRow([newId, bulan, tahunCal, targetKelasId, tWafa, tTahfidz]);
          insertedCount++;
        }
      });

      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();

      return {
        status: 'success',
        message: 'Target Jenjang ' + jenjang + ' (' + bulan + ' ' + tahunCal + ') berhasil disimpan untuk ' + classIds.length + ' rombel (' + updatedCount + ' diperbarui, ' + insertedCount + ' baru).'
      };
    });
  } catch (err) {
    Logger.log('Error saveTargetBulananJenjang: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

function deleteTargetBulananJenjang(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload || !payload.bulan || !payload.tahunAjaran || !payload.jenjang) {
      return { status: 'error', message: 'Data penghapusan tidak lengkap.' };
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk menghapus target bulanan. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheetDict = getFastSheetDictionary(ss);
      var sheet = getSheetFromDict(sheetDict, ['Target_Bulanan', 'Target Bulanan', 'Target', 'Data_Target']);
      if (!sheet || sheet.getLastRow() <= 1) {
        return { status: 'error', message: 'Sheet Target_Bulanan kosong.' };
      }

      var targetBulan = String(payload.bulan).trim().toLowerCase();
      var targetTahunCal = resolveCalendarYearFromAcademicYear(payload.bulan, payload.tahunAjaran);
      var targetJenjang = String(payload.jenjang).trim();

      var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getDisplayValues();
      var deleted = 0;

      for (var i = rows.length - 1; i >= 0; i--) {
        var rBulan = String(rows[i][1] || '').trim().toLowerCase();
        var rTahun = String(rows[i][2] || '').trim();
        var rKelas = String(rows[i][3] || '').trim();
        var dMatch = String(canonicalClassBulanan(rKelas) || rKelas).match(/\d+/);
        var rJenjang = dMatch ? dMatch[0] : '';

        if (rBulan === targetBulan && (!rTahun || rTahun === targetTahunCal) && rJenjang === targetJenjang) {
          sheet.deleteRow(i + 2);
          deleted++;
        }
      }

      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();

      return {
        status: 'success',
        message: deleted + ' baris target Jenjang ' + targetJenjang + ' (' + payload.bulan + ') berhasil dihapus.'
      };
    });
  } catch (err) {
    Logger.log('Error deleteTargetBulananJenjang: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}


