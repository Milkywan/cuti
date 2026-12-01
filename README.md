# Timesheet & Leave Simulator Suite (v3.3.5 — Multi-Company PT KAN & PT BJL)

Aplikasi web modular berbasis browser (tanpa backend) untuk simulasi jadwal roster, cuti, hari travel, P.O.H, uang Lumpsum, kunci periode (history lock), 19 kode status kehadiran/cuti resmi, override multi-hari, ekspor Excel (`.xlsx`), dan cetak PDF A4 Landscape untuk dua entitas perusahaan:

1. **PT Baja Jaya Lestari (BJL)** — Roster Site `X56` / `X63` / `X70` (otomatis terkunci oleh **Grade**), pola kerja `13:1` / `6:1` / `2:1` (dengan **Tanggal Acuan Hari OFF Pertama** per karyawan), **19 Kode Status Resmi (`kode.xlsx`)** termasuk `SL`/`SL+CP` kontekstual, konversi Karantina `KL`/`KS` ke `CE` 50% tanpa batas 42 hari, reset `CM`, **COS (Cuti On Site)** di mess min. 1 hari dengan sisa CP diuangkan, **Cuti Percepatan** hingga `H-14` (tabel resmi pembagi `4` / `4,5` / `5` dengan pembulatan SOP BJL `≤ 0,5 → 0; > 0,5 → 1`), **Extend On-Site** reset `X1–X42` blok warna gelap (`X43+` merah gelap peringatan batas SOP) + total hari `X`, Tabungan Hak Cuti Ekstra (`earnedCE`) + stepper **Ambil CE** bebas periode, Hari Travel PP (`TRV 0`, `TRV 1` = 1+1 hr `TRV1`, `TRV 2` = 2+2 hr `TRV1`–`TRV2`), Bracket CT Masa Kerja (`12–15 hr`), Master Tarif Lumpsum 26 Kota + Input Mandiri Grade `P6`, `P7`, `M8`, `M9`, `Y`, `Z`, validasi SOP POH `BJL-H-SOP-HRGA-005T`, serta **Export Excel 5 Sheet**.
2. **PT Kalimantan Agro Nusantara (KAN)** — Fitur lengkap v2.0 dipertahankan 100% utuh: Roster `5:2`, Tabungan & Carry-Over `TC`, Profil P.O.H Ring 1/2/3, Kunci Periode, Durasi Fleksibel per Periode, Override Manual (`S`/`I`/`DL`/`A`/`OFF*`), Libur Nasional 2025–2027, dan Export Excel `.xlsx`.

## Ringkasan Pembaruan Modul BJL (v3.3.4 → v3.3.5)

1. **Kode `S` (SKD — Sakit dengan Keterangan Dokter) Tetap Terhitung di Dalam `X`:**
   - Karena posisi sakit terjadi saat sedang bekerja di site dan disahkan oleh dokter site, hari **`S` (`S1, S2...`)** tetap dihitung sebagai hari kerja di dalam total **`X`** (serta melanjutkan hitungan roster `X` berikutnya).
   - Sinkron otomatis di seluruh tampilan dan laporan: kolom total **`X`** bulanan & baris **`TOTAL`** 12 bulan, **Kartu KPI `Total Hari X (Site)`**, **Rincian Siklus/Periode**, **Header Cetak PDF**, dan **Export Excel (`.xlsx`)**.

## Ringkasan Pembaruan Modul BJL (v3.3.3 → v3.3.4)

1. **Penomoran `DL` Berlanjut & Dihitung Bekerja sebagai `X`:**
   - Penomoran `DL` (`DL1, DL2, DL3...`) kini terus berlanjut melewati `CP`, `CT`, `CE`, maupun `TRV` (contoh: `DL1–DL2` pada 8–9 Okt di tengah `CP`, lalu `CP4–CP14` & `CT1–CT2`, kemudian lanjut `DL3–DL11` pada 23–31 Okt). Hanya reset saat kembali masuk kerja reguler `X`/`OFF` atau terkena reset `CM`.
   - Seluruh hari Dinas Luar (`DL`) dihitung sudah bekerja sebagai `X` (termasuk `DL` yang dijalankan saat fase cuti/TRV terbawa ke hitungan `X` siklus berikutnya, sehingga setelah `TRV1–TRV2` pada 1–2 Nov, tanggal 3 Nov otomatis melanjutkan ke **`X12`**).
2. **Rekap Total `X` Bulanan & 1 Tahun Penuh Menyertakan Hari `OFF` Site:**
   - Kolom total `X` pada setiap baris bulan dan baris `TOTAL` 1 tahun penuh (serta KPI Card, ringkasan periode, dan Export Excel) kini menghitung **hari kerja + `DL` + hari `OFF` di site** sebagai bagian dari total lama berada di site.

## Ringkasan Pembaruan Modul BJL (v3.3.2 → v3.3.3)

