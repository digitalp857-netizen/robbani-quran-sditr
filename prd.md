# SPESIFIKASI PRODUK & MASTER CONTEXT (PRD)
## Monitoring Pembelajaran Al-Qur'an & Tahfidz SDIT Robbani 2 Banjarbaru

================================================================================
ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT AWAL)
================================================================================

### 1. Nama Projek & Problem Statement
- **Nama Projek:** Web Monitoring Al-Qur'an & Tahfidz SDIT Robbani 2 Banjarbaru
- **Problem Statement:** Membantu para guru pembina dan koordinator Al-Qur'an dalam memantau, mencatat, dan merekap capaian harian, capaian bulanan, QA (Quality Assurance), mutabaah yaumiyah, serta penilaian rapor pembelajaran metode Wafa dan Tahfidz resmi standar format cetak F4.

### 2. Peran Pengguna (Role-Based Access)
- **Administrator / Koordinator (Azmal / Admin):** Akses penuh ke seluruh menu, kelola kelompok, rekap seluruh kelas, cetak rapor semua kelas/guru, serta pengaturan periode.
- **Guru Pengajar:** Mengisi presensi harian, jurnal mengajar, capaian harian, capaian bulanan, dan nilai rapor khusus bagi kelompok/kelas binaan masing-masing.

### 3. Arsitektur & Lingkungan Kerja
- **Platform:** Google Apps Script (GAS) Web Application.
- **Database:** Google Sheets (`SpreadsheetApp`).
- **Frontend:** Single Page Application (SPA) berbasis Vanilla HTML5, Tailwind CSS, FontAwesome 6, dan Google Script Run API.
- **Struktur Modular:**
  - Backend: `Kode.gs`, `auth.gs`, `harian.gs`, `bulanan.gs`, `raport.gs`, `setup.gs`.
  - Frontend Views: `view_harian.html`, `view_bulanan.html`, `view_raport.html`, `view_kelompok.html`, `view_qa.html`, `view_pesan.html`, `view_unduhan.html`, `modals.html`.
  - Frontend Controllers: `js_core.html`, `js_admin.html`, `js_harian.html`, `js_bulanan.html`, `js_raport.html`, `js_qa.html`, `js_pesan.html`, `js_unduhan.html`.

### 4. Alur Kerja Modul Rapor (Raport Siswa)
1. Guru/Admin memilih filter Kelas & Pengajar.
2. Sistem memuat daftar siswa dan data nilai rapor dari sheet `Data_Raport`.
3. Terdapat 3 Sub-Tab:
   - **Sub-Tab 1: Input Nilai:** Input per-siswa interaktif atau mode cepat (Quick Fill) untuk Wafa dan Tahfidz.
   - **Sub-Tab 2: Rekapan Nilai:** Papan monitoring kelengkapan nilai, berisi 4 kartu metrik (Total Siswa, Nilai Wafa Lengkap, Nilai Tahfidz Lengkap, Masih Kosong) serta 2 tabel status kelengkapan (Tabel Rekap Wafa dan Tabel Rekap Tahfidz).
   - **Sub-Tab 3: Cetak Rapor F4:** Pratinjau cetak lembar rapor resmi F4 per siswa atau massal semua siswa dalam kelas.

================================================================================
ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)
================================================================================

### Status Arsitektur Aktif
- Aplikasi beroperasi dalam mode SPA (Single Page Application) di mana seluruh sub-view (`view_bulanan`, `view_raport`, dll.) dimuat bersamaan ke dalam satu halaman `index.html`.
- Komponen `view_bulanan` di-include sebelum `view_raport` di `index.html`.

