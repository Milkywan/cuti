/**
 * ============================================================================
 * MULTI-COMPANY TIMESHEET & LEAVE SIMULATOR — CONFIGURATION (config.js v3.3.5)
 * ============================================================================
 * Mendukung 2 Entitas Perusahaan:
 *   1. PT Kalimantan Agro Nusantara (KAN) — Roster 5:2, TC, Carry-Over & POH
 *   2. PT Baja Jaya Lestari (BJL)         — Roster X56/X63/X70, Pola 13:1/6:1/2:1,
 *      Cuti Periodik 14 hr, Cuti Ekstra (pembagi 4 / 4,5 / 5), TRV 0/1/2,
 *      Bracket CT Masa Kerja (12-15 hr), POH SOP BJL-H-SOP-HRGA-005T & Lumpsum.
 *
 * Tips:
 * - Ubah akun login, aturan SOP, tarif Lumpsum, atau blok tanda tangan di sini.
 * - Setelah mengubah nilai, simpan file lalu refresh browser (Ctrl+F5).
 * ============================================================================
 */

/**
 * ============================================================================
 * KAN TIMESHEET & LEAVE SIMULATOR — CONFIGURATION FILE (config.js) v2.0.0
 * ============================================================================
 * Pusat seluruh variabel lapangan, kode matriks, aturan SOP, P.O.H (Point of Hire),
 * override manual, daftar hari libur nasional, palet warna, dan blok tanda tangan.
 *
 * Tips:
 * - Setelah mengubah nilai di bawah, simpan file lalu refresh browser (Ctrl+F5).
 * - Pastikan tanda kutip ('...') dan koma (,) tetap rapi.
 * ============================================================================
 */