1. **Dinas Luar (`DL`) di Tengah Cuti Periodik (`CP`) Menggeser `CP`:**
   - Jika `DL` diinput pada tanggal di tengah jadwal `CP`, jatah hari `CP` tidak hilang melainkan bergeser ke hari berikutnya (contoh: `CP1 CP2 DL1 DL2 CP3 CP4 ... CP14`), dengan badge indikator pada tabel ringkasan periode.
2. **Hari Travel (`TRV`) & Fase Cuti Dapat Diubah Manual:**
   - Slot `TRV Berangkat`, `TRV Kembali`, `COS`, `CE`, `CT`, serta slot non-`DL` di `CP` kini mendukung override manual (contoh: `CP14 TRV1` dapat diubah menjadi `CP14 DL1` atau `CP14 TT1`). Mekanisme `SL+CP` H-14 tetap terjaga.
3. **Penomoran Otomatis (`1, 2, dst.`) pada 18 Kode Status:**
   - Seluruh 18 kode (`S, IS, A, I, SL, IK, DL, C, CI, CE, T, TRV, R, KL, KS, PH, CM, TT`) kini otomatis diberi nomor urut ketika berurutan (`DL1, DL2`, `TT1, TT2`, `KL1, KL2`, `CM1, CM2`, dst.) dan reset ke `1` saat berganti kode. Hanya `OFF` yang tetap tanpa angka.
4. **Perbaikan Bug Rekap Jumlah `X` Saat Override 1 Siklus Blok:**
   - Memperluas horizon simulasi (`+730 hari`, maks 30 siklus), menghentikan siklus tak lengkap di luar horizon, mencegah `resetCount` terhitung ganda pada blok `CM`, serta menyinkronkan rekap `m.stats` & `totals` untuk override blok panjang agar hasil 100% identik antara input 1 blok sekaligus maupun input 1 per 1.

## Ringkasan Pembaruan Modul BJL (v3.3.1 → v3.3.2)

1. **Sinkronisasi Penuh 25 Kelompok Jabatan (`HARI KERJA X DAN PERCEPATAN.xlsx`):**
   - Menambahkan Grade **`P7`** dan **`M9`** ke daftar grade resmi, otomatis terkunci ke roster **`X56`** (56 hari kerja site, 14 hari CP, pembagi `4`), lengkap dengan slot **Input Mandiri Tarif Lumpsum** (`CUSTOM_P7` & `CUSTOM_M9`).
   - Rekap kunci roster 25 jabatan: **`X70`** (`S1–S3, P1–P2, M1–M2`), **`X63`** (`S4, P3–P4, M3–M4`), **`X56`** (`P5–P7, M5–M9, X1–X3, Y, Z`).
2. **Tabel & Rumus Pembulatan Resmi Percepatan Cuti (`1–14` Hari):**
   - Mengganti rumus potong CP percepatan dari pembulatan ke atas (`ceil`) menjadi **tabel resmi `earlyLeaveTable`** untuk pembagi `4` (`X56`), `4,5` (`X63`), dan `5` (`X70`) dengan fallback aturan SOP BJL: **pecahan `≤ 0,5` dibulatkan ke `0` (bawah) dan `> 0,5` dibulatkan ke `1` (atas)** (misal: `2÷4=0,50 → 0`, `6÷4=1,50 → 1`, `12÷5=2,40 → 2`, `14÷4=3,50 → 3`).
3. **Opsi Pembulatan Default `SOP BJL (≤0,5→0, >0,5→1)` pada Hak CE & Karantina `KL`/`KS`:**
   - Menambahkan opsi `sop_half_down` sebagai default baru pada dropdown **Pembulatan Hak Cuti Ekstra (CE)** sambil tetap menyediakan opsi `Standar (Round)`, `Ke Bawah (Floor)`, dan `Ke Atas (Ceil)`.
4. **Penomoran Berurutan Cuti (dari v3.3.1 dipertahankan):**
   - Sel matriks menampilkan penomoran eksplisit `CP1–CP14`, `COS1–COSn`, `CE1–CEn`, `CT1–CTn`, `TRV1–TRV2`, dan `SL1–SLn`.

## Ringkasan Pembaruan Modul BJL (v3.2 → v3.3)

1. **Integrasi Penuh 19 Kode Status Resmi (`kode.xlsx`):**
   - **X Lanjut:** `OFF` (Libur), `S` (Sakit di Site dengan surat dokter), `DL` (Dinas Luar) — hitungan roster `X` tetap berjalan.
   - **X Terhenti tapi Tidak Reset ke X1:** `IS` (Ijin Sakit tanpa surat — *dikoreksi dari v3.2*), `A` (Alpa), `I` (Izin), `IK` (Izin Khusus), `PH` (Proses Hukum), `TT` (Tidak Ada Transportasi), `R` (Rumahkan) — menahan hitungan `X` tanpa mereset ke `X1`.
   - **Reset ke Awal (`X1`):** `CM` (Cuti Mess / Cuti On Site manual) dan opsi `COS` per periode mereset hitungan ke `X1` pada hari aktif berikutnya.
   - **Kode Cuti & Travel Manual (Non-X):** `C` (Cuti), `CI` (Cuti Istimewa), `CE` (Cuti Extra), `T` (Cuti Tahunan), `TRV` (Travel).