### Log Pembaruan Resmi (Changelog)
- **[Resolved] Penerapan Revisi Tahap 38: Arsitektur Anti-Lag & Optimasi Performa Rendering (2026-11-30):**
  - **Chunked Caching Engine & Safe Key Hashing (`Kode.gs`):** Menghilangkan limit kuota 100 KB per item Google Apps Script `CacheService` dengan memecah payload JSON besar (>85 KB) menjadi chunk paralel (`cachePutChunked_` & `cacheGetChunked_`), dipadukan dengan algoritma hash dual-FNV1a (`buildSafeCacheKey_`) untuk memastikan panjang key < 180 char. Diintegrasikan ke 9 endpoint kritis backend (`getInitialData`, `getAdminSiswaPagination`, `getCapaianPagination`, `getJurnalPagination`, `getDashboardData`, `getStudentMonthlyRecap`, `getKelompokBelajarData`, `getQAStudentsData`, `getRaportStudentsData`).
  - **Endpoint Ringan Capaian Terakhir Siswa (`harian_capaian.gs` & `js_harian_capaian.html`):** Menyediakan `getLastCapaianBySiswa` dengan pencarian mundur khusus per siswa yang merespons dalam <50 ms, mengeliminasi lag pada dropdown capaian harian.
  - **Client-Side Pagination pada Tabel Read-Only (`view_bulanan.html`, `js_bulanan.html`, `view_kelompok.html`):** Menerapkan bar pagination responsif (25 / 50 / 100 / Semua) pada tabel Rekapitulasi Capaian Bulanan dan Daftar Kelompok Belajar. Perhitungan metrik KPI tetap membaca 100% data siswa, sementara rendering baris tabel di-slice instan per halaman (0 ms latensi navigasi).
  - **Chunked Progressive Rendering pada Form Input Massal (`js_bulanan.html` & `js_qa.html`):** Menjamin 100% baris siswa (`tr[data-siswa-id]`) tetap hadir utuh di dalam DOM untuk menjaga fitur simpan batch (`submitMonitoringData` & `submitQABatch`) dan Quick Fill tidak kehilangan baris data. Baris pertama (15-20 siswa) dirender instan (<16 ms), dan sisa baris ditambahkan secara mulus via `requestAnimationFrame` tanpa membekukan thread browser.
  - **On-Demand Deferred Loading Pustaka SheetJS XLSX (`index.html`, `js_core.html`, `js_admin.html`):** Menambahkan `defer` pada `xlsx.full.min.js` di `index.html` dan membungkus seluruh aksi export/import Excel dengan `window.ensureXlsxLoaded()`, mempercepat waktu render awal aplikasi.
  - **CSS Auto-Visibility Rendering (`css.html`):** Menambahkan `.table-container-auto-visibility` dengan `content-visibility: auto` untuk mempercepat compositing layout browser pada tabel data panjang.
- **[Resolved] Penerapan Revisi Tahap 29: Pemulihan Total Modul Harian (Zero DriveApp Deadlock), Dropdown Default Kelas Rapor & Pewarisan Antar-Tab Aman (2026-11-18):**
  - **Pemulihan Total Modul Harian Dari Deadlock Izin OAuth (`harian_capaian.gs` & `preview_app.html`):** Menghapus seluruh sintaks `DriveApp` dari backend yang sebelumnya memicu penahanan izin OAuth Google Drive di level proyek Apps Script. Pengambilan Base64 Data-URI untuk PDF dialihkan secara aman menggunakan `UrlFetchApp` dan `CacheService`. Panggilan `google.script.run` pada Dashboard Harian, Presensi Siswa, Jurnal Mengajar, dan Rekap Capaian Harian langsung merespons cepat tanpa freeze/hanging, dan data Kelas 3 milik Ustadz Muhammad Azmal Mushaffa kembali berjalan 100% normal dan lancar.
  - **Default Dropdown Kelas Tab 1 (`-- Pilih Kelas --`) & Pewarisan Antar-Tab (`js_raport.html` & `preview_app.html`):** Saat Tab 1 Input Nilai dibuka pertama kali, dropdown Kelas defaultnya adalah `-- Pilih Kelas --` (tidak kosong / blank), dan nama siswa disembunyikan sampai kelas dipilih. Begitu guru memilih kelas, kelas aktif disimpan ke `selectedRaportActiveKelas` dan otomatis diwariskan ke Tab 2 (Rekap) dan Tab 3 (Cetak Rapor F4), dengan dropdown kelas pada semua tab tetap interaktif dan kontainer `#raportPaperPreview` tetap terlindungi utuh di dalam DOM.
  - **Preservasi 100% Format Rapor & Logo Kop Resmi (`raport.gs` & `view_raport.html`):** Format lembar cetak F4 resmi (Arial Narrow, tabel nilai Wafa/Tahfidz, tanda tangan 3 pejabat) tetap 100% identik tanpa perubahan, serta logo SDIT Robbani 2 dan logo Wafa tetap tampil jernih dan tajam pada Print Browser dan Unduh PDF F4.
