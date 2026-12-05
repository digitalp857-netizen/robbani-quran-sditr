/**
 * ============================================================================
 * SDIT ROBBANI BANJARBARU - SISTEM INTEGRASI MONITORING & JURNAL HARIAN
 * File: harian_capaian.gs (MODUL CAPAIAN SISWA, MASTER JADWAL & CETAK JURNAL F4)
 * Assistant: 🤖 ZettBOT 3.2 by Zettbos
 * ============================================================================
 */

/* ========================================================================== */
/* 4. INPUT & RIWAYAT CAPAIAN SISWA HARIAN                                    */
/* ========================================================================== */

function saveCapaian(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload || !payload.idSiswa || !payload.tanggal) {
      return { status: 'error', message: 'Siswa dan tanggal setoran wajib diisi.' };
    }
    if (auth.session.role === 'guru') {
      payload.idGuru = resolveEffectiveGuruForSession_(payload.idGuru, auth.session);
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan capaian siswa. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = findSheetFlexibleHarian(ss, ['Capaian', 'Data_Capaian', 'Capaian_Siswa']);
      if (!sheet) {
        sheet = ss.insertSheet('Capaian');
        sheet.getRange(1, 1, 1, 12).setValues([[
          'ID_Capaian', 'Tanggal', 'ID_Siswa', 'Wafa_Jilid', 'Wafa_Halaman', 'Tahfidz_Juz',
          'Tahfidz_Surah', 'Tahfidz_Ayat', 'Catatan', 'Nilai_Wafa', 'Nilai_Tahfidz', 'ID_Guru'
        ]]);
      }

      var lookupMap = getTeacherLookupMapHarian(ss);
      var guruResolved = resolveTeacherIdHarian(payload.idGuru, lookupMap);
      var newId = ('CAP-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMddHHmmss') + '-' + Math.floor(1000 + Math.random() * 9000));

      var wJilid = String(payload.wafaJilid || '').trim();
      var wHal = String(payload.wafaHalaman || '').trim();
      var hasWafa = Boolean(wJilid && wHal);

      var tJuz = String(payload.tahfidzJuz || '').trim();
      var tSurah = String(payload.tahfidzSurah || '').trim();
      var tAyat = String(payload.tahfidzAyat || '').trim();
      var hasTahfidz = Boolean(tSurah && tSurah !== '-');

      var nWafaClean = hasWafa ? String(payload.nilaiWafa || 'B').toUpperCase() : '';
      var nTahfidzClean = hasTahfidz ? String(payload.nilaiTahfidz || 'B').toUpperCase() : '';

      var newRow = [
        newId,
        String(payload.tanggal).trim(),
        String(payload.idSiswa).trim(),
        hasWafa ? wJilid : '',
        hasWafa ? wHal : '',
        hasTahfidz ? (tJuz || 'Juz 30') : '',
        hasTahfidz ? tSurah : '',
        hasTahfidz ? tAyat : '',
        String(payload.catatan || '').trim(),
        nWafaClean,
        nTahfidzClean,
        guruResolved
      ];

      sheet.appendRow(newRow);
      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();

      return { status: 'success', message: 'Capaian siswa berhasil disimpan!', id: newId };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

function updateCapaian(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload || !payload.id) {
      return { status: 'error', message: 'ID Capaian tidak valid untuk pembaruan.' };
    }
    if (auth.session.role === 'guru') {
      payload.idGuru = resolveEffectiveGuruForSession_(payload.idGuru, auth.session);
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk memperbarui capaian siswa. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = findSheetFlexibleHarian(ss, ['Capaian', 'Data_Capaian', 'Capaian_Siswa']);
      if (!sheet || sheet.getLastRow() <= 1) {
        return { status: 'error', message: 'Tabel Capaian kosong.' };
      }

      var lookupMap = getTeacherLookupMapHarian(ss);
      var lastCol = Math.max(sheet.getLastColumn(), 12);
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
        return { status: 'error', message: 'Data capaian tidak ditemukan.' };
      }

      if (auth.session.role === 'guru') {
        var rowGuruResolved = resolveTeacherIdHarian(data[rowIndex - 2][11], lookupMap);
        var sesGuruResolved = resolveTeacherIdHarian(auth.session.idGuru || auth.session.nama, lookupMap);
        if (rowGuruResolved && sesGuruResolved && rowGuruResolved !== sesGuruResolved) {
          return { status: 'error', forbidden: true, message: 'Akses ditolak: Anda tidak berhak mengubah capaian siswa guru lain.' };
        }
      }

      var guruResolved = resolveTeacherIdHarian(payload.idGuru, lookupMap);

      var wJilid = String(payload.wafaJilid || '').trim();
      var wHal = String(payload.wafaHalaman || '').trim();
      var hasWafa = Boolean(wJilid && wHal);

      var tJuz = String(payload.tahfidzJuz || '').trim();
      var tSurah = String(payload.tahfidzSurah || '').trim();
      var tAyat = String(payload.tahfidzAyat || '').trim();
      var hasTahfidz = Boolean(tSurah && tSurah !== '-');

      var nWafaClean = hasWafa ? String(payload.nilaiWafa || 'B').toUpperCase() : '';
      var nTahfidzClean = hasTahfidz ? String(payload.nilaiTahfidz || 'B').toUpperCase() : '';

      var updateData = [
        String(payload.tanggal).trim(),
        String(payload.idSiswa).trim(),
        hasWafa ? wJilid : '',
        hasWafa ? wHal : '',
        hasTahfidz ? (tJuz || 'Juz 30') : '',
        hasTahfidz ? tSurah : '',
        hasTahfidz ? tAyat : '',
        String(payload.catatan || '').trim(),
        nWafaClean,
        nTahfidzClean,
        guruResolved
      ];

      sheet.getRange(rowIndex, 2, 1, updateData.length).setValues([updateData]);
      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();

      return { status: 'success', message: 'Capaian siswa berhasil diperbarui!' };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

/**
 * Endpoint ultra-ringan untuk mengambil capaian setoran terakhir 1 siswa (Wafa & Tahfidz)
 * Menggantikan pemindaian berat pagination 200 baris saat dropdown siswa berubah.
 */