window.KAN_CONFIG = {
  // 1. IDENTITAS APLIKASI & PERUSAHAAN
  app: {
    title: 'KAN Timesheet & Leave Simulator',
    subtitle: 'Simulasi Roster 5:2, P.O.H, Kunci Periode, Carry-Over TC, Override Manual & Libur Nasional',
    companyName: 'PT Kalimantan Agro Nusantara (KAN)',
    departmentDefault: 'Operasional / Site',
    version: '2.0.0'
  },

  // 2. KODE KETERANGAN MATRIKS (Ubah di sini jika kode lapangan berubah, misal 'X' -> 'Y')
  codes: {
    work: 'X',
    tc: 'TC',
    off: 'OFF',
    leave: 'C',
    annualLeave: 'CT',
    postLeaveGap: 'TRV?',
    preStart: '',
    nonDate: ''
  },

  // 3. ATURAN P.O.H (POINT OF HIRE) & KATEGORI JABATAN
  pohRules: {
    ring1: {
      label: 'Ring 1 — Lokal Site (Non-Tiket)',
      shortLabel: 'Ring 1 (Lokal)',
      ticketQuotaPerYear: 0,
      ticketLabel: 'Non-Tiket (Lokal Site)',
      selfTicketLabel: 'Non-Tiket (Lokal Site)',
      defaultCity: 'Lokal Site'
    },
    ring2: {
      label: 'Ring 2 — Lokal Provinsi (Darat/Laut)',
      shortLabel: 'Ring 2 (Provinsi)',
      ticketQuotaPerYear: 3,
      ticketLabel: 'Transport POH Perusahaan',
      selfTicketLabel: 'Transport Mandiri',
      defaultCity: 'Balikpapan / Samarinda'
    },
    ring3: {
      label: 'Ring 3 — Non-Lokal (Pesawat)',
      shortLabel: 'Ring 3 (Non-Lokal)',
      ticketQuotaPerYear: 3,
      ticketLabel: 'Tiket Perusahaan',
      selfTicketLabel: 'Tiket Mandiri',
      defaultCity: 'Surabaya (SUB)'
    }
  },

  employeeGrades: [
    'Non-Staff',
    'Staff',
    'SPV / Manager'
  ],

  // 4. TIPE OVERRIDE MANUAL (Ubah countsAsWork sesuai SOP site Anda)
  overrideTypes: {
    sick:      { code: 'S',    label: 'Sakit (Surat Dokter)',  countsAsWork: false },
    permit:    { code: 'I',    label: 'Izin Resmi',            countsAsWork: false },
    duty:      { code: 'DL',   label: 'Dinas Luar / Training', countsAsWork: true  },
    alpha:     { code: 'A',    label: 'Mangkir / Alpha',       countsAsWork: false },
    customOff: { code: 'OFF*', label: 'OFF Manual / Tukar',    countsAsWork: false }
  },

  // 5. ATURAN BISNIS & SOP
  rules: {
    workDaysPerWeek: 5,
    minHomeLeaveDays: 9,
    maxHomeLeaveDays: 30,
    defaultHomeLeaveDays: 14,
    homeLeavePresets: [9, 10, 11, 14, 21],

    companyTicketQuotaPerYear: 3,          // Fallback kuota tiket tahunan (otomatis ikut pohRules)
    ticketQuotaResetMode: 'calendar_year', // 'calendar_year' | 'simulation_window'

    annualLeaveEntitlementDays: 15,
    annualLeaveMinServiceMonths: 12,

    defaultWorkCounterMode: 'site_day',    // 'site_day' | 'work_day'
    defaultOffDay: 'auto',                 // 'auto' | 0..6
    defaultDepartureMode: 'work_day6',     // 'work_day6' | 'leave_after_day5'
    defaultGrayBoxMode: 'work',            // 'work' (langsung mulai X1) | 'trv' (tampilkan kotak abu-abu TRV?)
    defaultViewMode: 'full_year',          // 'full_year' | 'rolling_12'
    defaultShowHolidays: true,

    allowDecimalCT: false
  },

  // 6. NILAI DEFAULT FORM SAAT PERTAMA KALI DIBUKA
  defaults: {
    employeeName: 'Budi Santoso',
    employeeNik: 'KAN-2025-0142',
    employeeRole: 'Asisten Afdeling / Staff Site',
    employeeGrade: 'Staff',
    pohCategory: 'ring3',
    pohCity: 'Surabaya (SUB)',
    joinDate: '2025-02-01',
    startDate: '2026-01-05',
    annualLeaveBalance: 15,
    initialTcBalance: 0
  },

  // 7. LABEL BAHASA & PENAMAAN
  labels: {
    ticketCompany: 'Tiket Perusahaan',
    ticketSelf: 'Tiket Mandiri',
    workCounterModes: {
      site_day: 'Counter Hari di Site (X1–X5, TC1, OFF, X8…)',
      work_day: 'Murni Hari Kerja Fisik (X1–X5, TC1, OFF, X6…)'
    },
    departureModes: {
      work_day6: 'Masuk kerja penuh di hari ke-6 (TC terakhir terbit & dihitung jadi jatah C)',
      leave_after_day5: 'Berangkat setelah hari kerja ke-5 berakhir — Malam / Hari ke-6 dinihari-pagi (Hari ke-6 jadi OFF, jatah C berkurang 1)'
    },
    grayBoxModes: {
      work: 'Langsung Masuk Kerja X1 Hari Berikutnya (Tanpa Jeda)',
      trv: 'Tampilkan Kotak Abu-Abu Transisi (TRV? / Perjalanan Kembali)'
    },
    viewModes: {
      full_year: 'Tahun Penuh (Jan – Des)',
      rolling_12: '12 Bulan Berjalan (dari Bulan X1)'
    },
    dayNamesShort: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
    dayNamesFull: ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
    monthNamesShort: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
    monthNamesFull: [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ]
  },

  // 8. PALET WARNA PASTEL (Otomatis sinkron ke UI Matriks, Legenda, Print PDF & Excel)
  colors: {
    work:         { bg: '#FFFFFF', text: '#1E293B', border: '#CBD5E1', label: 'Hari Kerja Reguler' },
    workPartial:  { bg: '#F8FAFC', text: '#334155', border: '#CBD5E1', label: 'Hari Kerja (Minggu < 5 Hari, Belum TC)' },
    tc:           { bg: '#FEF3C7', text: '#92400E', border: '#FCD34D', label: 'Tabungan Cuti (TC)' },
    tcLast:       { bg: '#FFEDD5', text: '#9A3412', border: '#FB923C', label: 'TC Terakhir (Kandidat Travel Pulang)' },
    offSite:      { bg: '#E0F2FE', text: '#0369A1', border: '#7DD3FC', label: 'OFF Mingguan di Site' },
    offDepart:    { bg: '#BAE6FD', text: '#075985', border: '#38BDF8', label: 'OFF Keberangkatan (Pulang stlh Hari ke-5)' },
    offLeave:     { bg: '#CCFBF1', text: '#115E59', border: '#5EEAD4', label: 'OFF Awal Cuti Pulang' },
    leave:        { bg: '#DCFCE7', text: '#166534', border: '#86EFAC', label: 'Cuti Tabungan (C)' },
    annualLeave:  { bg: '#F3E8FF', text: '#6B21A8', border: '#C084FC', label: 'Cuti Tahunan (CT)' },
    postLeaveGap: { bg: '#E2E8F0', text: '#475569', border: '#94A3B8', label: 'Transisi Pasca-Cuti (Konfirmasi HR)' },
    preStart:     { bg: '#F8FAFC', text: '#94A3B8', border: '#E2E8F0', label: 'Pra-Mulai Roster' },
    nonDate:      { bg: '#CBD5E1', text: '#64748B', border: '#CBD5E1', label: 'Tanggal Non-Kalender' },
    // Warna Override Manual
    sick:         { bg: '#FFE4E6', text: '#9F1239', border: '#FDA4AF', label: 'Override: Sakit (S)' },
    permit:       { bg: '#E0E7FF', text: '#3730A3', border: '#A5B4FC', label: 'Override: Izin (I)' },
    duty:         { bg: '#CFFAFE', text: '#155E75', border: '#67E8F9', label: 'Override: Dinas Luar (DL)' },
    alpha:        { bg: '#FECACA', text: '#991B1B', border: '#F87171', label: 'Override: Mangkir / Alpha (A)' },
    customOff:    { bg: '#E0F2FE', text: '#0C4A6E', border: '#38BDF8', label: 'Override: OFF Manual (OFF*)' }
  },

  // 9. HARI LIBUR NASIONAL & CUTI BERSAMA INDONESIA (Sesuaikan dgn SKB 3 Menteri)
  // type: 'national' (Libur Nasional) | 'joint' (Cuti Bersama)
  holidays: {
    // --- 2025 ---
    '2025-01-01': { name: 'Tahun Baru 2025 Masehi', type: 'national' },
    '2025-01-27': { name: 'Isra Mikraj Nabi Muhammad SAW', type: 'national' },
    '2025-01-28': { name: 'Cuti Bersama Tahun Baru Imlek', type: 'joint' },
    '2025-01-29': { name: 'Tahun Baru Imlek 2576 Kongzili', type: 'national' },
    '2025-03-28': { name: 'Cuti Bersama Hari Suci Nyepi', type: 'joint' },
    '2025-03-29': { name: 'Hari Suci Nyepi (Tahun Baru Saka 1947)', type: 'national' },
    '2025-03-31': { name: 'Hari Raya Idulfitri 1446 H', type: 'national' },
    '2025-04-01': { name: 'Hari Raya Idulfitri 1446 H', type: 'national' },
    '2025-04-02': { name: 'Cuti Bersama Idulfitri 1446 H', type: 'joint' },
    '2025-04-03': { name: 'Cuti Bersama Idulfitri 1446 H', type: 'joint' },
    '2025-04-04': { name: 'Cuti Bersama Idulfitri 1446 H', type: 'joint' },
    '2025-04-07': { name: 'Cuti Bersama Idulfitri 1446 H', type: 'joint' },
    '2025-04-18': { name: 'Wafat Yesus Kristus', type: 'national' },
    '2025-04-20': { name: 'Kebangkitan Yesus Kristus (Paskah)', type: 'national' },
    '2025-05-01': { name: 'Hari Buruh Internasional', type: 'national' },
    '2025-05-12': { name: 'Hari Raya Waisak 2569 BE', type: 'national' },
    '2025-05-29': { name: 'Kenaikan Yesus Kristus', type: 'national' },
    '2025-06-01': { name: 'Hari Lahir Pancasila', type: 'national' },
    '2025-06-06': { name: 'Hari Raya Iduladha 1446 H', type: 'national' },
    '2025-06-27': { name: '1 Muharam Tahun Baru Islam 1447 H', type: 'national' },
    '2025-08-17': { name: 'Hari Kemerdekaan RI', type: 'national' },
    '2025-09-05': { name: 'Maulid Nabi Muhammad SAW', type: 'national' },
    '2025-12-25': { name: 'Hari Raya Natal', type: 'national' },
    '2025-12-26': { name: 'Cuti Bersama Hari Raya Natal', type: 'joint' },

    // --- 2026 ---
    '2026-01-01': { name: 'Tahun Baru 2026 Masehi', type: 'national' },
    '2026-01-16': { name: 'Isra Mikraj Nabi Muhammad SAW', type: 'national' },
    '2026-02-16': { name: 'Cuti Bersama Tahun Baru Imlek', type: 'joint' },
    '2026-02-17': { name: 'Tahun Baru Imlek 2577 Kongzili', type: 'national' },
    '2026-03-18': { name: 'Cuti Bersama Hari Suci Nyepi', type: 'joint' },
    '2026-03-19': { name: 'Hari Suci Nyepi (Tahun Baru Saka 1948)', type: 'national' },
    '2026-03-20': { name: 'Hari Raya Idulfitri 1447 H', type: 'national' },
    '2026-03-21': { name: 'Hari Raya Idulfitri 1447 H', type: 'national' },
    '2026-03-23': { name: 'Cuti Bersama Idulfitri 1447 H', type: 'joint' },
    '2026-03-24': { name: 'Cuti Bersama Idulfitri 1447 H', type: 'joint' },
    '2026-04-03': { name: 'Wafat Yesus Kristus', type: 'national' },
    '2026-04-05': { name: 'Kebangkitan Yesus Kristus (Paskah)', type: 'national' },
    '2026-05-01': { name: 'Hari Buruh Internasional', type: 'national' },
    '2026-05-14': { name: 'Kenaikan Yesus Kristus', type: 'national' },
    '2026-05-15': { name: 'Cuti Bersama Kenaikan Yesus Kristus', type: 'joint' },
    '2026-05-27': { name: 'Hari Raya Iduladha 1447 H', type: 'national' },
    '2026-05-28': { name: 'Cuti Bersama Iduladha 1447 H', type: 'joint' },
    '2026-05-31': { name: 'Hari Raya Waisak 2570 BE', type: 'national' },
    '2026-06-01': { name: 'Hari Lahir Pancasila', type: 'national' },
    '2026-06-16': { name: '1 Muharam Tahun Baru Islam 1448 H', type: 'national' },
    '2026-08-17': { name: 'Hari Kemerdekaan RI', type: 'national' },
    '2026-08-25': { name: 'Maulid Nabi Muhammad SAW', type: 'national' },
    '2026-12-24': { name: 'Cuti Bersama Hari Raya Natal', type: 'joint' },
    '2026-12-25': { name: 'Hari Raya Natal', type: 'national' },

    // --- 2027 ---
    '2027-01-01': { name: 'Tahun Baru 2027 Masehi', type: 'national' },
    '2027-01-05': { name: 'Isra Mikraj Nabi Muhammad SAW', type: 'national' },
    '2027-02-06': { name: 'Tahun Baru Imlek 2578 Kongzili', type: 'national' },
    '2027-03-09': { name: 'Hari Suci Nyepi (Tahun Baru Saka 1949)', type: 'national' },
    '2027-03-10': { name: 'Hari Raya Idulfitri 1448 H', type: 'national' },
    '2027-03-11': { name: 'Hari Raya Idulfitri 1448 H', type: 'national' },
    '2027-03-26': { name: 'Wafat Yesus Kristus', type: 'national' },
    '2027-03-28': { name: 'Kebangkitan Yesus Kristus (Paskah)', type: 'national' },
    '2027-05-01': { name: 'Hari Buruh Internasional', type: 'national' },
    '2027-05-06': { name: 'Kenaikan Yesus Kristus', type: 'national' },
    '2027-05-17': { name: 'Hari Raya Iduladha 1448 H', type: 'national' },
    '2027-05-20': { name: 'Hari Raya Waisak 2571 BE', type: 'national' },
    '2027-06-01': { name: 'Hari Lahir Pancasila', type: 'national' },
    '2027-06-06': { name: '1 Muharam Tahun Baru Islam 1449 H', type: 'national' },
    '2027-08-15': { name: 'Maulid Nabi Muhammad SAW', type: 'national' },
    '2027-08-17': { name: 'Hari Kemerdekaan RI', type: 'national' },
    '2027-12-25': { name: 'Hari Raya Natal', type: 'national' }
  },

  // 10. TEMPLATE PESAN & SARAN HR
  messages: {
    work: {
      title: 'Hari Kerja Reguler ({code})',
      desc: 'Hari kerja aktif di site pada Siklus ke-{cycle}. Terhitung menuju syarat minimal {minWork} hari kerja per minggu untuk menerbitkan {tcCode}.',
      advice: 'Pastikan absensi tercatat normal agar akumulasi hari kerja minggu berjalan tidak terputus.'
    },
    workPartial: {
      title: 'Hari Kerja — Minggu Belum Genap ({code})',
      desc: 'Hari ini adalah H-1 sebelum hari {offCode}, namun akumulasi hari kerja minggu berjalan baru {weekWork} hari (kurang dari syarat {minWork} hari). Sesuai SOP, {tcCode} belum terbit dan hari ini dihitung hari kerja reguler.',
      advice: 'Perolehan {tcCode} akan terbit pada minggu berikutnya setelah genap {minWork} hari kerja penuh.'
    },
    tc: {
      title: 'Tabungan Cuti ({code})',
      desc: 'Terbit setelah menyelesaikan genap {minWork} hari kerja pada minggu berjalan (Siklus ke-{cycle}). Setiap 1 {tcCode} setara 1 hari hak {cCode}.',
      advice: 'Hari ke-6 ini tetap aktif bekerja di site sambil mengumpulkan hak cuti pulang.'
    },
    tcLast: {
      title: 'TC Terakhir Sebelum Pulang ({code})',
      desc: 'Tabungan cuti terakhir pada Siklus ke-{cycle}. Dengan bekerja penuh hari ini, jatah {cCode} Anda terpenuhi dan besok langsung masuk hari {offCode} awal pulang.',
      advice: 'Saran HR: Jika ingin berangkat di hari ini, koordinasikan izin keberangkatan sore/malam setelah jam kerja selesai agar status {tcCode} tetap sah.'
    },
    offSite: {
      title: 'Libur Mingguan di Site ({code})',
      desc: 'Hari istirahat mingguan di site pada Siklus ke-{cycle}. Penghitung hari kerja mingguan di-reset untuk minggu berikutnya.',
      advice: 'Gunakan untuk istirahat rutin di mes/site.'
    },
    offDepart: {
      title: 'Hari Keberangkatan / Tidak Terbit TC ({code})',
      desc: 'Opsi berangkat setelah hari kerja ke-5 berakhir aktif. Karena tidak bekerja di hari ke-6, {tcCode} terakhir tidak terbit sehingga jatah {cCode} berkurang 1 hari.',
      advice: 'Total hari di luar site tetap sesuai target, dengan komposisi 2 hari {offCode} di awal diikuti sisa hak {cCode}.'
    },
    offLeave: {
      title: 'Hari OFF Awal Periode Cuti ({code})',
      desc: 'Hari libur mingguan pembuka periode pulang Siklus ke-{cycle}, langsung disambung rangkaian hari {cCode}.',
      advice: 'Pastikan formulir pengajuan cuti & tiket telah disetujui atasan dan HR Site minimal H-14.'
    },
    leave: {
      title: 'Cuti dari Tabungan TC ({code})',
      desc: 'Penggunaan hak cuti hasil tabungan {tcCode} (termasuk carry-over jika ada) pada Siklus ke-{cycle}.',
      advice: 'Perhatikan tanggal kembali ke site agar tidak memotong hak kehadiran siklus berikutnya.'
    },
    annualLeave: {
      title: 'Cuti Tahunan ({code})',
      desc: 'Tambahan hari libur di rumah dari saldo Cuti Tahunan (Opsi A: menambah durasi di rumah tanpa mengurangi hak {cCode}).',
      advice: 'Saldo Cuti Tahunan otomatis terpotong sesuai jumlah hari {ctCode} yang dialokasikan pada periode ini.'
    },
    postLeaveGap: {
      title: 'Kotak Transisi Pasca-Cuti ({code})',
      desc: 'Hari jeda/transisi antara hari cuti terakhir dan dimulainya hari kerja {workCode}1 siklus berikutnya (hari perjalanan balik ke site).',
      advice: 'Konfirmasi kebijakan HR Site: apakah hari perjalanan kembali dihitung hari travel terpisah atau wajib sudah masuk {workCode}1.'
    },
    sick: {
      title: 'Override Manual: Sakit ({code})',
      desc: 'Tanggal ini ditandai Sakit secara manual pada Siklus ke-{cycle}. Secara default tidak menambah hitungan hari kerja fisik minggu berjalan sehingga dapat menggeser penerbitan {tcCode}.',
      advice: 'Lampirkan Surat Keterangan Dokter (SKD) ke HR Site. Jika SOP site Anda tetap mengakui Sakit untuk TC, ubah countsAsWork: true di config.js.'
    },
    permit: {
      title: 'Override Manual: Izin Resmi ({code})',
      desc: 'Tanggal ini ditandai Izin secara manual pada Siklus ke-{cycle}. Akumulasi hari kerja minggu berjalan berkurang 1 hari.',
      advice: 'Pastikan formulir izin telah ditandatangani atasan langsung dan HR Site.'
    },
    duty: {
      title: 'Override Manual: Dinas Luar / Training ({code})',
      desc: 'Tanggal ini ditandai Dinas Luar / Training pada Siklus ke-{cycle}. Tetap dihitung sebagai hari kerja sah sehingga hak {tcCode} mingguan tetap aman.',
      advice: 'Simpan Surat Perintah Perjalanan Dinas (SPPD) untuk validasi absensi akhir bulan.'
    },
    alpha: {
      title: 'Override Manual: Mangkir / Alpha ({code})',
      desc: 'Tanggal ini ditandai Alpha pada Siklus ke-{cycle}. Syarat {minWork} hari kerja minggu berjalan tidak tercapai sehingga {tcCode} minggu ini tidak terbit.',
      advice: 'Kehadiran tanpa keterangan dapat memengaruhi evaluasi disiplin dan menggeser jadwal pulang 1 minggu.'
    },
    customOff: {
      title: 'Override Manual: OFF Tambahan / Tukar ({code})',
      desc: 'Tanggal ini ditandai OFF manual pada Siklus ke-{cycle}. Hari kerja minggu berjalan tidak bertambah pada tanggal ini.',
      advice: 'Jika merupakan tukar hari libur, pastikan persetujuan kepala departemen tercatat di absensi.'
    }
  },

  // 11. BLOK TANDA TANGAN (Otomatis sejajar 1 baris berapapun jumlahnya saat Print / PDF)
  signatures: [
    { title: 'Dibuat Oleh,', role: 'Karyawan' },
    { title: 'Diperiksa Oleh,', role: 'HR Site' },
    { title: 'Diketahui Oleh,', role: 'Atasan Langsung' },
    { title: 'Disetujui Oleh,', role: 'HR Manager' }
  ]
};