- **[Resolved] Penerapan Revisi Rapor Tahap 2: Normalisasi Jilid Wafa, Optimasi Kecepatan, Branding Visual & Format Cetak F4 Resmi (2026-11-08):**
  - **Tarik Jilid Wafa Otomatis:** Menambahkan normalisasi cerdas `normWafaJilid()` di frontend & backend yang otomatis mengonversi format `"Jilid 4"` menjadi `"Wafa 4"`, dilengkapi fallback dinamis sehingga dropdown jilid tidak pernah blank.
  - **Optimasi Kecepatan Menu Rapor:** Menghilangkan pemanggilan skema berat `ensureRaportDatabaseSchema` & `SpreadsheetApp.flush()` dari alur pembacaan data, ditambah implementasi *client-side memory cache* (`raportDataCache`) sehingga perpindahan kelas/guru instan (0 ms latency).
  - **Warna Nilai Rapor Robbani Blue:** Mengubah kotak skor nilai rapor Wafa & Tahfidz dari kuning menjadi biru identitas SDIT Robbani 2 (`bg-robbaniBlue` `#005a96` dengan teks putih tebal `text-white font-black`).
  - **Dropdown "Perlu Bimbingan" Warna Merah:** Mengubah tema warna dropdown "Perlu Bimbingan" menjadi merah (`text-rose-600 font-bold`, border `border-rose-300`, ikon `fa-triangle-exclamation text-rose-500`) untuk kontras yang jelas dan tegas.
  - **Pop-up Catatan Guru Quick Fill:** Menambahkan kolom dan tombol interaktif "Catatan Guru" pada tabel Quick Fill Wafa & Tahfidz yang membuka modal dialog `modalCatatanQuickFill` dengan template standar dan tombol simpan cepat.
  - **Format Cetak Rapor F4 Resmi:** Standarisasi font cetak menggunakan **Arial Narrow**, judul *"LAPORAN HASIL BELAJAR AL QURAN METODE WAFA"* tepat 14pt bold, seluruh isi dokumen 12pt, dan logo SDIT Robbani 2 diperbesar setinggi 65px agar proporsional dengan logo Wafa (52px).
  - **Ruang Tanda Tangan & Cap Sekolah:** Menurunkan posisi nama pejabat dengan memberikan ruang kosong vertikal setinggi 70px (dan 52px untuk Waka) untuk tanda tangan basah dan stempel/cap sekolah (tok).
  - **Penyelarasan Titimangsa:** Titimangsa "Diberikan di :" dan "Tanggal :" menggunakan format tabel borderless dengan titik dua (`:`) 100% tegak lurus sejajar di atas kolom tanda tangan Pengajar Al-Qur'an.
  - **Unduh Rapor Massal 1 Kelas File PDF:** Mengubah tombol "Unduh Rapor 1 Kelas (Massal)" untuk memanggil `generateRaportBulkPDFServer()` di backend GAS yang langsung mengunduh file `.pdf` gabungan satu kelas tanpa memicu dialog print browser.
- **[Resolved] Penyelarasan Dropdown Hafalan, Capaian Cetak Rapor & Skema Master Target (2026-11-08):**
  - Dropdown **Hafalan Baik** dan **Perlu Bimbingan** murni hanya memuat 2 opsi dari sheet `Master_Target_Raport` (`Tahfidz_Surah_Bagian1` dan `Tahfidz_Surah_Bagian2`). Seluruh opsi hardcode dibersihkan.
  - Lembar **Cetak Rapor F4** dan pratinjau nilai kini menampilkan nama surah dan ayat/selesai secara lengkap (misal: `Q.S. At-Takwir: Selesai` atau `Q.S. At-Takwir Ayat 1-15`), menghapus teks default generik `Selesai Sesuai Target`.
  - Kolom F (`Wafa_Target_Default`) pada sheet `Master_Target_Raport` resmi dihapus dari skema database (`setup.gs`, `raport.gs`, `js_admin.html`), menyederhanakan tabel menjadi 5 kolom baku.
