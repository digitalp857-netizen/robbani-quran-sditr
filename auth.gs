/**
 * ============================================================================
 * SDIT ROBBANI BANJARBARU - SISTEM INTEGRASI MONITORING & JURNAL HARIAN
 * File: auth.gs (MODUL 2: AUTENTIKASI, HAK AKSES ROLE & KELOLA PENGGUNA)
 * Assistant: 🤖 ZettBOT 3.2 by Zettbos
 * Description: Mengelola autentikasi login (Opsi B - Dropdown tanpa ketik username),
 *              pemeriksaan hak akses role (Admin / Guru), dan pembaruan sandi pengguna.
 * ============================================================================
 */

var AUTH_SESSION_PREFIX = 'ROBBANI_SESS_';
var AUTH_SESSION_TTL_SEC = 21600; // 6 jam (batas maksimum CacheService GAS)
var AUTH_INTERNAL_MENU_BYPASS_ = false;

/**
 * Helper internal: Membuat token sesi unik menggunakan UUID + SHA-256 & menyimpannya di CacheService
 */
function createAuthSessionServer_(userObj) {
  var rawSeed = Utilities.getUuid() + ':' + Date.now() + ':' + String(userObj.idUser || '');
  var digestBytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, rawSeed);
  var rawToken = Utilities.getUuid().replace(/-/g, '') + '_' +
    Utilities.base64EncodeWebSafe(digestBytes).replace(/=+$/, '');

  var sessionData = {
    token: rawToken,
    idUser: String(userObj.idUser || '').trim(),
    nama: String(userObj.nama || '').trim(),
    role: String(userObj.role || 'guru').trim().toLowerCase(),
    idGuru: String(userObj.idGuru || '').trim(),
    createdAt: Date.now()
  };

  var cache = CacheService.getScriptCache();
  cache.put(AUTH_SESSION_PREFIX + rawToken, JSON.stringify(sessionData), AUTH_SESSION_TTL_SEC);
  return sessionData;
}

/**
 * Helper terpusat: Validasi Session Token dari CacheService serta Role pengguna
 * Mencegah client-side bypass, pemalsuan sessionStorage, maupun pemanggilan RPC langsung via Console.
 */
function verifyAuthSessionServer(authToken, allowedRoles, payloadFallback) {
  if (AUTH_INTERNAL_MENU_BYPASS_ === true) {
    return {
      ok: true,
      session: {
        token: '',
        idUser: 'SPREADSHEET_UI',
        nama: 'Spreadsheet Owner',
        role: 'admin',
        idGuru: ''
      }
    };
  }

  var token = String(
    authToken ||
    (payloadFallback && typeof payloadFallback === 'object' ? (payloadFallback.__authToken || payloadFallback.authToken || '') : '')
  ).trim();

  if (!token) {
    return {
      ok: false,
      errorRes: {
        status: 'error',
        authError: true,
        message: 'Akses ditolak: Silakan login terlebih dahulu.'
      }
    };
  }

  var cache = CacheService.getScriptCache();
  var raw = cache.get(AUTH_SESSION_PREFIX + token);
  if (!raw) {
    return {
      ok: false,
      errorRes: {
        status: 'error',
        authError: true,
        message: 'Sesi login telah berakhir (kedaluwarsa). Silakan login kembali.'
      }
    };
  }

  var session = null;
  try {
    session = JSON.parse(raw);
  } catch (e) {
    return {
      ok: false,
      errorRes: {
        status: 'error',
        authError: true,
        message: 'Token sesi tidak valid.'
      }
    };
  }

  if (!session || !session.idUser || !session.role) {
    return {
      ok: false,
      errorRes: {
        status: 'error',
        authError: true,
        message: 'Data sesi tidak lengkap. Silakan login kembali.'
      }
    };
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    var userRole = String(session.role).trim().toLowerCase();
    if (allowedRoles.indexOf(userRole) === -1) {
      return {
        ok: false,
        errorRes: {
          status: 'error',
          forbidden: true,
          message: 'Akses ditolak: Role Anda tidak memiliki izin untuk fitur ini.'
        }
      };
    }
  }

  // Sliding expiration: perpanjang masa aktif cache 6 jam selama user aktif
  try {
    cache.put(AUTH_SESSION_PREFIX + token, raw, AUTH_SESSION_TTL_SEC);
  } catch (eRefresh) {}

  return { ok: true, session: session };
}

/**
 * Helper Anti-IDOR: Mengunci scope guru ke pemilik sesi bila role === 'guru'.
 * Admin tetap bebas memilih guru manapun atau 'Semua'.
 */
function resolveEffectiveGuruForSession_(requestedGuru, session) {
  if (session && String(session.role || '').toLowerCase() === 'guru') {
    return String(session.idGuru || session.nama || '').trim();
  }
  return requestedGuru;
}

/**
 * Validasi ulang token tersimpan saat browser reload/refresh
 */
function validateSessionToken(authToken) {
  var auth = verifyAuthSessionServer(authToken, ['admin', 'guru']);
  if (!auth.ok) {
    return auth.errorRes;
  }
  return {
    status: 'success',
    user: {
      idUser: auth.session.idUser,
      nama: auth.session.nama,
      role: auth.session.role,
      idGuru: auth.session.idGuru
    }
  };
}

/**
 * Mencabut token sesi dari CacheService saat user logout
 */