// Update versi KAN ke 3.0.0 agar sinkron
if (window.KAN_CONFIG && window.KAN_CONFIG.app) {
  window.KAN_CONFIG.app.version = '3.2.0';
}

window.BJL_CONFIG = {
  "app": {
    "title": "BJL Timesheet, Leave & Lumpsum Simulator",
    "subtitle": "Simulasi Roster Site BJL (X56/X63/X70 — Kunci Grade), Pola 13:1/6:1/2:1, COS/CM, Percepatan H-14, Extend X1–X42, 19 Kode Status (SL, KL/KS→CE 50%, IS/I/A/IK/PH/TT), TRV1–TRV2 & Lumpsum",
    "companyName": "PT Baja Jaya Lestari (BJL)",
    "siteLocation": "Smelter Site Kawasi (Pulau Obi)",
    "sopRef": "BJL-H-SOP-HRGA-005T (Rev.0)",
    "version": "3.3.5"
  },
  "maxExtendSopDays": 42,
  "maxExtendInputDays": 90,
  "maxEarlyLeaveDays": 14,
  "earlyLeaveTable": {
    "4": {
      "1": 0,
      "2": 0,
      "3": 1,
      "4": 1,
      "5": 1,
      "6": 1,
      "7": 2,
      "8": 2,
      "9": 2,
      "10": 2,
      "11": 3,
      "12": 3,
      "13": 3,
      "14": 3
    },
    "4.5": {
      "1": 0,
      "2": 0,
      "3": 1,
      "4": 1,
      "5": 1,
      "6": 1,
      "7": 2,
      "8": 2,
      "9": 2,
      "10": 2,
      "11": 2,
      "12": 3,
      "13": 3,
      "14": 3
    },
    "5": {
      "1": 0,
      "2": 0,
      "3": 1,
      "4": 1,
      "5": 1,
      "6": 1,
      "7": 1,
      "8": 2,
      "9": 2,
      "10": 2,
      "11": 2,
      "12": 2,
      "13": 3,
      "14": 3
    }
  },
  "roundingRuleNote": "Jika tidak ada di tabel maka segala bentuk perhitungan mengacu pada ketentuan pembulatan 1 hari; dimana <= 0,5 dibulatkan ke 0 (nol) dan > 0,5 dibulatkan ke 1 (satu).",
  "codes": {
    "work": "X",
    "off": "OFF",
    "trvDepart": "TRV",
    "trvReturn": "TRV",
    "periodicLeave": "CP",
    "cosLeave": "COS",
    "extraLeave": "CE",
    "annualLeave": "CT",
    "preStart": "",
    "nonDate": ""
  },
  "rosters": {
    "X56": {
      "code": "X56",
      "label": "X56 — Grade M5 ke Atas / SPT",
      "roleHint": "Grade M5 ke atas (SPT / Manager / Executive)",
      "siteDays": 56,
      "periodicLeaveDays": 14,
      "extraLeaveDivisor": 4
    },
    "X63": {
      "code": "X63",
      "label": "X63 — Grade M3–M4 / SPV",
      "roleHint": "Grade M3 & M4 (SPV / setara)",
      "siteDays": 63,
      "periodicLeaveDays": 14,
      "extraLeaveDivisor": 4.5
    },
    "X70": {
      "code": "X70",
      "label": "X70 — Grade M2 ke Bawah / Non-SPV",
      "roleHint": "Grade M2 ke bawah (Staff / Operator / Crew)",
      "siteDays": 70,
      "periodicLeaveDays": 14,
      "extraLeaveDivisor": 5
    }
  },
  "gradeToRoster": {
    "S1": "X70",
    "S2": "X70",
    "S3": "X70",
    "P1": "X70",
    "P2": "X70",
    "M1": "X70",
    "M2": "X70",
    "S4": "X63",
    "P3": "X63",
    "P4": "X63",
    "M3": "X63",
    "M4": "X63",
    "P5": "X56",
    "P6": "X56",
    "P7": "X56",
    "M5": "X56",
    "M6": "X56",
    "M7": "X56",
    "M8": "X56",
    "M9": "X56",
    "X1": "X56",
    "X2": "X56",
    "X3": "X56",
    "Y": "X56",
    "Z": "X56"
  },
  "workPatterns": {
    "13:1": {
      "label": "Pola 13:1 (13 Hari Kerja : 1 Hari OFF — Siklus 14 Hr)",
      "workDays": 13,
      "offDays": 1
    },
    "6:1": {
      "label": "Pola 6:1 (6 Hari Kerja : 1 Hari OFF — Siklus 7 Hr)",
      "workDays": 6,
      "offDays": 1
    },
    "2:1": {
      "label": "Pola 2:1 (2 Hari Kerja : 1 Hari OFF — Siklus 3 Hr)",
      "workDays": 2,
      "offDays": 1
    }
  },
  "trvZones": {
    "halsel_malut": {
      "label": "POH Halsel Malut (TRV 0 — 0 Hr Travel, Non-Pesawat)",
      "shortLabel": "Halsel Malut",
      "trvCode": "TRV 0",
      "trvDays": 0,
      "trvDepart": 0,
      "trvReturn": 0,
      "hasFlightTicket": false,
      "ticketLabel": "Non-Tiket Pesawat (Darat/Laut Lokal)"
    },
    "malut_non_halsel": {
      "label": "POH Malut Non-Halsel (TRV 1 — 1 Brgkt [TRV1] + 1 Balik [TRV1] = 2 Hr PP, Non-Pesawat)",
      "shortLabel": "Malut Non-Halsel",
      "trvCode": "TRV 1",
      "trvDays": 2,
      "trvDepart": 1,
      "trvReturn": 1,
      "hasFlightTicket": false,
      "ticketLabel": "Non-Tiket Pesawat (Laut/Ferry Ternate)"
    },
    "non_malut": {
      "label": "POH Non-Malut (TRV 2 — 2 Brgkt [TRV1–TRV2] + 2 Balik [TRV1–TRV2] = 4 Hr PP + Tiket Pesawat)",
      "shortLabel": "Non-Malut (Pesawat)",
      "trvCode": "TRV 2",
      "trvDays": 4,
      "trvDepart": 2,
      "trvReturn": 2,
      "hasFlightTicket": true,
      "ticketLabel": "Tiket Pesawat Perusahaan (PP)"
    }
  },
  "ctBrackets": [
    {
      "minYears": 0,
      "maxYears": 4,
      "days": 12,
      "label": "0 s/d < 4 tahun (12 hari)"
    },
    {
      "minYears": 4,
      "maxYears": 7,
      "days": 13,
      "label": ">= 4 s/d < 7 tahun (13 hari)"
    },
    {
      "minYears": 7,
      "maxYears": 10,
      "days": 14,
      "label": ">= 7 s/d < 10 tahun (14 hari)"
    },
    {
      "minYears": 10,
      "maxYears": 999,
      "days": 15,
      "label": ">= 10 tahun (15 hari)"
    }
  ],
  "grades": [
    "S1",
    "S2",
    "S3",
    "S4",
    "P1",
    "P2",
    "P3",
    "P4",
    "P5",
    "P6",
    "P7",
    "M1",
    "M2",
    "M3",
    "M4",
    "M5",
    "M6",
    "M7",
    "M8",
    "M9",
    "X1",
    "X2",
    "X3",
    "Y",
    "Z"
  ],
  "gradeToLumpsumGroup": {
    "X1": "G1",
    "X2": "G1",
    "X3": "G1",
    "P5": "G2",
    "M5": "G2",
    "M6": "G2",
    "M7": "G2",
    "S4": "G3",
    "P3": "G3",
    "P4": "G3",
    "M3": "G3",
    "M4": "G3",
    "S1": "G4",
    "S2": "G4",
    "S3": "G4",
    "P1": "G4",
    "P2": "G4",
    "M1": "G4",
    "M2": "G4",
    "P6": "CUSTOM_P6",
    "P7": "CUSTOM_P7",
    "M8": "CUSTOM_M8",
    "M9": "CUSTOM_M9",
    "Y": "CUSTOM_Y",
    "Z": "CUSTOM_Z"
  },
  "lumpsumGroups": {
    "G1": {
      "label": "X1, X2, X3",
      "isCustom": false
    },
    "G2": {
      "label": "P5, M5, M6, M7",
      "isCustom": false
    },
    "G3": {
      "label": "S4, P3, P4, M3, M4",
      "isCustom": false
    },
    "G4": {
      "label": "S1, S2, S3, P1, P2, M1, M2",
      "isCustom": false
    },
    "CUSTOM_P6": {
      "label": "Grade P6 (Input Mandiri)",
      "isCustom": true
    },
    "CUSTOM_P7": {
      "label": "Grade P7 (Input Mandiri)",
      "isCustom": true
    },
    "CUSTOM_M8": {
      "label": "Grade M8 (Input Mandiri)",
      "isCustom": true
    },
    "CUSTOM_M9": {
      "label": "Grade M9 (Input Mandiri)",
      "isCustom": true
    },
    "CUSTOM_Y": {
      "label": "Grade Y (Input Mandiri)",
      "isCustom": true
    },
    "CUSTOM_Z": {
      "label": "Grade Z (Input Mandiri)",
      "isCustom": true
    }
  },
  "pohCities": [
    {
      "name": "Kawasi",
      "region": "Maluku Utara (Halsel)",
      "zone": "halsel_malut",
      "depart": {
        "G1": {
          "leg1": 0,
          "leg2": 30000,
          "total": 30000
        },
        "G2": {
          "leg1": 0,
          "leg2": 30000,
          "total": 30000
        },
        "G3": {
          "leg1": 0,
          "leg2": 30000,
          "total": 30000
        },
        "G4": {
          "leg1": 0,
          "leg2": 30000,
          "total": 30000
        }
      },
      "return": {
        "G1": {
          "leg1": 30000,
          "leg2": 0,
          "total": 30000
        },
        "G2": {
          "leg1": 30000,
          "leg2": 0,
          "total": 30000
        },
        "G3": {
          "leg1": 30000,
          "leg2": 0,
          "total": 30000
        },
        "G4": {
          "leg1": 30000,
          "leg2": 0,
          "total": 30000
        }
      }
    },
    {
      "name": "Kawasi ( KTP Lingkar Obi )",
      "region": "Maluku Utara (Halsel)",
      "zone": "halsel_malut",
      "depart": {
        "G1": {
          "leg1": 0,
          "leg2": 150000,
          "total": 150000
        },
        "G2": {
          "leg1": 0,
          "leg2": 150000,
          "total": 150000
        },
        "G3": {
          "leg1": 0,
          "leg2": 150000,
          "total": 150000
        },
        "G4": {
          "leg1": 0,
          "leg2": 150000,
          "total": 150000
        }
      },
      "return": {
        "G1": {
          "leg1": 150000,
          "leg2": 0,
          "total": 150000
        },
        "G2": {
          "leg1": 150000,
          "leg2": 0,
          "total": 150000
        },
        "G3": {
          "leg1": 150000,
          "leg2": 0,
          "total": 150000
        },
        "G4": {
          "leg1": 150000,
          "leg2": 0,
          "total": 150000
        }
      }
    },
    {
      "name": "Bacan",
      "region": "Maluku Utara (Halsel)",
      "zone": "halsel_malut",
      "depart": {
        "G1": {
          "leg1": 0,
          "leg2": 30000,
          "total": 30000
        },
        "G2": {
          "leg1": 0,
          "leg2": 30000,
          "total": 30000
        },
        "G3": {
          "leg1": 0,
          "leg2": 30000,
          "total": 30000
        },
        "G4": {
          "leg1": 0,
          "leg2": 30000,
          "total": 30000
        }
      },
      "return": {
        "G1": {
          "leg1": 30000,
          "leg2": 0,
          "total": 30000
        },
        "G2": {
          "leg1": 30000,
          "leg2": 0,
          "total": 30000
        },
        "G3": {
          "leg1": 30000,
          "leg2": 0,
          "total": 30000
        },
        "G4": {
          "leg1": 30000,
          "leg2": 0,
          "total": 30000
        }
      }
    },
    {
      "name": "Labuha",
      "region": "Maluku Utara (Halsel)",
      "zone": "halsel_malut",
      "depart": {
        "G1": {
          "leg1": 0,
          "leg2": 30000,
          "total": 30000
        },
        "G2": {
          "leg1": 0,
          "leg2": 30000,
          "total": 30000
        },
        "G3": {
          "leg1": 0,
          "leg2": 30000,
          "total": 30000
        },
        "G4": {
          "leg1": 0,
          "leg2": 30000,
          "total": 30000
        }
      },
      "return": {
        "G1": {
          "leg1": 30000,
          "leg2": 0,
          "total": 30000
        },
        "G2": {
          "leg1": 30000,
          "leg2": 0,
          "total": 30000
        },
        "G3": {
          "leg1": 30000,
          "leg2": 0,
          "total": 30000
        },
        "G4": {
          "leg1": 30000,
          "leg2": 0,
          "total": 30000
        }
      }
    },
    {
      "name": "Ternate",
      "region": "Maluku Utara (Non-Halsel)",
      "zone": "malut_non_halsel",
      "depart": {
        "G1": {
          "leg1": 0,
          "leg2": 545000,
          "total": 545000
        },
        "G2": {
          "leg1": 0,
          "leg2": 545000,
          "total": 545000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 0,
          "total": 585000
        },
        "G4": {
          "leg1": 0,
          "leg2": 545000,
          "total": 545000
        }
      },
      "return": {
        "G1": {
          "leg1": 590000,
          "leg2": 0,
          "total": 590000
        },
        "G2": {
          "leg1": 590000,
          "leg2": 0,
          "total": 590000
        },
        "G3": {
          "leg1": 0,
          "leg2": 635000,
          "total": 635000
        },
        "G4": {
          "leg1": 590000,
          "leg2": 0,
          "total": 590000
        }
      }
    },
    {
      "name": "Ambon",
      "region": "Maluku",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 137500,
          "total": 357500
        },
        "G2": {
          "leg1": 200000,
          "leg2": 137500,
          "total": 337500
        },
        "G3": {
          "leg1": 585000,
          "leg2": 137500,
          "total": 722500
        },
        "G4": {
          "leg1": 545000,
          "leg2": 137500,
          "total": 682500
        }
      },
      "return": {
        "G1": {
          "leg1": 137500,
          "leg2": 275000,
          "total": 412500
        },
        "G2": {
          "leg1": 137500,
          "leg2": 250000,
          "total": 387500
        },
        "G3": {
          "leg1": 137500,
          "leg2": 635000,
          "total": 772500
        },
        "G4": {
          "leg1": 137500,
          "leg2": 590000,
          "total": 727500
        }
      }
    },
    {
      "name": "Jakarta",
      "region": "Jawa",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 200000,
          "total": 420000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 200000,
          "total": 400000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 200000,
          "total": 785000
        },
        "G4": {
          "leg1": 545000,
          "leg2": 200000,
          "total": 745000
        }
      },
      "return": {
        "G1": {
          "leg1": 200000,
          "leg2": 275000,
          "total": 475000
        },
        "G2": {
          "leg1": 250000,
          "leg2": 250000,
          "total": 500000
        },
        "G3": {
          "leg1": 200000,
          "leg2": 635000,
          "total": 835000
        },
        "G4": {
          "leg1": 200000,
          "leg2": 590000,
          "total": 790000
        }
      }
    },
    {
      "name": "Semarang",
      "region": "Jawa",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 125000,
          "total": 345000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 125000,
          "total": 325000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 125000,
          "total": 710000
        },
        "G4": {
          "leg1": 545000,
          "leg2": 125000,
          "total": 670000
        }
      },
      "return": {
        "G1": {
          "leg1": 125000,
          "leg2": 275000,
          "total": 400000
        },
        "G2": {
          "leg1": 125000,
          "leg2": 250000,
          "total": 375000
        },
        "G3": {
          "leg1": 125000,
          "leg2": 635000,
          "total": 760000
        },
        "G4": {
          "leg1": 125000,
          "leg2": 590000,
          "total": 715000
        }
      }
    },
    {
      "name": "Solo",
      "region": "Jawa",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 125000,
          "total": 345000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 125000,
          "total": 325000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 125000,
          "total": 710000
        },
        "G4": {
          "leg1": 545000,
          "leg2": 125000,
          "total": 670000
        }
      },
      "return": {
        "G1": {
          "leg1": 125000,
          "leg2": 275000,
          "total": 400000
        },
        "G2": {
          "leg1": 125000,
          "leg2": 250000,
          "total": 375000
        },
        "G3": {
          "leg1": 125000,
          "leg2": 635000,
          "total": 760000
        },
        "G4": {
          "leg1": 125000,
          "leg2": 590000,
          "total": 715000
        }
      }
    },
    {
      "name": "Yogyakarta",
      "region": "Jawa",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 150000,
          "total": 370000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 150000,
          "total": 350000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 150000,
          "total": 735000
        },
        "G4": {
          "leg1": 545000,
          "leg2": 150000,
          "total": 695000
        }
      },
      "return": {
        "G1": {
          "leg1": 150000,
          "leg2": 275000,
          "total": 425000
        },
        "G2": {
          "leg1": 150000,
          "leg2": 250000,
          "total": 400000
        },
        "G3": {
          "leg1": 150000,
          "leg2": 635000,
          "total": 785000
        },
        "G4": {
          "leg1": 150000,
          "leg2": 590000,
          "total": 740000
        }
      }
    },
    {
      "name": "Surabaya",
      "region": "Jawa",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 150000,
          "total": 370000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 150000,
          "total": 350000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 150000,
          "total": 735000
        },
        "G4": {
          "leg1": 545000,
          "leg2": 150000,
          "total": 695000
        }
      },
      "return": {
        "G1": {
          "leg1": 150000,
          "leg2": 275000,
          "total": 425000
        },
        "G2": {
          "leg1": 150000,
          "leg2": 250000,
          "total": 400000
        },
        "G3": {
          "leg1": 150000,
          "leg2": 635000,
          "total": 785000
        },
        "G4": {
          "leg1": 150000,
          "leg2": 590000,
          "total": 740000
        }
      }
    },
    {
      "name": "Manado",
      "region": "Sulawesi",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 100000,
          "total": 320000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 100000,
          "total": 300000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 100000,
          "total": 685000
        },
        "G4": {
          "leg1": 545000,
          "leg2": 100000,
          "total": 645000
        }
      },
      "return": {
        "G1": {
          "leg1": 100000,
          "leg2": 275000,
          "total": 375000
        },
        "G2": {
          "leg1": 100000,
          "leg2": 250000,
          "total": 350000
        },
        "G3": {
          "leg1": 100000,
          "leg2": 635000,
          "total": 735000
        },
        "G4": {
          "leg1": 100000,
          "leg2": 590000,
          "total": 690000
        }
      }
    },
    {
      "name": "Makassar",
      "region": "Sulawesi",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 125000,
          "total": 345000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 125000,
          "total": 325000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 125000,
          "total": 710000
        },
        "G4": {
          "leg1": 545000,
          "leg2": 125000,
          "total": 670000
        }
      },
      "return": {
        "G1": {
          "leg1": 125000,
          "leg2": 275000,
          "total": 400000
        },
        "G2": {
          "leg1": 125000,
          "leg2": 250000,
          "total": 375000
        },
        "G3": {
          "leg1": 125000,
          "leg2": 635000,
          "total": 760000
        },
        "G4": {
          "leg1": 125000,
          "leg2": 590000,
          "total": 715000
        }
      }
    },
    {
      "name": "Balikpapan",
      "region": "Kalimantan",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 125000,
          "total": 345000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 125000,
          "total": 325000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 125000,
          "total": 710000
        },
        "G4": {
          "leg1": 545000,
          "leg2": 125000,
          "total": 670000
        }
      },
      "return": {
        "G1": {
          "leg1": 125000,
          "leg2": 275000,
          "total": 400000
        },
        "G2": {
          "leg1": 125000,
          "leg2": 250000,
          "total": 375000
        },
        "G3": {
          "leg1": 125000,
          "leg2": 635000,
          "total": 760000
        },
        "G4": {
          "leg1": 125000,
          "leg2": 590000,
          "total": 715000
        }
      }
    },
    {
      "name": "Samarinda",
      "region": "Kalimantan",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 200000,
          "total": 420000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 200000,
          "total": 400000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 200000,
          "total": 785000
        },
        "G4": {
          "leg1": 545000,
          "leg2": 200000,
          "total": 745000
        }
      },
      "return": {
        "G1": {
          "leg1": 200000,
          "leg2": 275000,
          "total": 475000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 250000,
          "total": 450000
        },
        "G3": {
          "leg1": 200000,
          "leg2": 635000,
          "total": 835000
        },
        "G4": {
          "leg1": 200000,
          "leg2": 590000,
          "total": 790000
        }
      }
    },
    {
      "name": "Tarakan",
      "region": "Kalimantan",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 100000,
          "total": 320000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 100000,
          "total": 300000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 100000,
          "total": 685000
        },
        "G4": {
          "leg1": 545000,
          "leg2": 100000,
          "total": 645000
        }
      },
      "return": {
        "G1": {
          "leg1": 100000,
          "leg2": 275000,
          "total": 375000
        },
        "G2": {
          "leg1": 100000,
          "leg2": 250000,
          "total": 350000
        },
        "G3": {
          "leg1": 100000,
          "leg2": 635000,
          "total": 735000
        },
        "G4": {
          "leg1": 100000,
          "leg2": 590000,
          "total": 690000
        }
      }
    },
    {
      "name": "Banjarmasin",
      "region": "Kalimantan",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 125000,
          "total": 345000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 125000,
          "total": 325000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 125000,
          "total": 710000
        },
        "G4": {
          "leg1": 545000,
          "leg2": 125000,
          "total": 670000
        }
      },
      "return": {
        "G1": {
          "leg1": 125000,
          "leg2": 275000,
          "total": 400000
        },
        "G2": {
          "leg1": 125000,
          "leg2": 250000,
          "total": 375000
        },
        "G3": {
          "leg1": 125000,
          "leg2": 635000,
          "total": 760000
        },
        "G4": {
          "leg1": 125000,
          "leg2": 590000,
          "total": 715000
        }
      }
    },
    {
      "name": "Palangkaraya",
      "region": "Kalimantan",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 100000,
          "total": 320000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 100000,
          "total": 300000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 100000,
          "total": 685000
        },
        "G4": {
          "leg1": 545000,
          "leg2": 100000,
          "total": 645000
        }
      },
      "return": {
        "G1": {
          "leg1": 100000,
          "leg2": 275000,
          "total": 375000
        },
        "G2": {
          "leg1": 100000,
          "leg2": 250000,
          "total": 350000
        },
        "G3": {
          "leg1": 100000,
          "leg2": 635000,
          "total": 735000
        },
        "G4": {
          "leg1": 100000,
          "leg2": 590000,
          "total": 690000
        }
      }
    },
    {
      "name": "Medan",
      "region": "Sumatra",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 200000,
          "total": 420000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 200000,
          "total": 400000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 200000,
          "total": 785000
        },
        "G4": {
          "leg1": 0,
          "leg2": 0,
          "total": 0
        }
      },
      "return": {
        "G1": {
          "leg1": 200000,
          "leg2": 275000,
          "total": 475000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 250000,
          "total": 450000
        },
        "G3": {
          "leg1": 200000,
          "leg2": 635000,
          "total": 835000
        },
        "G4": {
          "leg1": 0,
          "leg2": 0,
          "total": 0
        }
      }
    },
    {
      "name": "Batam",
      "region": "Sumatra",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 150000,
          "total": 370000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 150000,
          "total": 350000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 150000,
          "total": 735000
        },
        "G4": {
          "leg1": 0,
          "leg2": 0,
          "total": 0
        }
      },
      "return": {
        "G1": {
          "leg1": 150000,
          "leg2": 275000,
          "total": 425000
        },
        "G2": {
          "leg1": 150000,
          "leg2": 250000,
          "total": 400000
        },
        "G3": {
          "leg1": 150000,
          "leg2": 635000,
          "total": 785000
        },
        "G4": {
          "leg1": 0,
          "leg2": 0,
          "total": 0
        }
      }
    },
    {
      "name": "Pekanbaru",
      "region": "Sumatra",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 100000,
          "total": 320000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 100000,
          "total": 300000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 100000,
          "total": 685000
        },
        "G4": {
          "leg1": 0,
          "leg2": 0,
          "total": 0
        }
      },
      "return": {
        "G1": {
          "leg1": 100000,
          "leg2": 275000,
          "total": 375000
        },
        "G2": {
          "leg1": 100000,
          "leg2": 250000,
          "total": 350000
        },
        "G3": {
          "leg1": 100000,
          "leg2": 635000,
          "total": 735000
        },
        "G4": {
          "leg1": 0,
          "leg2": 0,
          "total": 0
        }
      }
    },
    {
      "name": "Palembang",
      "region": "Sumatra",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 150000,
          "total": 370000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 150000,
          "total": 350000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 150000,
          "total": 735000
        },
        "G4": {
          "leg1": 0,
          "leg2": 0,
          "total": 0
        }
      },
      "return": {
        "G1": {
          "leg1": 150000,
          "leg2": 275000,
          "total": 425000
        },
        "G2": {
          "leg1": 150000,
          "leg2": 250000,
          "total": 400000
        },
        "G3": {
          "leg1": 150000,
          "leg2": 635000,
          "total": 785000
        },
        "G4": {
          "leg1": 0,
          "leg2": 0,
          "total": 0
        }
      }
    },
    {
      "name": "Jambi",
      "region": "Sumatra",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 125000,
          "total": 345000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 125000,
          "total": 325000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 125000,
          "total": 710000
        },
        "G4": {
          "leg1": 0,
          "leg2": 0,
          "total": 0
        }
      },
      "return": {
        "G1": {
          "leg1": 125000,
          "leg2": 275000,
          "total": 400000
        },
        "G2": {
          "leg1": 125000,
          "leg2": 250000,
          "total": 375000
        },
        "G3": {
          "leg1": 125000,
          "leg2": 635000,
          "total": 760000
        },
        "G4": {
          "leg1": 0,
          "leg2": 0,
          "total": 0
        }
      }
    },
    {
      "name": "Padang",
      "region": "Sumatra",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 150000,
          "total": 370000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 150000,
          "total": 350000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 150000,
          "total": 735000
        },
        "G4": {
          "leg1": 0,
          "leg2": 0,
          "total": 0
        }
      },
      "return": {
        "G1": {
          "leg1": 150000,
          "leg2": 275000,
          "total": 425000
        },
        "G2": {
          "leg1": 150000,
          "leg2": 250000,
          "total": 400000
        },
        "G3": {
          "leg1": 150000,
          "leg2": 635000,
          "total": 785000
        },
        "G4": {
          "leg1": 0,
          "leg2": 0,
          "total": 0
        }
      }
    },
    {
      "name": "Lampung",
      "region": "Sumatra",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 175000,
          "total": 395000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 175000,
          "total": 375000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 175000,
          "total": 760000
        },
        "G4": {
          "leg1": 0,
          "leg2": 0,
          "total": 0
        }
      },
      "return": {
        "G1": {
          "leg1": 175000,
          "leg2": 275000,
          "total": 450000
        },
        "G2": {
          "leg1": 175000,
          "leg2": 250000,
          "total": 425000
        },
        "G3": {
          "leg1": 175000,
          "leg2": 635000,
          "total": 810000
        },
        "G4": {
          "leg1": 0,
          "leg2": 0,
          "total": 0
        }
      }
    },
    {
      "name": "Bangka/Belitung",
      "region": "Sumatra",
      "zone": "non_malut",
      "depart": {
        "G1": {
          "leg1": 220000,
          "leg2": 100000,
          "total": 320000
        },
        "G2": {
          "leg1": 200000,
          "leg2": 100000,
          "total": 300000
        },
        "G3": {
          "leg1": 585000,
          "leg2": 100000,
          "total": 685000
        },
        "G4": {
          "leg1": 0,
          "leg2": 0,
          "total": 0
        }
      },
      "return": {
        "G1": {
          "leg1": 100000,
          "leg2": 275000,
          "total": 375000
        },
        "G2": {
          "leg1": 100000,
          "leg2": 250000,
          "total": 350000
        },
        "G3": {
          "leg1": 100000,
          "leg2": 635000,
          "total": 735000
        },
        "G4": {
          "leg1": 0,
          "leg2": 0,
          "total": 0
        }
      }
    }
  ],
  "pohSopRules": {
    "minServiceYearsForChange": 2,
    "changeIntervalYears": 2,
    "minPerformance": "Minimal nilai kinerja 'C' dan 'C' selama 2 semester terakhir & bebas SP aktif",
    "effectiveRule": "Berlaku mulai tanggal 1 bulan berikutnya setelah disetujui (diterapkan pada cuti periodik berikutnya)",
    "restrictedGrades": {
      "S1": [
        "Kawasi",
        "Kawasi ( KTP Lingkar Obi )",
        "Bacan",
        "Labuha",
        "Ternate",
        "Makassar",
        "Manado",
        "Ambon"
      ],
      "P1": [
        "Kawasi",
        "Kawasi ( KTP Lingkar Obi )",
        "Bacan",
        "Labuha",
        "Ternate",
        "Makassar",
        "Manado",
        "Ambon",
        "Balikpapan",
        "Surabaya"
      ],
      "S2": [
        "Kawasi",
        "Kawasi ( KTP Lingkar Obi )",
        "Bacan",
        "Labuha",
        "Ternate"
      ]
    }
  },
  "lumpsumTerms": [
    "1. Perhatikan untuk pemberian uang lumpsum hanya diberikan untuk 1 (satu) kali perjalanan.",
    "2. Untuk pemberian cash hanya diberikan pada saat mau cuti, sedangkan untuk kembali setelah dicuti akan diberikan setiba di lokasi site.",
    "3. Maksimal pemberian uang cuti oleh Finance Site akan diberikan terakhir H+7 setelah SKC diverifikasi oleh Dept Head dan HR.",
    "4. Highlight Hijau untuk BERANGKAT CUTI (Site → POH) dan Highlight Oranye untuk KEMBALI CUTI (POH → Site)."
  ],
  "overrideGroups": [
    {
      "id": "lanjut",
      "label": "X Lanjut",
      "hint": "Hitungan roster X tetap berjalan"
    },
    {
      "id": "pause",
      "label": "X Terhenti (Tdk Reset)",
      "hint": "Hitungan X jeda sementara, tidak reset ke X1"
    },
    {
      "id": "sl_reset",
      "label": "SL & Reset X1",
      "hint": "Sakit Luar Site kontekstual & Cuti Mess (CM) reset X1"
    },
    {
      "id": "quarantine",
      "label": "Karantina → CE 50%",
      "hint": "Konversi 50% ÷ pembagi CE, tanpa batas 42 hari"
    },
    {
      "id": "leave_manual",
      "label": "Kode Cuti & Travel Manual",
      "hint": "Penandaan manual non-X"
    }
  ],
  "overrideTypes": {
    "customOff": {
      "code": "OFF",
      "shortLabel": "Libur",
      "label": "Libur / OFF Manual (X Lanjut)",
      "group": "lanjut",
      "countsAsSite": true,
      "resetsRosterX": false,
      "convertsToCE": false,
      "actionSummary": "X Lanjut"
    },
    "sick": {
      "code": "S",
      "shortLabel": "Sakit SKD",
      "label": "Sakit di Site dengan Surat Dokter / SKD (Terhitung X)",
      "group": "lanjut",
      "countsAsSite": true,
      "resetsRosterX": false,
      "convertsToCE": false,
      "actionSummary": "Tetap terhitung di dalam X (X Lanjut)"
    },
    "duty": {
      "code": "DL",
      "shortLabel": "Dinas Luar",
      "label": "Dinas Luar / Training (X Lanjut)",
      "group": "lanjut",
      "countsAsSite": true,
      "resetsRosterX": false,
      "convertsToCE": false,
      "actionSummary": "X Lanjut"
    },
    "sickNoDoc": {
      "code": "IS",
      "shortLabel": "Ijin Sakit Tnp SKD",
      "label": "Ijin Sakit Tanpa Surat Dokter (X Terhenti, Tidak Reset X1)",
      "group": "pause",
      "countsAsSite": false,
      "resetsRosterX": false,
      "convertsToCE": false,
      "actionSummary": "X terhenti tapi tidak reset ke X1"
    },
    "alpha": {
      "code": "A",
      "shortLabel": "Alpa",
      "label": "Alpa / Mangkir (X Terhenti, Tidak Reset X1)",
      "group": "pause",
      "countsAsSite": false,
      "resetsRosterX": false,
      "convertsToCE": false,
      "actionSummary": "X terhenti tapi tidak reset ke X1"
    },
    "permit": {
      "code": "I",
      "shortLabel": "Izin",
      "label": "Izin Resmi (X Terhenti, Tidak Reset X1)",
      "group": "pause",
      "countsAsSite": false,
      "resetsRosterX": false,
      "convertsToCE": false,
      "actionSummary": "X terhenti tapi tidak reset ke X1"
    },
    "specialPermit": {
      "code": "IK",
      "shortLabel": "Izin Khusus",
      "label": "Izin Khusus (X Terhenti, Tidak Reset X1)",
      "group": "pause",
      "countsAsSite": false,
      "resetsRosterX": false,
      "convertsToCE": false,
      "actionSummary": "X terhenti tapi tidak reset ke X1"
    },
    "legalProcess": {
      "code": "PH",
      "shortLabel": "Proses Hukum",
      "label": "Proses Hukum (X Terhenti, Tidak Reset X1)",
      "group": "pause",
      "countsAsSite": false,
      "resetsRosterX": false,
      "convertsToCE": false,
      "actionSummary": "X terhenti tapi tidak reset ke X1"
    },
    "noTransport": {
      "code": "TT",
      "shortLabel": "Tdk Ada Transp.",
      "label": "Tidak Ada Transportasi (Tidak Menghitung X)",
      "group": "pause",
      "countsAsSite": false,
      "resetsRosterX": false,
      "convertsToCE": false,
      "actionSummary": "Tidak menghitung X"
    },
    "furlough": {
      "code": "R",
      "shortLabel": "Rumahkan",
      "label": "Rumahkan (Tidak Menghitung X)",
      "group": "pause",
      "countsAsSite": false,
      "resetsRosterX": false,
      "convertsToCE": false,
      "actionSummary": "Tidak menghitung X (Rumahkan)"
    },
    "sickOffSite": {
      "code": "SL",
      "shortLabel": "Sakit Luar Site",
      "label": "Sakit di Luar Site (SL1, SL2... — Jeda X; Jika Pasca-CP Reset X1)",
      "group": "sl_reset",
      "countsAsSite": false,
      "resetsRosterX": false,
      "convertsToCE": false,
      "isSickOffSite": true,
      "actionSummary": "X terhenti tidak reset, kecuali saat/pasca cuti → reset X1"
    },
    "sickOffSiteLeave": {
      "code": "SL+CP",
      "shortLabel": "SL Sekalian Cuti H-14",
      "label": "Sakit Luar Site + Sekalian Cuti (Syarat H-14 → CP lalu SL1... → Reset X1)",
      "group": "sl_reset",
      "countsAsSite": false,
      "resetsRosterX": false,
      "convertsToCE": false,
      "isSickOffSite": true,
      "triggersEarlyLeave": true,
      "actionSummary": "Syarat H-14 terpenuhi: langsung dicutikan (CP), lanjut SL1... lalu masuk site X1"
    },
    "cutiMess": {
      "code": "CM",
      "shortLabel": "Cuti Mess / COS",
      "label": "Cuti Mess atau Cuti On Site (X Reset ke Awal X1)",
      "group": "sl_reset",
      "countsAsSite": false,
      "resetsRosterX": true,
      "convertsToCE": false,
      "actionSummary": "X reset ke awal (X1)"
    },
    "quarantineLabuha": {
      "code": "KL",
      "shortLabel": "Karantina Labuha",
      "label": "Karantina Labuha (Konversi CE: 50% ÷ Pembagi CE, Tanpa Batas 42 Hr)",
      "group": "quarantine",
      "countsAsSite": false,
      "resetsRosterX": false,
      "convertsToCE": true,
      "ceConversionRate": 0.5,
      "actionSummary": "Konversi ke CE: (KL × 50%) ÷ pembagi CE, tanpa batasan 42 hari"
    },
    "quarantineSite": {
      "code": "KS",
      "shortLabel": "Karantina Site",
      "label": "Karantina Site (Konversi CE: 50% ÷ Pembagi CE, Tanpa Batas 42 Hr)",
      "group": "quarantine",
      "countsAsSite": false,
      "resetsRosterX": false,
      "convertsToCE": true,
      "ceConversionRate": 0.5,
      "actionSummary": "Konversi ke CE: (KS × 50%) ÷ pembagi CE, tanpa batasan 42 hari"
    },
    "leaveManual": {
      "code": "C",
      "shortLabel": "Cuti",
      "label": "Cuti — Manual (Non-X)",
      "group": "leave_manual",
      "countsAsSite": false,
      "resetsRosterX": false,
      "convertsToCE": false,
      "actionSummary": "Cuti manual (tidak menghitung X)"
    },
    "specialLeave": {
      "code": "CI",
      "shortLabel": "Cuti Istimewa",
      "label": "Cuti Istimewa — Manual (Non-X)",
      "group": "leave_manual",
      "countsAsSite": false,
      "resetsRosterX": false,
      "convertsToCE": false,
      "actionSummary": "Cuti Istimewa (tidak menghitung X)"
    },
    "extraLeaveManual": {
      "code": "CE",
      "shortLabel": "Cuti Extra",
      "label": "Cuti Extra — Manual (Non-X)",
      "group": "leave_manual",
      "countsAsSite": false,
      "resetsRosterX": false,
      "convertsToCE": false,
      "actionSummary": "Cuti Extra manual (tidak menghitung X)"
    },
    "annualLeaveManual": {
      "code": "T",
      "shortLabel": "Cuti Tahunan",
      "label": "Cuti Tahunan (T) — Manual (Non-X)",
      "group": "leave_manual",
      "countsAsSite": false,
      "resetsRosterX": false,
      "convertsToCE": false,
      "actionSummary": "Cuti Tahunan manual (tidak menghitung X)"
    },
    "travelManual": {
      "code": "TRV",
      "shortLabel": "Travel",
      "label": "Travel (TRV) — Manual (Non-X)",
      "group": "leave_manual",
      "countsAsSite": false,
      "resetsRosterX": false,
      "convertsToCE": false,
      "actionSummary": "Travel manual (tidak menghitung X)"
    }
  },
  "statusCodeReference": [
    {
      "code": "OFF",
      "keterangan": "Libur",
      "action": "X Lanjut",
      "contoh": ""
    },
    {
      "code": "S",
      "keterangan": "Sakit di Site dengan Surat Dokter (SKD)",
      "action": "Tetap terhitung bekerja di dalam X (posisi sakit saat bekerja & disahkan dokter site); Hitungan roster X lanjut",
      "contoh": "Sedang X10 lalu sakit di site dengan SKD dokter site (S1–S2), maka S1–S2 tetap terhitung dalam total X dan hari berikutnya lanjut X13."
    },
    {
      "code": "IS",
      "keterangan": "Ijin Sakit tanpa surat",
      "action": "X terhenti tapi tidak reset ke X1",
      "contoh": ""
    },
    {
      "code": "A",
      "keterangan": "Alpa",
      "action": "X terhenti tapi tidak reset ke X1",
      "contoh": ""
    },
    {
      "code": "I",
      "keterangan": "Izin",
      "action": "X terhenti tapi tidak reset ke X1",
      "contoh": ""
    },
    {
      "code": "SL",
      "keterangan": "Sakit di Luar Site",
      "action": "X terhenti tapi tidak reset ke X1, kecuali saat sekalian cuti atau saat menjalankan cuti.",
      "contoh": "1. Grade M1 hari X58 sakit rujukan keluar site, memenuhi H-14 → sekalian dicutikan (CP), setelah CP terakhir lanjut SL1 dst sampai sembuh lalu masuk site X1. 2. Sedang CP, setelah CP terakhir lanjut SL1 → masuk site reset X1. 3. X24 di site dirujuk SL1 SL2 sampai sembuh → masuk site lanjut X25."
    },
    {
      "code": "IK",
      "keterangan": "Izin Khusus",
      "action": "X terhenti tapi tidak reset ke X1",
      "contoh": ""
    },
    {
      "code": "DL",
      "keterangan": "Dinas Luar",
      "action": "Dihitung bekerja sebagai X (berlanjut ke siklus berikutnya jika di fase cuti/TRV); Penomoran DL1, DL2... berlanjut melewati CP/CT/TRV; Menggeser sisa CP jika di tengah CP",
      "contoh": "DL1–DL2 di tengah CP lalu CP4–CP14, CT1–CT2, lanjut DL3–DL11 (23–31 Okt), TRV1–TRV2 (1–2 Nov), maka 3 Nov otomatis menjadi X12."
    },
    {
      "code": "C",
      "keterangan": "Cuti",
      "action": "Status Cuti (Non-X)",
      "contoh": ""
    },
    {
      "code": "CI",
      "keterangan": "Cuti Istimewa",
      "action": "Status Cuti Istimewa (Non-X)",
      "contoh": ""
    },
    {
      "code": "CE",
      "keterangan": "Cuti Extra",
      "action": "Status Cuti Extra (Non-X)",
      "contoh": ""
    },
    {
      "code": "T",
      "keterangan": "Cuti Tahunan",
      "action": "Status Cuti Tahunan (Non-X)",
      "contoh": ""
    },
    {
      "code": "TRV",
      "keterangan": "Travel",
      "action": "Status Travel (Non-X)",
      "contoh": ""
    },
    {
      "code": "R",
      "keterangan": "Rumahkan",
      "action": "Status Rumahkan (Non-X)",
      "contoh": ""
    },
    {
      "code": "KL",
      "keterangan": "Karantina Labuha",
      "action": "Konversi ke CE: jumlah KL × 50%, lalu dihitung seperti rumus CE (tanpa batasan 42 hari)",
      "contoh": ""
    },
    {
      "code": "KS",
      "keterangan": "Karantina Site",
      "action": "Konversi ke CE: jumlah KS × 50%, lalu dihitung seperti rumus CE (tanpa batasan 42 hari)",
      "contoh": ""
    },
    {
      "code": "PH",
      "keterangan": "Proses Hukum",
      "action": "X terhenti tapi tidak reset ke X1",
      "contoh": ""
    },
    {
      "code": "CM",
      "keterangan": "Cuti Mess atau Cuti On Site",
      "action": "X reset ke awal",
      "contoh": ""
    },
    {
      "code": "TT",
      "keterangan": "Tidak Ada Transportasi",
      "action": "Tidak menghitung X; Bisa mengubah slot TRV secara manual (TT1, TT2...)",
      "contoh": "Contoh pada hari travel kembali: CP14 TRV1 diubah manual menjadi CP14 TT1."
    }
  ],
  "defaults": {
    "employeeName": "Ahmad Fauzi",
    "employeeNik": "BJL-2024-0318",
    "employeeDepartment": "Smelter Operations",
    "employeeRole": "Production Supervisor",
    "employeeGrade": "M3",
    "rosterCode": "X63",
    "workPattern": "13:1",
    "firstOffRefDate": "",
    "extraLeaveRounding": "sop_half_down",
    "pohCity": "Surabaya",
    "joinDate": "2022-03-01",
    "startDate": "2026-01-05",
    "viewMode": "full_year",
    "showHolidays": true
  },
  "colors": {
    "work": {
      "bg": "#FFFFFF",
      "text": "#1E293B",
      "border": "#CBD5E1",
      "label": "Hari Kerja On-Site (X)"
    },
    "offSite": {
      "bg": "#E0F2FE",
      "text": "#0369A1",
      "border": "#7DD3FC",
      "label": "OFF Pola Kerja di Site (OFF — X Lanjut)"
    },
    "extendWork": {
      "bg": "#334155",
      "text": "#F8FAFC",
      "border": "#1E293B",
      "label": "Extend On-Site (X1–X42 Blok Gelap, Hak CE)"
    },
    "extendOff": {
      "bg": "#1E3A5F",
      "text": "#BAE6FD",
      "border": "#0F172A",
      "label": "OFF di Masa Extend (Blok Gelap)"
    },
    "extendOverSop": {
      "bg": "#991B1B",
      "text": "#FFFFFF",
      "border": "#7F1D1D",
      "label": "Extend >42 Hr (X43+ Peringatan SOP)"
    },
    "trvDepart": {
      "bg": "#D1FAE5",
      "text": "#065F46",
      "border": "#34D399",
      "label": "Travel Berangkat (TRV1 / TRV2 — Hijau)"
    },
    "periodicLeave": {
      "bg": "#DCFCE7",
      "text": "#166534",
      "border": "#86EFAC",
      "label": "Cuti Periodik (CP1, CP2...)"
    },
    "cosLeave": {
      "bg": "#CCFBF1",
      "text": "#115E59",
      "border": "#14B8A6",
      "label": "Cuti On Site — Mess (COS1, COS2..., Reset X1)"
    },
    "extraLeave": {
      "bg": "#FEF9C3",
      "text": "#854D0E",
      "border": "#FACC15",
      "label": "Cuti Ekstra (CE1, CE2...)"
    },
    "annualLeave": {
      "bg": "#F3E8FF",
      "text": "#6B21A8",
      "border": "#C084FC",
      "label": "Cuti Tahunan (CT1, CT2...)"
    },
    "trvReturn": {
      "bg": "#FFEDD5",
      "text": "#9A3412",
      "border": "#FB923C",
      "label": "Travel Kembali (TRV1 / TRV2 — Oranye)"
    },
    "preStart": {
      "bg": "#F8FAFC",
      "text": "#94A3B8",
      "border": "#E2E8F0",
      "label": "Pra-Mulai Roster"
    },
    "nonDate": {
      "bg": "#CBD5E1",
      "text": "#64748B",
      "border": "#CBD5E1",
      "label": "Tanggal Non-Kalender"
    },
    "sick": {
      "bg": "#FFE4E6",
      "text": "#9F1239",
      "border": "#FDA4AF",
      "label": "Sakit SKD (S — Terhitung X)"
    },
    "sickNoDoc": {
      "bg": "#FECDD3",
      "text": "#881337",
      "border": "#FB7185",
      "label": "Ijin Sakit Tanpa SKD (IS — X Terhenti)"
    },
    "sickOffSite": {
      "bg": "#FDE68A",
      "text": "#92400E",
      "border": "#F59E0B",
      "label": "Sakit Luar Site (SL1, SL2... — Jeda / Reset Pasca-CP)"
    },
    "sickOffSiteLeave": {
      "bg": "#FDBA74",
      "text": "#7C2D12",
      "border": "#EA580C",
      "label": "SL Sekalian Cuti H-14 (SL+CP)"
    },
    "permit": {
      "bg": "#E0E7FF",
      "text": "#3730A3",
      "border": "#A5B4FC",
      "label": "Izin (I — X Terhenti)"
    },
    "specialPermit": {
      "bg": "#EDE9FE",
      "text": "#5B21B6",
      "border": "#C4B5FD",
      "label": "Izin Khusus (IK — X Terhenti)"
    },
    "duty": {
      "bg": "#CFFAFE",
      "text": "#155E75",
      "border": "#67E8F9",
      "label": "Dinas Luar (DL — X Lanjut)"
    },
    "alpha": {
      "bg": "#FECACA",
      "text": "#991B1B",
      "border": "#F87171",
      "label": "Alpa (A — X Terhenti)"
    },
    "legalProcess": {
      "bg": "#E5E7EB",
      "text": "#374151",
      "border": "#9CA3AF",
      "label": "Proses Hukum (PH — X Terhenti)"
    },
    "customOff": {
      "bg": "#E0F2FE",
      "text": "#0C4A6E",
      "border": "#38BDF8",
      "label": "OFF Manual (OFF — X Lanjut)"
    },
    "cutiMess": {
      "bg": "#99F6E4",
      "text": "#115E59",
      "border": "#0D9488",
      "label": "Cuti Mess / COS (CM — Reset X1)"
    },
    "noTransport": {
      "bg": "#F1F5F9",
      "text": "#475569",
      "border": "#94A3B8",
      "label": "Tdk Ada Transportasi (TT — Non-X)"
    },
    "quarantineLabuha": {
      "bg": "#FCE7F3",
      "text": "#9D174D",
      "border": "#F472B6",
      "label": "Karantina Labuha (KL — Konversi CE 50%)"
    },
    "quarantineSite": {
      "bg": "#FAE8FF",
      "text": "#86198F",
      "border": "#E879F9",
      "label": "Karantina Site (KS — Konversi CE 50%)"
    },
    "leaveManual": {
      "bg": "#BBF7D0",
      "text": "#14532D",
      "border": "#4ADE80",
      "label": "Cuti Manual (C)"
    },
    "specialLeave": {
      "bg": "#ECFCCB",
      "text": "#365314",
      "border": "#A3E635",
      "label": "Cuti Istimewa (CI)"
    },
    "extraLeaveManual": {
      "bg": "#FEF08A",
      "text": "#713F12",
      "border": "#EAB308",
      "label": "Cuti Extra Manual (CE)"
    },
    "annualLeaveManual": {
      "bg": "#E9D5FF",
      "text": "#581C87",
      "border": "#A855F7",
      "label": "Cuti Tahunan Manual (T)"
    },
    "travelManual": {
      "bg": "#A7F3D0",
      "text": "#064E3B",
      "border": "#10B981",
      "label": "Travel Manual (TRV)"
    },
    "furlough": {
      "bg": "#E2E8F0",
      "text": "#334155",
      "border": "#64748B",
      "label": "Rumahkan (R — Non-X)"
    }
  },
  "signatures": [
    {
      "title": "Diajukan Oleh,",
      "role": "Pekerja",
      "name": ""
    },
    {
      "title": "Disetujui Oleh,",
      "role": "Department Head",
      "name": ""
    },
    {
      "title": "Diverifikasi Oleh,",
      "role": "HR & GA Site / Kantor Perwakilan",
      "name": ""
    },
    {
      "title": "Disetujui Oleh,",
      "role": "Head of HR & GA",
      "name": ""
    }
  ],
  "signaturePresets": [
    {
      "title": "Diajukan Oleh,",
      "role": "Pekerja",
      "name": ""
    },
    {
      "title": "Diketahui Oleh,",
      "role": "Atasan Langsung",
      "name": ""
    },
    {
      "title": "Disetujui Oleh,",
      "role": "Department Head",
      "name": ""
    },
    {
      "title": "Diverifikasi Oleh,",
      "role": "HR & GA Site / Kantor Perwakilan",
      "name": ""
    },
    {
      "title": "Disetujui Oleh,",
      "role": "Head of HR & GA",
      "name": ""
    },
    {
      "title": "Disetujui Oleh,",
      "role": "Executive Deputy Site GM",
      "name": ""
    },
    {
      "title": "Disetujui Oleh,",
      "role": "Site General Manager",
      "name": ""
    },
    {
      "title": "Disetujui Oleh,",
      "role": "JV Deputy General Manager",
      "name": ""
    }
  ]
};