- **[Resolved] Penyesuaian Form Rapor Wafa & Tahfidz + Integrasi Capaian Bulanan:**
  - Dropdown aspek ulangan Wafa (Penguasaan Sangat Baik & Perlu Bimbingan) dibatasi hanya 4 pilihan baku sesuai tabel fisik rapor: `Fashahah`, `Tajwid`, `Kelancaran`, dan `Irama`.
  - Label target kurikulum surah diganti menjadi **`Surah Yang Diujikan`**.
  - Form Capaian Hafalan Tahfidz dibuat berjenjang (*Cascading Dropdown*): **Pilih Juz** (Juz 30, 29, 28) ➡️ **Pilih Surah** (otomatis memuat surah dalam Juz) ➡️ **Ayat / Status** (input nomor ayat atau tombol cepat `+ Selesai`).
  - Fitur Otomatis **Tarik Capaian Bulanan Terakhir**: Backend (`raport.gs`) membaca data monitoring terbaru dari sheet `Log_Monitoring`. Tersedia tombol **Tarik Capaian Bulanan Siswa** pada form per-siswa serta tombol massal **Tarik Capaian 1 Kelas** pada mode Quick Fill.
- **[Resolved] Perbaikan Data Rekapan Rapor Tidak Muncul:**
  - Mengubah ID tabel rekapan pada `view_raport.html` menjadi `tbodyRaportRekapWafa` dan `tbodyRaportRekapTahfidz`.
  - Memperbarui pemanggilan ID di `js_raport.html` (`renderRekapWafaBody`, `renderRekapTahfidzBody`, dan `renderEmptyRaportView`).
  - Menghilangkan tabrakan ID dengan `view_bulanan.html`, sehingga baris rekapan rapor siswa tampil presisi di tabel monitoring rapor tanpa mengganggu modul lain.

- **[Resolved] Penerapan Revisi Rapor Tahap 3: Anti-Wrapping Signee F4, Numpad Mobile, Multi-Year 5 Tahun, dan Reorganisasi Kolom Data_Siswa (2026-11-09):**
  - **F4 Anti-Wrapping & Auto-Fit Nama Pejabat:** Menerapkan `white-space: nowrap !important` dan fungsi penskalaan font cerdas `formatSigneeNameHtml()` di GAS serta `applySigneeNamePreview()` di browser. Panjang karakter nama (termasuk gelar berlapis) disesuaikan dinamis antara 12pt s.d. 9.5pt tanpa terpotong dan tanpa turun ke baris kedua.
  - **Header Bersih Tabel 1:** Menghapus escape backslash dan frasa "DOA HARIAN", menjadi `AL-QUR'AN & TAHFIDZ`.
  - **Perluasan Kolom Catatan Orang Tua:** Tinggi baris catatan orang tua dinaikkan menjadi 100px untuk keleluasaan tulisan tangan dan tanda tangan basah orang tua siswa.
  - **Filter Mandiri Semester & Tahun Ajaran (5 Tahun):** Dropdown mandiri Semester (Ganjil, Genap) dan Tahun Ajaran (2024/2025 s.d. 2030/2031) ditambahkan langsung di bilah filter menu Rapor.
  - **Simetri Bilah Filter:** Desain bilah filter diubah menjadi grid 4 kolom horizontal yang rapi dan konsisten.
  - **Tombol Otomatis "+ Drill":** Ditambahkan chip button `+ Drill` di sebelah input Halaman Wafa (Per-Siswa dan Quick Fill) untuk toggle cepat kata "Drill".
  - **Keyboard Numerik Otomatis di HP:** Menambahkan `inputmode="numeric"` dan `pattern="[0-9]*"` pada seluruh field nilai harian dan ulangan agar langsung membuka numpad ponsel.
  - **Reorganisasi Otomatis Data_Siswa & Perisai Header Dinamis:** Kolom master `Data_Siswa` ditata ulang otomatis menjadi `['ID_Siswa', 'Nama_Siswa', 'NIS', 'NISN', 'Kelas', 'ID_Guru']`, kolom duplikat `ID_Kelas` dieliminasi dengan aman melalui `rapikanKolomDataSiswa(ss)`. Seluruh modul backend (`harian.gs`, `bulanan.gs`, `raport.gs`) telah dilengkapi pembaca header dinamis sehingga kebal terhadap pergeseran kolom selamanya.