function normalizeDateKeyCapaian_(rawTgl) {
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

function getLastCapaianBySiswa(idSiswa, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { data: null });
    var targetSiswaId = String(idSiswa || '').trim();
    if (!targetSiswaId) return { status: 'error', message: 'ID Siswa tidak valid.', data: null };

    if (typeof findSheetFlexibleHarian !== 'function') {
      return { status: 'error', message: 'Helper backend belum siap.', data: null };
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetCapaian = findSheetFlexibleHarian(ss, ['Capaian', 'Data_Capaian', 'Capaian_Siswa']);
    if (!sheetCapaian || sheetCapaian.getLastRow() <= 1) {
      return { status: 'success', data: null };
    }

    var cLast = sheetCapaian.getLastRow();
    var cacheVer = (typeof getAppCacheVersion === 'function') ? getAppCacheVersion() : '1';
    var cacheKey = (typeof buildSafeCacheKey_ === 'function')
      ? buildSafeCacheKey_('LST_CAP_', [cacheVer, cLast, targetSiswaId])
      : ('LST_CAP_' + cacheVer + '_' + cLast + '_' + targetSiswaId);

    if (typeof cacheGetChunked_ === 'function') {
      var cached = cacheGetChunked_(cacheKey);
      if (cached && cached.status === 'success') return cached;
    }

    var cData = sheetCapaian.getRange(2, 1, cLast - 1, 12).getDisplayValues();
    var combinedLast = {
      tanggal: '',
      wafaTanggal: '',
      tahfidzTanggal: '',
      wafa: '-',
      wafaJilid: '',
      wafaHalaman: '',
      nilaiWafa: 'B',
      tahfidz: '-',
      tahfidzJuz: 'Juz 30',
      tahfidzSurah: '',
      tahfidzAyat: '',
      nilaiTahfidz: 'B'
    };
    var foundAny = false;
    var bestAnyDate = '';
    var bestAnyRow = -1;
    var bestWDate = '';
    var bestWRow = -1;
    var bestTDate = '';
    var bestTRow = -1;

    // Bandingkan tanggal + urutan baris secara independen agar input tanggal mundur tetap akurat
    for (var i = 0; i < cData.length; i++) {
      var row = cData[i];
      var sId = String(row[2] || '').trim();
      if (sId !== targetSiswaId) continue;

      foundAny = true;
      var rawTgl = String(row[1] || '').trim();
      var dateKey = normalizeDateKeyCapaian_(rawTgl);
      if (dateKey > bestAnyDate || (dateKey === bestAnyDate && i >= bestAnyRow)) {
        bestAnyDate = dateKey;
        bestAnyRow = i;
        combinedLast.tanggal = rawTgl;
      }

      var wJilid = String(row[3] || '').trim();
      var wHal = String(row[4] || '').trim();
      if (wJilid && wJilid !== '-') {
        if (dateKey > bestWDate || (dateKey === bestWDate && i >= bestWRow)) {
          bestWDate = dateKey;
          bestWRow = i;
          combinedLast.wafaTanggal = rawTgl;
          combinedLast.wafa = (typeof formatWafaDisplayBackend === 'function') ? formatWafaDisplayBackend(wJilid, wHal) : (wJilid + (wHal ? ' Hal. ' + wHal : ''));
          combinedLast.wafaJilid = wJilid;
          combinedLast.wafaHalaman = wHal;
          combinedLast.nilaiWafa = String(row[9] || 'B').trim() || 'B';
        }
      }

      var tJuz = String(row[5] || '').trim();
      var tSurah = String(row[6] || '').trim();
      var tAyat = String(row[7] || '').trim();
      if (tSurah && tSurah !== '-') {
        if (dateKey > bestTDate || (dateKey === bestTDate && i >= bestTRow)) {
          bestTDate = dateKey;
          bestTRow = i;
          combinedLast.tahfidzTanggal = rawTgl;
          combinedLast.tahfidz = tSurah + (tAyat ? ' (' + tAyat + ')' : '');
          combinedLast.tahfidzJuz = tJuz || 'Juz 30';
          combinedLast.tahfidzSurah = tSurah;
          combinedLast.tahfidzAyat = tAyat;
          combinedLast.nilaiTahfidz = String(row[10] || 'B').trim() || 'B';
        }
      }
    }

    var resObj = {
      status: 'success',
      data: foundAny ? combinedLast : null
    };

    if (typeof cachePutChunked_ === 'function') {
      cachePutChunked_(cacheKey, resObj, 600);
    }
    return resObj;
  } catch (err) {
    return { status: 'error', message: err.toString(), data: null };
  }
}