// Bagikan kalender libur nasional & label tanggal Indonesia dari KAN_CONFIG ke BJL_CONFIG
window.BJL_CONFIG.holidays = window.KAN_CONFIG.holidays;
window.BJL_CONFIG.labels = window.KAN_CONFIG.labels;

window.APP_CONFIG = {
  version: '3.3.5',
  appName: 'Timesheet & Leave Simulator Suite',
  auth: {
    enabled: true,
    sessionKey: 'ts_sim_auth_session_v3',
    users: [
      {
        username: 'irwans',
        password: '123456',
        displayName: 'Irwan S.',
        role: 'Super Admin',
        companies: ['BJL', 'KAN'],
        defaultCompany: 'BJL'
      },
      {
        username: 'userkan',
        password: '123456',
        displayName: 'User KAN',
        role: 'HR / User KAN',
        companies: ['KAN'],
        defaultCompany: 'KAN'
      },
      {
        username: 'userbjl',
        password: '123456',
        displayName: 'User BJL',
        role: 'HR / User BJL',
        companies: ['BJL'],
        defaultCompany: 'BJL'
      }
    ]
  },
  companies: {
    KAN: {
      code: 'KAN',
      shortName: 'PT KAN',
      fullName: 'PT Kalimantan Agro Nusantara (KAN)',
      badgeColor: '#0F766E'
    },
    BJL: {
      code: 'BJL',
      shortName: 'PT BJL',
      fullName: 'PT Baja Jaya Lestari (BJL)',
      badgeColor: '#1E3A5F'
    }
  }
};