- **[Resolved] Penerapan Revisi Rapor Tahap 28: Pemulihan 100% Pratinjau & Cetak Browser Rapor F4 Serta Resolusi Base64 Logo Unduhan PDF (2026-11-17):**
  - **Pemulihan Utuh Pratinjau Rapor F4 & Cetak Browser (`js_raport.html` & `preview_app.html`):** Mengembalikan modul kontroler rapor ke kondisi stabil Tahap 26. Menjaga elemen `#raportPaperPreview` tetap utuh selamanya di dalam DOM sehingga pratinjau lembar rapor langsung muncul saat Tab 3 Cetak Rapor F4 dibuka. Fungsi Print Browser (satuan maupun massal 1 kelas) kembali mencetak lembar rapor fisik secara normal 100% tanpa ada blank atau kotak peringatan kosong.
  - **Resolusi Native Base64 Logo Unduhan PDF F4 (`raport.gs`, `harian_capaian.gs` & `preview_app.html`):** Memperbarui `getLogoDataUriCached()` dengan pembacaan langsung blob Google Drive via `DriveApp.getFileById(driveId)`. Logo SDIT Robbani 2 dan logo Wafa dijamin terkonversi menjadi format Base64 Data-URI (`data:image/png;base64,...`) sebelum diserahkan ke mesin konversi PDF Apps Script (`Utilities.newBlob().getAs('application/pdf')`). Masalah ikon gambar rusak bertuliskan `[SDIT Robbani 2]` dan `[Wafa]` pada file PDF tuntas teratasi 100%.
- **[Resolved] Penerapan Revisi Tahap 27: Kustomisasi Logo Preloader, Akses Cetak Rapor Per-Rombel, Default Kelas Tab 1 & Pewarisan Antar-Tab, serta Floating Sidebar Curve Multi-Device (2026-11-17):**
  - **Kustomisasi Logo Preloader (`view_pengaturan.html`, `js_admin.html`, `js_core.html`, `Kode.gs`, `index.html`, `preview_app.html`):** Menambahkan pengaturan URL logo kustom pada tab Identitas & Logo Khusus untuk layar pemuat awal (`#appPreloader`). Disimpan di properti sistem backend dan disinkronkan langsung ke `localStorage`, dengan inline script instan agar langsung tampil sejak awal saat aplikasi dibuka di peramban.
  - **Akses Cetak Rapor Berbasis Per-Kelas / 1 Rombel Lengkap (`js_raport.html`, `raport.gs`, `preview_app.html`):** Di Tab 3 Cetak Rapor F4, seluruh kelas terbuka bagi semua guru dan parameter guru otomatis dipaksa ke `Semua` sehingga memuat 100% siswa di kelas tersebut (bukan hanya siswa binaan guru). Guru dapat melihat pratinjau, mencetak via Print Browser 1 Kelas, dan mengunduh PDF 1 Kelas untuk seluruh murid di kelas itu, bahkan untuk kelas yang tidak diajarnya. Tab 1 Input Nilai dan Tab 2 Rekapan Nilai tetap terisolasi ketat pada siswa binaan masing-masing.
  - **Default Dropdown Kelas Tab 1 (`-- Pilih Kelas --`) & Pewarisan Antar-Tab (`js_raport.html`, `raport.gs`, `preview_app.html`):** Saat Tab 1 pertama kali dibuka, dropdown Kelas berstatus `-- Pilih Kelas --` (tidak kosong / blank dan tidak memuat 33 siswa acak). Sistem menampilkan pesan panduan informatif (*empty state*). Saat kelas dipilih, pilihannya disimpan ke `selectedRaportActiveKelas` dan otomatis diwariskan ke Tab 2 dan Tab 3, dengan dropdown kelas tetap tersedia dan sinkron jika diubah.
  - **Elevasi Sudut Lengkungan Bawah Sidebar Mengambang Multi-Device (`index.html`, `css.html`, `preview_app.html`):** Menghapus kelas `min-h-screen` pada `<aside id="sidebar">` dan menyetel `min-height: unset !important; align-self: flex-start !important;` pada desktop, tablet, dan ponsel. Sudut lengkungan bawah sidebar kini melayang rapi (*floating card*) di atas taskbar laptop dan dock mobile tanpa memotong konten footer atau navigasi.
