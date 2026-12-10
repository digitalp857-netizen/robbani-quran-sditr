/**
 * ============================================================================
 * SDIT ROBBANI BANJARBARU - SISTEM INTEGRASI MONITORING & JURNAL HARIAN
 * File: raport.gs (MODUL BACKEND: MANAJEMEN, INPUT NILAI & CETAK RAPOR F4)
 * Assistant: 🤖 ZettBOT 3.2 by Zettbos
 * Perbaikan Utama:
 *   - Fix Nama Siswa Tidak Muncul: Pembacaan kolom kelas cerdas ganda
 *     (Membaca kolom D / ID_Kelas jika kolom E kosong, anti 0 siswa).
 *   - Pencocokan Guru & Kelas Kebal Typo / Beda Format penulisan.
 *   - Deteksi Header Kolom Dinamis: Bebas pindah posisi kolom NIS/NISN di sheet.
 *   - Auto-Initialize Database: Menjaga sheet Data_Raport dan Master_Target_Raport.
 *   - 100% Bebas kata "santri" (murni istilah "siswa").
 * ============================================================================
 */

/**
 * ============================================================================
 * 1. AUTO-INITIALIZE & PENYELARASAN DATABASE RAPOR
 * ============================================================================
 */
function ensureRaportDatabaseSchema_(ssTarget) {
  try {
    var ss = ssTarget || SpreadsheetApp.getActiveSpreadsheet();

    // 1. Harmonisasi & Penataan Kolom Data_Siswa (Urutan: ID_Siswa, Nama_Siswa, NIS, NISN, Kelas, ID_Guru)
    if (typeof rapikanKolomDataSiswa_ === 'function') {
      rapikanKolomDataSiswa_(ss);
    } else {
      var sheetSiswa = ss.getSheetByName('Data_Siswa');
      if (sheetSiswa && sheetSiswa.getLastColumn() > 0) {
        var headersSiswa = sheetSiswa.getRange(1, 1, 1, sheetSiswa.getLastColumn()).getDisplayValues()[0];
        var headersUpper = headersSiswa.map(function(h) { return String(h || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); });
        var hasNis = headersUpper.indexOf('NIS') !== -1;
        var hasNisn = headersUpper.indexOf('NISN') !== -1;
        if (!hasNis || !hasNisn) {
          var newHeaders = [];
          if (!hasNis) newHeaders.push('NIS');
          if (!hasNisn) newHeaders.push('NISN');
          var startCol = sheetSiswa.getLastColumn() + 1;
          sheetSiswa.getRange(1, startCol, 1, newHeaders.length).setValues([newHeaders]);
        }
      }
    }

    // 2. Pastikan sheet Data_Raport ada
    var sheetRaport = ss.getSheetByName('Data_Raport');
    if (!sheetRaport) {
      sheetRaport = ss.insertSheet('Data_Raport');
      var raportHeaders = [
        'ID_Raport', 'Timestamp', 'Semester', 'Tahun_Pelajaran', 'ID_Siswa', 'Nama_Siswa', 'Kelas', 'ID_Guru',
        'Wafa_Jilid', 'Wafa_Halaman', 'Wafa_Harian', 'Wafa_Fashahah', 'Wafa_Tajwid', 'Wafa_Kelancaran', 'Wafa_Irama', 'Nilai_Rapor_Wafa', 'Wafa_Deskripsi_Baik', 'Wafa_Deskripsi_Bimbingan',
        'Tahfidz_Target', 'Tahfidz_Capaian', 'Tahfidz_Harian', 'Tahfidz_Ulangan1', 'Tahfidz_Ulangan2', 'Nilai_Rapor_Tahfidz', 'Tahfidz_Deskripsi_Baik', 'Tahfidz_Deskripsi_Bimbingan',
        'Catatan_Guru', 'Tahfidz_Ulangan_Extra', 'Raport_Meta_JSON'
      ];
      sheetRaport.getRange(1, 1, 1, raportHeaders.length).setValues([raportHeaders]);
      var rHeaderRange = sheetRaport.getRange(1, 1, 1, raportHeaders.length);
      rHeaderRange
        .setBackground('#005a96')
        .setFontColor('#ffffff')
        .setFontWeight('bold')
        .setHorizontalAlignment('center')
        .setVerticalAlignment('middle');
      sheetRaport.setFrozenRows(1);
    } else {
      if (sheetRaport.getLastColumn() < 28) {
        sheetRaport.getRange(1, 28).setValue('Tahfidz_Ulangan_Extra');
      }
      if (sheetRaport.getLastColumn() < 29) {
        sheetRaport.getRange(1, 29).setValue('Raport_Meta_JSON');
      }
    }

    // 3. Pastikan sheet Master_Target_Raport ada beserta kurikulum default
    var sheetTarget = ss.getSheetByName('Master_Target_Raport');
    if (!sheetTarget) {
      sheetTarget = ss.insertSheet('Master_Target_Raport');
      var targetHeaders = [
        'Jenjang', 'Semester', 'Tahfidz_Target_Semester', 'Tahfidz_Surah_Bagian1', 'Tahfidz_Surah_Bagian2', 'Tahfidz_Bagian_JSON'
      ];
      sheetTarget.getRange(1, 1, 1, targetHeaders.length).setValues([targetHeaders]);
      var tHeaderRange = sheetTarget.getRange(1, 1, 1, targetHeaders.length);
      tHeaderRange
        .setBackground('#005a96')
        .setFontColor('#ffffff')
        .setFontWeight('bold')
        .setHorizontalAlignment('center')
        .setVerticalAlignment('middle');
      sheetTarget.setFrozenRows(1);

      var defaultTargets = [
        ['1', 'Genap', 'Q.S. Al-Zalzalah s.d. Q.S. Al-Balad', 'Q.S. Al-Zalzalah - Q.S. At-Tin', 'Q.S. Al-Insyirah - Q.S. Al-Balad', JSON.stringify(['Q.S. Al-Zalzalah - Q.S. At-Tin', 'Q.S. Al-Insyirah - Q.S. Al-Balad'])],
        ['2', 'Genap', 'Q.S. Al-A\'la s.d. Q.S. Al-Balad', 'Q.S. Al-A\'la - Q.S. Ad-Duha', 'Q.S. Al-Lail - Q.S. Al-Balad', JSON.stringify(['Q.S. Al-A\'la - Q.S. Ad-Duha', 'Q.S. Al-Lail - Q.S. Al-Balad'])],
        ['3', 'Genap', 'Q.S. Al-Infithar s.d. Q.S. An-Nazi\'at', 'Q.S. Al-Infithar s.d. Q.S. At-Takwir', 'Q.S. \'Abasa s.d. Q.S. An-Nazi\'at', JSON.stringify(['Q.S. Al-Infithar s.d. Q.S. At-Takwir', 'Q.S. \'Abasa s.d. Q.S. An-Nazi\'at'])],
        ['1', 'Ganjil', 'Q.S. An-Nas s.d. Q.S. Al-Kautsar', 'Q.S. An-Nas - Q.S. Al-Kafirun', 'Q.S. Al-Kautsar - Q.S. Al-Fil', JSON.stringify(['Q.S. An-Nas - Q.S. Al-Kafirun', 'Q.S. Al-Kautsar - Q.S. Al-Fil'])],
        ['2', 'Ganjil', 'Q.S. At-Takatsur s.d. Q.S. Al-Bayyinah', 'Q.S. At-Takatsur - Q.S. Al-Qadr', 'Q.S. Al-Bayyinah - Q.S. Az-Zalzalah', JSON.stringify(['Q.S. At-Takatsur - Q.S. Al-Qadr', 'Q.S. Al-Bayyinah - Q.S. Az-Zalzalah'])],
        ['3', 'Ganjil', 'Q.S. Al-Infithar s.d. Q.S. An-Nazi\'at', 'Q.S. Al-Infithar s.d. Q.S. At-Takwir', 'Q.S. \'Abasa s.d. Q.S. An-Nazi\'at', JSON.stringify(['Q.S. Al-Infithar s.d. Q.S. At-Takwir', 'Q.S. \'Abasa s.d. Q.S. An-Nazi\'at'])]
      ];
      sheetTarget.getRange(2, 1, defaultTargets.length, 6).setValues(defaultTargets);
    } else if (sheetTarget.getLastColumn() < 6) {
      sheetTarget.getRange(1, 6).setValue('Tahfidz_Bagian_JSON');
    }

    SpreadsheetApp.flush();
    return { status: 'success', message: 'Skema basis data raport berhasil diselaraskan.' };
  } catch (err) {
    Logger.log('Error ensureRaportDatabaseSchema_: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

/**
 * ============================================================================
 * 2. LOGIKA MATEMATIS NILAI RAPOR & FORMULA DESKRIPSI
 * ============================================================================
 */
function hitungNilaiRaporWafa(harian, fashahah, tajwid, kelancaran, irama, teoriTajwid, teoriGharib) {
  var hRaw = String(harian === undefined || harian === null ? '' : harian).trim();
  var hNum = (hRaw !== '' && hRaw !== '-') ? parseFloat(hRaw.replace(',', '.')) : NaN;
  var hasHarian = !isNaN(hNum);

  var rawAspects = [fashahah, tajwid, kelancaran, irama, teoriTajwid, teoriGharib];
  var filledAspects = [];
  for (var idx = 0; idx < rawAspects.length; idx++) {
    var rs = String(rawAspects[idx] === undefined || rawAspects[idx] === null ? '' : rawAspects[idx]).trim();
    if (rs !== '' && rs !== '-') {
      var num = parseFloat(rs.replace(',', '.'));
      if (!isNaN(num)) filledAspects.push(num);
    }
  }
  if (!hasHarian && filledAspects.length === 0) return '';
  if (hasHarian && filledAspects.length === 0) return Math.round(hNum);

  var sumA = 0;
  for (var j = 0; j < filledAspects.length; j++) {
    sumA += filledAspects[j];
  }
  var rataUlangan = sumA / filledAspects.length;
  if (!hasHarian) return Math.round(rataUlangan);

  var nilaiAkhir = (hNum + (2 * rataUlangan)) / 3;
  return Math.round(nilaiAkhir);
}

function hitungNilaiRaporTahfidz(harian, ulangan1OrList, ulangan2) {
  var hRaw = String(harian === undefined || harian === null ? '' : harian).trim();
  var hNum = (hRaw !== '' && hRaw !== '-') ? parseFloat(hRaw.replace(',', '.')) : NaN;
  var hasHarian = !isNaN(hNum);

  var rawList = Array.isArray(ulangan1OrList) ? ulangan1OrList : [ulangan1OrList, ulangan2];
  var filledUlangan = [];
  for (var i = 0; i < rawList.length; i++) {
    var rs = String(rawList[i] === undefined || rawList[i] === null ? '' : rawList[i]).trim();
    if (rs !== '' && rs !== '-') {
      var num = parseFloat(rs.replace(',', '.'));
      if (!isNaN(num)) filledUlangan.push(num);
    }
  }
  if (!hasHarian && filledUlangan.length === 0) return '';
  if (hasHarian && filledUlangan.length === 0) return Math.round(hNum);

  var sumU = 0;
  for (var j = 0; j < filledUlangan.length; j++) {
    sumU += filledUlangan[j];
  }
  var rataUlangan = sumU / filledUlangan.length;
  if (!hasHarian) return Math.round(rataUlangan);

  var nilaiAkhir = (hNum + (2 * rataUlangan)) / 3;
  return Math.round(nilaiAkhir);
}

function parseRaportCustomDescMetaBackend(rawMeta) {
  try {
    var s = String(rawMeta || '').trim();
    if (!s || s.charAt(0) !== '{') return null;
    var obj = JSON.parse(s);
    if (obj && obj.customDesc && typeof obj.customDesc === 'object') {
      return {
        wafaBaik: Boolean(obj.customDesc.wafaBaik),
        wafaBimbingan: Boolean(obj.customDesc.wafaBimbingan),
        tahfidzBaik: Boolean(obj.customDesc.tahfidzBaik),
        tahfidzBimbingan: Boolean(obj.customDesc.tahfidzBimbingan)
      };
    }
  } catch (e) {}
  return null;
}

function parseRaportWafaExtraMetaBackend(rawMeta) {
  var def = { teoriTajwid: '', teoriGharib: '' };
  try {
    var s = String(rawMeta || '').trim();
    if (!s || s.charAt(0) !== '{') return def;
    var obj = JSON.parse(s);
    if (obj && obj.wafaExtra && typeof obj.wafaExtra === 'object') {
      return {
        teoriTajwid: String(obj.wafaExtra.teoriTajwid || '').trim(),
        teoriGharib: String(obj.wafaExtra.teoriGharib || obj.wafaExtra.teoriGhorib || '').trim()
      };
    }
  } catch (e) {}
  return def;
}

function isPresetWafaAspectBackend(val) {
  var s = String(val || '').trim();
  if (!s) return true;
  var presets = ['Fashahah', 'Tajwid', 'Kelancaran', 'Kelancaran Membaca', 'Irama', 'Teori Tajwid', 'Teori Gharib', 'Teori Ghorib'];
  return presets.indexOf(s) !== -1;
}

function getDefaultRaportDeskripsiRulesServer() {
  return [
    { key: 'cukup', label: 'Cukup Baik', min: 1, max: 79, frasa: 'yang cukup baik' },
    { key: 'baik', label: 'Baik', min: 80, max: 89, frasa: 'yang baik' },
    { key: 'sangat_baik', label: 'Sangat Baik', min: 90, max: 100, frasa: 'yang sangat baik' }
  ];
}

function sanitizeRaportDeskripsiRulesServer(rawRules) {
  var defaults = getDefaultRaportDeskripsiRulesServer();
  var src = Array.isArray(rawRules) ? rawRules : [];
  var byKey = {};
  for (var i = 0; i < src.length; i++) {
    var it = src[i];
    if (it && typeof it === 'object' && it.key) {
      byKey[String(it.key)] = it;
    }
  }
  var clean = [];
  for (var d = 0; d < defaults.length; d++) {
    var def = defaults[d];
    var item = byKey[def.key] || (src[d] && typeof src[d] === 'object' ? src[d] : null);
    var minVal = def.min;
    var maxVal = def.max;
    var frasaVal = def.frasa;
    if (item) {
      var parsedMin = parseInt(item.min, 10);
      var parsedMax = parseInt(item.max, 10);
      if (!isNaN(parsedMin)) minVal = Math.max(0, Math.min(100, parsedMin));
      if (!isNaN(parsedMax)) maxVal = Math.max(0, Math.min(100, parsedMax));
      if (minVal > maxVal) {
        var tmp = minVal;
        minVal = maxVal;
        maxVal = tmp;
      }
      var rawFrasa = String(item.frasa !== undefined ? item.frasa : (item.phrase !== undefined ? item.phrase : '')).trim();
      if (rawFrasa) {
        frasaVal = rawFrasa.slice(0, 80);
      }
    }
    clean.push({
      key: def.key,
      label: def.label,
      min: minVal,
      max: maxVal,
      frasa: frasaVal
    });
  }
  return clean;
}

function resolveRaportDeskripsiFrasaServer(nilai, rawRules) {
  var rules = sanitizeRaportDeskripsiRulesServer(rawRules);
  var num = parseFloat(String(nilai === undefined || nilai === null ? '' : nilai).replace(',', '.'));
  if (isNaN(num) || num <= 0) {
    return (rules[1] && rules[1].frasa) ? rules[1].frasa : 'yang baik';
  }
  var rounded = Math.round(num);
  for (var i = 0; i < rules.length; i++) {
    if (rounded >= rules[i].min && rounded <= rules[i].max) {
      return rules[i].frasa;
    }
  }
  if (rounded >= rules[2].min) return rules[2].frasa;
  if (rounded >= rules[1].min) return rules[1].frasa;
  return rules[0].frasa;
}

function generateDeskripsiWafa(materiBaik, materiBimbingan, isBaikCustom, isBimbCustom, nilaiWafa, deskripsiRules) {
  var baik = String(materiBaik || '').trim();
  var bimb = String(materiBimbingan || '').trim();
  var frasa = resolveRaportDeskripsiFrasaServer(nilaiWafa, deskripsiRules);

  return {
    deskripsiBaik: !baik ? '' : (isBaikCustom ? baik : ('Ananda menunjukkan penguasaan ' + frasa + ' dalam ' + baik)),
    deskripsiBimbingan: !bimb ? '' : (isBimbCustom ? bimb : ('Ananda perlu bimbingan dalam ' + bimb))
  };
}

function generateDeskripsiTahfidz(surahBaik, surahBimbingan, isBaikCustom, isBimbCustom, nilaiTahfidz, deskripsiRules) {
  var baik = String(surahBaik || '').trim();
  var bimb = String(surahBimbingan || '').trim();
  var frasa = resolveRaportDeskripsiFrasaServer(nilaiTahfidz, deskripsiRules);

  return {
    deskripsiBaik: !baik ? '' : (isBaikCustom ? baik : ('Ananda menunjukkan penguasaan ' + frasa + ' dalam hafalan ' + baik)),
    deskripsiBimbingan: !bimb ? '' : (isBimbCustom ? bimb : ('Ananda perlu bimbingan dalam hafalan ' + bimb))
  };
}

function extractJenjangNumRaport(kelasStr) {
  if (!kelasStr) return '';
  var s = String(kelasStr).trim().toUpperCase();
  var digitMatch = s.match(/([1-6])/);
  if (digitMatch) return digitMatch[1];
  if (/^VI(\b|\s|\()/i.test(s)) return '6';
  if (/^IV(\b|\s|\()/i.test(s)) return '4';
  if (/^V(\b|\s|\()/i.test(s)) return '5';
  if (/^III(\b|\s|\()/i.test(s)) return '3';
  if (/^II(\b|\s|\()/i.test(s)) return '2';
  if (/^I(\b|\s|\()/i.test(s)) return '1';
  return '';
}

function formatKelasRaportFormal(kelasStr) {
  if (!kelasStr) return '-';
  var raw = String(kelasStr).trim().toUpperCase();
  var gradeNames = {
    '1': 'I (Satu)',
    '2': 'II (Dua)',
    '3': 'III (Tiga)',
    '4': 'IV (Empat)',
    '5': 'V (Lima)',
    '6': 'VI (Enam)'
  };
  var num = extractJenjangNumRaport(raw);
  if (!num || !gradeNames[num]) return raw;

  if (/^K[-_\s]*3A$/i.test(raw)) return gradeNames['3'];
  var cleaned = raw.replace(/^KELAS\s*/i, '').replace(/^K[-_\s]*/i, '').trim();
  var rombelMatch = cleaned.match(/[1-6]\s*([A-Z])$/) || cleaned.match(/^(?:VI|IV|V|III|II|I)(?:\s*\([^)]+\))?\s*([A-Z])$/);
  var rombel = rombelMatch ? rombelMatch[1] : '';
  return rombel ? (gradeNames[num] + ' ' + rombel) : gradeNames[num];
}

function tentukanFaseKelas(kelasStr) {
  var num = parseInt(extractJenjangNumRaport(kelasStr), 10);
  if (num >= 5) return 'C';
  if (num >= 3) return 'B';
  return 'A';
}

function canonicalClassRaport(str) {
  if (!str) return '';
  var s = String(str).trim().toLowerCase();
  s = s.replace(/^kelas\s*/i, '');
  s = s.replace(/^k[-_\s]*/i, '');
  s = s.replace(/[^a-z0-9]/g, '');
  return s;
}

function normTeacherKeyRaport(str) {
  if (!str) return '';
  return String(str).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function resolveTeacherIdRaport(inputStr, lookupMap) {
  if (!inputStr) return '';
  var raw = String(inputStr).trim();
  var norm = normTeacherKeyRaport(raw);

  if (lookupMap && lookupMap[norm]) return lookupMap[norm];
  if (/^g-\d+$/i.test(raw)) return raw.toUpperCase();
  if (/^g\d+$/i.test(norm)) return 'G-' + norm.substring(1).toUpperCase();

  return raw;
}

/**
 * ============================================================================
 * 3. PENGATURAN TITIMANGSA & TARGET KURIKULUM RAPOR
 * ============================================================================
 */
function clampRaportLayoutNum(val, min, max, fallback, decimals) {
  var n = parseFloat(val);
  if (isNaN(n) || !isFinite(n)) return fallback;
  var clamped = Math.min(max, Math.max(min, n));
  if (decimals && decimals > 0) {
    var factor = Math.pow(10, decimals);
    return Math.round(clamped * factor) / factor;
  }
  return Math.round(clamped);
}

var DEFAULT_RAPORT_WATERMARK_URL = 'https://lh3.googleusercontent.com/d/1QsdW3esSeOzxUl4fLzPv7HBCWzBb0Zj9';

function getDefaultRaportLayoutServer() {
  return {
    kopTopPx: 0,
    kopHeightPx: 84,
    kopMarginBottomPx: 14,
    bodyFontSizePt: 12,
    bodyLineHeight: 1.35,
    signeeGapPx: 64,
    logoSekolah: { leftPct: 0, topPx: 4, heightPx: 74 },
    judul: { leftPct: 26, topPx: 26, fontSizePt: 13 },
    logoWafa: { rightPct: 0, topPx: 12, heightPx: 54 },
    watermark: { leftPct: 14, topPct: 18, widthPct: 72, opacity: 0.12 }
  };
}

/**
 * Hitung posisi & ukuran font judul kop PDF (1 baris) agar berada aman di antara logo kiri dan logo Wafa
 * tanpa tumpang tindih meskipun renderer PDF server tidak memiliki font Arial Narrow.
 */
function computeRaportPdfTitleStyle(layout) {
  var l = layout || getDefaultRaportLayoutServer();
  var j = l.judul || { leftPct: 26, topPx: 26, fontSizePt: 13 };
  var sek = l.logoSekolah || { leftPct: 0, topPx: 4, heightPx: 74 };
  var waf = l.logoWafa || { rightPct: 0, topPx: 12, heightPx: 54 };

  var printableWidthPx = 707; // 215mm - 28mm margin = 187mm (~707px pada 96dpi)
  var leftLogoEndPct = Number(sek.leftPct || 0) + ((Number(sek.heightPx || 74) * 2.15) / printableWidthPx) * 100;
  var wafaLogoStartPct = 100 - Number(waf.rightPct || 0) - ((Number(waf.heightPx || 54) * 1.9) / printableWidthPx) * 100;

  var safeMinLeftPct = Math.max(2, Math.round((leftLogoEndPct + 1.8) * 10) / 10);
  var safeMaxRightEdgePct = Math.min(98, Math.round((wafaLogoStartPct - 1.8) * 10) / 10);
  var safeGapWidthPct = Math.max(25, safeMaxRightEdgePct - safeMinLeftPct);

  // Pada font sans-serif fallback server PDF, 42 karakter judul butuh ~5.5% lebar kertas per 1pt font.
  var rawFontPt = Number(j.fontSizePt || 13);
  var maxFitPt = Math.floor(((safeGapWidthPct - 2.5) / 5.5) * 2) / 2;
  var fontSizePt = clampRaportLayoutNum(Math.min(rawFontPt, maxFitPt, 10.5), 7.5, 10.5, 10, 1);

  var estTitleWidthPct = fontSizePt * 5.5;
  var maxSafeLeftPct = Math.max(safeMinLeftPct, Math.round((safeMaxRightEdgePct - estTitleWidthPct) * 10) / 10);
  var leftPct = clampRaportLayoutNum(j.leftPct, safeMinLeftPct, maxSafeLeftPct, safeMinLeftPct, 1);
  var topPx = clampRaportLayoutNum(Number(j.topPx || 26) + Math.round((rawFontPt - fontSizePt) * 0.4), -10, 130, 27, 0);

  return {
    leftPct: leftPct,
    topPx: topPx,
    fontSizePt: fontSizePt,
    safeMinLeftPct: safeMinLeftPct,
    safeMaxRightEdgePct: safeMaxRightEdgePct,
    estTitleWidthPct: Math.round(estTitleWidthPct * 10) / 10
  };
}

function sanitizeRaportLayoutServer(rawLayout, fallbackLogoSekolahH, fallbackLogoWafaH) {
  var d = getDefaultRaportLayoutServer();
  var src = (rawLayout && typeof rawLayout === 'object') ? rawLayout : {};
  var srcSekolah = (src.logoSekolah && typeof src.logoSekolah === 'object') ? src.logoSekolah : {};
  var srcJudul = (src.judul && typeof src.judul === 'object') ? src.judul : {};
  var srcWafa = (src.logoWafa && typeof src.logoWafa === 'object') ? src.logoWafa : {};
  var srcWm = (src.watermark && typeof src.watermark === 'object') ? src.watermark : {};

  var defaultSekolahH = (!isNaN(parseInt(fallbackLogoSekolahH, 10)))
    ? clampRaportLayoutNum(fallbackLogoSekolahH, 35, 140, d.logoSekolah.heightPx, 0)
    : d.logoSekolah.heightPx;
  var defaultWafaH = (!isNaN(parseInt(fallbackLogoWafaH, 10)))
    ? clampRaportLayoutNum(fallbackLogoWafaH, 30, 130, d.logoWafa.heightPx, 0)
    : d.logoWafa.heightPx;

  return {
    kopTopPx: clampRaportLayoutNum(src.kopTopPx, 0, 120, d.kopTopPx, 0),
    kopHeightPx: clampRaportLayoutNum(src.kopHeightPx, 55, 180, d.kopHeightPx, 0),
    kopMarginBottomPx: clampRaportLayoutNum(src.kopMarginBottomPx, 0, 120, d.kopMarginBottomPx, 0),
    bodyFontSizePt: clampRaportLayoutNum(src.bodyFontSizePt, 8.5, 14, d.bodyFontSizePt, 1),
    bodyLineHeight: clampRaportLayoutNum(src.bodyLineHeight, 1.0, 1.8, d.bodyLineHeight, 2),
    signeeGapPx: clampRaportLayoutNum(src.signeeGapPx, 30, 150, d.signeeGapPx, 0),
    logoSekolah: {
      leftPct: clampRaportLayoutNum(srcSekolah.leftPct, -5, 85, d.logoSekolah.leftPct, 1),
      topPx: clampRaportLayoutNum(srcSekolah.topPx, -20, 120, d.logoSekolah.topPx, 0),
      heightPx: clampRaportLayoutNum(srcSekolah.heightPx, 35, 140, defaultSekolahH, 0)
    },
    judul: {
      leftPct: clampRaportLayoutNum(srcJudul.leftPct, 0, 75, d.judul.leftPct, 1),
      topPx: clampRaportLayoutNum(srcJudul.topPx, -10, 130, d.judul.topPx, 0),
      fontSizePt: clampRaportLayoutNum(srcJudul.fontSizePt, 9, 20, d.judul.fontSizePt, 1)
    },
    logoWafa: {
      rightPct: clampRaportLayoutNum(srcWafa.rightPct, -5, 85, d.logoWafa.rightPct, 1),
      topPx: clampRaportLayoutNum(srcWafa.topPx, -20, 120, d.logoWafa.topPx, 0),
      heightPx: clampRaportLayoutNum(srcWafa.heightPx, 30, 130, defaultWafaH, 0)
    },
    watermark: {
      leftPct: clampRaportLayoutNum(srcWm.leftPct, -10, 85, d.watermark.leftPct, 1),
      topPct: clampRaportLayoutNum(srcWm.topPct, 0, 80, d.watermark.topPct, 1),
      widthPct: clampRaportLayoutNum(srcWm.widthPct, 20, 100, d.watermark.widthPct, 1),
      opacity: clampRaportLayoutNum(srcWm.opacity, 0.04, 0.35, d.watermark.opacity, 2)
    }
  };
}

function getDefaultRaportNoteTemplatesServer() {
  return [
    {
      id: 'tpl-default-1',
      judul: 'Mandiri & Konsisten (Standar)',
      isi: '{sapaan} sudah mandiri dalam membaca Wafa dan menghafal surah. Mohon bimbingan ayah bunda untuk senantiasa membiasakan ananda membaca Wafa serta melakukan muraja\'ah hafalan di rumah agar kemampuan membaca dan menghafal Al-Qur\'an semakin mantap dan konsisten.',
      isDefault: true
    }
  ];
}

function sanitizeRaportNoteTemplatesServer(rawList) {
  var list = Array.isArray(rawList) ? rawList : [];
  var clean = [];
  var seenIds = {};
  var hasDefault = false;

  for (var i = 0; i < list.length; i++) {
    var item = list[i];
    if (!item || typeof item !== 'object') continue;
    var judul = String(item.judul || item.title || '').trim();
    var isi = String(item.isi || item.content || item.text || '').trim();
    if (!judul || !isi) continue;
    var rawId = String(item.id || ('tpl-' + (clean.length + 1))).trim();
    if (seenIds[rawId]) rawId = rawId + '-' + (clean.length + 1);
    seenIds[rawId] = true;
    var isDef = Boolean(item.isDefault) && !hasDefault;
    if (isDef) hasDefault = true;
    clean.push({
      id: rawId,
      judul: judul.slice(0, 80),
      isi: isi.slice(0, 1000),
      isDefault: isDef
    });
  }

  if (clean.length === 0) {
    return getDefaultRaportNoteTemplatesServer();
  }
  if (!hasDefault) {
    clean[0].isDefault = true;
  }
  return clean;
}

function getRaportSettings() {
  var appSet = (typeof getAppSettings === 'function') ? getAppSettings() : {};
  var defaultLayout = getDefaultRaportLayoutServer();
  var defaultTemplates = getDefaultRaportNoteTemplatesServer();
  var defaults = {
    namaSekolah: 'SDIT Robbani',
    tempatTitimangsa: 'Banjarbaru',
    tanggalRaport: '26 Juni 2026',
    tahunPelajaran: '2025/2026',
    semester: 'Genap',
    namaKepalaSekolah: appSet.namaKepalaSekolah || '',
    namaWakaAlquran1: appSet.namaWakaAlquran1 || appSet.namaWakaAlquran || '',
    namaWakaAlquran2: appSet.namaWakaAlquran2 || appSet.namaWakaAlquran || '',
    namaWakaAlquran: appSet.namaWakaAlquran2 || appSet.namaWakaAlquran1 || appSet.namaWakaAlquran || '',
    alamatSekolah: 'Jl. Bumi Berkat 5, RT. 10 Sungai Ulin',
    footerImageUrl: '',
    watermarkImageUrl: DEFAULT_RAPORT_WATERMARK_URL,
    logoSekolahHeight: defaultLayout.logoSekolah.heightPx,
    logoWafaHeight: defaultLayout.logoWafa.heightPx,
    raportLayout: defaultLayout,
    noteTemplates: defaultTemplates,
    deskripsiPredikatRules: getDefaultRaportDeskripsiRulesServer(),
    hasGeminiApiKey: false
  };

  try {
    var props = PropertiesService.getScriptProperties();
    var raw = props.getProperty('ROBBANI_RAPORT_SETTINGS');
    var rawTplProp = props.getProperty('ROBBANI_RAPORT_NOTE_TEMPLATES');
    var hasKey = Boolean(String(props.getProperty('ROBBANI_GEMINI_API_KEY') || '').trim());
    var parsedTplProp = null;
    if (rawTplProp) {
      try { parsedTplProp = JSON.parse(rawTplProp); } catch (eTpl) {}
    }
    if (raw) {
      var parsed = JSON.parse(raw);
      var normFooter = (typeof normalizeGoogleDriveImageUrlBackend === 'function')
        ? normalizeGoogleDriveImageUrlBackend(parsed.footerImageUrl || '')
        : String(parsed.footerImageUrl || '').trim();
      var hasExplicitWm = (parsed.watermarkImageUrl !== undefined);
      var rawWmVal = hasExplicitWm ? String(parsed.watermarkImageUrl || '').trim() : DEFAULT_RAPORT_WATERMARK_URL;
      var normWm = (rawWmVal && typeof normalizeGoogleDriveImageUrlBackend === 'function')
        ? normalizeGoogleDriveImageUrlBackend(rawWmVal)
        : rawWmVal;
      var logoSekolahH = (!isNaN(parseInt(parsed.logoSekolahHeight, 10)))
        ? Math.min(140, Math.max(35, parseInt(parsed.logoSekolahHeight, 10)))
        : defaults.logoSekolahHeight;
      var logoWafaH = (!isNaN(parseInt(parsed.logoWafaHeight, 10)))
        ? Math.min(130, Math.max(30, parseInt(parsed.logoWafaHeight, 10)))
        : defaults.logoWafaHeight;
      var cleanLayout = sanitizeRaportLayoutServer(parsed.raportLayout, logoSekolahH, logoWafaH);
      var cleanTemplates = sanitizeRaportNoteTemplatesServer(parsedTplProp !== null ? parsedTplProp : parsed.noteTemplates);
      var cleanDescRules = sanitizeRaportDeskripsiRulesServer(parsed.deskripsiPredikatRules);
      return {
        namaSekolah: String(parsed.namaSekolah || defaults.namaSekolah).trim(),
        tempatTitimangsa: parsed.tempatTitimangsa || defaults.tempatTitimangsa,
        tanggalRaport: parsed.tanggalRaport || defaults.tanggalRaport,
        tahunPelajaran: parsed.tahunPelajaran || defaults.tahunPelajaran,
        semester: parsed.semester || defaults.semester,
        namaKepalaSekolah: appSet.namaKepalaSekolah || parsed.namaKepalaSekolah || defaults.namaKepalaSekolah,
        namaWakaAlquran1: appSet.namaWakaAlquran1 || parsed.namaWakaAlquran || defaults.namaWakaAlquran1,
        namaWakaAlquran2: appSet.namaWakaAlquran2 || parsed.namaWakaAlquran || defaults.namaWakaAlquran2,
        namaWakaAlquran: appSet.namaWakaAlquran2 || appSet.namaWakaAlquran1 || parsed.namaWakaAlquran || defaults.namaWakaAlquran,
        alamatSekolah: parsed.alamatSekolah || defaults.alamatSekolah,
        footerImageUrl: normFooter || '',
        watermarkImageUrl: hasExplicitWm ? (normWm || '') : DEFAULT_RAPORT_WATERMARK_URL,
        logoSekolahHeight: cleanLayout.logoSekolah.heightPx,
        logoWafaHeight: cleanLayout.logoWafa.heightPx,
        raportLayout: cleanLayout,
        noteTemplates: cleanTemplates,
        deskripsiPredikatRules: cleanDescRules,
        hasGeminiApiKey: hasKey
      };
    }
    if (parsedTplProp !== null) {
      defaults.noteTemplates = sanitizeRaportNoteTemplatesServer(parsedTplProp);
    }
    defaults.hasGeminiApiKey = hasKey;
  } catch (e) {
    Logger.log('Error getRaportSettings: ' + e.toString());
  }

  return defaults;
}

function saveRaportSettings(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload) return { status: 'error', message: 'Data pengaturan kosong.' };

    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan pengaturan rapor. Silakan coba lagi.', function () {
      var props = PropertiesService.getScriptProperties();

      var existingParsed = {};
      try {
        var rawPrev = props.getProperty('ROBBANI_RAPORT_SETTINGS');
        if (rawPrev) existingParsed = JSON.parse(rawPrev) || {};
      } catch (ePrev) {}

      var normFooter = (typeof normalizeGoogleDriveImageUrlBackend === 'function')
        ? normalizeGoogleDriveImageUrlBackend(payload.footerImageUrl !== undefined ? payload.footerImageUrl : '')
        : String(payload.footerImageUrl || '').trim();
      var hasExplicitWmSave = (payload.watermarkImageUrl !== undefined);
      var prevWmVal = (existingParsed.watermarkImageUrl !== undefined)
        ? String(existingParsed.watermarkImageUrl || '').trim()
        : DEFAULT_RAPORT_WATERMARK_URL;
      var rawWmSave = hasExplicitWmSave ? String(payload.watermarkImageUrl || '').trim() : prevWmVal;
      var normWmSave = (rawWmSave && typeof normalizeGoogleDriveImageUrlBackend === 'function')
        ? normalizeGoogleDriveImageUrlBackend(rawWmSave)
        : rawWmSave;
      var logoSekolahH = (!isNaN(parseInt(payload.logoSekolahHeight, 10)))
        ? Math.min(140, Math.max(35, parseInt(payload.logoSekolahHeight, 10)))
        : 74;
      var logoWafaH = (!isNaN(parseInt(payload.logoWafaHeight, 10)))
        ? Math.min(130, Math.max(30, parseInt(payload.logoWafaHeight, 10)))
        : 54;

      var nextLayout;
      if (payload.raportLayout && typeof payload.raportLayout === 'object') {
        nextLayout = sanitizeRaportLayoutServer(payload.raportLayout, logoSekolahH, logoWafaH);
      } else {
        nextLayout = sanitizeRaportLayoutServer(existingParsed.raportLayout, logoSekolahH, logoWafaH);
        if (payload.logoSekolahHeight !== undefined) nextLayout.logoSekolah.heightPx = logoSekolahH;
        if (payload.logoWafaHeight !== undefined) nextLayout.logoWafa.heightPx = logoWafaH;
        if (payload.bodyFontSizePt !== undefined) {
          nextLayout.bodyFontSizePt = clampRaportLayoutNum(payload.bodyFontSizePt, 8.5, 14, nextLayout.bodyFontSizePt || 12, 1);
        }
        if (payload.kopTopPx !== undefined) {
          nextLayout.kopTopPx = clampRaportLayoutNum(payload.kopTopPx, 0, 120, nextLayout.kopTopPx || 0, 0);
        }
        if (payload.kopMarginBottomPx !== undefined) {
          nextLayout.kopMarginBottomPx = clampRaportLayoutNum(payload.kopMarginBottomPx, 0, 120, nextLayout.kopMarginBottomPx || 14, 0);
        }
        if (payload.bodyLineHeight !== undefined) {
          nextLayout.bodyLineHeight = clampRaportLayoutNum(payload.bodyLineHeight, 1.0, 1.8, nextLayout.bodyLineHeight || 1.35, 2);
        }
        if (payload.signeeGapPx !== undefined) {
          nextLayout.signeeGapPx = clampRaportLayoutNum(payload.signeeGapPx, 30, 150, nextLayout.signeeGapPx || 64, 0);
        }
      }

      var nextTemplates = sanitizeRaportNoteTemplatesServer(
        payload.noteTemplates !== undefined ? payload.noteTemplates : (existingParsed.noteTemplates || getRaportSettings().noteTemplates)
      );
      var nextDescRules = sanitizeRaportDeskripsiRulesServer(
        payload.deskripsiPredikatRules !== undefined ? payload.deskripsiPredikatRules : existingParsed.deskripsiPredikatRules
      );

      // Simpan pengaturan publik rapor (pejabat mengikuti menu Pejabat Penandatangan terpusat)
      var cleanSettings = {
        namaSekolah: String(payload.namaSekolah || 'SDIT Robbani').trim(),
        tempatTitimangsa: String(payload.tempatTitimangsa || 'Banjarbaru').trim(),
        tanggalRaport: String(payload.tanggalRaport || '26 Juni 2026').trim(),
        tahunPelajaran: String(payload.tahunPelajaran || '2025/2026').trim(),
        semester: String(payload.semester || 'Genap').trim(),
        alamatSekolah: String(payload.alamatSekolah || 'Jl. Bumi Berkat 5, RT. 10 Sungai Ulin').trim(),
        footerImageUrl: normFooter || '',
        watermarkImageUrl: normWmSave || '',
        logoSekolahHeight: nextLayout.logoSekolah.heightPx,
        logoWafaHeight: nextLayout.logoWafa.heightPx,
        raportLayout: nextLayout,
        deskripsiPredikatRules: nextDescRules
      };
      props.setProperty('ROBBANI_RAPORT_SETTINGS', JSON.stringify(cleanSettings));
      props.setProperty('ROBBANI_RAPORT_NOTE_TEMPLATES', JSON.stringify(nextTemplates));

      // Kelola Gemini API Key secara terpisah dan aman di Script Properties
      if (payload.clearGeminiApiKey === true) {
        props.deleteProperty('ROBBANI_GEMINI_API_KEY');
      } else if (payload.geminiApiKey && String(payload.geminiApiKey).trim()) {
        props.setProperty('ROBBANI_GEMINI_API_KEY', String(payload.geminiApiKey).trim());
      }

      var hasKey = Boolean(String(props.getProperty('ROBBANI_GEMINI_API_KEY') || '').trim());
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return {
        status: 'success',
        message: 'Pengaturan rapor & AI berhasil disimpan!',
        hasGeminiApiKey: hasKey,
        settings: getRaportSettings()
      };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

function saveRaportNoteTemplatesOnly(templatesPayload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin']);
    if (!auth.ok) return auth.errorRes;
    var cleanTemplates = sanitizeRaportNoteTemplatesServer(templatesPayload);
    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan template catatan rapor. Silakan coba lagi.', function () {
      var props = PropertiesService.getScriptProperties();
      props.setProperty('ROBBANI_RAPORT_NOTE_TEMPLATES', JSON.stringify(cleanTemplates));
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return {
        status: 'success',
        message: 'Daftar template catatan rapor berhasil disimpan!',
        noteTemplates: cleanTemplates
      };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

function saveRaportLayoutSettings(layoutPayload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin'], layoutPayload);
    if (!auth.ok) return auth.errorRes;
    if (!layoutPayload || typeof layoutPayload !== 'object') {
      return { status: 'error', message: 'Data tata letak rapor tidak valid.' };
    }
    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan tata letak rapor. Silakan coba lagi.', function () {
      var current = getRaportSettings();
      var cleanLayout = sanitizeRaportLayoutServer(layoutPayload, current.logoSekolahHeight, current.logoWafaHeight);
      var props = PropertiesService.getScriptProperties();
      var stored = {
        namaSekolah: String(current.namaSekolah || 'SDIT Robbani').trim(),
        tempatTitimangsa: String(current.tempatTitimangsa || 'Banjarbaru').trim(),
        tanggalRaport: String(current.tanggalRaport || '26 Juni 2026').trim(),
        tahunPelajaran: String(current.tahunPelajaran || '2025/2026').trim(),
        semester: String(current.semester || 'Genap').trim(),
        alamatSekolah: String(current.alamatSekolah || 'Jl. Bumi Berkat 5, RT. 10 Sungai Ulin').trim(),
        footerImageUrl: String(current.footerImageUrl || '').trim(),
        watermarkImageUrl: (current.watermarkImageUrl !== undefined) ? String(current.watermarkImageUrl || '').trim() : DEFAULT_RAPORT_WATERMARK_URL,
        logoSekolahHeight: cleanLayout.logoSekolah.heightPx,
        logoWafaHeight: cleanLayout.logoWafa.heightPx,
        raportLayout: cleanLayout,
        deskripsiPredikatRules: sanitizeRaportDeskripsiRulesServer(current.deskripsiPredikatRules)
      };
      props.setProperty('ROBBANI_RAPORT_SETTINGS', JSON.stringify(stored));
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return {
        status: 'success',
        message: 'Tata letak kop & watermark rapor berhasil disimpan permanen!',
        settings: getRaportSettings()
      };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

function splitTahfidzSurahRangePartsBackend(text) {
  return String(text || '')
    .split(/\s+s\.d\.?\s+|\s+[-–]\s+|[-–](?=\s*q\.s\.?)/i)
    .map(function (s) { return s.trim(); })
    .filter(Boolean);
}

function buildCombinedTargetRangeBackend(bagianList) {
  var cleaned = [];
  for (var i = 0; i < (bagianList || []).length; i++) {
    var item = String(bagianList[i] || '').trim();
    if (item) cleaned.push(item);
  }
  if (cleaned.length === 0) return '';
  if (cleaned.length === 1) return cleaned[0];
  var firstParts = splitTahfidzSurahRangePartsBackend(cleaned[0]);
  var firstSeg = firstParts[0] || '';
  var lastParts = splitTahfidzSurahRangePartsBackend(cleaned[cleaned.length - 1]);
  var lastSeg = lastParts[lastParts.length - 1] || '';
  if (!firstSeg || !lastSeg || firstSeg.toLowerCase() === lastSeg.toLowerCase()) {
    return cleaned[0];
  }
  var p1 = /^q\.s\./i.test(firstSeg) ? firstSeg : ('Q.S. ' + firstSeg);
  var p2 = /^q\.s\./i.test(lastSeg) ? lastSeg : ('Q.S. ' + lastSeg);
  return p1 + ' s.d. ' + p2;
}

function getRaportCurriculumTargets(semester) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    var sheet = ss.getSheetByName('Master_Target_Raport');
    var targetSem = String(semester || 'Genap').trim().toLowerCase();

    var targets = {
      '1': {
        jenjang: '1',
        semester: 'Genap',
        tahfidzTargetSemester: 'Q.S. Al-Zalzalah s.d. Q.S. Al-Balad',
        tahfidzSurahBagian1: 'Q.S. Al-Zalzalah - Q.S. At-Tin',
        tahfidzSurahBagian2: 'Q.S. Al-Insyirah - Q.S. Al-Balad',
        tahfidzBagianList: ['Q.S. Al-Zalzalah - Q.S. At-Tin', 'Q.S. Al-Insyirah - Q.S. Al-Balad']
      },
      '2': {
        jenjang: '2',
        semester: 'Genap',
        tahfidzTargetSemester: 'Q.S. Al-A\'la s.d. Q.S. Al-Balad',
        tahfidzSurahBagian1: 'Q.S. Al-A\'la - Q.S. Ad-Duha',
        tahfidzSurahBagian2: 'Q.S. Al-Lail - Q.S. Al-Balad',
        tahfidzBagianList: ['Q.S. Al-A\'la - Q.S. Ad-Duha', 'Q.S. Al-Lail - Q.S. Al-Balad']
      },
      '3': {
        jenjang: '3',
        semester: 'Genap',
        tahfidzTargetSemester: 'Q.S. Al-Infithar s.d. Q.S. An-Nazi\'at',
        tahfidzSurahBagian1: 'Q.S. Al-Infithar s.d. Q.S. At-Takwir',
        tahfidzSurahBagian2: 'Q.S. \'Abasa s.d. Q.S. An-Nazi\'at',
        tahfidzBagianList: ['Q.S. Al-Infithar s.d. Q.S. At-Takwir', 'Q.S. \'Abasa s.d. Q.S. An-Nazi\'at']
      }
    };

    if (sheet && sheet.getLastRow() > 1) {
      var colCount = Math.min(Math.max(sheet.getLastColumn(), 5), 8);
      var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, colCount).getDisplayValues();
      var fallbackRows = {};

      for (var i = 0; i < rows.length; i++) {
        var rJenjang = String(rows[i][0] || '').trim();
        var rSem = String(rows[i][1] || '').trim().toLowerCase();
        var rTarget = String(rows[i][2] || '').trim();
        var rBag1 = String(rows[i][3] || '').trim();
        var rBag2 = (colCount >= 5) ? String(rows[i][4] || '').trim() : '';
        var rBagJsonRaw = (colCount >= 6) ? String(rows[i][5] || '').trim() : '';

        var bagianList = [];
        if (rBagJsonRaw && rBagJsonRaw.charAt(0) === '[') {
          try {
            var parsedList = JSON.parse(rBagJsonRaw);
            if (Array.isArray(parsedList)) {
              for (var b = 0; b < parsedList.length; b++) {
                var bTxt = String(parsedList[b] || '').trim();
                if (bTxt) bagianList.push(bTxt);
              }
            }
          } catch (eJson) {}
        }
        if (bagianList.length === 0) {
          if (rBag1) bagianList.push(rBag1);
          if (rBag2) bagianList.push(rBag2);
        }

        var hasData = Boolean(rTarget || bagianList.length > 0);
        if (rJenjang && hasData) {
          fallbackRows[rJenjang] = {
            jenjang: rJenjang,
            semester: rows[i][1] || 'Genap',
            tahfidzTargetSemester: rTarget || buildCombinedTargetRangeBackend(bagianList),
            tahfidzSurahBagian1: bagianList[0] || rBag1 || '',
            tahfidzSurahBagian2: bagianList[1] || rBag2 || '',
            tahfidzBagianList: bagianList
          };

          if (rSem === targetSem || targetSem === 'semua') {
            targets[rJenjang] = fallbackRows[rJenjang];
          }
        }
      }

      // Fallback jika baris semester yang aktif kosong tapi ada isian di baris semester lain untuk jenjang tsb
      Object.keys(fallbackRows).forEach(function (jKey) {
        if (!targets[jKey] || (!targets[jKey].tahfidzSurahBagian1 && !targets[jKey].tahfidzSurahBagian2 && (!targets[jKey].tahfidzBagianList || targets[jKey].tahfidzBagianList.length === 0))) {
          targets[jKey] = fallbackRows[jKey];
        }
      });
    }

    return { status: 'success', targets: targets };
  } catch (err) {
    Logger.log('Error getRaportCurriculumTargets: ' + err.toString());
    return { status: 'error', message: err.toString(), targets: {} };
  }
}

function saveRaportCurriculumTargets(targetsArray, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin']);
    if (!auth.ok) return auth.errorRes;
    if (!targetsArray || targetsArray.length === 0) {
      return { status: 'error', message: 'Data target kurikulum kosong.' };
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan target kurikulum. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      ensureRaportDatabaseSchema_(ss);

      var sheet = ss.getSheetByName('Master_Target_Raport');
      if (sheet.getLastColumn() < 6) {
        sheet.getRange(1, 6).setValue('Tahfidz_Bagian_JSON');
      }
      var existingRows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, Math.min(Math.max(sheet.getLastColumn(), 6), 6)).getDisplayValues() : [];
      var rowMap = {};

      for (var e = 0; e < existingRows.length; e++) {
        var key = String(existingRows[e][0]).trim() + '_' + String(existingRows[e][1]).trim().toLowerCase();
        rowMap[key] = e + 2;
      }

      var toInsert = [];
      targetsArray.forEach(function (t) {
        var keyT = String(t.jenjang).trim() + '_' + String(t.semester || 'Genap').trim().toLowerCase();
        var bagList = [];
        if (Array.isArray(t.tahfidzBagianList)) {
          for (var bi = 0; bi < t.tahfidzBagianList.length; bi++) {
            var bt = String(t.tahfidzBagianList[bi] || '').trim();
            if (bt) bagList.push(bt);
          }
        } else {
          if (t.tahfidzSurahBagian1 && String(t.tahfidzSurahBagian1).trim()) bagList.push(String(t.tahfidzSurahBagian1).trim());
          if (t.tahfidzSurahBagian2 && String(t.tahfidzSurahBagian2).trim()) bagList.push(String(t.tahfidzSurahBagian2).trim());
        }
        var targetCombined = String(t.tahfidzTargetSemester || '').trim() || buildCombinedTargetRangeBackend(bagList);
        var newVals = [
          t.jenjang,
          t.semester || 'Genap',
          targetCombined,
          bagList[0] || '',
          bagList[1] || '',
          JSON.stringify(bagList)
        ];

        if (rowMap[keyT]) {
          sheet.getRange(rowMap[keyT], 1, 1, 6).setValues([newVals]);
        } else {
          toInsert.push(newVals);
        }
      });

      if (toInsert.length > 0) {
        sheet.getRange(sheet.getLastRow() + 1, 1, toInsert.length, 6).setValues(toInsert);
      }

      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return { status: 'success', message: 'Target kurikulum surah berhasil diperbarui!' };
    });
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

function normWafaJilid(val) {
  if (!val) return '';
  var s = String(val).trim();
  var matchJ = s.match(/^jilid\s*([1-5])/i);
  if (matchJ) return 'Wafa ' + matchJ[1];
  if (/^[1-5]$/.test(s)) return 'Wafa ' + s;
  var matchW = s.match(/^wafa\s*([1-5])/i);
  if (matchW) return 'Wafa ' + matchW[1];
  if (/tajwid/i.test(s)) return "Al-Qur'an/Tajwid";
  if (/gh[ao]rib/i.test(s)) return "Al-Qur'an/Gharib";
  if (/al[\s-]*qur'?an/i.test(s)) return "Al-Qur'an";
  return s;
}

/**
 * ============================================================================
 * 4. PENARIKAN DATA SISWA & NILAI RAPOR (CERDAS GANDA & ANTI SALAH KOLOM)
 * ============================================================================
 */
function getRaportStudentsData(idGuru, idKelas, semester, tahunPelajaran, authToken, isPrintPreviewMode) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { students: [], total: 0 });
    var isPreviewAccess = Boolean(isPrintPreviewMode === true || isPrintPreviewMode === 'true');
    if (!isPreviewAccess) {
      idGuru = resolveEffectiveGuruForSession_(idGuru, auth.session);
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();

    var sheetSiswa = ss.getSheetByName('Data_Siswa');
    var sheetGuru = ss.getSheetByName('Data_Guru');
    var sheetRaport = ss.getSheetByName('Data_Raport');

    var raportSettings = getRaportSettings();
    var targetSem = String(semester || raportSettings.semester || 'Genap').trim();
    var targetTP = String(tahunPelajaran || raportSettings.tahunPelajaran || '2025/2026').trim();

    var sLast = sheetSiswa ? sheetSiswa.getLastRow() : 0;
    var gLast = sheetGuru ? sheetGuru.getLastRow() : 0;
    var rLast = sheetRaport ? sheetRaport.getLastRow() : 0;

    var cacheVer = (typeof getAppCacheVersion === 'function') ? getAppCacheVersion() : '1';
    var modeFlag = isPreviewAccess ? 'P' : 'E';
    var cacheKey = (typeof buildSafeCacheKey_ === 'function')
      ? buildSafeCacheKey_('RAPORT_DATA_V2_', [cacheVer, sLast, gLast, rLast, modeFlag, idGuru, idKelas, targetSem, targetTP])
      : ('RAPORT_DATA_V2_' + cacheVer + '_' + sLast + '_' + rLast + '_' + modeFlag + '_' + idGuru + '_' + idKelas + '_' + targetSem);

    if (typeof cacheGetChunked_ === 'function') {
      var cachedRap = cacheGetChunked_(cacheKey);
      if (cachedRap && cachedRap.status === 'success') {
        return cachedRap;
      }
    }

    // Petakan Master Guru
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
          guruLookup[normTeacherKeyRaport(gid)] = gid;
          guruLookup[normTeacherKeyRaport(gnama)] = gid;
        }
      }
    }

    var targetRes = getRaportCurriculumTargets(targetSem);
    var curTargets = targetRes.targets || {};

    // Ambil Data Rapor Tersimpan
    var existingRaportMap = {};
    if (sheetRaport && sheetRaport.getLastRow() > 1) {
      var lastColRaport = Math.max(sheetRaport.getLastColumn(), 29);
      var rData = sheetRaport.getRange(2, 1, sheetRaport.getLastRow() - 1, lastColRaport).getDisplayValues();
      for (var r = 0; r < rData.length; r++) {
        var row = rData[r];
        var rSem = String(row[2] || '').trim().toLowerCase();
        var rTP = String(row[3] || '').trim();
        var rSiswaId = String(row[4] || '').trim();

        if (rSem === targetSem.toLowerCase() && (!targetTP || rTP === targetTP)) {
          var parsedExtraUlangan = [];
          var rawExtra = (row.length >= 28) ? String(row[27] || '').trim() : '';
          if (rawExtra && rawExtra.charAt(0) === '[') {
            try {
              var arrEx = JSON.parse(rawExtra);
              if (Array.isArray(arrEx)) parsedExtraUlangan = arrEx;
            } catch (eU) {}
          }
          var parsedMeta = (row.length >= 29) ? parseRaportCustomDescMetaBackend(row[28]) : null;
          var parsedWafaExtra = (row.length >= 29) ? parseRaportWafaExtraMetaBackend(row[28]) : { teoriTajwid: '', teoriGharib: '' };
          existingRaportMap[rSiswaId] = {
            idRaport: row[0],
            wafaJilid: row[8],
            wafaHalaman: row[9],
            wafaHarian: row[10],
            wafaFashahah: row[11],
            wafaTajwid: row[12],
            wafaKelancaran: row[13],
            wafaIrama: row[14],
            wafaTeoriTajwid: parsedWafaExtra.teoriTajwid,
            wafaTeoriGharib: parsedWafaExtra.teoriGharib,
            nilaiRaporWafa: row[15],
            wafaDeskripsiBaik: row[16],
            wafaDeskripsiBimbingan: row[17],
            tahfidzTarget: row[18],
            tahfidzCapaian: row[19],
            tahfidzHarian: row[20],
            tahfidzUlangan1: row[21],
            tahfidzUlangan2: row[22],
            tahfidzUlanganList: parsedExtraUlangan,
            nilaiRaporTahfidz: row[23],
            tahfidzDeskripsiBaik: row[24],
            tahfidzDeskripsiBimbingan: row[25],
            catatanGuru: row[26],
            customDescMeta: parsedMeta
          };
        }
      }
    }

    // Ambil Data Capaian Bulanan Terakhir dari Log_Monitoring
    var sheetLog = ss.getSheetByName('Log_Monitoring');
    var latestBulananMap = {};
    if (sheetLog && sheetLog.getLastRow() > 1) {
      var lastColLog = Math.max(sheetLog.getLastColumn(), 15);
      var logData = sheetLog.getRange(2, 1, sheetLog.getLastRow() - 1, lastColLog).getDisplayValues();
      for (var l = 0; l < logData.length; l++) {
        var lRow = logData[l];
        var lSiswaId = String(lRow[6] || '').trim(); // ID_Siswa
        if (lSiswaId) {
          latestBulananMap[lSiswaId] = {
            bulan: String(lRow[2] || '').trim(),
            wafaJilid: normWafaJilid(lRow[8]),
            wafaHalaman: String(lRow[9] || '').trim(),
            wafaStatus: String(lRow[10] || '').trim(),
            tahfidzJuz: String(lRow[11] || 'Juz 30').trim(),
            tahfidzSurah: String(lRow[12] || '').trim(),
            tahfidzAyat: String(lRow[13] || '').trim(),
            tahfidzStatus: String(lRow[14] || '').trim()
          };
        }
      }
    }

    // DETEKSI HEADER DINAMIS SHEET DATA_SISWA (ANTI SALAH KOLOM)
    var students = [];
    var colMap = { id: 0, nama: 1, guru: 2, idKelas: 3, kelas: -1, nis: -1, nisn: -1 };

    if (sheetSiswa && sheetSiswa.getLastRow() > 1) {
      var lastCol = sheetSiswa.getLastColumn();
      var headers = sheetSiswa.getRange(1, 1, 1, lastCol).getDisplayValues()[0];

      for (var h = 0; h < headers.length; h++) {
        var hName = String(headers[h] || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (hName === 'IDSISWA' || hName === 'ID') colMap.id = h;
        else if (hName === 'NAMASISWA' || hName === 'NAMA') colMap.nama = h;
        else if (hName === 'IDGURU' || hName === 'GURU') colMap.guru = h;
        else if (hName === 'IDKELAS') colMap.idKelas = h;
        else if (hName === 'KELAS') colMap.kelas = h;
        else if (hName === 'NIS') colMap.nis = h;
        else if (hName === 'NISN') colMap.nisn = h;
      }

      var sRows = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, lastCol).getDisplayValues();

      var targetClassRawStr = String(idKelas || '').trim();
      var jenjangFilterMatch = targetClassRawStr.match(/^jenjang[_\s-]*([1-6])$/i);
      var targetJenjangFilter = jenjangFilterMatch ? jenjangFilterMatch[1] : '';
      var targetClassCanon = canonicalClassRaport(idKelas);
      var targetGuruRaw = String(idGuru || '').trim();
      var isAllTeachers = (!targetGuruRaw || targetGuruRaw === 'Semua' || targetGuruRaw.toLowerCase().indexOf('semua') !== -1);
      var isAllClasses = (!targetClassCanon || targetClassCanon === 'semua' || targetClassCanon === 'kelompoksemuajenjang' || targetClassCanon === '');

      var targetGuruIdResolved = isAllTeachers ? '' : resolveTeacherIdRaport(targetGuruRaw, guruLookup);
      var targetGuruNorm = normTeacherKeyRaport(targetGuruRaw);

      for (var s = 0; s < sRows.length; s++) {
        var sId = String(sRows[s][colMap.id] || '').trim();
        var sNama = String(sRows[s][colMap.nama] || '').trim();
        var sGuruRaw = String(sRows[s][colMap.guru] || '').trim();

        // Resolusi Nilai Kelas Anti-Kosong (Cek kolom Kelas, ID_Kelas, atau index 3/4)
        var valColKelas = (colMap.kelas !== -1 && colMap.kelas < sRows[s].length) ? String(sRows[s][colMap.kelas] || '').trim() : '';
        var valColIdKelas = (colMap.idKelas !== -1 && colMap.idKelas < sRows[s].length) ? String(sRows[s][colMap.idKelas] || '').trim() : '';
        var valColIndex3 = (sRows[s].length > 3) ? String(sRows[s][3] || '').trim() : '';
        var valColIndex4 = (sRows[s].length > 4) ? String(sRows[s][4] || '').trim() : '';

        var sKelas = valColKelas || valColIdKelas || valColIndex3 || valColIndex4 || '';

        var sNis = (colMap.nis !== -1 && colMap.nis < sRows[s].length) ? String(sRows[s][colMap.nis] || '').trim() : '';
        var sNisn = (colMap.nisn !== -1 && colMap.nisn < sRows[s].length) ? String(sRows[s][colMap.nisn] || '').trim() : '';

        if (!sNama) continue;

        var sGuruResolved = resolveTeacherIdRaport(sGuruRaw, guruLookup);
        var sNamaGuru = guruMap[sGuruResolved] || guruMap[sGuruRaw] || sGuruRaw || 'Belum Ditugaskan';
        var sNormGuru = normTeacherKeyRaport(sNamaGuru);
        var sNormGuruRaw = normTeacherKeyRaport(sGuruRaw);

        var sCanonKelas = canonicalClassRaport(sKelas);
        var sJenjangMatch = sKelas.match(/[1-6]/);
        var sJenjang = sJenjangMatch ? sJenjangMatch[0] : (sCanonKelas.charAt(0) || '');

        var hasAssignedGuru = Boolean(sGuruRaw && sNormGuru && sNormGuru !== 'belumditugaskan');
        var matchGuru = isAllTeachers || (hasAssignedGuru && (
          (targetGuruIdResolved && (sGuruResolved === targetGuruIdResolved || sGuruRaw === targetGuruIdResolved)) ||
          (targetGuruNorm && (
            (sNormGuru && (sNormGuru.indexOf(targetGuruNorm) !== -1 || targetGuruNorm.indexOf(sNormGuru) !== -1)) ||
            (sNormGuruRaw && (sNormGuruRaw.indexOf(targetGuruNorm) !== -1 || targetGuruNorm.indexOf(sNormGuruRaw) !== -1))
          ))
        ));

        var matchKelas = isAllClasses ||
          (targetJenjangFilter ? (sJenjang === targetJenjangFilter) : (sCanonKelas === targetClassCanon || sKelas.toLowerCase().indexOf(targetClassCanon) !== -1));

        if (matchGuru && matchKelas) {
          var jenjangMatch = sKelas.match(/[1-6]/);
          var jenjang = jenjangMatch ? jenjangMatch[0] : (sCanonKelas.charAt(0) || '1');
          var targetKurikulum = curTargets[jenjang] || curTargets['1'];

          var ex = existingRaportMap[sId] || {};
          var lb = latestBulananMap[sId] || {};

          var wafaJilid = normWafaJilid(ex.wafaJilid || lb.wafaJilid || (jenjang === '1' ? 'Wafa 2' : (jenjang === '2' ? 'Wafa 3' : 'Wafa 5')));
          var isWafaHalMode = (typeof getWafaInputModeBackend === 'function') ? (getWafaInputModeBackend(wafaJilid) === 'halaman') : true;
          var wafaHalaman = ex.wafaHalaman || (lb.wafaHalaman ? extractFinalWafaPageForRaportServer(lb.wafaHalaman, wafaJilid) : (isWafaHalMode ? '44' : ''));
          var wafaHarian = ex.wafaHarian || '';
          var wafaFashahah = ex.wafaFashahah || '';
          var wafaTajwid = ex.wafaTajwid || '';
          var wafaKelancaran = ex.wafaKelancaran || '';
          var wafaIrama = ex.wafaIrama || '';
          var wafaTeoriTajwid = ex.wafaTeoriTajwid || '';
          var wafaTeoriGharib = ex.wafaTeoriGharib || '';
          var calcNilaiRaporWafa = hitungNilaiRaporWafa(wafaHarian, wafaFashahah, wafaTajwid, wafaKelancaran, wafaIrama, wafaTeoriTajwid, wafaTeoriGharib);
          var nilaiRaporWafa = (calcNilaiRaporWafa !== '') ? calcNilaiRaporWafa : (ex.nilaiRaporWafa !== undefined && ex.nilaiRaporWafa !== '' ? ex.nilaiRaporWafa : '');

          var jenjangBagianList = (targetKurikulum && Array.isArray(targetKurikulum.tahfidzBagianList) && targetKurikulum.tahfidzBagianList.length > 0)
            ? targetKurikulum.tahfidzBagianList
            : [targetKurikulum.tahfidzSurahBagian1, targetKurikulum.tahfidzSurahBagian2].filter(Boolean);
          var defaultSemTarget = (targetKurikulum && targetKurikulum.tahfidzTargetSemester)
            ? targetKurikulum.tahfidzTargetSemester
            : buildCombinedTargetRangeBackend(jenjangBagianList);
          var tahfidzTarget = ex.tahfidzTarget || defaultSemTarget;
          var defaultTahfidzCapaian = '';
          if (lb.tahfidzSurah) {
            defaultTahfidzCapaian = buildTahfidzCapaianLabelServer(lb.tahfidzSurah, lb.tahfidzAyat);
          } else {
            var surahFallback = (jenjangBagianList[0] || targetKurikulum.tahfidzSurahBagian1 || '').replace(/^q\.s\.?\s*/i, '').trim();
            if (surahFallback) {
              var sParts = splitTahfidzSurahRangePartsBackend(surahFallback);
              var lastS = sParts.length > 0 ? sParts[sParts.length - 1].replace(/^q\.s\.?\s*/i, '').trim() : '';
              defaultTahfidzCapaian = lastS ? ('Q.S. ' + lastS + ': Selesai') : 'Q.S. At-Takwir: Selesai';
            } else {
              defaultTahfidzCapaian = 'Q.S. At-Takwir: Selesai';
            }
          }
          var tahfidzCapaian = ex.tahfidzCapaian;
          if (!tahfidzCapaian || tahfidzCapaian === 'Selesai Sesuai Target') {
            tahfidzCapaian = defaultTahfidzCapaian;
          }
          var tahfidzHarian = ex.tahfidzHarian || '';
          var tahfidzUlangan1 = ex.tahfidzUlangan1 || '';
          var tahfidzUlangan2 = ex.tahfidzUlangan2 || '';
          var partTargetCount = Math.max(jenjangBagianList.length || 2, (ex.tahfidzUlanganList ? ex.tahfidzUlanganList.length : 0));
          var tahfidzUlanganList = [];
          for (var pIdx = 0; pIdx < partTargetCount; pIdx++) {
            if (ex.tahfidzUlanganList && ex.tahfidzUlanganList[pIdx] !== undefined && String(ex.tahfidzUlanganList[pIdx]).trim() !== '') {
              tahfidzUlanganList.push(String(ex.tahfidzUlanganList[pIdx]).trim());
            } else if (pIdx === 0) {
              tahfidzUlanganList.push(tahfidzUlangan1);
            } else if (pIdx === 1) {
              tahfidzUlanganList.push(tahfidzUlangan2);
            } else {
              tahfidzUlanganList.push('');
            }
          }
          var calcNilaiRaporTahfidz = hitungNilaiRaporTahfidz(tahfidzHarian, tahfidzUlanganList);
          var nilaiRaporTahfidz = (calcNilaiRaporTahfidz !== '') ? calcNilaiRaporTahfidz : (ex.nilaiRaporTahfidz !== undefined && ex.nilaiRaporTahfidz !== '' ? ex.nilaiRaporTahfidz : '');

          var catatanGuru = ex.catatanGuru || 'Ananda sudah mandiri dalam membaca Wafa dan menghafal surah. Mohon bimbingan ayah bunda untuk senantiasa membiasakan ananda membaca Wafa serta melakukan muraja\'ah hafalan di rumah agar kemampuan membaca dan menghafal Al-Qur\'an semakin mantap dan konsisten .';

          var dispSiswaRaport = (typeof formatStudentNameTitleCaseBackend === 'function') ? formatStudentNameTitleCaseBackend(sNama) : sNama;

          var metaCustom = ex.customDescMeta || null;
          var wDescBaikVal = ex.wafaDeskripsiBaik || 'Fashahah';
          var wDescBimbVal = ex.wafaDeskripsiBimbingan || 'Tajwid';
          var tDescBaikVal = ex.tahfidzDeskripsiBaik || jenjangBagianList[0] || targetKurikulum.tahfidzSurahBagian1 || '';
          var tDescBimbVal = ex.tahfidzDeskripsiBimbingan || jenjangBagianList[1] || jenjangBagianList[0] || targetKurikulum.tahfidzSurahBagian2 || '';

          var isWBaikCustom = metaCustom ? Boolean(metaCustom.wafaBaik) : Boolean(ex.wafaDeskripsiBaik && !isPresetWafaAspectBackend(ex.wafaDeskripsiBaik));
          var isWBimbCustom = metaCustom ? Boolean(metaCustom.wafaBimbingan) : Boolean(ex.wafaDeskripsiBimbingan && !isPresetWafaAspectBackend(ex.wafaDeskripsiBimbingan));
          var isTBaikCustom = metaCustom ? Boolean(metaCustom.tahfidzBaik) : Boolean(ex.tahfidzDeskripsiBaik && jenjangBagianList.indexOf(ex.tahfidzDeskripsiBaik) === -1 && !/^Q\.S\./i.test(ex.tahfidzDeskripsiBaik));
          var isTBimbCustom = metaCustom ? Boolean(metaCustom.tahfidzBimbingan) : Boolean(ex.tahfidzDeskripsiBimbingan && jenjangBagianList.indexOf(ex.tahfidzDeskripsiBimbingan) === -1 && !/^Q\.S\./i.test(ex.tahfidzDeskripsiBimbingan));

          students.push({
            idSiswa: sId,
            namaSiswa: dispSiswaRaport,
            nis: sNis,
            nisn: sNisn,
            kelas: sKelas,
            kelasFormal: formatKelasRaportFormal(sKelas),
            fase: tentukanFaseKelas(sKelas),
            idGuru: sGuruResolved,
            namaGuru: sNamaGuru,
            jenjang: jenjang,
            targetKurikulum: targetKurikulum,
            latestBulanan: lb,
            wafaJilid: wafaJilid,
            wafaHalaman: wafaHalaman,
            wafaHarian: wafaHarian,
            wafaFashahah: wafaFashahah,
            wafaTajwid: wafaTajwid,
            wafaKelancaran: wafaKelancaran,
            wafaIrama: wafaIrama,
            wafaTeoriTajwid: wafaTeoriTajwid,
            wafaTeoriGharib: wafaTeoriGharib,
            nilaiRaporWafa: nilaiRaporWafa,
            wafaDeskripsiBaik: wDescBaikVal,
            wafaDeskripsiBimbingan: wDescBimbVal,
            wafaBaikCustom: isWBaikCustom,
            wafaBimbinganCustom: isWBimbCustom,
            tahfidzTarget: tahfidzTarget,
            tahfidzCapaian: tahfidzCapaian,
            tahfidzHarian: tahfidzHarian,
            tahfidzUlangan1: tahfidzUlanganList[0] || '',
            tahfidzUlangan2: tahfidzUlanganList[1] || '',
            tahfidzUlanganList: tahfidzUlanganList,
            nilaiRaporTahfidz: nilaiRaporTahfidz,
            tahfidzDeskripsiBaik: tDescBaikVal,
            tahfidzDeskripsiBimbingan: tDescBimbVal,
            tahfidzBaikCustom: isTBaikCustom,
            tahfidzBimbinganCustom: isTBimbCustom,
            catatanGuru: catatanGuru,
            sudahTersimpan: Boolean(ex.idRaport)
          });
        }
      }
    }

    students.sort(function(a, b) {
      return a.namaSiswa.localeCompare(b.namaSiswa, 'id', { sensitivity: 'base' });
    });

    var resRaport = {
      status: 'success',
      students: students,
      total: students.length,
      settings: raportSettings,
      curriculumTargets: curTargets
    };
    if (typeof cachePutChunked_ === 'function') {
      cachePutChunked_(cacheKey, resRaport, 600);
    }
    return resRaport;
  } catch (err) {
    Logger.log('Error getRaportStudentsData: ' + err.toString());
    return { status: 'error', message: err.toString(), students: [], total: 0 };
  }
}

/**
 * ============================================================================
 * 5. SIMPAN NOMOR INDUK (NIS & NISN) KE MASTER DATA_SISWA SECARA DINAMIS
 * ============================================================================
 */
function saveStudentNisNisn(idSiswa, nis, nisn, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return auth.errorRes;
    if (!idSiswa) return { status: 'error', message: 'ID Siswa tidak valid.' };

    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan NIS/NISN siswa. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      ensureRaportDatabaseSchema_(ss);

      var sheetSiswa = ss.getSheetByName('Data_Siswa');
      if (!sheetSiswa || sheetSiswa.getLastRow() <= 1) {
        return { status: 'error', message: 'Sheet Data_Siswa tidak ditemukan.' };
      }

      var lastCol = sheetSiswa.getLastColumn();
      var headers = sheetSiswa.getRange(1, 1, 1, lastCol).getDisplayValues()[0];

      var colId = 0, colNis = -1, colNisn = -1, colGuru = -1;
      for (var h = 0; h < headers.length; h++) {
        var hName = String(headers[h] || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (hName === 'IDSISWA' || hName === 'ID') colId = h;
        else if (hName === 'NIS') colNis = h;
        else if (hName === 'NISN') colNisn = h;
        else if (hName === 'IDGURU' || hName === 'GURU' || hName === 'PEMBIMBING') colGuru = h;
      }

      if (colNis === -1 || colNisn === -1) {
        ensureRaportDatabaseSchema_(ss);
        headers = sheetSiswa.getRange(1, 1, 1, sheetSiswa.getLastColumn()).getDisplayValues()[0];
        for (var h2 = 0; h2 < headers.length; h2++) {
          var hName2 = String(headers[h2] || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
          if (hName2 === 'NIS') colNis = h2;
          else if (hName2 === 'NISN') colNisn = h2;
        }
      }

      var sData = sheetSiswa.getRange(2, 1, sheetSiswa.getLastRow() - 1, lastCol).getDisplayValues();
      var targetSId = String(idSiswa).trim().toLowerCase();
      var targetRowIndex = -1;

      for (var i = 0; i < sData.length; i++) {
        if (String(sData[i][colId] || '').trim().toLowerCase() === targetSId) {
          targetRowIndex = i + 2;
          break;
        }
      }

      if (targetRowIndex === -1) {
        return { status: 'error', message: 'Data siswa tidak ditemukan di sheet Data_Siswa.' };
      }

      if (auth.session.role === 'guru' && colGuru !== -1) {
        var rowGuruRaw = String(sData[targetRowIndex - 2][colGuru] || '').trim();
        var sesGuruId = String(auth.session.idGuru || '').trim();
        var sesGuruNama = String(auth.session.nama || '').trim();
        if (rowGuruRaw && sesGuruId &&
            normTeacherKeyRaport(rowGuruRaw) !== normTeacherKeyRaport(sesGuruId) &&
            normTeacherKeyRaport(rowGuruRaw) !== normTeacherKeyRaport(sesGuruNama)) {
          return { status: 'error', forbidden: true, message: 'Akses ditolak: Siswa ini bukan binaan Anda.' };
        }
      }

      if (colNis !== -1) {
        var nisCell = sheetSiswa.getRange(targetRowIndex, colNis + 1);
        nisCell.setNumberFormat('@');
        nisCell.setValue(String(nis || '').trim());
      }
      if (colNisn !== -1) {
        var nisnCell = sheetSiswa.getRange(targetRowIndex, colNisn + 1);
        nisnCell.setNumberFormat('@');
        nisnCell.setValue(String(nisn || '').trim());
      }

      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return { status: 'success', message: 'Nomor NIS & NISN siswa berhasil diperbarui permanen!' };
    });
  } catch (err) {
    Logger.log('Error saveStudentNisNisn: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

/**
 * ============================================================================
 * 6. SIMPAN DATA INPUT NILAI RAPOR KE SHEET DATA_RAPORT
 * ============================================================================
 */
function saveRaportBatchData(payload, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru'], payload);
    if (!auth.ok) return auth.errorRes;
    if (!payload || !payload.students || payload.students.length === 0) {
      return { status: 'error', message: 'Data nilai raport kosong.' };
    }
    if (auth.session.role === 'guru') {
      var guruScope = resolveEffectiveGuruForSession_('', auth.session);
      for (var gsIdx = 0; gsIdx < payload.students.length; gsIdx++) {
        payload.students[gsIdx].idGuru = guruScope;
      }
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk menyimpan nilai rapor. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      ensureRaportDatabaseSchema_(ss);

      var sheet = ss.getSheetByName('Data_Raport');
      if (sheet.getLastColumn() < 28) {
        sheet.getRange(1, 28).setValue('Tahfidz_Ulangan_Extra');
      }
      if (sheet.getLastColumn() < 29) {
        sheet.getRange(1, 29).setValue('Raport_Meta_JSON');
      }
      var semester = String(payload.semester || 'Genap').trim();
      var tahunPelajaran = String(payload.tahunPelajaran || '2025/2026').trim();
      var nowStr = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm:ss');

      var existingRows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, Math.max(sheet.getLastColumn(), 29)).getDisplayValues() : [];
      var rowMap = {};

      for (var r = 0; r < existingRows.length; r++) {
        var rSem = String(existingRows[r][2]).trim().toLowerCase();
        var rTP = String(existingRows[r][3]).trim();
        var rSiswaId = String(existingRows[r][4]).trim();
        var key = rSiswaId + '_' + rSem + '_' + rTP;
        rowMap[key] = r + 2;
      }

      var toInsert = [];

      payload.students.forEach(function (s) {
        var sId = String(s.idSiswa).trim();
        var key = sId + '_' + semester.toLowerCase() + '_' + tahunPelajaran;

        var uList = (Array.isArray(s.tahfidzUlanganList) && s.tahfidzUlanganList.length > 0)
          ? s.tahfidzUlanganList.map(function (v) { return String(v === undefined || v === null ? '' : v).trim(); })
          : [String(s.tahfidzUlangan1 || '').trim(), String(s.tahfidzUlangan2 || '').trim()];

        var nRaporWafa = hitungNilaiRaporWafa(s.wafaHarian, s.wafaFashahah, s.wafaTajwid, s.wafaKelancaran, s.wafaIrama, s.wafaTeoriTajwid, s.wafaTeoriGharib);
        var nRaporTahfidz = hitungNilaiRaporTahfidz(s.tahfidzHarian, uList);
        var existingRowNum = rowMap[key];
        var existingRaportId = existingRowNum ? String(existingRows[existingRowNum - 2][0] || '').trim() : '';

        var rowValues = [
          s.idRaport || existingRaportId || ('RAP-' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMddHHmmss') + '-' + Math.floor(100 + Math.random() * 900)),
          nowStr,
          semester,
          tahunPelajaran,
          sId,
          s.namaSiswa || '',
          s.kelas || '',
          s.idGuru || '',
          s.wafaJilid || '',
          s.wafaHalaman || '',
          s.wafaHarian || '',
          s.wafaFashahah || '',
          s.wafaTajwid || '',
          s.wafaKelancaran || '',
          s.wafaIrama || '',
          nRaporWafa,
          s.wafaDeskripsiBaik || '',
          s.wafaDeskripsiBimbingan || '',
          s.tahfidzTarget || '',
          s.tahfidzCapaian || '',
          s.tahfidzHarian || '',
          uList[0] || '',
          uList[1] || '',
          nRaporTahfidz,
          s.tahfidzDeskripsiBaik || '',
          s.tahfidzDeskripsiBimbingan || '',
          s.catatanGuru || '',
          JSON.stringify(uList),
          JSON.stringify({
            customDesc: {
              wafaBaik: Boolean(s.wafaBaikCustom),
              wafaBimbingan: Boolean(s.wafaBimbinganCustom),
              tahfidzBaik: Boolean(s.tahfidzBaikCustom),
              tahfidzBimbingan: Boolean(s.tahfidzBimbinganCustom)
            },
            wafaExtra: {
              teoriTajwid: String(s.wafaTeoriTajwid === undefined || s.wafaTeoriTajwid === null ? '' : s.wafaTeoriTajwid).trim(),
              teoriGharib: String(s.wafaTeoriGharib === undefined || s.wafaTeoriGharib === null ? '' : s.wafaTeoriGharib).trim()
            }
          })
        ];

        if (existingRowNum) {
          sheet.getRange(existingRowNum, 1, 1, 29).setValues([rowValues]);
        } else {
          toInsert.push(rowValues);
        }
      });

      if (toInsert.length > 0) {
        sheet.getRange(sheet.getLastRow() + 1, 1, toInsert.length, 29).setValues(toInsert);
      }

      SpreadsheetApp.flush();
      if (typeof invalidateDataCaches_ === 'function') invalidateDataCaches_();
      return { status: 'success', message: 'Data nilai rapor ' + payload.students.length + ' siswa berhasil disimpan!' };
    });
  } catch (err) {
    Logger.log('Error saveRaportBatchData: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

/**
 * ============================================================================
 * 7. GENERATOR CETAK PDF RAPOR F4 RESMI (100% STANDAR RESMI F4)
 * ============================================================================
 */
function formatSigneeNameHtml(name, refMaxLen, baseFontPt) {
  var s = String(name || '').trim();
  var escS = (typeof escapeHtmlPdfBackend_ === 'function')
    ? escapeHtmlPdfBackend_(s)
    : s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  var len = (typeof refMaxLen === 'number' && refMaxLen > 0) ? Math.max(s.length, refMaxLen) : s.length;
  var basePt = (typeof baseFontPt === 'number' && !isNaN(baseFontPt)) ? baseFontPt : 12;
  var fsNum = basePt;
  var ls = 'normal';
  if (len > 35) {
    fsNum = Math.min(basePt, 9.5);
    ls = '-0.5px';
  } else if (len > 30) {
    fsNum = Math.min(basePt, 10);
    ls = '-0.3px';
  } else if (len > 25) {
    fsNum = Math.min(basePt, 11);
    ls = '-0.2px';
  }
  return '<span style="display: inline-block; width: 100%; white-space: nowrap; overflow: visible; font-size: ' + fsNum + 'pt; letter-spacing: ' + ls + '; font-weight: bold;">' + escS + '</span>';
}

function buildSingleRaportPageHtml(studentData, set, logoRobbaniSrc, logoWafaSrc, watermarkSrc, watermarkIsPreFaded) {
  var escRap = function(v) {
    return (typeof escapeHtmlPdfBackend_ === 'function')
      ? escapeHtmlPdfBackend_(v)
      : String(v === undefined || v === null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  var titimangsa = set.tempatTitimangsa || 'Banjarbaru';
  var tglCetak = set.tanggalRaport || '26 Juni 2026';
  var kelasSiswa = studentData.kelas || studentData.kelasFormal || '';
  var appSetForRaport = (typeof getAppSettings === 'function') ? getAppSettings() : set;
  var pejabatResolved = (typeof resolvePejabatPenandatanganBackend === 'function')
    ? resolvePejabatPenandatanganBackend(kelasSiswa, appSetForRaport)
    : null;
  var namaKepsek = String((pejabatResolved && pejabatResolved.namaKepalaSekolah) || set.namaKepalaSekolah || '').trim() || '-';
  var namaWaka = String(
    (pejabatResolved ? (pejabatResolved.mode === 'single' ? pejabatResolved.namaWaka : (pejabatResolved.namaWaka2 || pejabatResolved.namaWaka1)) : '')
    || set.namaWakaAlquran
    || ''
  ).trim() || '-';
  var namaPengajar = String(studentData.namaGuru || namaWaka || "Pengajar Al-Qur'an").trim();
  var maxSigneeLen = Math.max(namaKepsek.length, namaWaka.length, namaPengajar.length);
  var namaSekolahRaport = String(set.namaSekolah || 'SDIT Robbani').trim();
  var jabatanKepsek = /^kepala\b/i.test(namaSekolahRaport) ? namaSekolahRaport : ('Kepala ' + namaSekolahRaport);
  var alamatSekolah = set.alamatSekolah || 'Jl. Bumi Berkat 5, RT. 10 Sungai Ulin';
  var catatanGuruFinal = String(studentData.catatanGuru || '').trim() || buildDefaultRaportNoteServer(studentData.namaSiswa);

  var calcWafaPdf = hitungNilaiRaporWafa(studentData.wafaHarian, studentData.wafaFashahah, studentData.wafaTajwid, studentData.wafaKelancaran, studentData.wafaIrama, studentData.wafaTeoriTajwid, studentData.wafaTeoriGharib);
  var nWafa = (calcWafaPdf !== '') ? calcWafaPdf : (studentData.nilaiRaporWafa !== undefined && studentData.nilaiRaporWafa !== '' ? studentData.nilaiRaporWafa : '');
  var tUlanganInput = (Array.isArray(studentData.tahfidzUlanganList) && studentData.tahfidzUlanganList.length > 0)
    ? studentData.tahfidzUlanganList
    : [studentData.tahfidzUlangan1, studentData.tahfidzUlangan2];
  var calcTahfidzPdf = hitungNilaiRaporTahfidz(studentData.tahfidzHarian, tUlanganInput);
  var nTahfidz = (calcTahfidzPdf !== '') ? calcTahfidzPdf : (studentData.nilaiRaporTahfidz !== undefined && studentData.nilaiRaporTahfidz !== '' ? studentData.nilaiRaporTahfidz : '');

  var wafaKompetensi = generateDeskripsiWafa(
    studentData.wafaDeskripsiBaik,
    studentData.wafaDeskripsiBimbingan,
    Boolean(studentData.wafaBaikCustom),
    Boolean(studentData.wafaBimbinganCustom),
    nWafa,
    set.deskripsiPredikatRules
  );
  var tahfidzKompetensi = generateDeskripsiTahfidz(
    studentData.tahfidzDeskripsiBaik,
    studentData.tahfidzDeskripsiBimbingan,
    Boolean(studentData.tahfidzBaikCustom),
    Boolean(studentData.tahfidzBimbinganCustom),
    nTahfidz,
    set.deskripsiPredikatRules
  );

  var layout = sanitizeRaportLayoutServer(set.raportLayout, set.logoSekolahHeight, set.logoWafaHeight);
  var wmLeftMm = Math.round((((layout.watermark.leftPct / 100) * 215) - 14) * 10) / 10;
  var wmTopMm = Math.round((((layout.watermark.topPct / 100) * 330) - 10) * 10) / 10;
  var wmWidthMm = Math.round(((layout.watermark.widthPct / 100) * 215) * 10) / 10;

  var wmImgOpacity = watermarkIsPreFaded ? '1' : String(layout.watermark.opacity);
  var watermarkHtml = '';
  if (watermarkSrc) {
    watermarkHtml = '<div style="position: absolute; left: ' + wmLeftMm + 'mm; top: ' + wmTopMm + 'mm; width: ' + wmWidthMm + 'mm; margin: 0; padding: 0; z-index: 0; overflow: visible;">' +
      '<img src="' + watermarkSrc + '" style="display: block; width: 100%; height: auto; opacity: ' + wmImgOpacity + ';" alt="">' +
    '</div>';
  }

  var pdfTitleStyle = computeRaportPdfTitleStyle(layout);
  var bodyFs = clampRaportLayoutNum(layout.bodyFontSizePt, 8.5, 14, 12, 1);
  var bodyFsCss = bodyFs + 'pt';
  var bodyLh = clampRaportLayoutNum(layout.bodyLineHeight, 1.0, 1.8, 1.35, 2);
  var kopTopPx = clampRaportLayoutNum(layout.kopTopPx, 0, 120, 0, 0);
  var signeeGapPx = clampRaportLayoutNum(layout.signeeGapPx, 30, 150, 64, 0);
  var wafaCapaianLabel = (typeof getWafaCapaianLabelBackend === 'function')
    ? getWafaCapaianLabelBackend(studentData.wafaJilid)
    : 'Capaian Halaman:';

  return '<div class="raport-f4-page" style="position: relative; width: 100%; box-sizing: border-box; margin: 0; padding: 0; font-family: \'Arial Narrow\', Arial, sans-serif; font-size: ' + bodyFsCss + '; color: #000; line-height: ' + bodyLh + ';">' +
    watermarkHtml +
    '<div class="raport-inner" style="position: relative; z-index: 1; width: 100%; margin: 0; padding: 0;">' +
    // KOP SURAT (POSISI & UKURAN TERSINKRON DENGAN EDITOR TATA LETAK PREVIEW + AMAN PDF 1 BARIS)
    '<div class="kop-canvas" style="position: relative; width: 100%; margin-top: ' + kopTopPx + 'px; height: ' + layout.kopHeightPx + 'px; margin-bottom: ' + layout.kopMarginBottomPx + 'px;">' +
      '<div style="position: absolute; left: ' + layout.logoSekolah.leftPct + '%; top: ' + layout.logoSekolah.topPx + 'px; z-index: 2;">' +
        '<img src="' + logoRobbaniSrc + '" style="height: ' + layout.logoSekolah.heightPx + 'px; width: auto; max-width: none; display: block;" alt="' + escRap(namaSekolahRaport) + '">' +
      '</div>' +
      '<div class="title-center" style="position: absolute; left: ' + pdfTitleStyle.leftPct + '%; top: ' + pdfTitleStyle.topPx + 'px; font-size: ' + pdfTitleStyle.fontSizePt + 'pt; font-weight: bold; letter-spacing: 0px; color: #000; text-transform: uppercase; font-family: \'Arial Narrow\', Arial, sans-serif; white-space: nowrap; line-height: 1.2; z-index: 3;">' +
        'LAPORAN HASIL BELAJAR AL-QUR\'AN METODE WAFA' +
      '</div>' +
      '<div style="position: absolute; right: ' + layout.logoWafa.rightPct + '%; top: ' + layout.logoWafa.topPx + 'px; z-index: 2;">' +
        '<img src="' + logoWafaSrc + '" style="height: ' + layout.logoWafa.heightPx + 'px; width: auto; max-width: none; display: block;" alt="Wafa">' +
      '</div>' +
    '</div>' +

    // METADATA SISWA & SEKOLAH
    '<table class="meta-table" style="width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: ' + bodyFsCss + '; font-family: \'Arial Narrow\', Arial, sans-serif;">' +
      '<tr>' +
        '<td style="width: 150px; white-space: nowrap;">Nama Peserta Didik</td>' +
        '<td style="width: 12px; white-space: nowrap;">:</td>' +
        '<td style="width: 235px; font-weight: bold;">' + escRap((typeof formatStudentNameTitleCaseBackend === 'function' ? formatStudentNameTitleCaseBackend(studentData.namaSiswa) : studentData.namaSiswa) || '-') + '</td>' +
        '<td style="width: 118px; white-space: nowrap;">Kelas</td>' +
        '<td style="width: 12px; white-space: nowrap;">:</td>' +
        '<td>' + escRap(studentData.kelasFormal || formatKelasRaportFormal(studentData.kelas)) + '</td>' +
      '</tr>' +
      '<tr>' +
        '<td style="white-space: nowrap;">No Induk</td>' +
        '<td style="white-space: nowrap;">:</td>' +
        '<td>' + escRap(studentData.nis || '') + '</td>' +
        '<td style="white-space: nowrap;">Fase</td>' +
        '<td style="white-space: nowrap;">:</td>' +
        '<td>' + escRap(studentData.fase || tentukanFaseKelas(studentData.kelas)) + '</td>' +
      '</tr>' +
      '<tr>' +
        '<td style="white-space: nowrap;">NISN</td>' +
        '<td style="white-space: nowrap;">:</td>' +
        '<td>' + escRap(studentData.nisn || '') + '</td>' +
        '<td style="white-space: nowrap;">Semester</td>' +
        '<td style="white-space: nowrap;">:</td>' +
        '<td>' + escRap(set.semester || 'Genap') + '</td>' +
      '</tr>' +
      '<tr>' +
        '<td style="white-space: nowrap;">Sekolah</td>' +
        '<td style="white-space: nowrap;">:</td>' +
        '<td>' + escRap(namaSekolahRaport) + '</td>' +
        '<td style="white-space: nowrap;">Tahun Ajaran</td>' +
        '<td style="white-space: nowrap;">:</td>' +
        '<td style="white-space: nowrap;">' + escRap(set.tahunPelajaran || '2025/2026') + '</td>' +
      '</tr>' +
      '<tr>' +
        '<td style="white-space: nowrap;">Alamat</td>' +
        '<td style="white-space: nowrap;">:</td>' +
        '<td colspan="4">' + escRap(alamatSekolah) + '</td>' +
      '</tr>' +
    '</table>' +

    // TABEL 1: NILAI ALQUR'AN & TAHFIDZ
    '<table class="border-table" style="width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: ' + bodyFsCss + '; font-family: \'Arial Narrow\', Arial, sans-serif;">' +
      '<thead>' +
        '<tr>' +
          '<th style="width: 38px; border: 1pt solid #000; padding: 4px; text-align: center; font-weight: bold; font-size: ' + bodyFsCss + ';">NO.</th>' +
          '<th style="width: 280px; border: 1pt solid #000; padding: 4px; text-align: left; font-weight: bold; font-size: ' + bodyFsCss + ';">AL-QUR\'AN & TAHFIDZ</th>' +
          '<th style="width: 60px; border: 1pt solid #000; padding: 4px; text-align: center; font-weight: bold; font-size: ' + bodyFsCss + ';">NILAI</th>' +
          '<th style="border: 1pt solid #000; padding: 4px; text-align: center; font-weight: bold; font-size: ' + bodyFsCss + ';">CAPAIAN KOMPETENSI</th>' +
        '</tr>' +
      '</thead>' +
      '<tbody>' +
        '<tr>' +
          '<td rowspan="2" style="border: 1pt solid #000; padding: 5px; text-align: center; font-weight: bold; vertical-align: top;">1</td>' +
          '<td rowspan="2" style="border: 1pt solid #000; padding: 5px; vertical-align: top;">' +
            '<strong>Al-Qur\'an / Wafa:</strong><br>' +
            escRap(studentData.wafaJilid || 'Wafa 2') + '<br>' +
            '<strong>' + escRap(wafaCapaianLabel) + '</strong><br>' +
            escRap((typeof formatWafaRaportCapaianBackend === 'function')
              ? formatWafaRaportCapaianBackend(studentData.wafaJilid, studentData.wafaHalaman)
              : (studentData.wafaHalaman || (wafaCapaianLabel === 'Capaian Halaman:' ? '44' : '-'))) +
          '</td>' +
          '<td rowspan="2" style="border: 1pt solid #000; padding: 5px; text-align: center; vertical-align: middle; font-size: ' + bodyFsCss + '; font-weight: bold;">' +
            escRap(nWafa || '-') +
          '</td>' +
          '<td style="border: 1pt solid #000; padding: 5px 6px; vertical-align: middle;">' +
            escRap(wafaKompetensi.deskripsiBaik || '-') +
          '</td>' +
        '</tr>' +
        '<tr>' +
          '<td style="border: 1pt solid #000; padding: 5px 6px; vertical-align: middle;">' +
            escRap(wafaKompetensi.deskripsiBimbingan || '-') +
          '</td>' +
        '</tr>' +
        '<tr>' +
          '<td rowspan="2" style="border: 1pt solid #000; padding: 5px; text-align: center; font-weight: bold; vertical-align: top;">2</td>' +
          '<td rowspan="2" style="border: 1pt solid #000; padding: 5px; vertical-align: top;">' +
            '<strong>Tahfidz:</strong><br>' +
            escRap(studentData.tahfidzTarget || 'Q.S. Al-Infithar s.d. Q.S. An-Nazi\'at') + '<br>' +
            '<strong>Capaian Hafalan:</strong><br>' +
            escRap(studentData.tahfidzCapaian || 'Q.S. At-Takwir: Selesai') +
          '</td>' +
          '<td rowspan="2" style="border: 1pt solid #000; padding: 5px; text-align: center; vertical-align: middle; font-size: ' + bodyFsCss + '; font-weight: bold;">' +
            escRap(nTahfidz || '-') +
          '</td>' +
          '<td style="border: 1pt solid #000; padding: 5px 6px; vertical-align: middle;">' +
            escRap(tahfidzKompetensi.deskripsiBaik || '-') +
          '</td>' +
        '</tr>' +
        '<tr>' +
          '<td style="border: 1pt solid #000; padding: 5px 6px; vertical-align: middle;">' +
            escRap(tahfidzKompetensi.deskripsiBimbingan || '-') +
          '</td>' +
        '</tr>' +
      '</tbody>' +
    '</table>' +

    // TABEL 2: CATATAN GURU DAN ORANG TUA / WALI
    '<div style="font-weight: bold; margin-bottom: 3px; font-size: ' + bodyFsCss + '; font-family: \'Arial Narrow\', Arial, sans-serif;">CATATAN GURU DAN ORANG TUA / WALI</div>' +
    '<table class="border-table" style="width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: ' + bodyFsCss + '; font-family: \'Arial Narrow\', Arial, sans-serif;">' +
      '<tr>' +
        '<td style="width: 38px; border: 1pt solid #000; padding: 5px; text-align: center; font-weight: bold; vertical-align: top;">1</td>' +
        '<td style="border: 1pt solid #000; padding: 5px; vertical-align: top;">' +
          '<strong>Catatan Guru Pengajar Al-Qur\'an</strong><br>' +
          '<div style="margin-top: 3px; text-align: justify;">' + escRap(catatanGuruFinal).replace(/\r?\n/g, '<br>') + '</div>' +
        '</td>' +
      '</tr>' +
      '<tr>' +
        '<td style="width: 38px; border: 1pt solid #000; padding: 5px; text-align: center; font-weight: bold; vertical-align: top;">2</td>' +
        '<td style="height: 100px; min-height: 100px; border: 1pt solid #000; padding: 6px 8px; vertical-align: top;">' +
          '<strong>Catatan Orang Tua / Wali Murid *Harap mengisi setelah menerima raport</strong>' +
        '</td>' +
      '</tr>' +
    '</table>' +

    // TITIMANGSA & 3 BLOK TANDA TANGAN PEJABAT
    '<div class="sign-section" style="width: 100%; margin-top: 18px; page-break-inside: avoid;">' +
      '<table style="margin-left: auto; margin-right: 15px; border-collapse: collapse; margin-bottom: 10px; font-size: ' + bodyFsCss + '; font-family: \'Arial Narrow\', Arial, sans-serif;">' +
        '<tr>' +
          '<td style="border: none; padding: 1px 4px 1px 0; text-align: left; width: 85px;">Diberikan di</td>' +
          '<td style="border: none; padding: 1px 4px; text-align: center; width: 10px;">:</td>' +
          '<td style="border: none; padding: 1px 0; text-align: left;">' + escRap(titimangsa) + '</td>' +
        '</tr>' +
        '<tr>' +
          '<td style="border: none; padding: 1px 4px 1px 0; text-align: left; width: 85px;">Tanggal</td>' +
          '<td style="border: none; padding: 1px 4px; text-align: center; width: 10px;">:</td>' +
          '<td style="border: none; padding: 1px 0; text-align: left;">' + escRap(tglCetak) + '</td>' +
        '</tr>' +
      '</table>' +
      '<table class="sign-table" style="width: 100%; border-collapse: collapse; text-align: center; font-size: ' + bodyFsCss + '; font-family: \'Arial Narrow\', Arial, sans-serif;">' +
        '<tr>' +
          '<td style="border: none; vertical-align: top; width: 33.33%; padding: 0 4px;">' +
            escRap(jabatanKepsek) +
          '</td>' +
          '<td style="border: none; vertical-align: top; width: 33.33%; padding: 0 4px;">' +
            'Wakil Kepala Sekolah<br>Bidang Al-Qur\'an' +
          '</td>' +
          '<td style="border: none; vertical-align: top; width: 33.33%; padding: 0 4px;">' +
            'Pengajar Al-Qur\'an' +
          '</td>' +
        '</tr>' +
        '<tr>' +
          '<td style="border: none; vertical-align: bottom; width: 33.33%; padding: ' + signeeGapPx + 'px 4px 0 4px;">' +
            formatSigneeNameHtml(namaKepsek, maxSigneeLen, bodyFs) +
          '</td>' +
          '<td style="border: none; vertical-align: bottom; width: 33.33%; padding: ' + signeeGapPx + 'px 4px 0 4px;">' +
            formatSigneeNameHtml(namaWaka, maxSigneeLen, bodyFs) +
          '</td>' +
          '<td style="border: none; vertical-align: bottom; width: 33.33%; padding: ' + signeeGapPx + 'px 4px 0 4px;">' +
            formatSigneeNameHtml(namaPengajar, maxSigneeLen, bodyFs) +
          '</td>' +
        '</tr>' +
      '</table>' +
    '</div>' +
    '</div>' +

  '</div>';
}

function getRaportWatermarkRawDataUri(authToken, customWmUrl) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return Object.assign({}, auth.errorRes, { dataUri: '' });

    var curSet = getRaportSettings();
    var urlWatermark = (customWmUrl !== undefined)
      ? String(customWmUrl || '').trim()
      : (curSet.watermarkImageUrl !== undefined ? String(curSet.watermarkImageUrl || '').trim() : DEFAULT_RAPORT_WATERMARK_URL);
    if (!urlWatermark) {
      return { status: 'success', dataUri: '' };
    }
    if (typeof normalizeGoogleDriveImageUrlBackend === 'function') {
      urlWatermark = normalizeGoogleDriveImageUrlBackend(urlWatermark) || urlWatermark;
    }
    var wmCacheKey = (typeof buildSafeCacheKey_ === 'function')
      ? buildSafeCacheKey_('WM_RAPORT_RAW_', [urlWatermark])
      : 'WATERMARK_RAPORT_RAW';
    var src = (typeof getLogoDataUriCached === 'function')
      ? getLogoDataUriCached(urlWatermark, wmCacheKey)
      : urlWatermark;
    return { status: 'success', dataUri: src };
  } catch (err) {
    Logger.log('Error getRaportWatermarkRawDataUri: ' + err.toString());
    return { status: 'error', message: err.toString(), dataUri: '' };
  }
}

function getRaportPdfAssetSources(settings) {
  var b = (typeof getBrandingSettings === 'function') ? getBrandingSettings() : {};
  var urlLogoRobbani = (settings && (settings.logoDokumenDataUri || settings.logoDokumenUrl || settings.logoSekolahUrl)) || b.logoDokumenUrl || 'https://lh3.googleusercontent.com/d/1jGtDm05O5l_GZ0iqKQ1JYJTef5GGraY0';
  if (urlLogoRobbani.indexOf('1tBfEmEKCQAHQCDUzjU1xdueGnqHXLpeQ') !== -1) {
    urlLogoRobbani = 'https://lh3.googleusercontent.com/d/1jGtDm05O5l_GZ0iqKQ1JYJTef5GGraY0';
  }
  var urlLogoWafa = (settings && (settings.logoWafaDataUri || settings.logoWafaUrl)) || b.logoWafaUrl || 'https://lh3.googleusercontent.com/d/1dVXUFJPAsLKqM2ni8Tw1K-qKi1OKTWGi';
  if (urlLogoWafa.indexOf('1484P7') !== -1 || !urlLogoWafa) {
    urlLogoWafa = 'https://lh3.googleusercontent.com/d/1dVXUFJPAsLKqM2ni8Tw1K-qKi1OKTWGi';
  }
  var urlWatermark = (settings && settings.watermarkImageUrl !== undefined)
    ? String(settings.watermarkImageUrl || '').trim()
    : DEFAULT_RAPORT_WATERMARK_URL;
  if (urlWatermark && typeof normalizeGoogleDriveImageUrlBackend === 'function') {
    urlWatermark = normalizeGoogleDriveImageUrlBackend(urlWatermark) || urlWatermark;
  }

  var hasCachedHelper = (typeof getLogoDataUriCached === 'function');
  var preFadedWm = (urlWatermark && settings && settings.watermarkDataUri && String(settings.watermarkDataUri).indexOf('data:image/') === 0)
    ? String(settings.watermarkDataUri)
    : '';

  var resolvedLogoRobbani = (urlLogoRobbani.indexOf('data:image/') === 0)
    ? urlLogoRobbani
    : (hasCachedHelper ? getLogoDataUriCached(urlLogoRobbani, 'LOGO_ROBBANI_PDF') : urlLogoRobbani);

  var resolvedLogoWafa = (urlLogoWafa.indexOf('data:image/') === 0)
    ? urlLogoWafa
    : (hasCachedHelper ? getLogoDataUriCached(urlLogoWafa, 'LOGO_WAFA_PDF') : urlLogoWafa);

  var wmCacheKey = (typeof buildSafeCacheKey_ === 'function')
    ? buildSafeCacheKey_('WM_RAPORT_RAW_', [urlWatermark])
    : 'WATERMARK_RAPORT_RAW';
  var resolvedWatermark = !urlWatermark
    ? ''
    : (preFadedWm || (hasCachedHelper ? getLogoDataUriCached(urlWatermark, wmCacheKey) : urlWatermark));

  return {
    logoRobbani: resolvedLogoRobbani,
    logoWafa: resolvedLogoWafa,
    watermark: resolvedWatermark,
    watermarkIsPreFaded: Boolean(preFadedWm)
  };
}

function buildRaportPdfHtmlDoc(bodyContentHtml, bodyFontSizePt, bodyLineHeight) {
  var bodyFs = clampRaportLayoutNum(bodyFontSizePt, 8.5, 14, 12, 1);
  var bodyLh = clampRaportLayoutNum(bodyLineHeight, 1.0, 1.8, 1.35, 2);
  return '<!DOCTYPE html><html><head><meta charset="utf-8">' +
    '<style>' +
      '@page { size: 215mm 330mm portrait; margin: 10mm 14mm 10mm 14mm; }' +
      'html, body { font-family: "Arial Narrow", Arial, sans-serif; font-size: ' + bodyFs + 'pt; color: #000; margin: 0; padding: 0; line-height: ' + bodyLh + '; -webkit-print-color-adjust: exact; print-color-adjust: exact; }' +
      '.print-page-f4 { width: 100%; margin: 0; padding: 0; box-sizing: border-box; }' +
    '</style>' +
    '</head><body>' + bodyContentHtml + '</body></html>';
}

function generateRaportSinglePDFServer(studentData, settings, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return auth.errorRes;
    if (!studentData) {
      return { status: 'error', message: 'Data siswa kosong.' };
    }

    var set = settings || getRaportSettings();
    var layoutPdf = sanitizeRaportLayoutServer(set.raportLayout, set.logoSekolahHeight, set.logoWafaHeight);
    var assets = getRaportPdfAssetSources(set);
    var pageHtml = buildSingleRaportPageHtml(studentData, set, assets.logoRobbani, assets.logoWafa, assets.watermark, assets.watermarkIsPreFaded);
    var htmlDoc = buildRaportPdfHtmlDoc(pageHtml, layoutPdf.bodyFontSizePt, layoutPdf.bodyLineHeight);

    var blob = Utilities.newBlob(htmlDoc, 'text/html', 'raport.html').getAs('application/pdf');
    var base64 = Utilities.base64Encode(blob.getBytes());
    var filename = 'Rapor_Wafa_' + (studentData.namaSiswa || 'Siswa').replace(/[^a-zA-Z0-9]/g, '_') + '_F4.pdf';

    return { status: 'success', base64: base64, filename: filename };
  } catch (err) {
    Logger.log('Error generateRaportSinglePDFServer: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

function generateRaportBulkPDFServer(studentsArray, settings, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return auth.errorRes;
    if (!studentsArray || studentsArray.length === 0) {
      return { status: 'error', message: 'Daftar siswa untuk cetak massal kosong.' };
    }

    var set = settings || getRaportSettings();
    var layoutPdf = sanitizeRaportLayoutServer(set.raportLayout, set.logoSekolahHeight, set.logoWafaHeight);
    var assets = getRaportPdfAssetSources(set);

    var allPagesHtml = '';
    for (var i = 0; i < studentsArray.length; i++) {
      var s = studentsArray[i];
      var pageHtml = buildSingleRaportPageHtml(s, set, assets.logoRobbani, assets.logoWafa, assets.watermark, assets.watermarkIsPreFaded);
      var breakStyle = (i < studentsArray.length - 1) ? 'style="page-break-after: always;"' : '';
      allPagesHtml += '<div class="print-page-f4" ' + breakStyle + '>' + pageHtml + '</div>';
    }

    var htmlDoc = buildRaportPdfHtmlDoc(allPagesHtml, layoutPdf.bodyFontSizePt, layoutPdf.bodyLineHeight);

    var blob = Utilities.newBlob(htmlDoc, 'text/html', 'raport_massal.html').getAs('application/pdf');
    var base64 = Utilities.base64Encode(blob.getBytes());
    var firstS = studentsArray[0] || {};
    var distinctClasses = {};
    for (var dc = 0; dc < studentsArray.length; dc++) {
      var dk = String(studentsArray[dc].kelas || studentsArray[dc].kelasFormal || '').trim();
      if (dk) distinctClasses[dk] = true;
    }
    var filename = '';
    if (Object.keys(distinctClasses).length > 1) {
      var namaGuruFile = String(firstS.namaGuru || 'Kelompok').replace(/[^a-zA-Z0-9]/g, '_');
      filename = 'Rapor_Kelompok_' + namaGuruFile + '_Semua_Jenjang_F4.pdf';
    } else {
      var namaKelas = (firstS.kelasFormal || firstS.kelas || '1Kelas').replace(/[^a-zA-Z0-9]/g, '_');
      filename = 'Rapor_Kelas_' + namaKelas + '_Massal_F4.pdf';
    }

    return { status: 'success', base64: base64, filename: filename };
  } catch (err) {
    Logger.log('Error generateRaportBulkPDFServer: ' + err.toString());
    return { status: 'error', message: err.toString() };
  }
}

/**
 * ============================================================================
 * 6B. HELPER EKSTRAKSI ANGKA AKHIR WAFA & KAMUS JUMLAH AYAT SURAH TAHFIDZ
 * ============================================================================
 */
function getSurahTotalVersesMapServer() {
  if (typeof MASTER_SURAH_MAX_AYAT !== 'undefined') {
    return MASTER_SURAH_MAX_AYAT;
  }
  return {
    'alfatihah': 7,
    // Juz 30
    'annaba': 40, 'annaziat': 46, 'abasa': 42, 'attakwir': 29,
    'alinfithar': 19, 'alinfitar': 19, 'almuthaffifin': 36, 'almutaffifin': 36,
    'alinsyiqaq': 25, 'alburuj': 22, 'attariq': 17, 'atthariq': 17,
    'alala': 19, 'alghasyiyah': 26, 'alghasyiah': 26, 'alghasiyah': 26,
    'alfajr': 30, 'albalad': 20, 'asysyams': 15, 'allail': 21,
    'adduha': 11, 'addhuha': 11, 'asysyarh': 8, 'alinsyirah': 8,
    'attin': 8, 'alalaq': 19, 'alqadr': 5, 'albayyinah': 8,
    'azzalzalah': 8, 'alzalzalah': 8, 'aladiyat': 11, 'alqariah': 11,
    'attakatsur': 8, 'attakasur': 8, 'alasr': 3, 'alashr': 3,
    'alhumazah': 9, 'alfil': 5, 'quraisy': 4, 'almaun': 7,
    'alkautsar': 3, 'alkausar': 3, 'alkafirun': 6, 'annasr': 3,
    'almasad': 5, 'allahab': 5, 'alikhlas': 4, 'alfalaq': 5, 'annas': 6,
    // Juz 29
    'almulk': 30, 'alqalam': 52, 'alhaqqah': 52, 'almaarij': 44,
    'nuh': 28, 'aljinn': 28, 'aljin': 28, 'almuzzammil': 20, 'almuzammil': 20,
    'almuddassir': 56, 'almuddatstsir': 56, 'almuddaththir': 56,
    'alqiyamah': 40, 'alinsan': 31, 'addahr': 31, 'almursalat': 50,
    // Juz 28
    'almujadilah': 22, 'almujadalah': 22, 'alhasyr': 24, 'almumtahanah': 13,
    'asysaff': 14, 'assaff': 14, 'ashshaff': 14, 'aljumuah': 11,
    'almunafiqun': 11, 'attaghabun': 18, 'attalaq': 12, 'atthalaq': 12, 'attahrim': 12,
    // Juz 27
    'adzdzariyat3160': 60, 'adzdzariyat': 60, 'aththur': 49, 'attur': 49,
    'annajm': 62, 'alqamar': 55, 'arrahman': 78, 'alwaqiah': 96, 'alhadid': 29,
    // Juz 26
    'alahqaf': 35, 'muhammad': 38, 'alfath': 29, 'alhujurat': 18, 'qaf': 45,
    'adzdzariyat130': 30
  };
}

function getSurahTotalVersesServer(surahName) {
  if (!surahName) return 0;
  if (typeof getSurahMaxAyatBackend === 'function') {
    var m = getSurahMaxAyatBackend(surahName);
    if (m > 0) return m;
  }
  var map = getSurahTotalVersesMapServer();
  var clean = String(surahName).replace(/^q\.s\.?\s*/i, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (map[clean]) return map[clean];
  var noRange = String(surahName).replace(/^q\.s\.?\s*/i, '').replace(/\([^)]*\)/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return map[noRange] || 0;
}

function extractFinalWafaPageForRaportServer(rawHal, wafaJilid) {
  var str = String(rawHal || '').trim();
  if (!str || str === '-') return '';
  if (typeof isFreeTextWafaCapaianBackend === 'function' && isFreeTextWafaCapaianBackend(wafaJilid, str)) {
    return str;
  }
  var hasDrill = /\bdrill\b/i.test(str);
  var withoutDrill = str.replace(/\bdrill\b/ig, ' ').trim();
  var nums = withoutDrill.match(/\d+/g);
  var finalNum = (nums && nums.length > 0) ? nums[nums.length - 1] : withoutDrill;
  if (!finalNum && hasDrill) return 'Drill';
  if (hasDrill) return finalNum + ' Drill';
  return finalNum;
}

function resolveTahfidzAyatStateForRaportServer(surahName, rawAyat) {
  var rawStr = String(rawAyat || '').trim();
  if (!rawStr) {
    return { ayatDisplay: 'Selesai', isSelesai: true };
  }
  if (/\b(selesai|tamat|khatam)\b/i.test(rawStr) && !/\d/.test(rawStr)) {
    return { ayatDisplay: 'Selesai', isSelesai: true };
  }
  var nums = rawStr.match(/\d+/g);
  if (!nums || nums.length === 0) {
    return { ayatDisplay: rawStr, isSelesai: false };
  }
  var lastNum = parseInt(nums[nums.length - 1], 10);
  var totalVerses = getSurahTotalVersesServer(surahName);
  if (totalVerses > 0 && lastNum >= totalVerses) {
    return { ayatDisplay: 'Selesai', isSelesai: true };
  }
  return { ayatDisplay: String(lastNum), isSelesai: false };
}

function buildTahfidzCapaianLabelServer(surahName, rawAyat) {
  var cleanSur = String(surahName || '').replace(/^q\.s\.?\s*/i, '').trim();
  var state = resolveTahfidzAyatStateForRaportServer(cleanSur, rawAyat);
  if (!cleanSur) {
    return state.ayatDisplay;
  }
  return 'Q.S. ' + cleanSur + ': ' + state.ayatDisplay;
}

/**
 * ============================================================================
 * 7. HELPER NAMA PANGGILAN SISWA & AI PENYEMPURNA CATATAN RAPOR (HYBRID GEMINI)
 * ============================================================================
 */

function getNamaPanggilanSiswaServer(fullName) {
  var raw = String(fullName || '').trim().replace(/\s+/g, ' ');
  if (!raw) return '';
  var parts = raw.split(' ').filter(function (w) { return Boolean(w); });
  if (parts.length === 0) return '';

  var firstClean = parts[0].toLowerCase().replace(/[^a-z]/g, '');
  var prefixList = ['muhammad', 'muhamad', 'mohammad', 'mohamad', 'muh', 'moh', 'm', 'ahmad', 'achmad', 'akhmad'];
  var picked = parts[0];
  if (parts.length >= 2 && prefixList.indexOf(firstClean) !== -1) {
    picked = parts[1];
  }
  var cleanWord = picked.replace(/[^a-zA-Z'\-]/g, '') || picked;
  return cleanWord.charAt(0).toUpperCase() + cleanWord.slice(1).toLowerCase();
}

function getSapaanAnandaServer(fullName) {
  var panggilan = getNamaPanggilanSiswaServer(fullName);
  return panggilan ? ('Ananda ' + panggilan) : 'Ananda';
}

function buildDefaultRaportNoteServer(fullName) {
  var sapaan = getSapaanAnandaServer(fullName);
  return sapaan + " sudah mandiri dalam membaca Wafa dan menghafal surah. Mohon bimbingan ayah bunda untuk senantiasa membiasakan ananda membaca Wafa serta melakukan muraja'ah hafalan di rumah agar kemampuan membaca dan menghafal Al-Qur'an semakin mantap dan konsisten.";
}

function refineRaportNoteLocalServer(rawNotes, studentName) {
  var sapaan = getSapaanAnandaServer(studentName);
  var cleanRaw = String(rawNotes || '').trim();
  if (!cleanRaw) return buildDefaultRaportNoteServer(studentName);

  var typoMap = [
    [/\bseing\b/gi, 'sering'],
    [/\bssaat\b/gi, 'saat'],
    [/\bkurag\b/gi, 'kurang'],
    [/\bbacaanya\b/gi, 'bacaannya'],
    [/\bhafalanya\b/gi, 'hafalannya'],
    [/\blancar\s+bgt\b/gi, 'sangat lancar'],
    [/\bbgt\b/gi, 'sangat'],
    [/\btdk\b/gi, 'tidak'],
    [/\bgak\b|\bga\b|\bnggak\b/gi, 'belum'],
    [/\bsdh\b/gi, 'sudah'],
    [/\bblm\b/gi, 'belum'],
    [/\bdgn\b/gi, 'dengan'],
    [/\byg\b/gi, 'yang'],
    [/\bkrn\b/gi, 'karena'],
    [/\bhrs\b/gi, 'perlu'],
    [/\bmain2\b/gi, 'bermain']
  ];
  for (var t = 0; t < typoMap.length; t++) {
    cleanRaw = cleanRaw.replace(typoMap[t][0], typoMap[t][1]);
  }

  var segments = cleanRaw.split(/[,;\n]+/).map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 0; });
  var positives = [];
  var improvements = [];
  var extraNotes = [];

  var pushUnique = function (arr, txt) {
    if (txt && arr.indexOf(txt) === -1) arr.push(txt);
  };

  for (var i = 0; i < segments.length; i++) {
    var seg = segments[i];
    var low = seg.toLowerCase();
    var matched = false;

    if (/(bagus|baik|lancar|mandiri|semangat|rajin|mantap|tekun|cepat|hebat|pintar|aktif|tartil|percaya diri)/.test(low) && !/(belum|kurang|tidak|masih kurang|perlu)/.test(low)) {
      if (low.indexOf('hafal') !== -1 || low.indexOf('tahfidz') !== -1 || low.indexOf('surah') !== -1) {
        pushUnique(positives, "menunjukkan perkembangan hafalan Al-Qur'an yang sangat baik");
      } else if (low.indexOf('wafa') !== -1 || low.indexOf('baca') !== -1) {
        pushUnique(positives, 'sudah menunjukkan kelancaran dan kemandirian yang baik dalam membaca Wafa');
      } else if (low.indexOf('semangat') !== -1 || low.indexOf('rajin') !== -1 || low.indexOf('aktif') !== -1) {
        pushUnique(positives, "menunjukkan semangat dan keaktifan yang baik selama pembelajaran Al-Qur'an");
      } else {
        pushUnique(positives, "menunjukkan perkembangan belajar Al-Qur'an yang positif");
      }
      matched = true;
    }

    if (/(suara.*(pelan|kecil|lirih|kurang|malu)|pelan|malu|kurang keras|kurang lantang)/.test(low)) {
      pushUnique(improvements, 'lebih percaya diri melantunkan bacaan dengan suara yang lebih jelas dan lantang');
      matched = true;
    }
    if (/(tajwid|panjang pendek|mad|dengung|ghunnah|gunnah|ikhfa|idgham|hukum bacaan)/.test(low)) {
      pushUnique(improvements, 'memantapkan penerapan kaidah tajwid serta ketepatan panjang-pendek bacaan');
      matched = true;
    }
    if (/(makhraj|makhorij|fashahah|fasohah|huruf|pelafalan)/.test(low)) {
      pushUnique(improvements, 'memperbaiki ketepatan makharijul huruf dan kefasihan pelafalan');
      matched = true;
    }
    if (/(terbata|tersendat|belum lancar|kurang lancar|lambat|mengeja|kelancaran)/.test(low)) {
      pushUnique(improvements, 'melatih kelancaran membaca secara bertahap agar semakin mantap');
      matched = true;
    }
    if (/(irama|nada|lagu)/.test(low)) {
      pushUnique(improvements, 'membiasakan kestabilan irama Wafa saat membaca');
      matched = true;
    }
    if (/(bermain|main|ngobrol|bercanda|fokus|konsentrasi|jalan|gaduh|ribut|kurang tertib|susah diatur|usil)/.test(low)) {
      pushUnique(improvements, 'meningkatkan fokus, ketertiban, serta konsentrasi selama kegiatan belajar berlangsung');
      matched = true;
    }
    if (/(lupa|muraja|muroja|hafalan.*(kurang|belum|lambat)|belum hafal)/.test(low)) {
      pushUnique(improvements, "memperkuat daya ingat hafalan melalui pembiasaan muraja'ah secara rutin");
      matched = true;
    }
    if (/(hadir|absen|terlambat|disiplin|jarang masuk)/.test(low)) {
      pushUnique(improvements, 'menjaga kedisiplinan dan konsistensi kehadiran dalam setiap sesi pembelajaran');
      matched = true;
    }

    if (!matched) {
      var cleanExtra = seg.replace(/^[.\-\s]+|[.\s]+$/g, '');
      if (cleanExtra) {
        cleanExtra = cleanExtra.charAt(0).toLowerCase() + cleanExtra.slice(1);
        pushUnique(extraNotes, cleanExtra);
      }
    }
  }

  var joinIndo = function (items) {
    if (items.length === 0) return '';
    if (items.length === 1) return items[0];
    if (items.length === 2) return items[0] + ' serta ' + items[1];
    return items.slice(0, -1).join(', ') + ', serta ' + items[items.length - 1];
  };

  var sentences = [];
  if (positives.length > 0) {
    sentences.push(sapaan + ' telah ' + joinIndo(positives) + '.');
  } else {
    sentences.push(sapaan + " memiliki potensi yang baik dalam mengikuti pembelajaran Al-Qur'an metode Wafa dan Tahfidz.");
  }

  if (improvements.length > 0 && extraNotes.length > 0) {
    sentences.push('Ke depannya, ananda perlu terus dibimbing untuk ' + joinIndo(improvements) + ', serta diperhatikan terkait ' + joinIndo(extraNotes) + '.');
  } else if (improvements.length > 0) {
    sentences.push('Ke depannya, ananda perlu terus dibimbing dan dimotivasi untuk ' + joinIndo(improvements) + '.');
  } else if (extraNotes.length > 0) {
    sentences.push('Sebagai bahan pembinaan ke depan, mohon perhatian bersama terkait ' + joinIndo(extraNotes) + '.');
  }

  sentences.push("Mohon dukungan dan pendampingan Ayah/Bunda di rumah untuk rutin membiasakan ananda membaca Wafa dan muraja'ah hafalan agar capaian Al-Qur'annya semakin mantap dan penuh keberkahan.");
  return sentences.join(' ');
}

function refineRaportNoteWithAI(rawNotes, studentName, contextInfo, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
    if (!auth.ok) return auth.errorRes;
    var cleanNotes = String(rawNotes || '').trim();
    if (!cleanNotes) {
      return { status: 'error', message: 'Catatan singkat belum diisi.' };
    }

    var sapaan = getSapaanAnandaServer(studentName);
    var props = PropertiesService.getScriptProperties();
    var apiKey = String(props.getProperty('ROBBANI_GEMINI_API_KEY') || '').trim();

    if (apiKey) {
      var promptText =
        'Anda adalah guru Al-Qur\'an SDIT yang santun, hangat, edukatif, dan profesional.\n' +
        'Tugas Anda: Sempurnakan catatan poin singkat dari guru berikut menjadi SATU paragraf catatan rapor resmi (2 sampai 3 kalimat, maksimal 60 kata) dalam Bahasa Indonesia yang formal, sopan, positif, konstruktif, dan penuh motivasi.\n\n' +
        'ATURAN WAJIB:\n' +
        '1. Paragraf WAJIB diawali tepat dengan sapaan: "' + sapaan + '".\n' +
        '2. Ubah seluruh poin kendala/kekurangan (termasuk jika ada salah ketik/typo) menjadi bahasa pembinaan yang halus, bijak, dan membangun—jangan menghakimi.\n' +
        '3. Jangan menghilangkan maksud poin guru, masukkan seluruh poin penting secara alami.\n' +
        '4. Tutup dengan ajakan lembut kepada Ayah/Bunda untuk mendampingi ananda membaca Wafa dan muraja\'ah di rumah.\n' +
        '5. Keluarkan HANYA teks paragraf finalnya saja tanpa tanda kutip, tanpa pembukaan, tanpa bullet list, dan tanpa markdown.\n\n' +
        'Poin singkat guru: ' + cleanNotes;

      var models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
      for (var m = 0; m < models.length; m++) {
        try {
          var endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' + models[m] + ':generateContent?key=' + encodeURIComponent(apiKey);
          var reqBody = {
            contents: [{ parts: [{ text: promptText }] }],
            generationConfig: {
              temperature: 0.45,
              maxOutputTokens: 250
            }
          };

          var resp = UrlFetchApp.fetch(endpoint, {
            method: 'post',
            contentType: 'application/json',
            payload: JSON.stringify(reqBody),
            muteHttpExceptions: true
          });

          if (resp.getResponseCode() === 200) {
            var json = JSON.parse(resp.getContentText());
            var candidateText = (json && json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts && json.candidates[0].content.parts[0])
              ? String(json.candidates[0].content.parts[0].text || '').trim()
              : '';

            if (candidateText) {
              // Bersihkan tanda kutip pembungkus atau markdown tak sengaja
              candidateText = candidateText.replace(/^["'\s`]+|["'\s`]+$/g, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
              if (candidateText.toLowerCase().indexOf(sapaan.toLowerCase()) !== 0) {
                candidateText = sapaan + ' ' + candidateText.replace(/^ananda\s+/i, '');
              }
              return {
                status: 'success',
                text: candidateText,
                engine: 'gemini',
                model: models[m]
              };
            }
          } else {
            Logger.log('Gemini model ' + models[m] + ' status ' + resp.getResponseCode() + ': ' + resp.getContentText());
          }
        } catch (mErr) {
          Logger.log('Gemini model ' + models[m] + ' error: ' + mErr.toString());
        }
      }
    }

    // Fallback Pintar Lokal (jika API key belum diisi / kuota habis / jaringan terkendala)
    var localRefined = refineRaportNoteLocalServer(cleanNotes, studentName);
    return {
      status: 'success',
      text: localRefined,
      engine: 'local'
    };
  } catch (err) {
    Logger.log('Error refineRaportNoteWithAI: ' + err.toString());
    return {
      status: 'success',
      text: refineRaportNoteLocalServer(rawNotes, studentName),
      engine: 'local'
    };
  }
}