2. **Aturan Kontekstual `SL` (Sakit di Luar Site — `SL1, SL2...`) & `SL+CP` (H-14):**
   - **Kasus 1 (`SL+CP` Syarat H-14):** Karyawan sakit rujukan keluar site saat sisa target ≤ 14 hari (misal Grade `M1` `X70` di hari `X58`, sisa 12 hari) langsung dipotong percepatan (`12 ÷ 5 = 2,4 → 2 hr`, CP efektif 12 hr) dan dicutikan (`CP`); sisa hari sakit setelah CP terakhir otomatis berlabel `SL1, SL2...` lalu saat masuk site reset ke `X1`. Jika belum memenuhi H-14, otomatis jatuh ke `SL` reguler dengan peringatan.
   - **Kasus 2 (`SL` Pasca-`CP`):** Karyawan sedang `CP` dan keesokan hari setelah `CP` terakhir berstatus `SL` → otomatis berlabel `SL1, SL2...`, jadwal Travel kembali bergeser setelah sembuh, dan masuk site otomatis reset ke `X1`.
   - **Kasus 3 (`SL` di Tengah Masa On-Site):** Karyawan di `X24` dirujuk keluar site (`SL1`, `SL2`) → hitungan `X` terhenti sementara tanpa reset; saat masuk site kembali langsung lanjut `X25`.
3. **Konversi Karantina `KL` (Labuha) & `KS` (Site) → `CE` 50% Tanpa Batas 42 Hari:**
   - Rumus otomatis: `((Jumlah KL + KS) × 50%) ÷ pembagi CE roster` (mengikuti mode pembulatan CE yang dipilih) langsung masuk ke **Saldo CE** periode berjalan.
   - **Tanpa batasan 42 hari** seperti Extend On-Site dan tidak memicu peringatan SOP `>X42`.
4. **Inspektor Override Berkelompok + Terapkan Multi-Hari & Panel Referensi 19 Kode:**
   - Tombol override di Inspektor Tanggal dikelompokkan dalam 5 kategori lengkap dengan input **Terapkan `N` hari berturut-turut** serta tombol **Hapus Blok** untuk menginput/menghapus blok `SL`, `SL+CP`, `KL`, atau `KS` dalam sekali klik.
   - Panel lipat **Referensi 19 Kode Status Resmi BJL** ditambahkan di bawah tabel periode serta **Sheet 5 (`Referensi 19 Kode Status`)** pada Export Excel (`.xlsx`).

## Akun Login Default (`config.js`)

| Username | Password | Role | Akses Modul |
|---|---|---|---|
| `irwans` | `123456` | Super Admin | PT BJL & PT KAN (Switcher aktif) |
| `userbjl` | `123456` | HR / User BJL | Khusus PT BJL |
| `userkan` | `123456` | HR / User KAN | Khusus PT KAN |

## Struktur File

| File | Fungsi |
|---|---|
| `index.html` | Halaman utama Multi-Company (Login, Topbar Switcher, Workspace BJL v3.3 + Panel Referensi 19 Kode, Workspace KAN, dan semua Modal) |
| `config.js` | Pusat konfigurasi `KAN_CONFIG`, `BJL_CONFIG` (v3.3 + 19 kode status + `overrideGroups` + `statusCodeReference` + `gradeToRoster` + TRV 1/2 + 26 kota Lumpsum), dan `APP_CONFIG` |
| `bjl-module.js` | Engine simulasi roster BJL v3.3: 19 Kode Status, `SL`/`SL+CP`, `KL`/`KS`→CE 50%, `CM` Reset, Kunci Grade→Roster, COS, Percepatan H-14, Extend X1–X42 blok gelap, TRV1/TRV2, Lumpsum & Export Excel 5 Sheet |
| `kan-module.js` | Engine simulasi roster 5:2, TC carry-over, POH Ring 1–3, skenario, dan Export Excel PT KAN |
| `app.js` | Shell controller global v3.3: autentikasi, switcher entitas, editor Tarif Lumpsum, dan editor Tanda Tangan PDF |
| `styles.css` | Stylesheet responsif tema PT KAN & PT BJL v3.3 + styling inspektor berkelompok, badge `SL`/`KL`/`KS`/`CM`, tabel referensi 19 kode & cetak PDF A4 Landscape |
| `firebase.json` | Konfigurasi Firebase Hosting (`no-cache` untuk `config.js`) |

## Cara Menjalankan & Deploy

- **Lokal:** Ekstrak ZIP lalu buka `index.html` langsung di browser modern (Chrome / Edge / Safari / Firefox).
- **GitHub Pages:** Upload semua file hasil ekstrak ke root repository (`main`), lalu aktifkan di **Settings → Pages**.
- **Firebase Hosting:** Jalankan `firebase use --add` lalu `firebase deploy --only hosting`.