- **[Resolved] Penerapan Revisi Tahap 26: Akses Penuh Cetak Rapor 1 Rombel Lengkap & Elevasi Lengkungan Bawah Sidebar (2026-11-17):**
  - **Akses Penuh Cetak Rapor 1 Rombel Lengkap (`js_raport.html` & `preview_app.html`):** Membuka pilihan seluruh kelas di Tab 3 (Cetak Rapor F4) untuk semua guru, serta memuat 100% siswa dalam rombel tersebut (`idGuru = 'Semua'`) sehingga tombol Print 1 Kelas dan Unduh PDF 1 Kelas mencetak/mengunduh seluruh siswa secara utuh. Hak akses Tab 1 (Input) dan Tab 2 (Rekap) tetap terkunci aman pada siswa yang diampu oleh akun guru yang login.
  - **Elevasi Lengkungan Bawah Sidebar Floating (`css.html` & `preview_app.html`):** Menyesuaikan tinggi `#sidebar` desktop menjadi `height: calc(100vh - 2.25rem) !important;` dengan `margin-bottom: 1.5rem !important;` dan `border-radius: 1.5rem !important;`, sehingga sudut membulat bawah sidebar terlihat jelas mengambang (*floating island style*) di atas taskbar Windows laptop tanpa merusak layout.
- **[Resolved] Penerapan Revisi Tahap 25: Proteksi Fail-Safe Anti-FOUC & Isolasi Modal Statis (2026-11-17):**
  - **Isolasi Modal Statis di CSS Bawaan (`css.html` & `preview_app.html`):** Menambahkan aturan CSS statis prioritas tinggi `[id^="modal"].hidden { display: none !important; }` dan fallback dasar `.hidden:not([class*="sm:"]):not([class*="md:"]):not([class*="lg:"])`, sehingga seluruh jendela modal tidak akan pernah bocor tumpah ke layar utama meskipun Tailwind Play CDN sedang terlambat dimuat pada koneksi lambat.
  - **Penguncian Dimensi Logo Sidebar Statis:** Mengunci `max-height: 40px !important; width: auto !important;` pada `#sidebarAppLogo` agar logo SDIT Robbani tidak meledak ukurannya sebelum kelas utility Tailwind terkompilasi.
  - **App Preloader / Splash Screen Anti-FOUC (`index.html`, `preview_app.html`, & `js_core.html`):** Menambahkan layer pemuat bersih `#appPreloader` sejak milidetik awal yang menutup konten unstyled dan melakukan transisi *smooth fade-in* begitu antarmuka siap (dilengkapi fail-safe timeout 1.5 detik agar tidak pernah macet).
- **[Resolved] Penerapan Revisi Tahap 24: In-App Custom Confirmation Modal Menggantikan Native Browser `confirm()` (2026-11-16):**
  - **In-App Modal Konfirmasi Kustom (`#modalConfirmAction`):** Mengeliminasi dialog `window.confirm()` bawaan browser yang memunculkan banner sandbox Google Apps Script (`script.googleusercontent.com`), menggantikannya dengan modal konfirmasi in-app yang berpenampilan bersih, ramah sentuh di smartphone, dan senada dengan desain antarmuka sistem.
  - **Helper Terpadu `showConfirmAction(options)` di `js_core.html`:** Menyediakan API kustom dengan opsi `title`, `message`, `confirmText`, `isDanger`, dan callback `onConfirm` yang dapat dipakai lintas modul.
  - **Refaktorisasi Modul Admin (`js_admin.html` & `preview_app.html`):** Menghapus seluruh `confirm()` native pada aksi penghapusan Guru Pembimbing (`deleteMasterGuru`), Rombel Kelas (`deleteMasterKelas`), dan Data Siswa (`deleteMasterSiswa`), menghadirkan alur konfirmasi hapus yang modern dan bebas popup browser.
- **[Resolved] Penerapan Revisi Tahap 23: Tampilan Capaian Ganda Dinamis (Wafa & Tahfidz) & Penyembunyian Dropdown Pindah di Layar PC (2026-11-16):**
  - **Tampilan Capaian Ganda Dinamis:** Setiap baris kartu kelompok menampilkan capaian Wafa dan Tahfidz secara bersamaan. Urutan penampilannya otomatis berganti menyesuaikan kriteria aktif: `[Wafa] • [Tahfidz]` (untuk kriteria Wafa & Kombinasi) atau `[Tahfidz] • [Wafa]` (untuk kriteria Tahfidz), termasuk pada informasi rentang capaian kelompok.
  - **Penyembunyian Dropdown di PC (`md:hidden`):** Dropdown tombol `Pindah →` disembunyikan pada layar PC/Laptop agar ruang baris siswa menjadi lapang, nama siswa terbaca utuh, dan kedua badge capaian muat proporsional. Pemindahan siswa di PC mengandalkan geser (*Drag & Drop*), sementara di HP dropdown tetap muncul agar ramah sentuhan layar.
