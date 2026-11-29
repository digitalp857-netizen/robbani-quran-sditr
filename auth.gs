/**
 * ============================================================================
 * SDIT ROBBANI BANJARBARU - SISTEM INTEGRASI MONITORING & JURNAL HARIAN
 * File: auth.gs (MODUL 2: AUTENTIKASI, HAK AKSES ROLE & KELOLA PENGGUNA)
 * Assistant: 🤖 ZettBOT 3.2 by Zettbos
 * Description: Mengelola autentikasi login (Opsi B - Dropdown tanpa ketik username),
 *              pemeriksaan hak akses role (Admin / Guru), dan pembaruan sandi pengguna.
 * ============================================================================
 */

/**
 * Mengambil daftar pengguna publik untuk mengisi dropdown login di antarmuka
 * Keamanan: Password sengaja tidak disertakan dalam payload ini.
 */
function getPublicUserList() {
  try {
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
          return {
            status: "success",
            message: "Selamat datang, " + rowNama + "!",
            user: {
              idUser: data[i][0],
              nama: rowNama,
              role: rowRole,
              idGuru: rowIdGuru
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
function getUsersForManagement() {
  try {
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
function updateUserPassword(idUser, newPassword) {
  try {
    if (!idUser || !newPassword) {
      return { status: "error", message: "ID Pengguna dan Password baru tidak boleh kosong." };
    }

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

    if (typeof invalidateDataCaches === 'function') {
      invalidateDataCaches();
    }

    return {
      status: "success",
      message: "Password pengguna berhasil diperbarui!"
    };
  } catch (err) {
    return { status: "error", message: "Gagal memperbarui password: " + err.toString() };
  }
}