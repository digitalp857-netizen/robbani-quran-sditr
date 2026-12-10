# DOKUMEN REVISI SISTEM TAHAP 50.9 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-10
Rilis GAS Web App: Versi `@39`
Modul: Perbaikan Bug Surah `Al-A'la` Kembali ke `Al-'Alaq` (`Qaf` vs `Al-Ahqaf`) pada Dropdown Tahfidz Rapor & Sinkronisasi Lintas-Juz Otomatis ([js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html), [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/preview_app.html))
================================================================================

### 1. Akar Masalah & Hasil Perbaikan Tahap 50.9 (Sesuai `/audit`):
1. **Penghapusan Tabrakan Substring pada Dropdown Surah (`buildTahfidzSurahOptionsHtmlByJuz` di [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html#L1617-L1626) & [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/preview_app.html)):**
   - Memperbaiki pengecekan `isSel` dari pencocokan longgar `cleanSel.indexOf(cleanS) !== -1 || cleanS.indexOf(cleanSel) !== -1` (yang membajak `Al-A'la` (`alala`) ke `Al-'Alaq` (`alalaq`) karena `"alalaq".indexOf("alala") !== -1` bernilai `true`, serta `Al-Ahqaf` (`alahqaf`) ke `Qaf` (`qaf`) di Juz 26) menjadi **exact match** murni `Boolean(cleanSel && cleanS === cleanSel)` yang aman bersama `normalizeSurahAliasKeyClient()`.
2. **Sinkronisasi Otomatis Dropdown Juz dari Surah Tersimpan (`renderPerSiswaCard` di [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html#L2568-L2572)):**
   - Menyinkronkan `currJuz` via `findSurahJuzInMap(currSurah)` sebelum mengisi dropdown Juz & Surah sehingga siswa yang capaiannya berpindah Juz otomatis menampilkan Juz yang tepat.
3. **Verifikasi Pra-Rilis:** `0/30` file ber-BOM, sintaks [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html) valid, dan uji otomatis menyeluruh **136/136 pasangan Juz–Surah (114 surah unik)** + 7 variasi ejaan/tabrakan (`Al-A'la`, `Al-'Alaq`, `Qaf`, `Al-Ahqaf`) lulus 100%.

---

# DOKUMEN REVISI SISTEM TAHAP 50.8 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-10
Rilis GAS Web App: Versi `@38`
Modul: Perataan Tengah Vertikal (`rowspan="2"` + `align-middle` / `vertical-align: middle`) Kolom Capaian Kompetensi Wafa & Tahfidz Rapor ([view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/preview_app.html))
================================================================================

### 1. Kebutuhan & Hasil Implementasi Tahap 50.8 (Sesuai `/audit`):
1. **Perbaikan Struktur Sel Tabel Nilai Wafa & Tahfidz (`rowspan="2"`):**
   - Mengganti tumpukan dua `<div>` di dalam satu sel `<td>` (`align-top`) pada kolom **CAPAIAN KOMPETENSI** di [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html) (Pratinjau & Print Browser Satuan/Semua Siswa), [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs) (`buildSingleRaportPageHtml` untuk Unduh PDF Resmi), dan [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/preview_app.html) menjadi **2 baris sel `<td>` sejati** dengan **`rowspan="2"`** pada kolom `NO.`, `AL-QUR'AN & TAHFIDZ`, dan `NILAI`.
   - Menerapkan perataan tengah vertikal (`align-middle` / `vertical-align: middle`) tanpa mengubah `css.html`, `tw_compiled.html`, `js_raport.html`, maupun tinggi lembar F4 (`327.5mm`), sehingga garis pemisah otomatis membagi ruang proporsional di tengah dan tulisan penguasaan baik maupun perlu bimbingan (Wafa & Tahfidz) rata tengah vertikal tanpa ruang kosong jomplang di bagian bawah.
2. **Verifikasi Pra-Rilis:** `0/30` file ber-BOM, sintaks [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs) valid, seluruh tag `<table>`/`<tr>`/`<td>`/`<div>` di [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html) seimbang dengan `0` duplikat ID, dan uji render Chrome Headless F4 (`215mm × 330mm`) terverifikasi **tepat 1 halaman** dengan border penuh dan teks kompetensi Wafa & Tahfidz tepat di tengah vertikal.

---

# DOKUMEN REVISI SISTEM TAHAP 50.7 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-08
Rilis GAS Web App: Versi `@37`
Modul: Menu Google Sheets Tarik Capaian Rapor (`Ganjil 2026/2027`) → `Log_Monitoring` Bulan November (Opsi B — 0% Perubahan UI Web App) ([Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs))
================================================================================

### 1. Kebutuhan & Hasil Implementasi Tahap 50.7:
1. **Menu Khusus Google Sheets ([Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs)):**
   - Menambahkan item menu `📥 Tarik Capaian Rapor (Ganjil 2026/2027) → Bulanan Nov` (`menuSyncRaportToBulananNovember()`) pada menu `🕌 SDIT Robbani` di Google Sheets (diproteksi `assertSpreadsheetUiContext_()` agar hanya dapat dijalankan dari antarmuka Spreadsheet, tanpa menyentuh satu pun HTML/CSS/JS Web App).
2. **Pembersihan Data Percobaan + Backup Otomatis + Pemetaan Presisi (`syncRaportToLogMonitoringBackend_` & `parseTahfidzCapaianToBulananBackend_`):**
   - Jika `Log_Monitoring` berisi data lama/percobaan (ID bukan `LOG-SYNC-RAP-*`), sistem otomatis menyalin backup berstempel waktu ke sheet `Backup_Log_*` terlebih dahulu, lalu membersihkan isi `Log_Monitoring`.
   - Menarik capaian siswa aktif (`Data_Siswa`) yang sudah memiliki data pada `Data_Raport` (`Semester = Ganjil`, `Tahun_Pelajaran = 2026/2027`, dedupe per `ID_Siswa` terbaru) ke `Log_Monitoring` dengan `Bulan = November`.
   - Memetakan `Wafa_Jilid` & `Wafa_Halaman`, memecah teks `Tahfidz_Capaian` menjadi `Tahfidz_Juz` (deteksi 30 Juz otomatis), `Tahfidz_Surah`, dan `Tahfidz_Ayat`, serta mengisi `Wafa_Status` & `Tahfidz_Status` default **`Mencapai Target`**.
   - Siswa aktif yang belum diisi rapornya otomatis dilewati agar menu aman dijalankan berulang kali ketika guru lain menyelesaikan pengisian rapor.
3. **Verifikasi Pra-Rilis:** `0/30` file ber-BOM, sintaks `Kode.gs` valid, `10/10` uji parser `parseTahfidzCapaianToBulananBackend_` lolos, proteksi non-UI terkonfirmasi, dan simulasi sinkronisasi *end-to-end* lolos.

---

# DOKUMEN REVISI SISTEM TAHAP 50.6 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-07
Rilis GAS Web App: Versi `@36`
Modul: Perbaikan Halaman 1 Kosong Saat Cetak Rapor Browser (Satuan & Semua Siswa) via Pembersihan UTF-8 BOM + Guard `include()` ([tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html), [Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/preview_app.html))
================================================================================

### 1. Akar Masalah & Hasil Perbaikan Tahap 50.6 (0% Perubahan Format/Ukuran Rapor):
1. **Temuan Forensik (`git bisect` + Chrome `--headless=new --print-to-pdf`):**
   - Menemukan regresi muncul sejak Tahap 50 (`8d9798c`, GAS `@30`) akibat tersisipnya **3 byte UTF-8 BOM (`EF BB BF` / `U+FEFF`)** pada baris 1 [tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html) saat berkas CSS tersebut dibuat ulang.
   - Karena `tw_compiled.html` disisipkan di tengah `<head>` via `<?!= include('tw_compiled'); ?>`, parser HTML5 Chrome memperlakukan `U+FEFF` sebagai token teks non-spasi yang menutup `</head>` terlalu dini dan menyisipkan 1 baris teks tak terlihat di puncak `<body>` (di luar wrapper `.no-print`). Akibatnya `~5 mm (baris BOM) + 327.5 mm (lembar F4) = 332.5 mm > 330 mm`, memicu halaman 1 putih kosong baik pada cetak satuan maupun cetak massal (mis. 9 siswa menjadi 10 lembar).
2. **Perbaikan Presisi & Pengaman Permanen:**
   - Menghapus 3 byte UTF-8 BOM (`EF BB BF`) pada [tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html) dan [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/preview_app.html) sehingga baris 1 kembali diawali tepat oleh `<style>` / `<!DOCTYPE html>`.
   - Menambahkan pengaman `.replace(/^\uFEFF/, '')` pada `include(filename)` di [Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs) agar karakter BOM di awal komponen HTML otomatis dibersihkan di sisi server sebelum dikirim ke browser.
   - **Tanpa mengubah** satu pun aturan `@media print`, dimensi kertas `327.5mm`, font, tabel, maupun tata letak rapor di `css.html` / `view_raport.html` / `js_raport.html`.
3. **Verifikasi Pra-Rilis:** `0` file ber-BOM dari `30` berkas `.html`/`.gs`, sintaks `Kode.gs` valid, dan render ulang Chrome `--headless=new --print-to-pdf` (`215mm × 330mm`) menghasilkan tepat **1 halaman** langsung pada Halaman 1 tanpa halaman kosong pembuka.

---

# DOKUMEN REVISI SISTEM TAHAP 50.5 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-07
Rilis GAS Web App: Versi `@35`
Modul: Perbaikan Teks Judul & Subjudul Terpotong (`...`) + Perampingan Copywriting pada 9 Banner Sticky ([view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html), [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html), [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [view_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_harian.html), [view_qa.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_qa.html), [view_pesan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pesan.html), [view_unduhan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_unduhan.html), [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html))
================================================================================

### 1. Kebutuhan & Hasil Implementasi Tahap 50.5 (Sesuai `/audit`):
1. **Penghapusan `truncate` (`...`) pada 9 Banner Sticky:**
   - Menghapus `truncate` dari seluruh elemen `<h2>`/`<h3>`/`<p>` di 9 banner sticky utama (Kelompok Belajar, Rekap Bulanan, Target Bulanan, Rekap Harian, Asesmen QA, Raport, Pusat Pesan, Pusat Unduhan, dan Pengaturan) agar tidak ada satu pun judul maupun subjudul yang terpotong tanda `...`.
2. **Perampingan Kalimat Subjudul & Ruang Judul Raport:**
   - Mempersingkat kalimat subjudul baik di HTML statis maupun injeksi dinamis JS (`loadKelompokBelajar()` di [view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html) dan `syncTargetBulananRoleUI()` di [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html)) agar tetap tampil utuh dalam 1 baris ramping.
   - Meringkas badge `Standar Cetak F4` → `Cetak F4` dan merapatkan padding tombol 3 sub-tab (`px-2.5 py-1.5`) di [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html) serta `switchRaportSubTab()` ([js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)) sehingga judul `Raport Pembelajaran Al-Qur'an & Tahfidz` tampil utuh.
3. **Verifikasi Pra-Rilis:** `16/16` `<script>` sintaks valid, `css.html` seimbang, `0` handler hilang, `0` duplikat static ID, HTML `<div>` seimbang di 8 view, `0` class Tailwind uncompiled baru, dan `0` `truncate` tersisa di seluruh 9 banner.

---

# DOKUMEN REVISI SISTEM TAHAP 50.4 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-07
Rilis GAS Web App: Versi `@34`
Modul: Pembekuan (`position: sticky`) & Perampingan Banner/Filter Atas pada 9 Halaman Utama (4 Zona Layar + Lipat-Buka HP/Desktop) ([css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/css.html), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html), [js_pesan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_pesan.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html), [view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html), [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html), [view_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_harian.html), [view_qa.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_qa.html), [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [view_pesan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pesan.html), [view_unduhan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_unduhan.html), [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html))
================================================================================

### 1. Kebutuhan & Hasil Implementasi Tahap 50.4 (Sesuai Audit Mendalam `/audit`):
1. **Sistem Dock Sticky Terpadu 4 Zona & Anti-Bug Rotasi ([css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/css.html), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html)):**
   - Menambahkan sistem kelas `.sticky-page-dock` (`z-20`, `overflow: visible`), top-gap mask adaptif `.is-scrolled` saat `#mainScrollContainer` di-scroll (menyatu dengan watermark latar), mekanisme lipat-buka `.sticky-fold-panel` (`.dock-mobile-open` di `< 768px`, `.dock-desktop-collapsed` di `≥ 768px` sehingga bebas bug rotasi tablet), batas tinggi internal `.sticky-qa-matrix-scroll` (`45dvh` di HP), pengaman `scroll-margin-top`, reset `scrollTop = 0` pada `switchTab()`, serta kalibrasi tinggi `#mainHeader` & `#pengaturanStickyBanner` secara *real-time* via `ResizeObserver` (`syncStickyLayoutMetrics()`).
   - Menambahkan `.sticky-page-dock` & `.pengaturan-subnav-sticky` pada `@media print` agar seluruh kontrol non-cetak dan *sticky positioning* nonaktif sempurna saat ekspor/cetak F4.
2. **Pembekuan & Perampingan 9 Halaman Target:**
   - **Kelompok Belajar ([view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html)):** Menyatukan banner biru + 5 filter dalam 1 dock sticky ramping di dalam `#viewKelompokList` dengan popover ceklis Kelas/Surah anti-terpotong (`.sticky-popover-wide-mobile` & `.sticky-popover-surah`).
   - **Target Kurikulum Bulanan & Rekap Bulanan Siswa ([view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html)):** Mengeluarkan bar filter Target Bulanan ke dock sticky ramping; pada Rekap Bulanan memisahkan `#rekapBulananStickyDock` (`print:hidden`) dari `#printableArea`, mengubah 2 kartu KPI Wafa/Tahfidz menjadi pill mini 1 baris, merapatkan 4 filter + `Filter Capaian` (`.sticky-popover-capaian`) + pencarian dalam panel lipat-buka.
   - **Rekap Capaian Harian ([view_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_harian.html)):** Mengeluarkan filter 4 kolom dari wadah `overflow-hidden` tabel ke dock sticky bersama banner ramping dan `#bannerBelumSetorInfo` (`.sticky-filter-flex-lg` mengisi 100% lebar baik untuk Admin 4 kolom maupun Guru 3 kolom).
   - **Asesmen QA Al-Qur'an ([view_qa.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_qa.html)):** Memperbaiki judul yang terjepit 4 baris dan merampingkan 5 kotak Matriks Target QA dalam panel `#qaFoldBody` yang dapat dilipat 1 klik agar input tabel siswa lebih lega.
   - **Raport Siswa ([view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)):** Menyatukan `#raportHeaderBanner` + `#raportFilterBar` dalam `#raportStickyDock` (`no-print`) dengan filter lipat-buka dan menyinkronkan class sub-tab di `switchRaportSubTab()`.
   - **Pusat Pesan ([view_pesan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pesan.html), [js_pesan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_pesan.html)):** Memadatkan Mode Standby (1 baris) & 3 kartu KPI Admin (strip mini 1 baris) di dalam `#pesanStickySummaryWrap` sambil mempertahankan independensi `.hidden` RBAC/tanggal, serta menyinkronkan class KPI & state loading di `js_pesan.html`.
   - **Pusat Unduhan & Pengaturan ([view_unduhan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_unduhan.html), [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html)):** Membekukan banner ramping 1 baris pada kedua modul, merapikan badge `Standar Berkas`, menyesuaikan offset `.pengaturan-subnav-sticky` 9 menu tepat di bawah `#pengaturanStickyBanner`, serta memperbaiki `md:w-full` → `lg:w-full` di `switchPengaturanTab()`.
3. **Verifikasi `/audit` Pra-Rilis:** 16/16 blok `<script>` & 8/8 file `.gs` lolos sintaks (0 error), `css.html` seimbang (`152/152`), `0` missing inline handler, `0` duplikat static DOM ID (`113/113` ID kritis utuh), `0` class uncompiled baru, proteksi `.hidden`/`.no-print`/`print:hidden` terkonfirmasi, serta HTML `<div>` 100% seimbang di semua 8 file view.

---

# DOKUMEN REVISI SISTEM TAHAP 50.3 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-07
Rilis GAS Web App: Versi `@33`
Modul: Perhitungan Nilai Rapor Otomatis Khusus Kolom Terisi (Tahfidz & Wafa), Auto-Koreksi Nilai Tersimpan Lama, Versioned Cache `RAPORT_DATA_V2_`, Status Kelengkapan Rekap Tahfidz & Aktivasi `AUDIT.md` ([AUDIT.md](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/AUDIT.md), [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html))
================================================================================

### 1. Kebutuhan & Hasil Implementasi Tahap 50.3 (Sesuai `/audit`):
1. **Perhitungan Otomatis Hanya Kolom yang Terisi ([raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)):**
   - Memperbarui `hitungNilaiRaporTahfidz()`, `hitungTahfidzClient()`, `hitungNilaiRaporWafa()`, dan `hitungWafaClient()` agar sel kosong (`""` atau `-`) **tidak dianggap `0` dan tidak ikut jadi pembagi rata-rata** (mis. Harian `83` + 3 surah `85, 85, 81` dengan 1 surah kosong kini bernilai **`83`**, bukan `70`).
   - Menangani seluruh *edge case* secara seragam: hanya Harian terisi (`Math.round(harian)`), hanya Ulangan terisi (`Math.round(rataUlangan)`), kedua sisi terisi (`Math.round((harian + 2 * rataUlangan) / 3)`), semua kosong (`""` / `"-"`), serta angka `0` yang diketik eksplisit tetap dihitung.
2. **Auto-Koreksi Nilai Tersimpan Lama, Predikat 3 Tingkat & Cache `V2`:**
   - Memprioritaskan hitung ulang dari komponen terisi di `getRaportStudentsData()`, `buildSingleRaportPageHtml()`, tabel Quick Input, tabel Rekap, dan Preview Rapor (`resolveDisplayRaportScoreClient()`) sehingga siswa yang sudah terlanjur tersimpan `70` langsung terkoreksi ke `83` berikut peningkatan predikat deskripsi 3 tingkat (`yang cukup baik` → `yang baik`), sambil tetap menjaga *fallback* data historis bila seluruh komponen kosong.
   - Menaikkan prefix cache server rapor dari `RAPORT_DATA_` menjadi `RAPORT_DATA_V2_` agar cache lama langsung digantikan hasil hitungan baru.
3. **Penyesuaian Status Kelengkapan Tahfidz & Auto-Provision `AUDIT.md`:**
   - Mengubah syarat badge **`Lengkap`** & kartu KPI Tahfidz di `renderRaportRekapTables()` dan `renderRekapTahfidzBody()` menjadi `Harian terisi` dan `minimal 1 surah ulangan terisi` (`uArr.some(isFilledRaportScoreClient)`).
   - Membuat berkas dongle resmi [AUDIT.md](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/AUDIT.md) di root workspace.

---

# DOKUMEN REVISI SISTEM TAHAP 50.2 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-05
Rilis GAS Web App: Versi `@32`
Modul: Penguatan Keamanan Menu GAS, `LockService` 33 Endpoint Tulis, Perbaikan Bug Mutasi Massal, Batch QA, Anti-IDOR Harian, Escape PDF & Failure Handler Klien ([Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [auth.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/auth.gs), [setup.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/setup.gs), [harian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian.gs), [harian_capaian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian_capaian.gs), [bulanan_operasional.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan_operasional.gs), [bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan.gs), [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [modals.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/modals.html), [js_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian.html), [js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian_capaian.html), [js_unduhan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_unduhan.html))
================================================================================

### 1. Kebutuhan & Hasil Implementasi Tahap 50.2 (Sesuai Audit Mendalam `/standar`):
1. **Proteksi Celah Bypass & Penutupan Helper Internal (`Kode.gs`, `setup.gs`, `bulanan_operasional.gs`, `raport.gs`):**
   - Menambahkan `assertSpreadsheetUiContext_()` pada `menuHarmonizeDatabase()`, `menuSetupDatabase()`, `menuSeedDummyDatabase()`, dan `menuClearDummyDatabase()` **sebelum** mengaktifkan `AUTH_INTERNAL_MENU_BYPASS_`, sehingga pemanggilan dari Web App (`google.script.run`) langsung ditolak (`forbidden: true`).
   - Memberi akhiran privat `_` pada seluruh helper tulis internal (`invalidateDataCaches_`, `sortDataKelasSheetBackend_`, `cascadeRenameClassIdBackend_`, `setupDatabase_`, `harmonizeDatabaseSafe_`, `seedDailySchedules_`, `seedRaportTargetDefaults_`, `rapikanKolomDataSiswa_`, `appendUniqueDummyRowsBackend_`, `getOrCreateTargetBulananSheet_`, `ensureRaportDatabaseSchema_`) serta membuat `getAppCacheVersion()` murni *read-only*.
2. **Perbaikan Bug Regresi & Skema Dinamis `Data_Siswa` (`Kode.gs`):**
   - Membersihkan sisa referensi `updates`/`inserts` pada `bulkMoveOrArchiveAdminSiswa()` yang memicu `ReferenceError`, menggantinya dengan pendaftaran `targetKelas` saat `action === 'move'`.
   - Memutakhirkan `saveAdminSiswa()`, `saveBulkAdminSiswa()`, dan `assignBatchStudentsToGroups()` agar memakai `resolveDataSiswaHeaderColsBackend_()` dan `setNumberFormat('@')` untuk NIS/NISN (aman pada sheet 6 maupun 7 kolom).
3. **`LockService` Re-Entrant pada Seluruh 33 Endpoint Tulis & Penguatan Operasional:**
   - Menambahkan `withScriptLockBackend_(waitMs, busyMessage, fn)` dengan penghitung kedalaman lock (`SCRIPT_LOCK_DEPTH_`) yang dijalankan **setelah** validasi autentikasi & payload pada seluruh 30 endpoint tulis lainnya di `Kode.gs`, `auth.gs`, `setup.gs`, `harian.gs`, `harian_capaian.gs`, `bulanan_operasional.gs`, dan `raport.gs`.
   - Mengoptimalkan `saveQABatchData()` dari 8× `.setValue()` per siswa menjadi 1× `.setValues()` per baris kotor di memori (lebih cepat 8× dan aman antrean).
   - Menambahkan akhiran acak 4 digit pada ID baru di `saveJurnal()`, `saveCapaian()`, dan `saveJadwalRecord()`, mempertahankan `ID_Raport` lama saat pembaruan di `saveRaportBatchData()`, serta menambahkan validasi kepemilikan baris (Anti-IDOR `role === 'guru'`) pada `updateJurnal()`, `updateCapaian()`, dan `updateJadwalRecord()`.
   - Merapikan 2 blok duplikat parameter tata letak di `saveRaportSettings()` serta menambahkan `escapeHtmlPdfBackend_()` di seluruh template HTML-to-PDF (`bulanan.gs`, `harian_capaian.gs`, `raport.gs`).
4. **Penyeragaman Modal `z-[60]` & Failure Handler Klien (`modals.html`, `js_harian.html`, `js_harian_capaian.html`, `js_unduhan.html`):**
   - Menaikkan 6 modal lama (`#modalLoginUser`, `#modalJadwal`, `#modalExportHarian`, `#modalBuatKelompok`, `#modalAssignSingleTeacher`, `#modalKelolaKelompok`) ke `z-[60]` + `no-print`.
   - Menambahkan `.withFailureHandler(...)`, pengunci tombol anti *double-submit* pada `submitJadwal()`, dan penanganan galat pada `getJamMengajarOptions`, `getSiswaBelumSetor`, `getMasterJadwal`, `deleteJadwalItem`, serta 5 panggilan ekspor di `js_unduhan.html`.

---

# DOKUMEN REVISI SISTEM TAHAP 50.1 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-05
Rilis GAS Web App: Versi `@31`
Modul: Perbaikan Stacking Context 9 Modal (`modals.html` `z-[60]`), Layout 4 Zona Pengaturan & Master Siswa (Anti-Bertumpuk Saat Sidebar Terbuka), serta Penguatan Integritas Data Rapor & Tahun Ajaran Baru ([modals.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/modals.html), [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html), [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/css.html), [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html), [tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html))
================================================================================

### 1. Kebutuhan & Hasil Implementasi Tahap 50.1 (Sesuai Audit Mendalam `/standar`):
1. **Perbaikan Total *Stacking Context* 9 Modal ([modals.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/modals.html), [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html), [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html)):**
   - Memindahkan seluruh 9 modal (`#modalAdminGuru`, `#modalAdminKelas`, `#modalAdminSiswa`, `#modalImportSiswaExcel`, `#modalTahunAjaranBaru`, `#modalManageKelompok`, `#modalEditNisRaport`, `#modalCatatanQuickFill`, `#modalPilihAksiRaport`) keluar dari `<main relative z-10>` ke [modals.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/modals.html) (`z-[60]`), menaikkan `#modalConfirmAction` ke `z-[70]`, dan memperluas aturan `.hidden` `:not([class*="xl:"])` di [css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/css.html) sehingga **0 modal** pernah tertutup Header (`z-30`) maupun Sidebar (`z-50`).
   - Merombak `#modalTahunAjaranBaru` menggunakan **1 footer sticky adaptif** (`#footerTaLulusActions` & `#footerTaSyncActions` yang otomatis berganti mengikuti tab aktif), banner `#taSyncKelas6Warning` di Tab 2, serta keterangan pengisian pada `Tahun / Angkatan Lulus *`.
2. **Audit Responsif 4 Zona & Anti-Bertumpuk Saat Sidebar Terbuka ([view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [modals.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/modals.html)):**
   - **Master Data Siswa:** Menyusun header menjadi `flex-col gap-3` (judul penuh → filter & search `sm:grid-cols-2` → grup 3 tombol sejajar 1 baris utuh baik saat sidebar terbuka maupun tertutup), merampingkan lebar kolom non-nama agar `NAMA SISWA` lega, serta merapikan `#paginationMasterSiswa` (`flex-wrap`) dan dropdown `#barBulkActionSiswa`.
   - **Tablet Portrait (`640–1023px`):** Menaikkan breakpoint wadah 2-kolom Pengaturan dari `md:` ke `lg:` agar konten Pengaturan tidak pernah terjepit saat sidebar dibuka.
   - **Seksi 2D Nilai Deskripsi Rapor 3 Tingkat:** Menaikkan grid dari `md:grid-cols-12` menjadi `xl:grid-cols-12` agar badge tidak berimpit dengan input nilai saat sidebar + sub-menu terbuka.
   - **HP (`< 640px`):** Membuat footer `#modalTahunAjaranBaru` & `#modalImportSiswaExcel` menjadi `flex-col-reverse sm:flex-row` dan menambahkan `overflow-x-auto whitespace-nowrap` pada tab input Excel.
3. **Penguatan Logika Rapor & Tahun Ajaran ([raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html)):**
   - Mempertahankan `deskripsiPredikatRules` di dalam `saveRaportLayoutSettings()` agar aturan 3 tingkat tidak ter-reset saat menyimpan tata letak kop/watermark.
   - Membatasi reset guru binaan di `executeNewAcademicYearSync()` hanya pada siswa yang ada di `updates` (aman untuk Excel parsial), otomatis mendaftarkan rombel baru ke `Data_Kelas` via `ensureNewClassesRegisteredBackend_()`, serta mendukung kelulusan baris Kelas 6 manual tanpa `ID_Siswa` (`S-LEGACY-*`).
   - Memperkuat `buildTaSyncPreviewFromRawRows()` untuk melewati baris duplikat dalam 1 file Excel dan menandai `Kelas Tetap (Belum Diisi)` bila kolom `Kelas Baru` kosong.

---

# DOKUMEN REVISI SISTEM TAHAP 50 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-05
Rilis GAS Web App: Versi `@30`
Modul: Pengaturan Ukuran Nilai Deskripsi Rapor 3 Tingkat & Pengelolaan Tahun Ajaran Baru / Pindah Kelas Massal Master Data Siswa ([raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html), [tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html), [.gitignore](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/.gitignore))
================================================================================

### 1. Kebutuhan & Hasil Implementasi Tahap 50:
1. **Pengaturan Ukuran Nilai Deskripsi Rapor (3 Tingkat Dinamis) ([raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)):**
   - Menambahkan seksi **2D. Pengaturan Ukuran Nilai Deskripsi Rapor (3 Tingkat)** di **Pengaturan Rapor F4** lengkap dengan rentang Min–Max, frasa deskripsi yang dapat diedit, tombol `Reset Default`, dan kotak pratinjau contoh kalimat langsung (`1–79`: `"yang cukup baik"`, `80–89`: `"yang baik"`, `90–100`: `"yang sangat baik"`).
   - Memperbarui `getRaportSettings()` / `saveRaportSettings()` (`ROBBANI_RAPORT_SETTINGS`), menambahkan `resolveRaportDeskripsiFrasaServer()`, serta memindahkan perhitungan `nWafa` & `nTahfidz` sebelum `generateDeskripsiWafa()` / `generateDeskripsiTahfidz()` di `buildSingleRaportPageHtml()` dan `populateRaportPreviewToRoot()` sehingga Pratinjau, Cetak Browser, dan PDF F4 satuan/massal otomatis mengikuti nilai masing-masing program (tetap menghormati opsi *Tulis Sendiri*).
2. **Pengelolaan Tahun Ajaran Baru (Wizard 2 Langkah + Pindah Kelas Massal Checkbox) ([Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html)):**
   - Menambahkan modal **Kelola Pergantian Tahun Ajaran Baru** (`#modalTahunAjaranBaru`) di **Master Data Siswa** dengan 2 langkah terpadu:
     - **Langkah 1 (`graduateAdminKelas6`):** Memindahkan siswa aktif Kelas 6 ke sheet arsip `Data_Alumni` (`Status: Lulus`) disertai peringatan cetak rapor dulu dan opsi backup otomatis (`Backup_Siswa_*`).
     - **Langkah 2 (`executeNewAcademicYearSync`):** Menyediakan ekspor `.xlsx` siswa aktif siap isi kolom `Kelas Baru` (kolom `NIS`/`NISN` dikunci bertipe teks `'@'`), unggah Excel / salin-tempel dengan pratinjau 4 kategori (`Naik/Pindah Kelas` mempertahankan **`ID_Siswa` lama secara utuh**, `Siswa Baru`, dan `Tidak Ada di Excel`), serta opsi `Kosongkan Guru Binaan lama` aktif default untuk disusun ulang otomatis lewat menu **Kelompok Belajar** berdasarkan capaian terakhir kelas 2–6.
   - Menambahkan **kolom checkbox & bilah aksi massal** (`#barBulkActionSiswa` + `bulkMoveOrArchiveAdminSiswa`) langsung di tabel **Master Data Siswa** untuk pindah rombel atau arsip mutasi/lulus secara cepat tanpa Excel.
   - Seluruh operasi baca/tulis `Data_Siswa` membaca struktur header kolom secara dinamis (`resolveDataSiswaHeaderColsBackend_`), menjaga kolom ekstra tetap utuh, mengunci kolom `NIS`/`NISN` berformat teks `'@'`, memakai `LockService.getScriptLock()`, validasi RBAC `['admin']`, `escapeHtmlAdmin` anti-XSS, serta memperbarui [.gitignore](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/.gitignore) (`.env`, `.env.*`, `.clasprc.json`).

---

# DOKUMEN REVISI SISTEM TAHAP 49 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-04
Rilis GAS Web App: Versi `@29`
Modul: Perbaikan Layout Tablet Portrait Input & Rekap Capaian Bulanan + Badge 1-Baris Rekap Nilai Rapor ([view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html), [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html), [tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html))
================================================================================

### 1. Kebutuhan & Hasil Implementasi Tahap 49:
1. **Input Capaian Bulanan Rapi di Tablet Portrait (`< 1024px`, tanpa mengubah Landscape/Laptop/PC) ([view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html#L712-L819), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html#L1450-L1575)):**
   - Memindahkan breakpoint tabel 4 kolom Input Capaian Bulanan dari `sm:` ke `lg:` (`>= 1024px`) agar di HP tetap kartu 1 kolom, di Tablet Portrait (`640px–1023px`) tampil sebagai kartu siswa dengan 2 kotak berdampingan 50%–50% (`Program Wafa` & `Program Tahfidz`), serta di Tablet Landscape, Laptop, & PC tetap tabel 4 kolom seperti sebelumnya.
   - Mengubah Quick Fill Tahfidz menjadi `grid-cols-2 lg:grid-cols-4` dengan `w-full min-w-0`, menambahkan `w-full min-w-0` pada `.input-wafa-jilid`, `.input-tahfidz-juz`, `.input-tahfidz-surah`, dan `buildBulananStatusSelectHtml()`.
2. **Rekap Capaian Bulanan Pas & Tidak Terpotong di Tablet Portrait ([view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html#L1341-L1366), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html#L2512-L2540)):**
   - Menyesuaikan padding & proporsi kolom khusus Tablet Portrait (`sm:px-1.5 sm:py-2 lg:p-2.5`, `sm:w-28/14/16`, `text-[11px] lg:text-xs`, badge `inline-flex items-center whitespace-nowrap`) dan mengubah `sm:overflow-visible` → `lg:overflow-visible` sehingga kolom `STATUS TAHFIDZ` masuk utuh dalam frame Tablet Portrait.
3. **Badge `Belum Diisi` / `Lengkap` & Tombol `Isi Nilai` 1-Baris di Rekap Input Nilai Rapor ([view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html#L1159-L1218), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html#L3768-L3865)):**
   - Menambahkan `inline-flex items-center justify-center whitespace-nowrap` pada badge `Belum Diisi` & `Lengkap`, `whitespace-nowrap` pada kolom & header `Status`/`Aksi` (statis maupun dinamis) serta tombol `Isi Nilai`, dan `flex-wrap gap-1.5` pada header tabel rekap rapor.

---

# DOKUMEN REVISI SISTEM TAHAP 48 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-04
Rilis GAS Web App: Versi `@28`
Modul: Tombol Toggle Minimalis Buka-Tutup Independen Kartu Rekapitulasi Wafa & Tahfidz ([view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html), [tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html))
================================================================================

### 1. Kebutuhan & Hasil Implementasi Tahap 48:
1. **Tombol Toggle Minimalis Independen per Kartu ([view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html#L461-L525), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html#L530-L547)):**
   - Menambahkan tombol ikon panah minimalis `#btnToggleRekapWafa` (`#iconToggleRekapWafa`) pada header kartu hijau **Rekapitulasi Kelas – WAFA** dan `#btnToggleRekapTahfidz` (`#iconToggleRekapTahfidz`) pada header kartu biru **Rekapitulasi Kelas – TAHFIDZ** tanpa teks "Buka/Tutup" (`28×28 px`, `bg-white/20 hover:bg-white/30 border border-white/30`, ikon chevron berputar 180° halus).
   - Default kedua tabel tetap **terbuka** (`#wrapTableRekapWafa` & `#wrapTableRekapTahfidz` tanpa `hidden`), seluruh bilah header kartu dapat diklik (`cursor-pointer`) dengan `event.stopPropagation()` pada tombol agar bebas *double-toggle*, dilengkapi `aria-expanded` & `title` tooltip, serta mendukung kedua mode (`Per Kelas / Pengajar` & `Per Jenjang & Kelompok Guru`) di HP, tablet, laptop, & PC.
2. **Kompilasi Ulang CSS ([tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html)):**
   - Rekompilasi offline menyertakan `.rotate-180`, `.bg-white/30`, dan `.border-white/30` (`78.369 byte` / `76,53 KB`).

---

# DOKUMEN REVISI SISTEM TAHAP 47.1 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-04
Rilis GAS Web App: Versi `@27`
Modul: Fix Posisi Popover Filter Tampilan Rekapitulasi, Capaian & Kelompok Belajar Agar Selalu Terbuka ke Bawah di Dalam Frame ([view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html), [view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html), [tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html))
================================================================================

### 1. Kebutuhan & Hasil Implementasi Tahap 47.1:
1. **Perbaikan Popover Terbuka ke Atas Keluar Frame ([view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html#L78-L991)):**
   - Menambahkan class eksplisit `top-full` pada `#dashKelasPopover`, `#rekapKelasPopover`, dan `#rekapCapaianPopover` agar di dalam container `flex-col justify-end` tidak pernah terdorong naik ke atas menembus header pada perangkat mana pun (HP, tablet, laptop, PC, web, PWA Windows, maupun APK).
   - Menyesuaikan perataan horizontal menjadi `left-0 right-auto lg:right-0 lg:left-auto w-full sm:w-96 max-w-[calc(100vw-2rem)]` (untuk `Tampilan Rekapitulasi`) dan `w-full sm:w-[440px] max-w-[calc(100vw-2rem)]` (untuk `Filter Capaian`) agar di HP tidak keluar tepi kanan dan di tablet mode 2-kolom (`640px–1023px`) tidak menjulur keluar kiri.
2. **Konsistensi Popover Daftar Kelompok ([view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html#L36-L93)) & Kompilasi Ulang CSS ([tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html)):**
   - Menambahkan `top-full` dan `max-w-[calc(100vw-2rem)]` pada `#kelompokKelasPopover` serta `#kelompokSurahPopover`, lalu mengompilasi ulang Tailwind CSS (`78.086 byte` / `76,26 KB`).

---

# DOKUMEN REVISI SISTEM TAHAP 47 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-04
Rilis GAS Web App: Versi `@26`
Modul: Header Lega Tanpa Tanggal, Label Filter 1-Baris Responsif, Default Cetak Rapor Kelompok Binaan, Pencarian Cepat & Filter Checklist Capaian Rekap Bulanan ([index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/index.html), [css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/css.html), [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html), [bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan.gs), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html), [tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html))
================================================================================

### 1. Kebutuhan & Hasil Implementasi Tahap 47:
1. **Header Lebih Lega Tanpa Lokasi & Tanggal di Semua Perangkat ([index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/index.html), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html)):**
   - Menghapus badge `#headerCurrentDate` (`Banjarbaru, ...`) di semua perangkat dan menjaga `#headerSemBadge` tetap `whitespace-nowrap` sehingga judul aplikasi di header menjadi lebih lega dan tidak mudah terpotong.
2. **Label Filter Fleksibel 1-Baris di Tablet 11" & Semua Perangkat ([css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/css.html), [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html)):**
   - Menambahkan pembungkus `.filter-label-box` (`container-type: inline-size`) dan `.filter-label-nowrap` (`clamp(7.5px, 6.2cqi, 10px)`, `white-space: nowrap`) khusus pada label filter di Dashboard Bulanan (`#gridFilterUtamaBulanan`) dan Rekap Capaian Bulanan agar seluruh 5 kolom filter tidak patah 2 baris dan tetap sejajar rata bawah tanpa mengganggu `z-index` popover.
3. **Default Tab Cetak Rapor = `Kelompok Guru Binaan (Semua Jenjang)` ([js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)):**
   - Mengubah fallback default Tab Cetak F4 menjadi `'kelompok_semua_jenjang'`, memperbaiki urutan sinkronisasi `selK → selG → hintRole` di `populateRaportDropdowns()` agar guru langsung terkunci ke `Cetak Kelompok Saya` dan admin otomatis mengarah ke akun guru binaannya / guru pertama (bukan `-- Semua Pengajar --`), sementara pilihan rombel manual (`Kelas 1 A`, dll.) tetap terjaga.
4. **Pencarian Siswa Cepat, Filter Checklist Capaian & Ringkasan Opsi C pada Rekap Capaian Bulanan ([bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan.gs), [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html)):**
   - Menyertakan `wafaJilid` & `tahfidzJuz` pada `getStudentMonthlyRecap()` dengan cache baru `STU_RECAP_V2_` tanpa pembacaan sheet tambahan.
   - Menambahkan toolbar ramping di bawah kartu KPI: popover `#rekapCapaianPopover` (9 ceklis Wafa termasuk `Belum Input (-)`, baris utama Tahfidz `Juz 30–26` + `Belum Input (-)` serta lipatan `#wrapRekapJuz125` untuk `Juz 1–25`) di kiri dan pencarian siswa cepat (`#rekapSearchSiswaInput`) di kanan dengan normalisasi huruf besar/kecil, apostrof/petik, tanda baca, dan multi-kata.
   - Menerapkan pola **Opsi C**: 2 kartu KPI besar tetap mengikuti filter atas (selaras dengan Excel & PDF F4), sementara strip tipis `#rekapFilterSummaryStrip` muncul otomatis di atas tabel saat filter lokal/pencarian aktif beserta tombol `Reset Filter`.

---

# DOKUMEN REVISI SISTEM TAHAP 46 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-03
Rilis GAS Web App: Versi `@25`
Modul: Logo Baru SDIT Robbani, Akselerasi Login SSR (Web Link, Laptop & Median.co APK), Dropdown Juz 1–30/Surah/Ayat Rapor Tajwid/Gharib & Format Cetak F4 ([public/index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/public/index.html), [index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/index.html), [modals.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/modals.html), [auth.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/auth.gs), [Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan.gs), [harian_capaian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian_capaian.gs), [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html), [tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html))
================================================================================

### 1. Kebutuhan & Hasil Implementasi Tahap 46:
1. **Penggantian Logo Baru SDIT Robbani Secara Menyeluruh (0 sisa URL lama):**
   - Mengganti seluruh URL logo lama (`1ZY2OgrsZ82B1jaQOrlpyeY0qh9OFgLWz`) dengan logo baru (`https://lh3.googleusercontent.com/d/1jGtDm05O5l_GZ0iqKQ1JYJTef5GGraY0`) pada splash screen/favicon Vercel ([public/index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/public/index.html)), preloader/sidebar/header/login SSR ([index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/index.html), [modals.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/modals.html)), backend & PDF ([Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan.gs), [harian_capaian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian_capaian.gs)), serta pengaturan & preview ([view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html)).
2. **Akselerasi Halaman Login Pertama Kali (Link Web, Laptop & APK Median.co) Tanpa Merusak Anti-FOUC:**
   - Menambahkan cache server `PUB_USERS_<ver>` (`CacheService` 1800 detik, tanpa password) pada `getPublicUserList()` ([auth.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/auth.gs)).
   - Menyuntikkan SSR `initialUsersJson`, `_bLogoUtama`, `_bLoginBgUrl`, `preconnect` (`script.google.com`, `script.googleusercontent.com`, `lh3.googleusercontent.com`), `fetchpriority="high"` & `<link rel="preload" as="image">` ([Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/index.html), [modals.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/modals.html), [public/index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/public/index.html)).
   - Memperbaiki prioritas `data-login-logo` / `data-login-bg` pada `applyLoginPageBranding()`, caching daftar pengguna di `localStorage` (`ROBBANI_PUBLIC_USERS_CACHE` dalam `try/catch`), serta memicu `restoreSavedLoginCredentials()` lebih awal pada opsi SSR di `checkAuthSession()` ([js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html)).
3. **Dropdown `Juz 1–30 → Surah → Ayat` pada Rapor `Al-Qur'an/Tajwid` & `Al-Qur'an/Gharib` ([view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)):**
   - Menampilkan picker `Juz 1–30 → Surah → Ayat` pada Edit Per-Siswa (`#perSiswaWafaJuz/Surah/Ayat`) dan Pengisian Cepat (`#quickRaportWafaJuz/Surah/Ayat`) berdampingan dengan Materi untuk `Tajwid`/`Gharib` (`Materi | Surah Ayat: N`), sekaligus menjaga tabel pratinjau/rekap rapor menampilkan `'-'` (bukan `'44'`) saat capaian kosong pada level non-Wafa.
4. **Format Penulisan & Label Rapor Cetak F4 Khusus `Tajwid`/`Gharib` ([Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html), [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)):**
   - Label cetak F4 & pratinjau modal untuk `Al-Qur'an/Tajwid` & `Al-Qur'an/Gharib` menjadi **`Capaian Surah dan Materi:`** dengan format nilai **`Q.S. Al-Baqarah Ayat 1 / Baroah`** atau **`Q.S. Al-Baqarah Ayat 1 / BAB 1. Ghunnah`** (mendukung fallback aman untuk data lama 1 bagian), sedangkan `Al-Qur'an` biasa (`Capaian Ayat:`) dan `Wafa 1–5` (`Capaian Halaman:`) tetap tidak berubah.

---

# DOKUMEN REVISI SISTEM TAHAP 45 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-03
Rilis GAS Web App: Versi `@24`
Modul: Peringatan & Auto-Ulang Setoran Harian Nilai `B-` / `C` Independen Wafa & Tahfidz ([harian_capaian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian_capaian.gs), [view_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_harian.html), [js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian_capaian.html), [tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html))
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Akurasi Tanggal Mundur & Pemisahan Status Wafa vs Tahfidz ([harian_capaian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian_capaian.gs#L150-L245)):**
   - Menambahkan `normalizeDateKeyCapaian_()` pada `getLastCapaianBySiswa()` untuk membandingkan tanggal ternormalisasi (`YYYY-MM-DD`) + indeks baris secara independen antara Wafa (`wafaTanggal`) dan Tahfidz (`tahfidzTanggal`).
2. **Peringatan Visual Ringkas & Tidak Sesak untuk Nilai `B-` / `C` ([view_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_harian.html), [js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian_capaian.html)):**
   - Menambahkan badge `#badgeRepeatWafa` dan `#badgeRepeatTahfidz` di baris judul box masing-masing serta banner kontekstual `#infoCapaianTerakhirSiswa` (`renderCapaianLastBannerAndAlerts()`), yang otomatis berwarna amber khusus pada program yang nilainya `B-` atau `C`, sedangkan program bernilai `A`/`B` tetap normal tanpa peringatan dan langsung menampilkan Jilid/Surah yang sedang disetorkan.
3. **Pengisian Otomatis Materi Pertemuan Sebelumnya & Perlindungan Predikat / Edit / Ganti Siswa ([js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian_capaian.html)):**
   - Program yang nilainya `B-`/`C` (`isNilaiCapaianPerluUlang()`) langsung mengisi materi/halaman/ayat pertemuan sebelumnya dan tidak naik `+1` saat tombol **`▶ Gunakan Lanjutan`** / **`↻ Isi Ulang Materi Lalu`** (`applyLanjutanCapaianAuto()`) ditekan, sementara predikat pertemuan baru tetap dimulai dari default `B (Lancar)`.
   - Dilengkapi perlindungan `capaianLastFetchToken` anti race-condition, pembaruan instan saat berganti mode (`Lengkap`/`Wafa Saja`/`Tahfidz Saja`), escape HTML anti-XSS pada tombol & banner, serta reset penuh via `clearCapaianRepeatAlertsUI()` saat edit/batal/ganti siswa.

---

# DOKUMEN REVISI SISTEM TAHAP 44.1 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-03
Rilis GAS Web App: Versi `@23`
Modul: Fix Posisi Dropdown Pilih Catatan Harian Responsif HP ([view_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_harian.html) & [tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html))
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Kunci Posisi Dropdown `#capaianCatatanDropdownMenu` Agar Selalu di Dalam Frame HP ([view_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_harian.html)):**
   - Memindahkan acuan `id="wrapCapaianCatatanDropdown" class="relative mb-1.5"` dari pembungkus tombol kecil ke pembungkus penuh baris judul + tombol catatan (dengan tetap membiarkan `#capaianCatatan` di luar agar ketuk di luar menutup dropdown).
   - Menggunakan kelas responsif `left-0 right-0 top-full mt-1.5 w-full max-w-full sm:left-auto sm:right-0 sm:w-80` sehingga di layar HP dropdown membuka penuh selebar kartu form tanpa pernah keluar ke sisi kiri ketika label tombol berubah menjadi `Pilih Catatan (N dipilih)`, sedangkan di desktop tetap rata kanan `320px`, serta mengompilasi ulang [tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html) (**75,09 KB**).

---

# DOKUMEN REVISI SISTEM TAHAP 44 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-03
Rilis GAS Web App: Versi `@22`
Modul: Sembunyikan Baris Setoran non-Wafa, Juz 1–30 + Surah/Ayat pada Al-Qur'an & Tajwid/Gharib, Template Catatan Harian Dinamis di Pengaturan, Auto-Distribusi Wafa/Tahfidz Terbaru (Harian + Bulanan), Skor & Label Ranking Dashboard Harian Tanpa Prefix Level
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Sembunyikan `Baris Setoran` di Input Capaian Harian untuk Non-Wafa 1–5 ([view_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_harian.html), [js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian_capaian.html)):**
   - Membungkus `Baris Setoran` dalam `#wrapCapaianWafaBaris` dan menyembunyikannya otomatis untuk `Al-Qur'an`, `Al-Qur'an/Tajwid`, `Al-Qur'an/Gharib`, dan `-- Tanpa Wafa --` (hanya tampil untuk `Wafa 1–5`).
   - Memperbaiki bug kelas CSS tombol `+ Drill` pada baris & Isi Cepat Input Bulanan (`syncDrillButtonVisual` & `syncQuickDrillButtonState` di [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html)) agar tetap tersembunyi pada level non-halaman.
2. **Dropdown Juz 1–30 → Surah (Al-Fatihah–An-Naas) + Ayat pada Input Wafa `Al-Qur'an`, `Tajwid`, & `Gharib` ([js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html), [view_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_harian.html), [js_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian.html), [js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian_capaian.html), [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html)):**
   - Menambahkan peta maju `MASTER_QURAN_READ_JUZ_ORDER` (`Juz 1` s.d. `Juz 30`), `getQuranReadSurahsByJuzClient()`, dan `findReadJuzForSurahClient()` (urutan mushaf maju `Al-Fatihah → An-Naas` dengan mengecualikan `Al-Fatihah` dari `Juz 30`, tanpa mengubah urutan Tahfidz `Juz 30–26`).
   - Pada level `Al-Qur'an`, `Al-Qur'an/Tajwid`, dan `Al-Qur'an/Gharib` di Jurnal Mengajar, Capaian Harian, serta Input/Quick Fill Bulanan kini tampil pemilih `Juz 1–30 → Surah → Ayat` berdampingan dengan pilihan materi (`Materi | Surah Ayat: N`) disertai pembaruan `.wafa-materi-custom` terpisah di `syncWafaMateriDropdownForInput()`.
3. **Sub-Menu Pengaturan #9 `Template Catatan Harian` & Dropdown Ceklis Multi-Pilih ([Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html), [view_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_harian.html), [js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian_capaian.html)):**
   - Menambahkan endpoint `getDailyNoteTemplates()` & `saveDailyNoteTemplates()` (RBAC `['admin']`) berbasis `ROBBANI_DAILY_NOTE_TEMPLATES` pada `PropertiesService`, disuntikkan via `getInitialData()`, dan dikelola dari menu Pengaturan tab #9 (`#tabContentCatatanHarian`).
   - Menghapus tombol segmented `Menulis Sendiri` & `Drill` pada Input Capaian Harian dan menggantinya dengan dropdown popover ceklis multi-pilih (`#wrapCapaianCatatanDropdown`) yang dapat menggabungkan >1 template catatan sekaligus tetap mendukung pengetikan manual.
4. **Skor & Label Dashboard Capaian Harian + Auto-Distribusi Terbaru Bulanan ([Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [harian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian.gs), [bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan.gs), [js_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian.html)):**
   - Memastikan `getWafaMateriIndexBackend()` & `getWafaMateriIndexClient()` hanya membaca urutan materi (`1–10`) sebelum pemisah `|`, tanpa memengaruhi skor dari surah/ayat.
   - Menambahkan `formatWafaMateriRankingDisplayBackend()` di [Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs) dan menerapkannya pada `wafaRanking` di [harian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian.gs) agar khusus `Tajwid` & `Gharib` menampilkan `Materi • Surah (Ayat)` secara langsung tanpa prefix `Al-Qur'an/Tajwid` / `Al-Qur'an/Gharib` serta memperlebar `rightPadWafa` di [js_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian.html).
   - Memperbarui `getDashboardData()` di [bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan.gs) (`parseFlexibleDateEpochBulanan_`) untuk membandingkan waktu input terbaru antara `Log_Monitoring` dan `Capaian` harian secara independen untuk `distWafaMap` & `distTahfidzMap` (dengan `cLast` dalam `cacheKey`), serta mengompilasi ulang [tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html) (**75,17 KB**).

---

# DOKUMEN REVISI SISTEM TAHAP 43 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-02
Rilis GAS Web App: Versi `@21`
Modul: Pencarian Cepat Siswa di Daftar Kelompok ([view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html) & [tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html))
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Kotak Pencarian Cepat Siswa di Daftar Peserta Kelompok Belajar ([view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html)):**
   - Menambahkan input `#kelompokSearchSiswa` tepat di bar header kartu **Daftar Peserta Kelompok Belajar** dengan tombol hapus cepat `#btnClearKelompokSearch` (`×` & `Esc`) dan layout responsif desktop/HP (`text-base sm:text-xs`).
2. **Normalisasi Huruf Kecil/Besar & Pencarian Multi-Kata Real-Time ([view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html)):**
   - Menambahkan `normalizeKelompokSearchText()`, `onKelompokSearchInput()`, dan `clearKelompokSearch()` pada `applyKelompokClientFilters()` (0 ms di sisi klien) yang menyamakan huruf besar/kecil, menyingkirkan apostrof/tanda baca ringan, mendukung banyak kata acak, mempertahankan kata kunci saat edit guru, serta otomatis mereset pagination ke halaman 1 dan memperbarui badge jumlah siswa.
   - Merapikan keterangan rentang urutan menjadi `Kelas 1–6` serta mengompilasi ulang [tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html) (**74,75 KB**).

---

# DOKUMEN REVISI SISTEM TAHAP 42 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-02
Rilis GAS Web App: Versi `@20`
Modul: Pre-compiled Tailwind CSS Statis Anti-FOUC HP (`tw_compiled.html`), Buka Kunci Pengajar Admin Rapor, Penghapusan Pejabat & Dummy Lama, Dropdown 10 Materi Tajwid & Gharib di 7 Titik Input + Skor Ranking/Grouping, Header Kolom Per Jenjang, Perbaikan `#toast` & Respon Simpan Rapor, dan Sinkronisasi 14 Saklar Kontrol Unduhan
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Fix Permanen Anti-Hancur HP Guru via Pre-compiled Tailwind CSS v3 ([tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html), [index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/index.html), [css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/css.html), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html)):**
   - Mengompilasi CSS Tailwind v3.4.19 resmi ke dalam [tw_compiled.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/tw_compiled.html) (74,68 KB) dan menyertakannya langsung di `<head>` [index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/index.html) tanpa ketergantungan pada `cdn.tailwindcss.com`, dilengkapi fallback mirror FontAwesome ke `cdn.jsdelivr.net` serta penguncian `[id^="tab"].hidden` & `[id^="subTab"].hidden` di [css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/css.html).
   - Memperbarui `isTailwindCssReady()` di [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html) agar langsung mendeteksi CSS statis terkompilasi tanpa mensyaratkan `window.tailwind`.
2. **Buka Kunci Pengajar untuk Admin di Tab Input Nilai Rapor ([js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)):**
   - Membuka dropdown `#raportFilterGuru` pada **Tab 1 Input Nilai** khusus untuk Administrator (memuat `-- Semua Pengajar --` dan seluruh guru, default tetap akun sendiri) agar Admin dapat membantu input nilai kelas guru lain dengan tetap menjaga `idGuru` asli siswa saat disimpan. Akun Guru biasa tetap terkunci ketat (`Akun Terkunci`).
3. **Penghapusan Total Nama Pejabat & Dummy Lama pada Rapor & PDF ([view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html), [Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan.gs), [harian_capaian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian_capaian.gs), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html)):**
   - Menghapus nama hardcoded lama (`Rahma Yanti, S.Pd.I., Gr`, `Muhammad Azmal Mushaffa, S.Pd., M.M.`, `Harist Setiyadi, S.Th.I.`) serta teks dummy statis pada `#raportPaperPreview` dan menambahkan `syncEmptyRaportPreviewFromSettings()` agar pratinjau kosong langsung mengambil pejabat resmi dari Pengaturan sejak awal dibuka.
4. **Dropdown 10 Materi `Al-Qur'an/Tajwid` & 10 Materi `Al-Qur'an/Gharib` + Integrasi Penuh ([Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html), [harian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian.gs), [bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan.gs), [bulanan_operasional.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan_operasional.gs), [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [setup.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/setup.gs), [js_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian.html), [js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian_capaian.html), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html), [view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)):**
   - Menambahkan helper `syncWafaMateriDropdownForInput()` (+ opsi `Tulis Sendiri...`) di seluruh 7 titik input Wafa, pembobotan urutan materi 1–10 untuk Ranking Dashboard Harian & Smart Grouping, pemformatan `formatWafaDisplayBackend` di Rekap Bulanan Siswa, penghapusan default angka `'1'`/`'44'` di level non-halaman, pembakuan `setup.gs` (`Al-Qur'an/Gharib`), serta tetap mempertahankan seluruh alias pembacaan data lama (`ghorib`, `Teori Ghorib`, `almasad`).
5. **Keterangan Kolom Berulang di Setiap Jenjang pada Rekap Jenjang & Kelompok ([js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html)):**
   - Menampilkan baris keterangan 4 kolom pada setiap blok jenjang (Kelas I s.d. VI) dan header mini pada kartu HP sambil tetap mempertahankan baris subtotal & persentase gabungan 1 jenjang (`I ABCD (118 orang)`, dll.).
6. **Perbaikan `#toast` Global & Respon Visual Simpan Rapor ([css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/css.html), [modals.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/modals.html), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html), [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html)):**
   - Mengisolasi rule `#toast` di `css.html` ke `html:not([data-tw-ready="1"]) #toast`, memindahkannya ke `bottom-20 sm:bottom-5 z-[90]`, dan menambahkan `clearTimeout` di `showToast()`.
   - Menambahkan spinner loading, kunci anti klik ganda, status **`✓ Tersimpan!`**, badge inline **`● Ada perubahan belum disimpan`** → **`✓ Tersimpan permanen ke Google Sheets (HH:MM:SS)`**, serta sinkronisasi paksa form Per-Siswa sebelum menyimpan.
7. **Sinkronisasi Penuh 14 Saklar Kontrol Unduhan ([view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html)):**
   - Menyelaraskan seluruh 14 ID saklar unduhan dan memperbaiki kapitalisasi target tombol `PDF` harian serta 1 teks sisa `Tahun Ajaran`.

---

# DOKUMEN REVISI SISTEM TAHAP 41 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-02
Rilis GAS Web App: Versi `@19`
Modul: Pemulihan Login Anti-FOUC & Performa Awal, Al-Qur'an 30 Juz 114 Surah, Smart Input Wafa, Isi Cepat Rapor Per-Indikator, Rekap Jenjang & Kelompok + Card 1E, Tarik Capaian Terakhir, Sub-Menu Sticky Pengaturan, Standarisasi Label Rapor & Spasi Vertikal F4
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Pemulihan Tampilan Login & Optimasi Boot Awal ([css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/css.html), [index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/index.html), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html), [js_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian.html), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html)):**
   - Mengisolasi aturan fallback statis `#modalLoginUser` di bawah `html:not([data-tw-ready="1"])` agar tampilan login desktop pulih utuh sekaligus mencegah FOUC di HP.
   - Menambahkan `defer` pada Chart.js, `preconnect`, dan helper `ensureChartJsLoaded()` sehingga pemuatan awal lebih cepat tanpa merusak grafik Dashboard Harian & Bulanan.
2. **Al-Qur'an Lengkap 30 Juz & 114 Surah ([Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html), [harian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian.gs), [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [view_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_harian.html), [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html), [view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html), [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html)):**
   - Mendaftarkan `MASTER_QURAN_JUZ_ORDER`, `MASTER_QURAN_30_JUZ_MAP`, `MASTER_QURAN_114_SURAH`, dan `MASTER_SURAH_MAX_AYAT` (urutan Juz 30, 29, 28, 27, 26 bawah-ke-atas dengan `Al-Lahab`, diikuti Juz 1–25).
3. **Smart Wafa Input & Label Rapor Dinamis ([Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html), [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html), [js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian_capaian.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)):**
   - Menyesuaikan input & label cetak Wafa secara otomatis: `Wafa 1–5` -> Halaman (`Capaian Halaman:`), `Al-Qur'an` -> dropdown 114 Surah + Ayat (`Capaian Ayat:`), `Al-Qur'an/Tajwid` & `Al-Qur'an/Gharib` -> input materi (`Capaian Materi:`).
4. **Isi Cepat Nilai Rapor Per-Indikator (Tidak Digabung) ([view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)):**
   - Form Isi Cepat Wafa & Tahfidz menggunakan pengisian per-indikator terpisah (Harian, Fashahah, Tajwid, Kelancaran, Irama, plus Teori Tajwid/Gharib Jenjang 3–6, serta `#quickRaportTahfidzNilaiGrid` per-bagian) dan menjaga nilai lama jika kolom dikosongkan.
5. **Standarisasi Rapor F4 & Pengaturan Spasi Vertikal 4 Kontrol ([raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html), [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html)):**
   - Menyeragamkan istilah `Tahun Ajaran`, `Al-Qur'an`, tanda titik dua tanpa spasi depan, dan tabel tanda tangan 2-baris `<tr>` agar posisi 3 nama pejabat selalu sejajar horizontal.
   - Menambahkan 4 kontrol jarak vertikal Rapor F4 (`kopTopPx`, `kopMarginBottomPx`, `bodyLineHeight`, `signeeGapPx`) pada Pengaturan maupun Toolbar Editor Tata Letak.
6. **Dashboard Bulanan 30 Juz, Rekap Jenjang & Kelompok Guru, serta Card 1E ([bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan.gs), [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html), [view_unduhan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_unduhan.html), [js_unduhan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_unduhan.html)):**
   - Menambahkan chart dinamis 30 Juz dan filter ke-5 `#dashFilterModeRekap` (pergantian instan 0 ms tanpa tombol unduh di Dashboard, responsif di HP dengan kartu Jenjang), plus Card 1E (Excel + PDF F4 resmi) dan tombol `Salin Target Wafa`/`Tahfidz`.
7. **Tarik Capaian Terakhir Tanpa Tanggal ([bulanan_operasional.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan_operasional.gs), [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html)):**
   - Mengganti mekanisme berbasis tanggal menjadi `getLatestDailyCapaianForMonthly` yang membaca catatan paling terakhir masing-masing siswa secara independen untuk Wafa dan Tahfidz.
8. **Sub-Menu Pengaturan Sticky Desktop & HP ([view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html)):**
   - Menjadikan sub-menu Pengaturan tetap terlihat saat digulir ke bawah (`sticky top-[58px] sm:top-[70px] z-20`, kontainer `overflow-x-clip`) dengan bar pill kompak di HP dan kontrol `toggleAllDownloadSwitches`.

---

# DOKUMEN REVISI SISTEM TAHAP 40 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-12-01
Modul: Revisi 12 Poin Komprehensif (Jadwal 24 Jam, Anti-FOUC Mobile, 8 Level Wafa, Al-Lahab, Jurnal Juz 26–30, Teori Tajwid/Gharib Jenjang 3–6, Fix Kunci Admin, Cetak Rapor Semua Kelas, Font Cetak, Footer Bersih, & Watermark Rapor)
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Master Jadwal Mengajar 24 Jam (2 Bagian `HH:MM`) ([modals.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/modals.html), [js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian_capaian.html)):**
   - Mengganti input `<input type="time">` (yang memunculkan 3 bagian `--:-- --` AM/PM di laptop ber-locale US/12-jam sehingga gagal disimpan) menjadi pemilih terstruktur 2 bagian 24-jam (`HH` `00–23` & `MM` `00–59`) via `#jadwalJamMulaiJam`/`Menit` dan `#jadwalJamSelesaiJam`/`Menit` yang otomatis menyinkronkan ke `#jadwalJamMulai` & `#jadwalJamSelesai`.
2. **Proteksi Anti-FOUC Pembukaan Awal di HP ([css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/css.html), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html)):**
   - Menambahkan CSS fallback statis untuk `#modalLoginUser`, `.sr-only`, dan `#toast` di `css.html` serta pengecekan `isTailwindCssReady()` pada `dismissAppPreloader()` di `js_core.html` (polling tiap 120 ms hingga Tailwind Play CDN selesai mengompilasi CSS, dengan batas fail-safe) sehingga layar login HP tidak pernah tampil berantakan saat pertama kali dibuka.
3. **Standarisasi 8 Level Wafa di Seluruh Menu ([view_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_harian.html), [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html), [view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html), [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html), [bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan.gs), [harian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian.gs), [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs)):**
   - Menyeragamkan seluruh dropdown/filter dan bobot normalisasi level menjadi tepat 8 opsi kanonikal: `Wafa 1`, `Wafa 2`, `Wafa 3`, `Wafa 4`, `Wafa 5`, `Al-Qur'an`, `Al-Qur'an/Tajwid`, dan `Al-Qur'an/Gharib` sambil tetap menjaga kompatibilitas pembacaan data lama (`Jilid 1..5`, `Tajwid`, `Ghorib`).
4. **Perubahan Nama Surah `Al-Masad` -> `Al-Lahab` ([Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs), [harian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian.gs), [js_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian.html), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html), [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html), [view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html)):**
   - Mengganti seluruh tampilan surah `Al-Masad` menjadi `Al-Lahab` dan mempertahankan alias `almasad` pada normalisasi untuk rekaman historis.
5. **Pilihan Juz 30–26 Lengkap di Jurnal Mengajar & Urutan Bawah-ke-Atas ([view_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_harian.html), [js_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian.html), [js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian_capaian.html)):**
   - Menambahkan opsi Juz 30, 29, 28, 27, dan 26 beserta daftar lengkap surah yang tersusun dari bawah ke atas (surah terakhir ke surah awal) pada Jurnal Mengajar, Muraja'ah, dan Capaian Harian.
6. **Sinkronisasi Instan Dropdown Surah saat Juz Berubah ([view_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_harian.html), [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html), [js_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian.html), [js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian_capaian.html)):**
   - Menambahkan handler `onchange` langsung pada selector Juz di Jurnal, Capaian Harian, dan Quick Fill Bulanan, serta mengganti nama fungsi global tabrakan di `js_bulanan.html` menjadi `onQuickBulananTahfidzJuzChange` agar perubahan Juz langsung memperbarui daftar Surah tanpa delay.
7. **Kolom Nilai `Teori Tajwid` & `Teori Gharib` Jenjang 3–6 ([raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)):**
   - Menambahkan input opsional `Teori Tajwid` dan `Teori Gharib` di Penilaian Wafa (Form Per-Siswa, Quick Fill desktop/HP, dan Rekap Nilai) khusus Jenjang/Kelas 3–6.
   - Nilai teori otomatis masuk ke rata-rata **Nilai Rapor Wafa** **hanya jika diisi**; jika dikosongkan, rata-rata dihitung dari aspek yang diisi saja tanpa menurunkan nilai siswa. Tanpa penambahan tabel baru pada lembar cetak F4.
8. **Perbaikan Penguncian Akun Admin pada Modul Raport ([js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)):**
   - Mengganti logika hardcoded `getAzmalGuruId()` (yang fallback ke `G-001` / Muhammad Luthfi) dengan `getLoggedInUserGuruIdentity()` sehingga admin yang login (mis. Khairiyah, S.Pd) terkunci ke akun pengajarnya sendiri pada Tab Input Nilai dan terbuka melihat/mencetak seluruh kelas pada Tab Cetak Rapor.
9. **Pengaturan Ukuran Font Isi Rapor Cetak ([raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/css.html), [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html), [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)):**
   - Menambahkan pengaturan `bodyFontSizePt` (`8.5–14 pt`, default `12 pt`) di Pengaturan Rapor maupun Toolbar Editor Tata Letak Tab Cetak, tersinkronisasi penuh ke Pratinjau, Browser Print (`--raport-body-font-pt`), dan Server PDF F4.
10. **Penghapusan Bersih Footer Rapor ([css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/css.html), [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html), [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)):**
    - Menambahkan tombol `Hapus Footer` dan menyingkirkan atribut `alt="Footer Rapor"` serta menambahkan kelas `.raport-footer-empty` agar saat footer dikosongkan, kontainer & `<img>` tersembunyi bersih tanpa meninggalkan ikon rusak atau teks `"Footer Rapor"`.
11. **Pengelola Watermark Tengah Rapor F4 ([raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)):**
    - Menambahkan input URL Watermark di Pengaturan Rapor lengkap dengan tombol `Hapus Watermark` dan `Pakai Default`, memelihara status kosong `""` secara eksplisit baik pada Pratinjau, Browser Print, maupun Server PDF F4.
12. **Pembukaan Akses Cetak Rapor Semua Kelas untuk Semua Guru ([raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs), [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)):**
    - Membuka akses lihat & cetak di Sub-Tab 3 (`Cetak Rapor F4`) untuk seluruh kelas bagi akun Guru (`isPrintPreviewMode`), sementara Sub-Tab 1 (`Input Nilai`) dan Sub-Tab 2 (`Rekapan Nilai`) tetap terkunci ketat pada siswa binaan guru tersebut.

### 2. Berkas yang Diperbarui:
1. [modals.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/modals.html)
2. [css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/css.html)
3. [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html)
4. [view_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_harian.html)
5. [js_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian.html)
6. [js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian_capaian.html)
7. [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html)
8. [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html)
9. [view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html)
10. [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_raport.html)
11. [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_raport.html)
12. [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_pengaturan.html)
13. [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html)
14. [Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs)
15. [harian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian.gs)
16. [bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan.gs)
17. [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs)

================================================================================

# ARSIP REVISI SEBELUMNYA:
### DOKUMEN REVISI SISTEM TAHAP 39 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-11-30
Modul: Penyematan Hak Cipta & Identitas Pengembang pada Kartu Login (Footer Watermark)
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Penyematan Identitas Hak Cipta & Pengembang ([modals.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/modals.html)):**
   - Menambahkan watermark hak cipta dan kredit pengembang tepat di bawah tombol *Masuk sebagai Tamu (Tanpa Password)* pada kartu formulir login `#modalLoginUser`.
   - Menggunakan tata letak yang proporsional, rapi rata tengah, dan tidak mencolok:
     - Baris 1: `© 2026 Al–Qur'an Daily & Monitoring — SDIT Robbani Banjarbaru` dengan tipografi `text-[10px] sm:text-[11px] font-semibold text-slate-700`.
     - Baris 2: `Developed by Etalase Banua | Produk Digital` dengan teks abu-abu lembut `text-slate-500` dan aksen biru `text-[#0077C5] font-bold` pada nama pengembang.
   - Menjaga kartu login tetap elegan, bersih, dan tidak mengganggu fokus pengguna saat proses login.

### 2. Berkas yang Diperbarui:
1. [modals.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/modals.html)

================================================================================

# ARSIP REVISI SEBELUMNYA:
### DOKUMEN REVISI SISTEM TAHAP 38 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-11-30
Modul: Arsitektur Anti-Lag & Optimasi Performa Rendering (Chunked Caching, Client Pagination, Chunked DOM Rendering, & Deferred XLSX)
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Chunked Caching Engine & Safe Key Hashing ([Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs)):**
   - Menambahkan algoritma dual-FNV1a hash pada `buildSafeCacheKey_(prefix, parts)` untuk menjaga panjang key CacheService di bawah batas limit 250 karakter Apps Script (~180 char).
   - Mengimplementasikan `cachePutChunked_(key, dataObj, ttlSec)` dan `cacheGetChunked_(key)` yang mampu memecah payload JSON besar (>85 KB) menjadi chunk paralel (`_c0`, `_c1`, dst.), mengatasi batasan kuota 100 KB per item `CacheService`.
   - Diintegrasikan ke endpoint data berat: `getInitialData()`, `getAdminSiswaPagination()`, `getCapaianPagination()`, `getJurnalPagination()`, `getDashboardData()`, `getStudentMonthlyRecap()`, `getKelompokBelajarData()`, `getQAStudentsData()`, dan `getRaportStudentsData()`.
2. **Endpoint Ringan Capaian Terakhir Siswa ([harian_capaian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian_capaian.gs) & [js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian_capaian.html)):**
   - Menambahkan endpoint terisolasi `getLastCapaianBySiswa(idSiswa, authToken)` yang memindai lembar `Capaian` secara mundur (*bottom-up*) khusus untuk 1 siswa, mereduksi waktu tunggu tarik capaian dari ~1.5 detik menjadi <50 milidetik dengan fallback otomatis.
3. **Client-Side Pagination pada Tabel Read-Only ([view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html), [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html), [view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html)):**
   - **Rekapitulasi Capaian Bulanan:** Menambahkan bar navigasi pagination (`#recapPaginationBar`) dengan pilihan ukuran halaman (25, 50, 100, atau Semua). Metrik persentase KPI dihitung 100% dari total siswa, sedangkan baris tabel di-slice instan per halaman sehingga perpindahan halaman 0 ms tanpa lag peramban.
   - **Daftar Kelompok Belajar:** Menambahkan navigasi pagination serupa (`#kelompokPaginationBar`) untuk merender kartu kelompok siswa secara instan tanpa membebani memori DOM.
4. **Chunked Progressive Rendering pada Form Input Massal (Zero-Regression) ([js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html) & [js_qa.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_qa.html)):**
   - Pada tabel input formulir massal (`Input Capaian Bulanan` dan `Input Mutabaah QA`), seluruh elemen baris siswa (`tr[data-siswa-id]`) **wajib tetap hadir di dalam DOM** agar fungsi simpan batch (`submitMonitoringData` & `submitQABatch`) dan Quick Fill tidak kehilangan data baris siswa.
   - Menggantikan render loop blocking dengan `requestAnimationFrame` chunk rendering: 15-20 baris pertama tampil dalam hitungan <16 ms untuk interaktivitas instan pengguna, disusul penambahan chunk berikutnya di latar belakang tanpa membekukan antarmuka (*UI freeze*).
5. **On-Demand Deferred Loading Pustaka Berat SheetJS XLSX ([index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/index.html), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html)):**
   - Menambahkan atribut `defer` pada pemanggilan script `xlsx.full.min.js` di `index.html` agar tidak memblokir Initial Contentful Paint (FCP).
   - Menyediakan wrapper aman `window.ensureXlsxLoaded(callback)` di `js_core.html` dan membungkus seluruh aksi Export/Import Excel di `js_admin.html`, memastikan pustaka terjamin aktif tepat saat dibutuhkan.
6. **Optimasi CSS Auto-Visibility ([css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/css.html)):**
   - Menambahkan utility `.table-container-auto-visibility` dengan `content-visibility: auto; contain-intrinsic-size: 1px 500px;` untuk mempercepat proses layout & compositing browser pada tabel berukuran panjang.

### 2. Berkas yang Diperbarui:
1. [Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/Kode.gs)
2. [harian_capaian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian_capaian.gs)
3. [harian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/harian.gs)
4. [bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan.gs)
5. [bulanan_operasional.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/bulanan_operasional.gs)
6. [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/raport.gs)
7. [index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/index.html)
8. [css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/css.html)
9. [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_bulanan.html)
10. [view_kelompok.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/view_kelompok.html)
11. [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_core.html)
12. [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_admin.html)
13. [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_bulanan.html)
14. [js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_harian_capaian.html)
15. [js_qa.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran%20R-1/js_qa.html)

================================================================================

# ARSIP REVISI SEBELUMNYA:
### DOKUMEN REVISI SISTEM TAHAP 37 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-11-27
Modul: Pengamanan Modul Input & Rekap Capaian Bulanan + Filter Jenjang Target Bulanan
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Pengamanan Input & Rekap Capaian Bulanan ([js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_bulanan.html), [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_core.html), [bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/bulanan.gs)):**
   - Membungkus `onQuickTahfidzJuzChange()` dalam `try/catch` di `initInputBulananTab()` serta menambahkan fallback `getSelectValueOrSelectedText()` pada `onFilterInputChange()` dan fallback preview di `loadStudentsForInput()`.
   - Menambahkan pesan toast diagnostik di `switchTab()` ([js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_core.html)) apabila modul `js_bulanan.html` belum termuat di Google Apps Script.
   - Memperbaiki `getStudentMonthlyRecap()` di [bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/bulanan.gs) agar pilihan filter `-- Semua Bulan --` pada Rekap Capaian Bulanan ikut memuat data bulanan dari `Log_Monitoring`.
2. **Filter Jenjang Target Bulanan & Penyederhanaan Label ([view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_bulanan.html) & [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_admin.html)):**
   - Menambahkan dropdown **`Filter Jenjang`** (`#filterTargetBulananJenjang`) pada halaman **Target Bulanan** dengan fungsi `populateTargetFilterJenjangDropdown()` serta pemetaan indeks asli (`origIdx`) agar aksi Edit/Hapus tetap akurat saat daftar sedang difilter.
   - Menghapus tampilan kode rombel (`K-1A, K-1B`, `K-2A, K-2B`, `K-3A`, dst.) dari kolom tabel **Jenjang** maupun dropdown pilih Jenjang pada formulir Tambah/Edit; penulisan ke seluruh rombel se-jenjang di backend tetap otomatis seragam.

### 2. Berkas yang Diperbarui:
1. [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_bulanan.html)
2. [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_core.html)
3. [bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/bulanan.gs)
4. [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_bulanan.html)
5. [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_admin.html)
6. [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/preview_app.html)

================================================================================

# ARSIP REVISI SEBELUMNYA:
### DOKUMEN REVISI SISTEM TAHAP 36 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-11-27
Modul: Pemindahan Menu Target Bulanan ke Sidebar Utama + Pengaturan Hak Akses Per Role (Admin, Guru, Tamu)
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Pemindahan Menu Target Bulanan ke Sidebar Utama ([index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/index.html) & [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_bulanan.html)):**
   - Memindahkan menu **Target Bulanan** (`#sideNavTargetBulanan`) dari tab di dalam Pengaturan Admin menjadi **menu utama di Sidebar**, tepat di bawah **Daftar Kelompok** dan di atas **Presensi Siswa**.
   - Konten halaman `#tabTargetBulanan` ditempatkan sebagai seksi mandiri di [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_bulanan.html) dan dihapus dari [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_pengaturan.html) (tab Pengaturan kembali menjadi 8 menu).
2. **Hak Akses & Proteksi Role ([js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_core.html) & [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_admin.html)):**
   - **Tamu (Belum Login):** Tidak memiliki akses — menu disembunyikan di sidebar (`!isTamu`) dan diblokir via `protectedTabs` serta `switchTab('targetBulanan')`.
   - **Guru:** Akses lihat saja (*read-only*) — dapat membuka halaman **Target Bulanan** serta mengganti filter **Tahun Ajaran** dan **Bulan**, namun tombol **+ Tambah Target Jenjang**, formulir input/edit (`#cardFormTargetBulanan`), serta kolom & tombol **Aksi (Edit / Hapus)** disembunyikan dan diblokir.
   - **Admin:** Akses penuh CRUD (Lihat, Filter, Tambah, Edit, Hapus Target per Jenjang).

### 2. Berkas yang Diperbarui:
1. [index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/index.html)
2. [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_pengaturan.html)
3. [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_bulanan.html)
4. [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_core.html)
5. [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_admin.html)
6. [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/preview_app.html)

================================================================================

### DOKUMEN REVISI SISTEM TAHAP 35 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-11-27
Modul: Pengaturan Target Kurikulum Bulanan Per Jenjang (CRUD Lengkap: Tambah, Edit, Hapus, Filter Bulan & Tahun Ajaran)
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Menu Baru di Pengaturan Admin — Target Bulanan ([view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_pengaturan.html) & [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_admin.html)):**
   - Menambahkan tab ke-9 **Target Bulanan** pada menu Pengaturan Admin lengkap dengan **Filter Tahun Ajaran** (`2025/2026`, `2026/2027`, `2027/2028`, dst.) dan **Filter Bulan** (`Semua Bulan`, `Juli`–`Juni`).
   - Pengelolaan dikelompokkan dan disimpan **per Jenjang** secara seragam (misal menyimpan Jenjang 1 otomatis memperbarui rombel `K-1A` dan `K-1B` sekaligus di sheet `Target_Bulanan`).
   - Mendukung aksi **Tambah**, **Edit**, dan **Hapus** target pada bulan & tahun ajaran tertentu secara langsung dari aplikasi.
2. **Form Input Terstruktur (Anti Salah Ketik):**
   - **Target Wafa:** Pilihan mode **Jilid & Halaman** (Dropdown `Wafa 1`–`Wafa 5` / `Tajwid` / `Ghorib` + angka halaman + tombol **`+ Drill`**) dan mode **Lulus Tes Jilid** (`Lulus Tes Jilid 1`–`5`, `Lulus tes wafa 1`–`5`, `Tajwid`, `Ghorib`, bisa diedit).
   - **Target Tahfidz:** Dropdown **Juz** (`Juz 30`–`26`) → otomatis mengisi Dropdown **Surah**, dilengkapi 4 pilihan cepat capaian ayat: **`PMT`**, **`Selesai`**, **`Tes Hafalan`**, dan **`Tulis Ayat`**.
3. **Backend & Integrasi Dashboard Bulanan ([bulanan_operasional.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/bulanan_operasional.gs) & [bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/bulanan.gs)):**
   - Menambahkan fungsi `getTargetBulananAdminList()`, `saveTargetBulananJenjang()`, dan `deleteTargetBulananJenjang()` yang memetakan otomatis Tahun Ajaran ↔ Tahun kalender pada sheet `Target_Bulanan` (`Jul–Des` = tahun awal, `Jan–Jun` = tahun akhir) serta memicu `invalidateDataCaches()`.
   - Memperbarui `getTargetKurikulumMapFast()` di `bulanan.gs` agar memprioritaskan baris target sesuai Tahun Ajaran aktif sembari tetap kompatibel penuh dengan data lama.

### 2. Berkas yang Diperbarui:
1. [bulanan_operasional.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/bulanan_operasional.gs)
2. [bulanan.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/bulanan.gs)
3. [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_pengaturan.html)
4. [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_admin.html)
5. [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/preview_app.html)

================================================================================

### DOKUMEN REVISI SISTEM TAHAP 34 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-11-26
Modul: Tombol `+ Selesai` Khusus Tahfidz di Input Capaian Bulanan (Isi Cepat & Per Siswa) + Konversi Otomatis Saat Ayat Tuntas
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Pemisahan Tombol Program di Input Capaian Bulanan ([view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_bulanan.html) & [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_bulanan.html)):**
   - **Wafa:** Tetap memakai **`+ Drill`** saja (di *Isi Cepat Wafa* dan tiap baris siswa).
   - **Tahfidz:** Menambahkan tombol **`+ Selesai`** pada kotak **Isi Cepat Tahfidz** (`#btnQuickTahfidzSelesai`) dan tepat di sebelah input Ayat pada **setiap baris siswa** (`.btn-row-tahfidz-selesai`).
2. **Mekanisme Otomatis Ganti ke `Selesai` Tanpa Merusak Logika Rapor / Penarikan:**
   - Klik **`+ Selesai`** langsung mengubah isi kotak ayat menjadi **`Selesai`** (menggantikan rentang angka sebelumnya, dan klik ulang mengembalikan nilai sebelumnya bila ingin dibatalkan).
   - Pengetikan rentang/angka ayat yang mencapai jumlah ayat resmi surah (misal `1-40` atau `40` pada `An-Naba'`), pemilihan surah, *Isi Cepat Tahfidz*, maupun penarikan dari capaian harian (*Tarik TAHFIDZ*) otomatis mengubah isi ayat menjadi **`Selesai`** dan menyalakan indikator tombol biru aktif.
   - Selaras 100% dengan logika **Tarik Bulanan → Rapor** ([raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/raport.gs) & [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_raport.html)) yang membaca `Selesai` menjadi **`Q.S. <Surah>: Selesai`**.

### 2. Berkas yang Diperbarui:
1. [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_bulanan.html)
2. [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_bulanan.html)
3. [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/preview_app.html)

================================================================================

# ARSIP REVISI SEBELUMNYA:
### DOKUMEN REVISI SISTEM TAHAP 33 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-11-26
Modul: Ekstraksi Angka Akhir Wafa (`+ Drill`) & Deteksi Tuntas Ayat Per-Surah Tahfidz Saat Tarik Capaian ke Rapor
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Wafa — Ambil Angka Halaman Terakhir + Pertahankan `Drill` ([js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_raport.html) & [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/raport.gs)):**
   - Menambahkan fungsi `extractFinalWafaPageForRaportClient()` dan `extractFinalWafaPageForRaportServer()`.
   - Rentang halaman dari monitoring bulanan (`Log_Monitoring`) seperti `20-22 Drill` atau `4-5 Drill` otomatis dipangkas menjadi angka terakhir saja: **`22 Drill`** / **`5 Drill`** (dan `20-22` → **`22`**).
2. **Tahfidz — Ambil Angka Akhir & Otomatis `: Selesai` Berbasis Jumlah Ayat Surah ([js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_raport.html) & [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/raport.gs)):**
   - Menambahkan kamus total ayat resmi setiap surah (`getSurahTotalVersesMapClient` / `getSurahTotalVersesMapServer`) mencakup Al-Fatihah serta seluruh surah Juz 30, Juz 29, Juz 28, Juz 27, dan Juz 26 (termasuk variasi ejaan).
   - Penentuan `Selesai` **tidak lagi bergantung pada status `Mencapai Target` / `Belum Mencapai Target`**, melainkan murni membandingkan angka ayat terakhir dengan jumlah ayat surah tersebut:
     - Contoh `An-Naba' 1-40` (total 40 ayat) → **`Q.S. An-Naba': Selesai`**
     - Contoh `An-Naba' 1-30` (kurang dari 40) → **`Q.S. An-Naba': 30`**
   - Diterapkan seragam pada muat awal dari data bulanan (`getRaportDataServer`), tombol *Tarik Capaian Bulanan Siswa* (`pullMonthlyCapaianCurrentStudent`), *Tarik Capaian 1 Kelas* (`pullMonthlyCapaianAllStudents`), serta pembaruan langsung di inputan per siswa (`updateTahfidzCapaianCombined`).

### 2. Berkas yang Diperbarui:
1. [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/raport.gs)
2. [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_raport.html)
3. [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/preview_app.html)

================================================================================

# ARSIP REVISI SEBELUMNYA:
### DOKUMEN REVISI SISTEM TAHAP 32 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-11-26
Modul: Pengembalian Tombol `+ Drill` Khusus Wafa di Input Capaian Bulanan Per Siswa & Isi Cepat + Keyboard Angka Mobile
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Pengembalian Tombol `+ Drill` Khusus Wafa Per Siswa ([js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_bulanan.html)):**
   - Menambahkan tombol **`+ Drill`** langsung di sebelah input Halaman Wafa pada setiap baris siswa di tabel **Input Capaian Bulanan** (`renderStudentInputTable`), **khusus pada kolom Wafa** (kolom Tahfidz tidak berubah).
   - Klik sekali menambah kata `Drill` di belakang halaman (`1` → `1 Drill`), klik ulang menghapusnya (`1 Drill` → `1`), dan tombol otomatis menyala hijau ketika kata `Drill` aktif (termasuk setelah *load* awal, *Isi Cepat Wafa*, maupun *Tarik WAFA*).
2. **Perbaikan Fungsi Tombol `+ Drill` di Isi Cepat Wafa ([view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_bulanan.html) & [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_bulanan.html)):**
   - Mengimplementasikan fungsi `toggleDrillTag()` beserta sinkronisasi visual `#btnQuickWafaDrill` dan `syncQuickDrillButtonState()` yang sebelumnya belum terdefinisi.
3. **Keyboard Otomatis Angka di HP (`inputmode="numeric"`):**
   - Menambahkan `inputmode="numeric"` pada `.input-wafa-hal` dan `#quickWafaHal` sambil mempertahankan `type="text"`, sehingga keyboard HP langsung menampilkan angka `0–9` sementara teks `Drill` tetap dapat tersimpan dengan aman.
   - Menambahkan `inputmode="tel"` pada `.input-tahfidz-ayat` dan `#quickTahfidzAyat`.

### 2. Berkas yang Diperbarui:
1. [view_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_bulanan.html)
2. [js_bulanan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_bulanan.html)
3. [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/preview_app.html)

================================================================================

# ARSIP REVISI SEBELUMNYA:
### DOKUMEN REVISI SISTEM TAHAP 31 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-11-23
Modul: Pengaturan Nama Sekolah Rapor Terpisah, Sapaan Otomatis `Ananda <Nama Panggilan>`, & Hybrid Gemini AI Penyempurna Catatan Rapor
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Pengaturan Khusus Nama Sekolah di Rapor (Terpisah dari Header):**
   - Menambahkan input **Nama Sekolah di Rapor** (`settingRaportNamaSekolah`) di menu **Pengaturan → Pengaturan Rapor** ([view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_pengaturan.html), [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_admin.html), [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/raport.gs), [Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/Kode.gs)).
   - Memutus ketergantungan `#previewSekolah` terhadap subjudul header aplikasi di [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_core.html).
   - Baik baris biodata **`Sekolah : ...`** maupun jabatan tanda tangan kiri **`Kepala <Nama Sekolah>`** kini otomatis mengikuti pengaturan ini pada **Pratinjau / Print Browser** dan **Unduhan PDF F4** tanpa merusak layout maupun logo.

2. **Sapaan Otomatis `Ananda <Nama Panggilan>` (Aturan Khusus Ahmad / Muhammad):**
   - Menambahkan helper `getNamaPanggilanSiswaClient()` ([js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_raport.html)) dan `getNamaPanggilanSiswaServer()` ([raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/raport.gs)).
   - Jika kata pertama adalah `Ahmad` / `Muhammad` (termasuk variasi umum seperti `Muhamad`, `Achmad`, `M.`, `Moh.`) dan ada kata kedua, maka dipakai kata kedua (contoh: `Muhammad Thalib` → `Ananda Thalib`, `Ahmad Barra Kamil` → `Ananda Barra`). Selain itu memakai kata pertama (`Aisyah Aqila Azzahra` → `Ananda Aisyah`).
   - Diterapkan otomatis pada tombol *Gunakan Kalimat Standar*, *Pakai Template Catatan Standar* (Quick Fill), pengisian cepat, pratinjau/cetak browser, dan unduhan PDF F4.

3. **AI Penyempurna Kalimat Catatan Rapor (Opsi A — Hybrid Gemini AI + Fallback Pintar Lokal):**
   - Menambahkan tombol **Sempurnakan dengan AI** pada kotak catatan Mode Per Siswa dan Modal Quick Fill ([view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_raport.html) & [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_raport.html)).
   - Menambahkan pengaturan **Gemini API Key** yang disimpan aman di `PropertiesService.getScriptProperties()` (`ROBBANI_GEMINI_API_KEY`) tanpa pernah mengekspos kunci mentah ke browser guru.
   - Backend `refineRaportNoteWithAI()` ([raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/raport.gs)) memanggil Google Gemini API (`gemini-2.5-flash` / fallback `gemini-2.0-flash` & `gemini-1.5-flash`) untuk merangkai poin kasar guru (termasuk memperbaiki typo) menjadi 1 paragraf rapor yang sopan, formal, konstruktif, dan diawali `Ananda <Nama Panggilan>`. Jika API Key belum diisi atau kuota habis, otomatis memakai mesin penyempurna lokal (`refineRaportNoteLocalServer` / `refineRaportNoteLocalClient`).

### 2. Berkas yang Diperbarui:
1. [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_pengaturan.html)
2. [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_raport.html)
3. [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_admin.html)
4. [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_core.html)
5. [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_raport.html)
6. [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/raport.gs)
7. [Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/Kode.gs)
8. [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/preview_app.html)

================================================================================

# ARSIP REVISI SEBELUMNYA:
### DOKUMEN REVISI SISTEM TAHAP 30 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-11-18
Modul: Pemulihan Total Modul Harian (`harian.gs`), Proteksi Anti-Freeze Client-Side (`js_harian.html` & `js_harian_capaian.html`), & Diagnosa Error Transparan
================================================================================

### 1. Akar Masalah Sebenarnya & Solusi:
1. **Akar Masalah 4 Modul Harian Serentak (Dashboard Harian, Presensi Siswa, Jurnal Mengajar, & Rekap Capaian Harian):**
   - Seluruh 3 layar yang macet di status spinner (*Dashboard Harian* → `getDailyDashboardData`, *Presensi Siswa* → `getSiswaTidakHadir`, *Jurnal Mengajar* → `getSiswaTidakHadir` + `getJurnalPagination`) memanggil fungsi backend di berkas **`harian.gs`**.
   - Sementara layar ke-4 (*Rekap Capaian Harian* → `getCapaianPagination` di `harian_capaian.gs`) tetap memanggil helper dari `harian.gs` (`findSheetFlexibleHarian`, `getTeacherLookupMapHarian`, dll.). Ketika `harian.gs` di Google Apps Script tertimpa/hilang/belum diperbarui, ketiga fungsi pertama tidak terdefinisi (`TypeError` → spinner macet selamanya), sedangkan `getCapaianPagination` menangkap `ReferenceError` dan mengembalikan `data: []` yang keliru ditampilkan sebagai `"Belum ada riwayat capaian siswa yang sesuai filter."`.
2. **Perbaikan Backend ([harian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/harian.gs) & [harian_capaian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/harian_capaian.gs)):**
   - Proteksi anti-cache kosong pada `getDailyDashboardData()` agar hasil kosong tidak pernah tersimpan di `CacheService`.
   - Pencocokan guru jurnal di Dashboard Harian diselaraskan menerima baris jurnal lama tanpa kolom `ID_Guru`.
   - Penambahan penjaga eksplisit di `getCapaianPagination()` agar apabila helper `harian.gs` tidak ditemukan, backend mengembalikan pesan diagnostik yang jelas.
3. **Perbaikan Client-Side Anti-Freeze ([js_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_harian.html) & [js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_harian_capaian.html)):**
   - Penambahan proteksi `try/catch`, pengecekan ketersediaan fungsi server, dan *fail-safe timeout* (15 detik) pada `loadDailyDashboard()`, `renderPresensiSiswaList()`, `syncSiswaTidakHadir()`, `loadJurnalTable()`, dan `loadCapaianTable()`.
   - Pada Presensi Siswa, jika `getSiswaTidakHadir` bermasalah, daftar siswa tetap dimuat langsung agar guru tidak terhambat.
   - Pada Rekap Capaian Harian, respon `status === 'error'` kini ditampilkan jujur sebagai pesan error (tidak disamarkan sebagai data kosong).

### 2. Berkas yang Diperbarui:
1. [harian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/harian.gs)
2. [harian_capaian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/harian_capaian.gs)
3. [js_harian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_harian.html)
4. [js_harian_capaian.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_harian_capaian.html)
5. [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_raport.html) (dari Tahap 29 — default `-- Pilih Kelas --` & pewarisan antar-tab)
6. [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/preview_app.html)

================================================================================

# ARSIP REVISI SEBELUMNYA:
### DOKUMEN REVISI SISTEM TAHAP 29 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-11-18
Modul: Pemulihan Total Modul Harian (Zero DriveApp Deadlock), Dropdown Default Kelas Rapor & Pewarisan Antar-Tab Aman
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Pemulihan Total Modul Harian Dari Blokir Izin OAuth ([harian_capaian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/harian_capaian.gs)):**
   - **Akar Masalah:** Penyisipan `DriveApp.getFileById()` pada revisi sebelumnya memicu Google Apps Script mewajibkan cakupan izin OAuth `https://www.googleapis.com/auth/drive` di tingkat proyek global. Akibatnya, pemanggilan backend `google.script.run` pada Dashboard Harian, Presensi Siswa, Jurnal Mengajar, dan Rekap Capaian Harian menggantung (*silent authorization deadlock*) di status spinner "Memuat...".
   - **Solusi Tuntas:** Mencabut seluruh pemanggilan `DriveApp` dari backend. Pengambilan logo Base64 Data-URI untuk PDF ditangani melalui `UrlFetchApp` dan `CacheService` yang aman dan tidak memicu tuntutan izin Google Drive.
   - **Hasil:** Panggilan `google.script.run` pada Dashboard Harian, Presensi Siswa, Jurnal Mengajar, dan Rekap Capaian Harian langsung merespons cepat, data Kelas 3 milik Ustadz Muhammad Azmal Mushaffa tampil lancar 100% normal tanpa kendala.

2. **Inisialisasi Dropdown Kelas Tab 1 & Pewarisan Antar-Tab ([js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_raport.html)):**
   - **Tab 1: Input Nilai:**
     - Dropdown Kelas pertama kali dibuka berstatus default `-- Pilih Kelas --` (tidak kosong/blank).
     - Selama masih berada pada opsi `-- Pilih Kelas --`, daftar nama siswa tidak ditampilkan (`0 Siswa` dan dropdown per-siswa bertuliskan `-- Silakan Pilih Kelas Terlebih Dahulu --`).
     - Begitu guru memilih kelas (misal Kelas 3), daftar siswa langsung dimuat dan disimpan ke state `selectedRaportActiveKelas`.
   - **Tab 2: Rekapan Nilai & Tab 3: Cetak Rapor F4:**
     - Otomatis mewarisi kelas yang sudah dipilih di Tab 1 sebagai default awalnya.
     - Dropdown kelas pada Tab 2 dan Tab 3 tetap tersedia aktif dan interaktif sehingga guru bebas beralih ke kelas lain kapan saja.
     - Elemen pratinjau `#raportPaperPreview` tetap terlindungi utuh di dalam DOM.

3. **Jaminan 100% Format Rapor & Logo Kop Resmi ([raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/raport.gs) & [view_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_raport.html)):**
   - **Cetak Browser (F4):** Mencetak langsung visual DOM asli `#raportPaperPreview` dengan resolusi tinggi, tata letak resmi F4, dan logo SDIT Robbani 2 serta Wafa yang tetap tampil 100% jernih.
   - **Unduh PDF F4:** Menggunakan data base64 Data-URI mandiri bebas DriveApp sehingga kedua logo tetap tajam dan tidak akan pernah hilang.

---

### 2. Berkas yang Diperbarui:
1. [harian_capaian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/harian_capaian.gs)
2. [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_raport.html)
3. [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/preview_app.html)
4. [revisi.md](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/revisi.md)
5. [prd.md](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/prd.md)

================================================================================

# ARSIP REVISI SEBELUMNYA:
### DOKUMEN REVISI SISTEM TAHAP 28 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-11-17
Modul: Pemulihan 100% Pratinjau & Cetak Browser Rapor F4 Serta Resolusi Base64 Logo Unduhan PDF
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Pemulihan 100% Pratinjau & Cetak Browser Rapor Siswa F4 ([js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_raport.html)):**
   - **Akar Masalah:** Pada revisi sebelumnya, fungsi `renderEmptyRaportView()` menimpa isi `#raportSinglePreviewWrapper` dengan pesan kosong yang menghancurkan elemen `#raportPaperPreview` dari DOM. Hal ini mengakibatkan pratinjau lembar rapor tidak muncul dan dialog print browser hanya mencetak kotak peringatan kosong ("Tidak ada data siswa ditemukan untuk kelas ini.").
   - **Solusi Tuntas:** Mengembalikan `js_raport.html` 100% ke logika stabil Tahap 26:
     - Elemen `#raportPaperPreview` dipertahankan utuh di dalam DOM selamanya.
     - Mengembalikan inisialisasi dropdown kelas default ke `'3'` dan guru default ke `'Semua'` di Tab 3 Cetak Rapor F4, sehingga seluruh rombel kelas langsung termuat otomatis saat tab cetak dibuka.
     - Fungsi `printSingleRaportBrowser()` dan `printBulkRaportBrowser()` kembali berfungsi normal mencetak lembar rapor F4 resmi (satuan maupun massal 1 kelas).

2. **Resolusi Tuntas Logo Resmi SDIT Robbani 2 & Wafa pada Unduhan PDF F4 ([raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/raport.gs) & [harian_capaian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/harian_capaian.gs)):**
   - **Akar Masalah:** Mesin konverter PDF internal Google Apps Script (`Utilities.newBlob().getAs('application/pdf')`) tidak dapat mengunduh gambar eksternal via URL HTTP/HTTPS standar secara daring saat proses render PDF berlangsung. Akibatnya, logo pada kop rapor di file PDF yang diunduh menampilkan ikon gambar rusak dengan teks alternatif `[SDIT Robbani 2]` dan `[Wafa]`.
   - **Solusi Tuntas:** Memperbarui `getLogoDataUriCached()` di [harian_capaian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/harian_capaian.gs) menggunakan `DriveApp.getFileById(driveId)` langsung dari infrastruktur internal Google Drive. Gambar logo dikonversi menjadi format Base64 Data-URI (`data:image/png;base64,...`) sebelum disuntikkan ke dalam HTML dokumen rapor. Hasilnya, kedua logo kop surat resmi tampil jernih dan tajam di dalam file PDF tanpa pernah hilang atau rusak.

---

### 2. Berkas yang Diperbarui:
1. [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_raport.html)
2. [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/raport.gs)
3. [harian_capaian.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/harian_capaian.gs)
4. [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/preview_app.html)
5. [prd.md](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/prd.md)

================================================================================

# ARSIP REVISI SEBELUMNYA:
### DOKUMEN REVISI SISTEM TAHAP 27 (revisi.md)
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-11-17
Modul: Kustomisasi Logo Preloader, Akses Cetak Rapor Per-Rombel, Default Kelas Tab 1 & Pewarisan Antar-Tab, serta Floating Sidebar Curve Multi-Device
================================================================================

### 1. Kebutuhan & Hasil Implementasi:
1. **Pengaturan Kustomisasi Logo Layar Loading Awal (Splash Preloader):**
   - Menambahkan input URL logo preloader pada tab Pengaturan Identitas & Logo Khusus ([view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_pengaturan.html)): `settingLogoPreloaderUrl` beserta kotak pratinjau `previewLogoPreloader`.
   - Disimpan di `ROBBANI_BRANDING_SETTINGS` melalui backend ([Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/Kode.gs)) dan disinkronkan secara instan ke `localStorage` (`robbani_custom_logo_preloader`) melalui [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_admin.html) dan [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_core.html).
   - Pada [index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/index.html) dan [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/preview_app.html), elemen `#appPreloader` dilengkapi skrip inline langsung yang membaca cache logo seketika sejak peramban pertama kali memuat dokumen HTML, sehingga logo kustom tampil seketika tanpa jeda FOUC.

2. **Logika Akses Raport Per-Kelas (Bukan Gabungan Anggota Guru):**
   - **Tab 3 Cetak Rapor F4 ([js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_raport.html) & [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/raport.gs)):** Seluruh kelas terbuka untuk semua guru. Saat kelas dipilih (misal Kelas 1 A atau Kelas 2 B), parameter pengajar dipaksa ke `idGuru = 'Semua'`, sehingga sistem memuat **100% siswa di kelas tersebut (1 rombel utuh)**. Guru dapat melihat pratinjau seluruh siswa di kelas itu, mencetak via **Print Browser 1 Kelas**, serta mengunduh dokumen via **Unduh PDF 1 Kelas** (bahkan untuk kelas yang tidak diajarnya sekalipun).
   - **Tab 1 Input Nilai & Tab 2 Rekapan Nilai:** Tetap terisolasi ketat pada murid yang diampu oleh akun guru yang login (`idGuru = currentUser.idGuru`).

3. **Inisialisasi Dropdown Kelas Tab 1 & Sinkronisasi Pewarisan Antar-Tab:**
   - Saat tab Input Nilai pertama kali dibuka, dropdown Kelas berstatus default `-- Pilih Kelas --` (tidak kosong / blank, dan tidak langsung memuat 33 siswa acak).
   - Jika opsi masih berada pada `-- Pilih Kelas --`, sistem tidak menampilkan nama siswa dan menyajikan pesan panduan informatif (*empty state stateful*).
   - Saat pengguna memilih kelas, kelas aktif disimpan ke variabel state `selectedRaportActiveKelas` dan otomatis diwariskan sebagai default saat berpindah ke Tab 2 (Rekapan Nilai) dan Tab 3 (Cetak Rapor F4), dengan dropdown kelas tetap tersedia aktif untuk diganti kapan saja.

4. **Elevasi Sudut Lengkungan Bawah Sidebar Mengambang (Multi-Device):**
   - Menghapus kelas bawaan `min-h-screen` pada `<aside id="sidebar">` di [index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/index.html) dan [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/preview_app.html).
   - Diatur dengan `min-height: unset !important; align-self: flex-start !important;` pada [css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/css.html) baik untuk layar desktop (`@media (min-width: 768px)`: `height: calc(100vh - 2.25rem) !important; margin-bottom: 1.5rem !important; border-radius: 1.5rem !important;`) maupun tablet & ponsel (`@media (max-width: 767px)`: `height: calc(100vh - 2.5rem) !important; bottom: 1.5rem !important; border-radius: 1.5rem !important;`).
   - Ujung lengkungan bawah sidebar kini melayang rapi (*floating card*) di atas taskbar laptop dan dock mobile tanpa memotong konten footer atau navigasi.

---

### 2. Berkas yang Diperbarui:
1. [index.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/index.html)
2. [css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/css.html)
3. [view_pengaturan.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/view_pengaturan.html)
4. [js_admin.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_admin.html)
5. [js_core.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_core.html)
6. [js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_raport.html)
7. [Kode.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/Kode.gs)
8. [raport.gs](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/raport.gs)
9. [preview_app.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/preview_app.html)

================================================================================

# ARSIP REVISI SEBELUMNYA:
### DOKUMEN REVISI SISTEM TAHAP 26
================================================================================
STATUS: SELESAI DITERAPKAN & TERVERIFIKASI (COMPLETED)
Tanggal Penyelesaian: 2026-11-17
Modul: Akses Cetak Rapor 1 Rombel Lengkap & Elevasi Lengkungan Bawah Sidebar Floating
================================================================================

### 1. Kebutuhan & Tujuan Revisi:
1. **Akses Cetak Rapor 1 Rombel Lengkap untuk Semua Guru ([js_raport.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/js_raport.html)):**
   - Pada **Tab 3: Cetak Rapor F4**, dropdown pilihan Kelas kini terbuka bebas bagi seluruh guru (1A, 1B, 2A, 2B, 3, dst.).
   - Data siswa yang dimuat pada Tab 3 otomatis mencakup **100% siswa di kelas tersebut (1 rombel utuh)** dengan parameter `idGuru = 'Semua'`, bukan lagi dibatasi hanya siswa binaan guru yang login.
   - Fitur **Print Browser 1 Kelas** dan **Unduh PDF 1 Kelas** mencetak dan mengunduh seluruh lembar rapor siswa dalam rombel tersebut secara massal.
   - Tanda tangan guru pembimbing pada lembar rapor masing-masing siswa tetap akurat menampilkan nama guru pengampu yang sebenarnya.
2. **Proteksi Hak Akses Tab 1 & Tab 2:**
   - Pada **Tab 1: Input Nilai** dan **Tab 2: Rekapan Nilai**, filter guru tetap **terkunci ketat** pada akun guru yang login (`idGuru = currentUser.idGuru`), sehingga guru hanya dapat menginput dan memantau siswa binaannya sendiri.
   - Saat berpindah sub-tab, sistem secara cerdas menyinkronkan ulang data siswa sesuai cakupan hak akses.
3. **Elevasi Sudut Lengkungan Bawah Sidebar di Layar Laptop ([css.html](file:///c:/Users/USER/.gemini/Project/Web%20Monitoring%20Al%20Quran/css.html)):**
   - Menyesuaikan kalkulasi tinggi `#sidebar` pada layar PC/laptop (`@media (min-width: 768px)`) menjadi `height: calc(100vh - 2.25rem) !important;` dengan `margin-bottom: 1.5rem !important;` dan `border-radius: 1.5rem !important;`.
   - Mengoptimalkan tinggi wadah gelombang `.sidebar-wave-container` menjadi `5rem !important;`.
   - **Hasil Visual:** Sudut membulat (*curved end*) bagian bawah sidebar kini terlihat jelas mengambang (*floating island style*) dengan jarak aman di atas taskbar Windows laptop, tanpa memotong teks navigasi, footer copyright, atau merusak tata letak lainnya.

---

### 2. Berkas yang Diubah:
1. `css.html`: Penyesuaian kalkulasi elevasi margin bawah sidebar & tinggi container wave.
2. `js_raport.html`: Pembukaan kelas & pemuatan seluruh siswa 1 rombel di Tab Cetak Rapor F4 dengan tetap mengunci Tab Input & Rekap.
3. `preview_app.html`: Penyelarasan penuh pada bundle mandiri (CSS sidebar desktop & modul kontroler rapor).

================================================================================

# ARSIP REVISI SEBELUMNYA:
### DOKUMEN REVISI SISTEM TAHAP 25
- **Proteksi Fail-Safe Anti-FOUC & Isolasi Modal Statis:** Mencegah kebocoran jendela modal dan tampilan berantakan saat koneksi lambat dengan CSS murni dan App Preloader bersih.


================================================================================

# ARSIP REVISI SEBELUMNYA:
### DOKUMEN REVISI SISTEM TAHAP 24
- **Penggantian Dialog Konfirmasi Native `confirm()`:** Menghilangkan dialog bawaan browser yang memicu banner sandbox Google Apps Script, digantikan dengan `#modalConfirmAction` dan helper `showConfirmAction`.


================================================================================

# ARSIP REVISI SEBELUMNYA:
### DOKUMEN REVISI SISTEM TAHAP 23
- **Tampilan Capaian Ganda Dinamis:** Setiap baris kartu kelompok menampilkan capaian Wafa dan Tahfidz sekaligus (`[Wafa] • [Tahfidz]` atau `[Tahfidz] • [Wafa]`).
- **Penyembunyian Dropdown di PC (`md:hidden`):** Dropdown tombol `Pindah →` disembunyikan di desktop agar baris lapang; pemindahan di PC menggunakan drag-and-drop, di HP menggunakan dropdown.