function getCapaianPagination(page, limit, filterKelas, filterNama, filterTanggal, filterBulan, idGuru, filterTanggalSelesai, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { data: [], total: 0 });
    idGuru = resolveEffectiveGuruForSession_(idGuru, auth.session);

    if (typeof findSheetFlexibleHarian !== 'function') {
      return {
        status: 'error',
        message: 'Berkas harian.gs belum terpasang atau tertimpa di Google Apps Script. Mohon salin ulang file harian.gs lalu Deploy versi baru.',
        data: [],
        total: 0
      };
    }
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetCapaian = findSheetFlexibleHarian(ss, ['Capaian', 'Data_Capaian', 'Capaian_Siswa']);
    var sheetSiswa = findSheetFlexibleHarian(ss, ['Data_Siswa', 'Data Siswa', 'Data_siswa', 'Siswa']);

    if (!sheetCapaian || sheetCapaian.getLastRow() <= 1) {
      return { status: 'success', data: [], total: 0 };
    }

    var cLast = sheetCapaian.getLastRow();
    var p = parseInt(page, 10) || 1;
    var l = parseInt(limit, 10) || 15;
    var cacheVer = (typeof getAppCacheVersion === 'function') ? getAppCacheVersion() : '1';
    var cacheKey = (typeof buildSafeCacheKey_ === 'function')
      ? buildSafeCacheKey_('CAPAIAN_P_', [cacheVer, cLast, p, l, filterKelas, filterNama, filterTanggal, filterBulan, idGuru, filterTanggalSelesai])
      : ('CAPAIAN_P_' + cacheVer + '_' + cLast + '_' + p + '_' + l + '_' + filterKelas);

    if (typeof cacheGetChunked_ === 'function') {
      var cachedP = cacheGetChunked_(cacheKey);
      if (cachedP && cachedP.status === 'success') {
        return cachedP;
      }
    }

    var lookupMap = getTeacherLookupMapHarian(ss);
    var siswaMap = {};
    if (sheetSiswa && sheetSiswa.getLastRow() > 1) {
      var sCols = getStudentColIndicesHarian(sheetSiswa);
      var maxColFetch = Math.max(sheetSiswa.getLastColumn(), 6);
      var sData = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, maxColFetch).getDisplayValues();
      for (var s = 0; s < sData.length; s++) {
        var rawCapNama = String(sData[s][sCols.nama] || '').trim();
        siswaMap[String(sData[s][sCols.id]).trim()] = {
          nama: (typeof formatStudentNameTitleCaseBackend === 'function') ? formatStudentNameTitleCaseBackend(rawCapNama) : rawCapNama,
          guru: resolveTeacherIdHarian(sData[s][sCols.guru], lookupMap),
          kelas: sData[s][sCols.kelas]
        };
      }
    }

    var cData = sheetCapaian.getRange(2, 1, sheetCapaian.getLastRow() - 1, 12).getDisplayValues();
    var targetKelas = canonicalClassHarian(filterKelas);
    var targetNama = String(filterNama || '').toLowerCase().trim();
    var targetGuruResolved = (!idGuru || idGuru === 'Semua') ? '' : resolveTeacherIdHarian(idGuru, lookupMap);
    var targetBulan = String(filterBulan || '').trim();

    var filtered = [];

    for (var i = cData.length - 1; i >= 0; i--) {
      var row = cData[i];
      var sId = String(row[2] || '').trim();
      var sObj = siswaMap[sId] || { nama: sId, guru: row[11], kelas: '-' };

      var rKelas = canonicalClassHarian(sObj.kelas);
      var rNama = String(sObj.nama || '').toLowerCase();
      var rIdLower = sId.toLowerCase();
      var rGuru = resolveTeacherIdHarian(sObj.guru || row[11] || '', lookupMap);
      var rTgl = String(row[1] || '').trim();

      var matchK = (typeof isClassOrJenjangMatchHarian === 'function')
        ? isClassOrJenjangMatchHarian(sObj.kelas, filterKelas)
        : (!targetKelas || canonicalClassHarian(sObj.kelas) === targetKelas);
      var matchN = !targetNama || rNama.indexOf(targetNama) !== -1 || rIdLower === targetNama;
      var matchG = !targetGuruResolved || rGuru === targetGuruResolved || !rGuru;

      var matchB = true;
      if (targetBulan) {
        var dObj = parseDateRobustHarian(rTgl);
        if (dObj) {
          var mNum = dObj.getMonth() + 1;
          var mStr = (mNum < 10 ? '0' : '') + mNum;
          matchB = (mStr === targetBulan || String(mNum) === targetBulan);
        }
      }

      var matchDate = true;
      if (filterTanggal && filterTanggalSelesai) {
        var dRow = parseDateRobustHarian(rTgl);
        var dStart = parseDateRobustHarian(filterTanggal);
        var dEnd = parseDateRobustHarian(filterTanggalSelesai);
        if (dRow && dStart && dEnd) {
          dStart.setHours(0, 0, 0, 0);
          dEnd.setHours(23, 59, 59, 999);
          matchDate = (dRow >= dStart && dRow <= dEnd);
        } else {
          var sRow = String(rTgl).trim();
          matchDate = (sRow >= String(filterTanggal).trim() && sRow <= String(filterTanggalSelesai).trim());
        }
      } else if (filterTanggal) {
        matchDate = isSameDateHarian(rTgl, filterTanggal);
      }

      if (matchK && matchN && matchG && matchB && matchDate) {
        var wJilid = String(row[3] || '').trim();
        var wHal = String(row[4] || '').trim();
        var hasWafa = Boolean(wJilid && wJilid !== '-');

        var tJuz = String(row[5] || '').trim();
        var tSurah = String(row[6] || '').trim();
        var tAyat = String(row[7] || '').trim();
        var hasTahfidz = Boolean(tSurah && tSurah !== '-');

        filtered.push({
          id: row[0],
          tanggal: rTgl,
          idSiswa: sId,
          namaSiswa: sObj.nama,
          kelas: formatClassDisplayName(sObj.kelas),
          wafa: hasWafa ? ((typeof formatWafaDisplayBackend === 'function') ? formatWafaDisplayBackend(wJilid, wHal) : (wJilid + (wHal ? ' Hal. ' + wHal : ''))) : '-',
          wafaJilid: hasWafa ? wJilid : '',
          wafaHalaman: hasWafa ? wHal : '',
          nilaiWafa: hasWafa ? (row[9] || 'B') : '-',
          tahfidz: hasTahfidz ? (tSurah + (tAyat ? ' (' + tAyat + ')' : '')) : '-',
          tahfidzJuz: hasTahfidz ? tJuz : '',
          tahfidzSurah: hasTahfidz ? tSurah : '',
          tahfidzAyat: hasTahfidz ? tAyat : '',
          nilaiTahfidz: hasTahfidz ? (row[10] || 'B') : '-',
          catatan: row[8] || '-'
        });
      }
    }

    var p = parseInt(page, 10) || 1;
    var l = parseInt(limit, 10) || 15;
    var start = (p - 1) * l;
    var paged = filtered.slice(start, start + l);

    var resCapaian = { status: 'success', data: paged, total: filtered.length };
    if (typeof cachePutChunked_ === 'function') {
      cachePutChunked_(cacheKey, resCapaian, 300);
    }
    return resCapaian;
  } catch (err) {
    return { status: 'error', message: err.toString(), data: [], total: 0 };
  }
}

function getSiswaBelumSetor(filterKelas, tanggal, idGuru, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { data: [] });
    idGuru = resolveEffectiveGuruForSession_(idGuru, auth.session);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetSiswa = findSheetFlexibleHarian(ss, ['Data_Siswa', 'Data Siswa', 'Data_siswa', 'Siswa']);
    var sheetCapaian = findSheetFlexibleHarian(ss, ['Capaian', 'Data_Capaian', 'Capaian_Siswa']);

    var lookupMap = getTeacherLookupMapHarian(ss);
    var targetDate = String(tanggal || Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd')).trim();
    var targetKelas = canonicalClassHarian(filterKelas);
    var targetGuruResolved = (!idGuru || idGuru === 'Semua') ? '' : resolveTeacherIdHarian(idGuru, lookupMap);

    var siswaList = [];
    if (sheetSiswa && sheetSiswa.getLastRow() > 1) {
      var sCols = getStudentColIndicesHarian(sheetSiswa);
      var maxColFetch = Math.max(sheetSiswa.getLastColumn(), 6);
      var sData = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, maxColFetch).getDisplayValues();
      for (var i = 0; i < sData.length; i++) {
        var sId = String(sData[i][sCols.id] || '').trim();
        var sNama = String(sData[i][sCols.nama] || '').trim();
        var sGuru = String(sData[i][sCols.guru] || '').trim();
        var sKelas = String(sData[i][sCols.kelas] || '').trim();

        var sGuruResolved = resolveTeacherIdHarian(sGuru, lookupMap);
        var matchK = (typeof isClassOrJenjangMatchHarian === 'function')
          ? isClassOrJenjangMatchHarian(sKelas, filterKelas)
          : (!targetKelas || canonicalClassHarian(sKelas) === targetKelas);
        var matchG = !targetGuruResolved || sGuruResolved === targetGuruResolved;

        if (matchK && matchG && sNama) {
          var dispBelumNama = (typeof formatStudentNameTitleCaseBackend === 'function') ? formatStudentNameTitleCaseBackend(sNama) : sNama;
          siswaList.push({ id: sId, nama: dispBelumNama, kelas: formatClassDisplayName(sKelas) });
        }
      }
    }

    var setorMap = {};
    if (sheetCapaian && sheetCapaian.getLastRow() > 1) {
      var cData = sheetCapaian.getRange(2, 1, sheetCapaian.getLastRow() - 1, 3).getDisplayValues();
      for (var c = 0; c < cData.length; c++) {
        if (isSameDateHarian(String(cData[c][1]).trim(), targetDate)) {
          setorMap[String(cData[c][2]).trim()] = true;
        }
      }
    }

    var belumSetor = siswaList.filter(function (s) {
      return !setorMap[s.id];
    });

    return {
      status: 'success',
      data: belumSetor,
      totalBelum: belumSetor.length,
      tanggal: targetDate
    };
  } catch (err) {
    return { status: 'error', message: err.toString(), data: [], totalBelum: 0 };
  }
}