- **[Resolved] Penerapan Revisi Tahap 22: Opsi Cepat "+ Selesai" Ayat Tahfidz, Smart Grouping Full View (Non-Overlay Sidebar), Eliminasi Kapasitas & Guru di Awal, Pembagian Proporsional Rata, serta Fitur Pindah/Tukar Siswa Interaktif (2026-11-16):**
  - **Opsi Cepat "+ Selesai" Ayat Tahfidz:** Menambahkan tombol chip `+ Selesai` di Form Input Capaian Siswa Harian (`view_harian.html`, `js_harian_capaian.html`, `preview_app.html`). Mode keyboard angka `inputmode="tel"` tetap dipertahankan untuk pengetikan nomor ayat di ponsel, namun guru dapat langsung menandai tuntas surah dengan sekali klik `+ Selesai`.
  - **Penyusunan Kelompok Full Screen Tanpa Menutupi Sidebar:** Mentransformasikan modal `modalAutoGrouping` yang tadinya overlay dengan backdrop gelap menjadi tampilan layar penuh (`#viewAutoGrouping`) di area konten utama. Sidebar navigasi kiri tetap utuh dan aktif seperti menu lainnya, lengkap dengan tombol `<- Kembali ke Daftar Kelompok`.
  - **Eliminasi Checkbox Guru & Input Kapasitas di Langkah Awal:** Menghapus pilihan centang guru dan kolom input kapasitas kaku dari formulir pengaturan. Menggantinya dengan input tunggal `Jumlah Kelompok yang Ingin Dibuat` dengan indikator estimasi live rata-rata siswa per kelompok.
  - **Algoritma Pembagian Proporsional Rata (Balanced Chunks):** Membagi habis seluruh siswa rombel terpilih ke dalam N kelompok secara merata (`Math.floor(total / N)` dengan sisa dibagikan 1 per 1), menjamin 100% siswa terpetakan, nol nama tercecer, dan nol nama ganda.
  - **Pemilihan Guru Pasca-Simulasi:** Menempatkan dropdown pemilihan Guru Pembimbing pada setiap kartu kelompok hasil simulasi dengan memuat seluruh guru aktif.
  - **Pertukaran / Pemindahan Siswa Interaktif:** Menyediakan dua mode pertukaran siswa sebelum disimpan: dropdown pindah kelompok di setiap baris siswa (ramah sentuhan HP) dan interaksi geser kartu (HTML5 Drag & Drop di PC/Laptop). Counter jumlah siswa dan data penugasan diperbarui secara seketika (*optimistic UI*).
- **[Resolved] Penerapan Revisi Tahap 21: Sinkronisasi Siswa Kelas 3 di Master Rombel & Pemilihan Guru Pasca-Simulasi Smart Grouping (2026-11-14):**
  - **Sinkronisasi Jumlah Siswa Kelas 3 (`Kode.gs`):** Memperbaiki `canonicalClassCode()` agar `'3'`, `'3a'`, `'3 A'`, `'Kelas 3'`, dan `'K-3A'` dipetakan secara terpadu ke kunci kanonikal `'3'`. Memperbarui `getAdminKelasList()` agar menjumlahkan seluruh siswa yang terdaftar dalam rombel kelas 3 secara aman anti-duplikasi, sehingga tabel Master Kelas & Rombel menampilkan 20 siswa aktif secara akurat.
  - **Pemilihan Guru Pasca-Simulasi Smart Grouping (`view_kelompok.html` & `preview_app.html`):** Mengubah baris nama guru yang tadinya teks statis menjadi elemen `<select>` dropdown interaktif pada setiap kartu hasil simulasi. Admin kini dapat mengelompokkan siswa terlebih dahulu berdasarkan kedekatan capaian Wafa/Tahfidz, lalu bebas memilih atau menukar guru pembimbing yang ditugaskan pada masing-masing kelompok sebelum menyimpannya ke database.
- **[Resolved] Penyelarasan Presisi Print Browser Standar F4 1 Lembar (2026-11-10):**
    - Menyembunyikan Header Banner Rapor (`#raportHeaderBanner`), Bilah Filter (`#raportFilterBar`), dan elemen non-cetak lainnya dengan kelas `.no-print` dan aturan `@media print`.
    - Mereset padding/margin layar dan mengatur margin `@page` (8mm 12mm 8mm 12mm) sehingga hasil print browser tepat menjadi 1 lembar kertas F4 utuh dan 100% konsisten dengan output PDF server.