function logoutUserServer(authToken) {
  try {
    var token = String(authToken || '').trim();
    if (token) {
      CacheService.getScriptCache().remove(AUTH_SESSION_PREFIX + token);
    }
    return { status: 'success' };
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

/**
 * Mengambil daftar pengguna publik untuk mengisi dropdown login di antarmuka
 * Keamanan: Password sengaja tidak disertakan dalam payload ini.
 */
function getPublicUserList() {
  try {
    var cacheVer = (typeof getAppCacheVersion === 'function') ? getAppCacheVersion() : '1';
    var cacheKey = 'PUB_USERS_' + cacheVer;
    try {
      var cache = CacheService.getScriptCache();
      var cachedRaw = cache.get(cacheKey);
      if (cachedRaw) {
        var parsed = JSON.parse(cachedRaw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (eCacheRead) {}

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("Data_Pengguna");
    if (!sheet || sheet.getLastRow() <= 1) {
      return [];
    }

    var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 5).getDisplayValues();
    var users = [];

    for (var i = 0; i < data.length; i++) {
      var idUser = String(data[i][0] || '').trim();
      var nama = String(data[i][1] || '').trim();
      var role = String(data[i][2] || 'guru').trim().toLowerCase();

      if (idUser && nama) {
        users.push({
          idUser: idUser,
          nama: nama,
          role: role
        });
      }
    }

    try {
      var jsonStr = JSON.stringify(users);
      if (jsonStr.length < 95000) {
        CacheService.getScriptCache().put(cacheKey, jsonStr, 1800);
      }
    } catch (eCacheWrite) {}

    return users;
  } catch (err) {
    Logger.log("Error getPublicUserList: " + err.toString());
    return [];
  }
}

/**
 * Validasi otentikasi login pengguna via dropdown
 */
function loginUser(idUser, password) {
  try {
    if (!idUser || !password) {
      return { status: "error", message: "ID Pengguna dan Password wajib diisi." };
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("Data_Pengguna");
    if (!sheet || sheet.getLastRow() <= 1) {
      return { status: "error", message: "Tabel Data_Pengguna belum diinisialisasi." };
    }

    var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 5).getDisplayValues();
    var targetId = String(idUser).trim().toLowerCase();
    var targetPass = String(password).trim();

    for (var i = 0; i < data.length; i++) {
      var rowId = String(data[i][0] || '').trim().toLowerCase();
      var rowNama = String(data[i][1] || '').trim();
      var rowRole = String(data[i][2] || 'guru').trim().toLowerCase();
      var rowPass = String(data[i][3] || '').trim();
      var rowIdGuru = String(data[i][4] || '').trim();

      if (rowId === targetId) {
        if (rowPass === targetPass) {
          var session = createAuthSessionServer_({
            idUser: data[i][0],
            nama: rowNama,
            role: rowRole,
            idGuru: rowIdGuru
          });
          return {
            status: "success",
            message: "Selamat datang, " + rowNama + "!",
            authToken: session.token,
            user: {
              idUser: session.idUser,
              nama: session.nama,
              role: session.role,
              idGuru: session.idGuru
            }
          };
        } else {
          return { status: "error", message: "Password yang Anda masukkan tidak sesuai." };
        }
      }
    }

    return { status: "error", message: "Identitas pengguna tidak ditemukan pada sistem." };
  } catch (err) {
    return { status: "error", message: "Gagal memproses login: " + err.toString() };
  }
}

/**
 * Mengambil daftar seluruh pengguna untuk panel manajemen akun (Khusus Admin)
 */
function getUsersForManagement(authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin']);
    if (!auth.ok) {
      return Object.assign({}, auth.errorRes, { users: [] });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName("Data_Pengguna");
    if (!sheet || sheet.getLastRow() <= 1) {
      return { status: "success", users: [] };
    }

    var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 5).getDisplayValues();
    var list = [];

    for (var i = 0; i < data.length; i++) {
      var idUser = String(data[i][0] || '').trim();
      var nama = String(data[i][1] || '').trim();
      var role = String(data[i][2] || 'guru').trim().toLowerCase();
      var idGuru = String(data[i][4] || '').trim();

      if (idUser && nama) {
        list.push({
          idUser: idUser,
          nama: nama,
          role: role,
          idGuru: idGuru
        });
      }
    }

    return { status: "success", users: list };
  } catch (err) {
    return { status: "error", message: err.toString(), users: [] };
  }
}

/**
 * Mengubah password pengguna oleh Administrator tanpa perlu membuka Google Sheets
 */
function updateUserPassword(idUser, newPassword, authToken) {
  try {
    var auth = verifyAuthSessionServer(authToken, ['admin']);
    if (!auth.ok) {
      return auth.errorRes;
    }

    if (!idUser || !newPassword) {
      return { status: "error", message: "ID Pengguna dan Password baru tidak boleh kosong." };
    }

    return withScriptLockBackend_(15000, 'Server sedang sibuk memperbarui sandi pengguna. Silakan coba lagi.', function () {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = ss.getSheetByName("Data_Pengguna");
      if (!sheet || sheet.getLastRow() <= 1) {
        return { status: "error", message: "Sheet Data_Pengguna tidak ditemukan." };
      }

      var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getDisplayValues();
      var targetId = String(idUser).trim().toLowerCase();
      var targetRowIndex = -1;

      for (var i = 0; i < data.length; i++) {
        if (String(data[i][0] || '').trim().toLowerCase() === targetId) {
          targetRowIndex = i + 2; // Offset header baris ke-1
          break;
        }
      }

      if (targetRowIndex === -1) {
        return { status: "error", message: "Pengguna dengan ID tersebut tidak ditemukan." };
      }

      // Tulis password baru pada kolom ke-4 (Password)
      sheet.getRange(targetRowIndex, 4).setValue(String(newPassword).trim());
      SpreadsheetApp.flush();

      if (typeof invalidateDataCaches_ === 'function') {
        invalidateDataCaches_();
      }

      return {
        status: "success",
        message: "Password pengguna berhasil diperbarui!"
      };
    });
  } catch (err) {
    return { status: "error", message: "Gagal memperbarui password: " + err.toString() };
  }
}