/* ========================================================================== */
/* 5. MASTER JADWAL MENGAJAR & JAM DINAMIS PER GURU                          */
/* ========================================================================== */

function getMasterJadwal(idGuru, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { data: [] });
    idGuru = resolveEffectiveGuruForSession_(idGuru, auth.session);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = findSheetFlexibleHarian(ss, ['Jadwal', 'Data_Jadwal', 'Master_Jadwal']);
    if (!sheet || sheet.getLastRow() <= 1) {
      return { status: 'success', data: [] };
    }

    var lookupMap = getTeacherLookupMapHarian(ss);
    var targetGuruResolved = (!idGuru || idGuru === 'Semua') ? '' : resolveTeacherIdHarian(idGuru, lookupMap);
    var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getDisplayValues();
    var result = [];

    for (var i = 0; i < data.length; i++) {
      var row = data[i];
      var jId = row[0];
      var jKelas = row[1];
      var jMulai = row[2];
      var jSelesai = row[3];
      var jHari = row[4];
      var jGuru = String(row[5] || '').trim();
      var jGuruResolved = resolveTeacherIdHarian(jGuru, lookupMap);

      var matchGuru = !targetGuruResolved || jGuruResolved === targetGuruResolved;

      if (matchGuru && jKelas) {
        result.push({
          id: jId,
          kelas: formatClassDisplayName(jKelas),
          jamMulai: jMulai,
          jamSelesai: jSelesai,
          hari: jHari,
          idGuru: jGuruResolved,
          label: jMulai + ' - ' + jSelesai + ' (' + jHari + ')'
        });
      }
    }

    return { status: 'success', data: result };
  } catch (err) {
    Logger.log('Error getMasterJadwal: ' + err.toString());
    return { status: 'error', message: err.toString(), data: [] };
  }
}

