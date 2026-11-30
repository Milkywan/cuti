# Timesheet & Leave Simulator Suite (v3.2 — Multi-Company PT KAN & PT BJL)

Aplikasi web modular berbasis browser (tanpa backend) untuk simulasi jadwal roster, cuti, hari travel, P.O.H, uang Lumpsum, kunci periode (history lock), override manual, ekspor Excel (`.xlsx`), dan cetak PDF A4 Landscape untuk dua entitas perusahaan:

1. **PT Baja Jaya Lestari (BJL)** — Roster Site `X56` / `X63` / `X70` (otomatis terkunci oleh **Grade**), pola kerja `13:1` / `6:1` / `2:1` (dengan **Tanggal Acuan Hari OFF Pertama** per karyawan), **COS (Cuti On Site)** di mess min. 1 hari dengan sisa CP diuangkan, **Cuti Percepatan** hingga `H-14` dengan pemotongan CP otomatis (`ceil(H / pembagi CE)`), **Extend On-Site** reset `X1–X42` blok warna gelap (`X43+` merah gelap peringatan batas SOP) + total hari `X`, Tabungan Hak Cuti Ekstra (`earnedCE`) + stepper **Ambil CE** bebas periode, Hari Travel PP (`TRV 0`, `TRV 1` = 1+1 hr kode `TRV1`, `TRV 2` = 2+2 hr kode `TRV1`–`TRV2` beda warna berangkat hijau / balik oranye), Override **`S`** (X lanjut) & **`IS`** (Ijin Sakit Tanpa SKD — reset X1), Bracket CT Masa Kerja (`12–15 hr`), Master Tarif Lumpsum 26 Kota + Input Mandiri Grade `P6`, `M8`, `Y`, `Z`, validasi SOP POH `BJL-H-SOP-HRGA-005T`, serta Export Excel 4 Sheet.
2. **PT Kalimantan Agro Nusantara (KAN)** — Fitur lengkap v2.0 dipertahankan 100% utuh: Roster `5:2`, Tabungan & Carry-Over `TC`, Profil P.O.H Ring 1/2/3, Kunci Periode, Durasi Fleksibel per Periode, Override Manual (`S`/`I`/`DL`/`A`/`OFF*`), Libur Nasional 2025–2027, dan Export Excel `.xlsx`.

## Ringkasan Pembaruan Modul BJL (v3.1 → v3.2)

1. **COS (Cuti On Site):** Opsi aktifkan COS per periode dengan pilihan durasi istirahat wajib di mess minimal **1 hari** (maks. sesuai CP efektif). Hari COS berlabel `COS` (tidak terhitung sebagai `X`), sisa hari CP dihitung sebagai **CP Diuangkan**, **tanpa TRV (`0 hr`)** dan tanpa Lumpsum/tiket, dan hari berikutnya setelah COS langsung mulai **`X1`** periode baru.
2. **Travel Day (`TRV 1` & `TRV 2`) Kode `TRV1` / `TRV2`:**
   - **TRV 1 (Malut Non-Halsel):** 1 hari berangkat (`TRV1` hijau) + 1 hari balik (`TRV1` oranye) = **2 hari PP**.
   - **TRV 2 (Non-Malut / Pesawat):** 2 hari berangkat (`TRV1`, `TRV2` hijau) + 2 hari balik (`TRV1`, `TRV2` oranye) = **4 hari PP**.
   - **TRV 0 (Halsel Malut):** 0 hari travel.
3. **Grade Otomatis Mengunci Siklus Roster:** Memilih **Grade (Tarif Lumpsum)** langsung mengisi dan mengunci dropdown **Siklus Roster (Target Site & Pembagi CE)**:
   - Grade **M5 ke atas** (`M5–M8`, `P5–P6`, `X1–X3`, `Y`, `Z`) → **`X56`** (pembagi CE `4`).
   - Grade **M3–M4** (`M3–M4`, `P3–P4`, `S4`) → **`X63`** (pembagi CE `4,5`).
   - Grade **M2 ke bawah** (`M1–M2`, `P1–P2`, `S1–S3`) → **`X70`** (pembagi CE `5`).
4. **Cuti Percepatan (Urgent Maks. H-14):** Stepper **Percepatan (`0–14 hr`)** per periode (saling eksklusif dengan Extend). Target site maju (`Target − H`) dan hari CP dipotong menggunakan rumus pembagi CE dibulatkan ke atas (`Math.ceil(H / pembagi)`). Contoh: `X70` dengan percepatan `H-14` → target `X56`, potongan `ceil(14/5) = 3` hari → CP efektif `14 − 3 = 11` hari.
5. **Extend Site Reset `X1` Blok Gelap & Total Hari `X`:** Setelah melewati batas maksimal roster (`X56` / `X63` / `X70`), hitungan hari kerja Extend langsung mulai ulang **`X1`–`X42`** dengan **blok warna gelap** agar batas maksimal kelebihan `X42` mudah terbaca (`X43+` merah gelap peringatan SOP), disertai rekap **Total Hari `X`** (Reguler + Extend) di matriks, KPI, tabel periode, dan Excel.

## Akun Login Default (`config.js`)

| Username | Password | Role | Akses Modul |
|---|---|---|---|
| `irwans` | `123456` | Super Admin | PT BJL & PT KAN (Switcher aktif) |
| `userbjl` | `123456` | HR / User BJL | Khusus PT BJL |
| `userkan` | `123456` | HR / User KAN | Khusus PT KAN |

## Struktur File

| File | Fungsi |
|---|---|
| `index.html` | Halaman utama Multi-Company (Login, Topbar Switcher, Workspace BJL v3.2, Workspace KAN, dan semua Modal) |
| `config.js` | Pusat konfigurasi `KAN_CONFIG`, `BJL_CONFIG` (v3.2 + `gradeToRoster` + TRV 1/2 + 26 kota Lumpsum), dan `APP_CONFIG` |
| `bjl-module.js` | Engine simulasi roster BJL v3.2: Kunci Grade→Roster, COS, Percepatan H-14, Extend X1–X42 blok gelap, TRV1/TRV2, Lumpsum & Export Excel 4 Sheet |
| `kan-module.js` | Engine simulasi roster 5:2, TC carry-over, POH Ring 1–3, skenario, dan Export Excel PT KAN |
| `app.js` | Shell controller global: autentikasi, switcher entitas, editor Tarif Lumpsum, dan editor Tanda Tangan PDF |
| `styles.css` | Stylesheet responsif tema PT KAN & PT BJL v3.2 + styling blok gelap Extend/COS & cetak PDF A4 Landscape |
| `firebase.json` | Konfigurasi Firebase Hosting (`no-cache` untuk `config.js`) |

## Cara Menjalankan & Deploy

- **Lokal:** Ekstrak ZIP lalu buka `index.html` langsung di browser modern (Chrome / Edge / Safari / Firefox).
- **GitHub Pages:** Upload semua file hasil ekstrak ke root repository (`main`), lalu aktifkan di **Settings → Pages**.
- **Firebase Hosting:** Jalankan `firebase use --add` lalu `firebase deploy --only hosting`.