function saveJadwalRecord(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload || !payload.kelas || !payload.hari || !payload.jamMulai || !payload.jamSelesai) {
      return { status: 'error', message: 'Harap lengkapi kelas, hari, jam mulai, dan jam selesai.' };
    }
    if (auth.session.role === 'guru') {
      payload.idGuru = resolveEffectiveGuruForSession_(payload.idGuru, auth.session);
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan jadwal. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = findSheetFlexibleHarian(ss, ['Jadwal', 'Data_Jadwal', 'Master_Jadwal']);
      if (!sheet) {
        sheet = ss.insertSheet('Jadwal');
        sheet.getRange(1, 1, 1, 6).setValues([['ID_Jadwal', 'Kelas', 'Jam_Mulai', 'Jam_Selesai', 'Hari', 'ID_Guru']]);
      }

      var lookupMap = getTeacherLookupMapHarian(ss);
      var guruResolved = resolveTeacherIdHarian(payload.idGuru, lookupMap);
      var newId = ('JAD-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMddHHmmss') + '-' + Math.floor(1000 + Math.random() * 9000));

      var newRow = [
        newId,
        String(payload.kelas).trim(),
        String(payload.jamMulai).trim(),
        String(payload.jamSelesai).trim(),
        String(payload.hari).trim(),
        guruResolved
      ];

      sheet.appendRow(newRow);
      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();

      return { status: 'success', message: 'Jadwal mengajar berhasil ditambahkan!', id: newId };
    });
  } catch (err) {
    Logger.log('Error saveJadwalRecord: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

function updateJadwalRecord(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload || !payload.id || !payload.kelas || !payload.hari || !payload.jamMulai || !payload.jamSelesai) {
      return { status: 'error', message: 'Harap lengkapi semua field jadwal.' };
    }
    if (auth.session.role === 'guru') {
      payload.idGuru = resolveEffectiveGuruForSession_(payload.idGuru, auth.session);
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk memperbarui jadwal. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = findSheetFlexibleHarian(ss, ['Jadwal', 'Data_Jadwal', 'Master_Jadwal']);
      if (!sheet || sheet.getLastRow() <= 1) {
        return { status: 'error', message: 'Tabel Jadwal kosong.' };
      }

      var lookupMap = getTeacherLookupMapHarian(ss);
      var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getDisplayValues();
      var targetId = String(payload.id).trim().toLowerCase();
      var rowIndex = -1;

      for (var i = 0; i < data.length; i++) {
        if (String(data[i][0] || '').trim().toLowerCase() === targetId) {
          rowIndex = i + 2;
          break;
        }
      }

      if (rowIndex === -1) {
        return { status: 'error', message: 'Data sesi jadwal tidak ditemukan.' };
      }

      if (auth.session.role === 'guru') {
        var rowGuruResolved = resolveTeacherIdHarian(data[rowIndex - 2][5], lookupMap);
        var sesGuruResolved = resolveTeacherIdHarian(auth.session.idGuru || auth.session.nama, lookupMap);
        if (rowGuruResolved && sesGuruResolved && rowGuruResolved !== sesGuruResolved) {
          return { status: 'error', forbidden: true, message: 'Akses ditolak: Anda tidak berhak mengubah jadwal guru lain.' };
        }
      }

      var guruResolved = resolveTeacherIdHarian(payload.idGuru, lookupMap);

      var updateData = [
        String(payload.kelas).trim(),
        String(payload.jamMulai).trim(),
        String(payload.jamSelesai).trim(),
        String(payload.hari).trim(),
        guruResolved
      ];

      sheet.getRange(rowIndex, 2, 1, updateData.length).setValues([updateData]);
      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();

      return { status: 'success', message: 'Sesi jadwal berhasil diperbarui!' };
    });
  } catch (err) {
    Logger.log('Error updateJadwalRecord: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

function deleteJadwalRecord(idJadwal, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return auth.errorRes;
    if (!idJadwal) {
      return { status: 'error', message: 'ID Jadwal tidak valid.' };
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk menghapus jadwal. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = findSheetFlexibleHarian(ss, ['Jadwal', 'Data_Jadwal', 'Master_Jadwal']);
      if (!sheet || sheet.getLastRow() <= 1) {
        return { status: 'error', message: 'Tabel Jadwal kosong.' };
      }

      var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getDisplayValues();
      var targetId = String(idJadwal).trim().toLowerCase();
      var rowIndex = -1;

      for (var i = 0; i < data.length; i++) {
        if (String(data[i][0] || '').trim().toLowerCase() === targetId) {
          rowIndex = i + 2;
          break;
        }
      }

      if (rowIndex === -1) {
        return { status: 'error', message: 'Data jadwal tidak ditemukan.' };
      }

      if (auth.session.role === 'guru') {
        var lookupMap = getTeacherLookupMapHarian(ss);
        var rowGuruResolved = resolveTeacherIdHarian(data[rowIndex - 2][5], lookupMap);
        var sesGuruResolved = resolveTeacherIdHarian(auth.session.idGuru || auth.session.nama, lookupMap);
        if (rowGuruResolved && sesGuruResolved && rowGuruResolved !== sesGuruResolved) {
          return { status: 'error', forbidden: true, message: 'Akses ditolak: Anda tidak berhak menghapus jadwal guru lain.' };
        }
      }

      sheet.deleteRow(rowIndex);
      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();

      return { status: 'success', message: 'Sesi jadwal berhasil dihapus!' };
    });
  } catch (err) {
    Logger.log('Error deleteJadwalRecord: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

function getJamMengajarOptions(idGuru, kelas, hari, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { options: [], autoMatchedJam: '' });
    idGuru = resolveEffectiveGuruForSession_(idGuru, auth.session);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = findSheetFlexibleHarian(ss, ['Jadwal', 'Data_Jadwal', 'Master_Jadwal']);
    if (!sheet || sheet.getLastRow() <= 1) {
      return { status: 'success', options: [], autoMatchedJam: '' };
    }

    var lookupMap = getTeacherLookupMapHarian(ss);
    var targetGuruResolved = (!idGuru || idGuru === 'Semua') ? '' : resolveTeacherIdHarian(idGuru, lookupMap);
    var targetKelas = canonicalClassHarian(kelas);
    var targetHari = String(hari || '').trim().toLowerCase();

    var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getDisplayValues();
    var options = [];
    var autoMatchedJam = '';

    for (var i = 0; i < data.length; i++) {
      var row = data[i];
      var rKelas = canonicalClassHarian(row[1]);
      var rMulai = row[2];
      var rSelesai = row[3];
      var rHari = String(row[4] || '').trim();
      var rGuru = String(row[5] || '').trim();
      var rGuruResolved = resolveTeacherIdHarian(rGuru, lookupMap);

      var matchGuru = !targetGuruResolved || rGuruResolved === targetGuruResolved;
      var matchKelas = (typeof isClassOrJenjangMatchHarian === 'function')
        ? isClassOrJenjangMatchHarian(row[1], kelas)
        : (!targetKelas || rKelas === targetKelas);

      if (matchGuru && matchKelas && rMulai && rSelesai) {
        var labelJam = rMulai + ' - ' + rSelesai + ' (' + rHari + ')';
        var valueJam = rMulai + ' - ' + rSelesai;

        options.push({
          value: valueJam,
          label: labelJam,
          hari: rHari
        });

        if (targetHari && rHari.toLowerCase() === targetHari && !autoMatchedJam) {
          autoMatchedJam = valueJam;
        }
      }
    }

    return {
      status: 'success',
      options: options,
      autoMatchedJam: autoMatchedJam
    };
  } catch (err) {
    Logger.log('Error getJamMengajarOptions: ' + err.toString());
    return { status: 'error', message: err.toString(), options: [], autoMatchedJam: '' };
  }
}

function detectImageMimeFromBytes(bytes) {
  if (!bytes || bytes.length < 4) return '';
  var b0 = bytes[0] & 0xFF;
  var b1 = bytes[1] & 0xFF;
  var b2 = bytes[2] & 0xFF;
  var b3 = bytes[3] & 0xFF;
  if (b0 === 0x89 && b1 === 0x50 && b2 === 0x4E && b3 === 0x47) return 'image/png';
  if (b0 === 0xFF && b1 === 0xD8 && b2 === 0xFF) return 'image/jpeg';
  if (b0 === 0x47 && b1 === 0x49 && b2 === 0x46) return 'image/gif';
  if (b0 === 0x52 && b1 === 0x49 && b2 === 0x46 && b3 === 0x46) return 'image/webp';
  return '';
}

function getLogoDataUriCached(url, cacheKey) {
  try {
    var cache = CacheService.getScriptCache();
    var effKey = cacheKey + '_V2';
    var cached = cache.get(effKey);
    if (cached && cached.indexOf('data:image/') === 0) return cached;

    var driveId = '';
    var idMatch = String(url || '').match(/\/d\/([a-zA-Z0-9_-]+)/) || String(url || '').match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (idMatch && idMatch[1]) driveId = idMatch[1];

    var candidates = [url];
    if (driveId) {
      candidates = [
        'https://lh3.googleusercontent.com/d/' + driveId + '=w800',
        url,
        'https://drive.google.com/thumbnail?id=' + driveId + '&sz=w1000',
        'https://drive.google.com/uc?export=download&id=' + driveId
      ];
    }

    for (var i = 0; i < candidates.length; i++) {
      try {
        var resp = UrlFetchApp.fetch(candidates[i], { muteHttpExceptions: true, followRedirects: true });
        if (resp.getResponseCode() === 200) {
          var headers = resp.getHeaders() || {};
          var rawCt = headers['Content-Type'] || headers['content-type'] || '';
          var cleanCt = String(rawCt).split(';')[0].trim().toLowerCase();
          var bytes = resp.getContent();
          var sniffedCt = detectImageMimeFromBytes(bytes);

          if (cleanCt.indexOf('image/') === 0 || sniffedCt) {
            var mime = (cleanCt.indexOf('image/') === 0) ? cleanCt : sniffedCt;
            var dataUri = 'data:' + mime + ';base64,' + Utilities.base64Encode(bytes);
            if (dataUri.length < 95000) {
              cache.put(effKey, dataUri, 21600);
            }
            return dataUri;
          }
        }
      } catch (fetchErr) {
        Logger.log('getLogoDataUriCached candidate failed: ' + candidates[i] + ' -> ' + fetchErr.toString());
      }
    }
  } catch (e) {
    Logger.log('getLogoDataUriCached error: ' + e.toString());
  }
  return url;
}

function generateJurnalPDFServer(kelas, tglMulai, tglSelesai, settings, idGuru, namaGuru, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return auth.errorRes;
    if (auth.session.role === 'guru') {
      idGuru = resolveEffectiveGuruForSession_(idGuru, auth.session);
      namaGuru = auth.session.nama || namaGuru;
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var lookupMap = getTeacherLookupMapHarian(ss);
    var targetGuruResolved = (idGuru && idGuru !== 'Semua') ? resolveTeacherIdHarian(idGuru, lookupMap) : '';

    var displayTeacherName = String(namaGuru || '').trim();
    if (!displayTeacherName && targetGuruResolved) {
      var sGuru = findSheetFlexibleHarian(ss, ['Data_Guru', 'Data Guru', 'Guru']);
      if (sGuru && sGuru.getLastRow() > 1) {
        var gData = sGuru.getRange(2, 1, sGuru.getLastRow() - 1, 2).getDisplayValues();
        for (var g = 0; g < gData.length; g++) {
          if (resolveTeacherIdHarian(gData[g][0], lookupMap) === targetGuruResolved) {
            displayTeacherName = gData[g][1];
            break;
          }
        }
      }
    }
    if (!displayTeacherName) {
      displayTeacherName = (idGuru && idGuru !== 'Semua') ? idGuru : 'Guru Pengajar';
    }

    var res = getJurnalPagination(1, 1000, kelas, tglMulai, targetGuruResolved, tglSelesai, authToken);
    var data = res.data || [];

    var now = new Date();
    var indoMonths = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var dNow = now.getDate() + ' ' + indoMonths[now.getMonth()] + ' ' + now.getFullYear();

    var namaKepsek = (settings && settings.namaKepalaSekolah) ? settings.namaKepalaSekolah : '';
    var nipKepsek = (settings && settings.nipKepalaSekolah) ? 'NIP/NPY. ' + settings.nipKepalaSekolah : '';
    var namaWaka = (settings && settings.namaWakaAlquran) ? settings.namaWakaAlquran : '';
    var nipWaka = (settings && settings.nipWakaAlquran) ? 'NIP/NPY. ' + settings.nipWakaAlquran : '';

    var brandingJurnal = (typeof getBrandingSettings === 'function') ? getBrandingSettings() : {};
    var namaSekolahJurnal = String(brandingJurnal.namaSekolah || brandingJurnal.headerSubtitle || 'SDIT Robbani').trim();
    var safeNamaSekolahJurnal = namaSekolahJurnal.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    var jabatanKepsekJurnal = /^kepala\b/i.test(namaSekolahJurnal) ? safeNamaSekolahJurnal : ('Kepala ' + safeNamaSekolahJurnal);
    var urlLogoDokumenJurnal = brandingJurnal.logoDokumenUrl || 'https://lh3.googleusercontent.com/d/1jGtDm05O5l_GZ0iqKQ1JYJTef5GGraY0';
    var urlLogoWafaJurnal = brandingJurnal.logoWafaUrl || 'https://lh3.googleusercontent.com/d/1dVXUFJPAsLKqM2ni8Tw1K-qKi1OKTWGi';
    var makeLogoCacheKeyJurnal = function(prefix, rawUrl) {
      var s = String(rawUrl || '');
      var h = 0;
      for (var i = 0; i < s.length; i++) {
        h = ((h << 5) - h) + s.charCodeAt(i);
        h = h & h;
      }
      return prefix + '_' + Math.abs(h).toString(36) + '_' + s.length;
    };
    var logoRobbaniSrc = (urlLogoDokumenJurnal.indexOf('data:image/') === 0)
      ? urlLogoDokumenJurnal
      : getLogoDataUriCached(urlLogoDokumenJurnal, makeLogoCacheKeyJurnal('LOGO_DOK_PDF', urlLogoDokumenJurnal));
    var logoWafaSrc = (urlLogoWafaJurnal.indexOf('data:image/') === 0)
      ? urlLogoWafaJurnal
      : getLogoDataUriCached(urlLogoWafaJurnal, makeLogoCacheKeyJurnal('LOGO_WAFA_PDF', urlLogoWafaJurnal));

    var displayClass = kelas ? formatClassDisplayName(kelas) : 'Semua Kelas';
    var formatTglDisplay = function(dtStr) {
      if (!dtStr) return '-';
      var parts = String(dtStr).split('-');
      if (parts.length === 3 && parts[0].length === 4) {
        return parts[2] + '/' + parts[1] + '/' + parts[0];
      }
      return dtStr;
    };
    var periodeText = formatTglDisplay(tglMulai) + ' s.d ' + formatTglDisplay(tglSelesai);

    var escPdf = function(v) {
      return (typeof escapeHtmlPdfBackend_ === 'function') ? escapeHtmlPdfBackend_(v) : String(v === undefined || v === null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    };
    var tableRows = '';
    if (data.length === 0) {
      tableRows = '<tr><td colspan="8" style="text-align: center; padding: 18px; color: #555;">Tidak ada data jurnal mengajar pada rentang filter ini.</td></tr>';
    } else {
      data.forEach(function (r, idx) {
        var cleanKelasName = formatClassDisplayName(r.kelas);
        tableRows += '<tr>' +
          '<td style="text-align: center; width: 24px;">' + (idx + 1) + '</td>' +
          '<td style="text-align: center; width: 62px; white-space: nowrap;">' + escPdf(r.tanggal) + '</td>' +
          '<td style="text-align: center; width: 55px; font-weight: bold;">' + escPdf(cleanKelasName) + '</td>' +
          '<td style="text-align: center; width: 65px; white-space: nowrap;">' + escPdf(r.jam) + '</td>' +
          '<td>' + escPdf(r.murajaah) + '</td>' +
          '<td>' + escPdf(r.wafa) + '</td>' +
          '<td>' + escPdf(r.tahfidz) + '</td>' +
          '<td>' + escPdf(r.catatan) + '</td>' +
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
        '.meta-label { font-weight: bold; width: 105px; color: #000; }' +
        '.meta-colon { font-weight: bold; width: 10px; text-align: center; color: #000; }' +
        '.meta-val { font-weight: bold; color: #000; text-transform: uppercase; }' +
        'table.data-table { width: 100%; border-collapse: collapse; margin-top: 4px; font-size: 7.5pt; }' +
        'table.data-table th, table.data-table td { border: 0.5pt solid #222; padding: 4.5px 5.5px; vertical-align: middle; }' +
        'table.data-table th { background-color: #f1f5f9; text-transform: uppercase; font-weight: bold; text-align: center; }' +
        '.sign-container { margin-top: 24px; display: flex; justify-content: space-between; page-break-inside: avoid; }' +
        '.sign-box { width: 200px; text-align: center; font-size: 8pt; }' +
      '</style>' +
      '</head><body>' +
      '<table class="kop-table">' +
        '<tr>' +
          '<td style="width: 75px; text-align: left; vertical-align: middle;">' +
            '<img src="' + logoRobbaniSrc + '" style="height: 54px; max-width: 75px; object-fit: contain;" alt="' + safeNamaSekolahJurnal + '">' +
          '</td>' +
          '<td class="kop-center">' +
            '<h2>' + safeNamaSekolahJurnal + '</h2>' +
            '<h3>REKAPITULASI JURNAL MENGAJAR AL-QUR\'AN</h3>' +
            '<p>Rentang: ' + escPdf(periodeText) + ' &bull; TP 2026/2027</p>' +
          '</td>' +
          '<td style="width: 75px; text-align: right; vertical-align: middle;">' +
            '<img src="' + logoWafaSrc + '" style="height: 50px; max-width: 75px; object-fit: contain;" alt="Wafa">' +
          '</td>' +
        '</tr>' +
      '</table>' +
      '<table class="meta-table">' +
        '<tr>' +
          '<td class="meta-label">NAMA PENGAJAR</td>' +
          '<td class="meta-colon">:</td>' +
          '<td class="meta-val">' + escPdf(displayTeacherName) + '</td>' +
        '</tr>' +
        '<tr>' +
          '<td class="meta-label">KELAS BINAAN</td>' +
          '<td class="meta-colon">:</td>' +
          '<td class="meta-val">' + escPdf(displayClass) + '</td>' +
        '</tr>' +
      '</table>' +
      '<table class="data-table">' +
        '<thead>' +
          '<tr>' +
            '<th style="width:24px;">No</th>' +
            '<th style="width:62px;">Tanggal</th>' +
            '<th style="width:55px;">Kelas</th>' +
            '<th style="width:65px;">Jam</th>' +
            '<th>Surah Muraja\'ah</th>' +
            '<th>Materi Wafa</th>' +
            '<th>Materi Tahfidz</th>' +
            '<th>Catatan / Evaluasi</th>' +
          '</tr>' +
        '</thead>' +
        '<tbody>' + tableRows + '</tbody>' +
      '</table>' +
      buildPdfSignatureBlockHtmlBackend(kelas, settings, jabatanKepsekJurnal, 'Banjarbaru, ' + dNow) +
      '</body></html>';

    var blob = Utilities.newBlob(htmlDoc, 'text/html', 'jurnal.html').getAs('application/pdf');
    var base64 = Utilities.base64Encode(blob.getBytes());
    var filename = 'Rekap_Jurnal_' + displayTeacherName.replace(/[^a-zA-Z0-9]/g, '_') + '_' + (kelas ? formatClassDisplayName(kelas).replace(/[^a-zA-Z0-9]/g, '_') : 'Semua') + '_F4.pdf';

    return { status: 'success', base64: base64, filename: filename };
  } catch (err) {
    Logger.log('Error generateJurnalPDFServer: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

function generateCapaianPDFServer(kelas, tglMulai, tglSelesai, settings, idGuru, namaGuru, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return auth.errorRes;
    if (auth.session.role === 'guru') {
      idGuru = resolveEffectiveGuruForSession_(idGuru, auth.session);
      namaGuru = auth.session.nama || namaGuru;
    }

    var res = getCapaianPagination(1, 1000, kelas, '', tglMulai, '', idGuru, tglSelesai, authToken);
    var list = (res && res.data) ? res.data : [];

    var dNow = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'd MMMM yyyy');
    var displayTeacherName = namaGuru || 'Semua Pengajar';
    var displayClass = kelas ? formatClassDisplayName(kelas) : 'Semua Kelas';

    var periodeText = '';
    if (tglMulai && tglSelesai) {
      periodeText = tglMulai + ' s.d. ' + tglSelesai;
    } else if (tglMulai) {
      periodeText = 'Tanggal ' + tglMulai;
    } else {
      periodeText = 'Semua Periode';
    }

    var appSettings = settings || (typeof getAppSettings === 'function' ? getAppSettings() : {});
    var namaKepsek = appSettings.namaKepalaSekolah || '';
    var nipKepsek = appSettings.nipKepalaSekolah ? ('NIP/NPY. ' + appSettings.nipKepalaSekolah) : '';
    var namaWaka = appSettings.namaWakaAlquran || '';
    var nipWaka = appSettings.nipWakaAlquran ? ('NIP/NPY. ' + appSettings.nipWakaAlquran) : '';

    var brandingCapaian = (typeof getBrandingSettings === 'function') ? getBrandingSettings() : {};
    var namaSekolahCapaian = String(brandingCapaian.namaSekolah || brandingCapaian.headerSubtitle || 'SDIT Robbani').trim();
    var safeNamaSekolahCapaian = namaSekolahCapaian.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    var jabatanKepsekCapaian = /^kepala\b/i.test(namaSekolahCapaian) ? safeNamaSekolahCapaian : ('Kepala ' + safeNamaSekolahCapaian);
    var urlLogoDokumenCapaian = brandingCapaian.logoDokumenUrl || 'https://lh3.googleusercontent.com/d/1jGtDm05O5l_GZ0iqKQ1JYJTef5GGraY0';
    var urlLogoWafaCapaian = brandingCapaian.logoWafaUrl || 'https://lh3.googleusercontent.com/d/1dVXUFJPAsLKqM2ni8Tw1K-qKi1OKTWGi';
    var makeLogoCacheKeyCapaian = function(prefix, rawUrl) {
      var s = String(rawUrl || '');
      var h = 0;
      for (var i = 0; i < s.length; i++) {
        h = ((h << 5) - h) + s.charCodeAt(i);
        h = h & h;
      }
      return prefix + '_' + Math.abs(h).toString(36) + '_' + s.length;
    };
    var logoRobbaniSrc = (urlLogoDokumenCapaian.indexOf('data:image/') === 0)
      ? urlLogoDokumenCapaian
      : getLogoDataUriCached(urlLogoDokumenCapaian, makeLogoCacheKeyCapaian('LOGO_DOK_PDF', urlLogoDokumenCapaian));
    var logoWafaSrc = (urlLogoWafaCapaian.indexOf('data:image/') === 0)
      ? urlLogoWafaCapaian
      : getLogoDataUriCached(urlLogoWafaCapaian, makeLogoCacheKeyCapaian('LOGO_WAFA_PDF', urlLogoWafaCapaian));

    var escPdfCap = function(v) {
      return (typeof escapeHtmlPdfBackend_ === 'function') ? escapeHtmlPdfBackend_(v) : String(v === undefined || v === null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    };
    var tableRows = '';
    if (list.length === 0) {
      tableRows = '<tr><td colspan="7" style="text-align:center; padding:12px; color:#666;">Tidak ada catatan setoran capaian siswa pada filter rentang ini.</td></tr>';
    } else {
      list.forEach(function (c, idx) {
        tableRows += '<tr>' +
          '<td style="text-align:center;">' + (idx + 1) + '</td>' +
          '<td style="text-align:center;">' + escPdfCap(c.tanggal || '-') + '</td>' +
          '<td><strong>' + escPdfCap(c.namaSiswa || '-') + '</strong></td>' +
          '<td style="text-align:center;">' + escPdfCap(c.kelas || '-') + '</td>' +
          '<td>' + escPdfCap(c.wafa || '-') + (c.nilaiWafa && c.nilaiWafa !== '-' ? ' (' + escPdfCap(c.nilaiWafa) + ')' : '') + '</td>' +
          '<td>' + escPdfCap(c.tahfidz || '-') + (c.nilaiTahfidz && c.nilaiTahfidz !== '-' ? ' (' + escPdfCap(c.nilaiTahfidz) + ')' : '') + '</td>' +
          '<td>' + escPdfCap(c.catatan || '-') + '</td>' +
        '</tr>';
      });
    }

    var htmlDoc = '<!DOCTYPE html><html><head><meta charset="UTF-8">' +
      '<style>' +
        '@page { size: 215mm 330mm portrait; margin: 12mm 15mm 15mm 15mm; }' +
        'body { font-family: "Times New Roman", Times, serif; font-size: 8.5pt; color: #111; line-height: 1.25; }' +
        '.kop-table { width: 100%; border-collapse: collapse; border-bottom: 2.5pt double #000; margin-bottom: 12px; padding-bottom: 6px; }' +
        '.kop-table td { border: none; padding: 0; }' +
        '.kop-center { text-align: center; vertical-align: middle; }' +
        '.kop-center h2 { font-size: 13pt; font-weight: bold; margin: 0; text-transform: uppercase; color: #000; }' +
        '.kop-center h3 { font-size: 11pt; font-weight: bold; margin: 2px 0; text-transform: uppercase; color: #000; }' +
        '.kop-center p { font-size: 8pt; margin: 0; color: #333; }' +
        '.meta-table { width: 100%; border-collapse: collapse; margin-bottom: 8px; font-size: 8.5pt; }' +
        '.meta-table td { border: none; padding: 2px 4px 2px 0; }' +
        '.meta-label { font-weight: bold; width: 115px; color: #000; }' +
        '.meta-colon { font-weight: bold; width: 10px; text-align: center; color: #000; }' +
        '.meta-val { font-weight: bold; color: #000; text-transform: uppercase; }' +
        'table.data-table { width: 100%; border-collapse: collapse; margin-top: 4px; font-size: 8pt; }' +
        'table.data-table th, table.data-table td { border: 0.5pt solid #222; padding: 4.5px 5.5px; vertical-align: middle; }' +
        'table.data-table th { background-color: #f1f5f9; text-transform: uppercase; font-weight: bold; text-align: center; font-size: 8pt; }' +
        '.sign-container { margin-top: 24px; display: flex; justify-content: space-between; page-break-inside: avoid; }' +
        '.sign-box { width: 200px; text-align: center; font-size: 8.5pt; }' +
      '</style>' +
      '</head><body>' +
      '<table class="kop-table">' +
        '<tr>' +
          '<td style="width: 75px; text-align: left; vertical-align: middle;">' +
            '<img src="' + logoRobbaniSrc + '" style="height: 54px; max-width: 75px; object-fit: contain;" alt="' + safeNamaSekolahCapaian + '">' +
          '</td>' +
          '<td class="kop-center">' +
            '<h2>' + safeNamaSekolahCapaian + '</h2>' +
            '<h3>REKAPITULASI CAPAIAN SETORAN SISWA</h3>' +
            '<p>Rentang: ' + escPdfCap(periodeText) + ' &bull; TP 2026/2027</p>' +
          '</td>' +
          '<td style="width: 75px; text-align: right; vertical-align: middle;">' +
            '<img src="' + logoWafaSrc + '" style="height: 50px; max-width: 75px; object-fit: contain;" alt="Wafa">' +
          '</td>' +
        '</tr>' +
      '</table>' +
      '<table class="meta-table">' +
        '<tr>' +
          '<td class="meta-label">NAMA PENGAJAR</td>' +
          '<td class="meta-colon">:</td>' +
          '<td class="meta-val">' + escPdfCap(displayTeacherName) + '</td>' +
        '</tr>' +
        '<tr>' +
          '<td class="meta-label">KELAS BINAAN</td>' +
          '<td class="meta-colon">:</td>' +
          '<td class="meta-val">' + escPdfCap(displayClass) + '</td>' +
        '</tr>' +
      '</table>' +
      '<table class="data-table">' +
        '<thead>' +
          '<tr>' +
            '<th style="width:24px;">No</th>' +
            '<th style="width:65px;">Tanggal</th>' +
            '<th style="width:140px;">Nama Siswa</th>' +
            '<th style="width:55px;">Kelas</th>' +
            '<th>Capaian Wafa</th>' +
            '<th>Capaian Tahfidz</th>' +
            '<th>Catatan Pembimbing</th>' +
          '</tr>' +
        '</thead>' +
        '<tbody>' + tableRows + '</tbody>' +
      '</table>' +
      buildPdfSignatureBlockHtmlBackend(kelas, appSettings, jabatanKepsekCapaian, 'Banjarbaru, ' + dNow) +
      '</body></html>';

    var blob = Utilities.newBlob(htmlDoc, 'text/html', 'rekap_capaian.html').getAs('application/pdf');
    var base64 = Utilities.base64Encode(blob.getBytes());
    var filename = 'Rekap_Capaian_Setoran_' + displayTeacherName.replace(/[^a-zA-Z0-9]/g, '_') + '_' + (kelas ? formatClassDisplayName(kelas).replace(/[^a-zA-Z0-9]/g, '_') : 'Semua') + '_F4.pdf';

    return { status: 'success', base64: base64, filename: filename };
  } catch (err) {
    Logger.log('Error generateCapaianPDFServer: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}
